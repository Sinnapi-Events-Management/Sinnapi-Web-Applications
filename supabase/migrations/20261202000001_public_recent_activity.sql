-- =====================================================================
-- list_recent_activity_public
--
-- Feeds the public website's "recent activity" toast (bottom-left, in the
-- style of "A client booked a decorator in Kampala · 2 days ago"). Owner's
-- rule (2026-12-02): real data only, anonymised — never invented, never a
-- name, never an amount. If nothing recent exists the function returns no
-- rows and the toast simply never appears.
--
-- What one row may reveal, and why it's safe for `anon`:
--   kind        'booking' (a booking reached `confirmed`) or 'review'
--               (a published, clean review of 4★ or more)
--   category_key / category
--               the service category's key and display name — public
--               reference data (the key drives the icon and the link)
--   city        the VENDOR's `base_city`, already shown on every public
--               vendor card. Deliberately NOT bookings.location, which can be
--               a client's home address.
--   rating      reviews only
--   occurred_at truncated to the hour, so an entry can't be lined up against
--               a specific booking's exact timestamp
-- No vendor id/name, client id/name, booking reference, amount or event date
-- leaves the function. Only vendors that are themselves public (active,
-- public, not deleted) contribute, so a hidden vendor's activity never shows.
--
-- Windows: bookings from the last 30 days, reviews from the last 60.
-- The caller can ask for at most 20 rows.
-- =====================================================================

create or replace function public.list_recent_activity_public(p_limit integer default 8)
returns table (
  kind         text,
  category_key text,
  category     text,
  city        text,
  rating      integer,
  occurred_at timestamptz)
language sql stable security definer set search_path = public as $$
  with public_vendor as (
    select v.id, v.base_city, v.primary_category_id
    from public.vendors v
    where v.status = 'active'
      and v.visibility = 'public'
      and v.deleted_at is null
  ),
  confirmed_bookings as (
    -- First time each booking reached `confirmed` (a booking can bounce
    -- between states; it should be announced once).
    select h.booking_id, min(h.occurred_at) as occurred_at
    from public.booking_status_history h
    where h.to_status = 'confirmed'
      and h.occurred_at > now() - interval '30 days'
    group by h.booking_id
  ),
  booking_rows as (
    select
      'booking'::text                                      as kind,
      coalesce(svc_cat.key, primary_cat.key)               as category_key,
      coalesce(svc_cat.name, primary_cat.name)             as category,
      nullif(btrim(pv.base_city), '')                      as city,
      null::integer                                        as rating,
      date_trunc('hour', cb.occurred_at)                   as occurred_at
    from confirmed_bookings cb
    join public.bookings b      on b.id = cb.booking_id and b.deleted_at is null
    join public_vendor pv       on pv.id = b.vendor_id
    left join public.vendor_services vs
           on vs.id = b.vendor_service_id
    left join public.service_categories svc_cat
           on svc_cat.id = vs.category_id and svc_cat.is_active
    left join public.service_categories primary_cat
           on primary_cat.id = pv.primary_category_id and primary_cat.is_active
    where b.status in ('confirmed', 'in_progress', 'completed')
  ),
  review_rows as (
    select
      'review'::text                                       as kind,
      coalesce(svc_cat.key, primary_cat.key)               as category_key,
      coalesce(svc_cat.name, primary_cat.name)             as category,
      nullif(btrim(pv.base_city), '')                      as city,
      r.rating                                             as rating,
      date_trunc('hour', r.created_at)                     as occurred_at
    from public.reviews r
    join public_vendor pv       on pv.id = r.vendor_id
    left join public.bookings b on b.id = r.booking_id
    left join public.vendor_services vs
           on vs.id = b.vendor_service_id
    left join public.service_categories svc_cat
           on svc_cat.id = vs.category_id and svc_cat.is_active
    left join public.service_categories primary_cat
           on primary_cat.id = pv.primary_category_id and primary_cat.is_active
    where r.status = 'published'
      and r.moderation_status = 'clean'
      and r.deleted_at is null
      and r.rating >= 4
      and r.created_at > now() - interval '60 days'
  )
  select a.kind, a.category_key, a.category, a.city, a.rating, a.occurred_at
  from (select * from booking_rows union all select * from review_rows) a
  -- A row without a category would read "A client booked a vendor", which
  -- says nothing; leave it out rather than show filler.
  where a.category is not null
  order by a.occurred_at desc
  limit greatest(1, least(coalesce(p_limit, 8), 20));
$$;

comment on function public.list_recent_activity_public(integer) is
  'Anonymised recent bookings/reviews for the public website toast. No names, amounts or client locations. See migration 20261202000001.';

-- Recreating a function can restore Supabase's default PUBLIC execute grant
-- (see the internal match helpers incident), so state the ACL explicitly.
revoke all on function public.list_recent_activity_public(integer) from public;
grant execute on function public.list_recent_activity_public(integer) to anon, authenticated;
