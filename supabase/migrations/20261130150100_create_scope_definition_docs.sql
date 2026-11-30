-- Documents listed on the Scope definition page. Each has a cover (card)
-- and its own details page. description/body hold sanitized rich-text HTML.
-- Limits mirror constants/scope-definition.ts.
create table public.scope_definition_docs (
  id uuid primary key default gen_random_uuid(),
  cover_name text not null,
  cover_description text not null default '',
  name text not null,
  description text not null default '',
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint scope_definition_docs_cover_name_length
    check (char_length(trim(cover_name)) between 2 and 120),
  constraint scope_definition_docs_cover_description_length
    check (char_length(cover_description) <= 300),
  constraint scope_definition_docs_name_length
    check (char_length(trim(name)) between 2 and 160),
  constraint scope_definition_docs_description_length
    check (char_length(description) <= 20000),
  constraint scope_definition_docs_body_length
    check (char_length(body) <= 100000)
);

create index scope_definition_docs_created_at_idx
  on public.scope_definition_docs (created_at);

alter table public.scope_definition_docs enable row level security;

create policy "Anyone can select scope definition docs"
  on public.scope_definition_docs
  for select
  to anon, authenticated
  using (true);

create policy "Authenticated users can insert scope definition docs"
  on public.scope_definition_docs
  for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update scope definition docs"
  on public.scope_definition_docs
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete scope definition docs"
  on public.scope_definition_docs
  for delete
  to authenticated
  using (true);

create or replace function public.set_scope_definition_docs_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger scope_definition_docs_set_updated_at
  before update on public.scope_definition_docs
  for each row
  execute function public.set_scope_definition_docs_updated_at();

grant select on table public.scope_definition_docs to anon, authenticated;
grant insert, update, delete on table public.scope_definition_docs to authenticated;
grant all on table public.scope_definition_docs to service_role;
