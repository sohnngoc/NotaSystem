# NotaSys v2 — Database Architecture

> P0-O2 design output. This is the authoritative database architecture
> specification. P0-S2 implements migrations from this document.
>
> **Infrastructure**: Cloud-only per ADR-0003.
> PostgreSQL runs on **Supabase Cloud** only. No Docker, no local containers.

---

## 1. Database Platform

PostgreSQL 15+ hosted on **Supabase Cloud** (dedicated project per environment).
See `docs/architecture/DEPLOYMENT_ENVIRONMENTS.md` for the environment topology.

Extensions:

| Extension    | Purpose                                                                                                                   | Migration      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `pgcrypto`   | `gen_random_uuid()` for UUID PKs                                                                                          | 00001          |
| `pg_trgm`    | Trigram indexes for Vietnamese fuzzy search                                                                               | 00001          |
| `unaccent`   | Vietnamese diacritics stripping for `search_normalized`                                                                   | 00001          |
| `btree_gist` | Exclusion constraints (period overlaps)                                                                                   | 00001          |
| `pgtap`      | pgTAP database testing — **TEST project only**, applied via `scripts/bootstrap-db-test.sql`, NOT in production migrations | TEST bootstrap |

## 2. Type Conventions

| Convention   | Rule                                                                                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primary keys | `id uuid NOT NULL DEFAULT gen_random_uuid()`                                                                                                          |
| Timestamps   | `timestamptz NOT NULL DEFAULT now()`                                                                                                                  |
| Money        | `numeric(18,2)` — never `float`, never `money` type                                                                                                   |
| Status/enum  | `text NOT NULL` with `CHECK` constraint — not PostgreSQL `ENUM` type (avoids migration friction)                                                      |
| Boolean      | `boolean NOT NULL DEFAULT false/true` — explicit default, never nullable                                                                              |
| JSONB        | Permitted only for: extensible metadata, scope config, audit snapshots, template content. Never for core legal fields that require querying/indexing. |
| Text         | `text` — never `varchar(n)` unless a real legal max exists (e.g., CCCD = 12 chars)                                                                    |
| Soft delete  | NOT applied universally. Only `is_active boolean` on master data tables. Legal records use status-based lifecycle (VOID/CANCELLED).                   |

---

## 3. Tenant & Branch Scoping Strategy

### 3.1 Organization Scope (Mandatory)

Every business data table carries `organization_id uuid NOT NULL REFERENCES organizations(id)`.

**Exceptions** (no org scope):

- `permissions` — global permission definitions, shared across all orgs
- System-level config tables (none currently)

### 3.2 Branch Scope (Conditional)

Tables with branch-specific data carry `branch_id uuid REFERENCES branches(id)`.

| Scope           | Tables                                                                | NULL means                                   |
| --------------- | --------------------------------------------------------------------- | -------------------------------------------- |
| Branch-required | `dossiers`, `payments`, `expenses`                                    | Org-wide (allowed for org-level managers)    |
| Branch-optional | `profiles`, `appointments`                                            | Not branch-assigned                          |
| No branch       | `customers`, `assets`, `contract_types`, `party_roles`, `fee_catalog` | Org-wide master data, shared across branches |

### 3.3 RLS Implication

All RLS policies filter on `organization_id = current_org_id()`. Branch
filtering is handled at the application layer for MVP, with DB-level branch
RLS available as a Phase 7+ enhancement.

---

## 4. Lifecycle Fields

### 4.1 Standard Audit Columns

Every business data table includes:

```sql
created_at  timestamptz NOT NULL DEFAULT now(),
updated_at  timestamptz NOT NULL DEFAULT now(),
created_by  uuid REFERENCES profiles(id),
updated_by  uuid REFERENCES profiles(id)
```

**Exception**: Join tables (`user_roles`, `role_permissions`, `dossier_assets`)
have `created_at` only when audit of the link event matters.

