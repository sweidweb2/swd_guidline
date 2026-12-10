-- Favorite flag for inspiration cards. Writes stay admin-only through the
-- existing "Admins can update inspirations" policy; reads stay public.
alter table public.inspirations
  add column starred boolean not null default false;
