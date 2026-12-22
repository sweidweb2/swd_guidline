-- Projects → "Freelance projects": an admin-only list of client projects
-- shown on /projects (create, edit, delete and a details preview).
create type public.freelance_project_type as enum (
  'web',
  'mobile',
  'desktop',
  'web_mobile',
  'web_desktop',
  'desktop_mobile',
  'cross_platform',
  'api',
  'other'
);

create type public.freelance_project_status as enum (
  'lead',
  'in_progress',
  'on_hold',
  'completed',
  'cancelled'
);

create table public.freelance_projects (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  client_number text,
  niche text,
  name text not null,
  description text,
  type public.freelance_project_type not null,
  status public.freelance_project_status not null default 'lead',
  start_date date not null,
  deadline date,
  -- The actual finish date, to compare with the deadline.
  completed_at date,
  repo_url text,
  live_url text,
  notes text,
  created_by uuid default auth.uid()
    references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint freelance_projects_client_name_length
    check (char_length(client_name) between 1 and 120 and client_name = btrim(client_name)),
  constraint freelance_projects_client_number
    check (client_number is null or client_number ~ '^\+?[0-9][0-9 ()./-]{4,28}[0-9]$'),
  constraint freelance_projects_niche_length
    check (niche is null or (char_length(niche) between 1 and 60 and niche = btrim(niche))),
  constraint freelance_projects_name_length
    check (char_length(name) between 1 and 120 and name = btrim(name)),
  constraint freelance_projects_description_length
    check (description is null or char_length(description) between 1 and 500),
  constraint freelance_projects_notes_length
    check (notes is null or char_length(notes) between 1 and 5000),
  constraint freelance_projects_repo_url
    check (
      repo_url is null
      or (char_length(repo_url) <= 2048 and repo_url ~* '^https?://[^\s/]+\.[^\s]+$')
    ),
  constraint freelance_projects_live_url
    check (
      live_url is null
      or (char_length(live_url) <= 2048 and live_url ~* '^https?://[^\s/]+\.[^\s]+$')
    ),
  constraint freelance_projects_deadline_after_start
    check (deadline is null or deadline >= start_date),
  constraint freelance_projects_completed_after_start
    check (completed_at is null or completed_at >= start_date),
  -- A finish date belongs to completed projects only, and they need one.
  constraint freelance_projects_completed_at_status
    check ((status = 'completed') = (completed_at is not null))
);

-- The page lists newest start first.
create index freelance_projects_start_date_idx
  on public.freelance_projects (start_date desc, created_at desc);

alter table public.freelance_projects enable row level security;

-- Admins only (the app is admin-only).
create policy "Admins can select freelance projects"
  on public.freelance_projects for select to authenticated
  using ((select public.is_admin()));
create policy "Admins can insert freelance projects"
  on public.freelance_projects for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update freelance projects"
  on public.freelance_projects for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete freelance projects"
  on public.freelance_projects for delete to authenticated
  using ((select public.is_admin()));

-- updated_at is the edit version the form sends back.
create or replace function public.set_freelance_projects_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger freelance_projects_set_updated_at
  before update on public.freelance_projects
  for each row
  execute function public.set_freelance_projects_updated_at();

revoke all on function public.set_freelance_projects_updated_at() from public, anon, authenticated;

revoke all on table public.freelance_projects from anon, authenticated;
grant select on table public.freelance_projects to authenticated;
grant insert (
    client_name, client_number, niche, name, description, type, status,
    start_date, deadline, completed_at, repo_url, live_url, notes
  ),
  update (
    client_name, client_number, niche, name, description, type, status,
    start_date, deadline, completed_at, repo_url, live_url, notes
  ),
  delete
  on table public.freelance_projects to authenticated;
grant all on table public.freelance_projects to service_role;
grant usage on type public.freelance_project_type to authenticated, service_role;
grant usage on type public.freelance_project_status to authenticated, service_role;

-- Row caps: the complete shared function (every table with an
-- *_enforce_limit trigger; lib/db/row-limit.test.ts checks it), plus 1000
-- freelance projects. Keep in sync with constants/freelance-projects.ts.
create or replace function public.enforce_row_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_max integer;
  v_count integer;
  v_what text;
  v_scope text := '';
begin
  case tg_table_name
    when 'client_discovery_phases' then
      v_max := 50; v_what := 'phases';
    when 'scope_definition_docs' then
      v_max := 100; v_what := 'documents';
    when 'projects' then
      v_max := 60; v_what := 'projects';
    when 'web_pricing_standards' then
      v_max := 500; v_what := 'standards';
    when 'illustrations' then
      v_max := 200; v_what := 'illustrations';
    when 'inspiration_images' then
      v_max := 500; v_what := 'images';
    when 'cvs' then
      v_max := 20; v_what := 'CVs'; v_scope := new.user_id::text;
    when 'cv_sections' then
      v_max := 30; v_what := 'sections'; v_scope := new.cv_id::text;
    when 'pricings' then
      v_max := 200; v_what := 'pricings'; v_scope := new.user_id::text;
    when 'pricing_project_files' then
      v_max := 30; v_what := 'files per pricing'; v_scope := new.pricing_id::text;
    when 'prompts' then
      v_max := 500; v_what := 'prompts'; v_scope := new.user_id::text;
    when 'researches' then
      v_max := 300; v_what := 'researches'; v_scope := new.user_id::text;
    when 'startup_investors' then
      v_max := 2000; v_what := 'startup investors';
    when 'concepts' then
      v_max := 300; v_what := 'concepts';
    when 'freelance_projects' then
      v_max := 1000; v_what := 'freelance projects';
  end case;

  perform pg_advisory_xact_lock(hashtext('limit:' || tg_table_name || ':' || v_scope));

  case tg_table_name
    when 'client_discovery_phases' then
      select count(*) into v_count from public.client_discovery_phases;
    when 'scope_definition_docs' then
      select count(*) into v_count from public.scope_definition_docs;
    when 'projects' then
      select count(*) into v_count from public.projects;
    when 'web_pricing_standards' then
      select count(*) into v_count from public.web_pricing_standards;
    when 'illustrations' then
      select count(*) into v_count from public.illustrations;
    when 'inspiration_images' then
      select count(*) into v_count from public.inspiration_images;
    when 'cvs' then
      select count(*) into v_count from public.cvs where user_id = new.user_id;
    when 'cv_sections' then
      select count(*) into v_count from public.cv_sections where cv_id = new.cv_id;
    when 'pricings' then
      select count(*) into v_count from public.pricings where user_id = new.user_id;
    when 'pricing_project_files' then
      select count(*) into v_count
        from public.pricing_project_files where pricing_id = new.pricing_id;
    when 'prompts' then
      select count(*) into v_count from public.prompts where user_id = new.user_id;
    when 'researches' then
      select count(*) into v_count from public.researches where user_id = new.user_id;
    when 'startup_investors' then
      select count(*) into v_count from public.startup_investors;
    when 'concepts' then
      select count(*) into v_count from public.concepts;
    when 'freelance_projects' then
      select count(*) into v_count from public.freelance_projects;
  end case;

  if v_count >= v_max then
    raise exception 'You can have at most % %', v_max, v_what
      using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger freelance_projects_enforce_limit
  before insert on public.freelance_projects
  for each row execute function public.enforce_row_limit();
