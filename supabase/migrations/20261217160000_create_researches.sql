-- "Researches": the user's research notes, shown on /researches.
-- Private like prompts: each user only sees and manages their own.
--
-- body       sanitized rich-text HTML from the editor (bold, highlight, …)
-- body_text  plain text of body, made on the server; used for deep search
-- markdown   optional markdown, rendered as a preview
-- excerpt    first characters of the text, for cards (generated)
-- image_path optional cover in the private "research-images" bucket at
--            researches/<user id>/<random uuid>.<webp|jpg>, served through
--            signed URLs.
create table public.researches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  title text not null,
  category text not null,
  body text not null default '',
  body_text text not null default '',
  markdown text,
  image_path text,
  is_starred boolean not null default false,
  excerpt text generated always as (
    left(coalesce(nullif(body_text, ''), markdown, ''), 280)
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint researches_title_length
    check (char_length(trim(title)) between 1 and 150),
  constraint researches_category_length
    check (char_length(trim(category)) between 1 and 60),
  constraint researches_body_length
    check (char_length(body) <= 200000),
  constraint researches_body_text_length
    check (char_length(body_text) <= 100000),
  constraint researches_markdown_length
    check (markdown is null or char_length(markdown) <= 50000),
  -- Something to read: rich text or markdown.
  constraint researches_has_content
    check (
      char_length(trim(body_text)) > 0
      or char_length(trim(coalesce(markdown, ''))) > 0
    ),
  constraint researches_image_path
    check (
      image_path is null
      or image_path ~ ('^researches/' || user_id::text
        || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg)$')
    ),
  constraint researches_image_path_unique unique (image_path)
);

create index researches_user_id_idx
  on public.researches (user_id, is_starred desc, updated_at desc);
create index researches_user_id_category_idx
  on public.researches (user_id, category);

alter table public.researches enable row level security;

create policy "Users can select their own researches"
  on public.researches for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can insert their own researches"
  on public.researches for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can update their own researches"
  on public.researches for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own researches"
  on public.researches for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.set_researches_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Starring alone doesn't count as an edit (keeps "Updated" meaningful).
create trigger researches_set_updated_at
  before update of title, category, body, body_text, markdown, image_path
  on public.researches
  for each row
  execute function public.set_researches_updated_at();

-- No access for anonymous visitors; user_id is never sent by the app.
grant select on table public.researches to authenticated;
grant insert (title, category, body, body_text, markdown, image_path, is_starred),
  update (title, category, body, body_text, markdown, image_path, is_starred),
  delete
  on table public.researches to authenticated;
grant all on table public.researches to service_role;
revoke insert, update, delete, truncate, references, trigger
  on table public.researches from anon;

-- Storage: private bucket, optimized images only (2 MB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'research-images',
  'research-images',
  false,
  2097152,
  array['image/webp', 'image/jpeg']
)
on conflict (id) do nothing;

create policy "Owners can read their research images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'research-images'
    and (storage.foldername(name))[1] = 'researches'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

create policy "Owners can upload research images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'research-images'
    and (storage.foldername(name))[1] = 'researches'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and array_length(storage.foldername(name), 1) = 2
    and lower(storage.extension(name)) in ('webp', 'jpg')
  );

create policy "Owners can delete their research images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'research-images'
    and (storage.foldername(name))[1] = 'researches'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

-- Row caps: the complete shared function (every table with an
-- *_enforce_limit trigger; lib/db/row-limit.test.ts checks it), plus 300
-- researches per user. Keep in sync with constants/researches.ts.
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
    when 'inspiration_images' then
      v_max := 500; v_what := 'images';
    when 'cvs' then
      v_max := 20; v_what := 'CVs'; v_scope := new.user_id::text;
    when 'cv_sections' then
      v_max := 30; v_what := 'sections'; v_scope := new.cv_id::text;
    when 'pricings' then
      v_max := 200; v_what := 'pricings'; v_scope := new.user_id::text;
    when 'pricing_project_files' then
      v_max := 30; v_what := 'files per pricing'; v_scope := new.pricing_id::text;
    when 'prompts' then
      v_max := 500; v_what := 'prompts'; v_scope := new.user_id::text;
    when 'researches' then
      v_max := 300; v_what := 'researches'; v_scope := new.user_id::text;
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
    when 'inspiration_images' then
      select count(*) into v_count from public.inspiration_images;
    when 'cvs' then
      select count(*) into v_count from public.cvs where user_id = new.user_id;
    when 'cv_sections' then
      select count(*) into v_count from public.cv_sections where cv_id = new.cv_id;
    when 'pricings' then
      select count(*) into v_count from public.pricings where user_id = new.user_id;
    when 'pricing_project_files' then
      select count(*) into v_count
        from public.pricing_project_files where pricing_id = new.pricing_id;
    when 'prompts' then
      select count(*) into v_count from public.prompts where user_id = new.user_id;
    when 'researches' then
      select count(*) into v_count from public.researches where user_id = new.user_id;
  end case;

  if v_count >= v_max then
    raise exception 'You can have at most % %', v_max, v_what
      using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger researches_enforce_limit
  before insert on public.researches
  for each row execute function public.enforce_row_limit();

-- Storage map: a research image is "in use" when a research points at it.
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
      when 'research-images' then exists (
        select 1 from public.researches r where r.image_path = o.name)
      else null
    end
  from storage.objects o
  where o.name is not null
  order by o.bucket_id, o.name
  limit 5000;
end;
$$;
