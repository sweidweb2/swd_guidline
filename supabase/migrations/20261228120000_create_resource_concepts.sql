-- Resources → "Concepts" (/concepts): concepts grouped by category, each with
-- an explanation and free-text resources (notes, links). Not the same as
-- public.concepts, the ordered list on the Learning page.
-- Checks mirror constants/resource-concepts.ts.
create table public.resource_concepts (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  name text not null,
  -- Plain text, shown with its line breaks (never as HTML).
  explanation text not null,
  resources text not null default '',
  created_by uuid default auth.uid()
    references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint resource_concepts_category_length
    check (char_length(category) between 2 and 80 and category = btrim(category)),
  constraint resource_concepts_name_length
    check (char_length(name) between 1 and 120 and name = btrim(name)),
  constraint resource_concepts_explanation_length
    check (char_length(btrim(explanation)) between 1 and 5000),
  constraint resource_concepts_resources_length
    check (char_length(resources) <= 5000)
);

alter table public.resource_concepts enable row level security;

-- Admins only (the app is admin-only).
create policy "Admins can select resource concepts"
  on public.resource_concepts for select to authenticated
  using ((select public.is_admin()));
create policy "Admins can insert resource concepts"
  on public.resource_concepts for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update resource concepts"
  on public.resource_concepts for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete resource concepts"
  on public.resource_concepts for delete to authenticated
  using ((select public.is_admin()));

create or replace function public.set_resource_concepts_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger resource_concepts_set_updated_at
  before update on public.resource_concepts
  for each row
  execute function public.set_resource_concepts_updated_at();

revoke all on table public.resource_concepts from anon, authenticated;
grant select on table public.resource_concepts to authenticated;
grant insert (category, name, explanation, resources),
  update (category, name, explanation, resources),
  delete
  on table public.resource_concepts to authenticated;
grant all on table public.resource_concepts to service_role;

-- Row cap: 300 concepts (own function, like documents_resources).
create or replace function public.enforce_resource_concepts_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('limit:resource_concepts'));
  if (select count(*) from public.resource_concepts) >= 300 then
    raise exception 'You can have at most 300 concepts'
      using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger resource_concepts_enforce_limit
  before insert on public.resource_concepts
  for each row execute function public.enforce_resource_concepts_limit();

revoke all on function public.set_resource_concepts_updated_at() from public, anon, authenticated;
revoke all on function public.enforce_resource_concepts_limit() from public, anon, authenticated;
