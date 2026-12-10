-- Illustrations shown on /media: a name plus raw SVG markup.
-- The site renders the SVG through an <img> data URL (scripts never run),
-- and the checks below mirror validations/illustration.ts.
create table public.illustrations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  svg text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  constraint illustrations_name_length
    check (char_length(trim(name)) between 2 and 80),
  constraint illustrations_svg_length
    check (char_length(svg) <= 200000),
  constraint illustrations_svg_format
    check (
      svg ~* '^\s*(<\?xml[^>]*\?>\s*)?<svg[\s>]'
      and svg ~* '</svg>\s*$'
    )
);

create index illustrations_created_at_idx
  on public.illustrations (created_at desc);

alter table public.illustrations enable row level security;

-- The media page is public — anyone can read.
create policy "Anyone can select illustrations"
  on public.illustrations for select to anon, authenticated
  using (true);

create policy "Admins can insert illustrations"
  on public.illustrations for insert to authenticated
  with check ((select public.is_admin()) and created_by = (select auth.uid()));
create policy "Admins can update illustrations"
  on public.illustrations for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete illustrations"
  on public.illustrations for delete to authenticated
  using ((select public.is_admin()));

create or replace function public.set_illustrations_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger illustrations_set_updated_at
  before update on public.illustrations
  for each row
  execute function public.set_illustrations_updated_at();

-- Supabase default privileges give anon/authenticated ALL on new tables;
-- keep only what the app needs (RLS still decides which rows).
revoke all on table public.illustrations from anon, authenticated;
grant select on table public.illustrations to anon, authenticated;
grant insert (name, svg, created_by),
  update (name, svg),
  delete
  on table public.illustrations to authenticated;
grant all on table public.illustrations to service_role;
