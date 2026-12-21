-- =====================================================================
-- Sinnapi — Review reports and the admin review console (2026-12-20).
--
-- WHY. `review_reports` has existed since the 0618 baseline, and the admin
-- "Review moderation" page reads it — but nothing in the product could write
-- a report, so the queue was always empty. And its one action, Remove, was two
-- separate table writes from the browser (review, then report): a failure
-- between them left a removed review with an open report, no actor and no
-- record of why.
--
-- DECIDED WITH THE PRODUCT OWNER (2026-12-20)
--   * Vendors report reviews of their own business, with a reason. One open
--     report per vendor per review.
--   * Admins (moderation.manage) are alerted at the first open report.
--   * One atomic decision: `moderate_review(review, action, note)` with
--       keep    — the review stays; open reports are dismissed
--       hide    — off the profile, reversible; open reports actioned
--       remove  — taken down; open reports actioned
--       restore — a hidden/removed review is published again
--     Hide and Remove need a note (3+ characters). Every decision writes an
--     `audit_logs` row, which is the case history.
--   * People are told, in the app only (no email, no WhatsApp templates are
--     seeded): the client when their review is hidden, removed or restored,
--     and the reporter when their report is decided.
--   * Admins can find and act on ANY review, not only reported ones.
--
-- The rating rollup needs nothing new: `tg_recalc_vendor_rating` already
-- counts published, undeleted reviews only, and fires on the status update.
-- `tg_review_guard` already exempts moderation.manage.
-- =====================================================================

-- ---------------------------------------------------------------------
-- COLUMNS
-- ---------------------------------------------------------------------
alter table public.review_reports
  add column if not exists details     text,
  add column if not exists reviewed_at timestamptz;

alter table public.reviews
  add column if not exists moderated_by    uuid references public.profiles(id),
  add column if not exists moderated_at    timestamptz,
  add column if not exists moderation_note text;

-- One OPEN report per person per review. Any duplicates (none are expected:
-- nothing could write a report before this) are closed first, oldest kept.
update public.review_reports r
   set status = 'dismissed'
 where r.status = 'open'
   and exists (select 1 from public.review_reports o
                where o.review_id = r.review_id
                  and o.reported_by = r.reported_by
                  and o.status = 'open'
                  and (o.created_at, o.id) < (r.created_at, r.id));

create unique index if not exists ux_review_reports_open_per_reporter
  on public.review_reports(review_id, reported_by)
  where status = 'open';

-- ---------------------------------------------------------------------
-- HELPERS
-- ---------------------------------------------------------------------
create or replace function public._reviews_require_moderator()
returns uuid language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_permission('moderation.manage') then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  return auth.uid();
end;$$;

/** A short single-line quote, for notification titles. */
create or replace function public._reviews_excerpt(p_title text, p_body text, p_len integer default 80)
returns text language sql immutable set search_path = public as $$
  select case
           when coalesce(btrim(coalesce(p_title, p_body)), '') = '' then 'your rating'
           else (select case when char_length(t) <= p_len then t
                             else rtrim(left(t, p_len - 1)) || '…' end
                   from (select regexp_replace(btrim(coalesce(nullif(btrim(p_title), ''), p_body)),
                                               '\s+', ' ', 'g') as t) s) end;
$$;

/**
 * Everything a moderator needs about one review, as one object. Shared by the
 * list and the case so the two cannot disagree.
 */
