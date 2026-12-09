-- Content for the "Pricing" lifecycle step page (step 3).
-- Single row (id = 1): public can read, portal users (authenticated) can edit.
-- body holds sanitized rich-text HTML from the portal editor, which may
-- include tables (max 4 columns, checked by the app before saving).
create table public.pricing (
  id smallint primary key default 1,
  name text not null,
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  constraint pricing_singleton check (id = 1),
  constraint pricing_name_length
    check (char_length(trim(name)) between 2 and 120),
  constraint pricing_body_length check (char_length(body) <= 50000)
);

alter table public.pricing enable row level security;

create policy "Anyone can select pricing"
  on public.pricing
  for select
  to anon, authenticated
  using (true);

create policy "Authenticated users can update pricing"
  on public.pricing
  for update
  to authenticated
  using (true)
  with check (true);

create or replace function public.set_pricing_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger pricing_set_updated_at
  before update on public.pricing
  for each row
  execute function public.set_pricing_updated_at();

-- Initial content (same text as the home page card).
insert into public.pricing (id, name, body)
values (
  1,
  'Pricing',
  '<p>Price the work with clear packages and assumptions.</p>'
);

grant select on table public.pricing to anon, authenticated;
grant update (name, body, updated_by) on table public.pricing to authenticated;
grant all on table public.pricing to service_role;
