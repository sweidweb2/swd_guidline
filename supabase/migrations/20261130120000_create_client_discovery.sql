-- Content for the "Client discover" lifecycle step page.
-- Single row (id = 1): public can read, portal users (authenticated) can edit.
-- description holds sanitized rich-text HTML from the portal editor.
create table public.client_discovery (
  id smallint primary key default 1,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  constraint client_discovery_singleton check (id = 1),
  constraint client_discovery_name_nonempty check (char_length(trim(name)) > 0),
  constraint client_discovery_name_length check (char_length(name) <= 120),
  constraint client_discovery_description_length check (char_length(description) <= 50000)
);

alter table public.client_discovery enable row level security;

-- Public marketing page — anyone can read.
create policy "Anyone can select client discovery"
  on public.client_discovery
  for select
  to anon, authenticated
  using (true);

-- Portal users (authenticated) can edit the existing row only.
create policy "Authenticated users can update client discovery"
  on public.client_discovery
  for update
  to authenticated
  using (true)
  with check (true);

create or replace function public.set_client_discovery_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger client_discovery_set_updated_at
  before update on public.client_discovery
  for each row
  execute function public.set_client_discovery_updated_at();

-- Initial content (same text as the home page card).
insert into public.client_discovery (id, name, description)
values (
  1,
  'Client discover',
  '<p>Listen, research, and map what the client actually needs.</p>'
);

grant select on table public.client_discovery to anon, authenticated;
grant update (name, description, updated_by) on table public.client_discovery to authenticated;
grant all on table public.client_discovery to service_role;
