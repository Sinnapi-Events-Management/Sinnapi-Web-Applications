-- =====================================================================
-- Sinnapi — Posts, phase 2: reports, auto-hide, the admin queue, posting
-- restrictions and the content-check word list.
--
-- REPORTING (decided 2026-12-10)
--   * One report per person per post/comment.
--   * Admins (posts.moderate) are alerted at the FIRST report, so they hear
--     about a post before anything happens to it automatically.
--   * At `posts_report_hide_threshold` distinct open reports (default 5 —
--     high on purpose, so a few competitors cannot silence a vendor) the post
--     is hidden and admins are alerted again.
--   * Every held or hidden post waits in the admin queue, where it is either
--     re-published or removed. Re-publishing dismisses the open reports and
--     resets the count; the same people cannot report it again.
--
-- RESTRICTIONS
--   `posts.restrict` may stop an account from posting, commenting, or both,
--   for a number of days or permanently. Full account suspension stays where
--   it was (manage-vendor-account / account status); this is the lighter tool.
--
-- Every admin decision writes an `audit_logs` row.
-- =====================================================================

-- ---------------------------------------------------------------------
-- REPORTING
-- ---------------------------------------------------------------------

/** Does this reporter count toward auto-hide? Active and past the new-account window. */
create or replace function public._posts_report_counts(p_reporter uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = p_reporter and status = 'active')
     and not public._posts_is_new_account(p_reporter);
$$;

/**
 * `p_open` is every open report (admins hear at the first, from anyone);
 * `p_counted` only those from established, active accounts, and only those
 * hide a post. Five fresh signups cannot silence a business.
 */
create or replace function public._posts_after_report(
  p_target text, p_id uuid, p_open integer, p_counted integer)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_threshold integer := public._posts_setting_int('posts_report_hide_threshold', 5);
  v_payload   jsonb;
  v_excerpt   text;
  v_post_id   uuid;
begin
  if p_target = 'post' then
    select left(coalesce(body, ''), 140), id into v_excerpt, v_post_id from public.posts where id = p_id;
  else
    select left(body, 140), post_id into v_excerpt, v_post_id from public.post_comments where id = p_id;
  end if;
  v_payload := jsonb_build_object('post_id', v_post_id, 'comment_id', case when p_target = 'comment' then p_id end,
                                  'target', p_target, 'report_count', p_open,
                                  'threshold', v_threshold, 'excerpt', v_excerpt);

  if p_open = 1 then
    perform public.notify_admins('post.reported', 'posts.moderate', 'post', v_post_id, v_payload);
  end if;

  if p_counted >= v_threshold then
    if p_target = 'post' then
      update public.posts set status = 'hidden', status_reason = 'Hidden after reports — under review'
       where id = p_id and status = 'published';
    else
      update public.post_comments set status = 'hidden', status_reason = 'Hidden after reports — under review'
       where id = p_id and status = 'published';
    end if;
    if found then
      perform public.notify_admins('post.auto_hidden', 'posts.moderate', 'post', v_post_id, v_payload);
    end if;
  end if;
end;$$;

create or replace function public.report_post(p_post_id uuid, p_reason text, p_details text default null)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_post public.posts%rowtype;
  v_open    integer;
  v_counted integer;
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  perform public._posts_require_active(v_uid);
  v_post := public._posts_require_live(p_post_id);
  if v_post.author_id = v_uid then raise exception 'cannot_report_own' using errcode = '22023'; end if;

  insert into public.post_reports (post_id, reporter_id, reason, details)
  values (p_post_id, v_uid, p_reason::moderation_reason, nullif(left(btrim(coalesce(p_details, '')), 1000), ''))
  on conflict do nothing;
  if not found then return; end if;   -- already reported by this person: nothing new

  select count(*), count(*) filter (where public._posts_report_counts(reporter_id))
    into v_open, v_counted
    from public.post_reports where post_id = p_post_id and status = 'open';
  update public.posts set report_count = v_open where id = p_post_id;
  perform public._posts_after_report('post', p_post_id, v_open, v_counted);
end;$$;

