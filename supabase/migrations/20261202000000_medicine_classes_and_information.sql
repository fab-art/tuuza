-- Adds reviewed clinical-information fields to the shared medicine catalogue.
-- Fields intentionally remain NULL until populated from authoritative references and reviewed.
alter table public.medicines
  add column if not exists pharmacological_class text,
  add column if not exists therapeutic_class text,
  add column if not exists atc_code text,
  add column if not exists mechanism_of_action text,
  add column if not exists approved_uses text,
  add column if not exists contraindications text,
  add column if not exists warnings text,
  add column if not exists common_side_effects text,
  add column if not exists storage_instructions text,
  add column if not exists counselling_points text,
  add column if not exists information_source text,
  add column if not exists information_reviewed_at timestamptz;

comment on column public.medicines.pharmacological_class is 'Reviewed pharmacological class; NULL until validated against an authoritative reference.';
comment on column public.medicines.information_reviewed_at is 'Timestamp when medicine information was checked by an authorised reviewer.';
