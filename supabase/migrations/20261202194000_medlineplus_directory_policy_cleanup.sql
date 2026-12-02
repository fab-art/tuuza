-- Keep authenticated directory reads separate from privileged write policies.
-- This avoids overlapping permissive SELECT policies and caches auth.uid() per statement.
drop policy if exists "Authenticated users can read MedlinePlus directory" on public.medlineplus_drug_directory;
create policy "Authenticated users can read MedlinePlus directory"
  on public.medlineplus_drug_directory for select to authenticated
  using ((select auth.uid()) is not null);

drop policy if exists "Platform admins manage MedlinePlus directory" on public.medlineplus_drug_directory;
create policy "Platform admins insert MedlinePlus directory"
  on public.medlineplus_drug_directory for insert to authenticated
  with check (public.is_platform_admin());
create policy "Platform admins update MedlinePlus directory"
  on public.medlineplus_drug_directory for update to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());
create policy "Platform admins delete MedlinePlus directory"
  on public.medlineplus_drug_directory for delete to authenticated
  using (public.is_platform_admin());
