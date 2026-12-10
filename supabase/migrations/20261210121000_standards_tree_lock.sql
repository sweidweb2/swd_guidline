-- Two admins could concurrently move A under B and B under A: each trigger
-- saw a valid tree, both committed, and the tree had a cycle (same race for
-- the depth limit). Serialize tree writes with one advisory lock.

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
  perform pg_advisory_xact_lock(hashtext('public.web_pricing_standards.tree'));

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
