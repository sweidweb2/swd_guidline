-- The backup is read over several requests, so a change in between could give
-- an export that mixes two moments. backup_fingerprint(source) returns a hash
-- of a whole table (every column of every row); the export compares the
-- hashes taken before and after and retries when anything differs, including
-- edits and an insert + delete that cancel out in the row count.
-- service_role only; it never returns row data.

create or replace function public.backup_fingerprint(p_source text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text;
begin
  if p_source = 'auth.users' then
    select md5(coalesce(string_agg(
             concat_ws('|', id, email, updated_at, raw_user_meta_data,
                       raw_app_meta_data, banned_until),
             E'\n' order by id), ''))
    into v_hash
    from auth.users;
    return v_hash;
  end if;

  if p_source !~ '^public\.[a-z_]+$'
     or p_source = 'public.auth_rate_limits'
     or not exists (
       select 1 from pg_catalog.pg_tables
       where schemaname = 'public' and tablename = substr(p_source, 8)
     ) then
    raise exception 'Unknown backup source' using errcode = '22023';
  end if;

  execute format(
    'select md5(coalesce(string_agg(t::text, E''\n'' order by t.id), '''')) from %I.%I t',
    'public', substr(p_source, 8)
  ) into v_hash;
  return v_hash;
end;
$$;

revoke all on function public.backup_fingerprint(text) from public, anon, authenticated;
grant execute on function public.backup_fingerprint(text) to service_role;
