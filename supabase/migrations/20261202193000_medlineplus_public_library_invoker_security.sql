-- Harden the public MedlinePlus browse RPCs.
-- Use SECURITY INVOKER and grant anonymous access only to the curated columns returned by the library.

drop policy if exists "Anonymous read MedlinePlus directory" on public.medlineplus_drug_directory;
create policy "Anonymous read MedlinePlus directory"
  on public.medlineplus_drug_directory for select to anon using (true);

grant select (id, display_name, medlineplus_url, directory_letter, entry_type, synced_at)
  on public.medlineplus_drug_directory to anon, authenticated;

drop policy if exists "Anonymous read medicine library fields" on public.medicines;
create policy "Anonymous read medicine library fields"
  on public.medicines for select to anon using (true);

grant select (
  id, generic_name, brand_name, strength, dosage_form, pack_description, manufacturer, registration_status,
  medlineplus_drug_name, medlineplus_drug_url, medlineplus_match_status, medlineplus_category,
  medlineplus_category_status, medlineplus_drug_class, medlineplus_therapeutic_categories,
  medlineplus_therapeutic_uses, medlineplus_medication_type, medlineplus_classification_status,
  medlineplus_classification_evidence_quote, medlineplus_classification_rationale, medlineplus_classified_at
) on public.medicines to anon;

create or replace function public.browse_medlineplus_library(
  p_search text default null, p_letter text default null, p_category text default null,
  p_status text default null, p_limit integer default 60, p_offset integer default 0
) returns table (
  id uuid, generic_name text, brand_name text, strength text, dosage_form text,
  pack_description text, manufacturer text, registration_status text,
  medlineplus_drug_name text, medlineplus_drug_url text, medlineplus_match_status text,
  medlineplus_category text, medlineplus_category_status text,
  medlineplus_drug_class text, medlineplus_therapeutic_categories text[],
  medlineplus_therapeutic_uses text[], medlineplus_medication_type text,
  medlineplus_classification_status text, medlineplus_classification_evidence_quote text,
  medlineplus_classification_rationale text, medlineplus_classified_at timestamptz
) language sql stable security invoker set search_path = public as $$
  select m.id,m.generic_name,m.brand_name,m.strength,m.dosage_form,m.pack_description,m.manufacturer,m.registration_status,
    m.medlineplus_drug_name,m.medlineplus_drug_url,m.medlineplus_match_status,m.medlineplus_category,m.medlineplus_category_status,
    m.medlineplus_drug_class,m.medlineplus_therapeutic_categories,m.medlineplus_therapeutic_uses,m.medlineplus_medication_type,
    m.medlineplus_classification_status,m.medlineplus_classification_evidence_quote,m.medlineplus_classification_rationale,m.medlineplus_classified_at
  from public.medicines m
  where (p_search is null or concat_ws(' ',m.generic_name,m.brand_name,m.strength,m.dosage_form,m.manufacturer,m.medlineplus_drug_name) ilike '%'||p_search||'%')
    and (p_letter is null or upper(left(coalesce(m.medlineplus_drug_name,m.generic_name),1)) = upper(p_letter))
    and (p_category is null or p_category = any(m.medlineplus_therapeutic_categories) or m.medlineplus_category = p_category)
    and (p_status is null or (p_status='matched' and m.medlineplus_match_status='matched_exact') or (p_status='unmatched' and coalesce(m.medlineplus_match_status,'unmatched')<>'matched_exact') or (p_status='classified' and m.medlineplus_classification_status='ai_classified') or (p_status='review' and m.medlineplus_classification_status='needs_review'))
  order by coalesce(m.medlineplus_drug_name,m.generic_name),m.brand_name
  limit greatest(1,least(coalesce(p_limit,60),200)) offset greatest(coalesce(p_offset,0),0);
$$;

create or replace function public.browse_medlineplus_directory(
  p_letter text default null, p_search text default null, p_limit integer default 100, p_offset integer default 0
) returns table (id uuid, display_name text, medlineplus_url text, directory_letter text, entry_type text, synced_at timestamptz)
language sql stable security invoker set search_path=public as $$
  select d.id,d.display_name,d.medlineplus_url,d.directory_letter,d.entry_type,d.synced_at
  from public.medlineplus_drug_directory d
  where (p_letter is null or d.directory_letter=upper(p_letter))
    and (p_search is null or d.display_name ilike '%'||p_search||'%')
  order by d.display_name
  limit greatest(1,least(coalesce(p_limit,100),250)) offset greatest(coalesce(p_offset,0),0);
$$;
revoke all on function public.browse_medlineplus_library(text,text,text,text,integer,integer) from public;
revoke all on function public.browse_medlineplus_directory(text,text,integer,integer) from public;
grant execute on function public.browse_medlineplus_library(text,text,text,text,integer,integer) to anon, authenticated;
grant execute on function public.browse_medlineplus_directory(text,text,integer,integer) to anon, authenticated;
