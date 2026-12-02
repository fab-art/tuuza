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

## Autonomous AI processing and publication controls

Tuuza uses an autonomous AI worker to extract and classify medicine information. The AI does not require a pharmacist to approve every routine field, but it is not permitted to publish unsupported or ambiguous claims.

- AI receives only evidence extracts registered against the exact catalogue medicine. The first implementation does not crawl the web or treat model memory as evidence.
- Evidence URLs must use HTTPS and an allowlisted official domain. Evidence text is SHA-256 hashed at capture and rechecked by the worker.
- Every source has an issuer, title, URL, version/date, jurisdiction, exact product/ingredient match attestation and field scope. An administrator must verify the source document and exact match before attesting. A SHA-256 digest protects extract integrity but does not authenticate the source or prove relevance.
- Exact medicine identity must reach at least 99.5% model confidence with no conflicts. A field must reach at least 98.5% model confidence and cite valid evidence scoped to that field with a verbatim supporting quote. Model-reported confidence is a heuristic, not a calibrated probability; thresholds must be calibrated on a pharmacist-labelled benchmark before production.
- ATC codes may be published only from the WHO ATC/DDD Index and must match the seven-character ATC format.
- Product-specific clinical fields (mechanism, approved uses, contraindications, warnings, side effects, storage and counselling) require Rwanda FDA-approved product information for the exact product and Rwanda jurisdiction.
- Non-Rwanda product information cannot autonomously publish clinical claims for the Rwanda catalogue. Ambiguous combination products, identity conflicts, low-confidence fields, missing evidence and unsupported claims are quarantined.
- The AI cannot change product registration status, claim Rwanda FDA registration, recommend therapeutic substitution, generate dosage regimens or provide patient-specific advice.
- Publication, before/after snapshots, model version, prompt version, source references and withheld-field reasons are written atomically to `medicine_intelligence_audit`. Audit records are not editable by marketplace users.
- AI publication does not populate the human reviewer identity or mark a pharmacist as having reviewed the record. High-risk exceptions remain in the existing pharmacist review workflow.
- A platform administrator manages evidence-source ingestion and access. Human reviewers remain available for exceptions, corrections and high-risk cases.

## Current catalogue state

The initial 2,612 imported records are working-reference records. Classification and clinical fields remain blank until they have been individually matched to authoritative sources and reviewed. No bulk auto-classification is performed from brand-name similarity alone.

## Official reference starting points

- WHO Collaborating Centre ATC/DDD Index: https://atcddd.fhi.no/atc_ddd_index/
- WHO Collaborating Centre ATC classification guidelines: https://atcddd.fhi.no/atc_ddd_index_and_guidelines/guidelines/
- Rwanda FDA registered pharmaceutical products: https://monitoring.rwandafda.gov.rw/register/hmdr/
