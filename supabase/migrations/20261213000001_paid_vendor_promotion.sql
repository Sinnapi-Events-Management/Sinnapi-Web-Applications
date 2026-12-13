-- =====================================================================
-- Sinnapi — paid vendors lead the Featured rails and the default search
--
-- WHY THIS EXISTS
-- Paying for a plan changed nothing on the public site. The Featured rails
-- (home, /vendors) listed only vendors an admin ticked by hand
-- (`vendors.is_featured`), and `search_vendors_public` ordered by onboarding
-- completion and approval time BEFORE anything else. `created_at` is close to
-- unique, so every key after it was dead: `is_featured`, `search_weight`, and the
-- sort a visitor picked ("Top rated", "Lowest price") all had no effect.
--
-- DECISIONS (product owner, 2026-12-13)
--   * A "partner" is a vendor whose subscription is `active`, on a plan priced
--     above zero, with `current_period_end` still in the future. Grace does not
--     count. The period check also guards against the lifecycle cron not
--     running: a lapsed payer must not stay promoted forever.
--   * Featured = hand-ticked OR partner. Partners always lead; the higher plan
--     (`pricing_plans.sort_order`, so Elite before Professional) leads. The
--     page rotates vendors within each tier.
--   * Search: partners lead only on the default "recommended" sort. Any sort the
--     visitor picks is now honoured first. Completed profiles still lead
--     "recommended" after partners (the 2026-10-22 rule).
--
-- Both public RPCs gain `partner_plan` (plan key, null if not a partner) and
-- `partner_tier` (plan sort order, null if not a partner). No plan name, price
-- or subscription fact beyond that is exposed.
-- =====================================================================

-- ---------------------------------------------------------------------
-- _vendor_partner: the one definition of "paid and current"
-- ---------------------------------------------------------------------
create or replace function public._vendor_partner(p_vendor_id uuid)
returns table (plan_key text, plan_name text, tier integer)
language sql stable security definer set search_path = public as $$
  select p.key, p.name, p.sort_order
  from public.subscriptions s
  join public.pricing_plans p on p.id = s.plan_id
  where s.vendor_id = p_vendor_id
    and s.status = 'active'
    and s.current_period_end > now()
    and p.price > 0
  order by p.sort_order desc
  limit 1;
$$;

comment on function public._vendor_partner(uuid) is
  'Internal. The vendor''s current paid plan (active, unexpired, price > 0), or no row.';

-- Internal: the public RPCs call it as definer. New functions are executable by
-- PUBLIC by default, so take that away explicitly.
revoke execute on function public._vendor_partner(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- list_featured_vendors_public: hand-ticked + partners, partners first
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

-- ---------------------------------------------------------------------
-- search_vendors_public: partners lead "recommended"; visitor sort honoured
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
  p_offset           integer default 0)
returns table (
  id                      uuid,
  slug                    text,
  business_name           text,
  base_city               text,
  biography               text,
  primary_image_url       text,
  profile_image_url       text,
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
        greatest(0, coalesce(p_offset, 0));
end;
$$;

comment on function public.search_vendors_public(text, text, text, numeric, numeric, numeric, text, boolean, integer, integer) is
  'Searches active public vendors. Recommended: paid partners first, then completed profiles. Any other sort is honoured as chosen.';

grant execute on function public.search_vendors_public(
  text, text, text, numeric, numeric, numeric, text, boolean, integer, integer
) to anon, authenticated;

-- ---------------------------------------------------------------------
-- get_vendor_partner_public: the profile page's Partner seal + trust strip
-- ---------------------------------------------------------------------
create or replace function public.get_vendor_partner_public(p_vendor_id uuid)
returns table (plan_key text, plan_name text, tier integer, member_since timestamptz)
language sql stable security definer set search_path = public as $$
  select pt.plan_key, pt.plan_name, pt.tier, v.created_at
  from public.vendors v
  join lateral public._vendor_partner(v.id) pt on true
  where v.id = p_vendor_id
    and v.status = 'active'
    and v.visibility = 'public'
    and v.deleted_at is null;
$$;

comment on function public.get_vendor_partner_public(uuid) is
  'Public: the vendor''s partner plan and approval date, or no row when not a current paid partner.';

grant execute on function public.get_vendor_partner_public(uuid) to anon, authenticated;
