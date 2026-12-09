-- Web pricing standards: a reference catalog of typical prices
-- (e.g. "Landing page · WordPress · $500 – $1,500"), nested by parent_id.
-- Internal to portal users (signed in); not visible to visitors.
create table public.web_pricing_standards (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.web_pricing_standards (id) on delete cascade,
  name text not null,
  platform text,
  price_range text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  constraint web_pricing_standards_name_length
    check (char_length(trim(name)) between 2 and 120),
  constraint web_pricing_standards_platform_length
    check (platform is null or char_length(platform) between 1 and 60),
  constraint web_pricing_standards_price_range_length
    check (price_range is null or char_length(price_range) between 1 and 80),
  constraint web_pricing_standards_note_length
    check (note is null or char_length(note) between 1 and 1000),
  constraint web_pricing_standards_not_own_parent
    check (parent_id is null or parent_id <> id)
);

create index web_pricing_standards_parent_id_idx
  on public.web_pricing_standards (parent_id, created_at);

alter table public.web_pricing_standards enable row level security;

create policy "Authenticated users can select web pricing standards"
  on public.web_pricing_standards
  for select
  to authenticated
  using (true);

create policy "Authenticated users can insert web pricing standards"
  on public.web_pricing_standards
  for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update web pricing standards"
  on public.web_pricing_standards
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete web pricing standards"
  on public.web_pricing_standards
  for delete
  to authenticated
  using (true);

-- Keeps the tree valid: no cycles (a standard can't sit under its own
-- children) and at most 5 levels deep.
create or replace function public.check_web_pricing_standards_tree()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  ancestors integer := 0;
  subtree_height integer := 1;
  cursor_id uuid := new.parent_id;
begin
  if tg_op = 'UPDATE' then
    new.updated_at = now();
  end if;

  if new.parent_id is null then
    -- still check the subtree height below
    null;
  else
    while cursor_id is not null loop
      if cursor_id = new.id then
        raise exception 'A standard can''t be placed under itself or its children'
          using errcode = '23514';
      end if;
      ancestors := ancestors + 1;
      if ancestors > 10 then
        exit;
      end if;
      select parent_id into cursor_id
      from public.web_pricing_standards
      where id = cursor_id;
    end loop;
  end if;

  if tg_op = 'UPDATE' then
    with recursive subtree as (
      select id, 1 as depth from public.web_pricing_standards where parent_id = new.id
      union all
      select s.id, subtree.depth + 1
      from public.web_pricing_standards s
      join subtree on s.parent_id = subtree.id
      where subtree.depth < 10
    )
    select coalesce(max(depth), 0) + 1 into subtree_height from subtree;
  end if;

  if ancestors + subtree_height > 5 then
    raise exception 'Standards can be nested at most 5 levels deep'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger web_pricing_standards_check_tree
  before insert or update on public.web_pricing_standards
  for each row
  execute function public.check_web_pricing_standards_tree();

grant select on table public.web_pricing_standards to authenticated;
grant insert (parent_id, name, platform, price_range, note),
  update (parent_id, name, platform, price_range, note),
  delete
  on table public.web_pricing_standards to authenticated;
grant all on table public.web_pricing_standards to service_role;
