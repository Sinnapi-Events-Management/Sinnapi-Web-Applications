-- ============================================================================
-- Posts phase 4: what the feed page needs beside the feed itself.
--
--   * suggest_businesses_to_follow — the "Businesses to follow" card. Active
--     businesses the viewer does not follow yet, has not blocked and is not
--     blocked by, most recently active on the feed first, then the most
--     followed. A brand-new feed with no posts still gets suggestions, so the
--     ordering falls back to follower count.
--   * list_post_categories — the categories a post may be tagged with. The
--     posts kit only reaches the database through RPCs (its client is
--     duck-typed), so the list comes from here rather than a table read.
-- ============================================================================

create or replace function public.suggest_businesses_to_follow(p_limit integer default 5)
returns setof jsonb language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  return query
  with candidates as (
    select v.id,
           v.owner_id,
           (select max(p.published_at) from public.posts p
             where p.author_kind = 'vendor' and p.vendor_id = v.id
               and p.status = 'published' and p.deleted_at is null) as last_post_at,
           (select count(*) from public.follows f
             where f.target_kind = 'vendor' and f.target_id = v.id) as follower_count
      from public.vendors v
     where v.deleted_at is null
       and v.status = 'active'
       and v.owner_id <> v_uid
       and not exists (select 1 from public.follows f
                        where f.follower_id = v_uid and f.target_kind = 'vendor' and f.target_id = v.id)
       and not public.posts_blocked_between(v_uid, v.owner_id)
  )
  select jsonb_build_object(
           'author', public._posts_author_json('vendor', null, c.id),
           'follower_count', c.follower_count,
           'last_post_at', c.last_post_at)
    from candidates c
   order by c.last_post_at desc nulls last, c.follower_count desc, c.id
   limit least(greatest(coalesce(p_limit, 5), 1), 20);
end;$$;

create or replace function public.list_post_categories()
returns setof jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', c.id, 'key', c.key, 'name', c.name)
    from public.service_categories c
   where c.is_active
   order by c.name;
$$;

revoke execute on function
  public.suggest_businesses_to_follow(integer),
  public.list_post_categories()
from public, anon;

grant execute on function
  public.suggest_businesses_to_follow(integer),
  public.list_post_categories()
to authenticated;
