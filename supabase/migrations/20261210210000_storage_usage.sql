-- Storage usage for the admin UI (tracked against the plan's storage quota).
-- storage.objects is not exposed over the API, so this security definer
-- function returns only per-bucket totals (bytes + object count), never
-- object names. Admins only.

create or replace function public.storage_usage()
returns table (bucket_id text, bytes bigint, objects bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  return query
  select
    b.id::text,
    coalesce(sum((o.metadata ->> 'size')::bigint), 0)::bigint,
    count(o.id)::bigint
  from storage.buckets b
  left join storage.objects o on o.bucket_id = b.id
  group by b.id
  order by b.id;
end;
$$;

revoke all on function public.storage_usage() from public, anon;
grant execute on function public.storage_usage() to authenticated, service_role;
