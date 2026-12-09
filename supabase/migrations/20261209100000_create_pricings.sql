-- "My pricings": a price quote per project, shown on /pricings.
-- Private: each portal user only sees and manages their own pricings.
create table public.pricings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  project_name text not null,
  total_amount numeric(12, 2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pricings_project_name_length
    check (char_length(trim(project_name)) between 2 and 120),
  constraint pricings_total_amount_range
    check (total_amount >= 0 and total_amount <= 10000000)
);

create index pricings_user_id_created_at_idx
  on public.pricings (user_id, created_at);

alter table public.pricings enable row level security;

create policy "Users can select their own pricings"
  on public.pricings
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can insert their own pricings"
  on public.pricings
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can update their own pricings"
  on public.pricings
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own pricings"
  on public.pricings
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.set_pricings_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger pricings_set_updated_at
  before update on public.pricings
  for each row
  execute function public.set_pricings_updated_at();

-- No access for anonymous visitors; user_id is never sent by the app.
grant select on table public.pricings to authenticated;
grant insert (project_name, total_amount),
  update (project_name, total_amount),
  delete
  on table public.pricings to authenticated;
grant all on table public.pricings to service_role;
