-- Learning → "Concepts": a short admin-only list of concepts shown as small
-- cards on /learning. Each concept has a display position (order_nb), a name
-- and free rich-text resources (sanitized HTML, links allowed).
--
-- order_nb is always 1..n with no gaps or duplicates (same scheme as
-- projects.sort_order):
--  * New concepts are appended (max + 1); create_concept() can then move
--    the new row to a requested position in the same transaction.
--  * public.move_concept(id, position) moves a concept and shifts the others
--    (drag and drop on the page).
--  * Deleting concepts closes the gaps.
create table public.concepts (
  id uuid primary key default gen_random_uuid(),
  order_nb integer not null,
  name text not null,
  resources text not null default '',
  -- Lets the page list concepts without loading their resources.
  has_resources boolean generated always as (resources <> '') stored,
  created_by uuid default auth.uid()
    references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint concepts_order_nb_positive check (order_nb >= 1),
  -- Deferred so a move can shift rows inside one transaction. Its index
  -- also serves the page's "order by order_nb".
  constraint concepts_order_nb_key unique (order_nb)
    deferrable initially deferred,
  constraint concepts_name_length
    check (char_length(name) between 1 and 80 and name = btrim(name)),
  constraint concepts_resources_length
    check (char_length(resources) <= 20000)
);

-- Names are unique, ignoring case.
create unique index concepts_name_key on public.concepts (lower(name));

alter table public.concepts enable row level security;

-- Admins only (the app is admin-only).
create policy "Admins can select concepts"
  on public.concepts for select to authenticated
  using ((select public.is_admin()));
create policy "Admins can insert concepts"
  on public.concepts for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update concepts"
  on public.concepts for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete concepts"
  on public.concepts for delete to authenticated
  using ((select public.is_admin()));

-- Append new concepts (portal users never choose order_nb on insert; only
-- service_role can, e.g. a restore).
create or replace function public.set_concepts_order_nb()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('public.concepts.order_nb'));
  if new.order_nb is null then
    select coalesce(max(order_nb), 0) + 1
    into new.order_nb
    from public.concepts;
  end if;
  return new;
end;
$$;

create trigger concepts_set_order_nb
  before insert on public.concepts
  for each row
  execute function public.set_concepts_order_nb();

-- updated_at is the edit version the form sends back: it changes only when
-- the content changes, so reordering never makes an open form look stale.
create or replace function public.set_concepts_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.name is distinct from old.name
     or new.resources is distinct from old.resources then
    new.updated_at = now();
  end if;
  return new;
end;
$$;

create trigger concepts_set_updated_at
  before update on public.concepts
  for each row
  execute function public.set_concepts_updated_at();

create or replace function public.renumber_concepts_order_nb()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('public.concepts.order_nb'));
  with numbered as (
    select id, row_number() over (order by order_nb) as n
    from public.concepts
  )
  update public.concepts c
  set order_nb = numbered.n
  from numbered
  where c.id = numbered.id
    and c.order_nb <> numbered.n;
  return null;
end;
$$;

create trigger concepts_close_order_nb_gaps
  after delete on public.concepts
  for each statement
  execute function public.renumber_concepts_order_nb();

-- Runs as the caller, so RLS (admins only) and grants still apply.
-- Positions outside 1..n are clamped. Returns the final position.
create or replace function public.move_concept(p_id uuid, p_position integer)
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
  perform pg_advisory_xact_lock(hashtext('public.concepts.order_nb'));

  select order_nb into current_position
  from public.concepts
  where id = p_id;
  if not found then
    raise exception 'Concept not found' using errcode = 'P0002';
  end if;

  select count(*) into total from public.concepts;
  target := least(greatest(coalesce(p_position, current_position), 1), total);

  if target < current_position then
    update public.concepts
    set order_nb = order_nb + 1
    where order_nb >= target and order_nb < current_position;
  elsif target > current_position then
    update public.concepts
    set order_nb = order_nb - 1
    where order_nb > current_position and order_nb <= target;
  end if;

  if target <> current_position then
    update public.concepts set order_nb = target where id = p_id;
  end if;

  return target;
end;
$$;

-- Insert + move to the requested position in one transaction.
create or replace function public.create_concept(
  p_name text,
  p_resources text,
  p_position integer
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_order integer;
begin
  insert into public.concepts (name, resources)
  values (p_name, p_resources)
  returning id, order_nb into v_id, v_order;

  if p_position is not null and p_position <> v_order then
    perform public.move_concept(v_id, p_position);
  end if;

  return v_id;
end;
$$;

-- Update + move in one transaction, only while the concept still has the
-- version the form loaded. Returns 'ok', 'stale' (edited elsewhere since)
-- or 'not_found'.
create or replace function public.update_concept(
  p_id uuid,
  p_name text,
  p_resources text,
  p_position integer,
  p_expected_updated_at timestamptz
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.concepts
  set name = p_name,
      resources = p_resources
  where id = p_id
    and updated_at = p_expected_updated_at;

  if not found then
    if exists (select 1 from public.concepts where id = p_id) then
      return 'stale';
    end if;
    return 'not_found';
  end if;

  if p_position is not null then
    perform public.move_concept(p_id, p_position);
  end if;
  return 'ok';
end;
$$;

revoke all on function public.set_concepts_order_nb() from public, anon, authenticated;
revoke all on function public.set_concepts_updated_at() from public, anon, authenticated;
revoke all on function public.renumber_concepts_order_nb() from public, anon, authenticated;
revoke all on function public.move_concept(uuid, integer) from public, anon;
revoke all on function public.create_concept(text, text, integer) from public, anon;
revoke all on function public.update_concept(uuid, text, text, integer, timestamptz) from public, anon;
grant execute on function public.move_concept(uuid, integer) to authenticated;
grant execute on function public.create_concept(text, text, integer) to authenticated;
grant execute on function public.update_concept(uuid, text, text, integer, timestamptz) to authenticated;

revoke all on table public.concepts from anon, authenticated;
grant select on table public.concepts to authenticated;
-- order_nb is changed only through move_concept (which runs as the caller).
grant insert (name, resources),
  update (name, resources, order_nb),
  delete
  on table public.concepts to authenticated;
grant all on table public.concepts to service_role;

-- Row caps: the complete shared function (every table with an
-- *_enforce_limit trigger; lib/db/row-limit.test.ts checks it), plus 300
-- concepts. Keep in sync with constants/concepts.ts.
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
  end case;

  if v_count >= v_max then
    raise exception 'You can have at most % %', v_max, v_what
      using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger concepts_enforce_limit
  before insert on public.concepts
  for each row execute function public.enforce_row_limit();
