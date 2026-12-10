-- Phase numbers are labels shown to visitors (00, 01, ...); two phases with
-- the same number are ambiguous. Existing duplicates are moved to the lowest
-- unused numbers (the older phase keeps its number), then the number becomes
-- unique.

with ranked as (
  select id,
         row_number() over (partition by order_number order by created_at, id) as rn
  from public.client_discovery_phases
),
dups as (
  select p.id,
         row_number() over (order by p.order_number, p.created_at, p.id) as k
  from public.client_discovery_phases p
  join ranked r on r.id = p.id
  where r.rn > 1
),
free as (
  select n, row_number() over (order by n) as k
  from generate_series(0, 999) as n
  where n not in (select order_number from public.client_discovery_phases)
)
update public.client_discovery_phases p
set order_number = free.n
from dups
join free on free.k = dups.k
where p.id = dups.id;

alter table public.client_discovery_phases
  add constraint client_discovery_phases_order_number_key unique (order_number);
