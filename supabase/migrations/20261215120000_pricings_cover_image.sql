-- Optional cover image for a pricing, shown on its card.
-- Stored in the private "pricing-files" bucket at
--   covers/<user id>/<random uuid>.<webp|jpg>
-- (already optimized in the browser) and served through signed URLs.

alter table public.pricings
  add column cover_image text,
  add constraint pricings_cover_image_path
    check (
      cover_image is null
      or cover_image ~ ('^covers/' || user_id::text
        || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg)$')
    ),
  add constraint pricings_cover_image_unique unique (cover_image);

grant insert (cover_image), update (cover_image)
  on table public.pricings to authenticated;

-- Storage: covers/<own user id>/<file>, images only. Separate policies so
-- the pricing files rules (pricings/...) stay as they are.
create policy "Owners can read their pricing covers"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'pricing-files'
    and (storage.foldername(name))[1] = 'covers'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

create policy "Owners can upload pricing covers"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'pricing-files'
    and (storage.foldername(name))[1] = 'covers'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and array_length(storage.foldername(name), 1) = 2
    and lower(storage.extension(name)) in ('webp', 'jpg')
  );

create policy "Owners can delete their pricing covers"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'pricing-files'
    and (storage.foldername(name))[1] = 'covers'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

-- Storage map: a cover is "in use" when a pricing points at it.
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
          select 1 from public.pricings pr where pr.cover_image = o.name))
      else null
    end
  from storage.objects o
  where o.name is not null
  order by o.bucket_id, o.name
  limit 5000;
end;
$$;
