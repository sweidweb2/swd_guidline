-- Inspirational images shown on /media/images: a category, an orientation
-- (the frame used in the masonry grid) and an optimized image stored in the
-- new "inspiration-images" bucket. image_path is an object path inside that
-- bucket, never a URL. Checks mirror validations/inspiration-image.ts.

-- Table ------------------------------------------------------------------------
create table public.inspiration_images (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  image_path text not null,
  orientation text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  constraint inspiration_images_category_length
    check (char_length(trim(category)) between 2 and 80),
  constraint inspiration_images_image_path_format
    check (
      image_path ~ '^images/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg)$'
    ),
  constraint inspiration_images_image_path_key unique (image_path),
  constraint inspiration_images_orientation_check
    check (orientation in ('horizontal', 'vertical', 'square'))
);

create index inspiration_images_created_at_idx
  on public.inspiration_images (created_at desc);

alter table public.inspiration_images enable row level security;

-- The media page is public — anyone can read.
create policy "Anyone can select inspiration images"
  on public.inspiration_images for select to anon, authenticated
  using (true);

create policy "Admins can insert inspiration images"
  on public.inspiration_images for insert to authenticated
  with check ((select public.is_admin()) and created_by = (select auth.uid()));
create policy "Admins can update inspiration images"
  on public.inspiration_images for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete inspiration images"
  on public.inspiration_images for delete to authenticated
  using ((select public.is_admin()));

create or replace function public.set_inspiration_images_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger inspiration_images_set_updated_at
  before update on public.inspiration_images
  for each row
  execute function public.set_inspiration_images_updated_at();

-- Supabase default privileges give anon/authenticated ALL on new tables;
-- keep only what the app needs (RLS still decides which rows).
revoke all on table public.inspiration_images from anon, authenticated;
grant select on table public.inspiration_images to anon, authenticated;
grant insert (category, image_path, orientation, created_by),
  update (category, image_path, orientation),
  delete
  on table public.inspiration_images to authenticated;
grant all on table public.inspiration_images to service_role;

-- Row cap (500): same function as 20261210190000 plus this table ----------------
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
  end case;

  if v_count >= v_max then
    raise exception 'You can have at most % %', v_max, v_what
      using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger inspiration_images_enforce_limit
  before insert on public.inspiration_images
  for each row execute function public.enforce_row_limit();

-- Storage bucket -------------------------------------------------------------------
-- Its own public bucket (not a folder in project-images) so its size / type
-- limits and policies stay specific to this feature. The browser uploads an
-- already optimized WebP (JPEG only where the browser can't encode WebP).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'inspiration-images',
  'inspiration-images',
  true,
  5242880,
  array['image/webp', 'image/jpeg']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Public URLs need no policy. Existence checks / listing: admins only.
create policy "Admins can read inspiration images objects"
  on storage.objects for select to authenticated
  using (bucket_id = 'inspiration-images' and (select public.is_admin()));

create policy "Admins can upload inspiration images objects"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'inspiration-images'
    and (select public.is_admin())
    and (storage.foldername(name))[1] = 'images'
    and lower(storage.extension(name)) in ('webp', 'jpg')
  );

create policy "Admins can update inspiration images objects"
  on storage.objects for update to authenticated
  using (bucket_id = 'inspiration-images' and (select public.is_admin()))
  with check (
    bucket_id = 'inspiration-images'
    and (select public.is_admin())
    and (storage.foldername(name))[1] = 'images'
    and lower(storage.extension(name)) in ('webp', 'jpg')
  );

create policy "Admins can delete inspiration images objects"
  on storage.objects for delete to authenticated
  using (bucket_id = 'inspiration-images' and (select public.is_admin()));
