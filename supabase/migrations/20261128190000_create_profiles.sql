-- Profiles mirror auth.users for the admin portal (manage users).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_email_key unique (email),
  constraint profiles_full_name_nonempty check (char_length(trim(full_name)) > 0)
);

create index profiles_created_at_idx on public.profiles (created_at desc);
create index profiles_full_name_idx on public.profiles (full_name);

alter table public.profiles enable row level security;

create policy "Authenticated users can select profiles"
  on public.profiles
  for select
  to authenticated
  using (true);

create policy "Authenticated users can update profiles"
  on public.profiles
  for update
  to authenticated
  using (true)
  with check (true);

-- Keep updated_at fresh on row changes.
create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_profiles_updated_at();

-- Auto-create a profile when an auth user is created (portal invite / Studio).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, 'user'), '@', 1)
    )
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

grant select, update on table public.profiles to authenticated;
grant all on table public.profiles to service_role;
