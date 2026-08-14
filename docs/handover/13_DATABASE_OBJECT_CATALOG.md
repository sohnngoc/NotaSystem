# 13 DATABASE OBJECT CATALOG — Tables, RPCs, Views & Triggers

**System**: NotaSys v2 — Notary Office Management System  
**Database**: Supabase Cloud PostgreSQL (Project Ref: `prztwexbafefsfutrrfs`)

---

## 1. Primary Database Tables (29 Tables)

| Table Name                   | Primary Key                | Scoped To Tenant  | Purpose                                           |
| ---------------------------- | -------------------------- | ----------------- | ------------------------------------------------- |
| `organizations`              | `id UUID`                  | Self              | Tenant root organization                          |
| `branches`                   | `id UUID`                  | `organization_id` | Branch offices                                    |
| `profiles`                   | `id UUID`                  | `organization_id` | User profile, display name, staff assignment      |
| `roles`                      | `id UUID`                  | System / Org      | Role definitions                                  |
| `permissions`                | `id UUID`                  | System            | Granular permission catalog                       |
| `user_roles`                 | `(user_id, role_id)`       | Self              | User to role assignments                          |
| `role_permissions`           | `(role_id, permission_id)` | Self              | Role to permission assignments                    |
| `service_types`              | `id UUID`                  | `organization_id` | Service types (NOTARY, FAST_SERVICE)              |
| `contract_types`             | `id UUID`                  | `organization_id` | Contract catalog (Sale, Donation, Auth)           |
| `contract_templates`         | `id UUID`                  | `organization_id` | Contract template metadata                        |
| `contract_template_versions` | `id UUID`                  | Template          | Template content versions                         |
| `witness_clause_templates`   | `id UUID`                  | `organization_id` | Statutory witness clause templates                |
| `document_requirements`      | `id UUID`                  | `organization_id` | Checklist template requirements                   |
| `customers`                  | `id UUID`                  | `organization_id` | Customer master records                           |
| `customer_documents`         | `id UUID`                  | Customer          | Identity documents (CCCD, CMND, Passport)         |
| `assets`                     | `id UUID`                  | `organization_id` | Base asset records (LAND, VEHICLE, OTHER)         |
| `land_assets`                | `asset_id UUID`            | Asset             | Real estate details (GCN, parcel, sheet, address) |
| `vehicle_assets`             | `asset_id UUID`            | Asset             | Vehicle details (plate, chassis VIN, engine)      |
| `dossiers`                   | `id UUID`                  | `organization_id` | Core dossier & fast service records               |
| `dossier_parties`            | `id UUID`                  | Dossier           | Customer party role attachments                   |
| `dossier_assets`             | `id UUID`                  | Dossier           | Asset attachments to dossier                      |
| `dossier_checklists`         | `id UUID`                  | Dossier           | Legal checklist item execution                    |
| `workflow_events`            | `id UUID`                  | Dossier           | Historical FSM transition event log               |
| `workflow_tasks`             | `id UUID`                  | Dossier           | Dossier task execution checklist                  |
| `appointments`               | `id UUID`                  | `organization_id` | Reception scheduling & check-in                   |
| `number_sequences`           | `id UUID`                  | `organization_id` | Atomic sequence counters                          |
| `issued_numbers`             | `id UUID`                  | `organization_id` | Issued statutory legal numbers                    |
| `dossier_fee_summaries`      | `id UUID`                  | Dossier           | Calculated fee summary                            |
| `dossier_fee_items`          | `id UUID`                  | Summary           | Itemized fee breakdown                            |
| `payments`                   | `id UUID`                  | `organization_id` | Money receipts collected                          |
| `payment_allocations`        | `id UUID`                  | Payment           | Allocation of money to dossiers                   |
| `expenses`                   | `id UUID`                  | `organization_id` | Office operational expenses                       |
| `files`                      | `id UUID`                  | `organization_id` | Master file storage metadata                      |
| `dossier_files`              | `id UUID`                  | Dossier           | Typed file attachments                            |
| `archive_events`             | `id UUID`                  | Dossier           | Archival timeline log                             |
| `audit_logs`                 | `id UUID`                  | `organization_id` | Append-only audit trail                           |
| `report_exports`             | `id UUID`                  | `organization_id` | Report export audit records                       |

---

## 2. Key Database Views

- **`v_legal_register`**: Joins `issued_numbers`, `dossiers`, `dossier_parties`, `profiles` to render the official Statutory Notary Transaction Register Book.
- **`v_income_expense_daily`**: Aggregates daily cash collected from `payment_allocations` and daily `expenses`.
- **`v_productivity`**: Aggregates processed dossiers per notary and specialist.

---

## 3. Authoritative RPC Functions

- **`rpc_transition_dossier_workflow(p_dossier_id, p_target_status, p_note)`**:
  - Validates tenant scoping, evaluates user permission `dossier:update:workflow`, enforces FSM transition rules, updates status, and inserts a `workflow_events` log.
- **`rpc_issue_dossier_number(p_dossier_id, p_number_type, p_manual_number)`**:
  - Acquires row lock (`FOR UPDATE`) on `number_sequences`, calculates next sequence value, creates `issued_numbers` record, and updates dossier status.
- **`rpc_create_payment_with_allocations(...)`**:
  - Atomically inserts `payments` receipt and corresponding `payment_allocations` records.
