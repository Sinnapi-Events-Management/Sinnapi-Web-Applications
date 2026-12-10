-- =====================================================================
-- Sinnapi — Posts, phase 1a: the data model.
--
-- A logged-in social feed for clients, vendors and Sinnapi itself. Text,
-- images and video; likes, one-level comments, plain and quote reposts,
-- follows, user-to-user blocks, reports, and admin posting restrictions.
--
-- WHO A POST IS "BY"
-- One account can be a client AND a vendor, and the product decision
-- (2026-12-10) is that the portal a post is written from decides how it is
-- labelled, and that a person and their business are followed separately:
--
--   author_kind  shown as                         follow target
--   person       profiles.full_name + avatar      ('person', profile id)
--   vendor       vendors.business_name + logo     ('vendor', vendor id)
--   sinnapi      "Sinnapi" + official badge       (not followable; in every feed)
--
-- `author_id` is ALWAYS the account that wrote it, whatever the label. Rate
-- limits, posting restrictions, blocks and "is this mine" all key on the
-- account, so a business identity cannot be used to dodge a ban on its owner.
--
-- WRITES GO THROUGH RPCs ONLY
-- There are no INSERT/UPDATE/DELETE policies on these tables for
-- `authenticated`. Every write is a SECURITY DEFINER function in 0002/0003,
-- the same shape as `send_message`, so eligibility, limits, content checks and
-- counters are enforced in one place and cannot be skipped by a direct write.
--
-- STATUS
--   published  visible to every logged-in user
--   held       waiting for an admin (content check, new account, video, link)
--   hidden     auto-hidden after enough distinct reports; waiting for an admin
--   removed    an admin took it down
-- An author deleting their own post is a soft delete (`deleted_at`), not a
-- status, so "removed by Sinnapi" and "deleted by me" stay distinguishable.
-- =====================================================================

-- ---------------------------------------------------------------------
-- ENUMS
-- ---------------------------------------------------------------------
do $$ begin
  create type post_author_kind as enum ('person', 'vendor', 'sinnapi');
exception when duplicate_object then null; end $$;

do $$ begin
  create type post_kind as enum ('original', 'repost', 'quote');
exception when duplicate_object then null; end $$;