### 4.2 Auto-Update Trigger

A shared trigger function sets `updated_at = now()` on every UPDATE:

```sql
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

Applied to every table with an `updated_at` column.

---

## 5. Transaction Boundaries

### 5.1 Design Principle

Multi-table mutations that must be atomic are implemented as either:

1. **SECURITY DEFINER functions** (for operations requiring row locks or
   cross-table consistency).
2. **Application-managed transactions** via Supabase `rpc` calls that
   execute within a single DB transaction.

### 5.2 Identified Atomic Operations

| Operation                          | Tables Touched                                                                                                                         | Lock Strategy                                      | Function                                    |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------- |
| **A. Create dossier**              | `dossiers` (INSERT), `dossier_document_checklist` (INSERT N), `dossier_step_history` (INSERT), `audit_logs` (INSERT)                   | No row lock; INSERT-only                           | `rpc_create_dossier()`                      |
| **B. Add/update dossier party**    | `dossier_parties` (UPSERT), `audit_logs` (INSERT)                                                                                      | No row lock                                        | Application TX                              |
| **C. Transition dossier workflow** | `dossiers` (UPDATE status), `dossier_step_history` (INSERT), `tasks` (UPDATE/INSERT), `audit_logs` (INSERT)                            | Optimistic: `WHERE status = :expected_from_status` | `rpc_transition_dossier()` SECURITY DEFINER |
| **D. Issue legal number**          | `number_sequences` (SELECT FOR UPDATE + UPDATE), `issued_numbers` (INSERT), `dossiers` (UPDATE issued_at), `audit_logs` (INSERT)       | Row lock on `number_sequences`                     | `rpc_issue_number()` SECURITY DEFINER       |
| **E. Record payment**              | `payments` (INSERT), `audit_logs` (INSERT)                                                                                             | No row lock                                        | Application TX                              |
| **F. Allocate payment**            | `payment_allocations` (INSERT N), `dossiers` (UPDATE payment_status for each), `audit_logs` (INSERT)                                   | Check `SUM(allocations) <= payment.amount`         | `rpc_allocate_payment()`                    |
| **G. Void payment**                | `payments` (UPDATE status=VOID), `payment_allocations` (UPDATE — mark void), `dossiers` (UPDATE payment_status), `audit_logs` (INSERT) | Optimistic on payment.status                       | `rpc_void_payment()`                        |
| **H. Record expense**              | `expenses` (INSERT), `audit_logs` (INSERT)                                                                                             | Check period not closed                            | Application TX                              |
| **I. Close period**                | `period_closings` (INSERT), `audit_logs` (INSERT)                                                                                      | Unique constraint prevents double-close            | `rpc_close_period()`                        |
| **J. Reopen period**               | `period_closings` (UPDATE status=REOPENED), `audit_logs` (INSERT)                                                                      | Optimistic on status                               | Application TX                              |
| **K. Archive dossier**             | `dossiers` (UPDATE archive_status), `audit_logs` (INSERT)                                                                              | Optimistic                                         | Application TX                              |
| **L. Correct issued number**       | `issued_numbers` (UPDATE status=VOID + INSERT replacement), `number_sequences` (SELECT FOR UPDATE + UPDATE), `audit_logs` (INSERT)     | Row lock on sequence                               | `rpc_correct_number()` SECURITY DEFINER     |

### 5.3 Rollback Behavior

- All SECURITY DEFINER functions use `EXCEPTION WHEN OTHERS THEN RAISE`.
- On any failure within the function, the entire transaction rolls back.
- No partial state is ever committed.
- Audit log entries are part of the same transaction — if the business
  operation fails, the audit entry is also rolled back.

---

## 6. Idempotency Design

| Operation          | Idempotency Key                             | Mechanism                                                                                         |
| ------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Issue number       | `(sequence_id, dossier_id)` check           | Function checks if dossier already has active number for this sequence; returns existing if found |
| Record payment     | `idempotency_key uuid` column on `payments` | Unique constraint; `ON CONFLICT DO NOTHING` returns existing                                      |
| Allocate payment   | `UNIQUE(payment_id, dossier_id)`            | Insert `ON CONFLICT` returns existing allocation                                                  |
| Transition dossier | `WHERE status = :from_status`               | If status already equals target, function returns success (no-op)                                 |
| Close period       | `UNIQUE(org, branch, type, start, end)`     | Insert `ON CONFLICT` returns existing closure                                                     |
| Create dossier     | `UNIQUE(organization_id, dossier_code)`     | Dossier code generated server-side; client retries get conflict error                             |

---

## 7. Search & Indexing Strategy

### 7.1 Vietnamese Text Normalization

Create an immutable function for normalized search:

```sql
CREATE OR REPLACE FUNCTION fn_normalize_vietnamese(input text)
RETURNS text
LANGUAGE sql IMMUTABLE STRICT
AS $$
  SELECT lower(unaccent(trim(input)))
