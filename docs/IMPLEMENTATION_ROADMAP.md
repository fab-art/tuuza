# Tuuza — Implementation Roadmap

## Delivery approach

Build in vertical slices on feature branches. Keep main deployable. Every behavior change has tests. Deploy preview builds to Vercel and verify the deployed result before merging. Do not use real pharmacy documents, patient data or real payments in the demo.

## Phase 0 — Foundation and environment
- [x] Inspect existing repository and Vercel project.
- [x] Confirm current app is local-first with 2,612 working-reference medicine records.
- [x] Create feature branch for marketplace foundation.
- [ ] Confirm a dedicated Supabase project and organization.
- [ ] Add environment variable template without secrets.
- [ ] Add CI checks: install, typecheck, unit tests, build.
- [ ] Add test framework and initial smoke tests.
- [ ] Confirm Vercel preview deployment works on feature branch.

## Phase 1 — Product shell and navigation
- Replace the single pharmacy inventory shell with a role-aware Tuuza marketplace shell.
- Public landing / sign-in / demo access.
- Pharmacy workspace.
- Wholesaler workspace.
- Platform administration workspace.
- Responsive desktop and mobile navigation.
- Accessible loading, empty, error and unauthorized states.

## Phase 2 — Identity, organizations and roles
- Supabase Auth for demo accounts.
- Organizations and memberships.
- Business type and onboarding profile.
- Staff invitations / demo staff management.
- Capability-based permissions.
- RLS policies and cross-tenant security tests.
- Never permit client-side role escalation.

## Phase 3 — Business verification
- Verification submission and reviewer queue.
- Synthetic demo documents only.
- Pharmacy and wholesaler verification states.
- Responsible professional metadata.
- Reviewer decisions, reasons and audit events.
- Blue Tuuza Verified mark with clear scope and review date.
- Expiry and suspension handling.

## Phase 4 — Catalogue and supplier offers
- Import existing reference catalogue with provenance preserved.
- Normalize brand/generic/strength/form/pack identity.
- Separate master products from wholesaler-specific offers.
- Supplier pricing, availability, MOQ, pack multiples and freshness.
- Search, filter, sort and compare offers.
- Supplier-controlled listing visibility.

## Phase 5 — Procurement and order processing
- Cart grouped by supplier.
- Server-calculated totals and price snapshots.
- Idempotent order submission.
- Wholesaler order inbox.
- Accept / reject / partial accept.
- Buyer approval for substitutions or price changes.
- Order timeline and audit log.
- Notification events.

## Phase 6 — Payment confirmation and documents
- Simulated payment methods and evidence in demo only.
- Supplier confirmation/rejection.
- Invoice and order summary views.
- No collection, wallet or funds custody.
- Future payment-provider adapter boundary.

## Phase 7 — Product announcements and promotion
- Wholesaler product announcements.
- Admin moderation queue.
- Product information and supplier location.
- Promotion/advertising compliance checklist.
- Expiry, correction and withdrawal controls.

## Phase 8 — Analytics, resilience and release
- Pharmacy procurement analytics.
- Wholesaler order analytics.
- Platform operations dashboard.
- Playwright end-to-end tests.
- k6 load tests in controlled preview/staging environment.
- Supabase security/performance advisors.
- Backup and restore rehearsal.
- Independent code review.
- Production readiness checklist.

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

## Explicit non-goals for the demo

- Real payment gateway.
- Real business licence or professional credential uploads.
- Real digital stamps.
- Real patient data or prescriptions.
- Production claims for 100,000 orders/day.
- Regulatory endorsement claims.
