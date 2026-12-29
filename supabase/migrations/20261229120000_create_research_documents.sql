-- Documents attached to a research (papers, slides, sheets...): a research
-- can have many. Private like researches: only the research's owner can see
-- or manage them. Files live in the new private "research-documents" bucket at
--   researches/<user id>/<research id>/<random uuid>.<ext>
-- and are only ever served through short-lived signed URLs.
-- Checks mirror constants/research-documents.ts.

-- Table ------------------------------------------------------------------------
create table public.research_documents (
  id uuid primary key default gen_random_uuid(),
  research_id uuid not null
    references public.researches (id) on delete cascade,
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  -- Display name with its extension (the original file name, renamable).
  name text not null,
  path text not null,
  -- Bytes, read from Storage by the server (never trusted from the browser).
  size bigint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint research_documents_name_length
    check (char_length(name) between 1 and 150 and name = btrim(name)),
  constraint research_documents_size_range
    check (size > 0 and size <= 26214400),
  constraint research_documents_path_key unique (path),
  -- The path must sit in this owner's folder for this research.
  constraint research_documents_path_format
    check (
      path ~ ('^researches/' || user_id::text || '/' || research_id::text
        || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
        || '\.(pdf|docx?|xlsx?|pptx?|csv|txt|md)$')
    )
);

create index research_documents_research_id_created_at_idx
  on public.research_documents (research_id, created_at);
create index research_documents_user_id_idx
  on public.research_documents (user_id);

alter table public.research_documents enable row level security;

create policy "Users can select their own research documents"
  on public.research_documents for select to authenticated
  using (user_id = (select auth.uid()));

-- Inserting needs the research to be yours too.
create policy "Users can insert documents on their own researches"
  on public.research_documents for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.researches r
      where r.id = research_id and r.user_id = (select auth.uid())
    )
  );

create policy "Users can update their own research documents"
  on public.research_documents for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own research documents"
  on public.research_documents for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.set_research_documents_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger research_documents_set_updated_at
  before update on public.research_documents
  for each row
  execute function public.set_research_documents_updated_at();

-- Only the name can change after upload; user_id is never sent by the app.
revoke all on table public.research_documents from anon, authenticated;
grant select on table public.research_documents to authenticated;
grant insert (research_id, name, path, size),
  update (name),
  delete
  on table public.research_documents to authenticated;
grant all on table public.research_documents to service_role;

-- Row cap: 30 documents per research (own function, like documents_resources).
create or replace function public.enforce_research_documents_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(
    hashtext('limit:research_documents:' || new.research_id::text));
  if (
    select count(*) from public.research_documents
    where research_id = new.research_id
  ) >= 30 then
    raise exception 'A research can have at most 30 documents'
      using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger research_documents_enforce_limit
  before insert on public.research_documents
  for each row execute function public.enforce_research_documents_limit();

revoke all on function public.set_research_documents_updated_at() from public, anon, authenticated;
revoke all on function public.enforce_research_documents_limit() from public, anon, authenticated;

-- Deleting a research ----------------------------------------------------------
-- Deletes the research and its documents' rows in one transaction and returns
-- every Storage path they used, so the action can remove the objects (same
-- idea as delete_pricing: the row lock keeps a concurrent upload's row from
-- being cascaded away without its file being removed).
create or replace function public.delete_research(p_id uuid)
returns table (deleted_image text, deleted_paths text[])
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_image text;
  v_paths text[];
begin
  select r.image_path into v_image
  from public.researches r
  where r.id = p_id and r.user_id = (select auth.uid())
  for update;
  if not found then
    return;
  end if;

  with removed as (
    delete from public.research_documents d
    where d.research_id = p_id
    returning d.path
  )
  select coalesce(array_agg(removed.path), '{}') into v_paths from removed;

  delete from public.researches r where r.id = p_id;

  return query select v_image, v_paths;
end;
$$;

revoke all on function public.delete_research(uuid) from public, anon;
grant execute on function public.delete_research(uuid) to authenticated;

-- Storage bucket ---------------------------------------------------------------
-- Private: 25 MB per file, documents only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'research-documents',
  'research-documents',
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

-- Read / delete: the owner's own folder. (Files are removed right after their
-- research is deleted, so these must not require the research to exist.)
create policy "Owners can read their research documents"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'research-documents'
    and (storage.foldername(name))[1] = 'researches'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

-- Upload: researches/<own user id>/<own research id>/<file> only.
create policy "Owners can upload research documents"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'research-documents'
    and (storage.foldername(name))[1] = 'researches'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and array_length(storage.foldername(name), 1) = 3
    and exists (
      select 1 from public.researches r
      where r.id::text = (storage.foldername(objects.name))[3]
        and r.user_id = (select auth.uid())
    )
    and lower(storage.extension(name)) in (
      'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'csv', 'txt', 'md'
    )
  );

create policy "Owners can delete their research documents"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'research-documents'
    and (storage.foldername(name))[1] = 'researches'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

-- Storage map: same function as 20261222110000_create_documents_resources plus
-- the research-documents bucket, so unused files there are detected too.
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
      when 'research-documents' then exists (
        select 1 from public.research_documents rd where rd.path = o.name)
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