$$;
```

This is used to populate `search_normalized` columns.

### 7.2 Search Indexes

| Entity           | Search Field                | Index Type                               | Source Columns                       |
| ---------------- | --------------------------- | ---------------------------------------- | ------------------------------------ |
| `customers`      | `search_normalized`         | `gin(search_normalized gin_trgm_ops)`    | `fn_normalize_vietnamese(full_name)` |
| `customers`      | `id_document_no`            | `btree(organization_id, id_document_no)` | Direct                               |
| `customers`      | `phone`                     | `btree(organization_id, phone)`          | Direct                               |
| `assets`         | `search_text`               | `gin(search_text gin_trgm_ops)`          | Derived from asset details           |
| `land_assets`    | `certificate_no`            | `btree(certificate_no)`                  | Direct                               |
| `land_assets`    | `parcel_no`, `map_sheet_no` | `btree(parcel_no, map_sheet_no)`         | Direct                               |
| `vehicle_assets` | `license_plate`             | `btree(license_plate)`                   | Direct                               |
| `vehicle_assets` | `chassis_no`                | `btree(chassis_no)`                      | Direct                               |
| `dossiers`       | `dossier_code`              | Covered by unique constraint             | Direct                               |
| `issued_numbers` | `number_text`               | Covered by unique constraint             | Direct                               |

### 7.3 Trigger for Search Field Population

```sql
CREATE OR REPLACE FUNCTION fn_customer_search_trigger()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_normalized = fn_normalize_vietnamese(NEW.full_name);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

Similar triggers for `assets.search_text` (derived from sub-type fields).

---

## 8. Deletion Strategy

### 8.1 Never-Delete Records

| Table                  | Reason           | Alternative                    |
| ---------------------- | ---------------- | ------------------------------ |
| `dossiers`             | Legal record     | Status → CANCELLED with reason |
| `issued_numbers`       | Legal number     | Status → VOID with reason      |
| `payments`             | Financial record | Status → VOID with reason      |
| `payment_allocations`  | Financial record | Voided with parent payment     |
| `expenses`             | Financial record | Status → VOID with reason      |
| `audit_logs`           | Compliance       | Append-only; no modification   |
| `dossier_step_history` | Audit trail      | Append-only                    |
| `period_closings`      | Compliance       | Status → REOPENED              |

### 8.2 Soft-Delete via `is_active`

Master data tables support deactivation, not deletion:

- `service_types`, `contract_types`, `party_roles`, `fee_catalog`,
  `document_requirements`, `number_sequences`, `expense_categories`,
  `financial_accounts`, `financial_counterparties`, `witness_clause_templates`

### 8.3 Hard-Delete Permitted

Only allowed for:

- `dossier_parties` — before dossier has been issued a number
- `dossier_assets` — before dossier has been issued a number
- `dossier_fee_items` — before related payment exists
- `dossier_document_checklist` — rows added by mistake before verification
- `tasks` — draft tasks only
- `comments` — within a short window (configurable) by the author
- `appointments` — scheduled appointments with status SCHEDULED only

