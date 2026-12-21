-- Posts: business facts for the author header, and a "listed" flag.
--
-- 1. `_posts_author_json` gains `listed` for a business: true when its profile
--    is public (active + visibility 'public' + not deleted). The client portal
--    sends a business's name/logo on a post to its full profile
--    (/discover/vendors/:slug) only when this is true. A business can post
--    while hidden from Discover, and its profile link would then show
--    "Vendor not found". People and Sinnapi get `listed: false`.
--
-- 2. `get_post_author` gains `details` for a business: its primary category,
--    base city, rating and review count. These are the same facts its public
--    Discover card already shows. Null for a person and for Sinnapi.
--
-- Both are `create or replace` with unchanged signatures, so existing grants
-- carry over. They are restated at the end anyway, because recreating a
-- function has re-opened EXECUTE to anon here before
-- (see 20261210000002's GRANTS note).

create or replace function public._posts_author_json(
  p_kind post_author_kind, p_author_id uuid, p_vendor_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'person' then (
      select jsonb_build_object('kind', 'person', 'id', pr.id, 'name', pr.full_name,
                                'avatar_url', pr.avatar_url, 'slug', null, 'official', false,
                                'listed', false)
        from public.profiles pr where pr.id = p_author_id)
    when 'vendor' then (
      select jsonb_build_object('kind', 'vendor', 'id', v.id, 'name', v.business_name,
                                'avatar_url', coalesce(v.primary_image_url, v.profile_image_url),
                                'slug', v.slug, 'official', false,
                                'listed', (v.status = 'active' and v.visibility = 'public'
                                           and v.deleted_at is null))
        from public.vendors v where v.id = p_vendor_id)
    else jsonb_build_object('kind', 'sinnapi', 'id', null, 'name', 'Sinnapi',
                            'avatar_url', null, 'slug', null, 'official', true, 'listed', false)
  end;
$$;

create or replace function public.get_post_author(p_kind text, p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  v_owner  uuid;
  v_author jsonb;
  v_details jsonb;
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;

  if p_kind = 'sinnapi' then
    return jsonb_build_object(
      'author', public._posts_author_json('sinnapi', null, null),
      'follower_count', null, 'following_count', null,
      'post_count', (select count(*) from public.posts
                      where author_kind = 'sinnapi' and status = 'published' and deleted_at is null),
      'details', null,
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

  if p_kind = 'vendor' then
    select jsonb_build_object(
             'category', sc.name,
             'city', nullif(btrim(v.base_city), ''),
             'rating', case when v.review_count > 0 then v.avg_rating end,
             'review_count', v.review_count)
      into v_details
      from public.vendors v
      left join public.service_categories sc on sc.id = v.primary_category_id
     where v.id = p_id;
  end if;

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
    'details', v_details,
    'viewer', jsonb_build_object(
      'is_me', v_owner = v_uid,
      'following', exists (select 1 from public.follows f where f.follower_id = v_uid
                             and f.target_kind = p_kind::follow_target_kind and f.target_id = p_id),
      'blocked', exists (select 1 from public.user_blocks where blocker_id = v_uid and blocked_id = v_owner)));
end;$$;

revoke execute on function public._posts_author_json(post_author_kind, uuid, uuid)
  from public, anon, authenticated;
revoke execute on function public.get_post_author(text, uuid) from public, anon;
grant execute on function public.get_post_author(text, uuid) to authenticated;
