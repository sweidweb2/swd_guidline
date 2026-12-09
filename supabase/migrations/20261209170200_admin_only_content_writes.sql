-- Shared content is written by admins only (signed-in ≠ admin).
--
-- 20261209170000 introduced profiles.role + public.is_admin() and locked
-- profiles / inspirations to admins. The content tables from main (client
-- discovery, scope definition, pricing guide, portfolio projects, web pricing
-- standards) and the project-images bucket still let any authenticated user
-- insert / update / delete. Replace those write policies with admin-only
-- equivalents. Reads are unchanged.
--
-- Owner-scoped tables (cvs, cv_sections, pricings) already restrict writes to
-- the row owner and are left as they are.

-- client_discovery ------------------------------------------------------------
drop policy "Authenticated users can update client discovery" on public.client_discovery;
create policy "Admins can update client discovery"
  on public.client_discovery for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- client_discovery_phases -----------------------------------------------------
drop policy "Authenticated users can insert client discovery phases" on public.client_discovery_phases;
drop policy "Authenticated users can update client discovery phases" on public.client_discovery_phases;
drop policy "Authenticated users can delete client discovery phases" on public.client_discovery_phases;
create policy "Admins can insert client discovery phases"
  on public.client_discovery_phases for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update client discovery phases"
  on public.client_discovery_phases for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete client discovery phases"
  on public.client_discovery_phases for delete to authenticated
  using ((select public.is_admin()));

-- scope_definition --------------------------------------------------------------
drop policy "Authenticated users can update scope definition" on public.scope_definition;
create policy "Admins can update scope definition"
  on public.scope_definition for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- scope_definition_docs -------------------------------------------------------
drop policy "Authenticated users can insert scope definition docs" on public.scope_definition_docs;
drop policy "Authenticated users can update scope definition docs" on public.scope_definition_docs;
drop policy "Authenticated users can delete scope definition docs" on public.scope_definition_docs;
create policy "Admins can insert scope definition docs"
  on public.scope_definition_docs for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update scope definition docs"
  on public.scope_definition_docs for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete scope definition docs"
  on public.scope_definition_docs for delete to authenticated
  using ((select public.is_admin()));

-- pricing (pricing guide) ----------------------------------------------------
drop policy "Authenticated users can update pricing" on public.pricing;
create policy "Admins can update pricing"
  on public.pricing for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- projects (portfolio) ---------------------------------------------------------
drop policy "Authenticated users can insert projects" on public.projects;
drop policy "Authenticated users can update projects" on public.projects;
drop policy "Authenticated users can delete projects" on public.projects;
create policy "Admins can insert projects"
  on public.projects for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update projects"
  on public.projects for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete projects"
  on public.projects for delete to authenticated
  using ((select public.is_admin()));

-- web_pricing_standards ---------------------------------------------------------
drop policy "Authenticated users can insert web pricing standards" on public.web_pricing_standards;
drop policy "Authenticated users can update web pricing standards" on public.web_pricing_standards;
drop policy "Authenticated users can delete web pricing standards" on public.web_pricing_standards;
create policy "Admins can insert web pricing standards"
  on public.web_pricing_standards for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update web pricing standards"
  on public.web_pricing_standards for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete web pricing standards"
  on public.web_pricing_standards for delete to authenticated
  using ((select public.is_admin()));

-- project-images bucket (storage.objects) --------------------------------------
-- Same path / extension rules as before, plus the admin check.
drop policy "Authenticated users can upload project images" on storage.objects;
drop policy "Authenticated users can update project images" on storage.objects;
drop policy "Authenticated users can delete project images" on storage.objects;

create policy "Admins can upload project images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'project-images'
    and (select public.is_admin())
    and (storage.foldername(name))[1] = 'projects'
    and lower(storage.extension(name)) in ('jpg', 'png', 'webp', 'avif')
  );

create policy "Admins can update project images"
  on storage.objects for update to authenticated
  using (bucket_id = 'project-images' and (select public.is_admin()))
  with check (
    bucket_id = 'project-images'
    and (select public.is_admin())
    and (storage.foldername(name))[1] = 'projects'
    and lower(storage.extension(name)) in ('jpg', 'png', 'webp', 'avif')
  );

create policy "Admins can delete project images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'project-images' and (select public.is_admin()));

-- Grants -------------------------------------------------------------------------
-- Supabase default privileges give anon ALL on new public tables. RLS blocks
-- it, but anon never writes content, so drop the unused write grants too.
revoke insert, update, delete, truncate, references, trigger
  on table
    public.client_discovery,
    public.client_discovery_phases,
    public.scope_definition,
    public.scope_definition_docs,
    public.pricing,
    public.projects,
    public.web_pricing_standards,
    public.cvs,
    public.cv_sections,
    public.pricings
  from anon;
