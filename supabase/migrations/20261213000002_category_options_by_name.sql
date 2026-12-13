-- =====================================================================
-- Sinnapi — category pickers list A–Z by name
--
-- Product decision (2026-12-13): every vendor-category list in every app is
-- sorted by name, ascending. `list_service_category_options` (the client's
-- event-requirement picker) was the one server-side list still led by
-- `sort_order`. Same signature, so `create or replace` keeps its grants.
-- =====================================================================
create or replace function public.list_service_category_options()
returns table (id uuid, key text, name text)
language sql stable security definer set search_path = public as $$
  select c.id, c.key, c.name
    from public.service_categories c
   where c.is_active
   order by lower(c.name), c.name;
$$;
