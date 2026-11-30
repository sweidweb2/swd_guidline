-- Content for the "Scope definition" lifecycle step page.
-- Single row (id = 1): public can read, portal users (authenticated) can edit.
-- description holds sanitized rich-text HTML from the portal editor.
create table public.scope_definition (
  id smallint primary key default 1,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  constraint scope_definition_singleton check (id = 1),
  constraint scope_definition_name_length
    check (char_length(trim(name)) between 2 and 120),
  constraint scope_definition_description_length
    check (char_length(description) <= 50000)
);

alter table public.scope_definition enable row level security;

create policy "Anyone can select scope definition"
  on public.scope_definition
  for select
  to anon, authenticated
  using (true);

create policy "Authenticated users can update scope definition"
  on public.scope_definition
  for update
  to authenticated
  using (true)
  with check (true);

create or replace function public.set_scope_definition_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger scope_definition_set_updated_at
  before update on public.scope_definition
  for each row
  execute function public.set_scope_definition_updated_at();

-- Initial content (same text as the home page card).
insert into public.scope_definition (id, name, description)
values (
  1,
  'Scope definition',
  '<p>Lock deliverables, boundaries, and success criteria.</p>'
);

grant select on table public.scope_definition to anon, authenticated;
grant update (name, description, updated_by) on table public.scope_definition to authenticated;
grant all on table public.scope_definition to service_role;
