-- Data-integrity fixes (audit findings).

-- 1. A project image belongs to one project. Every other table that stores
--    a Storage path already has this; without it, deleting one of two rows
--    sharing a path would delete the other's image. Added only when the
--    data allows it, so the deploy can't fail on existing duplicates.
do $$
begin
  if exists (
    select 1 from public.projects
    where image_path is not null
    group by image_path
    having count(*) > 1
  ) then
    raise notice 'projects.image_path has duplicates; unique constraint not added';
  else
    alter table public.projects
      add constraint projects_image_path_key unique (image_path);
  end if;
end;
$$;

-- 2. Delete a pricing and its files' rows in one transaction and return
--    every Storage path they used, so the action can remove the objects.
--    Locking the pricing row first makes a concurrent file insert (its
--    foreign-key check needs a lock on the same row) either finish before
--    (and its path is returned here) or wait and then fail, so no file row
--    is cascaded away without its object being removed.
create or replace function public.delete_pricing(p_id uuid)
returns table (deleted_cover text, deleted_paths text[])
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_cover text;
  v_paths text[];
begin
  select p.cover_image into v_cover
  from public.pricings p
  where p.id = p_id and p.user_id = (select auth.uid())
  for update;
  if not found then
    return;
  end if;

  with removed as (
    delete from public.pricing_project_files f
    where f.pricing_id = p_id
    returning f.path
  )
  select coalesce(array_agg(removed.path), '{}') into v_paths from removed;

  delete from public.pricings p where p.id = p_id;

  return query select v_cover, v_paths;
end;
$$;

revoke all on function public.delete_pricing(uuid) from public, anon;
grant execute on function public.delete_pricing(uuid) to authenticated;

-- 3. update_project that applies only while the project still has the image
--    the caller read (p_expected_image_path; null = no image). A concurrent
--    save that swapped the image first then makes this one a no-op (false)
--    instead of the caller deleting the file that save just stored. The old
--    signature stays for app instances still running the previous build.
create or replace function public.update_project(
  p_id uuid,
  p_name text,
  p_description text,
  p_image_path text,
  p_github_url text,
  p_website_url text,
  p_position integer,
  p_expected_image_path text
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
  where id = p_id
    and image_path is not distinct from p_expected_image_path;

  if not found then
    return false;
  end if;

  if p_position is not null then
    perform public.move_project(p_id, p_position);
  end if;
  return true;
end;
$$;

revoke all on function public.update_project(uuid, text, text, text, text, text, integer, text) from public, anon;
grant execute on function public.update_project(uuid, text, text, text, text, text, integer, text) to authenticated;

-- 4. cv_sections.updated_at changes only when the content (name, body)
--    changes. Saves compare it to detect edits made elsewhere; reordering
--    and gap-closing renumber sort_order on other sections and must not
--    look like an edit of them.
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

  if tg_op = 'UPDATE'
     and (new.name is distinct from old.name or new.body is distinct from old.body) then
    new.updated_at = now();
  end if;

  return new;
end;
$$;
