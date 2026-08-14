# 01 SYSTEM OVERVIEW — Architecture & Module Map

**System**: NotaSys v2 — Notary Office Management System  
**Document Purpose**: High-level structural & functional breakdown of all application modules and core aggregates.

---

## 1. Domain Module Architecture

NotaSys v2 is organized as a **Modular Monolith** inside a Next.js App Router workspace. Feature modules reside in `src/features/{module_name}` and export public APIs solely through `index.ts` barrel files.

```
                    ┌──────────────────────────────────────────────┐
                    │               NotaSys v2 UI                  │
                    │        Next.js 16.3 App Router              │
                    └──────────────────────┬───────────────────────┘
                                           │
         ┌─────────────────────────────────┼─────────────────────────────────┐
         │                                 │                                 │
┌────────┴────────┐               ┌────────┴────────┐               ┌────────┴────────┐
│ Core Operations │               │ Business Domain │               │ Finance & Admin │
│  - Intake       │               │  - Customers    │               │  - Numbering    │
│  - Dossiers     │               │  - Assets       │               │  - Payments     │
│  - Fast Services│               │  - Contracts    │               │  - Reports      │
│  - Appointments │               │  - Templates    │               │  - Admin/RBAC   │
└────────┬────────┘               └────────┬────────┘               └────────┬────────┘
         │                                 │                                 │
         └─────────────────────────────────┼─────────────────────────────────┘
                                           │
                    ┌──────────────────────┴───────────────────────┐
                    │        Supabase Cloud PostgreSQL             │
                    │   RLS + SECURITY DEFINER RPCs + Triggers     │
                    └──────────────────────────────────────────────┘
```

---

## 2. Comprehensive Module Map

| Module Name               | Directory                    | Primary Purpose                                                     | Key Entities & Tables                                                 |
| ------------------------- | ---------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **Auth & Profile**        | `src/features/auth`          | User authentication, profile resolution, organization scoping       | `profiles`, `user_roles`, `roles`                                     |
| **Intake / Reception**    | `src/features/intake`        | Initial customer reception, service selection, dossier creation     | `dossiers`, `customers`, `appointments`                               |
| **Appointments**          | `src/features/appointments`  | Customer appointment scheduling and reception check-in              | `appointments`, `service_types`                                       |
| **Customers & Parties**   | `src/features/customers`     | Master customer directory, CCCD duplicate detection, party roles    | `customers`, `customer_documents`, `dossier_parties`                  |
| **Assets**                | `src/features/assets`        | Real estate (Land/House) & Vehicle asset management                 | `assets`, `land_assets`, `vehicle_assets`, `dossier_assets`           |
| **Dossiers Workspace**    | `src/features/dossiers`      | Interactive 6-tab workspace for notarization dossier processing     | `dossiers`, `dossier_parties`, `dossier_assets`, `dossier_checklists` |
| **Workflow Engine**       | `src/features/workflow`      | Authoritative 9-state FSM, tasks, current step, next action         | `dossiers`, `workflow_events`, `workflow_tasks`                       |
| **Contracts & Templates** | `src/features/templates`     | Master contract types, templates, versioning, witness clauses       | `contract_types`, `contract_templates`, `witness_clause_templates`    |
| **Fast Services**         | `src/features/fast-services` | Specialized 5-state transactions (Certification, Copy, Translation) | `dossiers` (`is_fast_service = true`), `certified_copy_details`       |
| **Numbering**             | `src/features/numbering`     | Database-atomic legal number issuance & sequence counters           | `issued_numbers`, `number_sequences`                                  |
| **Payments & Finance**    | `src/features/payments`      | Fee calculations vs revenue allocations & payment receipts          | `dossier_fee_summaries`, `payments`, `payment_allocations`            |
| **Archive & Storage**     | `src/features/archive`       | Private Supabase file storage, signed access, archive timeline      | `files`, `dossier_files`, `archive_events`                            |
| **Global Search**         | `src/app/api/search/global`  | Unified cross-entity search endpoint with topbar UI dropdown        | `dossiers`, `customers`, `assets`, `issued_numbers`                   |
| **Reports**               | `src/features/reports`       | Legal registers, productivity, income/expense, reconciliation       | `v_legal_register`, `v_income_expense_daily`                          |
| **Admin & RBAC**          | `src/features/admin`         | Master data config, role permissions, numbering settings            | `permissions`, `role_permissions`, `organization_settings`            |
| **Audit**                 | `src/features/audit`         | Append-only security & data mutation logging                        | `audit_logs`                                                          |

---

## 3. Structural Aggregate Domain Separation

A fundamental architectural principle of NotaSys v2 is the explicit distinction between two operational aggregates:

### Aggregate A: Complex Notary Dossier (`is_fast_service = false`)

- **Use Cases**: Land sale/purchase, house donation, authorization, mortgage, commercial contracts.
- **Workflow**: 9-State State Machine (`NEW` → `ENTERING` → `DRAFTING` → `READY_FOR_REVIEW` → `WAITING_SIGN` → `SIGNED` → `ISSUED` → `WAITING_ARCHIVE` → `COMPLETED`, plus `WAITING_DOCUMENTS` and `CANCELLED`).
- **Data Model**: Requires party attachments (`dossier_parties`), asset records (`dossier_assets`), contract type/template, witness clause, legal checklist (`dossier_checklists`), fee summary, and legal notary number.

### Aggregate B: Fast Service Transaction (`is_fast_service = true`)

- **Use Cases**: Signature Certification (`CERT`), Certified True Copy (`COPY`), Legal Translation (`TRANS`).
- **Workflow**: 5-State State Machine (`RECEIVED` → `PROCESSING` → `READY` → `ISSUED` → `ARCHIVED`).
- **Data Model**: Streamlined payload, direct document count / page count tracking (`certified_copy_details`), immediate fee receipt, rapid legal number issuance.
- **Design Rule**: Fast Services share the underlying `dossiers` table for storage efficiency but execute a completely distinct, lightweight business flow. Fast Services MUST NOT be treated as fake Notary Dossiers.
