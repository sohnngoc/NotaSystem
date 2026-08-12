# NotaSys v2 — Data Integrity Design

> Cross-cutting data integrity rules, invariant enforcement strategy,
> and referential integrity design.

---

## 1. Aggregate-Level Invariants

### 1.1 Dossier Aggregate

| Invariant                                                     | Enforcement                                                                                                                                        | Layer         |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `dossier_code` unique per org                                 | UNIQUE constraint `(organization_id, dossier_code)`                                                                                                | DB            |
| `status` only changes via FSM                                 | `rpc_transition_dossier()` validates transitions; RLS blocks direct UPDATE to status column by non-SECURITY DEFINER callers                        | DB + App      |
| `payment_status` is derived                                   | Recalculated by `rpc_allocate_payment()`, `rpc_void_payment()`. Never set directly by UI.                                                          | App (via RPC) |
| `archive_status` follows its own FSM                          | Application validates transitions                                                                                                                  | App           |
| No hard-delete after `ISSUED` status                          | Application checks `status` before delete; FK constraints prevent orphaned numbers                                                                 | App + DB      |
| `issued_at` set when first ACTIVE number exists               | Set by `rpc_issue_number()`                                                                                                                        | DB (RPC)      |
| `completed_at` set when status reaches `COMPLETED`/`ARCHIVED` | Set by `rpc_transition_dossier()`                                                                                                                  | DB (RPC)      |
| `contract_type_id` required for notary services               | Application validation; DB allows NULL for fast services                                                                                           | App           |
| One primary party per dossier                                 | Application convention: `sort_order = 0` = primary party. Not enforced at DB level (multiple parties with same sort_order allowed for flexibility) | App           |

### 1.2 Number Sequence Aggregate

| Invariant                                                           | Enforcement                                                                       | Layer       |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------- |
| `(org, branch, code)` unique                                        | UNIQUE constraint with COALESCE for NULL branch                                   | DB          |
| `current_value` monotonically increasing within reset period        | `SELECT FOR UPDATE` + increment in `rpc_issue_number()`                           | DB (RPC)    |
| No duplicate issued number values within `(sequence_id, reset_key)` | UNIQUE constraint `(sequence_id, numeric_value, reset_key)`                       | DB          |
| No duplicate formatted number text within sequence                  | UNIQUE constraint `(sequence_id, number_text)`                                    | DB          |
| Voided numbers never reused                                         | `replaces_id` creates chain; voided number row remains; new number gets new value | DB (design) |
| Reset detection on period boundary                                  | `current_reset_key` comparison in RPC                                             | DB (RPC)    |

### 1.3 Payment Aggregate

| Invariant                                            | Enforcement                                                                       | Layer       |
| ---------------------------------------------------- | --------------------------------------------------------------------------------- | ----------- |
| `SUM(allocations) <= payment.amount`                 | Checked in `rpc_allocate_payment()` before insert                                 | DB (RPC)    |
| `payment.amount > 0`                                 | CHECK constraint                                                                  | DB          |
| `allocated_amount > 0`                               | CHECK constraint                                                                  | DB          |
| `payment_allocations(payment_id, dossier_id)` unique | UNIQUE constraint                                                                 | DB          |
| Voided payment: allocations excluded from totals     | All views/queries filter `WHERE p.status = 'PAID'`                                | App + Views |
| `void_reason` required when `status = 'VOID'`        | CHECK: `status <> 'VOID' OR void_reason IS NOT NULL`                              | DB          |
| `idempotency_key` prevents duplicate payments        | UNIQUE constraint on `payments.idempotency_key WHERE idempotency_key IS NOT NULL` | DB          |

### 1.4 Expense Aggregate

| Invariant                                        | Enforcement                                           | Layer    |
| ------------------------------------------------ | ----------------------------------------------------- | -------- |
| Cannot create/edit expenses in closed period     | Application checks `period_closings` before mutation  | App      |
| `expense.amount > 0`                             | CHECK constraint                                      | DB       |
| `void_reason` required when `status = 'VOID'`    | CHECK constraint                                      | DB       |
| Status transitions: `DRAFT → POSTED → VOID` only | Application + CHECK constraint on valid status values | App + DB |

### 1.5 Period Closing Aggregate

| Invariant                                             | Enforcement                                                           | Layer |
| ----------------------------------------------------- | --------------------------------------------------------------------- | ----- |
| No overlapping periods for same `(org, branch, type)` | EXCLUDE USING gist constraint                                         | DB    |
| Reopen requires reason                                | CHECK: `status <> 'REOPENED' OR reopen_reason IS NOT NULL`            | DB    |
| `summary_json` immutable after close                  | Application does not update `summary_json`; new close creates new row | App   |

---

## 2. Cross-Aggregate Referential Integrity