create or replace function public.report_post_comment(p_comment_id uuid, p_reason text, p_details text default null)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_c    public.post_comments%rowtype;
  v_open    integer;
  v_counted integer;
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  perform public._posts_require_active(v_uid);
  select * into v_c from public.post_comments where id = p_comment_id;
  if not found or v_c.deleted_at is not null or v_c.status <> 'published'
     or not public.post_is_visible(v_c.post_id)
     or public.posts_blocked_between(v_uid, v_c.author_id) then
    raise exception 'comment_not_found' using errcode = 'P0002';
  end if;
  if v_c.author_id = v_uid then raise exception 'cannot_report_own' using errcode = '22023'; end if;

  insert into public.post_reports (comment_id, reporter_id, reason, details)
  values (p_comment_id, v_uid, p_reason::moderation_reason, nullif(left(btrim(coalesce(p_details, '')), 1000), ''))
  on conflict do nothing;
  if not found then return; end if;

  select count(*), count(*) filter (where public._posts_report_counts(reporter_id))
    into v_open, v_counted
    from public.post_reports where comment_id = p_comment_id and status = 'open';
  update public.post_comments set report_count = v_open where id = p_comment_id;
  perform public._posts_after_report('comment', p_comment_id, v_open, v_counted);
end;$$;

-- ---------------------------------------------------------------------
-- THE ADMIN QUEUE
-- ---------------------------------------------------------------------
create or replace function public._posts_require_moderator()
returns uuid language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_permission('posts.moderate') then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  return auth.uid();
end;$$;

-- What a moderator needs to judge the account behind a post or comment.
create or replace function public._posts_account_json(p_profile_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'profile_id', pr.id,
    'name', pr.full_name,
    'email', pr.email,
    'status', pr.status,
    'joined_at', pr.created_at,
    'is_new_account', public._posts_is_new_account(pr.id),
    'removed_posts', (select count(*) from public.posts where author_id = pr.id and status = 'removed'),
    'removed_comments', (select count(*) from public.post_comments where author_id = pr.id and status = 'removed'),
    'active_restriction', (select jsonb_build_object('id', r.id, 'scope', r.scope, 'ends_at', r.ends_at, 'reason', r.reason)
                             from public.posting_restrictions r
                            where r.profile_id = pr.id and r.lifted_at is null
                              and (r.ends_at is null or r.ends_at > now())
                            order by r.created_at desc limit 1))
  from public.profiles pr where pr.id = p_profile_id;
$$;

create or replace function public._posts_reports_json(p_post_id uuid, p_comment_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', r.id, 'reason', r.reason, 'details', r.details, 'status', r.status,
           'created_at', r.created_at, 'reporter', jsonb_build_object('profile_id', pr.id, 'name', pr.full_name))
         order by r.created_at desc), '[]'::jsonb)
    from public.post_reports r
    join public.profiles pr on pr.id = r.reporter_id
   where (p_post_id is not null and r.post_id = p_post_id)
      or (p_comment_id is not null and r.comment_id = p_comment_id);
$$;

/**
 * Counts for the console's tabs and nav badge.
 */
create or replace function public.admin_posts_queue_counts()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._posts_require_moderator();
  return jsonb_build_object(
    'held_posts',     (select count(*) from public.posts where status = 'held' and deleted_at is null),
    'hidden_posts',   (select count(*) from public.posts where status = 'hidden' and deleted_at is null),
    'reported_posts', (select count(*) from public.posts where status = 'published' and report_count > 0 and deleted_at is null),
    'held_comments',  (select count(*) from public.post_comments where status in ('held', 'hidden') and deleted_at is null),
    'reported_comments', (select count(*) from public.post_comments where status = 'published' and report_count > 0 and deleted_at is null));
end;$$;

/**
 * The moderation queue for posts.
 *   p_filter: 'needs_review' (held + hidden), 'held', 'hidden', 'reported'
 *             (published with open reports), 'removed', 'all'
 * Oldest first for review filters (first in, first judged); newest first
 * otherwise. Keyset on (created_at, id).
 */
create or replace function public.admin_list_posts(
  p_filter    text        default 'needs_review',
  p_search    text        default null,
  p_cursor_at timestamptz default null,
  p_cursor_id uuid        default null,
  p_limit     integer     default 25)
returns setof jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := public._posts_require_moderator();
  v_asc boolean := p_filter in ('needs_review', 'held', 'hidden', 'reported');
  v_q   text := nullif(btrim(coalesce(p_search, '')), '');