do $$ begin
  create type post_status as enum ('published', 'held', 'hidden', 'removed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type post_media_type as enum ('image', 'video');
exception when duplicate_object then null; end $$;

do $$ begin
  create type follow_target_kind as enum ('person', 'vendor');
exception when duplicate_object then null; end $$;

do $$ begin
  create type posting_restriction_scope as enum ('posts', 'comments', 'all');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- POSTS
-- ---------------------------------------------------------------------
create table if not exists public.posts (
  id               uuid primary key default gen_random_uuid(),
  author_id        uuid not null references public.profiles(id),
  author_kind      post_author_kind not null,
  vendor_id        uuid references public.vendors(id),
  kind             post_kind not null default 'original',
  repost_of        uuid references public.posts(id),
  body             text,
  embed_url        text,
  category_id      uuid references public.service_categories(id),
  status           post_status not null,
  -- Machine reasons a post was held, e.g. {contact_details,new_account}.
  -- Shown to the moderator, never to other users.
  held_reasons     text[] not null default '{}',
  -- Human reason an admin gave when removing or hiding; shown to the author.
  status_reason    text,
  comments_enabled boolean not null default true,
  like_count       integer not null default 0 check (like_count >= 0),
  comment_count    integer not null default 0 check (comment_count >= 0),
  repost_count     integer not null default 0 check (repost_count >= 0),
  report_count     integer not null default 0 check (report_count >= 0),
  published_at     timestamptz,
  edited_at        timestamptz,
  moderated_by     uuid references public.profiles(id),
  moderated_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  deleted_at       timestamptz,
  deleted_by       uuid references public.profiles(id),

  constraint posts_body_len   check (body is null or char_length(body) <= 2000),
  constraint posts_vendor_kind check ((author_kind = 'vendor') = (vendor_id is not null)),
  -- A plain repost carries nothing of its own; a quote must say something.
  constraint posts_repost_shape check (
    case kind
      when 'original' then repost_of is null
      when 'repost'   then repost_of is not null and body is null and embed_url is null
      when 'quote'    then repost_of is not null and coalesce(btrim(body), '') <> ''
    end),
  constraint posts_embed_host check (
    embed_url is null
    or embed_url ~* '^https://(www\.|m\.)?(youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com)/')
);

comment on table public.posts is
  'Feed posts. Writes only through the posts RPCs. author_id is always the writing account; '
  'author_kind/vendor_id decide the label and the follow target.';

-- The feed: newest first by publish time (a post an admin approves later
-- surfaces then, not buried at its draft time). Keyset on (published_at, id).
create index if not exists ix_posts_feed
  on public.posts (published_at desc, id desc)
  where status = 'published' and deleted_at is null;
create index if not exists ix_posts_author   on public.posts (author_id, created_at desc);
create index if not exists ix_posts_vendor   on public.posts (vendor_id, created_at desc) where vendor_id is not null;
create index if not exists ix_posts_repost   on public.posts (repost_of) where repost_of is not null;
create index if not exists ix_posts_queue    on public.posts (status, created_at) where status in ('held', 'hidden') and deleted_at is null;
-- One live plain repost per account per post.
create unique index if not exists ux_posts_one_repost
  on public.posts (author_id, repost_of)
  where kind = 'repost' and deleted_at is null;

drop trigger if exists trg_posts_updated_at on public.posts;
create trigger trg_posts_updated_at before update on public.posts
  for each row execute function public.tg_set_updated_at();

-- ---------------------------------------------------------------------
-- MEDIA — files live in the private `post-media` bucket, read through signed
-- URLs, so a removed or held post's photos stop being reachable with it.
-- ---------------------------------------------------------------------
create table if not exists public.post_media (
  id               uuid primary key default gen_random_uuid(),
  post_id          uuid not null references public.posts(id),
  position         smallint not null check (position between 0 and 9),
  media_type       post_media_type not null,
  storage_path     text not null unique,
  mime_type        text not null,
  size_bytes       bigint not null check (size_bytes > 0),
  width            integer,
  height           integer,
  duration_seconds numeric(6,2),
  alt_text         text check (alt_text is null or char_length(alt_text) <= 300),
  created_at       timestamptz not null default now(),
  unique (post_id, position)
);
create index if not exists ix_post_media_post on public.post_media (post_id, position);

-- ---------------------------------------------------------------------
-- LIKES — physical rows; unlike is a real delete.
-- ---------------------------------------------------------------------
create table if not exists public.post_likes (
  post_id    uuid not null references public.posts(id),
  profile_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);
create index if not exists ix_post_likes_profile on public.post_likes (profile_id, created_at desc);

-- ---------------------------------------------------------------------
-- COMMENTS — one level of replies (a reply's parent is always top-level).
-- ---------------------------------------------------------------------
create table if not exists public.post_comments (
  id            uuid primary key default gen_random_uuid(),
  post_id       uuid not null references public.posts(id),
  parent_id     uuid references public.post_comments(id),
  author_id     uuid not null references public.profiles(id),
  author_kind   post_author_kind not null,
  vendor_id     uuid references public.vendors(id),
  body          text not null check (char_length(btrim(body)) between 1 and 1000),
  status        post_status not null,
  held_reasons  text[] not null default '{}',
  status_reason text,
  reply_count   integer not null default 0 check (reply_count >= 0),
  report_count  integer not null default 0 check (report_count >= 0),
  moderated_by  uuid references public.profiles(id),
  moderated_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  deleted_by    uuid references public.profiles(id),
  constraint post_comments_vendor_kind check ((author_kind = 'vendor') = (vendor_id is not null))
);
create index if not exists ix_post_comments_thread
  on public.post_comments (post_id, parent_id, created_at, id)
  where deleted_at is null;
create index if not exists ix_post_comments_author on public.post_comments (author_id, created_at desc);
create index if not exists ix_post_comments_queue
  on public.post_comments (status, created_at) where status in ('held', 'hidden') and deleted_at is null;

drop trigger if exists trg_post_comments_updated_at on public.post_comments;
create trigger trg_post_comments_updated_at before update on public.post_comments
  for each row execute function public.tg_set_updated_at();

-- ---------------------------------------------------------------------
-- FOLLOWS — a person and their business are separate targets.
-- Polymorphic target, so no FK; the follow RPC validates the target.
-- ---------------------------------------------------------------------
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id),
  target_kind follow_target_kind not null,
  target_id   uuid not null,
  created_at  timestamptz not null default now(),
  primary key (follower_id, target_kind, target_id)
);
create index if not exists ix_follows_target on public.follows (target_kind, target_id, created_at desc);

-- ---------------------------------------------------------------------
-- BLOCKS — account to account; hides each from the other in both directions.
-- ---------------------------------------------------------------------
create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id),
  blocked_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index if not exists ix_user_blocks_blocked on public.user_blocks (blocked_id);

