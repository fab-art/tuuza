# Tuuza Pharmaceutical Intelligence

## Delivery scope

The module adds an evidence-gated autonomous processing pipeline for the shared 2,612-record catalogue. It is an information extraction and classification workflow, not a diagnosis, prescribing, dosage, substitution or clinical decision-support system.

## Components

1. **Medicine catalogue** — existing Supabase `medicines` table remains the canonical product record. AI metadata is stored separately from registration status and human reviewer metadata.
2. **Evidence registry** — `medicine_intelligence_sources` stores an admin-curated evidence extract, source type, issuer, URL, version, jurisdiction, exact-product match attestation, field scope and SHA-256 digest.
3. **Job queue** — `medicine_intelligence_jobs` provides idempotent per-medicine queueing, attempt limits, status, model/prompt version and withheld-field reasons.
4. **Edge worker** — `medicine-intelligence` authenticates the caller, requires platform-admin status, claims a small batch, verifies evidence hashes and calls an OpenAI-compatible structured-output model.
5. **Publication policy** — deterministic code gates identity, source domain, field scope, source type, jurisdiction, confidence and ATC format. The model cannot override these rules.
6. **Atomic audit** — `commit_medicine_intelligence_publication` updates only approved fields and writes the before/after audit in one database transaction.
7. **Admin workspace** — source registration, batch queueing, worker invocation, status counts and job history.

## Autonomous publication rules

- Identity confidence must be at least 99.5%, with no conflicts.
- Each field must reach at least 98.5% confidence and cite one or more verified source records.
- ATC code: WHO ATC/DDD Index only.
- Product-specific clinical information: Rwanda FDA-approved product information, Rwanda jurisdiction and exact product match only.
- Pharmacological class: approved product information.
- Therapeutic class: WHO ATC Index or Rwanda FDA product information.
- Unverified, unsupported, out-of-scope, low-confidence or conflicting fields are withheld.
- The worker never modifies `registration_status`, `information_reviewed_by` or human reviewer audit records.
- No dosage regimens, patient-specific advice, diagnosis or therapeutic substitution are generated.

## Current limitations and activation requirements

- Source discovery, web crawling and PDF extraction are not yet connected. Administrators must register the official source and relevant extract in the workspace. The worker will not invent citations or use model memory as a source.
- Set `OPENAI_API_KEY` as a Supabase Edge Function secret before invoking the worker. Optional `OPENAI_MODEL` defaults to `gpt-4.1-mini`; `APP_ORIGIN` may be set to the deployed preview origin.
- The Edge Function must be deployed with JWT verification enabled.
- The admin workspace processes up to three jobs per invocation. Scheduled unattended queue draining is not enabled yet; it requires a secure scheduler/cron invocation and operational monitoring.
- No AI enrichment is run against the 2,612 medicines until trusted evidence is attached. Empty or unverified evidence causes quarantine, not guessed content.
- Before production: run the full browser workflow, test RLS and tenant isolation, configure provider budget/rate limits, configure a scheduler, test rollback/restore and obtain independent pharmacy/regulatory review.

## Security

- Service-role credentials and model API keys stay server-side.
- The Edge Function requires a valid Supabase JWT and platform-admin authorization.
- Job and audit tables are readable only by platform administrators; source management is admin-only.
- The atomic publication RPC is executable only by the Supabase service role.
- AI-generated fields carry source provenance and AI status; they do not imply pharmacist review or regulatory registration.
