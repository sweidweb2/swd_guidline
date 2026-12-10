-- Deadlock fix. move_project / move_cv_section take an advisory lock and then
-- lock rows; a plain DELETE locked the rows first and the renumber trigger
-- asked for the advisory lock afterwards, so a delete and a move on the same
-- list could wait on each other (Postgres aborts one, nothing corrupts).
-- These functions take the advisory lock BEFORE deleting, so every path
-- locks in the same order. They run as the caller: RLS and grants still apply.

-- Returns the section's cv_id, or null when nothing was deleted.
create or replace function public.delete_cv_section(p_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_cv uuid;
begin
  select cv_id into v_cv from public.cv_sections where id = p_id;
  if not found then
    return null;
  end if;

  perform pg_advisory_xact_lock(hashtext('public.cv_sections:' || v_cv::text));

  delete from public.cv_sections where id = p_id;
  if not found then
    return null;
  end if;
  return v_cv;
end;
$$;

-- Deleting a CV cascades to its sections (and their renumber trigger), so the
-- CV's lock is taken first. Returns false when nothing was deleted.
create or replace function public.delete_cv(p_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('public.cv_sections:' || p_id::text));

  delete from public.cvs where id = p_id;
  return found;
end;
$$;

-- No row back means not found; otherwise one row with the image to clean up.
create or replace function public.delete_project(p_id uuid)
returns table (deleted_image_path text)
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('public.projects.sort_order'));

  return query
    with deleted as (
      delete from public.projects where id = p_id returning image_path
    )
    select deleted.image_path from deleted;
end;
$$;

revoke all on function public.delete_cv_section(uuid) from public, anon;
revoke all on function public.delete_cv(uuid) from public, anon;
revoke all on function public.delete_project(uuid) from public, anon;
grant execute on function public.delete_cv_section(uuid) to authenticated;
grant execute on function public.delete_cv(uuid) to authenticated;
grant execute on function public.delete_project(uuid) to authenticated;
