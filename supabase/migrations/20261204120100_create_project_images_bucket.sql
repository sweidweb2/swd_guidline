-- Public storage bucket for portfolio project images.
-- Anyone can view images by their public URL; only portal users
-- (authenticated) can upload, replace or delete, and only image files of
-- at most 5 MB inside the "projects/" folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-images',
  'project-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Listing / existence checks are for portal users only (public URLs need no policy).
create policy "Authenticated users can read project images"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'project-images');

create policy "Authenticated users can upload project images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'project-images'
    and (storage.foldername(name))[1] = 'projects'
    and lower(storage.extension(name)) in ('jpg', 'png', 'webp', 'avif')
  );

create policy "Authenticated users can update project images"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'project-images')
  with check (
    bucket_id = 'project-images'
    and (storage.foldername(name))[1] = 'projects'
    and lower(storage.extension(name)) in ('jpg', 'png', 'webp', 'avif')
  );

create policy "Authenticated users can delete project images"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'project-images');
