-- Sections of a CV (e.g. Experience, Education). body is sanitized
-- rich-text HTML. Deleting a CV deletes its sections (on delete cascade).
create table public.cv_sections (
  id uuid primary key default gen_random_uuid(),
  cv_id uuid not null references public.cvs (id) on delete cascade,
  name text not null,
  body text not null default '',
  sort_order integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cv_sections_name_length
    check (char_length(trim(name)) between 2 and 80),
  constraint cv_sections_body_length
    check (char_length(body) <= 30000),
  constraint cv_sections_sort_order_positive
    check (sort_order >= 1)
);

create index cv_sections_cv_id_sort_order_idx
  on public.cv_sections (cv_id, sort_order);

alter table public.cv_sections enable row level security;

create policy "Anyone can select cv sections"
  on public.cv_sections
  for select
  to anon, authenticated
  using (true);

-- Only the owner of the parent CV can manage its sections.
create policy "Users can insert sections of their own cvs"
  on public.cv_sections
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.cvs
      where cvs.id = cv_sections.cv_id
        and cvs.user_id = (select auth.uid())
    )
  );

create policy "Users can update sections of their own cvs"
  on public.cv_sections
  for update
  to authenticated
  using (
    exists (
      select 1 from public.cvs
      where cvs.id = cv_sections.cv_id
        and cvs.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.cvs
      where cvs.id = cv_sections.cv_id
        and cvs.user_id = (select auth.uid())
    )
  );

create policy "Users can delete sections of their own cvs"
  on public.cv_sections
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.cvs
      where cvs.id = cv_sections.cv_id
        and cvs.user_id = (select auth.uid())
    )
  );

-- New sections go last in their CV (unless restored with an order).
create or replace function public.set_cv_sections_defaults()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.sort_order is null then
    perform pg_advisory_xact_lock(hashtext('public.cv_sections:' || new.cv_id::text));
    select coalesce(max(sort_order), 0) + 1
    into new.sort_order
    from public.cv_sections
    where cv_id = new.cv_id;
  end if;
  if tg_op = 'UPDATE' then
    new.updated_at = now();
  end if;
  return new;
end;
$$;

create trigger cv_sections_set_defaults
  before insert or update on public.cv_sections
  for each row
  execute function public.set_cv_sections_defaults();

grant select on table public.cv_sections to anon, authenticated;
grant insert (cv_id, name, body),
  update (name, body),
  delete
  on table public.cv_sections to authenticated;
grant all on table public.cv_sections to service_role;
