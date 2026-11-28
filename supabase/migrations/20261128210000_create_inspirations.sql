-- Public inspirations: path (URL) + free-text category (no categories table).
create table public.inspirations (
  id uuid primary key default gen_random_uuid(),
  path text not null,
  category text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  constraint inspirations_path_nonempty check (char_length(trim(path)) > 0),
  constraint inspirations_category_nonempty check (char_length(trim(category)) > 0),
  constraint inspirations_path_key unique (path)
);

create index inspirations_category_idx on public.inspirations (category);
create index inspirations_created_at_idx on public.inspirations (created_at desc);

alter table public.inspirations enable row level security;

-- Marketing page is public — anyone can read.
create policy "Anyone can select inspirations"
  on public.inspirations
  for select
  to anon, authenticated
  using (true);

-- Portal users (authenticated) can create / update / delete.
create policy "Authenticated users can insert inspirations"
  on public.inspirations
  for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update inspirations"
  on public.inspirations
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete inspirations"
  on public.inspirations
  for delete
  to authenticated
  using (true);

create or replace function public.set_inspirations_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger inspirations_set_updated_at
  before update on public.inspirations
  for each row
  execute function public.set_inspirations_updated_at();

grant select on table public.inspirations to anon, authenticated;
grant insert, update, delete on table public.inspirations to authenticated;
grant all on table public.inspirations to service_role;
