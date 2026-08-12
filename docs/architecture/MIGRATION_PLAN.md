# NotaSys v2 — Migration Plan

> Ordered migration sequence for P0-S2 Sonnet to implement.
> P0-S2 creates the actual `.sql` files. This document specifies the
> content and dependencies of each migration.

---

## 1. Migration Sequence

| #     | File                               | Content                                                                                                                                       | Depends On                 |
| ----- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| 00001 | `00001_extensions.sql`             | PostgreSQL extensions                                                                                                                         | Nothing                    |
| 00002 | `00002_utility_functions.sql`      | Helper functions (normalize, updated_at trigger)                                                                                              | 00001                      |
| 00003 | `00003_identity_tenant.sql`        | organizations, branches                                                                                                                       | 00002                      |
| 00004 | `00004_profiles_rbac.sql`          | profiles, roles, permissions, user_roles, role_permissions                                                                                    | 00003                      |
| 00005 | `00005_master_data.sql`            | service_types, contract_types, party_roles, document_requirements, fee_catalog                                                                | 00003                      |
| 00006 | `00006_customers.sql`              | customers, customer_documents                                                                                                                 | 00003, 00004               |
| 00007 | `00007_assets.sql`                 | assets, land_assets, vehicle_assets                                                                                                           | 00003, 00004               |
| 00008 | `00008_dossiers_workflow.sql`      | dossiers, dossier_parties, dossier_assets, dossier_document_checklist, dossier_step_history, tasks, comments                                  | 00004, 00005, 00006, 00007 |
| 00009 | `00009_contracts_templates.sql`    | contract_templates, contract_template_versions, witness_clause_templates, dossier_contracts                                                   | 00005, 00008               |
| 00010 | `00010_numbering.sql`              | number_sequences, issued_numbers                                                                                                              | 00003, 00004, 00008        |
| 00011 | `00011_finance.sql`                | financial_accounts, expense_categories, financial_counterparties, payments, payment_allocations, dossier_fee_items, expenses, period_closings | 00003, 00004, 00005, 00008 |
| 00012 | `00012_files_archive.sql`          | files                                                                                                                                         | 00003, 00004               |
| 00013 | `00013_intake_appointments.sql`    | appointments, notifications                                                                                                                   | 00003, 00004, 00006, 00008 |
| 00014 | `00014_audit.sql`                  | audit_logs                                                                                                                                    | 00003, 00004               |
| 00015 | `00015_report_exports.sql`         | report_exports                                                                                                                                | 00003, 00004               |
| 00016 | `00016_indexes.sql`                | Additional indexes not created inline with tables                                                                                             | All above                  |
| 00017 | `00017_triggers.sql`               | All trigger creations (updated_at, search, audit)                                                                                             | All above                  |
| 00018 | `00018_reporting_views.sql`        | All `vw_*` views                                                                                                                              | All above                  |
| 00019 | `00019_rpc_functions.sql`          | All `rpc_*` and `fn_*` permission/helper functions                                                                                            | All above                  |
| 00020 | `00020_rls_policies.sql`           | All RLS policies, ENABLE/FORCE RLS                                                                                                            | All above                  |
| 00021 | `00021_permissions_correction.sql` | Aligns `permissions` + `role_permissions` to exact architecture §4.1 set                                                                      | 00020                      |
| 00023 | `00023_grant_table_privileges.sql` | GRANTs table-level SELECT/INSERT/UPDATE to `authenticated` role; fixes two RLS policy permission references                                   | 00020, 00021               |

> **Note**: Migration `00022_test_bootstrap.sql` was intentionally removed.
> pgTAP is a test-only dependency. It is bootstrapped via
> `scripts/bootstrap-db-test.sql` on the TEST project only and is not
> applied to DEV, STAGING, or PRODUCTION.

---

## 2. Migration Details

### 00001 — Extensions

```
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS btree_gist;
```

### 00002 — Utility Functions

