-- The app checks "count < max" before inserting, which two concurrent
-- requests can both pass. These triggers enforce the same caps in the
-- database, serialized per table (or per owner / CV) with an advisory lock.
-- Keep the numbers in sync with constants/*.ts.
-- Error code 54000 (program_limit_exceeded); its message is safe to show.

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
    when 'cvs' then
      v_max := 20; v_what := 'CVs'; v_scope := new.user_id::text;
    when 'cv_sections' then
      v_max := 30; v_what := 'sections'; v_scope := new.cv_id::text;
    when 'pricings' then
      v_max := 200; v_what := 'pricings'; v_scope := new.user_id::text;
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
    when 'cvs' then
      select count(*) into v_count from public.cvs where user_id = new.user_id;
    when 'cv_sections' then
      select count(*) into v_count from public.cv_sections where cv_id = new.cv_id;
    when 'pricings' then
      select count(*) into v_count from public.pricings where user_id = new.user_id;
  end case;

  if v_count >= v_max then
    raise exception 'You can have at most % %', v_max, v_what
      using errcode = '54000';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_row_limit() from public, anon, authenticated;

create trigger client_discovery_phases_enforce_limit
  before insert on public.client_discovery_phases
  for each row execute function public.enforce_row_limit();
create trigger scope_definition_docs_enforce_limit
  before insert on public.scope_definition_docs
  for each row execute function public.enforce_row_limit();
create trigger projects_enforce_limit
  before insert on public.projects
  for each row execute function public.enforce_row_limit();
create trigger web_pricing_standards_enforce_limit
  before insert on public.web_pricing_standards
  for each row execute function public.enforce_row_limit();
create trigger cvs_enforce_limit
  before insert on public.cvs
  for each row execute function public.enforce_row_limit();
create trigger cv_sections_enforce_limit
  before insert on public.cv_sections
  for each row execute function public.enforce_row_limit();
create trigger pricings_enforce_limit
  before insert on public.pricings
  for each row execute function public.enforce_row_limit();
