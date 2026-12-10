-- =====================================================================
-- Posts phase 1: create/hold rules, counters, comments, reposts, follows,
-- blocks, restrictions, limits, media checks, edit window, visibility.
-- Run against a throwaway Postgres with the migration chain applied
-- (see README.md). Everything is rolled back at the end.
-- =====================================================================
\set ON_ERROR_STOP on

begin;

do $$
declare
  v_run     text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
  v_amina   uuid := gen_random_uuid();   -- established client
  v_brian   uuid := gen_random_uuid();   -- established client + vendor owner
  v_newbie  uuid := gen_random_uuid();   -- 1-day-old client
  v_admin   uuid := gen_random_uuid();   -- super admin
  v_vendor  uuid := gen_random_uuid();
  v_res     jsonb;
  v_post    uuid;
  v_post2   uuid;
  v_vpost   uuid;
  v_ppost   uuid;
  v_quote   uuid;
  v_c1      uuid;
  v_c2      uuid;
  v_n       integer;
  v_ok      boolean;
  v_err     text;
begin
  insert into auth.users (id, instance_id, email, aud, role, raw_app_meta_data, raw_user_meta_data,
                          email_confirmed_at, created_at, updated_at)
  values
    (v_amina,  '00000000-0000-0000-0000-000000000000', 't1210-a-' || v_run || '@example.test',
     'authenticated', 'authenticated', '{}', '{"full_name":"Amina Nakato"}', now(), now(), now()),
    (v_brian,  '00000000-0000-0000-0000-000000000000', 't1210-b-' || v_run || '@example.test',
     'authenticated', 'authenticated', '{}', '{"full_name":"Brian Ssekandi"}', now(), now(), now()),
    (v_newbie, '00000000-0000-0000-0000-000000000000', 't1210-n-' || v_run || '@example.test',
     'authenticated', 'authenticated', '{}', '{"full_name":"New Person"}', now(), now(), now()),
    (v_admin,  '00000000-0000-0000-0000-000000000000', 't1210-x-' || v_run || '@example.test',
     'authenticated', 'authenticated', '{}', '{"full_name":"Staff Admin"}', now(), now(), now());

  update public.profiles set created_at = now() - interval '60 days'
   where id in (v_amina, v_brian, v_admin);
  update public.profiles set created_at = now() - interval '1 day' where id = v_newbie;

  insert into public.user_roles (profile_id, role_id)
  select v_admin, id from public.roles where key = 'super_admin';

  insert into public.vendors (id, owner_id, business_name, slug, status, visibility)
  values (v_vendor, v_brian, 'Malaika Moments', 't1210-v-' || v_run, 'active', 'public');

  -- ================================================================
  -- 1. A clean post by an established client publishes immediately.
  --    Prices and guest counts are not mistaken for phone numbers.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  v_res := public.create_post('person', 'Wedding on 12 March, budget UGX 25,000,000 for 500 guests. 0.5 acres!');
  v_post := (v_res ->> 'id')::uuid;
  assert v_res ->> 'status' = 'published', '1: clean post published, got ' || (v_res ->> 'status') || ' ' || (v_res ->> 'held_reasons');
  assert v_res -> 'author' ->> 'name' = 'Amina Nakato', '1: author is the person';
  assert (v_res -> 'viewer' ->> 'can_edit')::boolean, '1: author can edit inside window';

  -- ================================================================
  -- 2. Contact details, links and scam phrases are HELD, not rejected.
  -- ================================================================
  v_res := public.create_post('person', 'Call 0772 123 456 for bookings');
  assert v_res ->> 'status' = 'held' and v_res -> 'held_reasons' ? 'contact_details', '2: phone held';
  v_post2 := (v_res ->> 'id')::uuid;
  v_res := public.create_post('person', 'Reach me +256 701-234-567');
  assert v_res -> 'held_reasons' ? 'contact_details', '2: intl phone held';
  v_res := public.create_post('person', 'email me at amina (at) gmail.com');
  assert v_res -> 'held_reasons' ? 'contact_details', '2: obfuscated email held';
  assert cardinality(public.post_content_scan('Chat on WhatsApp')) > 0, '2: whatsapp held';
  assert 'link' = any(public.post_content_scan('see www.cheap-tents.com today')), '2: link held';
  assert 'link' = any(public.post_content_scan('visit mytents.ug now')), '2: bare domain held';
  assert 'scam' = any(public.post_content_scan('Please send money to my agent first')), '2: scam phrase held';
  assert cardinality(public.post_content_scan('Beautiful decor at Speke Resort. 10/10!')) = 0, '2: ordinary text clean';
  assert cardinality(public.post_content_scan('Order no 12345678 ready')) = 0, '2: 8-digit number is not a phone';

  -- ================================================================
  -- 3. A new account's post waits for an admin; vendor identity works.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_newbie::text, true);
  v_res := public.create_post('person', 'Hello everyone, planning my graduation party');
  assert v_res ->> 'status' = 'held' and v_res -> 'held_reasons' ? 'new_account', '3: new account held';
  begin
    perform public.create_post('vendor', 'I have no business');
    assert false, '3: non-vendor cannot post as vendor';
  exception when others then
    assert sqlerrm = 'vendor_not_active', '3: got ' || sqlerrm;
  end;

  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  v_res := public.create_post('vendor', 'Our new tent setup for 300 guests');
  v_vpost := (v_res ->> 'id')::uuid;
  assert v_res -> 'author' ->> 'kind' = 'vendor' and v_res -> 'author' ->> 'name' = 'Malaika Moments', '3: vendor label';
  v_res := public.create_post('person', 'Personal: lovely weekend');
  v_ppost := (v_res ->> 'id')::uuid;
  assert v_res -> 'author' ->> 'kind' = 'person', '3: same account can post as person';
  begin
    perform public.create_post('sinnapi', 'Official?');
    assert false, '3: vendor cannot post as Sinnapi';
  exception when others then
    assert sqlerrm = 'not_allowed_as_sinnapi', '3: got ' || sqlerrm;
  end;

  -- ================================================================
  -- 4. Visibility: other people see published posts only.
  -- ================================================================
  select count(*) into v_n from public.list_feed('for_you') f where (f ->> 'id')::uuid = v_post;
  assert v_n = 1, '4: brian sees amina''s published post';
  select count(*) into v_n from public.list_feed('for_you') f where (f ->> 'id')::uuid = v_post2;
  assert v_n = 0, '4: held post not in feed';
  begin
    perform public.get_post(v_post2);
    assert false, '4: held post not readable by others';
  exception when others then assert sqlerrm = 'post_not_found', '4: got ' || sqlerrm; end;

  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  select count(*) into v_n from public.list_author_posts('person', v_amina) f where (f ->> 'id')::uuid = v_post2;
  assert v_n = 1, '4: author sees own held post on own page';

  -- ================================================================
  -- 5. Likes count once per person and toggle back.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  v_res := public.toggle_post_like(v_post);
  assert (v_res ->> 'liked')::boolean and (v_res ->> 'like_count')::int = 1, '5: like';
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  v_res := public.toggle_post_like(v_post);
  assert (v_res ->> 'like_count')::int = 2, '5: second liker';
  v_res := public.toggle_post_like(v_post);
  assert not (v_res ->> 'liked')::boolean and (v_res ->> 'like_count')::int = 1, '5: unlike';
  begin
    perform public.toggle_post_like(v_post2);  -- own held post
    assert false, '5: cannot like a held post';
  exception when others then assert sqlerrm = 'post_not_found', '5: got ' || sqlerrm; end;

  -- ================================================================
  -- 6. Comments: one level, counters, held comments not counted,
  --    author may delete comments on own post, comments switch.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  v_res := public.add_post_comment(v_post, 'Congratulations!', null, 'vendor');
  v_c1 := (v_res ->> 'id')::uuid;
  assert v_res -> 'author' ->> 'name' = 'Malaika Moments', '6: vendor comment label';
  v_res := public.add_post_comment(v_post, 'Thank you', v_c1, 'person');
  v_c2 := (v_res ->> 'id')::uuid;
  v_res := public.add_post_comment(v_post, 'Reply to a reply', v_c2, 'person');
  assert (v_res ->> 'parent_id')::uuid = v_c1, '6: reply to reply attaches to top-level parent';
  v_res := public.add_post_comment(v_post, 'WhatsApp me 0772123456', null, 'person');
  assert v_res ->> 'status' = 'held', '6: comment with phone held';
  select comment_count into v_n from public.posts where id = v_post;
  assert v_n = 3, '6: comment_count counts published only, got ' || v_n;
  select reply_count into v_n from public.post_comments where id = v_c1;
  assert v_n = 2, '6: reply_count, got ' || v_n;

  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  select count(*) into v_n from public.list_post_comments(v_post);
  assert v_n = 1, '6: amina sees 1 top-level published comment (held one hidden), got ' || v_n;
  perform public.delete_post_comment(v_c2);   -- amina owns the post
  select comment_count into v_n from public.posts where id = v_post;
  assert v_n = 2, '6: deleting a comment decrements';
  perform public.set_post_comments_enabled(v_post, false);
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  begin
    perform public.add_post_comment(v_post, 'Hello?');
    assert false, '6: comments off';
  exception when others then assert sqlerrm = 'comments_disabled', '6: got ' || sqlerrm; end;
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  perform public.set_post_comments_enabled(v_post, true);

  -- ================================================================
  -- 7. Reposts: toggle, count, repost-of-repost hits the original, quote.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  v_res := public.toggle_repost(v_post, 'person');
  assert (v_res ->> 'reposted')::boolean and (v_res ->> 'repost_count')::int = 1, '7: repost';
  select id into v_post2 from public.posts where author_id = v_brian and kind = 'repost' and deleted_at is null;
  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  v_res := public.create_post('sinnapi', 'Great example from our community', '[]', null, null, v_post2);
  v_quote := (v_res ->> 'id')::uuid;
  assert v_res ->> 'kind' = 'quote' and (v_res -> 'original' ->> 'id')::uuid = v_post, '7: quote of a repost quotes the original';
  assert v_res -> 'author' ->> 'official' = 'true' and v_res ->> 'status' = 'published', '7: Sinnapi post published, official';
  select repost_count into v_n from public.posts where id = v_post;
  assert v_n = 2, '7: quote counts as repost, got ' || v_n;
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  v_res := public.toggle_repost(v_post, 'person');
  assert not (v_res ->> 'reposted')::boolean and (v_res ->> 'repost_count')::int = 1, '7: undo repost';

  -- ================================================================
  -- 8. Follows: business and person are separate; Following tab.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  -- The business has just posted, so it leads the "Businesses to follow" card.
  select count(*) into v_n from public.suggest_businesses_to_follow(20) s
   where (s -> 'author' ->> 'id')::uuid = v_vendor;
  assert v_n = 1, '8: suggested before following';
  v_res := public.follow_author('vendor', v_vendor);
  assert (v_res ->> 'follower_count')::int = 1, '8: follow vendor';
  select count(*) into v_n from public.suggest_businesses_to_follow(20) s
   where (s -> 'author' ->> 'id')::uuid = v_vendor;
  assert v_n = 0, '8: not suggested once followed';
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  select count(*) into v_n from public.suggest_businesses_to_follow(20) s
   where (s -> 'author' ->> 'id')::uuid = v_vendor;
  assert v_n = 0, '8: own business is never suggested';
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  select count(*) into v_n from public.list_post_categories();
  assert v_n = (select count(*) from public.service_categories where is_active), '8: categories';
  select count(*) into v_n from public.list_feed('following') f where (f ->> 'id')::uuid = v_vpost;
  assert v_n = 1, '8: following tab has the business post';
  select count(*) into v_n from public.list_feed('following') f where (f ->> 'id')::uuid = v_ppost;
  assert v_n = 0, '8: following the business does not follow the person';
  select count(*) into v_n from public.list_feed('following') f where (f ->> 'id')::uuid = v_quote;
  assert v_n = 1, '8: Sinnapi posts are in the following tab';
  v_res := public.get_post_author('vendor', v_vendor);
  assert (v_res -> 'viewer' ->> 'following')::boolean and (v_res ->> 'post_count')::int = 1, '8: author header';
  begin
    perform public.follow_author('person', v_amina);
    assert false, '8: cannot follow self';
  exception when others then assert sqlerrm = 'cannot_follow_self', '8: got ' || sqlerrm; end;

  -- ================================================================
  -- 9. Blocks hide both ways and drop follows.
  -- ================================================================
  perform public.block_author('vendor', v_vendor);   -- lands on brian
  select count(*) into v_n from public.follows where follower_id = v_amina;
  assert v_n = 0, '9: block drops follows';
  select count(*) into v_n from public.list_feed('for_you') f where (f -> 'author' ->> 'name') in ('Malaika Moments', 'Brian Ssekandi');
  assert v_n = 0, '9: blocked account''s posts gone for blocker';
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  select count(*) into v_n from public.list_feed('for_you') f where (f ->> 'id')::uuid = v_post;
  assert v_n = 0, '9: blocker''s posts gone for the blocked account';
  v_res := public.toggle_post_like(v_post);       -- removing the earlier like is allowed
  assert not (v_res ->> 'liked')::boolean, '9: unlike while blocked';
  begin
    perform public.toggle_post_like(v_post);       -- liking again is not
    assert false, '9: blocked cannot like';
  exception when others then assert sqlerrm = 'post_not_found', '9: got ' || sqlerrm; end;
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  perform public.unblock_author('vendor', v_vendor);   -- by the business id, lands on brian
  select count(*) into v_n from public.user_blocks where blocker_id = v_amina;
  assert v_n = 0, '9: unblock by business id';

  -- ================================================================
  -- 10. Posting restriction and daily limit.
  -- ================================================================
  insert into public.posting_restrictions (profile_id, scope, reason, ends_at, created_by)
  values (v_brian, 'posts', 'Spam reports', now() + interval '1 day', v_admin);
  perform set_config('request.jwt.claim.sub', v_brian::text, true);
  begin
    perform public.create_post('vendor', 'Trying anyway');
    assert false, '10: restricted';
  exception when others then assert sqlerrm = 'posting_restricted', '10: got ' || sqlerrm; end;
  v_res := public.add_post_comment(v_post, 'Comments still allowed', null, 'person');
  assert v_res ->> 'status' = 'published', '10: posts-only restriction leaves comments';
  v_res := public.my_posting_status();
  assert v_res -> 'restriction' ->> 'scope' = 'posts', '10: status shows restriction';
  update public.posting_restrictions set lifted_at = now(), lifted_by = v_admin where profile_id = v_brian;

  update public.platform_settings set value = '4'::jsonb where key = 'posts_daily_limit';
  begin
    perform public.create_post('person', 'one more');   -- brian already has 4 in 24h (incl. deleted repost)
    perform public.create_post('person', 'and another');
    assert false, '10: daily limit';
  exception when others then assert sqlerrm = 'post_limit_reached', '10: got ' || sqlerrm; end;
  update public.platform_settings set value = '20'::jsonb where key = 'posts_daily_limit';

  -- ================================================================
  -- 11. Media: ownership, real size, video held, video length.
  -- ================================================================
  insert into storage.objects (bucket_id, name, owner, owner_id, metadata) values
    ('post-media', v_amina || '/a.jpg',   v_amina, v_amina::text, '{"mimetype":"image/jpeg","size":200000}'),
    ('post-media', v_amina || '/big.png', v_amina, v_amina::text, '{"mimetype":"image/png","size":20000000}'),
    ('post-media', v_amina || '/v.mp4',   v_amina, v_amina::text, '{"mimetype":"video/mp4","size":50000000}'),
    ('post-media', v_brian || '/b.jpg',   v_brian, v_brian::text, '{"mimetype":"image/jpeg","size":1000}');
  perform set_config('request.jwt.claim.sub', v_amina::text, true);
  v_res := public.create_post('person', null, jsonb_build_array(jsonb_build_object('path', v_amina || '/a.jpg', 'alt', 'Cake')));
  assert v_res ->> 'status' = 'published' and jsonb_array_length(v_res -> 'media') = 1, '11: image post';
  begin
    perform public.create_post('person', 'x', jsonb_build_array(jsonb_build_object('path', v_brian || '/b.jpg')));
    assert false, '11: other''s file';
  exception when others then assert sqlerrm = 'media_path_not_yours', '11: got ' || sqlerrm; end;
  begin
    perform public.create_post('person', 'x', jsonb_build_array(jsonb_build_object('path', v_amina || '/big.png')));
    assert false, '11: big image';
  exception when others then assert sqlerrm = 'image_too_large', '11: got ' || sqlerrm; end;
  begin
    perform public.create_post('person', 'x', jsonb_build_array(jsonb_build_object('path', v_amina || '/v.mp4', 'duration', 120)));
    assert false, '11: long video';
  exception when others then assert sqlerrm = 'video_too_long', '11: got ' || sqlerrm; end;
  v_res := public.create_post('person', 'Our first dance', jsonb_build_array(jsonb_build_object('path', v_amina || '/v.mp4', 'duration', 45)));
  assert v_res ->> 'status' = 'held' and v_res -> 'held_reasons' ? 'video', '11: video held';
  v_res := public.create_post('person', 'Watch', '[]', 'https://www.youtube.com/watch?v=abc');
  assert v_res -> 'held_reasons' ? 'link', '11: embed held as link';
  begin
    perform public.create_post('person', 'Watch', '[]', 'https://evil.example/watch');
    assert false, '11: embed host';
  exception when others then assert sqlerrm = 'embed_not_allowed', '11: got ' || sqlerrm; end;

  -- ================================================================
  -- 12. Edit window: re-checked; adding a phone sends it back to the queue.
  -- ================================================================
  v_res := public.update_post(v_post, 'Wedding on 12 March — updated details');
  assert v_res ->> 'status' = 'published' and v_res ->> 'edited_at' is not null, '12: clean edit stays published + edited';
  v_res := public.update_post(v_post, 'Wedding — call 0772 000 111');
  assert v_res ->> 'status' = 'held', '12: edit with phone goes back to held';
  v_res := public.update_post(v_post, 'Wedding on 12 March');
  assert v_res ->> 'status' = 'published', '12: cleaning it up republishes';
  update public.posts set published_at = now() - interval '1 hour' where id = v_post;
  begin
    perform public.update_post(v_post, 'late edit');
    assert false, '12: window closed';
  exception when others then assert sqlerrm = 'edit_window_closed', '12: got ' || sqlerrm; end;

  -- ================================================================
  -- 13. A suspended business goes quiet; RLS mirrors the RPCs.
  -- ================================================================
  update public.vendors set status = 'suspended' where id = v_vendor;
  select count(*) into v_n from public.list_feed('for_you') f where (f ->> 'id')::uuid = v_vpost;
  assert v_n = 0, '13: suspended vendor''s posts hidden';
  update public.vendors set status = 'active' where id = v_vendor;

  set local role authenticated;
  select count(*) into v_n from public.posts where id = v_vpost;
  assert v_n = 1, '13: RLS shows a published post';
  select count(*) into v_n from public.posts where author_id = v_newbie;
  assert v_n = 0, '13: RLS hides another account''s held post';
  begin
    insert into public.posts (author_id, author_kind, status) values (v_amina, 'person', 'published');
    assert false, '13: no direct writes';
  exception when insufficient_privilege then null;
           when others then assert sqlerrm like '%row-level security%', '13: got ' || sqlerrm; end;
  reset role;

  -- anon cannot read the feed
  select has_function_privilege('anon', 'public.list_feed(text, timestamptz, uuid, integer)', 'execute') into v_ok;
  assert not v_ok, '13: anon cannot execute list_feed';
  select has_function_privilege('authenticated', 'public._post_card(uuid, uuid, integer)', 'execute') into v_ok;
  assert not v_ok, '13: internal helper closed';
  select has_function_privilege('anon', 'public.suggest_businesses_to_follow(integer)', 'execute') into v_ok;
  assert not v_ok, '13: anon cannot see suggestions';

  raise notice 'ALL ASSERTIONS PASSED';
end $$;

rollback;
