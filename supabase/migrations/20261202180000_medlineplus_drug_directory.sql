-- MedlinePlus drug-directory provenance and exact-name matching.
-- This migration is additive: it does not overwrite existing medicine names,
-- Rwanda brand data, registration status, clinical fields, or human review metadata.

alter table public.medicines
  add column if not exists medlineplus_drug_name text,
  add column if not exists medlineplus_drug_url text,
  add column if not exists medlineplus_category text,
  add column if not exists medlineplus_category_status text not null default 'unclassified',
  add column if not exists medlineplus_category_evidence_quote text,
  add column if not exists medlineplus_category_rationale text,
  add column if not exists medlineplus_classified_at timestamptz,
  add column if not exists medlineplus_model text,
  add column if not exists medlineplus_match_status text not null default 'unmatched',
  add column if not exists medlineplus_match_confidence numeric,
  add column if not exists medlineplus_source_checked_at timestamptz;

alter table public.medicines
  drop constraint if exists medicines_medlineplus_category_status_check;
alter table public.medicines
  add constraint medicines_medlineplus_category_status_check
  check (medlineplus_category_status in ('unclassified','ai_classified','needs_review'));

alter table public.medicines
  drop constraint if exists medicines_medlineplus_match_status_check;
alter table public.medicines
  add constraint medicines_medlineplus_match_status_check
  check (medlineplus_match_status in ('unmatched','matched_exact','needs_review','not_listed'));

comment on column public.medicines.medlineplus_category is
  'AI-proposed browse category derived from the matched MedlinePlus drug monograph; must retain source provenance and remain distinct from WHO ATC and pharmacist review.';
comment on column public.medicines.medlineplus_category is
  'AI-generated Tuuza browse category selected from a controlled set of MedlinePlus topic labels, based on the matched MedlinePlus drug monograph; not an official MedlinePlus pharmacological taxonomy.';
comment on column public.medicines.medlineplus_match_status is
  'Exact generic-name match to the MedlinePlus drug directory; aliases and fuzzy matches require manual review.';

create table if not exists public.medlineplus_drug_directory (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  normalized_name text not null,
  medlineplus_url text not null,
  directory_letter text not null check (directory_letter ~ '^[A-Z]$'),
  entry_type text not null default 'drug',
  linked_drug_name text,
  source_name text not null default 'MedlinePlus, National Library of Medicine',
  source_page_url text not null,
  synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(display_name, medlineplus_url)
);

create index if not exists medlineplus_directory_normalized_name_idx
  on public.medlineplus_drug_directory(normalized_name);
create index if not exists medicines_medlineplus_match_status_idx
  on public.medicines(medlineplus_match_status);

alter table public.medlineplus_drug_directory enable row level security;
drop policy if exists "Authenticated users can read MedlinePlus directory" on public.medlineplus_drug_directory;
create policy "Authenticated users can read MedlinePlus directory"
  on public.medlineplus_drug_directory for select to authenticated
  using (auth.uid() is not null);
drop policy if exists "Platform admins manage MedlinePlus directory" on public.medlineplus_drug_directory;
create policy "Platform admins manage MedlinePlus directory"
  on public.medlineplus_drug_directory for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create or replace function public.match_medlineplus_directory_to_medicines()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  matched_count integer;
begin
  with unique_names as (
    select normalized_name, min(display_name) as display_name, min(medlineplus_url) as medlineplus_url,
           count(distinct medlineplus_url) as url_count
    from public.medlineplus_drug_directory
    group by normalized_name
    having count(distinct medlineplus_url) = 1
  ), exact_matches as (
    select m.id, d.display_name, d.medlineplus_url
    from public.medicines m
    join unique_names d
      on regexp_replace(lower(trim(m.generic_name)), '[^a-z0-9]+', '', 'g') = d.normalized_name
  )
  update public.medicines m
  set medlineplus_drug_name = x.display_name,
      medlineplus_drug_url = x.medlineplus_url,
      medlineplus_match_status = 'matched_exact',
      medlineplus_match_confidence = 1,
      medlineplus_source_checked_at = now()
  from exact_matches x
  where m.id = x.id;
  get diagnostics matched_count = row_count;
  return matched_count;
end;
$$;

revoke all on function public.match_medlineplus_directory_to_medicines() from public, anon, authenticated;
grant execute on function public.match_medlineplus_directory_to_medicines() to service_role;