create or replace function public._reviews_admin_json(p_review_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', r.id,
    'rating', r.rating,
    'title', r.title,
    'body', r.body,
    'status', r.status,
    'moderation_status', r.moderation_status,
    'created_at', r.created_at,
    'edited_at', r.edited_at,
    'moderated_at', r.moderated_at,
    'moderation_note', r.moderation_note,
    'moderated_by', (select full_name from public.profiles where id = r.moderated_by),
    'vendor', jsonb_build_object('id', v.id, 'name', v.business_name, 'slug', v.slug),
    'client', jsonb_build_object('id', c.id, 'name', c.full_name, 'email', c.email),
    'booking', jsonb_build_object('id', b.id, 'reference_no', b.reference_no,
                                  'event_date', b.event_date),
    'reply', (select jsonb_build_object('body', rr.body,
                                        'at', coalesce(rr.edited_at, rr.created_at))
                from public.review_responses rr
               where rr.review_id = r.id and rr.deleted_at is null
               limit 1),
    'open_reports', (select count(*) from public.review_reports x
                      where x.review_id = r.id and x.status = 'open'),
    'first_open_report_at', (select min(x.created_at) from public.review_reports x
                              where x.review_id = r.id and x.status = 'open'),
    'open_reasons', (select coalesce(jsonb_agg(distinct x.reason), '[]'::jsonb)
                       from public.review_reports x
                      where x.review_id = r.id and x.status = 'open'))
  from public.reviews r
  join public.vendors v on v.id = r.vendor_id
  left join public.profiles c on c.id = r.client_id
  left join public.bookings b on b.id = r.booking_id
  where r.id = p_review_id;
$$;

-- ---------------------------------------------------------------------
-- REPORTING (vendors, about reviews of their own business)
-- ---------------------------------------------------------------------
create or replace function public.report_review(
  p_review_id uuid,
  p_reason    text,
  p_details   text default null)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  v_review public.reviews%rowtype;
  v_open   integer;
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;

  select * into v_review from public.reviews where id = p_review_id;
  if not found or v_review.deleted_at is not null then
    raise exception 'review_not_found' using errcode = 'P0002';
  end if;
  if not public.is_vendor_owner(v_review.vendor_id) then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if v_review.status <> 'published' then
    -- Already off the profile: there is nothing left to report.
    raise exception 'review_not_reportable' using errcode = '22023';
  end if;
  if p_reason is null or p_reason not in (select unnest(enum_range(null::moderation_reason))::text) then
    raise exception 'invalid_reason' using errcode = '22023';
  end if;

  insert into public.review_reports (review_id, reported_by, reason, details)
  values (p_review_id, v_uid, p_reason::moderation_reason,
          nullif(left(btrim(coalesce(p_details, '')), 1000), ''))
  on conflict (review_id, reported_by) where status = 'open' do nothing;
  if not found then return; end if;   -- already reported by this vendor and still open

  update public.reviews set moderation_status = 'flagged'
   where id = p_review_id and moderation_status = 'clean';

  select count(*) into v_open from public.review_reports
   where review_id = p_review_id and status = 'open';

  if v_open = 1 then
    perform public.notify_admins(
      'review.reported', 'moderation.manage', 'review', p_review_id,
      jsonb_build_object(
        'review_id', p_review_id,
        'vendor_name', (select business_name from public.vendors where id = v_review.vendor_id),
        'reason', p_reason,
        'excerpt', public._reviews_excerpt(v_review.title, v_review.body)));
  end if;
end;$$;

-- ---------------------------------------------------------------------
-- THE ADMIN CONSOLE
-- ---------------------------------------------------------------------

/** Counts for the console's tabs. */
create or replace function public.admin_review_queue_counts()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._reviews_require_moderator();
  return jsonb_build_object(
    'reported', (select count(distinct x.review_id)
                   from public.review_reports x
                   join public.reviews r on r.id = x.review_id
                  where x.status = 'open' and r.deleted_at is null),
    'hidden',   (select count(*) from public.reviews where status = 'hidden'  and deleted_at is null),
    'removed',  (select count(*) from public.reviews where status = 'removed' and deleted_at is null),
    'all',      (select count(*) from public.reviews where deleted_at is null));
end;$$;

/**
 * The console's list.
 *   p_filter: 'reported' (has an open report), 'hidden', 'removed', 'all'
 * Reported is oldest-report first (first in, first judged); the rest newest
 * first. Offset paging: the console reads 25 at a time.
 * Search: words, vendor, client name or email, booking code.
 */
create or replace function public.admin_list_reviews(
  p_filter text    default 'reported',
  p_search text    default null,
  p_limit  integer default 25,
  p_offset integer default 0)
