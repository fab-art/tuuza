# Tuuza — Product Specification

## Product vision

Tuuza is a trusted B2B pharmaceutical marketplace for Rwanda. It connects verified retail pharmacies with verified pharmaceutical wholesalers and distributors through medicine discovery, supplier listings, procurement, order processing, product announcements and payment-status records.

Tuuza is a marketplace and workflow platform, not a medicine manufacturer, wholesaler, dispensing pharmacy, regulator, payment institution or substitute for official licensing systems.

## Product principles

1. Trust before transactions: business identity and relevant authorizations must be reviewed before live procurement access is granted.
2. Almost-free adoption: core discovery and procurement capabilities should be inexpensive during the network-building stage.
3. Supplier control: wholesalers control their own listings, prices, stock signals, minimum order quantities and advertised products.
4. Transparent freshness: every availability and price listing displays when it was last updated.
5. Role-based access: every person belongs to a business and receives only the permissions granted to their role.
6. Auditable workflows: critical business, listing, order, verification and payment-status changes are attributable and timestamped.
7. Safe demo: public demonstration accounts use synthetic businesses, fictional staff and simulated payment records only.
8. Regulatory humility: Tuuza verification is a platform review of stated documents and does not replace regulator confirmation or professional licensing.

## User types and roles

### Platform roles
- Platform administrator: manages onboarding, verification queues, categories, announcements, moderation and platform audit.
- Verification reviewer: reviews submitted business and professional documents and records decisions.
- Support operator: assists users with limited access; cannot approve their own verification decisions.

### Retail pharmacy business roles
- Owner / organization administrator: manages organization profile, staff invitations and role assignments.
- Responsible pharmacist: manages professional details and reviews pharmacy procurement activity.
- Procurement officer: searches listings, creates carts and submits orders within assigned limits.
- Finance officer: views invoices and records payment evidence/status.
- Viewer: read-only access to permitted business information.

### Wholesaler / distributor business roles
- Owner / organization administrator: manages the organization and team.
- Sales manager: manages catalog listings, prices, stock status and incoming orders.
- Pharmacist / compliance officer: maintains product and regulatory information where applicable.
- Order processor: confirms, rejects, partially fulfils and dispatches orders.
- Warehouse officer: updates picking, packing and dispatch status.
- Finance officer: records payment confirmation and financial documents.
- Viewer: read-only access.

Role names are starting templates. The permission system must be capability-based so a business administrator can grant a restricted combination where policy allows.

## Business verification

Business onboarding captures:
- Legal business name and trading name.
- Business type: retail pharmacy, wholesale pharmacy or distributor (subject to applicable regulatory category).
- Registration and tax/business identifiers where appropriate.
- Physical address, district, province and contact information.
- Relevant Rwanda FDA premises licence details, category, issue/expiry dates and supporting file.
- Responsible professional details and professional registration/practising licence information, where applicable.
- Specimen digital stamp for document identity comparison, not as standalone proof of authorization.
- Authorized account owner and contact.

Verification states:
- draft
- submitted
- under_review
- changes_requested
- verified
- rejected
- suspended
- expired

A blue Tuuza Verified mark is shown only for the verified state and must disclose that it represents Tuuza's documented review as of a displayed review date. It must not imply regulatory endorsement. Suspended, expired or rejected businesses cannot submit new live orders. Historical records remain visible according to retention policy.

Reviewer decisions must capture reviewer, timestamp, outcome, reason, evidence references and next review/expiry date. A reviewer cannot approve their own organization.

## Medicine catalogue and supplier listings

The master medicine catalogue stores normalized product identity:
- brand name
- generic / INN name
- strength
- dosage form
- pack size
- manufacturer / marketing authorization holder
- country of origin, if known
- registration reference and source
- source provenance and verification state

The existing 2,612-row Rwanda FDA working-reference dataset may be imported as unverified reference data. It must not be represented as a current official register without source validation.

Supplier listings are separate from the master catalogue and include:
- wholesaler organization
- catalogue product
- supplier SKU / pack details
- selling price and currency
- availability state (in stock, limited, out of stock, on request)
- available quantity only where supplier elects to disclose it
- minimum order quantity and order multiples
- delivery coverage / lead-time notes
- effective time and last updated time
- listing status and approval/moderation state

A product can exist in the master catalogue without any active supplier listing. Do not imply that a listing's stock is guaranteed until the supplier confirms the order.

## Marketplace and product announcements

Retail pharmacies can:
- search by brand, generic, strength, dosage form, manufacturer and supplier
- filter by supplier, price range, availability, location and listing freshness
- compare offers for the same normalized product
- view supplier profile and verification state
- add eligible supplier offers to a cart
- see line totals, supplier subtotals and order totals
- save products and view recent announcements

Wholesalers can publish new-product announcements containing product identity, approved product information, images, availability, participating supplier branches and contact/order action.

Announcements require moderation controls and a compliance checklist. Promotion of medicines must be reviewed against applicable Rwanda FDA advertising and promotion requirements before public or professional display. No unsupported therapeutic claims.

## Procurement and order lifecycle

The initial demo supports one supplier per order. A multi-supplier cart is split into separate supplier orders with independent totals and fulfilment.

Order states:
- draft
- submitted
- acknowledged
- accepted
- partially_accepted
- rejected
- processing
- ready_for_dispatch
- dispatched
- delivered
- cancelled
- disputed

Order line states:
- requested
- accepted
- substituted_pending_buyer_approval
- rejected
- packed
- delivered
- short_supplied

Rules:
- An order submission is an immutable event with a stable order number.
- Supplier acceptance/rejection records actor and timestamp.
- Substitutions require buyer approval; no automatic therapeutic substitution.
- Price changes after submission require explicit buyer acceptance.
- Repeated requests must be idempotent and must not create duplicate orders.
- Inventory shown in listings is a supplier-provided availability signal; final quantities are confirmed by the supplier.
- Order totals are calculated server-side from authoritative offer prices and accepted quantities.

## Payment records

Demo mode uses simulated payment methods and statuses:
- awaiting_payment
- payment_submitted
- confirmed_by_supplier
- rejected
- refunded (demo state only)

No actual funds are collected or held in the demo. Production payments require a separately assessed licensed payment provider, secure webhook validation, idempotency, reconciliation and legal review. Tuuza should not operate a wallet or hold customer funds without the required authorization.

## Audit and notifications

Audit events cover:
- organization and staff changes
- verification submission and decisions
- supplier listing creation and price/availability changes
- order submission, acceptance, rejection, substitutions and fulfilment
- payment status changes
- administrative actions

Notifications are in-app in the demo. Email/SMS/push integrations are optional later.

## Demo acceptance criteria

A reviewer can:
1. Sign in using clearly labelled demo accounts.
2. Switch between platform admin, retail pharmacy and wholesaler experiences without using real credentials.
3. View synthetic verified and pending businesses.
4. Search the imported reference catalogue and understand its unverified provenance.
5. View supplier offers and their last-updated timestamps.
6. Create a cart and submit a supplier order.
7. Accept, partially accept or reject the order as the wholesaler.
8. Record a simulated payment and confirm its status.
9. View the resulting order timeline and audit history.
10. Publish and moderate a synthetic new-product announcement.
11. Manage sample staff and role permissions.

## Out of scope for public demo

- Real payment collection or wallet functionality.
- Real pharmacy licence / pharmacist credential uploads.
- Real digital stamps or identity documents.
- Real patient data or prescriptions.
- Automated regulatory status claims.
- Medicine dispensing or direct-to-patient sales.
- Therapeutic substitution recommendations.
- Claims of production readiness or 100,000 orders/day capacity.
