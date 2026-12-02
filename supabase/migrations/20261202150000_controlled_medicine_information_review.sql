-- Controlled clinical-information review workflow.
-- Platform administrators may nominate qualified reviewers; only active nominated reviewers can publish medicine information.
alter table public.medicines
  add column if not exists information_reviewed_by uuid references auth.users(id) on delete set null;

create table if not exists public.medicine_information_reviewers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  qualification text not null check (length(trim(qualification)) between 3 and 200),
  registration_reference text,
  active boolean not null default true,
  approved_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.medicine_information_audit (
  id uuid primary key default gen_random_uuid(),
  medicine_id uuid not null references public.medicines(id) on delete restrict,
  reviewer_id uuid not null references auth.users(id),
  source text not null check (length(trim(source)) >= 5),
  before_data jsonb not null,
  after_data jsonb not null,
  reviewed_at timestamptz not null default now()
);

alter table public.medicine_information_reviewers enable row level security;
alter table public.medicine_information_audit enable row level security;

drop policy if exists medicine_information_reviewers_admin_read on public.medicine_information_reviewers;
create policy medicine_information_reviewers_admin_read on public.medicine_information_reviewers
  for select to authenticated using (private.is_platform_admin());

drop policy if exists medicine_information_audit_reviewer_read on public.medicine_information_audit;
create policy medicine_information_audit_reviewer_read on public.medicine_information_audit
  for select to authenticated using (private.is_platform_admin() or exists (
    select 1 from public.medicine_information_reviewers r
    where r.user_id = (select auth.uid()) and r.active
  ));

revoke all on public.medicine_information_reviewers from anon, authenticated;
revoke all on public.medicine_information_audit from anon, authenticated;
grant select on public.medicine_information_reviewers, public.medicine_information_audit to authenticated;

create or replace function private.set_medicine_information_reviewer(
  p_user_id uuid, p_qualification text, p_registration_reference text, p_active boolean
) returns void
language plpgsql security definer
set search_path = public, private, auth, pg_temp
as $function$
begin
  if not private.is_platform_admin() then raise exception 'Platform administrator permission required'; end if;
  if p_user_id is null then raise exception 'Reviewer user is required'; end if;
  if p_qualification is null or length(trim(p_qualification)) < 3 then raise exception 'Reviewer qualification is required'; end if;
  insert into public.medicine_information_reviewers(user_id,qualification,registration_reference,active,approved_by,updated_at)
  values(p_user_id,trim(p_qualification),nullif(trim(p_registration_reference),''),coalesce(p_active,true),auth.uid(),now())
  on conflict(user_id) do update set
    qualification=excluded.qualification,
    registration_reference=excluded.registration_reference,
    active=excluded.active,
    approved_by=auth.uid(),
    updated_at=now();
end;
$function$;

create or replace function private.publish_medicine_information(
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
) returns void
language plpgsql security definer
set search_path = public, private, auth, pg_temp
as $function$
declare
  v_before jsonb;
  v_after jsonb;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists(select 1 from public.medicine_information_reviewers r where r.user_id=auth.uid() and r.active) then
    raise exception 'Active medicine-information reviewer permission required';
  end if;
  if p_medicine_id is null then raise exception 'Medicine is required'; end if;
  if p_information_source is null or length(trim(p_information_source)) < 5 then
    raise exception 'A traceable information source is required';
  end if;

  select jsonb_build_object(
    'pharmacological_class',pharmacological_class,'therapeutic_class',therapeutic_class,'atc_code',atc_code,
    'mechanism_of_action',mechanism_of_action,'approved_uses',approved_uses,'contraindications',contraindications,
    'warnings',warnings,'common_side_effects',common_side_effects,'storage_instructions',storage_instructions,
    'counselling_points',counselling_points,'information_source',information_source,
    'information_reviewed_at',information_reviewed_at,'information_reviewed_by',information_reviewed_by
  ) into v_before from public.medicines where id=p_medicine_id for update;
  if v_before is null then raise exception 'Medicine not found'; end if;

  update public.medicines set
    pharmacological_class=nullif(trim(p_pharmacological_class),''),
    therapeutic_class=nullif(trim(p_therapeutic_class),''),
    atc_code=nullif(trim(p_atc_code),''),
    mechanism_of_action=nullif(trim(p_mechanism_of_action),''),
    approved_uses=nullif(trim(p_approved_uses),''),
    contraindications=nullif(trim(p_contraindications),''),
    warnings=nullif(trim(p_warnings),''),
    common_side_effects=nullif(trim(p_common_side_effects),''),
    storage_instructions=nullif(trim(p_storage_instructions),''),
    counselling_points=nullif(trim(p_counselling_points),''),
    information_source=trim(p_information_source),
    information_reviewed_at=now(),
    information_reviewed_by=auth.uid()
  where id=p_medicine_id;

  select jsonb_build_object(
    'pharmacological_class',pharmacological_class,'therapeutic_class',therapeutic_class,'atc_code',atc_code,
    'mechanism_of_action',mechanism_of_action,'approved_uses',approved_uses,'contraindications',contraindications,
    'warnings',warnings,'common_side_effects',common_side_effects,'storage_instructions',storage_instructions,
    'counselling_points',counselling_points,'information_source',information_source,
    'information_reviewed_at',information_reviewed_at,'information_reviewed_by',information_reviewed_by
  ) into v_after from public.medicines where id=p_medicine_id;

  insert into public.medicine_information_audit(medicine_id,reviewer_id,source,before_data,after_data)
  values(p_medicine_id,auth.uid(),trim(p_information_source),v_before,v_after);
end;
$function$;

revoke all on function private.set_medicine_information_reviewer(uuid,text,text,boolean) from public, anon, authenticated;
revoke all on function private.publish_medicine_information(uuid,text,text,text,text,text,text,text,text,text,text,text) from public, anon, authenticated;

create or replace function public.set_medicine_information_reviewer(
  p_user_id uuid, p_qualification text, p_registration_reference text, p_active boolean default true
) returns void language sql security invoker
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
) returns void language sql security invoker
set search_path = public, private, auth, pg_temp
as $function$ select private.publish_medicine_information(
  p_medicine_id,p_pharmacological_class,p_therapeutic_class,p_atc_code,p_mechanism_of_action,
  p_approved_uses,p_contraindications,p_warnings,p_common_side_effects,p_storage_instructions,
  p_counselling_points,p_information_source
); $function$;

revoke all on function public.set_medicine_information_reviewer(uuid,text,text,boolean) from public, anon;
revoke all on function public.publish_medicine_information(uuid,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
grant execute on function public.set_medicine_information_reviewer(uuid,text,text,boolean) to authenticated;
grant execute on function public.publish_medicine_information(uuid,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