-- ---------------------------------------------------------------------
-- REPORTS — exactly one of post / comment. One report per person per target.
-- ---------------------------------------------------------------------
create table if not exists public.post_reports (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid references public.posts(id),
  comment_id  uuid references public.post_comments(id),
  reporter_id uuid not null references public.profiles(id),
  reason      moderation_reason not null,
  details     text check (details is null or char_length(details) <= 1000),
  status      moderation_status not null default 'open',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at  timestamptz not null default now(),
  check ((post_id is null) <> (comment_id is null))
);
create unique index if not exists ux_post_reports_post
  on public.post_reports (post_id, reporter_id) where post_id is not null;
create unique index if not exists ux_post_reports_comment
  on public.post_reports (comment_id, reporter_id) where comment_id is not null;
create index if not exists ix_post_reports_open on public.post_reports (status, created_at) where status = 'open';

-- ---------------------------------------------------------------------
-- POSTING RESTRICTIONS — "blocked from posting", short of a full suspension.
-- Active = not lifted and (no end, or end in the future).
-- ---------------------------------------------------------------------
create table if not exists public.posting_restrictions (
  id         uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id),
  scope      posting_restriction_scope not null default 'all',
  reason     text not null check (char_length(btrim(reason)) between 3 and 1000),
  ends_at    timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  lifted_at  timestamptz,
  lifted_by  uuid references public.profiles(id),
  check (ends_at is null or ends_at > created_at)
);
create index if not exists ix_posting_restrictions_live
  on public.posting_restrictions (profile_id) where lifted_at is null;

