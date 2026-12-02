# Tuuza medicine information governance

## Scope

This workflow maintains a source-backed medicine catalogue for procurement and reference. It is not a prescribing engine, diagnostic tool, therapeutic substitution service, or replacement for the approved product leaflet or national treatment guidelines.

## Source hierarchy

Use the source that answers the specific field; do not treat one reference as authority for every field.

1. **Rwanda FDA registered pharmaceutical products register** — product identity and local registration reference, including brand, generic/ingredient name, strength, dosage form, pack, manufacturer, marketing authorisation holder and registration validity. Verify the exact product and current register status. A working-reference workbook is not proof of current registration.
2. **Rwanda FDA-approved product information / package insert / SmPC** — product-specific approved indications, contraindications, warnings, precautions, adverse reactions, storage and patient information. Match exact brand, strength, formulation and route where possible.
3. **WHO Collaborating Centre for Drug Statistics Methodology, ATC/DDD Index (current annual edition)** — official ATC code and ATC hierarchy. ATC is an anatomical/therapeutic/chemical classification used for medicine-use monitoring and research; it is not by itself a complete pharmacological monograph or prescribing recommendation.
4. **Rwanda national treatment guidelines and essential medicines references** — local clinical-use context, standard treatment pathways and nationally adopted recommendations. Record edition and page/section.
5. **Recognised regulator-approved product information from another jurisdiction or reputable drug references** — use only when the Rwanda-specific product information is unavailable. Label the jurisdiction and edition, and require reviewer judgement before publishing it as applicable locally.

## Field-specific rules

- Distinguish the **active ingredient**, **pharmacological class**, **therapeutic class**, and **ATC classification**. They are related but not interchangeable.
- Classify combination products only when the ingredients and formulation are sufficiently identified. Do not infer an ATC code from a brand name alone.
- Record product-specific indications and safety details only when the exact product information supports them. Do not copy a generic monograph onto every brand/formulation without checking route, strength, release type and combination ingredients.
- Do not infer registration status from a missing register result or missing source field.
- Do not invent a mechanism, approved use, contraindication, warning, adverse effect, storage condition or counselling statement. Leave the field blank when it cannot be verified.
- Use neutral language and preserve meaningful source qualifications such as age restrictions, route, renal/hepatic considerations and formulation limitations.
- Do not add dosage recommendations or individual patient advice in this catalogue.

## Review and audit

- Every publication requires a traceable source reference (issuer, document title, version/date and URL or stable reference).
- Only users nominated by a Tuuza platform administrator may publish medicine information. Qualification and professional registration reference are recorded for the reviewer.
- Each save records the reviewer, timestamp, source and before/after field snapshots in `medicine_information_audit`.
- A platform administrator should periodically review reviewer access and deactivate access when it is no longer appropriate.
- Corrections should be made by a new reviewed publication; do not erase or overwrite the audit history.
- Clinical content should be independently checked by a suitably qualified pharmacist or other authorised professional before it is made available to marketplace users.

## Current catalogue state

The initial 2,612 imported records are working-reference records. Classification and clinical fields remain blank until they have been individually matched to authoritative sources and reviewed. No bulk auto-classification is performed from brand-name similarity alone.

## Official reference starting points

- WHO Collaborating Centre ATC/DDD Index: https://atcddd.fhi.no/atc_ddd_index/
- WHO Collaborating Centre ATC classification guidelines: https://atcddd.fhi.no/atc_ddd_index_and_guidelines/guidelines/
- Rwanda FDA registered pharmaceutical products: https://monitoring.rwandafda.gov.rw/register/hmdr/
