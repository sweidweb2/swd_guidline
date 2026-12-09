-- Optional hourly rate for a project pricing (same currency as the total).
alter table public.pricings
  add column hour_price numeric(10, 2),
  add constraint pricings_hour_price_range
    check (hour_price is null or (hour_price >= 0 and hour_price <= 10000));

grant insert (hour_price), update (hour_price)
  on table public.pricings to authenticated;
