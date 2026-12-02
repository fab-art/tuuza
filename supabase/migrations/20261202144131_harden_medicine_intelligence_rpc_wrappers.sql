create or replace function private.enqueue_medicine_intelligence(p_medicine_id uuid default null, p_limit integer default 20)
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
revoke all on function private.enqueue_medicine_intelligence(uuid,integer) from public,anon;
grant execute on function private.enqueue_medicine_intelligence(uuid,integer) to authenticated;
create or replace function public.enqueue_medicine_intelligence(p_medicine_id uuid default null,p_limit integer default 20)
returns integer language sql security invoker set search_path = public,private,auth,pg_temp
as $$ select private.enqueue_medicine_intelligence(p_medicine_id,p_limit); $$;
revoke all on function public.enqueue_medicine_intelligence(uuid,integer) from public,anon;
grant execute on function public.enqueue_medicine_intelligence(uuid,integer) to authenticated;

grant execute on function private.publish_medicine_information(uuid,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function private.set_medicine_information_reviewer(uuid,text,text,boolean) to authenticated;

create or replace function public.is_medicine_information_reviewer()
returns boolean language sql stable security invoker set search_path = public,private,auth,pg_temp
as $$ select exists(select 1 from public.medicine_information_reviewers r where r.user_id=auth.uid() and r.active); $$;

create or replace function public.publish_medicine_information(
  p_medicine_id uuid default null,p_pharmacological_class text default null,p_therapeutic_class text default null,
  p_atc_code text default null,p_mechanism_of_action text default null,p_approved_uses text default null,
  p_contraindications text default null,p_warnings text default null,p_common_side_effects text default null,
  p_storage_instructions text default null,p_counselling_points text default null,p_information_source text default null
) returns void language sql security invoker set search_path = public,private,auth,pg_temp
as $$ select private.publish_medicine_information(p_medicine_id,p_pharmacological_class,p_therapeutic_class,p_atc_code,p_mechanism_of_action,p_approved_uses,p_contraindications,p_warnings,p_common_side_effects,p_storage_instructions,p_counselling_points,p_information_source); $$;

create or replace function public.set_medicine_information_reviewer(
  p_user_id uuid default null,p_qualification text default null,p_registration_reference text default null,p_active boolean default true
) returns void language sql security invoker set search_path = public,private,auth,pg_temp
as $$ select private.set_medicine_information_reviewer(p_user_id,p_qualification,p_registration_reference,p_active); $$;