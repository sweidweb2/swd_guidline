-- Phases shown on the Client discovery page, sorted by order_number.
-- description holds sanitized rich-text HTML from the portal editor.
-- Limits mirror validations/client-discovery-phase.ts.
create table public.client_discovery_phases (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  order_number smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint client_discovery_phases_name_length
    check (char_length(trim(name)) between 2 and 120),
  constraint client_discovery_phases_description_length
    check (char_length(description) <= 20000),
  constraint client_discovery_phases_order_range
    check (order_number between 1 and 999)
);

create index client_discovery_phases_order_idx
  on public.client_discovery_phases (order_number, created_at);

alter table public.client_discovery_phases enable row level security;

-- Public marketing page — anyone can read.
create policy "Anyone can select client discovery phases"
  on public.client_discovery_phases
  for select
  to anon, authenticated
  using (true);

-- Portal users (authenticated) can create / update / delete.
create policy "Authenticated users can insert client discovery phases"
  on public.client_discovery_phases
  for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update client discovery phases"
  on public.client_discovery_phases
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete client discovery phases"
  on public.client_discovery_phases
  for delete
  to authenticated
  using (true);

create or replace function public.set_client_discovery_phases_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger client_discovery_phases_set_updated_at
  before update on public.client_discovery_phases
  for each row
  execute function public.set_client_discovery_phases_updated_at();

grant select on table public.client_discovery_phases to anon, authenticated;
grant insert, update, delete on table public.client_discovery_phases to authenticated;
grant all on table public.client_discovery_phases to service_role;
