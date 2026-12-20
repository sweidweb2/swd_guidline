-- Cover thumbnails: research and pricing covers now get a small copy saved
-- next to them at upload, <uuid>-thumb.<webp|jpg>, shown on cards. No new
-- columns: the thumbnail's path is derived from the cover's (see
-- lib/storage/cover-thumbs.ts), and the existing storage policies already
-- allow any webp/jpg in the owner's folder.
--
-- Storage map: a thumbnail is "in use" when its cover is.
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
      when 'pricing-files' then (
        exists (
          select 1 from public.pricing_project_files f where f.path = o.name)
        or exists (
          select 1 from public.pricings pr
          where pr.cover_image in (
            o.name,
            regexp_replace(o.name, '-thumb\.(webp|jpg)$', '.\1'))))
      when 'research-images' then exists (
        select 1 from public.researches r
        where r.image_path in (
          o.name,
          regexp_replace(o.name, '-thumb\.(webp|jpg)$', '.\1')))
      else null
    end
  from storage.objects o
  where o.name is not null
  order by o.bucket_id, o.name
  limit 5000;
end;
$$;
