-- The whole app is admin-only (all content is confidential).
--
-- These content tables still let anyone read them ("Anyone can select ...",
-- `to anon, authenticated using (true)`) and grant SELECT to `anon`. The anon
-- key is public, so their rows could be read straight from the REST API,
-- bypassing the app's admin-only proxy. Replace those read policies with
-- admin-only equivalents and revoke the anon grants. Writes are unchanged
-- (already admin-only, see 20261209170200).

-- inspirations ------------------------------------------------------------------
drop policy "Anyone can select inspirations" on public.inspirations;
create policy "Admins can select inspirations"
  on public.inspirations for select to authenticated
  using ((select public.is_admin()));
revoke select on table public.inspirations from anon;

-- client_discovery --------------------------------------------------------------
drop policy "Anyone can select client discovery" on public.client_discovery;
create policy "Admins can select client discovery"
  on public.client_discovery for select to authenticated
  using ((select public.is_admin()));
revoke select on table public.client_discovery from anon;

-- client_discovery_phases -------------------------------------------------------
drop policy "Anyone can select client discovery phases" on public.client_discovery_phases;
create policy "Admins can select client discovery phases"
  on public.client_discovery_phases for select to authenticated
  using ((select public.is_admin()));
revoke select on table public.client_discovery_phases from anon;

-- scope_definition --------------------------------------------------------------
drop policy "Anyone can select scope definition" on public.scope_definition;
create policy "Admins can select scope definition"
  on public.scope_definition for select to authenticated
  using ((select public.is_admin()));
revoke select on table public.scope_definition from anon;

-- scope_definition_docs ---------------------------------------------------------
drop policy "Anyone can select scope definition docs" on public.scope_definition_docs;
create policy "Admins can select scope definition docs"
  on public.scope_definition_docs for select to authenticated
  using ((select public.is_admin()));
revoke select on table public.scope_definition_docs from anon;

-- pricing -----------------------------------------------------------------------
drop policy "Anyone can select pricing" on public.pricing;
create policy "Admins can select pricing"
  on public.pricing for select to authenticated
  using ((select public.is_admin()));
revoke select on table public.pricing from anon;

-- projects ----------------------------------------------------------------------
drop policy "Anyone can select projects" on public.projects;
create policy "Admins can select projects"
  on public.projects for select to authenticated
  using ((select public.is_admin()));
revoke select on table public.projects from anon;

-- cvs ---------------------------------------------------------------------------
drop policy "Anyone can select cvs" on public.cvs;
create policy "Admins can select cvs"
  on public.cvs for select to authenticated
  using ((select public.is_admin()));
revoke select on table public.cvs from anon;

-- cv_sections -------------------------------------------------------------------
drop policy "Anyone can select cv sections" on public.cv_sections;
create policy "Admins can select cv sections"
  on public.cv_sections for select to authenticated
  using ((select public.is_admin()));
revoke select on table public.cv_sections from anon;

-- illustrations -----------------------------------------------------------------
drop policy "Anyone can select illustrations" on public.illustrations;
create policy "Admins can select illustrations"
  on public.illustrations for select to authenticated
  using ((select public.is_admin()));
revoke select on table public.illustrations from anon;

-- inspiration_images ------------------------------------------------------------
drop policy "Anyone can select inspiration images" on public.inspiration_images;
create policy "Admins can select inspiration images"
  on public.inspiration_images for select to authenticated
  using ((select public.is_admin()));
revoke select on table public.inspiration_images from anon;
