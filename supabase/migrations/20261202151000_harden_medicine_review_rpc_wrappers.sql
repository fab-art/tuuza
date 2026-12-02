-- Harden wrapper execution: the private implementation remains inaccessible to API roles.
-- SECURITY DEFINER on the narrow public wrappers lets them call the private functions;
-- authorization is still enforced inside each private function using auth.uid().
create or replace function public.set_medicine_information_reviewer(
  p_user_id uuid, p_qualification text, p_registration_reference text, p_active boolean default true
) returns void language sql security definer
set search_path = public, private, auth, pg_temp
as $function$ select private.set_medicine_information_reviewer(p_user_id,p_qualification,p_registration_reference,p_active); $function$;

create or replace function public.publish_medicine_information(
  p_medicine_id uuid,
  p_pharmacological_class text default null,
  p_therapeutic_class text default null,
  p_atc_code text default null,
  p_mechanism_of_action text default null,
  p_approved_uses text default null,
  p_contraindications text default null,
  p_warnings text default null,
  p_common_side_effects text default null,
  p_storage_instructions text default null,
  p_counselling_points text default null,
  p_information_source text default null
) returns void language sql security definer
set search_path = public, private, auth, pg_temp
as $function$ select private.publish_medicine_information(
  p_medicine_id,p_pharmacological_class,p_therapeutic_class,p_atc_code,p_mechanism_of_action,
  p_approved_uses,p_contraindications,p_warnings,p_common_side_effects,p_storage_instructions,
  p_counselling_points,p_information_source
); $function$;

-- Keep audit-history visibility restricted to platform administrators.
drop policy if exists medicine_information_audit_reviewer_read on public.medicine_information_audit;
create policy medicine_information_audit_admin_read on public.medicine_information_audit
  for select to authenticated using (private.is_platform_admin());

revoke all on function public.set_medicine_information_reviewer(uuid,text,text,boolean) from public, anon;
revoke all on function public.publish_medicine_information(uuid,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
grant execute on function public.set_medicine_information_reviewer(uuid,text,text,boolean) to authenticated;
grant execute on function public.publish_medicine_information(uuid,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