returns setof jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_q text := nullif(btrim(coalesce(p_search, '')), '');
begin
  perform public._reviews_require_moderator();
  return query
  select public._reviews_admin_json(r.id)
    from public.reviews r
    join public.vendors v on v.id = r.vendor_id
    left join public.profiles c on c.id = r.client_id
    left join public.bookings b on b.id = r.booking_id
    left join lateral (select min(x.created_at) as first_open
                         from public.review_reports x
                        where x.review_id = r.id and x.status = 'open') rep on true
   where r.deleted_at is null
     and case p_filter
           when 'reported' then rep.first_open is not null
           when 'hidden'   then r.status = 'hidden'
           when 'removed'  then r.status = 'removed'
           else true end
     and (v_q is null
          or r.title ilike '%' || v_q || '%'
          or r.body ilike '%' || v_q || '%'
          or v.business_name ilike '%' || v_q || '%'
          or c.full_name ilike '%' || v_q || '%'
          or c.email ilike '%' || v_q || '%'
          or b.reference_no ilike '%' || v_q || '%')
   order by case when p_filter = 'reported' then rep.first_open end asc nulls last,
            r.created_at desc, r.id
   limit least(greatest(coalesce(p_limit, 25), 1), 100)
   offset greatest(coalesce(p_offset, 0), 0);
end;$$;

