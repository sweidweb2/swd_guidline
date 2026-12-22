-- Media → "Documents": files uploaded on /media/documents, each with a
-- category and a display name. The files live in the new private "documents"
-- bucket at files/<random uuid>.<ext>; path is that object path, never a URL,
-- and files are only served through short-lived signed URLs.
-- Checks mirror constants/documents.ts and validations/document.ts.

-- Table ------------------------------------------------------------------------
create table public.documents_resources (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  -- Display name with its extension (the original file name, renamable).
  name text not null,
  path text not null,
  -- Bytes, read from Storage by the server (never trusted from the browser).
  size bigint not null,
  created_by uuid default auth.uid()
    references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint documents_resources_category_length
    check (char_length(category) between 2 and 80 and category = btrim(category)),
  constraint documents_resources_name_length
    check (char_length(name) between 1 and 150 and name = btrim(name)),
  constraint documents_resources_size_range
    check (size > 0 and size <= 26214400),
  constraint documents_resources_path_key unique (path),
  constraint documents_resources_path_format
    check (
      path ~ '^files/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|docx?|xlsx?|pptx?|csv|txt|md)$'
    )
);

create index documents_resources_created_at_idx
  on public.documents_resources (created_at desc);

alter table public.documents_resources enable row level security;

-- Admins only (the app is admin-only).
create policy "Admins can select documents resources"
  on public.documents_resources for select to authenticated
  using ((select public.is_admin()));
create policy "Admins can insert documents resources"
  on public.documents_resources for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update documents resources"
  on public.documents_resources for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete documents resources"
  on public.documents_resources for delete to authenticated
  using ((select public.is_admin()));

create or replace function public.set_documents_resources_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger documents_resources_set_updated_at
  before update on public.documents_resources
  for each row
  execute function public.set_documents_resources_updated_at();

-- Only the category and name can change after upload.
revoke all on table public.documents_resources from anon, authenticated;
grant select on table public.documents_resources to authenticated;
grant insert (category, name, path, size),
  update (category, name),
  delete
  on table public.documents_resources to authenticated;
grant all on table public.documents_resources to service_role;

-- Row cap: 500 documents. Its own function rather than another branch in the
-- shared enforce_row_limit(), which every such migration has to copy whole.
create or replace function public.enforce_documents_resources_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('limit:documents_resources'));
  if (select count(*) from public.documents_resources) >= 500 then
    raise exception 'You can have at most 500 documents'
      using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger documents_resources_enforce_limit
  before insert on public.documents_resources
  for each row execute function public.enforce_documents_resources_limit();

revoke all on function public.set_documents_resources_updated_at() from public, anon, authenticated;
revoke all on function public.enforce_documents_resources_limit() from public, anon, authenticated;

-- Storage bucket ---------------------------------------------------------------
-- Private: 25 MB per file, documents only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents',
  'documents',
  false,
  26214400,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/csv',
    'text/plain',
    'text/markdown'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Admins can read documents objects"
  on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (select public.is_admin()));

create policy "Admins can upload documents objects"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'documents'
    and (select public.is_admin())
    and (storage.foldername(name))[1] = 'files'
    and lower(storage.extension(name)) in (
      'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'csv', 'txt', 'md'
    )
  );

create policy "Admins can delete documents objects"
  on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (select public.is_admin()));

-- Storage map: same function as 20261220150000_cover_thumbnails_in_storage_map
-- plus the documents bucket, so unused files there are detected too.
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
      when 'documents' then exists (
        select 1 from public.documents_resources d where d.path = o.name)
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
