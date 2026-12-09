-- Portfolio projects shown on /portfolio.
-- Only name is required. image_path is an object path inside the
-- "project-images" storage bucket (see the next migration), never a URL.
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  image_path text,
  github_url text,
  website_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  constraint projects_name_length
    check (char_length(trim(name)) between 2 and 80),
  constraint projects_description_length
    check (description is null or char_length(description) <= 600),
  constraint projects_image_path_format
    check (
      image_path is null
      or image_path ~ '^projects/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|avif)$'
    ),
  constraint projects_github_url_format
    check (
      github_url is null
      or (
        char_length(github_url) <= 300
        and github_url ~ '^https://github\.com/[A-Za-z0-9-]{1,39}(/[A-Za-z0-9._-]{1,100})?/?$'
      )
    ),
  constraint projects_website_url_format
    check (
      website_url is null
      or (char_length(website_url) <= 2048 and website_url ~ '^https://[^\s/@]+\.[^\s/@]+')
    )
);

create index projects_created_at_idx on public.projects (created_at desc);

alter table public.projects enable row level security;

-- The portfolio page is public — anyone can read.
create policy "Anyone can select projects"
  on public.projects
  for select
  to anon, authenticated
  using (true);

-- Portal users (authenticated, invite-only) manage projects.
create policy "Authenticated users can insert projects"
  on public.projects
  for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update projects"
  on public.projects
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete projects"
  on public.projects
  for delete
  to authenticated
  using (true);

create or replace function public.set_projects_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger projects_set_updated_at
  before update on public.projects
  for each row
  execute function public.set_projects_updated_at();

grant select on table public.projects to anon, authenticated;
grant insert (name, description, image_path, github_url, website_url, created_by),
  update (name, description, image_path, github_url, website_url),
  delete
  on table public.projects to authenticated;
grant all on table public.projects to service_role;
