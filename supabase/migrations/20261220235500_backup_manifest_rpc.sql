-- Fewer round trips for two server paths.
--
-- 1. backup_manifest(sources): the backup manifest used to make two requests
--    per table (a head count and a backup_fingerprint() call). This returns
--    every source's fingerprint, and the row count of every public table, in
--    one call. auth.users is fingerprinted here too, but its row_count is
--    null: the export reads auth users through the Auth admin API, so the
--    app keeps counting them there (the count must match what it can read).
--    service_role only; it never returns row data.
--
-- 2. existing_storage_objects(bucket, paths): which of the given objects
--    exist, in one query instead of one Storage request per file. Runs as the
--    caller (security invoker), so storage.objects RLS still decides what is
--    visible (e.g. admins only for inspiration-images).

create or replace function public.backup_manifest(p_sources text[])
returns table (source text, row_count bigint, fingerprint text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source text;
begin
  foreach v_source in array p_sources loop
    source := v_source;
    -- Validates the source name (raises 22023 for anything unknown).
    fingerprint := public.backup_fingerprint(v_source);
    if v_source = 'auth.users' then
      row_count := null;
    else
      execute format('select count(*) from %I.%I', 'public', substr(v_source, 8))
        into row_count;
    end if;
    return next;
  end loop;
end;
$$;

revoke all on function public.backup_manifest(text[]) from public, anon, authenticated;
grant execute on function public.backup_manifest(text[]) to service_role;

create or replace function public.existing_storage_objects(
  p_bucket text,
  p_paths text[]
)
returns setof text
language sql
stable
security invoker
set search_path = ''
as $$
  select o.name
  from storage.objects o
  where o.bucket_id = p_bucket
    and o.name = any (p_paths);
$$;

revoke all on function public.existing_storage_objects(text, text[]) from public, anon;
grant execute on function public.existing_storage_objects(text, text[]) to authenticated;
