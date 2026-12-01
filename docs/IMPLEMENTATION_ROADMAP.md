# Tuuza — Implementation Roadmap

## Delivery approach

Build in vertical slices on feature branches. Keep main deployable. Every behavior change should have tests. Deploy preview builds to Vercel and verify the deployed result before merging. Use synthetic demo identities and documents only; never use real patient data or real payments.

## Phase 0 — Foundation and environment

- [x] Inspect existing repository and Vercel project.
- [x] Confirm original app is local-first with 2,612 working-reference medicine records.
- [x] Create feature branch for marketplace foundation.
- [x] Create a dedicated Supabase project in EU West (Ireland), separate from other products.
- [x] Add Supabase URL and publishable key to Vercel Preview and Development environments.
- [x] Create PostgreSQL schema, RLS policies, private document bucket and restricted transaction functions.
- [x] Confirm Vercel preview build passes TypeScript and production bundling.
- [ ] Export and commit reproducible migration SQL bodies to the repository (a tracking index exists in `supabase/README.md`).
- [x] Add CI checks: install, typecheck, unit tests, build.
- [x] Add Vitest and buyer-order permission/procurement-cart unit tests.
- [x] Add GitHub Actions typecheck, test and build workflow.
- [x] Add and execute Supabase structural security smoke assertions.

## Phase 1 — Product shell and navigation

- [x] Role-aware Tuuza marketplace shell.
- [x] Sign-in and account-registration screens.
- [x] Pharmacy and wholesaler workspace onboarding.
- [x] Pharmacy/wholesaler navigation and mobile-responsive layouts.
- [x] Loading, empty and unauthorized states for primary workflows.
- [ ] Public marketing landing page and public demo access.
- [ ] Complete accessibility review and mobile acceptance test.

## Phase 2 — Identity, organizations and roles

- [x] Supabase Auth email/password accounts.
- [x] Organization records and memberships.
- [x] Business type and onboarding profile.
- [x] Staff assignment by email for staff who have registered.
- [x] Role-based workspace permissions.
- [x] PostgreSQL RLS and privileged functions isolated from the exposed API schema.
- [ ] Email invitations and invite acceptance workflow.
- [ ] Automated cross-tenant RLS tests.
- [ ] Automated privilege-escalation tests.

## Phase 3 — Business verification

- [x] Pharmacy and wholesaler verification submission.
- [x] Private document and specimen-stamp storage for synthetic sample files.
- [x] Responsible pharmacist metadata.
- [x] Platform reviewer queue and approve/reject workflow.
- [x] Database prevents business owners from self-verifying.
- [x] Tuuza Verified status clearly distinguished from regulatory endorsement.
- [ ] Assign the founder's account as a platform reviewer after account registration.
- [ ] Add expiry, renewal and suspension workflows.
- [ ] Add reviewer decision reason templates and audit-history UI.

## Phase 4 — Catalogue and supplier offers

- [x] Import the existing working-reference catalogue with provenance.
- [x] Preserve brand/generic/strength/form/pack identity fields.
- [x] Keep master medicine records separate from wholesaler-specific offers.
- [x] Supplier price, availability, minimum order quantity and update timestamp.
- [x] Search offers by medicine, brand, strength and supplier.
- [x] Restrict buyer visibility to offers from verified wholesalers and verified pharmacies.
- [ ] Add offer comparison sorting and pack-multiple constraints.
- [ ] Add supplier listing expiry and stock freshness notifications.

## Phase 5 — Procurement and order processing

- [x] Single-supplier order submission.
- [x] Server-calculated totals and immutable price snapshots.
- [x] Server-side stock and minimum-quantity validation.
- [x] Reserve stock transactionally on order submission and release it on rejection/cancellation.
- [x] Enforce valid order status transitions and prevent demo payment before supplier acceptance.
- [x] Wholesaler order inbox and accept/reject/process/dispatch/deliver actions.
- [x] Buyer-side cancellation rules.
- [x] Cart grouped by supplier and currency with separate supplier order submissions.
- [x] Server-side currency consistency checks and stock reservation.
- [x] Hide expired offers and reject them again during server-side order creation.
- [x] Restore reserved stock after eligible rejection/cancellation.
- [ ] Partial acceptance and fulfilment.
- [ ] Buyer approval for substitutions or price changes.
- [ ] Full order timeline, audit log UI and notifications.
- [ ] Idempotency keys and concurrency/load tests.

## Phase 6 — Payment confirmation and documents

- [x] Simulated payment confirmation and event records.
- [x] Demo UI clearly states that no money is transferred.
- [ ] Invoice and order-summary documents.
- [ ] Supplier payment confirmation/rejection workflow.
- [ ] Future payment-provider adapter boundary and security review.

## Phase 7 — Product announcements and promotion

- [x] Wholesaler product announcements.
- [x] Published announcements visible only to verified pharmacies and verified wholesalers.
- [ ] Admin moderation queue.
- [ ] Product information, media and supplier location controls.
- [ ] Promotion/advertising compliance checklist.
- [ ] Expiry, correction and withdrawal controls.

## Phase 8 — Analytics, resilience and release

- [ ] Pharmacy procurement analytics.
- [ ] Wholesaler order analytics.
- [ ] Platform operations dashboard.
- [ ] Playwright end-to-end tests and mobile browser acceptance review.
- [ ] k6 load tests in controlled preview/staging environment.
- [ ] Enable Supabase leaked-password protection (security advisor warning).
- [x] Consolidate duplicate permissive read policies and index platform-admin grant references.
- [x] Supabase health advisor: no current health lints.
- [ ] Resolve remaining npm audit findings.
- [ ] Backup and restore rehearsal.
- [ ] Independent code review.
- [ ] Production readiness checklist and owner-approved cutover.

## Definition of done

- Typecheck and build pass.
- Unit and integration tests pass.
- RLS security tests demonstrate tenant isolation.
- Critical pharmacy-to-wholesaler order flow passes end-to-end.
- Mobile layout is usable.
- No secrets in source or client bundles.
- Demo data is synthetic and visibly marked.
- Deployed Vercel preview is checked.
- Known limitations are documented.
- Production cutover is explicitly approved by the owner.

## Explicit non-goals for the demo

- Real payment gateway.
- Real business licence or professional credential uploads.
- Real digital stamps.
- Real patient data or prescriptions.
- Production claims for 100,000 orders/day.
- Regulatory endorsement claims.
