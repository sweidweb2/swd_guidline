-- Storage map for the admin portal (Dashboard → Storage map).
-- storage.* is not exposed over the API, so two security definer functions
-- return what the page needs. Admins only. Object contents are never read:
-- only names, sizes and dates.

-- Buckets and their settings.
create or replace function public.storage_map_buckets()
returns table (
  id text,
  public boolean,
  file_size_limit bigint,
  allowed_mime_types text[],
  created_at timestamptz
)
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
  select b.id::text, b.public, b.file_size_limit::bigint,
    b.allowed_mime_types, b.created_at
  from storage.buckets b
  order by b.id;
end;
$$;

-- Every object (capped at 5000), plus whether a database row still points
-- at it — a file nothing uses is a leftover the page flags.
create or replace function public.storage_map_objects()
returns table (
  bucket_id text,
  name text,
  size bigint,
  created_at timestamptz,
  in_use boolean
)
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
    o.bucket_id::text,
    o.name::text,
    coalesce((o.metadata ->> 'size')::bigint, 0),
    o.created_at,
    case o.bucket_id
      when 'project-images' then exists (
        select 1 from public.projects p where p.image_path = o.name)
      when 'inspiration-images' then exists (
        select 1 from public.inspiration_images i where i.image_path = o.name)
      when 'pricing-files' then exists (
        select 1 from public.pricing_project_files f where f.path = o.name)
      else null
    end
  from storage.objects o
  where o.name is not null
  order by o.bucket_id, o.name
  limit 5000;
end;
$$;

revoke all on function public.storage_map_buckets() from public, anon;
revoke all on function public.storage_map_objects() from public, anon;
grant execute on function public.storage_map_buckets() to authenticated, service_role;
grant execute on function public.storage_map_objects() to authenticated, service_role;
