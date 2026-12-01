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
| 20261130130507 | require_verified_wholesalers_for_buyer_visibility |
| 20261130130924 | reserve_stock_and_enforce_order_transitions |
| 20261130130953 | restrict_demo_payment_and_paid_order_cancellation |
| 20261130131026 | protect_verified_business_identity |
| 20261201055010 | support_multi_line_currency_safe_supplier_orders |
| 20261201055202 | consolidate_review_rls_and_index_admin_grants |
| 20261201060307 | block_expired_supplier_offer_orders |

**Important:** The SQL was applied directly to the dedicated Supabase project through the connected Supabase integration. The remote migration history currently records 18 versions, but the complete SQL bodies are not yet checked into this repository. Do not run a reset, `db push`, or provision another environment from this partial repository history. Export and commit a full, ordered baseline plus subsequent migration SQL before doing so. Do not run a reset against this project.

## Security boundaries

- Never commit service-role keys.
- Do not use real pharmacy licences, personal credentials, business stamps, patient data or payment details in the demo.
- Business verification state can only be changed by an authorized platform reviewer.
- Only verified pharmacies can see offers from verified wholesalers and place orders.
- Order totals, price snapshots, stock reservation, order transitions and demo payment events are server-authoritative.
- Demo payment records explicitly state that no funds were transferred.

## Current advisor findings

- Security: leaked-password protection is disabled in Supabase Auth. Supabase documents this feature as Pro Plan and above. If the project remains on a Free plan, this warning cannot be cleared through the dashboard; decide on a plan upgrade or an alternative password-screening control before production.
- Performance: duplicate permissive SELECT policies were consolidated; the remaining unused-index notices are expected while the demo tables are empty and should be reviewed after representative traffic.

## Database smoke checks

`tests/security_smoke.sql` contains read-only structural assertions for RLS coverage, anonymous RPC restrictions, required authenticated RPC grants, private verification storage, business identity/verification triggers and duplicate SELECT policies. It has been executed successfully against the dedicated Tuuza project. It is not yet part of GitHub Actions because CI does not have a separate disposable Supabase database configured. Do not point tests at production or run data-mutating tests against the demo project.

## Email confirmation by OTP

The Vite app now prompts for a six-digit email confirmation code after signup. If a user tries to sign in before confirming their email, Tuuza requests a fresh signup code and opens the same verification screen. Codes are checked with Supabase Auth `verifyOtp({ email, token, type: 'email' })`; resend uses `auth.resend({ type: 'signup', email })`.

**Required hosted-project setting:** Supabase does not expose Auth email-template configuration through the connected Supabase tools. In the Supabase Dashboard for the dedicated Tuuza project, open Authentication → Email Templates → Confirm signup and replace the template body with [the Tuuza OTP template](../docs/supabase-confirm-signup-otp-template.html). The template must include `{{ .Token }}` (not only `{{ .ConfirmationURL }}`). Save the template. Keep email confirmations enabled.

The app code alone cannot force Supabase to send a code: until the hosted Confirm signup template is changed, Supabase may continue sending a confirmation link. Test by registering with an address you control and entering the delivered six-digit code. Do not commit SMTP credentials or service-role keys.