**Guard**: Application logic must check preconditions. DB-level FK constraints
with `ON DELETE RESTRICT` provide defense-in-depth.

---

## 9. Constraint Strategy

### 9.1 Check Constraints

All status fields have explicit `CHECK` constraints listing valid values.
This prevents application bugs from inserting invalid statuses.

### 9.2 Foreign Key & Deletion Strategy

FK deletion behavior is **table-specific**, not blanket.

#### Category A: Legal/Business Records — ON DELETE RESTRICT

These tables store independently meaningful legal or financial data.
No cascade. Delete is prevented if referenced.

| Table                  | Rationale                     |
| ---------------------- | ----------------------------- |
| `dossiers`             | Legal record                  |
| `issued_numbers`       | Legal number                  |
| `payments`             | Financial record              |
| `expenses`             | Financial record              |
| `customers`            | Party to legal transactions   |
| `assets`               | Subject of legal transactions |
| `audit_logs`           | Compliance trail              |
| `dossier_step_history` | Audit trail                   |
| `period_closings`      | Financial compliance          |

#### Category B: Dependent Association Tables — ON DELETE CASCADE permitted

These tables have no independent legal or business meaning. They exist
only as relationships between Category A entities. Cascade from the
owning entity is appropriate.

| Table                     | Cascade From          | Rationale                                       |
| ------------------------- | --------------------- | ----------------------------------------------- |
| `dossier_files`           | `files`               | File metadata removed → association meaningless |
| `payment_files`           | `files`               | Same                                            |
| `expense_files`           | `files`               | Same                                            |
| `customer_document_files` | `files`               | Same                                            |
| `role_permissions`        | `roles`               | Role removed → mapping meaningless              |
| `user_roles`              | `profiles` or `roles` | User/role removed → assignment meaningless      |

> **Note**: Even for Category B, cascade only from the owning entity.
> `dossier_files.dossier_id` remains ON DELETE RESTRICT (dossier is Category A).
> `dossier_files.file_id` may use ON DELETE CASCADE (file is metadata).

#### Category C: Soft-Delete via `is_active` — no FK delete behavior needed

Master data tables: `service_types`, `contract_types`, `party_roles`,
`fee_catalog`, `number_sequences`, `expense_categories`, `financial_accounts`,
`financial_counterparties`.

#### Default

- All FKs default to `ON DELETE RESTRICT` unless explicitly documented above.
- `ON DELETE SET NULL` only for optional references (e.g., `dossiers.owner_id`,
  `dossiers.notary_id`) where the referencing record must survive.

### 9.3 Exclusion Constraints

`period_closings` uses `EXCLUDE USING gist` to prevent overlapping periods
for the same org/branch/type (requires `btree_gist` extension).

---

## 10. Function Conventions

### 10.1 Naming

| Type                 | Pattern                | Example                        |
| -------------------- | ---------------------- | ------------------------------ |
| SECURITY DEFINER RPC | `rpc_{action}`         | `rpc_issue_number()`           |
| Trigger function     | `fn_{purpose}_trigger` | `fn_customer_search_trigger()` |
| Helper function      | `fn_{purpose}`         | `fn_normalize_vietnamese()`    |
| View                 | `vw_{report_name}`     | `vw_transaction_register`      |

### 10.2 SECURITY DEFINER Hardening

Every SECURITY DEFINER function must:

```sql
CREATE OR REPLACE FUNCTION rpc_issue_number(...)
RETURNS ...
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp   -- ← hardened search_path
AS $$
DECLARE
  _org_id uuid;
BEGIN
  -- 1. Resolve caller's organization
  _org_id := (SELECT organization_id FROM profiles WHERE id = auth.uid());
  IF _org_id IS NULL THEN
    RAISE EXCEPTION 'unauthorized: no profile for caller';
  END IF;

  -- 2. All queries filter by _org_id
  -- ...
END;
$$;
```

