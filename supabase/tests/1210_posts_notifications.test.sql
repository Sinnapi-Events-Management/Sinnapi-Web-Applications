-- =====================================================================
-- Posts phase 7: who hears about likes, reposts, follows, comments and
-- moderation outcomes, and how bursts are grouped into one row.
-- Run against a throwaway Postgres with the migration chain applied
-- (see README.md). Everything is rolled back at the end.
-- =====================================================================
\set ON_ERROR_STOP on

begin;

do $$
declare
  v_run     text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
  v_amina   uuid := gen_random_uuid();   -- client, writes the posts
  v_brian   uuid := gen_random_uuid();   -- vendor owner
  v_grace   uuid := gen_random_uuid();   -- client
  v_newbie  uuid := gen_random_uuid();   -- 1-day-old client (held)
  v_admin   uuid := gen_random_uuid();   -- super admin
  v_vendor  uuid := gen_random_uuid();
  v_post    uuid;
  v_vpost   uuid;
  v_held    uuid;
  v_c1      uuid;
  v_res     jsonb;
  v_row     public.notifications%rowtype;
  v_n       integer;
begin
  insert into auth.users (id, instance_id, email, aud, role, raw_app_meta_data, raw_user_meta_data,
                          email_confirmed_at, created_at, updated_at)
  values
    (v_amina,  '00000000-0000-0000-0000-000000000000', 't1210n-a-' || v_run || '@example.test',
     'authenticated', 'authenticated', '{}', '{"full_name":"Amina Nakato"}', now(), now(), now()),
    (v_brian,  '00000000-0000-0000-0000-000000000000', 't1210n-b-' || v_run || '@example.test',
     'authenticated', 'authenticated', '{}', '{"full_name":"Brian Ssekandi"}', now(), now(), now()),
    (v_grace,  '00000000-0000-0000-0000-000000000000', 't1210n-g-' || v_run || '@example.test',
     'authenticated', 'authenticated', '{}', '{"full_name":"Grace Achieng"}', now(), now(), now()),
    (v_newbie, '00000000-0000-0000-0000-000000000000', 't1210n-n-' || v_run || '@example.test',
     'authenticated', 'authenticated', '{}', '{"full_name":"New Person"}', now(), now(), now()),
    (v_admin,  '00000000-0000-0000-0000-000000000000', 't1210n-x-' || v_run || '@example.test',
     'authenticated', 'authenticated', '{}', '{"full_name":"Staff Admin"}', now(), now(), now());

  update public.profiles set created_at = now() - interval '60 days'
   where id in (v_amina, v_brian, v_grace, v_admin);
  update public.profiles set created_at = now() - interval '1 day' where id = v_newbie;

  insert into public.user_roles (profile_id, role_id)
  select v_admin, id from public.roles where key = 'super_admin';

  insert into public.vendors (id, owner_id, business_name, slug, status, visibility)
  values (v_vendor, v_brian, 'Malaika Moments', 't1210n-v-' || v_run, 'active', 'public');

  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  v_post := (public.create_post('person', 'Our garden reception in Entebbe') ->> 'id')::uuid;
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  v_vpost := (public.create_post('vendor', 'New canopy for 300 guests') ->> 'id')::uuid;

  -- ================================================================
  -- 1. Likes group into one unread row; the same person counts once.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  perform public.toggle_post_like(v_post);
  perform set_config('request.jwt.claim.sub', v_grace::text, true);
  perform public.toggle_post_like(v_post);
  perform public.toggle_post_like(v_post);   -- unlike
  perform public.toggle_post_like(v_post);   -- like again: still one Grace
  select count(*) into v_n from public.notifications where recipient_id = v_amina and trigger_key = 'post.liked';
  assert v_n = 1, '1: likes grouped into one row, got ' || v_n;
  select * into v_row from public.notifications where recipient_id = v_amina and trigger_key = 'post.liked';
  assert (v_row.data ->> 'actor_count')::int = 2, '1: two people, got ' || (v_row.data ->> 'actor_count');
  assert v_row.title = 'Grace Achieng and Brian Ssekandi liked your post', '1: title ' || v_row.title;
  assert v_row.data ->> 'audience' = 'client', '1: client audience';
  assert v_row.data ->> 'post_id' = v_post::text, '1: deep link id';

  -- Liking your own post says nothing.
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  perform public.toggle_post_like(v_post);
  select (data ->> 'actor_count')::int into v_n from public.notifications
   where recipient_id = v_amina and trigger_key = 'post.liked';
  assert v_n = 2, '1: own like not counted';

  -- Once read, the next like starts a new row.
  update public.notifications set read_at = now() where recipient_id = v_amina and trigger_key = 'post.liked';
  perform set_config('request.jwt.claim.sub', v_newbie::text, true);
  perform public.toggle_post_like(v_post);
  select count(*) into v_n from public.notifications where recipient_id = v_amina and trigger_key = 'post.liked';
  assert v_n = 2, '1: read group closed, new row started';

  -- A business post's likes reach the owner, in the vendor portal.
  perform set_config('request.jwt.claim.sub', v_grace::text, true);
  perform public.toggle_post_like(v_vpost);
  select * into v_row from public.notifications where recipient_id = v_brian and trigger_key = 'post.liked';
  assert found and v_row.data ->> 'audience' = 'vendor', '1: business owner, vendor audience';

  -- ================================================================
  -- 2. Comments: the owner hears; a burst is one row (one WhatsApp).
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_grace::text, true);
  v_c1 := (public.add_post_comment(v_post, 'Beautiful setup!') ->> 'id')::uuid;
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  perform public.add_post_comment(v_post, 'Lovely, well done');
  select count(*) into v_n from public.notifications where recipient_id = v_amina and trigger_key = 'post.commented';
  assert v_n = 1, '2: comment burst grouped, got ' || v_n;
  select * into v_row from public.notifications where recipient_id = v_amina and trigger_key = 'post.commented';
  assert v_row.title = 'Brian Ssekandi and Grace Achieng commented on your post', '2: title ' || v_row.title;
  assert v_row.body = '“Lovely, well done”', '2: newest comment shown, got ' || coalesce(v_row.body, 'null');

  -- A reply reaches the parent's author, and the post owner too.
  perform set_config('request.jwt.claim.sub', v_newbie::text, true);
  v_res := public.add_post_comment(v_post, 'Agreed', v_c1);
  if v_res ->> 'status' = 'published' then
    select count(*) into v_n from public.notifications where recipient_id = v_grace and trigger_key = 'post.comment_replied';
    assert v_n = 1, '2: parent author told of the reply';
  end if;

  -- The owner replying to a comment on their own post: only the commenter hears.
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  perform public.add_post_comment(v_post, 'Thank you!', v_c1);
  select count(*) into v_n from public.notifications
   where recipient_id = v_grace and trigger_key = 'post.comment_replied'
     and data -> 'actor_ids' @> jsonb_build_array(v_amina);
  assert v_n = 1, '2: commenter told of the owner''s reply';

  -- ================================================================
  -- 3. Follows group per target; a business and a person separately.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_grace::text, true);
  perform public.follow_author('vendor', v_vendor);
  perform public.follow_author('person', v_brian);
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  perform public.follow_author('vendor', v_vendor);
  select * into v_row from public.notifications
   where recipient_id = v_brian and trigger_key = 'post.new_follower' and data ->> 'follow_target_kind' = 'vendor';
  assert v_row.title = 'Amina Nakato and Grace Achieng started following Malaika Moments', '3: title ' || v_row.title;
  select count(*) into v_n from public.notifications
   where recipient_id = v_brian and trigger_key = 'post.new_follower';
  assert v_n = 2, '3: business and person followers are separate rows';
  select * into v_row from public.notifications
   where recipient_id = v_brian and trigger_key = 'post.new_follower' and data ->> 'follow_target_kind' = 'person';
  assert v_row.title = 'Grace Achieng started following you', '3: person title ' || v_row.title;

  -- ================================================================
  -- 4. Reposts reach the original's author, grouped.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_grace::text, true);
  perform public.toggle_repost(v_post, 'person');
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  perform public.create_post('vendor', 'This is the look', '[]'::jsonb, null, null, v_post);
  select * into v_row from public.notifications where recipient_id = v_amina and trigger_key = 'post.reposted';
  assert (v_row.data ->> 'actor_count')::int = 2, '4: repost + quote grouped';
  assert v_row.title = 'Malaika Moments and Grace Achieng reposted your post', '4: title ' || v_row.title;

  -- ================================================================
  -- 5. Moderation outcomes reach the author.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_newbie::text, true);
  v_held := (public.create_post('person', 'First post, hello everyone') ->> 'id')::uuid;
  select count(*) into v_n from public.notifications where recipient_id = v_newbie and trigger_key = 'post.held';
  assert v_n = 1, '5: held notice';

  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  perform public.admin_review_post(v_held, 'publish');
  select count(*) into v_n from public.notifications where recipient_id = v_newbie and trigger_key = 'post.approved';
  assert v_n = 1, '5: approved notice';

  perform public.admin_review_post(v_held, 'remove', 'Spam');
  select * into v_row from public.notifications where recipient_id = v_newbie and trigger_key = 'post.removed';
  assert v_row.body like 'Reason: Spam.%', '5: removal reason in body, got ' || coalesce(v_row.body, 'null');

  perform public.admin_review_post_comment(v_c1, 'remove', 'Offensive or abusive');
  select count(*) into v_n from public.notifications where recipient_id = v_grace and trigger_key = 'post.comment_removed';
  assert v_n = 1, '5: comment removal notice';

  -- Sinnapi's own posts notify nobody.
  v_res := public.create_post('sinnapi', 'Welcome to Posts');
  perform set_config('request.jwt.claim.sub', v_grace::text, true);
  perform public.toggle_post_like((v_res ->> 'id')::uuid);
  select count(*) into v_n from public.notifications
   where trigger_key like 'post.%' and data ->> 'post_id' = v_res ->> 'id';
  assert v_n = 0, '5: Sinnapi posts are silent';

  -- No email is ever queued for posts.
  select count(*) into v_n from public.notification_templates
   where trigger_key like 'post.%' and channel = 'email';
  assert v_n = 0, '5: no email templates for posts';

  -- ================================================================
  -- 6. Nothing crosses a block.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  perform public.block_author('person', v_grace);
  update public.notifications set read_at = now() where recipient_id = v_amina;
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  -- Grace can no longer like Amina's post (it is invisible to her), so test
  -- the helper directly: a blocked pair never produces a row.
  perform public._posts_notify_grouped('post.liked', v_amina, 'client', 'post', v_post,
                                       v_grace, 'Grace Achieng', '{}'::jsonb);
  select count(*) into v_n from public.notifications where recipient_id = v_amina and read_at is null;
  assert v_n = 0, '6: blocked pair is silent';

  raise notice 'ALL ASSERTIONS PASSED';
