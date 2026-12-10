-- ============================================================================
-- Posts phase 7: telling people what happened to their posts.
--
-- Decided with the product owner (2026-12-10). No email for posts, ever.
--
--   post.liked           in-app, grouped         someone liked your post
--   post.reposted        in-app, grouped         someone reposted or quoted it
--   post.new_follower    in-app, grouped         someone followed you / your business
--   post.commented       in-app + WhatsApp       someone commented on your post
--   post.comment_replied in-app + WhatsApp       someone replied to your comment
--   post.held            in-app + WhatsApp       your post waits for review
--   post.approved        in-app + WhatsApp       your post is live after review
--   post.hidden          in-app + WhatsApp       reports hid your post
--   post.removed         in-app + WhatsApp       Sinnapi removed your post
--   post.comment_removed in-app                  Sinnapi removed your comment
--
-- GROUPING
-- While a grouped notification is unread, the next like (or repost, follow,
-- comment) on the same thing UPDATES that row — "Grace and 3 others liked
-- your post" — instead of adding another. It is an update, never a delete +
-- insert, because the WhatsApp and email triggers fire on INSERT: a comment
-- burst therefore sends one WhatsApp, the first, until the person reads it
-- (the same rule chat messages follow). Once read, the next one starts a new
-- row and may send again.
--
-- Sinnapi's own posts notify nobody: their author is the brand, not a person
-- waiting to hear back. Nobody is notified about their own actions, and
-- nothing is sent across a block.
--
-- WhatsApp rows are seeded by 20261210000006 (generated from
-- scripts/whatsapp/catalog.ts) and go in switched off until Meta approves them.
-- ============================================================================

-- ---------------------------------------------------------------------
-- HELPERS
-- ---------------------------------------------------------------------

