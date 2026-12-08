-- CVs shown on /cv. Each CV belongs to the portal user who created it.
-- Only name is required; contact fields are optional and format-checked.
create table public.cvs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  name text not null,
  job_title text,
  address text,
  email text,
  phone text,
  linkedin_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cvs_name_length
    check (char_length(trim(name)) between 2 and 80),
  constraint cvs_job_title_length
    check (job_title is null or char_length(job_title) between 1 and 100),
  constraint cvs_address_length
    check (address is null or char_length(address) between 1 and 200),
  constraint cvs_email_format
    check (
      email is null
      or (char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$')
    ),
  constraint cvs_phone_format
    check (phone is null or phone ~ '^\+?[0-9][0-9 ().-]{5,28}[0-9]$'),
  constraint cvs_linkedin_url_format
    check (
      linkedin_url is null
      or (
        char_length(linkedin_url) <= 300
        and linkedin_url ~ '^https://([a-z]{2,3}\.)?linkedin\.com/(in|pub)/[A-Za-z0-9_%-]{3,100}/?$'
      )
    )
);

create index cvs_user_id_created_at_idx on public.cvs (user_id, created_at);

alter table public.cvs enable row level security;

-- The CV page is public — anyone can read.
create policy "Anyone can select cvs"
  on public.cvs
  for select
  to anon, authenticated
  using (true);

-- Only the owner can create, change or delete their CVs.
create policy "Users can insert their own cvs"
  on public.cvs
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can update their own cvs"
  on public.cvs
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own cvs"
  on public.cvs
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.set_cvs_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger cvs_set_updated_at
  before update on public.cvs
  for each row
  execute function public.set_cvs_updated_at();

-- user_id is never sent by the app: it defaults to the signed-in user.
grant select on table public.cvs to anon, authenticated;
grant insert (name, job_title, address, email, phone, linkedin_url),
  update (name, job_title, address, email, phone, linkedin_url),
  delete
  on table public.cvs to authenticated;
grant all on table public.cvs to service_role;
