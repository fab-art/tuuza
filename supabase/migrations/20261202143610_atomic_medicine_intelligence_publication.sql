create or replace function public.commit_medicine_intelligence_publication(
  p_job_id uuid, p_model_name text, p_prompt_version text, p_confidence numeric,
  p_sources_used jsonb, p_updates jsonb, p_withheld_fields jsonb, p_result jsonb, p_decision text
) returns jsonb language plpgsql security definer set search_path = public, auth, pg_temp as $$
declare
  v_job public.medicine_intelligence_jobs%rowtype;
  v_medicine public.medicines%rowtype;
  v_before jsonb; v_after jsonb; v_fields text[]; v_ai_status text; v_now timestamptz := now();
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'Service role required'; end if;
  if p_decision not in ('auto_published','partially_published','quarantined') then raise exception 'Invalid publication decision'; end if;
  if jsonb_typeof(coalesce(p_updates,'{}'::jsonb)) <> 'object' then raise exception 'Updates must be a JSON object'; end if;
  if exists(select 1 from jsonb_object_keys(coalesce(p_updates,'{}'::jsonb)) as k where k not in ('pharmacological_class','therapeutic_class','atc_code','mechanism_of_action','approved_uses','contraindications','warnings','common_side_effects','storage_instructions','counselling_points')) then raise exception 'Unsupported medicine field'; end if;
  select * into v_job from public.medicine_intelligence_jobs where id=p_job_id for update;
  if not found or v_job.status <> 'running' then raise exception 'AI job is not in running state'; end if;
  select * into v_medicine from public.medicines where id=v_job.medicine_id for update;
  if not found then raise exception 'Medicine not found'; end if;
  select coalesce(array_agg(key order by key),'{}'::text[]) into v_fields from jsonb_object_keys(coalesce(p_updates,'{}'::jsonb)) as key;
  v_ai_status := case p_decision when 'auto_published' then 'published' when 'partially_published' then 'partial' else 'quarantined' end;
  v_before := jsonb_build_object('pharmacological_class',v_medicine.pharmacological_class,'therapeutic_class',v_medicine.therapeutic_class,'atc_code',v_medicine.atc_code,'mechanism_of_action',v_medicine.mechanism_of_action,'approved_uses',v_medicine.approved_uses,'contraindications',v_medicine.contraindications,'warnings',v_medicine.warnings,'common_side_effects',v_medicine.common_side_effects,'storage_instructions',v_medicine.storage_instructions,'counselling_points',v_medicine.counselling_points,'information_source',v_medicine.information_source,'ai_classification_status',v_medicine.ai_classification_status,'ai_confidence',v_medicine.ai_confidence);
  update public.medicines set
    pharmacological_class=case when p_updates ? 'pharmacological_class' then p_updates->>'pharmacological_class' else pharmacological_class end,
    therapeutic_class=case when p_updates ? 'therapeutic_class' then p_updates->>'therapeutic_class' else therapeutic_class end,
    atc_code=case when p_updates ? 'atc_code' then p_updates->>'atc_code' else atc_code end,
    mechanism_of_action=case when p_updates ? 'mechanism_of_action' then p_updates->>'mechanism_of_action' else mechanism_of_action end,
    approved_uses=case when p_updates ? 'approved_uses' then p_updates->>'approved_uses' else approved_uses end,
    contraindications=case when p_updates ? 'contraindications' then p_updates->>'contraindications' else contraindications end,
    warnings=case when p_updates ? 'warnings' then p_updates->>'warnings' else warnings end,
    common_side_effects=case when p_updates ? 'common_side_effects' then p_updates->>'common_side_effects' else common_side_effects end,
    storage_instructions=case when p_updates ? 'storage_instructions' then p_updates->>'storage_instructions' else storage_instructions end,
    counselling_points=case when p_updates ? 'counselling_points' then p_updates->>'counselling_points' else counselling_points end,
    information_source=case when cardinality(v_fields)>0 then coalesce(p_sources_used,'[]'::jsonb)::text else information_source end,
    ai_classification_status=v_ai_status, ai_confidence=case when p_confidence between 0 and 1 then p_confidence else null end,
    ai_last_processed_at=v_now, ai_last_job_id=p_job_id where id=v_medicine.id;
  select jsonb_build_object('pharmacological_class',pharmacological_class,'therapeutic_class',therapeutic_class,'atc_code',atc_code,'mechanism_of_action',mechanism_of_action,'approved_uses',approved_uses,'contraindications',contraindications,'warnings',warnings,'common_side_effects',common_side_effects,'storage_instructions',storage_instructions,'counselling_points',counselling_points,'information_source',information_source,'ai_classification_status',ai_classification_status,'ai_confidence',ai_confidence,'ai_last_processed_at',ai_last_processed_at,'ai_last_job_id',ai_last_job_id) into v_after from public.medicines where id=v_medicine.id;
  insert into public.medicine_intelligence_audit(job_id,medicine_id,model_name,prompt_version,sources_used,before_data,after_data,published_fields,withheld_fields,decision)
  values(p_job_id,v_medicine.id,p_model_name,p_prompt_version,coalesce(p_sources_used,'[]'::jsonb),v_before,v_after,v_fields,coalesce(p_withheld_fields,'{}'::jsonb),p_decision);
  update public.medicine_intelligence_jobs set status=case when p_decision='quarantined' then 'quarantined' else 'completed' end,model_name=p_model_name,prompt_version=p_prompt_version,confidence=case when p_confidence between 0 and 1 then p_confidence else null end,result=coalesce(p_result,'{}'::jsonb),published_fields=v_fields,withheld_fields=coalesce(p_withheld_fields,'{}'::jsonb),completed_at=v_now,updated_at=v_now,error_code=null,error_message=null where id=p_job_id;
  return jsonb_build_object('medicine_id',v_medicine.id,'status',v_ai_status,'published_fields',v_fields);
end;
$$;
revoke all on function public.commit_medicine_intelligence_publication(uuid,text,text,numeric,jsonb,jsonb,jsonb,jsonb,text) from public,anon,authenticated;
grant execute on function public.commit_medicine_intelligence_publication(uuid,text,text,numeric,jsonb,jsonb,jsonb,jsonb,text) to service_role;