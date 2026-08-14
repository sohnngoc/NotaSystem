# 04 DATABASE AND SUPABASE — Database Architecture & Migration Policy

**System**: NotaSys v2 — Notary Office Management System  
**Platform**: Supabase Cloud PostgreSQL  
**Project Name**: NotaSys  
**Project Ref**: `prztwexbafefsfutrrfs`  
**Supabase URL**: `https://prztwexbafefsfutrrfs.supabase.co`

---

## 1. Database Philosophy & Topology

NotaSys v2 relies on a **Single Hosted Supabase Cloud Primary Database**.

- **No Local Containers**: Development, staging, testing, and production all target hosted Supabase Cloud projects.
- **Tenant Isolation**: All business tables include `organization_id UUID NOT NULL` linked to `organizations(id)` and enforced via Row-Level Security (RLS).
- **Type Safety**: TypeScript database types (`src/types/database.ts`) are auto-generated from the Supabase schema using `npm run db:types`.

---

## 2. SQL Migration Inventory (24 Migrations)

The database schema is constructed from 24 sequential SQL migration files in `supabase/migrations/`:

| Migration File                         | Primary Focus / Tables Created                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `00001_extensions.sql`                 | Enable `uuid-ossp`, `pgcrypto`, `citext`, `pg_trgm` extensions                                                     |
| `00002_utility_functions.sql`          | Utility functions: `vietnamese_unaccent()`, timestamp triggers                                                     |
| `00003_identity_tenant.sql`            | Tenant tables: `organizations`, `branches`                                                                         |
| `00004_profiles_rbac.sql`              | RBAC tables: `profiles`, `roles`, `permissions`, `user_roles`, `role_permissions`                                  |
| `00005_master_data.sql`                | Master data: `contract_types`, `service_types`, `document_requirements`                                            |
| `00006_customers.sql`                  | Customer management: `customers`, `customer_documents`                                                             |
| `00007_assets.sql`                     | Asset tracking: `assets`, `land_assets`, `vehicle_assets`                                                          |
| `00008_dossiers_workflow.sql`          | Core dossiers & workflow: `dossiers`, `dossier_parties`, `dossier_assets`, `dossier_checklists`, `workflow_events` |
| `00009_contracts_templates.sql`        | Templates: `contract_templates`, `contract_template_versions`, `witness_clause_templates`                          |
| `00010_numbering.sql`                  | Legal numbering: `number_sequences`, `issued_numbers`                                                              |
| `00011_finance.sql`                    | Finance: `dossier_fee_summaries`, `dossier_fee_items`, `payments`, `payment_allocations`, `expenses`               |
| `00012_files_archive.sql`              | Storage & Archive: `files`, `dossier_files`, `archive_events`                                                      |
| `00013_intake_appointments.sql`        | Reception & Schedule: `appointments`                                                                               |
| `00014_audit.sql`                      | Security audit: `audit_logs`                                                                                       |
| `00015_report_exports.sql`             | Reporting metadata: `report_exports`                                                                               |
| `00016_indexes.sql`                    | Performance indexes for tenant, foreign keys, and trgm search                                                      |
| `00017_triggers.sql`                   | Updated_at timestamps, immutable audit triggers                                                                    |
| `00018_reporting_views.sql`            | Legal views: `v_legal_register`, `v_income_expense_daily`, `v_productivity`                                        |
| `00019_rpc_functions.sql`              | SECURITY DEFINER RPCs for workflow, numbering, and payment allocation                                              |
| `00020_rls_policies.sql`               | RLS policies enforcing tenant isolation and permission checks                                                      |
| `00021_permissions_correction.sql`     | Permission seed corrections                                                                                        |
| `00023_grant_table_privileges.sql`     | Table privileges for `authenticated` and `service_role`                                                            |
| `00024_workflow_tasks_next_action.sql` | Task checklists and next action RPCs (`workflow_tasks`)                                                            |

---

## 3. Storage Model (Supabase Storage)

Files (scanned PDFs, signed contracts, identity document scans) are stored in Supabase Private Storage under the `dossier-files` bucket.

- **Private Access Only**: All files require a short-lived signed URL generated via `getFileSignedUrl(storagePath)` (valid for 3600 seconds). Permanent public URLs are prohibited.
- **Relational Link**: Every file record in `files` links to dossiers via `dossier_files` with typed categories (`SUPPORTING_DOCUMENT`, `DRAFT`, `SIGNED_DOCUMENT`, `SCAN`, `OTHER`).

---

## 4. Migration Policy & Production Safety

> [!CAUTION]
> **NEVER RESET THE PRODUCTION DATABASE.** Once real production notary records, issued legal numbers, or customer data exist, the database MUST NEVER be reset or truncated.

Rules for Database Modifications:

1. **Forward-Only Migrations**: Create new migration files (e.g. `00025_feature.sql`) for schema alterations.
2. **Non-Destructive Alterations**: Avoid `DROP TABLE` or `DROP COLUMN` on active columns.
3. **Type Regeneration**: Always run `npm run db:types` after applying migrations to keep `src/types/database.ts` in sync.
4. **Manual Approval**: Remote database migrations must be manually approved and executed via Supabase CLI (`supabase db push`) or GitHub Actions deployment pipelines.
