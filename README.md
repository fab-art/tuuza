# TUUZA — Pharmaceutical Marketplace

Tuuza is a Rwanda-focused B2B marketplace connecting verified retail pharmacies with verified pharmaceutical wholesalers and distributors. It builds on the original pharmacy PWA and adds shared business workspaces, supplier offers, procurement orders and internal business verification.

## Current delivery state

- **Frontend:** Vite + React + TypeScript, deployed to Vercel.
- **Database and authentication:** dedicated Supabase project in EU West (Ireland).
- **Preview:** [Open the marketplace preview](https://tuuza-git-feat-tuuza-marketplace-foundation-fab-arts-projects.vercel.app).
- **Production:** the existing production domain remains on the original local-first application. The marketplace has not been promoted to production.
- **Demo constraints:** use synthetic business data and synthetic verification documents only. Payments are simulated; no funds are transferred.

## Run locally

```bash
npm install
npm run dev
```

Build and preview:

```bash
npm run build
npm run preview
```

Node.js: 20–24.

## Environment variables

Set these in Vercel Preview and Development environments:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (Supabase publishable key)

The public publishable key is intended for browser use and is constrained by PostgreSQL RLS. **Never put a Supabase service-role key in a `VITE_*` variable or client bundle.** Production environment variables are intentionally not configured until production cutover is approved.

For email-confirmation sign-up, configure Supabase Authentication → URL Configuration:
- Site URL: the stable Vercel preview branch URL.
- Additional redirect URL: the preview branch URL and, before production cutover, the production domain.

## Marketplace capabilities implemented

- Email/password sign-up, sign-in and sign-out.
- Pharmacy and wholesaler business onboarding.
- Organization membership and role-based staff access.
- Staff assignment by email for users who have already registered.
- Pharmacy/wholesaler verification submission with private document and specimen-stamp storage.
- Internal platform-review workflow; only platform reviewers can approve or reject a business.
- A Tuuza Verified state that represents Tuuza's own review only, not Rwanda FDA endorsement.
- Shared medicine catalogue import from the existing 2,612-row working-reference dataset, preserving source provenance and marking every imported record unverified.
- Wholesaler-specific price, stock and minimum-order offers.
- Marketplace search and supplier offer visibility for verified pharmacies.
- Multi-line procurement cart with automatic order splitting by wholesaler and currency.
- Server-side order creation with price snapshots, minimum-order, currency-consistency and stock validation.
- Atomic stock reservation on order submission and stock restoration on eligible rejection/cancellation.
- Wholesaler order processing actions and buyer cancellation rules.
- Demo payment confirmation events that explicitly record that no funds were transferred.
- Wholesaler product announcements for verified pharmacy audiences.
- Private Supabase Storage bucket for verification files, with organization and platform-review access policies.
- PostgreSQL Row Level Security on all business tables and restricted database functions for privileged transactions.

## Tuuza Pharmaceutical Intelligence

- Admin-only autonomous medicine classification and source-grounded catalogue enrichment workspace.
- Evidence registry with official-source allowlisting, field scope, exact-product match attestation and SHA-256 integrity checks.
- Supabase Edge Function worker with structured AI output, confidence gates, quarantine and retry handling.
- Atomic publication and before/after audit history.
- AI cannot change Rwanda registration status, publish unsupported clinical fields, generate dosage regimens or claim pharmacist review.
- Source discovery and PDF extraction are not yet connected. Evidence extracts must be registered by an administrator before processing.
- Configure `OPENAI_API_KEY` as a Supabase Edge Function secret before invoking the worker. Do not put it in a `VITE_*` variable.
- The admin workspace processes up to three jobs per worker invocation. Scheduled unattended queue draining is a later activation step.

See [the architecture and activation checklist](docs/pharmaceutical-intelligence-architecture.md) and [medicine information governance](docs/medicine-information-governance.md).

## Original pharmacy workspace

When Supabase environment variables are not configured, the original local-first pharmacy workspace remains available. It includes the medicine library, local stock and reorder thresholds, supplier directory, draft requisitions, XLSX/CSV import/export and offline PWA support.

The local workspace stores its data in the current browser and device. It does not synchronize between users or devices.

## Verification and regulatory boundary

The bundled Rwanda FDA workbook is a **working-reference dataset**, not independently verified regulatory truth. Records remain unverified until checked against the current official source. Do not infer that missing information means a product is unregistered.

The blue Tuuza Verified state is a Tuuza marketplace trust check. It is not a regulatory licence, Rwanda FDA certification or endorsement, and it does not replace statutory licensing.

## Demo data and privacy

- Use fictitious pharmacies, wholesalers, staff, licence references and sample documents.
- Do not upload actual pharmacy licences, professional credentials, business stamps, patient records, prescriptions or payment details to the demo.
- No payment gateway, wallet, funds custody or real settlement is connected.
- Real verification documents and production onboarding require a separate privacy, retention, access-control and malware-scanning review.

## Build and deployment

- Vercel framework: Vite.
- Build command: `npm run build`.
- Output directory: `dist`.
- Feature branch: `feat/tuuza-marketplace-foundation`.
- The preview build currently passes `tsc -b` and `vite build`.
- Do not merge to `main` or promote to the production domain until end-to-end tests, auth redirect configuration, platform-admin assignment, mobile review and owner approval are complete.

## Remaining work before production

- Add reproducible local Supabase migration files and CI workflows.
- Add automated RLS tenant-isolation and browser end-to-end tests.
- Configure Supabase leaked-password protection (currently flagged by the security advisor).
- Configure Supabase Auth site/redirect URLs.
- Assign the founder's registered Tuuza account as a platform reviewer.
- Complete live browser/mobile acceptance tests with separate pharmacy and wholesaler demo accounts.
- Add partial fulfilment, buyer-approved substitutions and order notifications.
- Add idempotency keys for retries and concurrent order submission.
- Add invoice/order documents and operational analytics.
- Resolve the three moderate npm audit findings before production release.
- Perform backup/restore rehearsal and independent security review.
