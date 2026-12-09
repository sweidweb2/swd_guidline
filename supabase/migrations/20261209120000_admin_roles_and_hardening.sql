-- Security hardening:
--   1. Real admin role on profiles (signed-in ≠ admin).
--   2. RLS: only admins can manage profiles / inspirations.
--   3. Column-level grants so nobody but service_role can change `role`.
--   4. DB-level integrity checks mirroring the zod validations.
--   5. Login rate limiting (service_role only).

-- 1. Role ------------------------------------------------------------------
alter table public.profiles
  add column role text not null default 'member',
  add constraint profiles_role_check check (role in ('admin', 'member'));

-- Existing accounts were all created through the invite-only admin portal,
-- so they keep admin access. Review the Users page after deploying and
-- delete any account you do not recognise.
update public.profiles set role = 'admin';

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- 2. Profiles RLS -----------------------------------------------------------
drop policy "Authenticated users can select profiles" on public.profiles;
drop policy "Authenticated users can update profiles" on public.profiles;

create policy "Users read own profile, admins read all"
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "Admins can update profiles"
  on public.profiles
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 3. Grants. Supabase's default privileges give anon/authenticated ALL on
-- new public tables; RLS already blocks them, but drop the unused grants too.
revoke insert, update, delete, truncate, references, trigger
  on table public.profiles from anon;
revoke insert, update, delete, truncate, references, trigger
  on table public.inspirations from anon;
revoke insert, delete, truncate, references, trigger
  on table public.profiles from authenticated;
revoke truncate, references, trigger
  on table public.inspirations from authenticated;

-- Column grants: `role` is writable by service_role only.
revoke update on table public.profiles from authenticated;
grant update (full_name, email) on table public.profiles to authenticated;

-- Unused (no query filters/sorts by full_name) — only adds write cost.
drop index if exists public.profiles_full_name_idx;

alter table public.profiles
  add constraint profiles_full_name_length check (char_length(full_name) <= 80) not valid;

-- Inspirations RLS ---------------------------------------------------------
drop policy "Authenticated users can insert inspirations" on public.inspirations;
drop policy "Authenticated users can update inspirations" on public.inspirations;
drop policy "Authenticated users can delete inspirations" on public.inspirations;

create policy "Admins can insert inspirations"
  on public.inspirations
  for insert
  to authenticated
  with check ((select public.is_admin()) and created_by = (select auth.uid()));

create policy "Admins can update inspirations"
  on public.inspirations
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete inspirations"
  on public.inspirations
  for delete
  to authenticated
  using ((select public.is_admin()));

-- 4. Integrity: mirror validations/inspiration.ts so direct API writes
-- cannot store javascript:/data: URLs or oversized values. NOT VALID keeps
-- the migration safe for existing rows while enforcing every new write.
alter table public.inspirations
  add constraint inspirations_path_https check (path ~ '^https://[^[:space:]]+$') not valid,
  add constraint inspirations_path_length check (char_length(path) <= 2048) not valid,
  add constraint inspirations_category_length check (char_length(category) <= 80) not valid;

-- 5. Login rate limiting -----------------------------------------------------
-- Fixed-window counters keyed by a hash of (ip) or (ip + email). Only the
-- server (service_role) can touch this; anon/authenticated have no access.
create table public.auth_rate_limits (
  key text primary key,
  hits integer not null default 0,
  window_start timestamptz not null default now()
);

alter table public.auth_rate_limits enable row level security;
revoke all on table public.auth_rate_limits from anon, authenticated;
grant all on table public.auth_rate_limits to service_role;

create index auth_rate_limits_window_start_idx
  on public.auth_rate_limits (window_start);

-- Atomically records a hit and returns true while the caller is under the limit.
create or replace function public.hit_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hits integer;
begin
  -- Opportunistic cleanup of stale windows (cheap with the index above).
  delete from public.auth_rate_limits
  where window_start < now() - make_interval(secs => p_window_seconds * 4);

  insert into public.auth_rate_limits as r (key, hits, window_start)
  values (p_key, 1, now())
  on conflict (key) do update
    set hits = case
          when r.window_start < now() - make_interval(secs => p_window_seconds)
            then 1
          else r.hits + 1
        end,
        window_start = case
          when r.window_start < now() - make_interval(secs => p_window_seconds)
            then now()
          else r.window_start
        end
  returning hits into v_hits;

  return v_hits <= p_limit;
end;
$$;

-- Clears a key after a successful login.
create or replace function public.reset_rate_limit(p_key text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.auth_rate_limits where key = p_key;
$$;

revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.reset_rate_limit(text) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
grant execute on function public.reset_rate_limit(text) to service_role;