- `fn_normalize_vietnamese(input text) → text` — IMMUTABLE
- `fn_set_updated_at() → trigger` — sets `NEW.updated_at = now()`

### 00003 — Identity & Tenant

Tables: `organizations`, `branches`

Including:

- All columns per DATABASE_SCHEMA_CATALOG.md §1.1-1.2
- Unique constraints
- `updated_at` triggers

### 00004 — Profiles & RBAC

Tables: `profiles`, `roles`, `permissions`, `user_roles`, `role_permissions`

Including:

- All columns per §1.3-1.7
- `permissions.module` column for grouping
- Unique constraints
- `updated_at` trigger on `profiles`

### 00005 — Master Data

Tables: `service_types`, `contract_types`, `party_roles`, `document_requirements`, `fee_catalog`

Including:

- All columns per §2.1-2.5
- `service_types.category` column with CHECK
- `contract_types.data_source` and `contract_types.is_verified` columns
- `fee_catalog.fee_type` column with CHECK (initial: `SERVICE`, `GOVERNMENT`, `OTHER`)
- Unique constraints
- `sort_order` columns

### 00006 — Customers

Tables: `customers`, `customer_documents`

Including:

- All columns per §3.1-3.2
- `search_normalized` column
- Search trigger: `fn_customer_search_trigger()`
- GIN trigram index on `search_normalized`
- B-tree indexes on `id_document_no`, `phone`

### 00007 — Assets

Tables: `assets`, `land_assets`, `vehicle_assets`

Including:

- All columns per §3.3-3.5
- `search_text` column
- Search trigger: `fn_asset_search_trigger()`
- GIN trigram index on `search_text`
- B-tree indexes on specialized fields

### 00008 — Dossiers & Workflow

Tables: `dossiers`, `dossier_parties`, `dossier_assets`, `dossier_document_checklist`, `dossier_step_history`, `tasks`, `comments`

Including:

- All columns per §4.1-4.7
- **No `verification_mark` column** (OQ-005 unresolved)
- FSM-separated status enforcement via `fn_validate_dossier_status()` trigger
  (see DATABASE_SCHEMA_CATALOG.md §4.1.1)
- All specified indexes (status, owner, notary, received_at, due_at)
- `updated_at` trigger

### 00009 — Contracts & Templates

Tables: `contract_templates`, `contract_template_versions`, `witness_clause_templates`, `dossier_contracts`

Including:

- All columns per §5.1-5.4
- Version unique constraint

### 00010 — Numbering

Tables: `number_sequences`, `issued_numbers`

Including:

- All columns per §6.1-6.2
- `pad_width`, `separator`, `current_reset_key` columns
- Unique constraints using `COALESCE` for NULL branch_id
- `replaces_id` self-reference FK

### 00011 — Finance

Tables: `financial_accounts`, `expense_categories`, `financial_counterparties`, `payments`, `payment_allocations`, `dossier_fee_items`, `expenses`, `period_closings`

Including:

- All columns per §7.1-7.8
- `payments.idempotency_key` unique constraint
- `dossier_fee_items.total_amount` generated column
- Expense date indexes
- Period closing unique constraint

### 00012 — Files & Archive

Tables: `files`, `dossier_files`, `payment_files`, `expense_files`, `customer_document_files`

Including:

- `files` base table per §8.1 — no polymorphic entity_type/entity_id
- Typed association tables per §8.2 with enforced FKs
- `dossier_files.dossier_id` FK → dossiers ON DELETE RESTRICT
- `dossier_files.file_id` FK → files ON DELETE RESTRICT
- Same pattern for `payment_files`, `expense_files`, `customer_document_files`
- Unique on `(storage_bucket, storage_path)` on `files`
- Unique on each `(entity_id, file_id)` pair on association tables

### 00013 — Intake & Appointments

Tables: `appointments`, `notifications`

Including:

- All columns per §9.1, §12.1
- Status CHECK constraints
- Date-based indexes