Rules:

- Always set `search_path = public, pg_temp`.
- Always resolve `auth.uid()` to org context inside the function.
- Never trust client-supplied `organization_id` for security decisions.
- Always add `REVOKE ALL ON FUNCTION ... FROM PUBLIC` and grant only to
  `authenticated` role.

### 10.3 Permission Checking in RPCs

For operations requiring specific permissions, RPCs call a helper:

```sql
CREATE OR REPLACE FUNCTION fn_has_permission(
  _user_id uuid,
  _permission_code text
) RETURNS boolean
LANGUAGE sql STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM user_roles ur
    JOIN role_permissions rp ON rp.role_id = ur.role_id
    JOIN permissions p ON p.id = rp.permission_id
    WHERE ur.user_id = _user_id
      AND p.code = _permission_code
  )
$$;
```

---

## 11. Audit Strategy at Database Level

### 11.1 Dual-Layer Audit

1. **Application-level**: Service code explicitly writes `audit_logs` entries
   with `before_data` / `after_data` JSONB snapshots and correlation IDs.

2. **Trigger-level** (defense-in-depth): Critical tables have `AFTER UPDATE`
   triggers that write to `audit_logs` if the application-level audit was
   somehow bypassed (e.g., direct SQL from admin console).

### 11.2 Which Tables Get Audit Triggers

| Table             | Trigger Events                | Reason                                            |
| ----------------- | ----------------------------- | ------------------------------------------------- |
| `dossiers`        | AFTER UPDATE (status changes) | Status must not be mutated without audit          |
| `issued_numbers`  | AFTER INSERT, AFTER UPDATE    | Number issuance and voiding are legally sensitive |
| `payments`        | AFTER INSERT, AFTER UPDATE    | Financial records                                 |
| `period_closings` | AFTER INSERT, AFTER UPDATE    | Period management                                 |

### 11.3 Audit Trigger Template

```sql
CREATE OR REPLACE FUNCTION fn_audit_trigger()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_logs (
    organization_id, actor_id, action, entity_type,
    entity_id, before_data, after_data, created_at
  ) VALUES (
    COALESCE(NEW.organization_id, OLD.organization_id),
    auth.uid(),
    TG_OP,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    CASE WHEN TG_OP IN ('UPDATE','DELETE') THEN to_jsonb(OLD) END,
    CASE WHEN TG_OP IN ('INSERT','UPDATE') THEN to_jsonb(NEW) END,
    now()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;
```

---

## 12. Report View Design Principles

### 12.1 No Maintained Totals

All report views are `CREATE OR REPLACE VIEW vw_...` that query source tables.
No materialized views in MVP. No summary tables that must be manually updated.

### 12.2 Organization Filtering

Views do NOT embed org filters. The application layer (or RPC wrappers) adds
`WHERE organization_id = :org_id` at query time. RLS provides defense-in-depth.

### 12.3 Anti-Double-Count Rule

The `payments` table stores the total receipt amount. The
`payment_allocations` table distributes that amount across dossiers.

- **Global totals** (monthly income): `SUM(payments.amount) WHERE status='PAID'`
- **Per-dossier amounts**: `SUM(payment_allocations.allocated_amount)`
- **Invariant**: `SUM(allocations) <= payment.amount` — enforced by
  `rpc_allocate_payment()`

---

## 13. Migration Principles

1. Migrations are **sequential**, numbered `00001_` through `00020_`.
2. Each migration is **idempotent** where possible (`IF NOT EXISTS`).
3. Migrations **never** reference other migration files.
4. **No down migrations** in production. Forward-fix only.
5. RLS policies are in their own migration (applied last).
6. Seed data is separate from schema migrations.
7. Functions/RPCs are in their own migration (can be re-run).
