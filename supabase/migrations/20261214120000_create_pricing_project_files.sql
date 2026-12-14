-- Files attached to a pricing (quotes, contracts, specs, mockups...).
-- Private like pricings: only the pricing's owner can see or manage them.
-- Files live in the private "pricing-files" bucket under
--   pricings/<user id>/<pricing id>/<random uuid>.<ext>
-- and are only ever served through short-lived signed URLs.

create table public.pricing_project_files (
  id uuid primary key default gen_random_uuid(),
  pricing_id uuid not null
    references public.pricings (id) on delete cascade,
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  -- Display name (the original file name, renamable).
  name text not null,
  -- Object path inside the pricing-files bucket.
  path text not null,
  -- Bytes, read from Storage by the server (never trusted from the browser).
  size bigint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pricing_project_files_name_length
    check (char_length(trim(name)) between 1 and 150),
  constraint pricing_project_files_size_range
    check (size > 0 and size <= 26214400),
  constraint pricing_project_files_path_unique unique (path),
  -- The path must sit in this owner's folder for this pricing.
  constraint pricing_project_files_path_folder
    check (
      path ~ ('^pricings/' || user_id::text || '/' || pricing_id::text
        || '/[0-9a-f-]{36}\.[a-z0-9]{2,5}$')
    )
);

create index pricing_project_files_pricing_id_created_at_idx
  on public.pricing_project_files (pricing_id, created_at);
create index pricing_project_files_user_id_idx
  on public.pricing_project_files (user_id);

alter table public.pricing_project_files enable row level security;

create policy "Users can select their own pricing files"
  on public.pricing_project_files
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Inserting needs the pricing to be yours too.
create policy "Users can insert files on their own pricings"
  on public.pricing_project_files
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.pricings p
      where p.id = pricing_id and p.user_id = (select auth.uid())
    )
  );

create policy "Users can update their own pricing files"
  on public.pricing_project_files
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own pricing files"
  on public.pricing_project_files
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.set_pricing_project_files_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger pricing_project_files_set_updated_at
  before update on public.pricing_project_files
  for each row
  execute function public.set_pricing_project_files_updated_at();

-- Only the name can change after upload; user_id is never sent by the app.
grant select on table public.pricing_project_files to authenticated;
grant insert (pricing_id, name, path, size),
  update (name),
  delete
  on table public.pricing_project_files to authenticated;
grant all on table public.pricing_project_files to service_role;
revoke insert, update, delete, truncate, references, trigger
  on table public.pricing_project_files from anon;

-- Row caps: same function as 20261210190000_illustrations_row_limit, plus
-- 30 files per pricing. Keep in sync with constants/pricing-files.ts.
create or replace function public.enforce_row_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_max integer;
  v_count integer;
  v_what text;
  v_scope text := '';
begin
  case tg_table_name
    when 'client_discovery_phases' then
      v_max := 50; v_what := 'phases';
    when 'scope_definition_docs' then
      v_max := 100; v_what := 'documents';
    when 'projects' then
      v_max := 60; v_what := 'projects';
    when 'web_pricing_standards' then
      v_max := 500; v_what := 'standards';
    when 'illustrations' then
      v_max := 200; v_what := 'illustrations';
    when 'cvs' then
      v_max := 20; v_what := 'CVs'; v_scope := new.user_id::text;
    when 'cv_sections' then
      v_max := 30; v_what := 'sections'; v_scope := new.cv_id::text;
    when 'pricings' then
      v_max := 200; v_what := 'pricings'; v_scope := new.user_id::text;
    when 'pricing_project_files' then
      v_max := 30; v_what := 'files per pricing'; v_scope := new.pricing_id::text;
  end case;

  perform pg_advisory_xact_lock(hashtext('limit:' || tg_table_name || ':' || v_scope));

  case tg_table_name
    when 'client_discovery_phases' then
      select count(*) into v_count from public.client_discovery_phases;
    when 'scope_definition_docs' then
      select count(*) into v_count from public.scope_definition_docs;
    when 'projects' then
      select count(*) into v_count from public.projects;
    when 'web_pricing_standards' then
      select count(*) into v_count from public.web_pricing_standards;
    when 'illustrations' then
      select count(*) into v_count from public.illustrations;
    when 'cvs' then
      select count(*) into v_count from public.cvs where user_id = new.user_id;
    when 'cv_sections' then
      select count(*) into v_count from public.cv_sections where cv_id = new.cv_id;
    when 'pricings' then
      select count(*) into v_count from public.pricings where user_id = new.user_id;
    when 'pricing_project_files' then
      select count(*) into v_count
        from public.pricing_project_files where pricing_id = new.pricing_id;
  end case;

  if v_count >= v_max then
    raise exception 'You can have at most % %', v_max, v_what
      using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger pricing_project_files_enforce_limit
  before insert on public.pricing_project_files
  for each row execute function public.enforce_row_limit();

-- Storage --------------------------------------------------------------------
-- Private bucket: 25 MB per file, documents / sheets / slides / images / zip.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pricing-files',
  'pricing-files',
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
    'text/markdown',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/zip'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Uploads: pricings/<own user id>/<own pricing id>/<file> only.
create or replace function public.can_access_pricing_file(p_name text)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select (storage.foldername(p_name))[1] = 'pricings'
    and (storage.foldername(p_name))[2] = (select auth.uid())::text
    and exists (
      select 1 from public.pricings p
      where p.id::text = (storage.foldername(p_name))[3]
        and p.user_id = (select auth.uid())
    );
$$;

revoke all on function public.can_access_pricing_file(text) from public, anon;
grant execute on function public.can_access_pricing_file(text) to authenticated;

-- Read / delete: the owner's own folder. (A delete also needs the row to be
-- readable, and files are cleaned up right after their pricing is deleted,
-- so these two must not require the pricing to still exist.)
create policy "Owners can read their pricing files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'pricing-files'
    and (storage.foldername(name))[1] = 'pricings'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

create policy "Owners can upload pricing files"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'pricing-files'
    and public.can_access_pricing_file(name)
    and lower(storage.extension(name)) in (
      'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
      'csv', 'txt', 'md', 'png', 'jpg', 'jpeg', 'webp', 'zip'
    )
  );

create policy "Owners can delete their pricing files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'pricing-files'
    and (storage.foldername(name))[1] = 'pricings'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