/** Who hears about a post: the business owner for a business post, else the writer. */
create or replace function public._posts_recipient(p_author_kind post_author_kind, p_author_id uuid, p_vendor_id uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select case p_author_kind
           when 'vendor'  then (select owner_id from public.vendors where id = p_vendor_id)
           when 'person'  then p_author_id
           else null end;
$$;

/**
 * Which portal the link opens. A business's news goes to the vendor portal;
 * a person's goes to the vendor portal if they run a business (that is where
 * they work), else the client portal.
 */
create or replace function public._posts_audience(p_recipient uuid, p_about_business boolean)
returns text language sql stable security definer set search_path = public as $$
  select case
           when p_about_business then 'vendor'
           when exists (select 1 from public.vendors
                         where owner_id = p_recipient and deleted_at is null
                           and status = 'active') then 'vendor'
           else 'client' end;
$$;

/** A short, single-line quote of what was written, for titles and WhatsApp. */
create or replace function public._posts_excerpt(p_text text, p_len integer default 80)
returns text language sql immutable set search_path = public as $$
  select case
           when coalesce(btrim(p_text), '') = '' then 'your post'
           when char_length(regexp_replace(btrim(p_text), '\s+', ' ', 'g')) <= p_len
             then regexp_replace(btrim(p_text), '\s+', ' ', 'g')
           else rtrim(left(regexp_replace(btrim(p_text), '\s+', ' ', 'g'), p_len - 1)) || '…' end;
$$;

/** "Grace", "Grace and Brian", "Grace and 4 others". */
create or replace function public._posts_actor_summary(p_names jsonb, p_count integer)
returns text language sql immutable set search_path = public as $$
  select case
           when p_count <= 1 then coalesce(p_names ->> 0, 'Someone')
           when p_count = 2 and jsonb_array_length(p_names) >= 2
             then (p_names ->> 0) || ' and ' || (p_names ->> 1)
           else coalesce(p_names ->> 0, 'Someone') || ' and ' || (p_count - 1)
                || case when p_count - 1 = 1 then ' other' else ' others' end end;
$$;

/**
 * Add one actor to the recipient's unread notification about this thing, or
 * start a new one. `p_group_id` is what the group is about (a post, a
 * business, a person). The actor's id is kept so liking, unliking and liking
 * again counts once.
 */
create or replace function public._posts_notify_grouped(
  p_trigger    text,
  p_recipient  uuid,
  p_audience   text,
  p_group_type text,
  p_group_id   uuid,
  p_actor_id   uuid,
  p_actor_name text,
  p_payload    jsonb)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_row      public.notifications%rowtype;
  v_ids      jsonb;
  v_names    jsonb;
  v_count    integer;
  v_payload  jsonb;
  v_subject  text;
  v_body     text;
begin
  if p_recipient is null or p_actor_id is null or p_recipient = p_actor_id then return; end if;
  if public.posts_blocked_between(p_recipient, p_actor_id) then return; end if;

  select * into v_row
    from public.notifications
   where recipient_id = p_recipient
     and trigger_key = p_trigger
     and read_at is null
     and data ->> 'aggregate_id' = p_group_id::text
   order by created_at desc
   limit 1
   for update;

  if not found then
    v_payload := p_payload || jsonb_build_object(
      'actor_ids', jsonb_build_array(p_actor_id),
      'actor_names', jsonb_build_array(p_actor_name),
      'actor_count', 1,
      'actor_summary', public._posts_actor_summary(jsonb_build_array(p_actor_name), 1));
    perform public.notify_party(p_trigger, p_recipient, p_audience, p_group_type, p_group_id, v_payload);
    return;
  end if;

  v_ids := coalesce(v_row.data -> 'actor_ids', '[]'::jsonb);
  if v_ids @> jsonb_build_array(p_actor_id) then
    v_count := coalesce((v_row.data ->> 'actor_count')::int, jsonb_array_length(v_ids));
  else
    v_ids := v_ids || jsonb_build_array(p_actor_id);
    v_count := coalesce((v_row.data ->> 'actor_count')::int, 0) + 1;
  end if;

  -- The newest actor first, then the one named before; two names at most.
  select coalesce(jsonb_agg(n), '[]'::jsonb) into v_names
    from (select p_actor_name as n
          union all
          (select value #>> '{}' from jsonb_array_elements(coalesce(v_row.data -> 'actor_names', '[]'::jsonb))
            where value #>> '{}' <> p_actor_name
            limit 1)) s;

  v_payload := coalesce(v_row.data, '{}'::jsonb) || p_payload || jsonb_build_object(
    'actor_ids', v_ids,
    'actor_names', v_names,
    'actor_count', v_count,
    'actor_summary', public._posts_actor_summary(v_names, v_count));

  select subject, body_template into v_subject, v_body
    from public.resolve_notification_template(p_trigger, p_audience, 'in_app'::notification_channel, 'en');

  update public.notifications
     set data = v_payload,
         title = coalesce(nullif(btrim(public.notify_render(v_subject, v_payload)), ''), v_row.title),
         body = nullif(btrim(coalesce(public.notify_render(v_body, v_payload), '')), ''),
         created_at = now()
   where id = v_row.id;
end;$$;

/** One notice to a post's author about their own post (held, live, hidden, removed). */
create or replace function public._posts_notify_author(p_trigger text, p public.posts, p_extra jsonb default '{}'::jsonb)
returns void language plpgsql volatile security definer set search_path = public as $$
declare v_recipient uuid := public._posts_recipient(p.author_kind, p.author_id, p.vendor_id);
begin
  if v_recipient is null then return; end if;
  perform public.notify_party(
    p_trigger, v_recipient,
    public._posts_audience(v_recipient, p.author_kind = 'vendor'),
    'post', p.id,
    jsonb_build_object('post_id', p.id, 'post_excerpt', public._posts_excerpt(p.body)) || p_extra);
end;$$;

-- ---------------------------------------------------------------------
-- LIKES
-- ---------------------------------------------------------------------
create or replace function public.tg_post_likes_notify()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  p       public.posts%rowtype;
  v_owner uuid;
begin
  select * into p from public.posts where id = new.post_id;
  if not found or p.author_kind = 'sinnapi' or p.status <> 'published' then return new; end if;
  v_owner := public._posts_recipient(p.author_kind, p.author_id, p.vendor_id);
  perform public._posts_notify_grouped(
    'post.liked', v_owner, public._posts_audience(v_owner, p.author_kind = 'vendor'),
    'post', p.id, new.profile_id,
    coalesce((select full_name from public.profiles where id = new.profile_id), 'Someone'),
    jsonb_build_object('post_id', p.id, 'post_excerpt', public._posts_excerpt(p.body)));
  return new;
end;$$;

drop trigger if exists trg_post_likes_notify on public.post_likes;
create trigger trg_post_likes_notify after insert on public.post_likes
  for each row execute function public.tg_post_likes_notify();

-- ---------------------------------------------------------------------
-- POSTS: reposts reaching the original's author, and the author's own
-- moderation outcomes.
-- ---------------------------------------------------------------------
create or replace function public.tg_posts_notify()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  o         public.posts%rowtype;
  v_owner   uuid;
  v_old     post_status := case when tg_op = 'UPDATE' then old.status end;
  v_actor   text;
begin
  if new.deleted_at is not null then return new; end if;
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then return new; end if;

  -- A repost or quote going out for the first time (straight away, or after
  -- review) tells the original's author. Not when a hidden one comes back.
  if new.kind in ('repost', 'quote') and new.status = 'published'
     and (v_old is null or v_old = 'held') and new.repost_of is not null then
    select * into o from public.posts where id = new.repost_of;
    if found and o.author_kind <> 'sinnapi' and o.deleted_at is null then
      v_owner := public._posts_recipient(o.author_kind, o.author_id, o.vendor_id);
      v_actor := public._posts_author_json(new.author_kind, new.author_id, new.vendor_id) ->> 'name';
      perform public._posts_notify_grouped(
        'post.reposted', v_owner, public._posts_audience(v_owner, o.author_kind = 'vendor'),
        'post', o.id, new.author_id, coalesce(v_actor, 'Someone'),
        jsonb_build_object('post_id', o.id, 'post_excerpt', public._posts_excerpt(o.body)));
    end if;
  end if;

  -- The author's own outcomes. A plain repost has nothing to review.
  if new.kind = 'repost' or new.author_kind = 'sinnapi' then return new; end if;

  if new.status = 'held' then
    perform public._posts_notify_author('post.held', new);
  elsif new.status = 'published' and v_old in ('held', 'hidden', 'removed') then
    perform public._posts_notify_author('post.approved', new);
  elsif new.status = 'hidden' then
    perform public._posts_notify_author('post.hidden', new);
  elsif new.status = 'removed' then
    perform public._posts_notify_author('post.removed', new,
      jsonb_build_object('reason', coalesce(new.status_reason, 'It breaks the posting rules')));
  end if;
  return new;
end;$$;

drop trigger if exists trg_posts_notify on public.posts;
create trigger trg_posts_notify after insert or update of status on public.posts
  for each row execute function public.tg_posts_notify();

-- ---------------------------------------------------------------------
-- COMMENTS
-- ---------------------------------------------------------------------
create or replace function public.tg_post_comments_notify()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  p          public.posts%rowtype;
  v_owner    uuid;
  v_parent   uuid;
  v_actor    text;
  v_old      post_status := case when tg_op = 'UPDATE' then old.status end;
  v_payload  jsonb;
begin
  if new.deleted_at is not null then return new; end if;
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then return new; end if;

  if new.status = 'removed' then
    perform public.notify_party(
      'post.comment_removed', new.author_id,
      public._posts_audience(new.author_id, new.author_kind = 'vendor'),
      'post', new.post_id,
      jsonb_build_object('post_id', new.post_id, 'comment_id', new.id,
                         'comment_excerpt', public._posts_excerpt(new.body),
                         'reason', coalesce(new.status_reason, 'It breaks the posting rules')));
    return new;
  end if;

  -- Only a comment people can now see for the first time.
  if not (new.status = 'published' and (v_old is null or v_old = 'held')) then return new; end if;

  select * into p from public.posts where id = new.post_id;
  -- A comment approved after its post was hidden or removed tells nobody:
  -- the post's words would otherwise reach people who can no longer see it.
  if not found or p.deleted_at is not null or p.status <> 'published' then return new; end if;
  v_owner := public._posts_recipient(p.author_kind, p.author_id, p.vendor_id);

  v_actor := coalesce(public._posts_author_json(new.author_kind, new.author_id, new.vendor_id) ->> 'name', 'Someone');
  v_payload := jsonb_build_object('post_id', p.id, 'comment_id', new.id,
                                  'post_excerpt', public._posts_excerpt(p.body),
                                  'comment_excerpt', public._posts_excerpt(new.body, 120));

  if new.parent_id is not null then
    select author_id into v_parent from public.post_comments
     where id = new.parent_id and deleted_at is null;
    -- The post's words travel in the payload: not to someone blocked by,
    -- or blocking, the post's owner.
    if public.posts_blocked_between(v_parent, v_owner) then v_parent := null; end if;
    perform public._posts_notify_grouped(
      'post.comment_replied', v_parent, public._posts_audience(v_parent, false),
      'post_comment', new.parent_id, new.author_id, v_actor, v_payload);
  end if;

  if p.author_kind <> 'sinnapi' then
    -- Someone replying to the post owner's own comment already told them.
    if v_owner is distinct from v_parent then
      perform public._posts_notify_grouped(
        'post.commented', v_owner, public._posts_audience(v_owner, p.author_kind = 'vendor'),
        'post', p.id, new.author_id, v_actor, v_payload);
    end if;
  end if;
  return new;
end;$$;

drop trigger if exists trg_post_comments_notify on public.post_comments;
create trigger trg_post_comments_notify after insert or update of status on public.post_comments
  for each row execute function public.tg_post_comments_notify();

-- ---------------------------------------------------------------------
-- FOLLOWS
-- ---------------------------------------------------------------------
create or replace function public.tg_follows_notify()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_owner  uuid;
  v_target text;
begin
  if new.target_kind = 'vendor' then
    select owner_id, business_name into v_owner, v_target from public.vendors where id = new.target_id;
  else
    v_owner := new.target_id;
    v_target := 'you';
  end if;
  perform public._posts_notify_grouped(
    'post.new_follower', v_owner, public._posts_audience(v_owner, new.target_kind = 'vendor'),
    case when new.target_kind = 'vendor' then 'vendor' else 'profile' end, new.target_id,
    new.follower_id,
    coalesce((select full_name from public.profiles where id = new.follower_id), 'Someone'),
    jsonb_build_object('follow_target_kind', new.target_kind, 'follow_target_id', new.target_id,
                       'follow_target_label', coalesce(v_target, 'your business')));
  return new;
end;$$;

drop trigger if exists trg_follows_notify on public.follows;
create trigger trg_follows_notify after insert on public.follows
  for each row execute function public.tg_follows_notify();

-- ---------------------------------------------------------------------
-- IN-APP COPY. One row per trigger serves both audiences (the resolver
-- falls back from `trigger.audience` to the bare trigger).
-- ---------------------------------------------------------------------
insert into public.notification_templates (trigger_key, channel, subject, body_template, locale) values
  ('post.liked', 'in_app',
   '{{actor_summary}} liked your post', '“{{post_excerpt}}”', 'en'),
  ('post.reposted', 'in_app',
   '{{actor_summary}} reposted your post', '“{{post_excerpt}}”', 'en'),
  ('post.new_follower', 'in_app',
   '{{actor_summary}} started following {{follow_target_label}}',
   'See everyone on the Followers tab.', 'en'),
  ('post.commented', 'in_app',
   '{{actor_summary}} commented on your post', '“{{comment_excerpt}}”', 'en'),
  ('post.comment_replied', 'in_app',
   '{{actor_summary}} replied to your comment', '“{{comment_excerpt}}”', 'en'),
  ('post.held', 'in_app',
   'Your post is waiting for review',
   'Sinnapi checks posts with videos, links, contact details or from new accounts before they go out. Only you can see it until then.', 'en'),
  ('post.approved', 'in_app',
   'Your post is live', '“{{post_excerpt}}” is now on the feed.', 'en'),
  ('post.hidden', 'in_app',
   'Your post is hidden while Sinnapi reviews it',
   'Several people reported “{{post_excerpt}}”. Sinnapi will re-publish or remove it and let you know.', 'en'),
  ('post.removed', 'in_app',
   'Sinnapi removed your post',
   'Reason: {{reason}}. If you think this is a mistake, message Sinnapi support.', 'en'),
  ('post.comment_removed', 'in_app',
   'Sinnapi removed your comment',
   'Reason: {{reason}}. If you think this is a mistake, message Sinnapi support.', 'en')
on conflict (trigger_key, channel, locale) do nothing;

-- ---------------------------------------------------------------------
-- GRANTS: all internal.
-- ---------------------------------------------------------------------
revoke execute on function
  public._posts_recipient(post_author_kind, uuid, uuid),
  public._posts_audience(uuid, boolean),
  public._posts_excerpt(text, integer),
  public._posts_actor_summary(jsonb, integer),
  public._posts_notify_grouped(text, uuid, text, text, uuid, uuid, text, jsonb),
  public._posts_notify_author(text, public.posts, jsonb),
  public.tg_post_likes_notify(),
  public.tg_posts_notify(),
  public.tg_post_comments_notify(),
  public.tg_follows_notify()
from public, anon, authenticated;
