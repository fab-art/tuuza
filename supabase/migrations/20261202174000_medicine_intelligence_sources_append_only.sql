drop policy if exists medicine_intelligence_sources_admin_all on public.medicine_intelligence_sources;
drop policy if exists medicine_intelligence_sources_admin_read on public.medicine_intelligence_sources;
drop policy if exists medicine_intelligence_sources_admin_insert on public.medicine_intelligence_sources;
create policy medicine_intelligence_sources_admin_read on public.medicine_intelligence_sources
  for select to authenticated using ((select private.is_platform_admin()));
create policy medicine_intelligence_sources_admin_insert on public.medicine_intelligence_sources
  for insert to authenticated with check ((select private.is_platform_admin()));
revoke update, delete on public.medicine_intelligence_sources from authenticated;
grant select, insert on public.medicine_intelligence_sources to authenticated;

create or replace function private.deactivate_medicine_intelligence_source(p_source_id uuid)
returns void language plpgsql security definer set search_path = public,private,auth,pg_temp as $$
begin
  if auth.uid() is null or not private.is_platform_admin() then raise exception 'Platform administrator permission required'; end if;
  update public.medicine_intelligence_sources set active=false,updated_at=now()
    where id=p_source_id and active=true;
  if not found then raise exception 'Active evidence source not found'; end if;
end;
$$;
revoke all on function private.deactivate_medicine_intelligence_source(uuid) from public,anon;
grant execute on function private.deactivate_medicine_intelligence_source(uuid) to authenticated;

create or replace function public.deactivate_medicine_intelligence_source(p_source_id uuid)
returns void language sql security invoker set search_path = public,private,auth,pg_temp
as $$ select private.deactivate_medicine_intelligence_source(p_source_id); $$;
revoke all on function public.deactivate_medicine_intelligence_source(uuid) from public,anon;
grant execute on function public.deactivate_medicine_intelligence_source(uuid) to authenticated;