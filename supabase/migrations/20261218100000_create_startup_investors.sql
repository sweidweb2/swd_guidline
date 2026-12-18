-- CRM → "Startup investors": a small admin-only database in the portal
-- (/dashboard/crm/startup-investors). Rows are added inline at the top of
-- the page and listed below with search, a platform filter and pages.
create table public.startup_investors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  website text,
  referral_link text,
  referral_platform text,
  goal text,
  note text,
  created_by uuid default auth.uid()
    references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint startup_investors_name_length
    check (char_length(trim(name)) between 1 and 120),
  constraint startup_investors_website
    check (
      website is null
      or (char_length(website) <= 2048 and website ~* '^https?://[^\s/]+\.[^\s]+$')
    ),
  constraint startup_investors_referral_link
    check (
      referral_link is null
      or (char_length(referral_link) <= 2048 and referral_link ~* '^https?://[^\s/]+\.[^\s]+$')
    ),
  constraint startup_investors_platform_length
    check (referral_platform is null or char_length(trim(referral_platform)) between 1 and 60),
  constraint startup_investors_goal_length
    check (goal is null or char_length(goal) <= 300),
  constraint startup_investors_note_length
    check (note is null or char_length(note) <= 2000)
);

create index startup_investors_created_at_idx
  on public.startup_investors (created_at desc);
create index startup_investors_platform_idx
  on public.startup_investors (referral_platform);

alter table public.startup_investors enable row level security;

-- Admins only (the portal is admin-only).
create policy "Admins can select startup investors"
  on public.startup_investors for select to authenticated
  using ((select public.is_admin()));
create policy "Admins can insert startup investors"
  on public.startup_investors for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update startup investors"
  on public.startup_investors for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete startup investors"
  on public.startup_investors for delete to authenticated
  using ((select public.is_admin()));

create or replace function public.set_startup_investors_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger startup_investors_set_updated_at
  before update on public.startup_investors
  for each row
  execute function public.set_startup_investors_updated_at();

revoke all on table public.startup_investors from anon, authenticated;
grant select on table public.startup_investors to authenticated;
grant insert (name, website, referral_link, referral_platform, goal, note),
  update (name, website, referral_link, referral_platform, goal, note),
  delete
  on table public.startup_investors to authenticated;
grant all on table public.startup_investors to service_role;

-- Row caps: the complete shared function (every table with an
-- *_enforce_limit trigger; lib/db/row-limit.test.ts checks it), plus 2000
-- startup investors. Keep in sync with constants/crm.ts.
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
  end case;

  if v_count >= v_max then
    raise exception 'You can have at most % %', v_max, v_what
      using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger startup_investors_enforce_limit
  before insert on public.startup_investors
  for each row execute function public.enforce_row_limit();
