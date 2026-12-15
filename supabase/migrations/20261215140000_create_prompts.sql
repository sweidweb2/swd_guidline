-- "My prompts": the user's most used AI prompts, shown on /prompts to copy.
-- Private: each user only sees and manages their own prompts.
create table public.prompts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  title text not null,
  -- Markdown; rendered as a preview on the page.
  prompt text not null,
  is_starred boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prompts_title_length
    check (char_length(trim(title)) between 1 and 120),
  constraint prompts_prompt_length
    check (char_length(trim(prompt)) between 1 and 20000)
);

create index prompts_user_id_idx
  on public.prompts (user_id, is_starred desc, updated_at desc);

alter table public.prompts enable row level security;

create policy "Users can select their own prompts"
  on public.prompts for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can insert their own prompts"
  on public.prompts for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can update their own prompts"
  on public.prompts for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own prompts"
  on public.prompts for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.set_prompts_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Starring alone doesn't count as an edit (keeps "Updated" meaningful).
create trigger prompts_set_updated_at
  before update of title, prompt on public.prompts
  for each row
  execute function public.set_prompts_updated_at();

-- No access for anonymous visitors; user_id is never sent by the app.
grant select on table public.prompts to authenticated;
grant insert (title, prompt, is_starred),
  update (title, prompt, is_starred),
  delete
  on table public.prompts to authenticated;
grant all on table public.prompts to service_role;
revoke insert, update, delete, truncate, references, trigger
  on table public.prompts from anon;

-- Row caps: same function as 20261214120000_create_pricing_project_files,
-- plus 500 prompts per user. Keep in sync with constants/prompts.ts.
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
  end case;

  if v_count >= v_max then
    raise exception 'You can have at most % %', v_max, v_what
      using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger prompts_enforce_limit
  before insert on public.prompts
  for each row execute function public.enforce_row_limit();
