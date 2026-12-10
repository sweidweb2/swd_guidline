-- Two admins could delete (or demote) each other at the same time and leave
-- the portal with no admin. Block removing the last admin; the check is
-- serialized with an advisory lock so concurrent attempts can't both pass.
-- Deleting an auth user cascades to profiles, so this also stops that delete.

create or replace function public.keep_one_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role is distinct from 'admin' then
    return coalesce(new, old);
  end if;
  if tg_op = 'UPDATE' and new.role = 'admin' then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext('public.profiles.admins'));

  if not exists (
    select 1 from public.profiles
    where role = 'admin' and id <> old.id
  ) then
    raise exception 'The last admin can''t be removed'
      using errcode = '23514';
  end if;

  return coalesce(new, old);
end;
$$;

revoke all on function public.keep_one_admin() from public, anon, authenticated;

create trigger profiles_keep_one_admin
  before delete or update of role on public.profiles
  for each row
  execute function public.keep_one_admin();
