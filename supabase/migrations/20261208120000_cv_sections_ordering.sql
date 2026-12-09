-- Section order inside each CV is always 1..n (no gaps, no duplicates).
--  * public.move_cv_section(id, position) moves a section and shifts the
--    others in the same CV (owner only).
--  * Deleting sections closes the gaps.

-- Normalize existing orders (deletes may have left gaps).
with numbered as (
  select id, row_number() over (partition by cv_id order by sort_order, created_at) as n
  from public.cv_sections
)
update public.cv_sections s
set sort_order = numbered.n
from numbered
where s.id = numbered.id
  and s.sort_order <> numbered.n;

-- Deferred so a move can shift rows inside one transaction.
alter table public.cv_sections
  add constraint cv_sections_cv_id_sort_order_key unique (cv_id, sort_order)
    deferrable initially deferred;

create or replace function public.renumber_cv_sections_sort_order()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  with numbered as (
    select id, row_number() over (partition by cv_id order by sort_order) as n
    from public.cv_sections
  )
  update public.cv_sections s
  set sort_order = numbered.n
  from numbered
  where s.id = numbered.id
    and s.sort_order <> numbered.n;
  return null;
end;
$$;

create trigger cv_sections_close_sort_order_gaps
  after delete on public.cv_sections
  for each statement
  execute function public.renumber_cv_sections_sort_order();

-- Runs as the caller, so RLS and grants still apply.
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
  select cv_id, sort_order into section_cv_id, current_position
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

revoke all on function public.move_cv_section(uuid, integer) from public, anon;
grant execute on function public.move_cv_section(uuid, integer) to authenticated;
revoke all on function public.renumber_cv_sections_sort_order() from public, anon, authenticated;

grant update (sort_order) on table public.cv_sections to authenticated;