begin
  return query
  select jsonb_build_object(
           'post', public._post_card(p.id, v_uid),
           'held_reasons', to_jsonb(p.held_reasons),
           'report_count', p.report_count,
           'reports', public._posts_reports_json(p.id, null),
           'account', public._posts_account_json(p.author_id),
           'moderated_at', p.moderated_at,
           'moderated_by', (select full_name from public.profiles where id = p.moderated_by))
    from public.posts p
    join public.profiles pr on pr.id = p.author_id
    left join public.vendors v on v.id = p.vendor_id
   where p.deleted_at is null
     and p.kind <> 'repost'
     and case p_filter
           when 'needs_review' then p.status in ('held', 'hidden')
           when 'held'     then p.status = 'held'
           when 'hidden'   then p.status = 'hidden'
           when 'reported' then p.status = 'published' and p.report_count > 0
           when 'removed'  then p.status = 'removed'
           else true end
     and (v_q is null
          or p.body ilike '%' || v_q || '%'
          or pr.full_name ilike '%' || v_q || '%'
          or pr.email ilike '%' || v_q || '%'
          or v.business_name ilike '%' || v_q || '%')
     and (p_cursor_at is null
          or (v_asc and (p.created_at, p.id) > (p_cursor_at, p_cursor_id))
          or (not v_asc and (p.created_at, p.id) < (p_cursor_at, p_cursor_id)))
   order by case when v_asc then p.created_at end asc,
            case when v_asc then p.id end asc,
            case when not v_asc then p.created_at end desc,
            case when not v_asc then p.id end desc
   limit least(greatest(coalesce(p_limit, 25), 1), 100);
end;$$;

create or replace function public.admin_list_post_comments(
  p_filter    text        default 'needs_review',
  p_cursor_at timestamptz default null,
  p_cursor_id uuid        default null,
  p_limit     integer     default 25)
returns setof jsonb language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := public._posts_require_moderator();
begin
  return query
  select jsonb_build_object(
           'comment', public._post_comment_json(c.id, v_uid),
           'post_excerpt', (select left(coalesce(p.body, ''), 140) from public.posts p where p.id = c.post_id),
           'held_reasons', to_jsonb(c.held_reasons),
           'report_count', c.report_count,
           'reports', public._posts_reports_json(null, c.id),
           'account', public._posts_account_json(c.author_id))
    from public.post_comments c
   where c.deleted_at is null
     and case p_filter
           when 'needs_review' then c.status in ('held', 'hidden')
           when 'reported' then c.status = 'published' and c.report_count > 0
           when 'removed'  then c.status = 'removed'
           else true end
     and (p_cursor_at is null or (c.created_at, c.id) > (p_cursor_at, p_cursor_id))
   order by c.created_at, c.id
   limit least(greatest(coalesce(p_limit, 25), 1), 100);
end;$$;

create or replace function public.admin_get_post(p_post_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := public._posts_require_moderator();
  p     public.posts%rowtype;
begin
  select * into p from public.posts where id = p_post_id;
  if not found then raise exception 'post_not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object(
    'post', public._post_card(p.id, v_uid),
    'held_reasons', to_jsonb(p.held_reasons),
    'deleted_at', p.deleted_at,
    'report_count', p.report_count,
    'reports', public._posts_reports_json(p.id, null),
    'account', public._posts_account_json(p.author_id),
    'history', (select coalesce(jsonb_agg(jsonb_build_object(
                  'action', a.action, 'at', a.occurred_at, 'after', a.after,
                  'actor', (select full_name from public.profiles where id = a.actor_id))
                order by a.occurred_at desc), '[]'::jsonb)
                  from public.audit_logs a where a.entity_type = 'post' and a.entity_id = p.id));
end;$$;

/**
 * Re-publish or remove a post. Removing needs a reason, which the author sees.
 */
create or replace function public.admin_review_post(p_post_id uuid, p_decision text, p_reason text default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid    uuid := public._posts_require_moderator();
  p        public.posts%rowtype;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select * into p from public.posts where id = p_post_id for update;
  if not found or p.deleted_at is not null then raise exception 'post_not_found' using errcode = 'P0002'; end if;

  if p_decision = 'publish' then
    update public.posts
       set status = 'published',
           status_reason = null,
           published_at = case when p.published_at is null then now() else p.published_at end,
           report_count = 0,
           moderated_by = v_uid, moderated_at = now()
     where id = p.id;
    update public.post_reports set status = 'dismissed', reviewed_by = v_uid, reviewed_at = now()
     where post_id = p.id and status = 'open';
  elsif p_decision = 'remove' then
    if v_reason is null or char_length(v_reason) < 3 then
      raise exception 'reason_required' using errcode = '22023';
    end if;
    update public.posts
       set status = 'removed', status_reason = v_reason, report_count = 0,
           moderated_by = v_uid, moderated_at = now()
     where id = p.id;
    update public.post_reports set status = 'actioned', reviewed_by = v_uid, reviewed_at = now()
     where post_id = p.id and status = 'open';
  else
    raise exception 'invalid_decision' using errcode = '22023';
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, before, after)
  values (v_uid, 'post.' || p_decision, 'post', p.id,
          jsonb_build_object('status', p.status, 'held_reasons', p.held_reasons, 'report_count', p.report_count),
          jsonb_build_object('status', case when p_decision = 'publish' then 'published' else 'removed' end,
                             'reason', v_reason));

  return public._post_card(p.id, v_uid);
