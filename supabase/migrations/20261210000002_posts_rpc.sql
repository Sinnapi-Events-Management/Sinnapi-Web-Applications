-- =====================================================================
-- Sinnapi — Posts, phase 1b: the RPCs and counters.
--
-- Every write to the posts tables goes through a function here. Each one:
--   1. resolves WHO is acting and AS WHAT (person / vendor / sinnapi),
--   2. refuses a restricted, suspended or inactive account,
--   3. applies the rolling 24-hour limits (new accounts get lower ones),
--   4. runs the content check, which HOLDS a post for an admin rather than
--      rejecting it (decided 2026-12-10: phone numbers, emails, messaging
--      handles, links, scam phrases and listed profanity are held, never
--      silently dropped), and
--   5. returns the same JSON "card" the feed returns, so the portal can drop
--      the result straight into its list.
--
-- Errors are raised as stable snake_case codes (the portals map them to
-- copy), the same contract `send_message` uses.
-- =====================================================================

-- ---------------------------------------------------------------------
-- SMALL HELPERS
-- ---------------------------------------------------------------------
create or replace function public._posts_setting_int(p_key text, p_default integer)
returns integer language sql stable security definer set search_path = public as $$
  select coalesce((public.get_setting(p_key) #>> '{}')::integer, p_default);
$$;

/**
 * Likes, follows and reports need a live account: a suspended or deactivated
 * profile (or a bot signup an admin has switched off) cannot act.
 */
create or replace function public._posts_require_active(p_uid uuid)
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if p_uid is null or not exists (select 1 from public.profiles where id = p_uid and status = 'active') then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
end;$$;

create or replace function public._posts_is_new_account(p_profile_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(
    (select pr.created_at > now() - make_interval(days => public._posts_setting_int('posts_new_account_days', 7))
       from public.profiles pr where pr.id = p_profile_id),
    true);
$$;

-- Escape a literal for use inside a regular expression.
create or replace function public._posts_regex_escape(p_text text)
returns text language sql immutable set search_path = public as $$
  select regexp_replace(p_text, '([.^$*+?()\[\]{}|\\-])', '\\\1', 'g');
$$;

/**
 * Why would this text be held for an admin? Empty array = nothing found.
 *
 *   contact_details  phone number, email address, or a messaging app/handle —
 *                    the first step of every off-platform payment scam
 *   link             any web address (YouTube/Vimeo included: links are held)
 *   scam             a listed scam phrase ("send money to", "pay directly"…)
 *   profanity        a listed word
 *
 * Phone patterns are deliberately aimed at phone shapes, not at any long
 * number, so "UGX 2,500,000" and "500 guests" pass.
 */
create or replace function public.post_content_scan(p_text text)
returns text[] language plpgsql stable security definer set search_path = public as $$
declare
  v_text    text := coalesce(p_text, '');
  v_lower   text := lower(coalesce(p_text, ''));
  v_reasons text[] := '{}';
begin
  if btrim(v_text) = '' then return v_reasons; end if;

  if v_text ~ '\+\s*\d([\s.-]?\d){7,13}'                       -- +256 772 123 456
     or v_text ~ '(^|[^\d])0\s*7([\s.-]?\d){8}($|[^\d])'          -- 0772 123456
     or v_text ~ '(^|[^\d,])256\s*7([\s.-]?\d){8}($|[^\d])'       -- 256772123456
     or v_text ~ '(^|[^\d,.])\d{10,}($|[^\d,.])'                   -- any 10+ digit run
     or v_text ~* '[a-z0-9._%+-]+\s*(@|\(at\)|\[at\])\s*[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}'
     or v_lower ~ '(^|[^a-z])(whats\s*app|watsapp|whatsap|wa\.me|telegram|t\.me|signal app|imo app|snapchat)([^a-z]|$)'
  then
    v_reasons := array_append(v_reasons, 'contact_details');
  end if;

  if v_lower ~ '(https?://|www\.)'
     or v_lower ~ '(^|[\s(])[a-z0-9-]{2,}\.(com|ug|co|net|org|io|me|ly|link|info|biz|app|site|online|xyz|shop|store)(/|[\s),.!?]|$)'
  then
    v_reasons := array_append(v_reasons, 'link');
  end if;

  if exists (select 1 from public.moderation_terms t
              where t.kind = 'scam_phrase'
                and v_lower ~ ('(^|[^a-z])' || public._posts_regex_escape(lower(t.term)) || '([^a-z]|$)'))
  then
    v_reasons := array_append(v_reasons, 'scam');
  end if;

  if exists (select 1 from public.moderation_terms t
              where t.kind = 'profanity'
                and v_lower ~ ('(^|[^a-z])' || public._posts_regex_escape(lower(t.term)) || '([^a-z]|$)'))
  then
    v_reasons := array_append(v_reasons, 'profanity');
  end if;

  return v_reasons;
end;$$;

/**
 * Who is acting, and as what. Raises when the account may not do `p_scope`
 * ('posts' or 'comments') at all.
 */
create or replace function public._posts_actor(p_as text, p_scope text)
returns table (author_kind post_author_kind, vendor_id uuid)
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  v_status profile_status;
  v_vendor uuid;
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;

  select pr.status into v_status from public.profiles pr where pr.id = v_uid;
  if v_status is distinct from 'active' then
    raise exception 'account_not_active' using errcode = '42501';
  end if;

  if exists (select 1 from public.posting_restrictions r
              where r.profile_id = v_uid
                and r.lifted_at is null
                and (r.ends_at is null or r.ends_at > now())
                and (r.scope = 'all' or r.scope::text = p_scope)) then
    raise exception 'posting_restricted' using errcode = '42501';
  end if;

  case p_as
    when 'person' then
      if not (public.has_role('client') or public.has_role('event_planner')) then
        raise exception 'not_allowed_as_person' using errcode = '42501';
      end if;
      return query select 'person'::post_author_kind, null::uuid;
    when 'vendor' then
      select v.id into v_vendor from public.vendors v
       where v.owner_id = v_uid and v.deleted_at is null and v.status = 'active'
       limit 1;
      if v_vendor is null then
        raise exception 'vendor_not_active' using errcode = '42501';
      end if;
      return query select 'vendor'::post_author_kind, v_vendor;
    when 'sinnapi' then
      if not public.has_permission('posts.publish') then
        raise exception 'not_allowed_as_sinnapi' using errcode = '42501';
      end if;
      return query select 'sinnapi'::post_author_kind, null::uuid;
    else
      raise exception 'invalid_identity' using errcode = '22023';
  end case;
end;$$;

create or replace function public._posts_author_json(
  p_kind post_author_kind, p_author_id uuid, p_vendor_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'person' then (
      select jsonb_build_object('kind', 'person', 'id', pr.id, 'name', pr.full_name,
                                'avatar_url', pr.avatar_url, 'slug', null, 'official', false)
        from public.profiles pr where pr.id = p_author_id)
    when 'vendor' then (
      select jsonb_build_object('kind', 'vendor', 'id', v.id, 'name', v.business_name,
                                'avatar_url', coalesce(v.primary_image_url, v.profile_image_url),
                                'slug', v.slug, 'official', false)
        from public.vendors v where v.id = p_vendor_id)
    else jsonb_build_object('kind', 'sinnapi', 'id', null, 'name', 'Sinnapi',
                            'avatar_url', null, 'slug', null, 'official', true)
  end;
$$;

/**
 * One post as the portals render it. `p_depth` stops a quote of a quote from
 * recursing: the original is embedded once, without its own original.
 *
 * Moderation detail (held_reasons, status_reason) is only included for the
 * author and moderators.
 */
create or replace function public._post_card(p_post_id uuid, p_viewer uuid, p_depth integer default 0)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  p          public.posts%rowtype;
  v_mine     boolean;
  v_mod      boolean := public.has_permission('posts.moderate');
  v_window   integer := public._posts_setting_int('posts_edit_window_minutes', 15);
  v_original jsonb;
  v_media    jsonb;
  v_category jsonb;
  v_follow   boolean;
begin
  select * into p from public.posts where id = p_post_id;
  if not found then return null; end if;
  v_mine := p.author_id = p_viewer;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', m.id, 'type', m.media_type, 'path', m.storage_path, 'mime', m.mime_type,
           'width', m.width, 'height', m.height, 'duration', m.duration_seconds,
           'alt', m.alt_text) order by m.position), '[]'::jsonb)
    into v_media
    from public.post_media m where m.post_id = p.id;

  if p.category_id is not null then
    select jsonb_build_object('id', c.id, 'key', c.key, 'name', c.name) into v_category
      from public.service_categories c where c.id = p.category_id;
  end if;

  if p.repost_of is not null and p_depth = 0 then
    if public.post_is_visible(p.repost_of)
       and (select o.status = 'published' and o.deleted_at is null
              from public.posts o where o.id = p.repost_of) then
      v_original := public._post_card(p.repost_of, p_viewer, 1);
    else
      v_original := jsonb_build_object('id', p.repost_of, 'unavailable', true);
    end if;
  end if;

  v_follow := case p.author_kind
    when 'person' then exists (select 1 from public.follows f where f.follower_id = p_viewer
                                  and f.target_kind = 'person' and f.target_id = p.author_id)
    when 'vendor' then exists (select 1 from public.follows f where f.follower_id = p_viewer
                                  and f.target_kind = 'vendor' and f.target_id = p.vendor_id)
    else false end;

  return jsonb_build_object(
    'id', p.id,
    'kind', p.kind,
    'status', p.status,
    'held_reasons', case when v_mine or v_mod then to_jsonb(p.held_reasons) else '[]'::jsonb end,
    'status_reason', case when v_mine or v_mod then p.status_reason end,
    'body', p.body,
    'embed_url', p.embed_url,
    'category', v_category,
    'comments_enabled', p.comments_enabled,
    'created_at', p.created_at,
    'published_at', p.published_at,
    'edited_at', p.edited_at,
    'counts', jsonb_build_object('likes', p.like_count, 'comments', p.comment_count,
                                 'reposts', p.repost_count),
    'author', public._posts_author_json(p.author_kind, p.author_id, p.vendor_id),
    'media', v_media,
    'original', v_original,
    'viewer', jsonb_build_object(
      'is_mine', v_mine,
      'liked', exists (select 1 from public.post_likes l where l.post_id = p.id and l.profile_id = p_viewer),
      'reposted', exists (select 1 from public.posts r where r.repost_of = p.id and r.kind = 'repost'
                            and r.author_id = p_viewer and r.deleted_at is null),
      'following_author', v_follow,
      'can_edit', v_mine and p.kind <> 'repost' and p.deleted_at is null
                  and p.status in ('published', 'held')
                  and now() < coalesce(p.published_at, p.created_at) + make_interval(mins => v_window))
  );
end;$$;

create or replace function public._post_comment_json(p_comment_id uuid, p_viewer uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', c.id,
    'post_id', c.post_id,
    'parent_id', c.parent_id,
    'body', c.body,
    'status', c.status,
    'held_reasons', case when c.author_id = p_viewer or public.has_permission('posts.moderate')
                         then to_jsonb(c.held_reasons) else '[]'::jsonb end,
    'reply_count', c.reply_count,
    'created_at', c.created_at,
    'author', public._posts_author_json(c.author_kind, c.author_id, c.vendor_id),
    'viewer', jsonb_build_object(
      'is_mine', c.author_id = p_viewer,
      'can_delete', c.author_id = p_viewer
                    or exists (select 1 from public.posts p where p.id = c.post_id and p.author_id = p_viewer)))
  from public.post_comments c where c.id = p_comment_id;
$$;

-- Fetch a post the viewer may act on: visible, live and published.
create or replace function public._posts_require_live(p_post_id uuid)
returns public.posts language plpgsql stable security definer set search_path = public as $$
declare p public.posts%rowtype;
begin
  select * into p from public.posts where id = p_post_id;
  if not found or p.deleted_at is not null or p.status <> 'published'
     or not public.post_is_visible(p_post_id) then
    raise exception 'post_not_found' using errcode = 'P0002';
  end if;
  return p;
end;$$;

create or replace function public._posts_check_post_limit(p_uid uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
declare v_limit integer; v_count integer;
begin
  -- Serialise one person's posts, so parallel requests cannot all count
  -- under the limit before any of them has inserted.
  perform pg_advisory_xact_lock(hashtext('posts:post-limit:' || p_uid::text));
  v_limit := case when public._posts_is_new_account(p_uid)
                  then public._posts_setting_int('posts_daily_limit_new', 3)
                  else public._posts_setting_int('posts_daily_limit', 20) end;
  -- Deleted posts still count, or delete-and-repost would reset the limit.
  select count(*) into v_count from public.posts
   where author_id = p_uid and created_at > now() - interval '24 hours'
     and author_kind <> 'sinnapi';
  if v_count >= v_limit then
    raise exception 'post_limit_reached' using errcode = '53400';
  end if;
end;$$;

-- ---------------------------------------------------------------------
-- COUNTERS — incremental, so concurrent likes never lose one another.
-- "Counts" means: published and not deleted.
-- ---------------------------------------------------------------------
create or replace function public.tg_post_likes_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set like_count = like_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.posts set like_count = greatest(like_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;$$;

drop trigger if exists trg_post_likes_count on public.post_likes;
create trigger trg_post_likes_count after insert or delete on public.post_likes
  for each row execute function public.tg_post_likes_count();

create or replace function public.tg_posts_repost_count()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_old  integer := 0;
  v_new  integer := 0;
  v_root uuid;
begin
  if tg_op = 'INSERT' then
    v_root := new.repost_of;
    v_new  := case when new.repost_of is not null and new.status = 'published' and new.deleted_at is null then 1 else 0 end;
  else
    v_root := coalesce(new.repost_of, old.repost_of);
    v_old  := case when old.repost_of is not null and old.status = 'published' and old.deleted_at is null then 1 else 0 end;
    v_new  := case when new.repost_of is not null and new.status = 'published' and new.deleted_at is null then 1 else 0 end;
  end if;
  if v_root is not null and v_new <> v_old then
    update public.posts set repost_count = greatest(repost_count + (v_new - v_old), 0) where id = v_root;
  end if;
  return null;
end;$$;

drop trigger if exists trg_posts_repost_count on public.posts;
create trigger trg_posts_repost_count after insert or update of status, deleted_at on public.posts
  for each row execute function public.tg_posts_repost_count();

create or replace function public.tg_post_comments_count()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_old integer := 0;
  v_new integer := 0;
begin
  if tg_op = 'UPDATE' then
    v_old := case when old.status = 'published' and old.deleted_at is null then 1 else 0 end;
  end if;
  v_new := case when new.status = 'published' and new.deleted_at is null then 1 else 0 end;
  if v_new <> v_old then
    update public.posts set comment_count = greatest(comment_count + (v_new - v_old), 0)
     where id = new.post_id;
    if new.parent_id is not null then
      update public.post_comments set reply_count = greatest(reply_count + (v_new - v_old), 0)
       where id = new.parent_id;
    end if;
  end if;
  return null;
end;$$;

drop trigger if exists trg_post_comments_count on public.post_comments;
create trigger trg_post_comments_count after insert or update of status, deleted_at on public.post_comments
  for each row execute function public.tg_post_comments_count();

-- ---------------------------------------------------------------------
-- CREATE
-- ---------------------------------------------------------------------

/**
 * Create an original post, or a quote repost when `p_quote_of` is given.
 *
 * `p_media` is an array of already-uploaded files in `post-media` under the
 * caller's own folder:
 *   [{ "path": "<uid>/<uuid>.jpg", "duration": 12.5, "width": 1080,
 *      "height": 1350, "alt": "Stage at night" }, ...]
 * Type and size are read from the STORED object, not from the request, so a
 * renamed or oversized file cannot slip past the caps.
 */
create or replace function public.create_post(
  p_as          text,
  p_body        text    default null,
  p_media       jsonb   default '[]'::jsonb,
  p_embed_url   text    default null,
  p_category_id uuid    default null,
  p_quote_of    uuid    default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid       uuid := auth.uid();
  v_kind      post_author_kind;
  v_vendor    uuid;
  v_body      text := nullif(btrim(coalesce(p_body, '')), '');
  v_embed     text := nullif(btrim(coalesce(p_embed_url, '')), '');
  v_media     jsonb := coalesce(p_media, '[]'::jsonb);
  v_root      uuid;
  v_reasons   text[];
  v_status    post_status;
  v_post_id   uuid;
  v_has_video boolean := false;
  m           jsonb;
  i           integer := 0;
  v_path      text;
  v_mime      text;
  v_size      bigint;
  v_type      post_media_type;
  v_duration  numeric;
begin
  select a.author_kind, a.vendor_id into v_kind, v_vendor from public._posts_actor(p_as, 'posts') a;

  if jsonb_typeof(v_media) <> 'array' then raise exception 'invalid_media' using errcode = '22023'; end if;
  if jsonb_array_length(v_media) > 10 then raise exception 'too_many_media' using errcode = '22023'; end if;
  if v_body is not null and char_length(v_body) > 2000 then
    raise exception 'post_too_long' using errcode = '22001';
  end if;
  if v_embed is not null and v_embed !~* '^https://(www\.|m\.)?(youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com)/' then
    raise exception 'embed_not_allowed' using errcode = '22023';
  end if;
  if p_category_id is not null and not exists (select 1 from public.service_categories where id = p_category_id) then
    raise exception 'invalid_category' using errcode = '22023';
  end if;

  if p_quote_of is not null then
    -- Quoting a plain repost quotes the thing it reposted.
    select coalesce(case when o.kind = 'repost' then o.repost_of end, o.id) into v_root
      from public.posts o where o.id = p_quote_of;
    perform public._posts_require_live(v_root);
    if v_body is null then raise exception 'quote_needs_text' using errcode = '22023'; end if;
  elsif v_body is null and v_embed is null and jsonb_array_length(v_media) = 0 then
    raise exception 'empty_post' using errcode = '22023';
  end if;

  if v_kind <> 'sinnapi' then
    perform public._posts_check_post_limit(v_uid);
  end if;

  insert into public.posts (author_id, author_kind, vendor_id, kind, repost_of, body, embed_url,
                            category_id, status)
  values (v_uid, v_kind, v_vendor,
          case when v_root is null then 'original' else 'quote' end::post_kind,
          v_root, v_body, v_embed, p_category_id, 'held')
  returning id into v_post_id;

  for m in select value from jsonb_array_elements(v_media) loop
    v_path := m ->> 'path';
    if v_path is null or split_part(v_path, '/', 1) <> v_uid::text then
      raise exception 'media_path_not_yours' using errcode = '42501';
    end if;

    select o.metadata ->> 'mimetype', (o.metadata ->> 'size')::bigint
      into v_mime, v_size
      from storage.objects o
     where o.bucket_id = 'post-media' and o.name = v_path
       and coalesce(o.owner::text, o.owner_id) = v_uid::text;
    if not found then raise exception 'media_not_uploaded' using errcode = '22023'; end if;
    -- Metadata is written by the storage service after the upload; fall back
    -- to the extension only when it is genuinely absent.
    v_mime := coalesce(v_mime, case
      when v_path ~* '\.jpe?g$' then 'image/jpeg' when v_path ~* '\.png$' then 'image/png'
      when v_path ~* '\.webp$' then 'image/webp' when v_path ~* '\.mp4$' then 'video/mp4'
      when v_path ~* '\.webm$' then 'video/webm' end);
    -- The size the storage service recorded, never the browser's claim.
    if v_size is null then raise exception 'media_still_processing' using errcode = '55000'; end if;

    if v_mime in ('image/jpeg', 'image/png', 'image/webp') then
      v_type := 'image';
      if v_size > public._posts_setting_int('posts_max_image_bytes', 10485760) then
        raise exception 'image_too_large' using errcode = '22023';
      end if;
    elsif v_mime in ('video/mp4', 'video/webm') then
      v_type := 'video';
      v_has_video := true;
      v_duration := nullif(m ->> 'duration', '')::numeric;
      if v_size > public._posts_setting_int('posts_max_video_bytes', 104857600) then
        raise exception 'video_too_large' using errcode = '22023';
      end if;
      if v_duration is null or v_duration > public._posts_setting_int('posts_max_video_seconds', 90) then
        raise exception 'video_too_long' using errcode = '22023';
      end if;
    else
      raise exception 'media_type_not_allowed' using errcode = '22023';
    end if;

    insert into public.post_media (post_id, position, media_type, storage_path, mime_type, size_bytes,
                                   width, height, duration_seconds, alt_text)
    values (v_post_id, i, v_type, v_path, v_mime, v_size,
            nullif(m ->> 'width', '')::integer, nullif(m ->> 'height', '')::integer,
            case when v_type = 'video' then v_duration end,
            nullif(left(btrim(coalesce(m ->> 'alt', '')), 300), ''));
    i := i + 1;
  end loop;

  if v_kind = 'sinnapi' then
    v_reasons := '{}';
  else
    -- Photo descriptions are read too: a phone number in alt text is still a
    -- phone number.
    v_reasons := public.post_content_scan(concat_ws(' ', v_body,
      (select string_agg(alt_text, ' ') from public.post_media where post_id = v_post_id)));
    if v_has_video then v_reasons := array_append(v_reasons, 'video'); end if;
    if v_embed is not null and not ('link' = any(v_reasons)) then v_reasons := array_append(v_reasons, 'link'); end if;
    if public._posts_is_new_account(v_uid) then v_reasons := array_append(v_reasons, 'new_account'); end if;
  end if;

  v_status := case when cardinality(v_reasons) = 0 then 'published' else 'held' end;

  update public.posts
     set status = v_status,
         held_reasons = v_reasons,
         published_at = case when v_status = 'published' then now() end
   where id = v_post_id;

  return public._post_card(v_post_id, v_uid);
end;$$;

/**
 * Plain repost toggle. Reposting again undoes it. Reposting a repost reposts
 * the original.
 */
create or replace function public.toggle_repost(p_post_id uuid, p_as text default 'person')
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  v_root   uuid;
  v_kind   post_author_kind;
  v_vendor uuid;
  v_mine   uuid;
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;

  select coalesce(case when o.kind = 'repost' then o.repost_of end, o.id) into v_root
    from public.posts o where o.id = p_post_id;

  select id into v_mine from public.posts
   where author_id = v_uid and repost_of = v_root and kind = 'repost' and deleted_at is null;

  if v_mine is not null then
    update public.posts set deleted_at = now(), deleted_by = v_uid where id = v_mine;
  else
    perform public._posts_require_live(v_root);
    select a.author_kind, a.vendor_id into v_kind, v_vendor from public._posts_actor(p_as, 'posts') a;
    if v_kind = 'sinnapi' then
      raise exception 'not_allowed_as_sinnapi' using errcode = '42501';
    end if;
    perform public._posts_check_post_limit(v_uid);
    insert into public.posts (author_id, author_kind, vendor_id, kind, repost_of, status, published_at)
    values (v_uid, v_kind, v_vendor, 'repost', v_root, 'published', now());
  end if;

  return jsonb_build_object(
    'reposted', v_mine is null,
    'repost_count', (select repost_count from public.posts where id = v_root));
end;$$;

-- ---------------------------------------------------------------------
-- EDIT / DELETE / COMMENTS SWITCH
-- ---------------------------------------------------------------------

/**
 * Edit text, embed or category within the edit window. Media is not editable
 * (delete and re-post instead). The edit is checked again: a published post
 * that now mentions a phone number goes back to the admin queue.
 */
create or replace function public.update_post(
  p_post_id     uuid,
  p_body        text,
  p_embed_url   text default null,
  p_category_id uuid default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  p         public.posts%rowtype;
  v_body    text := nullif(btrim(coalesce(p_body, '')), '');
  v_embed   text := nullif(btrim(coalesce(p_embed_url, '')), '');
  v_reasons text[];
  v_status  post_status;
  v_video   boolean;
begin
  select * into p from public.posts where id = p_post_id for update;
  if not found or p.author_id is distinct from v_uid or p.deleted_at is not null then
    raise exception 'post_not_found' using errcode = 'P0002';
  end if;
  if p.kind = 'repost' or p.status not in ('published', 'held') then
    raise exception 'post_not_editable' using errcode = '42501';
  end if;
  if now() >= coalesce(p.published_at, p.created_at)
              + make_interval(mins => public._posts_setting_int('posts_edit_window_minutes', 15)) then
    raise exception 'edit_window_closed' using errcode = '42501';
  end if;
  -- Still allowed to post at all?
  perform 1 from public._posts_actor(p.author_kind::text, 'posts');

  if v_body is not null and char_length(v_body) > 2000 then
    raise exception 'post_too_long' using errcode = '22001';
  end if;
  if v_embed is not null and v_embed !~* '^https://(www\.|m\.)?(youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com)/' then
    raise exception 'embed_not_allowed' using errcode = '22023';
  end if;
  if p.kind = 'quote' and v_body is null then
    raise exception 'quote_needs_text' using errcode = '22023';
  end if;
  if p.kind = 'original' and v_body is null and v_embed is null
     and not exists (select 1 from public.post_media where post_id = p.id) then
    raise exception 'empty_post' using errcode = '22023';
  end if;

  if p.author_kind = 'sinnapi' then
    v_reasons := '{}';
  else
    v_reasons := public.post_content_scan(v_body);
    if v_embed is not null and not ('link' = any(v_reasons)) then v_reasons := array_append(v_reasons, 'link'); end if;
    -- A post still waiting for its first approval keeps every reason it had.
    if p.status = 'held' then
      v_video := exists (select 1 from public.post_media where post_id = p.id and media_type = 'video');
      if v_video then v_reasons := array_append(v_reasons, 'video'); end if;
      if public._posts_is_new_account(v_uid) then v_reasons := array_append(v_reasons, 'new_account'); end if;
    end if;
  end if;
  v_status := case when cardinality(v_reasons) = 0 then 'published' else 'held' end;

  update public.posts
     set body = v_body,
         embed_url = v_embed,
         category_id = p_category_id,
         status = v_status,
         held_reasons = v_reasons,
         published_at = case when v_status = 'published' then coalesce(p.published_at, now()) else p.published_at end,
         edited_at = case when p.status = 'published' then now() else p.edited_at end
   where id = p.id;

  return public._post_card(p.id, v_uid);
end;$$;

create or replace function public.delete_post(p_post_id uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  update public.posts set deleted_at = now(), deleted_by = v_uid
   where id = p_post_id and author_id = v_uid and deleted_at is null;
  if not found then raise exception 'post_not_found' using errcode = 'P0002'; end if;
end;$$;

create or replace function public.set_post_comments_enabled(p_post_id uuid, p_enabled boolean)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  update public.posts set comments_enabled = coalesce(p_enabled, true)
   where id = p_post_id and author_id = auth.uid() and deleted_at is null;
  if not found then raise exception 'post_not_found' using errcode = 'P0002'; end if;
end;$$;

-- ---------------------------------------------------------------------
-- LIKES
-- ---------------------------------------------------------------------
create or replace function public.toggle_post_like(p_post_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_liked boolean;
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;

  delete from public.post_likes where post_id = p_post_id and profile_id = v_uid;
  if found then
    v_liked := false;
  else
    perform public._posts_require_active(v_uid);
    perform public._posts_require_live(p_post_id);
    insert into public.post_likes (post_id, profile_id) values (p_post_id, v_uid)
    on conflict do nothing;
    v_liked := true;
  end if;

  return jsonb_build_object('liked', v_liked,
                            'like_count', (select like_count from public.posts where id = p_post_id));
end;$$;

-- ---------------------------------------------------------------------
-- COMMENTS
-- ---------------------------------------------------------------------
create or replace function public.add_post_comment(
  p_post_id   uuid,
  p_body      text,
  p_parent_id uuid default null,
  p_as        text default 'person')
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  v_kind    post_author_kind;
  v_vendor  uuid;
  v_body    text := btrim(coalesce(p_body, ''));
  v_post    public.posts%rowtype;
  v_parent  public.post_comments%rowtype;
  v_limit   integer;
  v_count   integer;
  v_reasons text[];
  v_id      uuid;
begin
  select a.author_kind, a.vendor_id into v_kind, v_vendor from public._posts_actor(p_as, 'comments') a;

  if v_body = '' then raise exception 'empty_comment' using errcode = '22023'; end if;
  if char_length(v_body) > 1000 then raise exception 'comment_too_long' using errcode = '22001'; end if;

  v_post := public._posts_require_live(p_post_id);
  if not v_post.comments_enabled then
    raise exception 'comments_disabled' using errcode = '42501';
  end if;

  if p_parent_id is not null then
    select * into v_parent from public.post_comments where id = p_parent_id;
    if not found or v_parent.post_id <> p_post_id or v_parent.deleted_at is not null
       or v_parent.status <> 'published'
       or public.posts_blocked_between(v_uid, v_parent.author_id) then
      raise exception 'comment_not_found' using errcode = 'P0002';
    end if;
    -- One level only: replying to a reply attaches to its parent.
    if v_parent.parent_id is not null then p_parent_id := v_parent.parent_id; end if;
  end if;

  if v_kind <> 'sinnapi' then
    v_limit := case when public._posts_is_new_account(v_uid)
                    then public._posts_setting_int('post_comments_daily_limit_new', 20)
                    else public._posts_setting_int('post_comments_daily_limit', 200) end;
    perform pg_advisory_xact_lock(hashtext('posts:comment-limit:' || v_uid::text));
    select count(*) into v_count from public.post_comments
     where author_id = v_uid and created_at > now() - interval '24 hours';
    if v_count >= v_limit then raise exception 'comment_limit_reached' using errcode = '53400'; end if;
    v_reasons := public.post_content_scan(v_body);
  else
    v_reasons := '{}';
  end if;

  insert into public.post_comments (post_id, parent_id, author_id, author_kind, vendor_id, body,
                                    status, held_reasons)
  values (p_post_id, p_parent_id, v_uid, v_kind, v_vendor, v_body,
          case when cardinality(v_reasons) = 0 then 'published' else 'held' end::post_status,
          v_reasons)
  returning id into v_id;

  return public._post_comment_json(v_id, v_uid);
end;$$;

-- The commenter, or the author of the post it is on, may delete a comment.
create or replace function public.delete_post_comment(p_comment_id uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  update public.post_comments c set deleted_at = now(), deleted_by = v_uid
   where c.id = p_comment_id and c.deleted_at is null
     and (c.author_id = v_uid
          or exists (select 1 from public.posts p where p.id = c.post_id and p.author_id = v_uid));
  if not found then raise exception 'comment_not_found' using errcode = 'P0002'; end if;
end;$$;

/**
 * Comments on a post, oldest first. `p_parent_id` null = top-level; otherwise
 * that comment's replies. Keyset on (created_at, id).
 */
create or replace function public.list_post_comments(
  p_post_id   uuid,
  p_parent_id uuid        default null,
  p_after_at  timestamptz default null,
  p_after_id  uuid        default null,
  p_limit     integer     default 20)
returns setof jsonb language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  if not public.post_is_visible(p_post_id) then
    raise exception 'post_not_found' using errcode = 'P0002';
  end if;

  return query
  select public._post_comment_json(c.id, v_uid)
    from public.post_comments c
   where c.post_id = p_post_id
     and c.parent_id is not distinct from p_parent_id
     and c.deleted_at is null
     and (c.author_id = v_uid
          or (c.status = 'published'
              and not public.posts_blocked_between(v_uid, c.author_id)
              and public.posts_author_in_good_standing(c.author_id, c.author_kind, c.vendor_id)))
     and (p_after_at is null or (c.created_at, c.id) > (p_after_at, p_after_id))
   order by c.created_at, c.id
   limit least(greatest(coalesce(p_limit, 20), 1), 50);
end;$$;

-- ---------------------------------------------------------------------
-- READS — the feed, one post, one author's posts
-- ---------------------------------------------------------------------

/**
 * The feed. `p_tab`: 'for_you' (everyone, newest first) or 'following' (the
 * accounts and businesses I follow, my own posts, and Sinnapi's).
 * Keyset on (published_at, id): pass the last card's published_at and id.
 */
create or replace function public.list_feed(
  p_tab       text        default 'for_you',
  p_before_at timestamptz default null,
  p_before_id uuid        default null,
  p_limit     integer     default 20)
returns setof jsonb language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  if p_tab not in ('for_you', 'following') then raise exception 'invalid_tab' using errcode = '22023'; end if;

  return query
  select public._post_card(p.id, v_uid)
    from public.posts p
    join public.profiles pr on pr.id = p.author_id
    left join public.vendors v on v.id = p.vendor_id
   where p.status = 'published'
     and p.deleted_at is null
     and pr.status = 'active'
     and (p.author_kind <> 'vendor' or (v.status = 'active' and v.deleted_at is null))
     and not exists (select 1 from public.user_blocks b
                      where (b.blocker_id = v_uid and b.blocked_id = p.author_id)
                         or (b.blocker_id = p.author_id and b.blocked_id = v_uid))
     -- A plain repost of something no longer visible shows nothing at all.
     and (p.kind <> 'repost' or public.post_is_visible(p.repost_of))
     and (p_tab = 'for_you'
          or p.author_id = v_uid
          or p.author_kind = 'sinnapi'
          or exists (select 1 from public.follows f
                      where f.follower_id = v_uid
                        and ((p.author_kind = 'person' and f.target_kind = 'person' and f.target_id = p.author_id)
                          or (p.author_kind = 'vendor' and f.target_kind = 'vendor' and f.target_id = p.vendor_id))))
     and (p_before_at is null or (p.published_at, p.id) < (p_before_at, p_before_id))
   order by p.published_at desc, p.id desc
   limit least(greatest(coalesce(p_limit, 20), 1), 50);
end;$$;

create or replace function public.get_post(p_post_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  if not public.post_is_visible(p_post_id)
     or exists (select 1 from public.posts where id = p_post_id and deleted_at is not null) then
    raise exception 'post_not_found' using errcode = 'P0002';
  end if;
  return public._post_card(p_post_id, v_uid);
end;$$;

/**
 * One author's posts, newest first. The author sees their own held, hidden
 * and removed posts too (with status), so they know what is waiting.
 * Keyset on (created_at, id).
 */
create or replace function public.list_author_posts(
  p_kind      text,
  p_id        uuid,
  p_before_at timestamptz default null,
  p_before_id uuid        default null,
  p_limit     integer     default 20)
returns setof jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_owner uuid;
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  if p_kind = 'person' then
    v_owner := p_id;
  elsif p_kind = 'vendor' then
    select owner_id into v_owner from public.vendors where id = p_id;
  elsif p_kind <> 'sinnapi' then
    raise exception 'invalid_identity' using errcode = '22023';
  end if;

  return query
  select public._post_card(p.id, v_uid)
    from public.posts p
   where p.deleted_at is null
     and case p_kind
           when 'person'  then p.author_kind = 'person' and p.author_id = p_id
           when 'vendor'  then p.author_kind = 'vendor' and p.vendor_id = p_id
           else p.author_kind = 'sinnapi' end
     and ((v_owner = v_uid and p.author_kind <> 'sinnapi') or public.post_is_visible(p.id) and p.status = 'published')
     and (p.kind <> 'repost' or public.post_is_visible(p.repost_of))
     and (p_before_at is null or (p.created_at, p.id) < (p_before_at, p_before_id))
   order by p.created_at desc, p.id desc
   limit least(greatest(coalesce(p_limit, 20), 1), 50);
end;$$;

-- ---------------------------------------------------------------------
-- FOLLOWS
-- ---------------------------------------------------------------------

-- The account that owns a follow target (the vendor's owner for a business).
create or replace function public._posts_target_owner(p_kind text, p_id uuid)
returns uuid language plpgsql stable security definer set search_path = public as $$
declare v_owner uuid;
begin
  if p_kind = 'person' then
    select id into v_owner from public.profiles where id = p_id and status = 'active';
  elsif p_kind = 'vendor' then
    select owner_id into v_owner from public.vendors
     where id = p_id and deleted_at is null and status = 'active';
  else
    raise exception 'invalid_identity' using errcode = '22023';
  end if;
  if v_owner is null then raise exception 'author_not_found' using errcode = 'P0002'; end if;
  return v_owner;
end;$$;

create or replace function public.follow_author(p_kind text, p_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_owner uuid;
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  perform public._posts_require_active(v_uid);
  v_owner := public._posts_target_owner(p_kind, p_id);
  if p_kind = 'person' and v_owner = v_uid then
    raise exception 'cannot_follow_self' using errcode = '22023';
  end if;
  if public.posts_blocked_between(v_uid, v_owner) then
    raise exception 'author_not_found' using errcode = 'P0002';
  end if;
  insert into public.follows (follower_id, target_kind, target_id)
  values (v_uid, p_kind::follow_target_kind, p_id)
  on conflict do nothing;
  return jsonb_build_object('following', true,
    'follower_count', (select count(*) from public.follows
                        where target_kind = p_kind::follow_target_kind and target_id = p_id));
end;$$;

create or replace function public.unfollow_author(p_kind text, p_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  if p_kind not in ('person', 'vendor') then raise exception 'invalid_identity' using errcode = '22023'; end if;
  delete from public.follows
   where follower_id = v_uid and target_kind = p_kind::follow_target_kind and target_id = p_id;
  return jsonb_build_object('following', false,
    'follower_count', (select count(*) from public.follows
                        where target_kind = p_kind::follow_target_kind and target_id = p_id));
end;$$;

/**
 * The header of an author's page: name, picture, counts, and the viewer's
 * relationship to them.
 */
create or replace function public.get_post_author(p_kind text, p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  v_owner  uuid;
  v_author jsonb;
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;

  if p_kind = 'sinnapi' then
    return jsonb_build_object(
      'author', public._posts_author_json('sinnapi', null, null),
      'follower_count', null, 'following_count', null,
      'post_count', (select count(*) from public.posts
                      where author_kind = 'sinnapi' and status = 'published' and deleted_at is null),
      'viewer', jsonb_build_object('is_me', false, 'following', false, 'blocked', false));
  end if;

  v_owner := public._posts_target_owner(p_kind, p_id);
  if public.posts_blocked_between(v_uid, v_owner) and not exists (
       select 1 from public.user_blocks where blocker_id = v_uid and blocked_id = v_owner) then
    -- They blocked me: behave as if they are not there.
    raise exception 'author_not_found' using errcode = 'P0002';
  end if;

  v_author := public._posts_author_json(p_kind::post_author_kind,
                                        case when p_kind = 'person' then p_id end,
                                        case when p_kind = 'vendor' then p_id end);
  return jsonb_build_object(
    'author', v_author,
    'follower_count', (select count(*) from public.follows
                        where target_kind = p_kind::follow_target_kind and target_id = p_id),
    'following_count', case when p_kind = 'person'
                            then (select count(*) from public.follows where follower_id = p_id) end,
    'post_count', (select count(*) from public.posts p
                    where p.status = 'published' and p.deleted_at is null and p.kind <> 'repost'
                      and case when p_kind = 'person' then p.author_kind = 'person' and p.author_id = p_id
                               else p.author_kind = 'vendor' and p.vendor_id = p_id end),
    'viewer', jsonb_build_object(
      'is_me', v_owner = v_uid,
      'following', exists (select 1 from public.follows f where f.follower_id = v_uid
                             and f.target_kind = p_kind::follow_target_kind and f.target_id = p_id),
      'blocked', exists (select 1 from public.user_blocks where blocker_id = v_uid and blocked_id = v_owner)));
end;$$;

-- Who follows this person or business. Followers are accounts, shown by name.
create or replace function public.list_followers(
  p_kind      text,
  p_id        uuid,
  p_before_at timestamptz default null,
  p_limit     integer     default 30)
returns setof jsonb language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  if p_kind not in ('person', 'vendor') then raise exception 'invalid_identity' using errcode = '22023'; end if;
  return query
  select jsonb_build_object(
           'author', public._posts_author_json('person', pr.id, null),
           'followed_at', f.created_at,
           'viewer_following', exists (select 1 from public.follows mine
                                        where mine.follower_id = v_uid and mine.target_kind = 'person'
                                          and mine.target_id = pr.id))
    from public.follows f
    join public.profiles pr on pr.id = f.follower_id and pr.status = 'active'
   where f.target_kind = p_kind::follow_target_kind and f.target_id = p_id
     and not public.posts_blocked_between(v_uid, f.follower_id)
     and (p_before_at is null or f.created_at < p_before_at)
   order by f.created_at desc
   limit least(greatest(coalesce(p_limit, 30), 1), 100);
end;$$;

-- Who this person follows (people and businesses).
create or replace function public.list_following(
  p_profile_id uuid,
  p_before_at  timestamptz default null,
  p_limit      integer     default 30)
returns setof jsonb language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  if public.posts_blocked_between(v_uid, p_profile_id) then
    raise exception 'author_not_found' using errcode = 'P0002';
  end if;
  return query
  select jsonb_build_object(
           'author', case f.target_kind
                       when 'person' then public._posts_author_json('person', f.target_id, null)
                       else public._posts_author_json('vendor', null, f.target_id) end,
           'followed_at', f.created_at,
           'viewer_following', exists (select 1 from public.follows mine
                                        where mine.follower_id = v_uid and mine.target_kind = f.target_kind
                                          and mine.target_id = f.target_id))
    from public.follows f
   where f.follower_id = p_profile_id
     and (p_before_at is null or f.created_at < p_before_at)
     and not (f.target_kind = 'person' and public.posts_blocked_between(v_uid, f.target_id))
     and case f.target_kind
           when 'person' then exists (select 1 from public.profiles pr where pr.id = f.target_id and pr.status = 'active')
           else exists (select 1 from public.vendors v where v.id = f.target_id and v.deleted_at is null and v.status = 'active') end
   order by f.created_at desc
   limit least(greatest(coalesce(p_limit, 30), 1), 100);
end;$$;

-- ---------------------------------------------------------------------
-- BLOCKS — by person or business; always lands on the owning account.
-- Blocking also drops follows in both directions.
-- ---------------------------------------------------------------------
create or replace function public.block_author(p_kind text, p_id uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_owner uuid;
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  v_owner := public._posts_target_owner(p_kind, p_id);
  if v_owner = v_uid then raise exception 'cannot_block_self' using errcode = '22023'; end if;

  insert into public.user_blocks (blocker_id, blocked_id) values (v_uid, v_owner)
  on conflict do nothing;

  delete from public.follows f
   where (f.follower_id = v_uid
          and ((f.target_kind = 'person' and f.target_id = v_owner)
            or (f.target_kind = 'vendor' and f.target_id in (select id from public.vendors where owner_id = v_owner))))
      or (f.follower_id = v_owner
          and ((f.target_kind = 'person' and f.target_id = v_uid)
            or (f.target_kind = 'vendor' and f.target_id in (select id from public.vendors where owner_id = v_uid))));
end;$$;

create or replace function public.unblock_profile(p_profile_id uuid)
returns void language sql volatile security definer set search_path = public as $$
  delete from public.user_blocks where blocker_id = auth.uid() and blocked_id = p_profile_id;
$$;

-- Unblock from an author page, where only the person/business id is known.
-- Resolves the owner without the "active" check, so a suspended business can
-- still be unblocked.
create or replace function public.unblock_author(p_kind text, p_id uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
declare v_owner uuid;
begin
  if auth.uid() is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  if p_kind = 'person' then
    v_owner := p_id;
  elsif p_kind = 'vendor' then
    select owner_id into v_owner from public.vendors where id = p_id;
  else
    raise exception 'invalid_identity' using errcode = '22023';
  end if;
  delete from public.user_blocks where blocker_id = auth.uid() and blocked_id = v_owner;
end;$$;

create or replace function public.list_my_blocks()
returns setof jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('profile_id', pr.id, 'name', pr.full_name, 'avatar_url', pr.avatar_url,
                            'blocked_at', b.created_at)
    from public.user_blocks b
    join public.profiles pr on pr.id = b.blocked_id
   where b.blocker_id = auth.uid()
   order by b.created_at desc;
$$;

-- ---------------------------------------------------------------------
-- WHAT CAN I DO? — drives the composer (identity picker, limits, banners).
-- ---------------------------------------------------------------------
create or replace function public.my_posting_status()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_uid        uuid := auth.uid();
  v_new        boolean;
  v_identities jsonb := '[]'::jsonb;
  v_vendor     uuid;
  v_restr      jsonb;
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  v_new := public._posts_is_new_account(v_uid);

  if public.has_role('client') or public.has_role('event_planner') then
    v_identities := v_identities || public._posts_author_json('person', v_uid, null);
  end if;
  select id into v_vendor from public.vendors
   where owner_id = v_uid and deleted_at is null and status = 'active' limit 1;
  if v_vendor is not null then
    v_identities := v_identities || public._posts_author_json('vendor', null, v_vendor);
  end if;
  if public.has_permission('posts.publish') then
    v_identities := v_identities || public._posts_author_json('sinnapi', null, null);
  end if;

  select jsonb_build_object('scope', r.scope, 'ends_at', r.ends_at, 'reason', r.reason)
    into v_restr
    from public.posting_restrictions r
   where r.profile_id = v_uid and r.lifted_at is null and (r.ends_at is null or r.ends_at > now())
   order by (r.scope = 'all') desc, r.ends_at desc nulls first
   limit 1;

  return jsonb_build_object(
    'identities', v_identities,
    'account_active', (select status = 'active' from public.profiles where id = v_uid),
    'is_new_account', v_new,
    'restriction', v_restr,
    'posts_today', (select count(*) from public.posts
                     where author_id = v_uid and created_at > now() - interval '24 hours'
                       and author_kind <> 'sinnapi'),
    'posts_limit', case when v_new then public._posts_setting_int('posts_daily_limit_new', 3)
                        else public._posts_setting_int('posts_daily_limit', 20) end,
    'comments_today', (select count(*) from public.post_comments
                        where author_id = v_uid and created_at > now() - interval '24 hours'),
    'comments_limit', case when v_new then public._posts_setting_int('post_comments_daily_limit_new', 20)
                           else public._posts_setting_int('post_comments_daily_limit', 200) end,
    'edit_window_minutes', public._posts_setting_int('posts_edit_window_minutes', 15),
    'max_video_seconds', public._posts_setting_int('posts_max_video_seconds', 90),
    'max_video_bytes', public._posts_setting_int('posts_max_video_bytes', 104857600),
    'max_image_bytes', public._posts_setting_int('posts_max_image_bytes', 10485760));
end;$$;

-- ---------------------------------------------------------------------
-- GRANTS — Supabase's default privileges hand EXECUTE to anon on create, so
-- every function is closed explicitly. Internal helpers are closed to
-- `authenticated` too; only the RLS helpers and the public RPCs stay open.
-- ---------------------------------------------------------------------
revoke execute on function
  public._posts_setting_int(text, integer),
  public._posts_is_new_account(uuid),
  public._posts_regex_escape(text),
  public._posts_actor(text, text),
  public._posts_author_json(post_author_kind, uuid, uuid),
  public._post_card(uuid, uuid, integer),
  public._post_comment_json(uuid, uuid),
  public._posts_require_live(uuid),
  public._posts_check_post_limit(uuid),
  public._posts_require_active(uuid),
  public.posts_blocked_between(uuid, uuid),
  public.posts_author_in_good_standing(uuid, post_author_kind, uuid),
  public._posts_target_owner(text, uuid),
  public.post_content_scan(text),
  public.tg_post_likes_count(),
  public.tg_posts_repost_count(),
  public.tg_post_comments_count()
from public, anon, authenticated;

revoke execute on function
  public.post_is_visible(uuid),
  public.create_post(text, text, jsonb, text, uuid, uuid),
  public.toggle_repost(uuid, text),
  public.update_post(uuid, text, text, uuid),
  public.delete_post(uuid),
  public.set_post_comments_enabled(uuid, boolean),
  public.toggle_post_like(uuid),
  public.add_post_comment(uuid, text, uuid, text),
  public.delete_post_comment(uuid),
  public.list_post_comments(uuid, uuid, timestamptz, uuid, integer),
  public.list_feed(text, timestamptz, uuid, integer),
  public.get_post(uuid),
  public.list_author_posts(text, uuid, timestamptz, uuid, integer),
  public.follow_author(text, uuid),
  public.unfollow_author(text, uuid),
  public.get_post_author(text, uuid),
  public.list_followers(text, uuid, timestamptz, integer),
  public.list_following(uuid, timestamptz, integer),
  public.block_author(text, uuid),
  public.unblock_profile(uuid),
  public.unblock_author(text, uuid),
  public.list_my_blocks(),
  public.my_posting_status()
from public, anon;

grant execute on function
  public.post_is_visible(uuid),
  public.create_post(text, text, jsonb, text, uuid, uuid),
  public.toggle_repost(uuid, text),
  public.update_post(uuid, text, text, uuid),
  public.delete_post(uuid),
  public.set_post_comments_enabled(uuid, boolean),
  public.toggle_post_like(uuid),
  public.add_post_comment(uuid, text, uuid, text),
  public.delete_post_comment(uuid),
  public.list_post_comments(uuid, uuid, timestamptz, uuid, integer),
  public.list_feed(text, timestamptz, uuid, integer),
  public.get_post(uuid),
  public.list_author_posts(text, uuid, timestamptz, uuid, integer),
  public.follow_author(text, uuid),
  public.unfollow_author(text, uuid),
  public.get_post_author(text, uuid),
  public.list_followers(text, uuid, timestamptz, integer),
  public.list_following(uuid, timestamptz, integer),
  public.block_author(text, uuid),
  public.unblock_profile(uuid),
  public.unblock_author(text, uuid),
  public.list_my_blocks(),
  public.my_posting_status()
to authenticated;
