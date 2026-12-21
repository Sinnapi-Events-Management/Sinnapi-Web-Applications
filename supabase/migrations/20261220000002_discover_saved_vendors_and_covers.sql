-- =====================================================================
-- Client Discover redesign (user's answers, 2026-12-20)
--
-- 1. saved_vendors: a client's private shortlist (the heart on a card).
--    Separate from `follows` on purpose: saving sends no posts and no
--    notifications, and a client can do either without the other.
-- 2. Cards lead with a work photo: search + featured RPCs return
--    `cover_image_url` = the vendor's starred portfolio image, else their
--    first image by display order. Videos are skipped. NULL when there are no
--    photos; the card then falls back to the logo, then to initials.
-- 3. "Saved only": `p_saved_only` on the search and facet-count RPCs, so the
--    grid, its total and the sidebar counts all agree about the saved set.
--
-- Written for review; NOT applied by Claude (user applies it).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. SAVED VENDORS — physical rows; unsave is a real delete (no deleted_at,
--    so the soft-delete trigger never applies).
-- ---------------------------------------------------------------------
create table if not exists public.saved_vendors (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  vendor_id  uuid not null references public.vendors(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, vendor_id)
);
create index if not exists ix_saved_vendors_profile
  on public.saved_vendors (profile_id, created_at desc);

alter table public.saved_vendors enable row level security;

-- A shortlist is private: only its owner reads it. Writes go through the two
-- RPCs below, which check the vendor is public before saving.
drop policy if exists saved_vendors_read_own on public.saved_vendors;
create policy saved_vendors_read_own on public.saved_vendors for select to authenticated
  using (profile_id = auth.uid());

revoke all on public.saved_vendors from anon, authenticated;
grant select on public.saved_vendors to authenticated;

create or replace function public.save_vendor(p_vendor_id uuid)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  if not exists (
    select 1 from public.vendors v
    where v.id = p_vendor_id
      and v.status = 'active'
      and v.visibility = 'public'
      and v.deleted_at is null
  ) then
    raise exception 'vendor_not_found' using errcode = 'P0002';
  end if;
  insert into public.saved_vendors (profile_id, vendor_id)
  values (v_uid, p_vendor_id)
  on conflict do nothing;
  return true;
end;$$;

create or replace function public.unsave_vendor(p_vendor_id uuid)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  -- No visibility check: a client must be able to drop a vendor that has
  -- since gone private.
  delete from public.saved_vendors where profile_id = v_uid and vendor_id = p_vendor_id;
  return false;
end;$$;

revoke execute on function public.save_vendor(uuid), public.unsave_vendor(uuid) from public, anon;
grant execute on function public.save_vendor(uuid), public.unsave_vendor(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 2. Cover photo — the ONE rule, used by every RPC below.
-- ---------------------------------------------------------------------
create or replace function public._vendor_cover_url(p_vendor_id uuid)
returns text language sql stable security definer set search_path = public as $$
  select vm.url
  from public.vendor_media vm
  where vm.vendor_id = p_vendor_id
    and vm.media_type = 'image'
    and vm.deleted_at is null
    and nullif(btrim(vm.url), '') is not null
  order by vm.is_primary desc, vm.sort_order asc, vm.created_at asc
  limit 1;
$$;

comment on function public._vendor_cover_url(uuid) is
  'Internal. A vendor''s card cover: starred image, else first image by sort_order. NULL when none.';

revoke execute on function public._vendor_cover_url(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 3a. search_vendors_public — + p_saved_only, + cover_image_url.
--     Body otherwise identical to 20261213000001 (partners lead
--     "recommended"; a visitor's explicit sort is honoured).
-- ---------------------------------------------------------------------
drop function if exists public.search_vendors_public(
  text, text, text, numeric, numeric, numeric, text, boolean, integer, integer
);

create or replace function public.search_vendors_public(
  p_q                text    default null,
  p_category         text    default null,
  p_region           text    default null,
  p_price_min        numeric default null,
  p_price_max        numeric default null,
  p_min_rating       numeric default null,
  p_sort             text    default 'recommended',
  p_exclude_featured boolean default false,
  p_limit            integer default 24,
  p_offset           integer default 0,
  p_saved_only       boolean default false)
returns table (
  id                      uuid,
  slug                    text,
  business_name           text,
  base_city               text,
  biography               text,
  primary_image_url       text,
  profile_image_url       text,
  cover_image_url         text,
  starting_price          numeric,
  starting_price_currency text,
  avg_rating              numeric,
  review_count            integer,
  is_featured             boolean,
  categories              text[],
  partner_plan            text,
  partner_tier            integer,
  total_count             bigint)
language plpgsql stable security definer set search_path = public as $$
declare
  v_order text;
begin
  -- Built only from fixed strings and formatted into the query below: caller
  -- input must never be interpolated here.
  v_order := case p_sort
    when 'rating'     then 'v.avg_rating desc, v.review_count desc'
    when 'reviews'    then 'v.review_count desc, v.avg_rating desc'
    when 'price_asc'  then 'v.starting_price asc nulls last'
    when 'price_desc' then 'v.starting_price desc nulls last'
    when 'newest'     then 'v.created_at desc'
    else 'v.partner_tier desc nulls last, (v.onboarding_completed_at is not null) desc, '
      || 'v.is_featured desc, v.search_weight desc, v.avg_rating desc, v.review_count desc'
  end;

  return query execute format($q$
    with page as (
      select
        v.id, v.slug, v.business_name, v.base_city, v.biography,
        v.primary_image_url, v.profile_image_url,
        v.starting_price, v.starting_price_currency,
        v.avg_rating, v.review_count,
        (v.is_featured or pt.tier is not null) as is_featured,
        v.primary_category_id, v.search_weight, v.created_at,
        v.onboarding_completed_at,
        pt.plan_key as partner_plan,
        pt.tier     as partner_tier,
        count(*) over() as total_count
      from public._vendors_public_match($1, $2, $3, $4, $5, $6) m
      join public.vendors v on v.id = m.id
      left join lateral public._vendor_partner(v.id) pt on true
      -- The rail shows hand-featured vendors AND partners, so the grid beneath
      -- it must leave out both.
      where not ($7 and (v.is_featured or pt.tier is not null))
        -- Saved only: the caller's own shortlist. Anonymous callers have no
        -- auth.uid(), so for them this matches nothing.
        and (not $10 or exists (
          select 1 from public.saved_vendors sv
          where sv.vendor_id = v.id and sv.profile_id = auth.uid()
        ))
    ), ranked as (
      select * from page v
      order by
        %1$s,
        v.onboarding_completed_at desc nulls last,
        v.created_at desc,
        v.business_name asc,
        v.id asc
      limit $8 offset $9
    )
    select
      v.id, v.slug, v.business_name, v.base_city, v.biography,
      v.primary_image_url, v.profile_image_url,
      public._vendor_cover_url(v.id) as cover_image_url,
      v.starting_price, v.starting_price_currency,
      v.avg_rating, v.review_count, v.is_featured,
      coalesce(cat.names, array[]::text[]) as categories,
      v.partner_plan, v.partner_tier,
      v.total_count
    from ranked v
    left join lateral (
      select array_agg(c.name order by c.name) as names
      from (
        select distinct sc.name
        from public.service_categories sc
        where sc.is_active
          and (
            sc.id = v.primary_category_id
            or exists (
              select 1
              from public.vendor_services vs
              where vs.vendor_id = v.id
                and vs.category_id = sc.id
                and vs.is_active
                and vs.deleted_at is null
            )
          )
      ) c
    ) cat on true
    order by
      %1$s,
      v.onboarding_completed_at desc nulls last,
      v.created_at desc,
      v.business_name asc,
      v.id asc
  $q$, v_order)
  using p_q, p_category, p_region, p_price_min, p_price_max, p_min_rating,
        coalesce(p_exclude_featured, false),
        greatest(1, least(coalesce(p_limit, 24), 48)),
        greatest(0, coalesce(p_offset, 0)),
        coalesce(p_saved_only, false);
end;
$$;

comment on function public.search_vendors_public(text, text, text, numeric, numeric, numeric, text, boolean, integer, integer, boolean) is
  'Searches active public vendors. Recommended: paid partners first, then completed profiles. Any other sort is honoured as chosen. p_saved_only narrows to the caller''s saved vendors.';

grant execute on function public.search_vendors_public(
  text, text, text, numeric, numeric, numeric, text, boolean, integer, integer, boolean
) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3b. count_vendor_facets_public — + p_saved_only, so sidebar/rail counts
--     describe the same set the grid shows.
-- ---------------------------------------------------------------------
drop function if exists public.count_vendor_facets_public(
  text, text, text, numeric, numeric, numeric
);

create function public.count_vendor_facets_public(
  p_q          text    default null,
  p_category   text    default null,
  p_region     text    default null,
  p_price_min  numeric default null,
  p_price_max  numeric default null,
  p_min_rating numeric default null,
  p_saved_only boolean default false)
returns table (facet text, key text, count bigint)
language sql stable security definer set search_path = public as $$
  with saved as (
    select sv.vendor_id from public.saved_vendors sv where sv.profile_id = auth.uid()
  )
  -- Categories: own selection released, every other filter still applied.
  select 'category'::text, sc.key, count(distinct m.id)
  from public._vendors_public_match(p_q, null, p_region, p_price_min, p_price_max, p_min_rating) m
  join public.vendors v on v.id = m.id
  join public.service_categories sc
    on sc.is_active
   and (
     sc.id = v.primary_category_id
     or exists (
       select 1
       from public.vendor_services vs
       where vs.vendor_id = v.id
         and vs.category_id = sc.id
         and vs.is_active
         and vs.deleted_at is null
     )
   )
  where not coalesce(p_saved_only, false) or m.id in (select vendor_id from saved)
  group by sc.key

  union all

  -- Regions: own selection released, every other filter still applied.
  select 'region'::text, sr.key, count(distinct m.id)
  from public._vendors_public_match(p_q, p_category, null, p_price_min, p_price_max, p_min_rating) m
  join public.vendor_service_regions vsr on vsr.vendor_id = m.id
  join public.service_regions sr on sr.id = vsr.region_id and sr.is_active
  where not coalesce(p_saved_only, false) or m.id in (select vendor_id from saved)
  group by sr.key;
$$;

grant execute on function public.count_vendor_facets_public(
  text, text, text, numeric, numeric, numeric, boolean
) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3c. list_featured_vendors_public — + cover_image_url. Otherwise identical
--     to 20261213000001.
-- ---------------------------------------------------------------------
drop function if exists public.list_featured_vendors_public(integer);

create function public.list_featured_vendors_public(p_limit integer default 24)
returns table (
  id                      uuid,
  slug                    text,
  business_name           text,
  base_city               text,
  biography               text,
  primary_image_url       text,
  profile_image_url       text,
  cover_image_url         text,
  starting_price          numeric,
  starting_price_currency text,
  avg_rating              numeric,
  review_count            integer,
  is_featured             boolean,
  categories              text[],
  partner_plan            text,
  partner_tier            integer)
language sql stable security definer set search_path = public as $$
  select
    v.id,
    v.slug,
    v.business_name,
    v.base_city,
    v.biography,
    v.primary_image_url,
    v.profile_image_url,
    public._vendor_cover_url(v.id) as cover_image_url,
    v.starting_price,
    v.starting_price_currency,
    v.avg_rating,
    v.review_count,
    -- A partner is shown in Featured, so it carries the Featured flag too.
    (v.is_featured or pt.tier is not null) as is_featured,
    coalesce(cat.names, array[]::text[]) as categories,
    pt.plan_key as partner_plan,
    pt.tier     as partner_tier
  from public.vendors v
  left join lateral public._vendor_partner(v.id) pt on true
  left join lateral (
    select array_agg(c.name order by c.name) as names
    from (
      select distinct sc.name
      from public.service_categories sc
      where sc.is_active
        and (
          sc.id = v.primary_category_id
          or exists (
            select 1
            from public.vendor_services vs
            where vs.vendor_id = v.id
              and vs.category_id = sc.id
              and vs.is_active
              and vs.deleted_at is null
          )
        )
    ) c
  ) cat on true
  where v.status = 'active'
    and v.visibility = 'public'
    and v.deleted_at is null
    and (v.is_featured or pt.tier is not null)
  order by pt.tier desc nulls last,
           v.search_weight desc, v.avg_rating desc, v.review_count desc, v.business_name asc
  limit greatest(1, least(coalesce(p_limit, 24), 60));
$$;

comment on function public.list_featured_vendors_public(integer) is
  'Featured rail: paid partners (highest plan first) then hand-featured public vendors.';

grant execute on function public.list_featured_vendors_public(integer) to anon, authenticated;
