-- =====================================================================
-- client_dashboard_overview — every figure on the client portal's home page,
-- in one read.
--
-- The page used to be four `count(*)` calls whose errors were swallowed into
-- zeros, plus an "upcoming" list sorted newest-first with no date floor (so it
-- showed only bookings that had already happened). This replaces all of it.
--
-- Money is kept PER CURRENCY everywhere (user's decision, 2026-12-20): a client
-- who paid in UGX and USD sees both figures, never a converted sum. Each money
-- block is therefore an array of `{currency, amount}`, largest first.
--
-- Definitions, so the page and every other screen agree:
--   paid        payments the caller made for bookings (direct or escrow
--               funding) that succeeded, by `paid_at`, inside the window. The
--               previous window of the same length rides along for a delta.
--   in_escrow   the caller's escrows still holding money: the vendor's
--               custody states plus `disputed` (a dispute freezes, it does not
--               release). After an advance has been released only the balance
--               is still held.
--   upcoming    active bookings (requested/confirmed/in_progress) dated today
--               or later in Africa/Kampala, soonest first. `committed` sums the
--               confirmed/in-progress ones only — a request is not a promise.
--   wrap_up     active bookings whose date has passed: the vendor has not
--               marked them done, so the client is asked to check them.
--
-- Trend buckets are zero-filled via generate_series so the chart's x-axis is
-- continuous. Read-only, `security definer` with every read pinned to
-- auth.uid() — the explicit filters are the only gate, so none may be dropped.
-- =====================================================================

create or replace function public.client_dashboard_overview(
  p_days        integer default 365,
  p_granularity text default 'month')
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid        uuid := auth.uid();
  v_days       integer := greatest(1, least(coalesce(p_days, 365), 400));
  v_gran       text := lower(coalesce(p_granularity, 'month'));
  v_step       interval;
  v_now        timestamptz := now();
  v_from       timestamptz;
  v_prev_from  timestamptz;
  v_today      date := (now() at time zone 'Africa/Kampala')::date;
  v_active     booking_status[] := array['requested', 'confirmed', 'in_progress']::booking_status[];
  v_paid_purposes payment_purpose[] := array['booking_direct', 'escrow_funding']::payment_purpose[];
  v_paid_states   payment_status[]  := array['succeeded', 'partially_refunded']::payment_status[];
  v_kpis       jsonb;
  v_attention  jsonb;
  v_trend      jsonb;
  v_categories jsonb;
  v_upcoming   jsonb;
  v_next_event jsonb;
  v_budgets    jsonb;
begin
  if v_uid is null then perform public._forbidden(); end if;

  if v_gran not in ('day', 'week', 'month') then
    raise exception 'unsupported dashboard granularity %', v_gran;
  end if;
  v_step      := ('1 ' || v_gran)::interval;
  v_from      := v_now - make_interval(days => v_days);
  v_prev_from := v_from - make_interval(days => v_days);

  -- ---------------- Headline figures ----------------
  with paid as (
    select p.currency,
           p.amount,
           coalesce(p.paid_at, p.created_at) as at
    from public.payments p
    where p.payer_id = v_uid
      and p.purpose = any (v_paid_purposes)
      and p.status = any (v_paid_states)
      and coalesce(p.paid_at, p.created_at) >= v_prev_from
  ),
  paid_now as (
    select currency, sum(amount)::numeric as amount
    from paid where at >= v_from group by currency
  ),
  paid_prev as (
    select currency, sum(amount)::numeric as amount
    from paid where at < v_from group by currency
  ),
  escrow as (
    select e.currency,
           sum(case when e.status = 'advance_released'
                    then greatest(e.gross_amount - e.advance_amount, 0)
                    else e.gross_amount end)::numeric as amount,
           count(*) as n
    from public.escrow_transactions e
    where e.client_id = v_uid
      and e.status in ('funded', 'held', 'awaiting_advance', 'advance_released',
                       'release_requested', 'admin_review', 'payout_approved', 'disputed')
    group by e.currency
  ),
  upcoming as (
    select b.currency, b.status, b.amount, b.event_date
    from public.bookings b
    where b.client_id = v_uid
      and b.deleted_at is null
      and b.status = any (v_active)
      and b.event_date >= v_today
  ),
  quotes as (
    select
      count(*) filter (where q.status = 'sent')      as to_review,
      count(*) filter (where q.status = 'requested') as awaiting_vendor
    from public.quotations q
    where q.client_id = v_uid and q.deleted_at is null
  )
  select jsonb_build_object(
    'paid', coalesce((
      select jsonb_agg(jsonb_build_object(
               'currency', n.currency,
               'amount', n.amount,
               'previous', coalesce(pp.amount, 0))
             order by n.amount desc)
      from paid_now n left join paid_prev pp using (currency)), '[]'::jsonb),
    -- Currencies paid in only last window: the client still deserves to see the
    -- drop to zero, not a currency silently vanishing from the tile.
    'paid_previous_only', coalesce((
      select jsonb_agg(jsonb_build_object('currency', pp.currency, 'previous', pp.amount))
      from paid_prev pp
      where not exists (select 1 from paid_now n where n.currency = pp.currency)), '[]'::jsonb),
    'in_escrow', coalesce((
      select jsonb_agg(jsonb_build_object('currency', currency, 'amount', amount)
             order by amount desc) from escrow), '[]'::jsonb),
    'escrow_count', coalesce((select sum(n) from escrow), 0),
    'upcoming_count', (select count(*) from upcoming),
    'next_booking_date', (select min(event_date) from upcoming),
    'committed', coalesce((
      select jsonb_agg(jsonb_build_object('currency', currency, 'amount', amount)
             order by amount desc)
      from (select currency, sum(amount)::numeric as amount
            from upcoming
            where status in ('confirmed', 'in_progress')
            group by currency) c), '[]'::jsonb),
    'quotes_to_review', (select to_review from quotes),
    'quotes_awaiting_vendor', (select awaiting_vendor from quotes)
  ) into v_kpis;

  -- ---------------- Needs your attention ----------------
  -- Each entry carries its own count and the one record worth opening, so the
  -- page can deep-link a single item and fall back to the list for several.
  with due as (
    select b.id, coalesce(b.payment_due_override_at, b.payment_due_at) as due_at
    from public.bookings b
    where b.client_id = v_uid
      and b.deleted_at is null
      and b.status = 'confirmed'
      and b.payment_settled_at is null
      and coalesce(b.payment_due_override_at, b.payment_due_at) is not null
  ),
  wrap as (
    select b.id, b.event_date
    from public.bookings b
    where b.client_id = v_uid
      and b.deleted_at is null
      and b.status = any (v_active)
      and b.event_date < v_today
  ),
  review_quotes as (
    select q.id, q.updated_at
    from public.quotations q
    where q.client_id = v_uid and q.deleted_at is null and q.status = 'sent'
  ),
  reviews as (
    select r.booking_id from public.get_my_review_queue() r where r.review_id is null
  )
  select jsonb_build_object(
    'payments_due', jsonb_build_object(
      'count', (select count(*) from due),
      'overdue', (select count(*) from due where due_at < v_now),
      'next_due_at', (select min(due_at) from due),
      'booking_id', (select id from due order by due_at limit 1)),
    'quotes_to_review', jsonb_build_object(
      'count', (select count(*) from review_quotes),
      'quotation_id', (select id from review_quotes order by updated_at desc limit 1)),
    'wrap_up', jsonb_build_object(
      'count', (select count(*) from wrap),
      'booking_id', (select id from wrap order by event_date limit 1)),
    'reviews_to_leave', jsonb_build_object(
      'count', (select count(*) from reviews))
  ) into v_attention;

  -- ---------------- Spending over time (per currency) ----------------
  with buckets as (
    select b as bstart
    from generate_series(date_trunc(v_gran, v_from), date_trunc(v_gran, v_now), v_step) b
  ),
  paid as (
    select p.currency, date_trunc(v_gran, coalesce(p.paid_at, p.created_at)) as b,
           sum(p.amount)::numeric as amount
    from public.payments p
    where p.payer_id = v_uid
      and p.purpose = any (v_paid_purposes)
      and p.status = any (v_paid_states)
      and coalesce(p.paid_at, p.created_at) >= v_from
    group by 1, 2
  ),
  currencies as (select distinct currency from paid)
  select coalesce(jsonb_agg(jsonb_build_object(
           'currency', c.currency,
           'points', (
             select jsonb_agg(jsonb_build_object('bucket', bk.bstart, 'amount', coalesce(p.amount, 0))
                    order by bk.bstart)
             from buckets bk
             left join paid p on p.b = bk.bstart and p.currency = c.currency))
         order by c.currency), '[]'::jsonb)
  into v_trend
  from currencies c;

  -- ---------------- Spend by category (per currency) ----------------
  -- Attributed through the vendor's primary category: a booking made from a
  -- quotation has no service row, so the service's category cannot be used.
  select coalesce(jsonb_agg(jsonb_build_object(
           'currency', x.currency, 'category', x.category, 'amount', x.amount)
         order by x.currency, x.amount desc), '[]'::jsonb)
  into v_categories
  from (
    select p.currency,
           coalesce(sc.name, 'Other') as category,
           sum(p.amount)::numeric as amount
    from public.payments p
    join public.bookings b on b.id = p.booking_id
    join public.vendors v on v.id = b.vendor_id
    left join public.service_categories sc on sc.id = v.primary_category_id
    where p.payer_id = v_uid
      and p.purpose = any (v_paid_purposes)
      and p.status = any (v_paid_states)
      and coalesce(p.paid_at, p.created_at) >= v_from
    group by 1, 2
  ) x;

  -- ---------------- Upcoming bookings ----------------
  select coalesce(jsonb_agg(row_to_json(u)::jsonb order by u.event_date, u.start_time nulls last), '[]'::jsonb)
  into v_upcoming
  from (
    select b.id, b.reference_no, b.status, b.event_date, b.start_time, b.amount, b.currency,
           v.business_name as vendor_name, v.slug as vendor_slug,
           v.primary_image_url as vendor_image_url,
           sc.name as category, e.id as event_id, e.title as event_title
    from public.bookings b
    join public.vendors v on v.id = b.vendor_id
    left join public.service_categories sc on sc.id = v.primary_category_id
    left join public.events e on e.id = b.event_id and e.deleted_at is null
    where b.client_id = v_uid
      and b.deleted_at is null
      and b.status = any (v_active)
      and b.event_date >= v_today
    order by b.event_date, b.start_time nulls last
    limit 6
  ) u;

  -- ---------------- Budgets for the caller's coming events ----------------
  -- Read through `list_my_event_budgets` so these meters and the My Events
  -- grid can never disagree about what is committed.
  select coalesce(jsonb_agg(to_jsonb(eb) order by eb.event_date nulls last, eb.title), '[]'::jsonb)
  into v_budgets
  from (
    -- Field names kept identical to `list_my_event_budgets` so the shared
    -- BudgetMeter reads these rows exactly as it reads the My Events grid.
    select e.id as event_id, e.title, e.event_date,
           mb.currency, mb.budget_amount, mb.committed_amount, mb.pending_amount,
           mb.spoken_for, mb.remaining_amount, mb.usage_percent, mb.state,
           mb.warn_threshold, mb.unconverted_count, mb.vendor_count,
           mb.open_requirement_count
    from public.list_my_event_budgets() mb
    join public.events e on e.id = mb.event_id
    where e.posted_by = v_uid
      and e.deleted_at is null
      and e.status not in ('closed', 'archived')
      and (e.event_date is null or e.event_date >= v_today)
    order by e.event_date nulls last, e.title
    limit 4
  ) eb;

  select to_jsonb(n) into v_next_event
  from (
    select e.id, e.title, e.event_date, e.location, et.name as event_type,
           (select count(*) from public.bookings b
             where b.event_id = e.id and b.deleted_at is null
               and b.status in ('confirmed', 'in_progress')) as booked_count,
           (select count(*) from public.bookings b
             where b.event_id = e.id and b.deleted_at is null
               and b.status = 'requested') as requested_count
    from public.events e
    left join public.event_types et on et.id = e.event_type_id
    where e.posted_by = v_uid
      and e.deleted_at is null
      and e.status not in ('closed', 'archived')
      and e.event_date >= v_today
    order by e.event_date
    limit 1
  ) n;

  return jsonb_build_object(
    'generated_at', v_now,
    'today', v_today,
    'kpis', v_kpis,
    'attention', v_attention,
    'spend_trend', v_trend,
    'spend_by_category', v_categories,
    'upcoming', v_upcoming,
    'next_event', v_next_event,
    'event_budgets', v_budgets
  );
end;
$$;

comment on function public.client_dashboard_overview(integer, text) is
  'Client-only: every figure on the client portal home page in one read — per-currency paid / '
  'in-escrow / committed, the attention queue, spend trend and category split, upcoming bookings '
  '(today onwards, soonest first), the next event and budget meters. Pinned to auth.uid().';

revoke all on function public.client_dashboard_overview(integer, text) from public, anon;
grant execute on function public.client_dashboard_overview(integer, text) to authenticated;
