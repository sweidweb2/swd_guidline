-- Concurrency fixes for CV section ordering.
--  * move_cv_section took its advisory lock AFTER reading the section's
--    position, so two concurrent moves in one CV could work from a stale
--    position. It now locks first and reads the position under the lock.
--  * The delete-gap renumber trigger renumbered every CV on every delete and
--    took no lock. It now renumbers only the CVs that lost sections, under
--    the same per-CV lock the move and insert paths use.

create or replace function public.move_cv_section(p_id uuid, p_position integer)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  section_cv_id uuid;
  current_position integer;
  total integer;
  target integer;
begin
  select cv_id into section_cv_id
  from public.cv_sections
  where id = p_id;
  if not found then
    raise exception 'Section not found' using errcode = 'P0002';
  end if;

  if not exists (
    select 1 from public.cvs
    where id = section_cv_id and user_id = (select auth.uid())
  ) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext('public.cv_sections:' || section_cv_id::text));

  -- Read the position only now: a concurrent move/delete may have changed it.
  select sort_order into current_position
  from public.cv_sections
  where id = p_id;
  if not found then
    raise exception 'Section not found' using errcode = 'P0002';
  end if;

  select count(*) into total from public.cv_sections where cv_id = section_cv_id;
  target := least(greatest(coalesce(p_position, current_position), 1), total);

  if target < current_position then
    update public.cv_sections
    set sort_order = sort_order + 1
    where cv_id = section_cv_id
      and sort_order >= target and sort_order < current_position;
  elsif target > current_position then
    update public.cv_sections
    set sort_order = sort_order - 1
    where cv_id = section_cv_id
      and sort_order > current_position and sort_order <= target;
  end if;

  if target <> current_position then
    update public.cv_sections set sort_order = target where id = p_id;
  end if;

  return target;
end;
$$;

create or replace function public.renumber_cv_sections_sort_order()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  affected_cv uuid;
begin
  -- Sorted so concurrent deletes lock CVs in the same order (no deadlocks).
  for affected_cv in
    select distinct cv_id from deleted_rows order by cv_id
  loop
    perform pg_advisory_xact_lock(hashtext('public.cv_sections:' || affected_cv::text));

    with numbered as (
      select id, row_number() over (order by sort_order) as n
      from public.cv_sections
      where cv_id = affected_cv
    )
    update public.cv_sections s
    set sort_order = numbered.n
    from numbered
    where s.id = numbered.id
      and s.sort_order <> numbered.n;
  end loop;
  return null;
end;
$$;

drop trigger cv_sections_close_sort_order_gaps on public.cv_sections;

create trigger cv_sections_close_sort_order_gaps
  after delete on public.cv_sections
  referencing old table as deleted_rows
  for each statement
  execute function public.renumber_cv_sections_sort_order();

revoke all on function public.renumber_cv_sections_sort_order() from public, anon, authenticated;