### 2.1 Foreign Key Completeness

Every FK in the schema is specified with an ON DELETE behavior:

| Pattern               | ON DELETE  | Used For                                                                        |
| --------------------- | ---------- | ------------------------------------------------------------------------------- |
| Default (most FKs)    | `RESTRICT` | Prevents orphaned references                                                    |
| Optional reference    | `SET NULL` | `dossiers.owner_id`, `dossiers.notary_id` — dossier survives staff deactivation |
| Never-delete entities | `RESTRICT` | `dossier_parties.customer_id` — cannot delete customer if referenced            |

### 2.2 Cascading Delete Analysis

Deletion behavior is **table-specific** per DATABASE_ARCHITECTURE.md §9.2:

| Category                      | ON DELETE                                       | Tables                                                                                                                               |
| ----------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **A: Legal/Business records** | RESTRICT only                                   | `dossiers`, `issued_numbers`, `payments`, `expenses`, `customers`, `assets`, `audit_logs`, `dossier_step_history`, `period_closings` |
| **B: Dependent associations** | CASCADE permitted (from owning metadata entity) | `dossier_files`, `payment_files`, `expense_files`, `customer_document_files`, `role_permissions`, `user_roles`                       |
| **C: Soft-delete**            | N/A (use `is_active`)                           | Master data tables                                                                                                                   |

> **Rule**: Category A tables never use CASCADE on any FK pointing to them.
> Category B tables may cascade from the metadata-owning entity (e.g.,
> `dossier_files.file_id` may CASCADE from `files`, but `dossier_files.dossier_id`
> remains RESTRICT because `dossiers` is Category A).

### 2.3 Orphan Prevention

| Scenario                                              | Prevention                                       |
| ----------------------------------------------------- | ------------------------------------------------ |
| Delete customer with linked dossiers                  | `RESTRICT` on `dossier_parties.customer_id`      |
| Delete asset with linked dossiers                     | `RESTRICT` on `dossier_assets.asset_id`          |
| Delete service_type with linked dossiers              | `RESTRICT` on `dossiers.service_type_id`         |
| Delete contract_type with linked dossiers             | `RESTRICT` on `dossiers.contract_type_id`        |
| Delete fee_catalog item with linked dossier_fee_items | `RESTRICT` on `dossier_fee_items.fee_catalog_id` |
| Delete profile with linked dossiers                   | `SET NULL` on `dossiers.owner_id/notary_id`      |
| Delete number_sequence with issued_numbers            | `RESTRICT`                                       |

---

## 3. Business Rule Enforcement Strategy

### 3.1 Layered Enforcement

```
Layer 1: UI Validation          — Immediate feedback, client-side
Layer 2: API Validation         — Server-side, pre-DB
Layer 3: Database Constraints   — Last-resort, never-bypassable
Layer 4: Audit Triggers         — Detective control
```

### 3.2 Rule Placement Matrix

| Rule                  | L1 (UI)                    | L2 (API)                | L3 (DB)      | L4 (Audit)                       |
| --------------------- | -------------------------- | ----------------------- | ------------ | -------------------------------- |
| Required fields       | ✓                          | ✓                       | NOT NULL     |                                  |
| Amount > 0            | ✓                          | ✓                       | CHECK        |                                  |
| Valid status values   | ✓                          | ✓                       | CHECK        |                                  |
| Status transitions    | ✓ (enable/disable buttons) | ✓ (validate in service) | RPC enforced | ✓ (audit trigger detects bypass) |
| Unique dossier code   | ✓ (async check)            | ✓                       | UNIQUE       |                                  |
| Unique number         |                            | ✓                       | UNIQUE       |                                  |
| Allocation <= payment | ✓ (show remaining)         | ✓                       | RPC enforced |                                  |
| Period lock           | ✓ (disable forms)          | ✓                       | App check    |                                  |
| Org isolation         | N/A                        | ✓                       | RLS          |                                  |
| Permission checks     | ✓ (hide UI elements)       | ✓                       | RPC internal | ✓                                |

### 3.3 Critical Invariant: No Legal Record Deletion

```
   ┌─────────────────────────────────────────────────────────┐
   │  LEGAL RECORDS MAY NEVER BE HARD-DELETED                │
   │                                                         │
   │  Affected tables:                                       │
   │  - dossiers, issued_numbers, payments,                  │
   │    payment_allocations, expenses, audit_logs,            │
   │    dossier_step_history, period_closings                 │
   │                                                         │
   │  Enforcement:                                            │
   │  - No DELETE RLS policy on these tables                  │
   │  - ON DELETE RESTRICT on all FKs pointing here           │
   │  - Application code has no delete function for these     │
   │  - Even service role key should not delete (convention)  │
   │                                                         │
   │  If a record is wrong:                                   │
   │  - Change status to VOID/CANCELLED with reason + audit   │
   │  - Issue a correcting entry (for numbers: rpc_correct)   │
   └─────────────────────────────────────────────────────────┘
```

