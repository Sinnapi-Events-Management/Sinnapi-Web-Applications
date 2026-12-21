-- =====================================================================
-- Client Offers redesign (user's answers, 2026-12-20)
--
-- The offers directory gets the same shape as Discover:
--   * sort        — p_sort: recommended (unchanged default) | ending |
--                   saving | newest | rating
--   * ending soon — p_ends_within_days, for the "Ending soon" rail
--   * cards       — vendor_logo_url, vendor_cover_url, vendor_city, so the
--                   client card can lead with a work photo like Discover's
--   * counts      — count_public_offers_by_category, for the category pills
--
-- One rule for "which offers are live and reachable": `_public_offer_matches`.
-- The directory and the counts both read it, so a pill can never promise
-- offers the grid then can't show. Its body is the live/covered logic of
-- 20260902000002, unchanged.
--
-- Depends on 20261220000002 (`_vendor_cover_url`).
-- Written for review; NOT applied by Claude (user applies it).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Internal: every live, reachable offer passing search / region /
--    deadline — everything except category, so counts can release it.
-- ---------------------------------------------------------------------
create or replace function public._public_offer_matches(
  p_search           text    default null,
  p_region_id        uuid    default null,
  p_ends_within_days integer default null)
returns table (
  discount_id   uuid,
  vendor_id     uuid,
  package_count integer,
  package_names text[],
  from_price    numeric)
language sql stable security definer set search_path = public as $$
  with live as (
    select d.id, d.vendor_id, d.ends_at,
           coalesce(d.title, d.code, p.title, 'Special offer') as title,
           coalesce(d.description, p.description)              as description
      from public.discounts d
      left join public.promotions p on p.id = d.promotion_id
     where d.vendor_id is not null
       and public.discount_is_live(d.id)
       and coalesce(public.discount_remaining_uses(d.id), 1) > 0
  ),
  -- An offer with no published package behind it has nothing a client can
  -- click through to. `tier_from` is the cheapest priced tier it touches.
  covered as (
    select l.id as discount_id,
           t.name as package_name,
           (select min(ti.total) from (
              select sum(i.quantity * i.unit_price)
                     * (1 - coalesce(x.discount_rate, 0) / 100.0) as total
                from public.quote_template_tiers x
                join public.quote_template_items i on i.tier_id = x.id and not i.is_optional
               where x.template_id = t.id
               group by x.id, x.discount_rate) ti) as tier_from
      from live l
      join public.quote_templates t
        on t.vendor_id = l.vendor_id
       and public.quote_package_is_public(t.id)
       and public.offer_targets_package(null, l.id, t.id, null)
  )
  select l.id,
         l.vendor_id,
         (select count(*)::int from covered x where x.discount_id = l.id),
         (select array_agg(x.package_name order by x.package_name)
            from covered x where x.discount_id = l.id),
         (select round(min(x.tier_from), 2) from covered x where x.discount_id = l.id)
    from live l
    join public.vendors v on v.id = l.vendor_id
   where exists (select 1 from covered x where x.discount_id = l.id)
     and (p_region_id is null
          or exists (select 1 from public.vendor_service_regions r
                      where r.vendor_id = v.id and r.region_id = p_region_id))
     and (nullif(btrim(coalesce(p_search, '')), '') is null
          or v.business_name ilike '%' || btrim(p_search) || '%'
          or l.title         ilike '%' || btrim(p_search) || '%'
          or coalesce(l.description, '') ilike '%' || btrim(p_search) || '%')
     and (p_ends_within_days is null
          or (l.ends_at is not null
              and l.ends_at <= now() + make_interval(days => greatest(p_ends_within_days, 0))));
$$;

comment on function public._public_offer_matches(text, uuid, integer) is
  'Internal. Live offers with a published package behind them, filtered by search/region/deadline (not category).';

revoke execute on function public._public_offer_matches(text, uuid, integer) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. search_public_offers — + p_sort, + p_ends_within_days,
--    + vendor_logo_url / vendor_cover_url / vendor_city.
--    Default call (no new args) returns what it always did, in the same order.
-- ---------------------------------------------------------------------
drop function if exists public.search_public_offers(text, uuid, uuid, integer, integer);

create function public.search_public_offers(
  p_search           text    default null,
  p_category_id      uuid    default null,
  p_region_id        uuid    default null,
  p_limit            integer default 24,
  p_offset           integer default 0,
  p_sort             text    default 'recommended',
  p_ends_within_days integer default null)
returns table (
  discount_id         uuid,
  promotion_id        uuid,
  promotion_public_id text,
  vendor_id           uuid,
  vendor_name         text,
  vendor_slug         text,
  vendor_image_url    text,
  vendor_rating       numeric,
  vendor_review_count integer,
  category_id         uuid,
  category_name       text,
  title               text,
  description         text,
  banner_url          text,
  is_automatic        boolean,
  type                text,
  value               numeric,
  currency            text,
  max_discount_amount numeric,
  min_amount          numeric,
  starts_at           timestamptz,
  ends_at             timestamptz,
  remaining_uses      integer,
  is_featured         boolean,
  package_count       integer,
  package_names       text[],
  from_price          numeric,
  vendor_logo_url     text,
  vendor_cover_url    text,
  vendor_city         text,
  total_count         bigint)
language sql stable security definer set search_path = public as $$
  with matched as (
    select d.id, d.promotion_id, p.public_id as promotion_public_id,
           d.vendor_id, d.type, d.value, d.currency, d.max_discount_amount, d.min_amount,
           d.starts_at, d.ends_at, d.is_automatic, d.created_at,
           coalesce(d.title, d.code, p.title, 'Special offer') as title,
           coalesce(d.description, p.description)              as description,
           p.banner_url,
           (p.featured_at is not null)                         as is_featured,
           v.business_name, v.slug, v.profile_image_url, v.primary_image_url, v.base_city,
           v.avg_rating, v.review_count, v.is_featured as vendor_featured, v.search_weight,
           v.primary_category_id, c.name as category_name,
           om.package_count, om.package_names, om.from_price,
           -- "Biggest saving": what the offer takes off its cheapest covered
           -- tier. Percent and fixed offers are only comparable as an amount;
           -- a percentage is capped by max_discount_amount, as at checkout.
           case d.type
             when 'percentage' then least(
               coalesce(om.from_price, 0) * d.value / 100.0,
               coalesce(d.max_discount_amount, 'infinity'::numeric))
             else d.value
           end as est_saving
      from public._public_offer_matches(p_search, p_region_id, p_ends_within_days) om
      join public.discounts d on d.id = om.discount_id
      left join public.promotions p on p.id = d.promotion_id
      join public.vendors v on v.id = d.vendor_id
      left join public.service_categories c on c.id = v.primary_category_id
     where p_category_id is null
        or v.primary_category_id = p_category_id
        or exists (select 1 from public.vendor_services s
                    where s.vendor_id = v.id and s.category_id = p_category_id
                      and s.is_active and s.deleted_at is null)
  ), page as (
    select m.*, count(*) over () as total_count
      from matched m
     order by
       -- Each CASE is null unless its sort is chosen, so 'recommended' (and
       -- anything unknown) falls straight through to the original order.
       case when p_sort = 'ending' then m.ends_at end asc nulls last,
       case when p_sort = 'saving' then m.est_saving end desc nulls last,
       case when p_sort = 'newest' then coalesce(m.starts_at, m.created_at) end desc nulls last,
       case when p_sort = 'rating' then m.avg_rating end desc nulls last,
       case when p_sort = 'rating' then m.review_count end desc nulls last,
       m.is_featured desc, m.vendor_featured desc, m.search_weight desc,
       m.ends_at asc, m.business_name asc, m.id asc
     limit  greatest(1, least(coalesce(p_limit, 24), 60))
    offset greatest(0, coalesce(p_offset, 0))
  )
  select pg.id, pg.promotion_id, pg.promotion_public_id,
         pg.vendor_id, pg.business_name, pg.slug, pg.profile_image_url,
         pg.avg_rating, pg.review_count,
         pg.primary_category_id, pg.category_name,
         pg.title, pg.description, pg.banner_url, pg.is_automatic,
         pg.type::text, pg.value, pg.currency, pg.max_discount_amount, pg.min_amount,
         pg.starts_at, pg.ends_at, public.discount_remaining_uses(pg.id),
         pg.is_featured, pg.package_count, pg.package_names, pg.from_price,
         pg.primary_image_url, public._vendor_cover_url(pg.vendor_id), pg.base_city,
         pg.total_count
    from page pg
   order by
     case when p_sort = 'ending' then pg.ends_at end asc nulls last,
     case when p_sort = 'saving' then pg.est_saving end desc nulls last,
     case when p_sort = 'newest' then coalesce(pg.starts_at, pg.created_at) end desc nulls last,
     case when p_sort = 'rating' then pg.avg_rating end desc nulls last,
     case when p_sort = 'rating' then pg.review_count end desc nulls last,
     pg.is_featured desc, pg.vendor_featured desc, pg.search_weight desc,
     pg.ends_at asc, pg.business_name asc, pg.id asc;
$$;

comment on function public.search_public_offers(text, uuid, uuid, integer, integer, text, integer) is
  'The public offers directory. One row per discount, only where a published package stands '
  'behind it, with no code in the result set at all — this one is indexable. '
  'p_sort: recommended | ending | saving | newest | rating.';

grant execute on function public.search_public_offers(text, uuid, uuid, integer, integer, text, integer)
  to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Category counts for the pills — category released, everything else
--    applied, the same "what would I get if I picked this" rule as Discover.
-- ---------------------------------------------------------------------
create or replace function public.count_public_offers_by_category(
  p_search           text    default null,
  p_region_id        uuid    default null,
  p_ends_within_days integer default null)
returns table (category_id uuid, count bigint)
language sql stable security definer set search_path = public as $$
  select sc.id, count(distinct om.discount_id)
    from public._public_offer_matches(p_search, p_region_id, p_ends_within_days) om
    join public.vendors v on v.id = om.vendor_id
    join public.service_categories sc
      on sc.is_active
     and (sc.id = v.primary_category_id
          or exists (select 1 from public.vendor_services s
                      where s.vendor_id = v.id and s.category_id = sc.id
                        and s.is_active and s.deleted_at is null))
   group by sc.id;
$$;

grant execute on function public.count_public_offers_by_category(text, uuid, integer) to anon, authenticated;