end;$$;

create or replace function public.admin_review_post_comment(p_comment_id uuid, p_decision text, p_reason text default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid    uuid := public._posts_require_moderator();
  c        public.post_comments%rowtype;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select * into c from public.post_comments where id = p_comment_id for update;
  if not found or c.deleted_at is not null then raise exception 'comment_not_found' using errcode = 'P0002'; end if;

  if p_decision = 'publish' then
    update public.post_comments
       set status = 'published', status_reason = null, report_count = 0,
           moderated_by = v_uid, moderated_at = now()
     where id = c.id;
    update public.post_reports set status = 'dismissed', reviewed_by = v_uid, reviewed_at = now()
     where comment_id = c.id and status = 'open';
  elsif p_decision = 'remove' then
    if v_reason is null or char_length(v_reason) < 3 then
      raise exception 'reason_required' using errcode = '22023';
    end if;
    update public.post_comments
       set status = 'removed', status_reason = v_reason, report_count = 0,
           moderated_by = v_uid, moderated_at = now()
     where id = c.id;
    update public.post_reports set status = 'actioned', reviewed_by = v_uid, reviewed_at = now()
     where comment_id = c.id and status = 'open';
  else
    raise exception 'invalid_decision' using errcode = '22023';
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, before, after)
  values (v_uid, 'post_comment.' || p_decision, 'post_comment', c.id,
          jsonb_build_object('status', c.status, 'held_reasons', c.held_reasons, 'report_count', c.report_count),
          jsonb_build_object('reason', v_reason));

  return public._post_comment_json(c.id, v_uid);
end;$$;

-- ---------------------------------------------------------------------
-- RESTRICTIONS
-- ---------------------------------------------------------------------

/**
 * Stop an account from posting/commenting. `p_days` null = permanent.
 * Replaces any restriction already active, so an account has one at a time.
 */
create or replace function public.admin_restrict_posting(
  p_profile_id uuid,
  p_scope      text,
  p_days       integer,
  p_reason     text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_id  uuid;
begin
  if not public.has_permission('posts.restrict') then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  if p_profile_id = v_uid then raise exception 'cannot_restrict_self' using errcode = '22023'; end if;
  if not exists (select 1 from public.profiles where id = p_profile_id) then
    raise exception 'profile_not_found' using errcode = 'P0002';
  end if;
  if p_days is not null and (p_days < 1 or p_days > 3650) then
    raise exception 'invalid_days' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'reason_required' using errcode = '22023';
  end if;

  update public.posting_restrictions set lifted_at = now(), lifted_by = v_uid
   where profile_id = p_profile_id and lifted_at is null;

  insert into public.posting_restrictions (profile_id, scope, reason, ends_at, created_by)
  values (p_profile_id, p_scope::posting_restriction_scope, btrim(p_reason),
          case when p_days is not null then now() + make_interval(days => p_days) end, v_uid)
  returning id into v_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, after)
  values (v_uid, 'posting.restrict', 'profile', p_profile_id,
          jsonb_build_object('restriction_id', v_id, 'scope', p_scope, 'days', p_days, 'reason', btrim(p_reason)));

  return public._posts_account_json(p_profile_id);
end;$$;

create or replace function public.admin_lift_posting_restriction(p_restriction_id uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  v_profile uuid;
begin
  if not public.has_permission('posts.restrict') then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  update public.posting_restrictions set lifted_at = now(), lifted_by = v_uid
   where id = p_restriction_id and lifted_at is null
  returning profile_id into v_profile;
  if v_profile is null then raise exception 'restriction_not_found' using errcode = 'P0002'; end if;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, after)
  values (v_uid, 'posting.lift', 'profile', v_profile, jsonb_build_object('restriction_id', p_restriction_id));
end;$$;

