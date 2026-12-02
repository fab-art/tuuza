create or replace function public.enqueue_medicine_intelligence(p_medicine_id uuid default null, p_limit integer default 20)
returns integer language plpgsql security definer set search_path = public, private, auth, pg_temp as $$
declare v_count integer := 0; v_job_id uuid;
begin
  if auth.uid() is null or not private.is_platform_admin() then raise exception 'Platform administrator permission required'; end if;
  if p_limit < 1 or p_limit > 100 then raise exception 'Batch size must be between 1 and 100'; end if;
  if p_medicine_id is not null then
    if not exists(select 1 from public.medicines where id=p_medicine_id) then raise exception 'Medicine not found'; end if;
    if not exists(select 1 from public.medicine_intelligence_sources where medicine_id=p_medicine_id and active) then raise exception 'No active evidence sources are registered for this medicine'; end if;
    insert into public.medicine_intelligence_jobs(medicine_id,requested_by) values(p_medicine_id,auth.uid()) on conflict do nothing returning id into v_job_id;
    if v_job_id is not null then update public.medicines set ai_classification_status='queued' where id=p_medicine_id; v_count := 1; end if;
  else
    with candidates as (
      select m.id from public.medicines m
      where m.ai_classification_status not in ('published','partial')
        and exists(select 1 from public.medicine_intelligence_sources s where s.medicine_id=m.id and s.active)
        and not exists(select 1 from public.medicine_intelligence_jobs j where j.medicine_id=m.id and j.status in ('queued','running'))
      order by m.created_at,m.id limit p_limit
    ), inserted as (
      insert into public.medicine_intelligence_jobs(medicine_id,requested_by) select id,auth.uid() from candidates on conflict do nothing returning medicine_id
    ), marked as (
      update public.medicines m set ai_classification_status='queued' from inserted i where m.id=i.medicine_id returning m.id
    )
    select count(*)::integer into v_count from marked;
  end if;
  return v_count;
end;
$$;
revoke all on function public.enqueue_medicine_intelligence(uuid,integer) from public,anon;
grant execute on function public.enqueue_medicine_intelligence(uuid,integer) to authenticated;