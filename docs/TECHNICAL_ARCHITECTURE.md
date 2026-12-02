# Tuuza — Technical Architecture

## Deployment target

- Frontend: existing Vite + React + TypeScript application deployed to Vercel.
- Database and authentication: dedicated Tuuza Supabase project (not a shared project belonging to another product).
- Database: PostgreSQL.
- File storage: Supabase Storage for synthetic demo assets only; production documents require private buckets and strict access policies.
- API: Supabase Auth + Postgres functions/RPC and narrowly scoped Edge Functions where appropriate. Avoid exposing service-role credentials to the browser.
- Source control: GitHub.
- CI: GitHub Actions for typecheck, unit tests, build and security checks.
- Browser tests: Playwright.
- Load tests: k6 in controlled environments.

## Current baseline and implemented foundation

The original application is Vite + React + TypeScript, with a 2,612-row working-reference medicine catalogue and a local-first pharmacy workspace. The marketplace feature branch now adds a dedicated Supabase project in EU West (Ireland), Supabase Auth, shared PostgreSQL state, RLS and a separate marketplace UI. The original local workspace remains available when Supabase environment variables are absent.

Implemented tables include `profiles`, `organizations`, `organization_members`, `verification_submissions`, `medicines`, `supplier_offers`, `product_announcements`, `procurement_orders`, `procurement_order_items`, `payment_events`, `audit_events` and `platform_admins`. Private helper and privileged transaction implementations live in a non-exposed `private` schema; public RPC wrappers are authenticated-only. The private `verification-documents` Storage bucket is scoped to organization members and platform reviewers.

Implemented transaction functions cover organization creation, staff assignment, catalogue import, order creation, order status transitions, demo payment recording and platform verification decisions. Order totals and price snapshots are calculated server-side. Business owners cannot change their own verification status.

The Supabase schema has been applied directly to the dedicated project. Reproducible local migration files and CI tests remain a release gate; do not assume the feature branch can be recreated from the repository alone yet.

Preserve the existing catalogue and useful procurement concepts, but keep shared marketplace state in PostgreSQL. Browser storage may be retained only for harmless UI preferences and offline read cache.

## High-level components

1. Web application: marketplace, pharmacy workspace, wholesaler workspace and platform administration.
2. Authentication: Supabase Auth; every authenticated user is linked to one or more organization memberships.
3. Authorization: capability-based permissions and Postgres Row Level Security (RLS).
4. Core database: organizations, memberships, verification cases, catalogue products, supplier offers, announcements, orders, order lines, payment records and audit events.
5. Storage: private storage for demo evidence; production storage must use short-lived signed URLs and strict access checks.
6. Async tasks: notifications and report generation are non-critical side effects. Order creation itself is committed transactionally before any asynchronous event is published.
7. Observability: structured error reporting, audit events, database performance and deployment health.

## Data model (initial)

- profiles: user profile metadata; no sensitive professional credentials in public profile fields.
- organizations: legal identity, type, location, contact and lifecycle state.
- organization_members: user, organization, role template, status, invitation metadata.
- role_permissions: capability mapping for custom roles.
- verification_cases: organization, submission state, reviewer, decision and timestamps.
- verification_documents: private object key, document type, expiry metadata, review status; demo only uses synthetic documents.
- catalogue_products: normalized master catalogue and source provenance.
- supplier_offers: organization, product, price, availability, minimum quantity, updated_at, active state.
- product_announcements: supplier, product, copy, media, moderation state, published interval.
- orders: buyer organization, seller organization, order number, state, totals, currency, idempotency key, submitted/updated timestamps.
- order_lines: offer/product snapshot, requested/accepted quantity, unit price snapshot and line state.
- payment_records: order, payment method reference, status, confirmation actor and timestamps; never store card credentials or bank secrets.
- audit_events: actor, organization scope, action, entity type/id, safe metadata and timestamp.
- notifications: recipient, organization, type, payload, read state and timestamp.

Use UUID primary keys. Use numeric/decimal types for monetary values (never floating point). Store currency explicitly (RWF initially). Use timestamptz for timestamps. Add indexes for tenant scope, order state/time, supplier/product lookup and idempotency.

## Authorization and RLS

- Deny access by default.
- Membership checks must be enforced in RLS, not only hidden in the UI.
- Users can access only organizations they belong to, subject to role capabilities.
- Wholesalers can manage only their own offers, announcements and seller-side orders.
- Pharmacies can view eligible supplier listings and only their own buyer-side orders.
- Platform reviewers have narrow administrative access with auditable actions.
- Do not let users self-assign privileged roles or mark their organization verified.
- Do not rely on client-supplied organization IDs or totals without server-side authorization and recalculation.
- Supabase service-role key must never appear in client code, VITE_ variables or browser bundles.
- Private documents are never exposed through public buckets.
- Demo mode must be visibly labelled and use synthetic identities/data only.

RLS policy tests must cover cross-tenant reads/writes, unauthorized role escalation, seller/buyer order visibility, and private document access.

## Transaction integrity

Order submission must be a server-side transaction:
1. Validate authenticated user and buyer membership/permission.
2. Validate buyer and seller business states.
3. Validate each offer belongs to the selected seller and is active.
4. Re-read authoritative prices and order constraints.
5. Validate requested quantities and minimum order quantities.
6. Create order and immutable order-line price snapshots.
7. Enforce unique idempotency key scoped to buyer.
8. Record audit event and outbox event in the same transaction.
9. Return canonical order number and state.

Supplier response is a separate authorized transaction. Price/quantity changes after submission require an explicit buyer decision.

## Scalability path

Do not design the demo around 100,000 orders/day assumptions that have not been load-tested. Keep stateless application logic, normalized PostgreSQL tables, indexed queries, pagination and asynchronous notifications so later horizontal scaling remains possible.

A future high-volume architecture can introduce:
- dedicated API compute separate from frontend
- connection pooling
- read replicas for catalogue/reporting
- Redis for cache and rate limiting (never source of truth for orders)
- durable queues and worker pools
- transactional outbox
- partitioning only after measured table growth
- load testing at defined peak concurrency and realistic read/write mix

## Vercel requirements

- Vercel project framework: Vite.
- Build: npm run build.
- Output: dist.
- Preview deployments from feature branches.
- Production deployment only after checks pass and the owner approves merge.
- Environment variables are added through Vercel project settings and never committed.
- Use a preview Supabase project for test data if available; do not point previews at production data.

## Security and operational requirements

- Dependency and secret scanning in CI.
- Content Security Policy and secure response headers.
- Rate limits on auth, invitations, order submission and uploads.
- File type/size validation and malware scanning before production document review.
- Backups and restore tests before real transactions.
- Audit log retention and privacy/retention review.
- No real payment or regulated document handling in the demo.