end $$;

-- =====================================================================
-- 7. With the WhatsApp templates switched on (as after Meta approval): a
--    comment burst sends ONE WhatsApp, likes none, and no email is queued.
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); g uuid := gen_random_uuid();
  v_post uuid; v_n int; v_run text := substr(md5(random()::text),1,8);
begin
  insert into auth.users (id, instance_id, email, aud, role, raw_app_meta_data, raw_user_meta_data, email_confirmed_at, created_at, updated_at) values
   (a,'00000000-0000-0000-0000-000000000000','wa-a-'||v_run||'@example.test','authenticated','authenticated','{}','{"full_name":"Amina N"}',now(),now(),now()),
   (b,'00000000-0000-0000-0000-000000000000','wa-b-'||v_run||'@example.test','authenticated','authenticated','{}','{"full_name":"Brian S"}',now(),now(),now()),
   (g,'00000000-0000-0000-0000-000000000000','wa-g-'||v_run||'@example.test','authenticated','authenticated','{}','{"full_name":"Grace A"}',now(),now(),now());
  update public.profiles set created_at = now() - interval '60 days', phone = '+256772123456' where id in (a,b,g);
  update public.notification_templates set is_active = true where channel='whatsapp' and trigger_key like 'post.%';
  perform set_config('request.jwt.claim.sub', a::text, true);
  v_post := (public.create_post('person','Garden reception') ->> 'id')::uuid;
  perform set_config('request.jwt.claim.sub', g::text, true);
  perform public.add_post_comment(v_post, 'Lovely');
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform public.add_post_comment(v_post, 'Great work');
  perform public.toggle_post_like(v_post);
  select count(*) into v_n from public.outbox where payload->>'channel'='whatsapp' and event_type = 'post.commented';
  assert v_n = 1, 'one whatsapp for the comment burst, got ' || v_n;
  select count(*) into v_n from public.outbox where payload->>'channel'='whatsapp' and event_type = 'post.liked';
  assert v_n = 0, 'likes never whatsapp';
  select count(*) into v_n from public.outbox where payload->>'channel' is distinct from 'whatsapp' and event_type like 'post.%';
  assert v_n = 0, 'no email rows for posts';
  raise notice 'WHATSAPP BURST ASSERTIONS PASSED';
end $$;

rollback;
