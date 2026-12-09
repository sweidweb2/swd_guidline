-- Phase numbering starts at 00: allow order_number 0 (range 0–999) and
-- shift existing phases down by one so the first phase becomes 00.
alter table public.client_discovery_phases
  drop constraint client_discovery_phases_order_range;

alter table public.client_discovery_phases
  add constraint client_discovery_phases_order_range
  check (order_number between 0 and 999);

-- Only shift when nothing uses 0 yet (keeps this safe to reason about).
update public.client_discovery_phases
set order_number = order_number - 1
where not exists (
  select 1 from public.client_discovery_phases where order_number = 0
);
