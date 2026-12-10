-- Saving a project and moving it to its display position were two requests:
-- if the move failed, the row was already committed but the action reported
-- an error (and a retry created a duplicate). These functions do both in one
-- transaction. They run as the caller, so RLS (admins only) and grants apply.

create or replace function public.create_project(
  p_name text,
  p_description text,
  p_image_path text,
  p_github_url text,
  p_website_url text,
  p_position integer
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_sort integer;
begin
  insert into public.projects (name, description, image_path, github_url, website_url, created_by)
  values (p_name, p_description, p_image_path, p_github_url, p_website_url, (select auth.uid()))
  returning id, sort_order into v_id, v_sort;

  if p_position is not null and p_position <> v_sort then
    perform public.move_project(v_id, p_position);
  end if;

  return v_id;
end;
$$;

-- Returns false when the project does not exist (or is not visible).
create or replace function public.update_project(
  p_id uuid,
  p_name text,
  p_description text,
  p_image_path text,
  p_github_url text,
  p_website_url text,
  p_position integer
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.projects
  set name = p_name,
      description = p_description,
      image_path = p_image_path,
      github_url = p_github_url,
      website_url = p_website_url
  where id = p_id;
  if not found then
    return false;
  end if;

  if p_position is not null then
    perform public.move_project(p_id, p_position);
  end if;

  return true;
end;
$$;

revoke all on function public.create_project(text, text, text, text, text, integer) from public, anon;
revoke all on function public.update_project(uuid, text, text, text, text, text, integer) from public, anon;
grant execute on function public.create_project(text, text, text, text, text, integer) to authenticated;
grant execute on function public.update_project(uuid, text, text, text, text, text, integer) to authenticated;
