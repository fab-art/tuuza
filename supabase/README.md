# Supabase project notes

- Project: `tuuza`
- Project ref: `dafndxhxszdeimnuwuqu`
- Region: EU West (Ireland)
- Storage bucket: `verification-documents` (private)
- Exposed API schema: `public`; privileged helper implementations are isolated in the non-exposed `private` schema.

## Applied remote migrations

The dedicated project currently records these migrations in Supabase:

| Version | Name |
|---|---|
| 20261130124303 | initial_marketplace_schema |
| 20261130124339 | secure_order_creation_and_profiles |
| 20261130124647 | organization_staff_and_order_workflows |
| 20261130125140 | verified_directory_and_private_documents |
| 20261130125537 | harden_marketplace_write_permissions |
| 20261130125736 | security_grants_and_database_indexes |
| 20261130125840 | move_rls_helpers_to_private_schema |
| 20261130125913 | isolate_privileged_rpc_implementations |
| 20261130130009 | optimize_marketplace_rls_policies |
| 20261130130124 | platform_verification_review_console |
| 20261130130232 | grant_platform_review_read_access |
| 20261130131000 | require_verified_wholesalers_for_buyer_visibility |
| 20261130131500 | reserve_stock_and_enforce_order_transitions |
| 20261130132000 | restrict_demo_payment_and_paid_order_cancellation |
| 20261130132500 | protect_verified_business_identity |

**Important:** The SQL was applied directly to the dedicated Supabase project through the connected Supabase integration. This index is not a substitute for checked-in migration SQL. Export and commit the complete SQL bodies before provisioning another environment or running a migration reset. Do not run a reset against this project.

## Security boundaries

- Never commit service-role keys.
- Do not use real pharmacy licences, personal credentials, business stamps, patient data or payment details in the demo.
- Business verification state can only be changed by an authorized platform reviewer.
- Only verified pharmacies can see offers from verified wholesalers and place orders.
- Order totals, price snapshots, stock reservation, order transitions and demo payment events are server-authoritative.
- Demo payment records explicitly state that no funds were transferred.
