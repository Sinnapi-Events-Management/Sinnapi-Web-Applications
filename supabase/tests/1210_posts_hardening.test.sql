-- =====================================================================
-- Posts phase 8: the security review's fixes. Media cannot be swapped once
-- posted, moderation detail stays off direct reads, the block list is not an
-- oracle, alt text is checked, sizes come from storage, fresh accounts cannot
-- hide posts, inactive accounts cannot act, blocks cover the social graph.
-- Run against a throwaway Postgres with the migration chain applied
-- (see README.md). Everything is rolled back at the end.
-- =====================================================================
\set ON_ERROR_STOP on

begin;

do $$
declare
  v_run    text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
  v_amina  uuid := gen_random_uuid();   -- established client, posts
  v_brian  uuid := gen_random_uuid();   -- established client
  v_admin  uuid := gen_random_uuid();
  v_fresh  uuid[] := array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(),
                           gen_random_uuid(), gen_random_uuid()];
  v_post   uuid;
  v_res    jsonb;
  v_n      integer;
  v_ok     boolean;
  i        integer;
begin
  insert into auth.users (id, instance_id, email, aud, role, raw_app_meta_data, raw_user_meta_data,
                          email_confirmed_at, created_at, updated_at)
  select u, '00000000-0000-0000-0000-000000000000', 't1210h-' || k || '-' || v_run || '@example.test',
         'authenticated', 'authenticated', '{}', jsonb_build_object('full_name', 'User ' || k), now(), now(), now()
    from unnest(array[v_amina, v_brian, v_admin] || v_fresh) with ordinality as t(u, k);
  update public.profiles set created_at = now() - interval '60 days' where id in (v_amina, v_brian, v_admin);
  insert into public.user_roles (profile_id, role_id)
  select v_admin, id from public.roles where key = 'super_admin';

  -- ================================================================
  -- 1. A file attached to a live post cannot be deleted (and so not
  --    replaced) by its owner; a moderator still can.
  -- ================================================================
  insert into storage.objects (bucket_id, name, owner, owner_id, metadata) values
    ('post-media', v_amina || '/a.jpg', v_amina, v_amina::text, '{"mimetype":"image/jpeg","size":2000}'),
    ('post-media', v_amina || '/draft.jpg', v_amina, v_amina::text, '{"mimetype":"image/jpeg","size":2000}'),
    ('post-media', v_amina || '/nometa.jpg', v_amina, v_amina::text, null);
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  v_res := public.create_post('person', 'Our tent', jsonb_build_array(jsonb_build_object('path', v_amina || '/a.jpg')));
  v_post := (v_res ->> 'id')::uuid;
  assert v_res ->> 'status' = 'published', '1: posted';

  -- Hosted Supabase already has these; the local stand-in for the storage
  -- schema does not. Rolled back with everything else.
  alter table storage.objects enable row level security;
  grant usage on schema storage to authenticated;
  grant select, delete on storage.objects to authenticated;
  set local role authenticated;
  delete from storage.objects where bucket_id = 'post-media' and name = v_amina || '/a.jpg';
  get diagnostics v_n = row_count;
  assert v_n = 0, '1: owner cannot delete media of a live post';
  delete from storage.objects where bucket_id = 'post-media' and name = v_amina || '/draft.jpg';
  get diagnostics v_n = row_count;
  assert v_n = 1, '1: owner can still delete an unused draft';
  reset role;

  -- ================================================================
  -- 2. Size must come from storage metadata, never the request.
  -- ================================================================
  begin
    perform public.create_post('person', 'x', jsonb_build_array(
      jsonb_build_object('path', v_amina || '/nometa.jpg', 'size', 10)));
    assert false, '2: no metadata must fail';
  exception when others then assert sqlerrm = 'media_still_processing', '2: got ' || sqlerrm; end;

  -- ================================================================
  -- 3. Alt text goes through the content check.
  -- ================================================================
  insert into storage.objects (bucket_id, name, owner, owner_id, metadata) values
    ('post-media', v_amina || '/b.jpg', v_amina, v_amina::text, '{"mimetype":"image/jpeg","size":2000}');
  v_res := public.create_post('person', 'Lovely decor', jsonb_build_array(
    jsonb_build_object('path', v_amina || '/b.jpg', 'alt', 'WhatsApp me on 0772 123 456')));
  assert v_res ->> 'status' = 'held', '3: phone number in alt text holds the post';

  -- ================================================================
  -- 4. Moderation columns are not readable by members directly.
  -- ================================================================
  select has_column_privilege('authenticated', 'public.posts', 'held_reasons', 'select') into v_ok;
  assert not v_ok, '4: held_reasons closed';
  select has_column_privilege('authenticated', 'public.posts', 'report_count', 'select') into v_ok;
  assert not v_ok, '4: report_count closed';
  select has_column_privilege('authenticated', 'public.post_comments', 'moderated_by', 'select') into v_ok;
  assert not v_ok, '4: comment moderator closed';
  select has_column_privilege('authenticated', 'public.posts', 'body', 'select') into v_ok;
  assert v_ok, '4: body still readable';

  -- ================================================================
  -- 5. The two-account block check is internal.
  -- ================================================================
  select has_function_privilege('authenticated', 'public.posts_blocked_between(uuid, uuid)', 'execute') into v_ok;
  assert not v_ok, '5: posts_blocked_between closed';
  select has_function_privilege('authenticated',
    'public.posts_author_in_good_standing(uuid, post_author_kind, uuid)', 'execute') into v_ok;
  assert not v_ok, '5: good-standing check closed';

  -- ================================================================
  -- 6. Five reports from brand-new accounts alert admins but hide nothing.
  -- ================================================================
  for i in 1..5 loop
    perform set_config('request.jwt.claim.sub', v_fresh[i]::text, true);
    perform public.report_post(v_post, 'spam');
  end loop;
  assert (select status from public.posts where id = v_post) = 'published', '6: still published';
  assert (select report_count from public.posts where id = v_post) = 5, '6: all five recorded';
  select count(*) into v_n from public.notifications where recipient_id = v_admin and trigger_key = 'post.reported';
  assert v_n = 1, '6: admins alerted at the first report';

  -- ================================================================
  -- 7. Inactive accounts cannot like, follow or report.
  -- ================================================================
  update public.profiles set status = 'suspended' where id = v_brian;
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  begin
    perform public.toggle_post_like(v_post);
    assert false, '7: suspended cannot like';
  exception when others then assert sqlerrm = 'unauthorized', '7: got ' || sqlerrm; end;
  begin
    perform public.follow_author('person', v_amina);
    assert false, '7: suspended cannot follow';
  exception when others then assert sqlerrm = 'unauthorized', '7: got ' || sqlerrm; end;
  begin
    perform public.report_post(v_post, 'spam');
    assert false, '7: suspended cannot report';
  exception when others then assert sqlerrm = 'unauthorized', '7: got ' || sqlerrm; end;
  update public.profiles set status = 'active' where id = v_brian;

  -- ================================================================
  -- 8. Blocks cover who someone follows.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  perform public.block_author('person', v_brian);
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  begin
    perform public.list_following(v_amina);
    assert false, '8: blocked cannot list following';
  exception when others then assert sqlerrm = 'author_not_found', '8: got ' || sqlerrm; end;

  raise notice 'ALL ASSERTIONS PASSED';
end $$;

rollback;