-- ---------------------------------------------------------------------
-- CONTENT-CHECK TERMS — editable by moderators without a deploy.
--   profanity    → held, reason 'profanity'
--   scam_phrase  → held, reason 'scam'
-- Phone numbers, emails, messaging handles and links are matched by pattern
-- in `post_content_scan`, not listed here.
-- ---------------------------------------------------------------------
create table if not exists public.moderation_terms (
  id         uuid primary key default gen_random_uuid(),
  term       text not null,
  kind       text not null check (kind in ('profanity', 'scam_phrase')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (kind, term)
);

insert into public.moderation_terms (term, kind) values
  ('pay outside',            'scam_phrase'),
  ('pay me directly',        'scam_phrase'),
  ('pay directly',           'scam_phrase'),
  ('send money to',          'scam_phrase'),
  ('send the money to',      'scam_phrase'),
  ('pay to my number',       'scam_phrase'),
  ('my mobile money number', 'scam_phrase'),
  ('my momo number',         'scam_phrase'),
  ('deposit first',          'scam_phrase'),
  ('advance payment outside','scam_phrase'),
  ('call me on',             'scam_phrase'),
  ('inbox me on',            'scam_phrase'),
  ('dm me on',               'scam_phrase'),
  ('western union',          'scam_phrase'),
  ('gift card',              'scam_phrase'),
  ('bitcoin',                'scam_phrase'),
  ('crypto',                 'scam_phrase'),
  ('usdt',                   'scam_phrase')
on conflict (kind, term) do nothing;

-- ---------------------------------------------------------------------
-- SETTINGS — every threshold the product owner may want to tune.
-- ---------------------------------------------------------------------
insert into public.platform_settings (key, value, data_type, description) values
  ('posts_new_account_days', '7'::jsonb, 'number',
   'An account younger than this many days is "new": its posts wait for an admin and it gets the lower daily limits.'),
  ('posts_daily_limit_new', '3'::jsonb, 'number',
   'Posts (including reposts) a new account may create in any rolling 24 hours.'),
  ('posts_daily_limit', '20'::jsonb, 'number',
   'Posts (including reposts) an established account may create in any rolling 24 hours.'),
  ('post_comments_daily_limit_new', '20'::jsonb, 'number',
   'Comments a new account may write in any rolling 24 hours.'),
  ('post_comments_daily_limit', '200'::jsonb, 'number',
   'Comments an established account may write in any rolling 24 hours.'),
  ('posts_report_hide_threshold', '5'::jsonb, 'number',
   'Distinct people reporting a post (or comment) before it is hidden automatically and sent to the admin queue. Admins are alerted at the first report.'),
  ('posts_edit_window_minutes', '15'::jsonb, 'number',
   'How long after publishing an author may edit a post. An edit is checked again and marked "Edited".'),
  ('posts_max_image_bytes', '10485760'::jsonb, 'number',
   'Largest image allowed in a post, in bytes (10 MB).'),
  ('posts_max_video_bytes', '104857600'::jsonb, 'number',
   'Largest video allowed in a post, in bytes (100 MB).'),
  ('posts_max_video_seconds', '90'::jsonb, 'number',
   'Longest video allowed in a post, in seconds.')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------
-- PERMISSIONS
-- ---------------------------------------------------------------------
insert into public.permissions (key, category, description) values
  ('posts.publish',  'moderation', 'Publish feed posts as Sinnapi (official badge)'),
  ('posts.moderate', 'moderation', 'Review held, reported and hidden posts and comments; re-publish or remove them'),
  ('posts.restrict', 'moderation', 'Stop an account from posting or commenting, for a period or permanently')
on conflict (key) do nothing;

-- Super Admin's blanket grant in 0012 was a one-off cross join, so every
-- permission added later has to be granted explicitly.
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
  from public.roles r
  join public.permissions p on p.key in ('posts.publish', 'posts.moderate', 'posts.restrict')
 where r.key = 'super_admin'
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
  from public.roles r
  join public.permissions p on p.key = 'posts.moderate'
 where r.key in ('compliance', 'support')
on conflict do nothing;

-- ---------------------------------------------------------------------
-- VISIBILITY HELPERS
-- ---------------------------------------------------------------------

-- Is either account blocking the other?
create or replace function public.posts_blocked_between(p_a uuid, p_b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select p_a is not null and p_b is not null and exists (
    select 1 from public.user_blocks b
     where (b.blocker_id = p_a and b.blocked_id = p_b)
        or (b.blocker_id = p_b and b.blocked_id = p_a));
$$;

/**
 * The block check RLS policies run as the signed-in person. Always measured
 * from `auth.uid()`, so it cannot be used to ask whether two OTHER accounts
 * blocked each other (the two-argument helper stays internal).
 */
create or replace function public.posts_blocked_with(p_other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.posts_blocked_between(auth.uid(), p_other);
$$;

/**
 * Is this storage object attached to a post that still exists? Owners may
 * not delete it then: deleting and re-uploading under the same name would
 * swap an approved photo or video for anything, unchecked. Only answers for
 * the caller's own folder.
 */
create or replace function public._posts_media_in_use(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select split_part(p_name, '/', 1) = auth.uid()::text
     and exists (select 1 from public.post_media pm
                   join public.posts p on p.id = pm.post_id
                  where pm.storage_path = p_name and p.deleted_at is null);
$$;

revoke execute on function public.posts_blocked_with(uuid), public._posts_media_in_use(text)
  from public, anon;
grant execute on function public.posts_blocked_with(uuid), public._posts_media_in_use(text)
  to authenticated;

-- Can the author's posts be shown at all? A blocked, deactivated or
-- suspended account, or a business that is no longer active, goes quiet.
create or replace function public.posts_author_in_good_standing(
  p_author_id uuid, p_author_kind post_author_kind, p_vendor_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles pr
     where pr.id = p_author_id
       and pr.status = 'active')
   and (p_author_kind <> 'vendor' or exists (
    select 1 from public.vendors v
     where v.id = p_vendor_id and v.deleted_at is null and v.status = 'active'));
$$;

-- Can the signed-in user see this post? Used by RLS and the storage policy.
-- The feed RPCs inline the same rules for speed.
create or replace function public.post_is_visible(p_post_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.posts p
     where p.id = p_post_id
       and (
         p.author_id = auth.uid()
         or public.has_permission('posts.moderate')
         or (p.status = 'published'
             and p.deleted_at is null
             and public.posts_author_in_good_standing(p.author_id, p.author_kind, p.vendor_id)
             and not public.posts_blocked_between(auth.uid(), p.author_id))));
$$;

-- ---------------------------------------------------------------------
-- RLS — reads only. Writes are RPC-only.
-- ---------------------------------------------------------------------
alter table public.posts                enable row level security;
alter table public.post_media           enable row level security;
alter table public.post_likes           enable row level security;
alter table public.post_comments        enable row level security;
alter table public.follows              enable row level security;
alter table public.user_blocks          enable row level security;
alter table public.post_reports         enable row level security;
alter table public.posting_restrictions enable row level security;
alter table public.moderation_terms     enable row level security;

drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select to authenticated
  using (public.post_is_visible(id));

drop policy if exists post_media_read on public.post_media;
create policy post_media_read on public.post_media for select to authenticated
  using (public.post_is_visible(post_id));

drop policy if exists post_likes_read on public.post_likes;
create policy post_likes_read on public.post_likes for select to authenticated
  using (public.post_is_visible(post_id) and not public.posts_blocked_with(profile_id));

drop policy if exists post_comments_read on public.post_comments;
create policy post_comments_read on public.post_comments for select to authenticated
  using (
    author_id = auth.uid()
    or public.has_permission('posts.moderate')
    or (status = 'published' and deleted_at is null
        and public.post_is_visible(post_id)
        and not public.posts_blocked_with(author_id)));

-- Follower counts and lists are visible to every logged-in user (decided
-- 2026-12-10), except across a block.
drop policy if exists follows_read on public.follows;
create policy follows_read on public.follows for select to authenticated
  using (not public.posts_blocked_with(follower_id)
         and not (target_kind = 'person' and public.posts_blocked_with(target_id)));

drop policy if exists user_blocks_read on public.user_blocks;
create policy user_blocks_read on public.user_blocks for select to authenticated
  using (blocker_id = auth.uid() or public.has_permission('posts.moderate'));

drop policy if exists post_reports_read on public.post_reports;
create policy post_reports_read on public.post_reports for select to authenticated
  using (reporter_id = auth.uid() or public.has_permission('posts.moderate'));

drop policy if exists posting_restrictions_read on public.posting_restrictions;
create policy posting_restrictions_read on public.posting_restrictions for select to authenticated
  using (profile_id = auth.uid()
         or public.has_permission('posts.moderate')
         or public.has_permission('posts.restrict'));

drop policy if exists moderation_terms_read on public.moderation_terms;
create policy moderation_terms_read on public.moderation_terms for select to authenticated
  using (public.has_permission('posts.moderate'));

revoke all on public.posts, public.post_media, public.post_likes, public.post_comments,
              public.follows, public.user_blocks, public.post_reports,
              public.posting_restrictions, public.moderation_terms
  from anon;

-- Moderation detail (why a post was held, live report counts, who moderated
-- it) never reaches members through a direct table read. The portals read
-- through the RPCs; these grants only matter to someone calling PostgREST by
-- hand.
revoke select on public.posts, public.post_comments from authenticated;
grant select (id, author_id, author_kind, vendor_id, kind, repost_of, body, embed_url, category_id,
              status, comments_enabled, like_count, comment_count, repost_count, published_at,
              edited_at, created_at, updated_at, deleted_at)
  on public.posts to authenticated;
grant select (id, post_id, parent_id, author_id, author_kind, vendor_id, body, status,
              reply_count, created_at, updated_at, deleted_at)
  on public.post_comments to authenticated;

-- ---------------------------------------------------------------------
-- SOFT DELETE — same convention as every other table with deleted_at
-- (20260618000010): DELETE becomes `deleted_at = now()`.
-- ---------------------------------------------------------------------
drop trigger if exists trg_soft_delete on public.posts;
create trigger trg_soft_delete before delete on public.posts
  for each row execute function public.tg_soft_delete();
drop trigger if exists trg_soft_delete on public.post_comments;
create trigger trg_soft_delete before delete on public.post_comments
  for each row execute function public.tg_soft_delete();

-- ---------------------------------------------------------------------
-- STORAGE — private bucket, files under `<uploader uid>/...`.
-- 100 MB is the video cap; the 10 MB image cap is enforced by `create_post`
-- against the stored object's real size (an upload policy cannot see it).
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('post-media', 'post-media', false, 104857600,
   array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists postmedia_write on storage.objects;
create policy postmedia_write on storage.objects for insert to authenticated
  with check (bucket_id = 'post-media'
              and coalesce(owner::text, owner_id) = (select auth.uid()::text)
              and (storage.foldername(name))[1] = (select auth.uid()::text)
              and lower(storage.filename(name)) ~ '\.(jpe?g|png|webp|mp4|webm)$');

drop policy if exists postmedia_delete on storage.objects;
create policy postmedia_delete on storage.objects for delete to authenticated
  using (bucket_id = 'post-media'
         and ((coalesce(owner::text, owner_id) = (select auth.uid()::text)
               and not public._posts_media_in_use(name))
              or public.has_permission('posts.moderate')));

-- Read: the uploader (so a draft can preview before posting), moderators, and
-- anyone who can see the post the file belongs to.
drop policy if exists postmedia_read on storage.objects;
create policy postmedia_read on storage.objects for select to authenticated
  using (bucket_id = 'post-media'
         and (coalesce(owner::text, owner_id) = (select auth.uid()::text)
              or public.has_permission('posts.moderate')
              or exists (select 1 from public.post_media pm
                          where pm.storage_path = storage.objects.name
                            and public.post_is_visible(pm.post_id))));