---

## 4. Concurrency Control

### 4.1 Strategy by Operation

| Operation           | Strategy               | Mechanism                                                                |
| ------------------- | ---------------------- | ------------------------------------------------------------------------ |
| Issue number        | Pessimistic (row lock) | `SELECT ... FOR UPDATE` on `number_sequences`                            |
| Transition dossier  | Optimistic             | `UPDATE ... WHERE status = :expected` — fails if changed                 |
| Allocate payment    | Semi-pessimistic       | Sum check inside RPC with row locks on payment                           |
| Edit dossier fields | Optimistic             | `updated_at` check in application (if `updated_at <> :original`, reject) |
| Close period        | Unique constraint      | `INSERT ON CONFLICT` — only one can succeed                              |

### 4.2 Optimistic Concurrency for Dossier Edits

Application layer:

1. Fetch dossier with `updated_at` timestamp.
2. On save, send `updated_at` as precondition.
3. Service checks: `UPDATE dossiers SET ... WHERE id = :id AND updated_at = :expected_updated_at`.
4. If `FOUND = false`, return `409 Conflict` — user must refresh and retry.

This prevents two staff members from overwriting each other's changes
without requiring database locks for reads.

### 4.3 Deadlock Prevention

- All `SELECT FOR UPDATE` operations lock a single row in a single table.
- No function acquires locks on more than one table.
- Lock ordering: always `number_sequences` first, then `issued_numbers`, then `dossiers`.
- Transaction duration: all RPCs complete in < 100ms under normal load.

---

## 5. Data Derivation Rules

### 5.1 Computed/Derived Fields

| Field                                        | Derivation                                                                    | When Recomputed                                   |
| -------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------- |
| `dossiers.payment_status`                    | Compare `SUM(allocations for PAID payments)` vs `SUM(fee_items.total_amount)` | On `rpc_allocate_payment()`, `rpc_void_payment()` |
| `dossier_fee_items.total_amount`             | `quantity * unit_amount`                                                      | GENERATED ALWAYS AS — automatic                   |
| `customers.search_normalized`                | `fn_normalize_vietnamese(full_name)`                                          | BEFORE INSERT OR UPDATE trigger                   |
| `assets.search_text`                         | Concatenation of sub-type key fields, normalized                              | BEFORE INSERT OR UPDATE trigger                   |
| `dossiers.current_step_code`                 | Mapped from `status` by `rpc_transition_dossier()`                            | On status transition                              |
| `dossiers.next_action`                       | Mapped from `status` by `rpc_transition_dossier()`                            | On status transition                              |
| `vw_monthly_income_expense.management_delta` | `total_income - total_expense`                                                | On view query (live)                              |

### 5.2 No Maintained Aggregates

The system does NOT maintain pre-computed aggregate tables. All aggregations
(daily totals, monthly totals, staff counts) are computed from source data
at query time via views.

**Rationale**: The expected data volume (< 100K dossiers/year per office,
< 1M total rows) does not justify the complexity of materialized views
or summary tables. If performance degrades, materialized views can be
introduced as an optimization without changing the source-of-truth design.

---

## 6. Temporal Integrity

### 6.1 Timestamp Conventions

| Field          | Meaning                                   | Who Sets                      |
| -------------- | ----------------------------------------- | ----------------------------- |
| `created_at`   | Record creation time                      | Database DEFAULT `now()`      |
| `updated_at`   | Last modification time                    | Trigger `fn_set_updated_at()` |
| `received_at`  | Business event: when dossier was received | Application (may backfill)    |
| `issued_at`    | Business event: when number was issued    | `rpc_issue_number()`          |
| `completed_at` | Business event: workflow completion       | `rpc_transition_dossier()`    |
| `closed_at`    | Period closing event                      | `rpc_close_period()`          |
| `voided_at`    | Void event timestamp                      | Void RPCs                     |

### 6.2 Backdating Rules

- `received_at` MAY be backdated (staff enters the actual reception date).
- `issued_at` is ALWAYS `now()` — the system-recorded moment of issuance.
- `expense_date` MAY be backdated (recording yesterday's expense).
- `payment.received_at` MAY be backdated with reason.
- All backdated entries have `created_at = now()` (system timestamp) which
  provides an audit trail of when the entry was actually recorded.

### 6.3 Period Boundary Detection

For number sequence reset:

- The reset boundary is checked against `now()`, not `received_at`.
- A dossier received on Dec 31 but numbered on Jan 1 gets the new year's number.
- This is intentional: the number sequence reset follows the issuance date,
  not the reception date.