/** One review's full case: the review, every report, and its history. */
create or replace function public.admin_get_review(p_review_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_case jsonb;
begin
  perform public._reviews_require_moderator();
  v_case := public._reviews_admin_json(p_review_id);
  if v_case is null then raise exception 'review_not_found' using errcode = 'P0002'; end if;
  return v_case || jsonb_build_object(
    'reports', (select coalesce(jsonb_agg(jsonb_build_object(
                  'id', x.id, 'reason', x.reason, 'details', x.details, 'status', x.status,
                  'created_at', x.created_at, 'reviewed_at', x.reviewed_at,
                  'reporter', jsonb_build_object('id', p.id, 'name', p.full_name))
                order by x.created_at desc), '[]'::jsonb)
                  from public.review_reports x
                  left join public.profiles p on p.id = x.reported_by
                 where x.review_id = p_review_id),
    'history', (select coalesce(jsonb_agg(jsonb_build_object(
                  'action', a.action, 'at', a.occurred_at, 'after', a.after,
                  'actor', (select full_name from public.profiles where id = a.actor_id))
                order by a.occurred_at desc), '[]'::jsonb)
                  from public.audit_logs a
                 where a.entity_type = 'review' and a.entity_id = p_review_id));
end;$$;

/**
 * The one decision. Updates the review, closes every open report on it, writes
 * the audit row and tells the people involved — all in one transaction.
 */
create or replace function public.moderate_review(
  p_review_id uuid,
  p_action    text,
  p_note      text default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid        uuid := public._reviews_require_moderator();
  v_review     public.reviews%rowtype;
  v_note       text := nullif(left(btrim(coalesce(p_note, '')), 1000), '');
  v_status     review_status;
  v_moderation review_moderation;
  v_report_to  moderation_status;
  v_vendor     text;
  v_excerpt    text;
  v_reporter   uuid;
begin
  select * into v_review from public.reviews where id = p_review_id for update;
  if not found or v_review.deleted_at is not null then
    raise exception 'review_not_found' using errcode = 'P0002';
  end if;

  if p_action in ('hide', 'remove') and (v_note is null or char_length(v_note) < 3) then
    raise exception 'note_required' using errcode = '22023';
  end if;

  case p_action
    when 'keep' then
      if v_review.status <> 'published' then
        raise exception 'invalid_action' using errcode = '22023';
      end if;
      v_status := 'published'; v_moderation := 'clean'; v_report_to := 'dismissed';
    when 'hide' then
      if v_review.status = 'hidden' then raise exception 'invalid_action' using errcode = '22023'; end if;
      v_status := 'hidden'; v_moderation := 'flagged'; v_report_to := 'actioned';
    when 'remove' then
      if v_review.status = 'removed' then raise exception 'invalid_action' using errcode = '22023'; end if;
      v_status := 'removed'; v_moderation := 'removed'; v_report_to := 'actioned';
    when 'restore' then
      if v_review.status = 'published' then raise exception 'invalid_action' using errcode = '22023'; end if;
      v_status := 'published'; v_moderation := 'clean'; v_report_to := 'dismissed';
    else
      raise exception 'invalid_action' using errcode = '22023';
  end case;

  update public.reviews
     set status = v_status,
         moderation_status = v_moderation,
         moderated_by = v_uid,
         moderated_at = now(),
         moderation_note = v_note
   where id = v_review.id;

  v_vendor  := (select business_name from public.vendors where id = v_review.vendor_id);
  v_excerpt := public._reviews_excerpt(v_review.title, v_review.body);

  -- Close every open report, and tell each reporter how it was decided.
  for v_reporter in
    update public.review_reports
       set status = v_report_to, reviewed_by = v_uid, reviewed_at = now()
     where review_id = v_review.id and status = 'open'
    returning reported_by
  loop
    perform public.notify_party(
      'review.report_decided', v_reporter, 'vendor', 'review', v_review.id,
      jsonb_build_object(
        'review_id', v_review.id,
        'excerpt', v_excerpt,
        'outcome', case v_report_to when 'actioned' then 'taken off your profile'
                                    else 'kept on your profile' end));
  end loop;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, before, after)
  values (v_uid, 'review.' || p_action, 'review', v_review.id,
          jsonb_build_object('status', v_review.status,
                             'moderation_status', v_review.moderation_status),
          jsonb_build_object('status', v_status, 'note', v_note));

  -- The client hears when their own words leave or come back to the profile.
  if p_action in ('hide', 'remove', 'restore') then
    perform public.notify_party(
      case p_action when 'restore' then 'review.restored'
                    when 'hide'    then 'review.hidden'
                    else 'review.removed' end,
      v_review.client_id, 'client', 'review', v_review.id,
      jsonb_build_object('review_id', v_review.id, 'vendor_name', v_vendor,
                         'excerpt', v_excerpt, 'note', coalesce(v_note, '')));
  end if;

  return public._reviews_admin_json(v_review.id);
end;$$;

-- ---------------------------------------------------------------------
-- IN-APP TEMPLATES (no email, no WhatsApp: none are seeded)
-- ---------------------------------------------------------------------
insert into public.notification_templates (trigger_key, channel, subject, body_template, locale) values
  ('review.reported', 'in_app',
   '{{vendor_name}} reported a review',
   '“{{excerpt}}” is waiting in Review moderation.', 'en'),
  ('review.hidden', 'in_app',
   'Your rating of {{vendor_name}} is hidden',
   'Sinnapi hid it from the profile: {{note}}', 'en'),
  ('review.removed', 'in_app',
   'Your rating of {{vendor_name}} was removed',
   'Sinnapi took it down: {{note}}', 'en'),
  ('review.restored', 'in_app',
   'Your rating of {{vendor_name}} is back',
   'It shows on their profile again.', 'en'),
  ('review.report_decided', 'in_app',
   'We checked the review you reported',
   '“{{excerpt}}” was {{outcome}}.', 'en')
on conflict (trigger_key, channel, locale) do nothing;

-- ---------------------------------------------------------------------
-- GRANTS
-- ---------------------------------------------------------------------
revoke execute on function
  public._reviews_require_moderator(),
  public._reviews_excerpt(text, text, integer),
  public._reviews_admin_json(uuid)
from public, anon, authenticated;

revoke execute on function
  public.report_review(uuid, text, text),
  public.admin_review_queue_counts(),
  public.admin_list_reviews(text, text, integer, integer),
  public.admin_get_review(uuid),
  public.moderate_review(uuid, text, text)
from public, anon;

grant execute on function
  public.report_review(uuid, text, text),
  public.admin_review_queue_counts(),
  public.admin_list_reviews(text, text, integer, integer),
  public.admin_get_review(uuid),
  public.moderate_review(uuid, text, text)
to authenticated;