create or replace function public.admin_list_posting_restrictions(p_active_only boolean default true)
returns setof jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.has_permission('posts.restrict') or public.has_permission('posts.moderate')) then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  return query
  select jsonb_build_object(
           'id', r.id, 'scope', r.scope, 'reason', r.reason, 'ends_at', r.ends_at,
           'created_at', r.created_at, 'lifted_at', r.lifted_at,
           'active', r.lifted_at is null and (r.ends_at is null or r.ends_at > now()),
           'created_by', (select full_name from public.profiles where id = r.created_by),
           'account', jsonb_build_object('profile_id', pr.id, 'name', pr.full_name, 'email', pr.email))
    from public.posting_restrictions r
    join public.profiles pr on pr.id = r.profile_id
   where not coalesce(p_active_only, true)
      or (r.lifted_at is null and (r.ends_at is null or r.ends_at > now()))
   order by r.created_at desc
   limit 500;
end;$$;

-- ---------------------------------------------------------------------
-- CONTENT-CHECK WORDS
-- ---------------------------------------------------------------------
create or replace function public.admin_list_moderation_terms()
returns setof public.moderation_terms language plpgsql stable security definer set search_path = public as $$
begin
  perform public._posts_require_moderator();
  return query select * from public.moderation_terms order by kind, term;
end;$$;

create or replace function public.admin_add_moderation_term(p_term text, p_kind text)
returns void language plpgsql volatile security definer set search_path = public as $$
declare v_uid uuid := public._posts_require_moderator();
begin
  if char_length(btrim(coalesce(p_term, ''))) < 2 then raise exception 'term_too_short' using errcode = '22023'; end if;
  insert into public.moderation_terms (term, kind, created_by)
  values (lower(btrim(p_term)), p_kind, v_uid)
  on conflict (kind, term) do nothing;
  insert into public.audit_logs (actor_id, action, entity_type, after)
  values (v_uid, 'moderation_term.add', 'moderation_term', jsonb_build_object('term', lower(btrim(p_term)), 'kind', p_kind));
end;$$;

create or replace function public.admin_remove_moderation_term(p_id uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
declare v_uid uuid := public._posts_require_moderator(); v_term text;
begin
  delete from public.moderation_terms where id = p_id returning term into v_term;
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, after)
  values (v_uid, 'moderation_term.remove', 'moderation_term', p_id, jsonb_build_object('term', v_term));
end;$$;

-- ---------------------------------------------------------------------
-- ADMIN ALERT COPY (in-app only — no email for posts, decided 2026-12-10)
-- ---------------------------------------------------------------------
insert into public.notification_templates (trigger_key, channel, subject, body_template, locale) values
  ('post.reported.admin', 'in_app',
   'A post was reported',
   'Someone reported: "{{excerpt}}". It hides automatically at {{threshold}} reports.', 'en'),
  ('post.auto_hidden.admin', 'in_app',
   'A post was hidden after {{report_count}} reports',
   '"{{excerpt}}" is hidden until you re-publish or remove it.', 'en')
on conflict (trigger_key, channel, locale) do nothing;

-- ---------------------------------------------------------------------
-- GRANTS
-- ---------------------------------------------------------------------
revoke execute on function
  public._posts_after_report(text, uuid, integer, integer),
  public._posts_report_counts(uuid),
  public._posts_require_moderator(),
  public._posts_account_json(uuid),
  public._posts_reports_json(uuid, uuid)
from public, anon, authenticated;

revoke execute on function
  public.report_post(uuid, text, text),
  public.report_post_comment(uuid, text, text),
  public.admin_posts_queue_counts(),
  public.admin_list_posts(text, text, timestamptz, uuid, integer),
  public.admin_list_post_comments(text, timestamptz, uuid, integer),
  public.admin_get_post(uuid),
  public.admin_review_post(uuid, text, text),
  public.admin_review_post_comment(uuid, text, text),
  public.admin_restrict_posting(uuid, text, integer, text),
  public.admin_lift_posting_restriction(uuid),
  public.admin_list_posting_restrictions(boolean),
  public.admin_list_moderation_terms(),
  public.admin_add_moderation_term(text, text),
  public.admin_remove_moderation_term(uuid)
from public, anon;

grant execute on function
  public.report_post(uuid, text, text),
  public.report_post_comment(uuid, text, text),
  public.admin_posts_queue_counts(),
  public.admin_list_posts(text, text, timestamptz, uuid, integer),
  public.admin_list_post_comments(text, timestamptz, uuid, integer),
  public.admin_get_post(uuid),
  public.admin_review_post(uuid, text, text),
  public.admin_review_post_comment(uuid, text, text),
  public.admin_restrict_posting(uuid, text, integer, text),
  public.admin_lift_posting_restriction(uuid),
  public.admin_list_posting_restrictions(boolean),
  public.admin_list_moderation_terms(),
  public.admin_add_moderation_term(text, text),
  public.admin_remove_moderation_term(uuid)
to authenticated;
