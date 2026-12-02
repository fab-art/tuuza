-- Tuuza Pharmaceutical Intelligence: autonomous, evidence-gated medicine enrichment.
create table if not exists public.medicine_intelligence_sources (
  id uuid primary key default gen_random_uuid(),
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  source_type text not null check (source_type in ('rwanda_fda_register','rwanda_fda_product_information','rwanda_national_guideline','who_atc_index','who_guideline','other_regulator_product_information')),
  issuer text not null,
  title text not null,
  source_url text not null,
  source_version text,
  jurisdiction text not null default 'RW',
  exact_product_match boolean not null default false,
  field_scope text[] not null default '{}',
  evidence_text text not null check (length(trim(evidence_text)) between 40 and 20000),
  evidence_sha256 text not null,
  active boolean not null default true,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint medicine_intelligence_source_url_https check (source_url ~ '^https://')
);
create index if not exists medicine_intelligence_sources_medicine_active_idx on public.medicine_intelligence_sources(medicine_id, active, created_at desc);

create table if not exists public.medicine_intelligence_jobs (
  id uuid primary key default gen_random_uuid(),
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  status text not null default 'queued' check (status in ('queued','running','completed','quarantined','failed')),
  requested_by uuid not null references auth.users(id),
  attempt_count integer not null default 0 check (attempt_count between 0 and 5),
  model_name text,
  prompt_version text,
  confidence numeric(5,4),
  result jsonb,
  published_fields text[] not null default '{}',
  withheld_fields jsonb not null default '{}'::jsonb,
  error_code text,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists medicine_intelligence_one_active_job_per_medicine on public.medicine_intelligence_jobs(medicine_id) where status in ('queued','running');
create index if not exists medicine_intelligence_jobs_status_created_idx on public.medicine_intelligence_jobs(status, created_at);

create table if not exists public.medicine_intelligence_audit (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null unique references public.medicine_intelligence_jobs(id) on delete restrict,
  medicine_id uuid not null references public.medicines(id) on delete restrict,
  model_name text not null,
  prompt_version text not null,
  sources_used jsonb not null default '[]'::jsonb,
  before_data jsonb not null,
  after_data jsonb not null,
  published_fields text[] not null default '{}',
  withheld_fields jsonb not null default '{}'::jsonb,
  decision text not null check (decision in ('auto_published','partially_published','quarantined')),
  created_at timestamptz not null default now()
);

alter table public.medicines
  add column if not exists ai_classification_status text not null default 'not_processed' check (ai_classification_status in ('not_processed','queued','published','partial','quarantined','failed')),
  add column if not exists ai_confidence numeric(5,4),
  add column if not exists ai_last_processed_at timestamptz,
  add column if not exists ai_last_job_id uuid references public.medicine_intelligence_jobs(id);

alter table public.medicine_intelligence_sources enable row level security;
alter table public.medicine_intelligence_jobs enable row level security;
alter table public.medicine_intelligence_audit enable row level security;
drop policy if exists medicine_intelligence_sources_admin_all on public.medicine_intelligence_sources;
create policy medicine_intelligence_sources_admin_all on public.medicine_intelligence_sources for all to authenticated using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));
drop policy if exists medicine_intelligence_jobs_admin_read on public.medicine_intelligence_jobs;
create policy medicine_intelligence_jobs_admin_read on public.medicine_intelligence_jobs for select to authenticated using ((select private.is_platform_admin()));
drop policy if exists medicine_intelligence_audit_admin_read on public.medicine_intelligence_audit;
create policy medicine_intelligence_audit_admin_read on public.medicine_intelligence_audit for select to authenticated using ((select private.is_platform_admin()));
grant select, insert, update, delete on public.medicine_intelligence_sources to authenticated;
grant select on public.medicine_intelligence_jobs, public.medicine_intelligence_audit to authenticated;
grant select, insert, update on public.medicine_intelligence_sources to service_role;
grant select, insert, update on public.medicine_intelligence_jobs to service_role;
grant select, insert on public.medicine_intelligence_audit to service_role;

create or replace function public.enqueue_medicine_intelligence(p_medicine_id uuid default null, p_limit integer default 20)
returns integer language plpgsql security definer set search_path = public, private, auth, pg_temp as $$
declare v_count integer := 0;
begin
  if auth.uid() is null or not private.is_platform_admin() then raise exception 'Platform administrator permission required'; end if;
  if p_limit < 1 or p_limit > 100 then raise exception 'Batch size must be between 1 and 100'; end if;
  if p_medicine_id is not null then
    if not exists(select 1 from public.medicines where id=p_medicine_id) then raise exception 'Medicine not found'; end if;
    insert into public.medicine_intelligence_jobs(medicine_id,requested_by) values(p_medicine_id,auth.uid()) on conflict do nothing;
    get diagnostics v_count = row_count;
    if v_count > 0 then update public.medicines set ai_classification_status='queued' where id=p_medicine_id; end if;
  else
    with candidates as (
      select m.id from public.medicines m
      where m.ai_classification_status not in ('published','partial')
        and not exists(select 1 from public.medicine_intelligence_jobs j where j.medicine_id=m.id and j.status in ('queued','running'))
      order by m.created_at,m.id limit p_limit
    ), inserted as (
      insert into public.medicine_intelligence_jobs(medicine_id,requested_by) select id,auth.uid() from candidates on conflict do nothing returning medicine_id
    )
    select count(*)::integer into v_count from inserted;
    update public.medicines m set ai_classification_status='queued'
    where exists(select 1 from public.medicine_intelligence_jobs j where j.medicine_id=m.id and j.status='queued' and j.requested_by=auth.uid() and j.created_at > now()-interval '2 seconds');
  end if;
  return v_count;
end;
$$;
revoke all on function public.enqueue_medicine_intelligence(uuid,integer) from public,anon;
grant execute on function public.enqueue_medicine_intelligence(uuid,integer) to authenticated;
comment on table public.medicine_intelligence_sources is 'Admin-curated evidence records for autonomous enrichment; every source is scoped to exact fields and product identity.';
comment on table public.medicine_intelligence_jobs is 'Asynchronous AI enrichment queue. AI is never allowed to modify regulatory registration status.';
comment on table public.medicine_intelligence_audit is 'Append-only provenance and before/after snapshots for autonomous medicine information publication.';
