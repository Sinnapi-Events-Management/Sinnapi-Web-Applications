-- =====================================================================
-- Client My Events redesign (user's answers, 2026-12-20): deleting an event
--
-- Clients can now delete an event they posted from the My Events page. The
-- user chose to BLOCK that, in the database, while the event still has live
-- commitments, and to point the client at "Close it instead":
--
--   * a booking that is not cancelled or declined (requested, confirmed,
--     in progress or completed: completed bookings are history the client
--     and vendor both rely on, so they block too)
--   * a quotation that is not declined, expired or voided
--
-- WHY A TRIGGER AND NOT ONLY THE RPC
-- `events_owner_write` (0011) is `for all`, so a client can send a raw DELETE
-- and never call the RPC. Every table with `deleted_at` turns DELETE into an
-- UPDATE that sets `deleted_at` (`tg_soft_delete`, 0002/0010), so a
-- `before update of deleted_at` guard catches both paths: the RPC, a raw
-- DELETE, and a raw `update … set deleted_at`. Admins are exempt; they keep
-- the existing admin-portal behaviour.
--
-- One rule, `_event_live_commitments`, which both the guard and the RPC
-- read, so the error message and the block can never disagree.
--
-- Written for review; NOT applied by Claude (user applies it).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Internal: what still hangs off an event.
-- ---------------------------------------------------------------------
create or replace function public._event_live_commitments(p_event_id uuid)
returns table (booking_count integer, quotation_count integer)
language sql stable security definer set search_path = public as $$
  select
    (select count(*)::integer
       from public.bookings b
      where b.event_id = p_event_id
        and b.deleted_at is null
        and b.status not in ('cancelled', 'declined')),
    (select count(*)::integer
       from public.quotations q
      where q.event_id = p_event_id
        and q.deleted_at is null
        and q.status not in ('declined', 'expired', 'voided'));
$$;

-- Internal helper: callers are the trigger and the RPC below, both of which
-- run it in their own security context. Recreating a function restores
-- PUBLIC's default EXECUTE grant, so it is revoked every time.
revoke execute on function public._event_live_commitments(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. Guard: refuse a soft delete while commitments remain.
-- ---------------------------------------------------------------------
create or replace function public.tg_events_guard_soft_delete()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_bookings   integer;
  v_quotations integer;
begin
  if old.deleted_at is null and new.deleted_at is not null and not public.is_admin() then
    select c.booking_count, c.quotation_count
      into v_bookings, v_quotations
      from public._event_live_commitments(new.id) c;

    if v_bookings > 0 or v_quotations > 0 then
      raise exception 'event_has_commitments'
        using errcode = 'P0001',
              detail  = format('%s booking(s), %s quotation(s)', v_bookings, v_quotations),
              hint    = 'Close the event instead, so vendors stop seeing it and nothing is lost.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_events_guard_soft_delete on public.events;
create trigger trg_events_guard_soft_delete
  before update of deleted_at on public.events
  for each row execute function public.tg_events_guard_soft_delete();

-- ---------------------------------------------------------------------
-- 3. RPC: the client's delete.
--
-- SECURITY INVOKER on purpose: the DELETE goes through `events_owner_write`,
-- so the RPC grants nothing RLS does not. The ownership check up front only
-- turns "nothing happened" (RLS hides the row; row_count is 0 under the
-- soft-delete trigger anyway) into an error the page can show.
-- ---------------------------------------------------------------------
create or replace function public.delete_my_event(p_event_id uuid)
returns void
language plpgsql security invoker set search_path = public as $$
begin
  if not exists (
    select 1 from public.events
     where id = p_event_id
       and posted_by = auth.uid()
       and deleted_at is null
  ) then
    raise exception 'event_not_found' using errcode = 'P0002';
  end if;

  -- Soft delete via `tg_soft_delete`; the guard above raises
  -- `event_has_commitments` if anything still hangs off it.
  delete from public.events where id = p_event_id;
end;
$$;

comment on function public.delete_my_event(uuid) is
  'Client-only: soft-deletes an event the caller posted. Refused with event_has_commitments '
  'while it has a live booking or quotation (see trg_events_guard_soft_delete).';

revoke execute on function public.delete_my_event(uuid) from public, anon;
grant execute on function public.delete_my_event(uuid) to authenticated;