### 00014 — Audit

Tables: `audit_logs`

Including:

- All columns per §10.1
- `metadata` JSONB column for correlation_id
- All specified indexes (entity, actor, org, action)
- NO update/delete policies (applied in 00020)

### 00015 — Report Exports

Tables: `report_exports`

Including:

- All columns per §11.1
- Status CHECK constraint

### 00016 — Additional Indexes

Create indexes not already created inline:

- `issued_numbers(dossier_id, status)` for report joins
- `dossier_parties(dossier_id, sort_order)` for primary party lookup
- `dossier_fee_items(dossier_id, fee_type)` for legal register
- Composite indexes for report queries per REPORTING_DATA_MODEL.md §3

### 00017 — Triggers

Create all triggers:

- `updated_at` triggers on: organizations, branches, profiles, customers, assets, dossiers, tasks, comments, contract_templates, witness_clause_templates, dossier_contracts, payments, expenses, appointments, notifications
- **FSM validation trigger**: `fn_validate_dossier_status()` on dossiers BEFORE INSERT OR UPDATE — enforces service-type-specific valid status set (see §4.1.1)
- Search triggers: `fn_customer_search_trigger`, `fn_asset_search_trigger`
- Audit triggers: `fn_audit_trigger` on dossiers, issued_numbers, payments, period_closings

### 00018 — Reporting Views

Create all views:

- `vw_transaction_register` per REPORTING_DATA_MODEL.md §2.1
- `vw_legal_register` per §2.2
- `vw_payment_reconciliation` per §2.3
- `vw_daily_actual_receipts` per §2.4
- `vw_monthly_income_expense` per §2.5
- `vw_expense_breakdown` per §2.6
- `vw_cash_balance_daily` per §2.7
- `vw_staff_productivity` per §2.8

### 00019 — RPC Functions

Create all functions:

- `fn_current_org_id()` per RLS_SECURITY_MODEL.md §2.1
- `fn_has_permission()` per §2.3
- `fn_is_active_user()` per §2.4
- `rpc_create_dossier()` per RPC_CONTRACTS.md §7
- `rpc_transition_dossier()` per §2
- `rpc_issue_number()` per §1
- `rpc_correct_number()` per §6
- `rpc_allocate_payment()` per §3
- `rpc_void_payment()` per §4
- `rpc_close_period()` per §5

Each function:

- Uses `SECURITY DEFINER` where specified
- Sets `search_path = public, pg_temp`
- Has `REVOKE ALL ... FROM PUBLIC`
- Has `GRANT EXECUTE ... TO authenticated`

### 00020 — RLS Policies

Apply to ALL tables:

- `ALTER TABLE {table} ENABLE ROW LEVEL SECURITY`
- `ALTER TABLE {table} FORCE ROW LEVEL SECURITY`
- Policies per RLS_SECURITY_MODEL.md §3.2 and §3.3
- Special: `audit_logs` INSERT-only policy
- Special: `permissions` read-only for all authenticated
- Special: `issued_numbers` restricted UPDATE (status only, via RPC)

---

## 3. Seed Data (Separate File)

File: `supabase/seed.sql`

Applied AFTER all migrations. See SEED_AND_TEST_CONTRACT.md for full specification.

---

## 4. Migration Principles

1. **IF NOT EXISTS**: All CREATE statements use `IF NOT EXISTS`.
2. **Idempotent**: Running a migration twice must not error.
3. **No data migration**: These are DDL-only. Data migration is a Phase 7 concern.
4. **Comments**: Each migration file starts with a comment block:
   ```sql
   -- Migration: 00008_dossiers_workflow.sql
   -- Purpose: Create dossier and workflow-related tables
   -- Depends on: 00004, 00005, 00006, 00007
   -- NotaSys v2 P0-S2
   ```
5. **Forward-only**: No DOWN migrations. Problems are fixed with new migrations.
6. **Transaction**: Each migration runs in an implicit transaction (Supabase default).
