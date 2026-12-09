-- Display order for portfolio projects: positions are always 1..n with no
-- gaps or duplicates.
--  * New projects are appended (max + 1) unless a position is given
--    (only service_role can give one, e.g. a backup restore).
--  * public.move_project(id, position) moves a project and shifts the others.
--  * Deleting projects closes the gaps.

alter table public.projects add column sort_order integer;

-- Existing projects get a random order for now.
with numbered as (
  select id, row_number() over (order by random()) as n
  from public.projects
)
update public.projects p
set sort_order = numbered.n
from numbered
where p.id = numbered.id;

alter table public.projects
  alter column sort_order set not null,
  add constraint projects_sort_order_positive check (sort_order >= 1),
  -- Deferred so a move can shift rows inside one transaction.
  add constraint projects_sort_order_key unique (sort_order)
    deferrable initially deferred;

create or replace function public.set_projects_sort_order()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('public.projects.sort_order'));
  if new.sort_order is null then
    select coalesce(max(sort_order), 0) + 1
    into new.sort_order
    from public.projects;
  end if;
  return new;
end;
$$;

create trigger projects_set_sort_order
  before insert on public.projects
  for each row
  execute function public.set_projects_sort_order();

create or replace function public.renumber_projects_sort_order()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('public.projects.sort_order'));
  with numbered as (
    select id, row_number() over (order by sort_order) as n
    from public.projects
  )
  update public.projects p
  set sort_order = numbered.n
  from numbered
  where p.id = numbered.id
    and p.sort_order <> numbered.n;
  return null;
end;
$$;

create trigger projects_close_sort_order_gaps
  after delete on public.projects
  for each statement
  execute function public.renumber_projects_sort_order();

-- Runs as the caller, so RLS and grants still apply.
create or replace function public.move_project(p_id uuid, p_position integer)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_position integer;
  total integer;
  target integer;
begin
  perform pg_advisory_xact_lock(hashtext('public.projects.sort_order'));

  select sort_order into current_position
  from public.projects
  where id = p_id;
  if not found then
    raise exception 'Project not found' using errcode = 'P0002';
  end if;

  select count(*) into total from public.projects;
  target := least(greatest(coalesce(p_position, current_position), 1), total);

  if target < current_position then
    update public.projects
    set sort_order = sort_order + 1
    where sort_order >= target and sort_order < current_position;
  elsif target > current_position then
    update public.projects
    set sort_order = sort_order - 1
    where sort_order > current_position and sort_order <= target;
  end if;

  if target <> current_position then
    update public.projects set sort_order = target where id = p_id;
  end if;

  return target;
end;
$$;

revoke all on function public.move_project(uuid, integer) from public, anon;
grant execute on function public.move_project(uuid, integer) to authenticated;
revoke all on function public.set_projects_sort_order() from public, anon, authenticated;
revoke all on function public.renumber_projects_sort_order() from public, anon, authenticated;

-- Portal users change the order (via move_project); they never set it on insert.
grant update (sort_order) on table public.projects to authenticated;
