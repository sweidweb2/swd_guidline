-- Profiles become a read model of auth.users, maintained only by triggers.
-- App code writes to Auth (one atomic call); the database mirrors it here.
--   • email / full_name ← auth email / user_metadata.full_name
--   • role              ← app_metadata.role (service_role-only; never user_metadata)
-- When app_metadata has no role, the existing role is kept, so the 'admin'
-- backfill from the hardening migration is never undone.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, 'user'), '@', 1)
    ),
    coalesce(new.raw_app_meta_data ->> 'role', 'member')
  );
  return new;
end;
$$;

create or replace function public.handle_user_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set
    email = coalesce(new.email, email),
    full_name = coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      full_name
    ),
    role = coalesce(new.raw_app_meta_data ->> 'role', role)
  where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_updated
  after update of email, raw_user_meta_data, raw_app_meta_data on auth.users
  for each row
  when (
    old.email is distinct from new.email
    or old.raw_user_meta_data is distinct from new.raw_user_meta_data
    or old.raw_app_meta_data is distinct from new.raw_app_meta_data
  )
  execute function public.handle_user_updated();

-- Nothing writes profiles through the API any more.
drop policy "Admins can update profiles" on public.profiles;
revoke update on table public.profiles from authenticated;
