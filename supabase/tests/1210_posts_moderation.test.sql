-- =====================================================================
-- Posts phase 2: reports, admin alert at the first report, auto-hide at
-- the threshold (5), the review queue, re-publish/remove, restrictions,
-- the word list, and permission gates. Rolled back at the end.
-- =====================================================================
\set ON_ERROR_STOP on

begin;

do $$
declare
  v_run      text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
  v_author   uuid := gen_random_uuid();
  v_mod      uuid := gen_random_uuid();   -- support role: posts.moderate, not posts.restrict
  v_super    uuid := gen_random_uuid();
  v_rep      uuid[] := array[]::uuid[];
  v_id       uuid;
  v_post     uuid;
  v_comment  uuid;
  v_res      jsonb;
  v_n        integer;
  v_status   text;
  i          integer;
begin
  for i in 1..6 loop v_rep := v_rep || gen_random_uuid(); end loop;

  insert into auth.users (id, instance_id, email, aud, role, raw_app_meta_data, raw_user_meta_data,
                          email_confirmed_at, created_at, updated_at)
  select u.id, '00000000-0000-0000-0000-000000000000', 't1210m-' || u.n || '-' || v_run || '@example.test',
         'authenticated', 'authenticated', '{}', jsonb_build_object('full_name', 'User ' || u.n), now(), now(), now()
    from (select v_author as id, 'author' as n union all select v_mod, 'mod' union all select v_super, 'super'
          union all select unnest(v_rep), 'r' || generate_series(1, 6)) u;
  update public.profiles set created_at = now() - interval '60 days'
   where id = any(array[v_author, v_mod, v_super] || v_rep);
  insert into public.user_roles (profile_id, role_id) select v_mod, id from public.roles where key = 'support';
  insert into public.user_roles (profile_id, role_id) select v_super, id from public.roles where key = 'super_admin';

  perform set_config('request.jwt.claim.sub', v_author::text, true);
  v_post := (public.create_post('person', 'Selling decor packages, great prices') ->> 'id')::uuid;
  v_comment := (public.add_post_comment(v_post, 'Ask me anything') ->> 'id')::uuid;

  -- ================================================================
  -- 1. First report alerts the moderators; own post cannot be reported.
  -- ================================================================
  begin
    perform public.report_post(v_post, 'spam');
    assert false, '1: own post';
  exception when others then assert sqlerrm = 'cannot_report_own', '1: got ' || sqlerrm; end;

  perform set_config('request.jwt.claim.sub', v_rep[1]::text, true);
  perform public.report_post(v_post, 'scam', 'Asked me to pay outside');
  perform public.report_post(v_post, 'scam');                    -- duplicate is a no-op
  select report_count into v_n from public.posts where id = v_post;
  assert v_n = 1, '1: one report counted once';
  select count(*) into v_n from public.notifications
   where recipient_id = v_mod and trigger_key = 'post.reported' and (data ->> 'post_id')::uuid = v_post;
  assert v_n = 1, '1: moderator alerted at first report';
  select count(*) into v_n from public.notifications
   where recipient_id = v_super and trigger_key = 'post.reported';
  assert v_n = 1, '1: super admin alerted too';

  -- ================================================================
  -- 2. Still visible at 4 reports; hidden at 5; second alert.
  -- ================================================================
  for i in 2..4 loop
    perform set_config('request.jwt.claim.sub', v_rep[i]::text, true);
    perform public.report_post(v_post, 'spam');
  end loop;
  select status::text into v_status from public.posts where id = v_post;
  assert v_status = 'published', '2: 4 reports do not hide';
  select count(*) into v_n from public.notifications where recipient_id = v_mod and trigger_key = 'post.reported';
  assert v_n = 1, '2: no repeat alert for reports 2-4';

  perform set_config('request.jwt.claim.sub', v_rep[5]::text, true);
  perform public.report_post(v_post, 'abuse');
  select status::text into v_status from public.posts where id = v_post;
  assert v_status = 'hidden', '2: 5th report hides';
  select count(*) into v_n from public.notifications where recipient_id = v_mod and trigger_key = 'post.auto_hidden';
  assert v_n = 1, '2: moderator alerted on auto-hide';
  select count(*) into v_n from public.list_feed('for_you') f where (f ->> 'id')::uuid = v_post;
  assert v_n = 0, '2: hidden post leaves the feed';
  begin
    perform set_config('request.jwt.claim.sub', v_rep[6]::text, true);
    perform public.report_post(v_post, 'spam');
    assert false, '2: hidden post cannot be reported further';
  exception when others then assert sqlerrm = 'post_not_found', '2: got ' || sqlerrm; end;

  -- ================================================================
  -- 3. Queue and decisions. Non-moderators are refused.
  -- ================================================================
  begin
    perform public.admin_list_posts();
    assert false, '3: reporter cannot see the queue';
  exception when others then assert sqlerrm = 'unauthorized', '3: got ' || sqlerrm; end;

  perform set_config('request.jwt.claim.sub', v_mod::text, true);
  select count(*) into v_n from public.admin_list_posts('needs_review') q where (q -> 'post' ->> 'id')::uuid = v_post;
  assert v_n = 1, '3: hidden post in needs_review';
  select q into v_res from public.admin_list_posts('hidden') q where (q -> 'post' ->> 'id')::uuid = v_post;
  assert jsonb_array_length(v_res -> 'reports') = 5, '3: queue row carries the 5 reports';
  assert (v_res -> 'account' ->> 'profile_id')::uuid = v_author, '3: queue row carries the account';
  v_res := public.admin_posts_queue_counts();
  assert (v_res ->> 'hidden_posts')::int >= 1, '3: counts';

  v_res := public.admin_review_post(v_post, 'publish');
  assert v_res ->> 'status' = 'published', '3: re-published';
  select report_count into v_n from public.posts where id = v_post;
  assert v_n = 0, '3: report count reset';
  select count(*) into v_n from public.post_reports where post_id = v_post and status = 'dismissed';
  assert v_n = 5, '3: reports dismissed';

  -- Same reporters cannot pile on again; a new one can.
  perform set_config('request.jwt.claim.sub', v_rep[1]::text, true);
  perform public.report_post(v_post, 'spam');
  select report_count into v_n from public.posts where id = v_post;
  assert v_n = 0, '3: earlier reporter cannot re-report';
  perform set_config('request.jwt.claim.sub', v_rep[6]::text, true);
  perform public.report_post(v_post, 'spam');
  select report_count into v_n from public.posts where id = v_post;
  assert v_n = 1, '3: a new reporter counts';

  perform set_config('request.jwt.claim.sub', v_mod::text, true);
  begin
    perform public.admin_review_post(v_post, 'remove', '');
    assert false, '3: remove needs a reason';
  exception when others then assert sqlerrm = 'reason_required', '3: got ' || sqlerrm; end;
  v_res := public.admin_review_post(v_post, 'remove', 'Off-platform payment request');
  assert v_res ->> 'status' = 'removed', '3: removed';
  select count(*) into v_n from public.audit_logs where entity_type = 'post' and entity_id = v_post;
  assert v_n = 2, '3: both decisions audited';
  v_res := public.admin_get_post(v_post);
  assert jsonb_array_length(v_res -> 'history') = 2, '3: detail shows history';

  perform set_config('request.jwt.claim.sub', v_author::text, true);
  select f into v_res from public.list_author_posts('person', v_author) f where (f ->> 'id')::uuid = v_post;
  assert v_res ->> 'status' = 'removed' and v_res ->> 'status_reason' = 'Off-platform payment request',
    '3: author sees removal and reason';

  -- ================================================================
  -- 4. Comment reports and review.
  -- ================================================================
  v_post := (public.create_post('person', 'Second post') ->> 'id')::uuid;
  v_comment := (public.add_post_comment(v_post, 'My own comment') ->> 'id')::uuid;
  for i in 1..5 loop
    perform set_config('request.jwt.claim.sub', v_rep[i]::text, true);
    perform public.report_post_comment(v_comment, 'abuse');
  end loop;
  select status::text into v_status from public.post_comments where id = v_comment;
  assert v_status = 'hidden', '4: comment hidden at 5';
  select comment_count into v_n from public.posts where id = v_post;
  assert v_n = 0, '4: hidden comment no longer counted';
  perform set_config('request.jwt.claim.sub', v_mod::text, true);
  select count(*) into v_n from public.admin_list_post_comments() q where (q -> 'comment' ->> 'id')::uuid = v_comment;
  assert v_n = 1, '4: comment in queue';
  perform public.admin_review_post_comment(v_comment, 'publish');
  select comment_count into v_n from public.posts where id = v_post;
  assert v_n = 1, '4: re-published comment counted again';

  -- ================================================================
  -- 5. Restrictions need posts.restrict (support lacks it; super has it).
  -- ================================================================
  begin
    perform public.admin_restrict_posting(v_author, 'all', 7, 'Repeated scam reports');
    assert false, '5: support cannot restrict';
  exception when others then assert sqlerrm = 'unauthorized', '5: got ' || sqlerrm; end;
  perform set_config('request.jwt.claim.sub', v_super::text, true);
  v_res := public.admin_restrict_posting(v_author, 'all', 7, 'Repeated scam reports');
  assert v_res -> 'active_restriction' ->> 'scope' = 'all', '5: restricted';
  v_res := public.admin_restrict_posting(v_author, 'posts', null, 'Permanent posting ban');
  select count(*) into v_n from public.posting_restrictions where profile_id = v_author and lifted_at is null;
  assert v_n = 1, '5: one active restriction at a time';
  perform set_config('request.jwt.claim.sub', v_author::text, true);
  begin
    perform public.create_post('person', 'still here');
    assert false, '5: banned from posting';
  exception when others then assert sqlerrm = 'posting_restricted', '5: got ' || sqlerrm; end;
  perform set_config('request.jwt.claim.sub', v_super::text, true);
  select (r ->> 'id')::uuid into v_id from public.admin_list_posting_restrictions(true) r
   where (r -> 'account' ->> 'profile_id')::uuid = v_author;
  perform public.admin_lift_posting_restriction(v_id);
  perform set_config('request.jwt.claim.sub', v_author::text, true);
  perform public.create_post('person', 'back again');

  -- ================================================================
  -- 6. Word list: a new scam phrase takes effect without a deploy.
  -- ================================================================
  perform set_config('request.jwt.claim.sub', v_mod::text, true);
  perform public.admin_add_moderation_term('Lipa Kwanza', 'scam_phrase');
  perform set_config('request.jwt.claim.sub', v_author::text, true);
  v_res := public.create_post('person', 'Lipa kwanza then we deliver');
  assert v_res ->> 'status' = 'held' and v_res -> 'held_reasons' ? 'scam', '6: new term holds';

  raise notice 'ALL ASSERTIONS PASSED';
end $$;

rollback;
