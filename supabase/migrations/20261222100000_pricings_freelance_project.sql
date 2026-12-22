-- Pricings → freelance projects: each pricing can point at the freelance
-- project it quotes. The column is nullable so existing pricings keep
-- working (they can be connected later by editing them), but from now on:
--  * a new pricing needs a project, and
--  * a connected pricing can't be disconnected (it can move to another
--    project).
-- Both rules apply to portal users (role authenticated); service_role
-- (e.g. a restore) and the foreign key's own "on delete set null" are not
-- affected. Deleting a freelance project leaves its pricings unconnected.
alter table public.pricings
  add column freelance_project_id uuid
    references public.freelance_projects (id) on delete set null;

create index pricings_freelance_project_id_idx
  on public.pricings (freelance_project_id);

create or replace function public.check_pricings_freelance_project()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user <> 'authenticated' or new.freelance_project_id is not null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    raise exception 'Pick the project this pricing is for'
      using errcode = '23502';
  end if;

  if old.freelance_project_id is not null then
    raise exception 'A pricing connected to a project can''t be disconnected'
      using errcode = '23502';
  end if;

  return new;
end;
$$;

create trigger pricings_check_freelance_project
  before insert or update of freelance_project_id on public.pricings
  for each row
  execute function public.check_pricings_freelance_project();

revoke all on function public.check_pricings_freelance_project() from public, anon, authenticated;

grant insert (freelance_project_id), update (freelance_project_id)
  on table public.pricings to authenticated;
