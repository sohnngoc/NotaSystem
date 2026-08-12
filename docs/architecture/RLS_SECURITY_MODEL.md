# NotaSys v2 — RLS & Security Model

> Complete Row-Level Security policy matrix, helper functions,
> SECURITY DEFINER hardening, and permission catalog.

---

## 1. Authentication Architecture

Supabase Auth provides:

- User registration and login (email/password)
- JWT issuance with `sub` = user UUID
- `auth.uid()` function available in RLS policies and SECURITY DEFINER functions

RBAC is **NOT** in JWT claims (claims become stale). Permission checks
happen against DB tables at request time.

---

## 2. Helper Functions

### 2.1 `fn_current_org_id()`

Returns the organization_id of the currently authenticated user.

```sql
CREATE OR REPLACE FUNCTION fn_current_org_id()
RETURNS uuid
LANGUAGE sql STABLE
SET search_path = public, pg_temp
AS $$
  SELECT organization_id FROM profiles WHERE id = auth.uid()
$$;
```

### 2.2 `fn_current_branch_id()`

Returns the home branch_id of the currently authenticated user (may be NULL).

```sql
CREATE OR REPLACE FUNCTION fn_current_org_branch_id()
RETURNS uuid
LANGUAGE sql STABLE
SET search_path = public, pg_temp
AS $$
  SELECT branch_id FROM profiles WHERE id = auth.uid()
$$;
```

### 2.3 `fn_has_permission(permission_code)`

```sql
CREATE OR REPLACE FUNCTION fn_has_permission(_permission_code text)
RETURNS boolean
LANGUAGE sql STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM user_roles ur
    JOIN role_permissions rp ON rp.role_id = ur.role_id
    JOIN permissions p ON p.id = rp.permission_id
    WHERE ur.user_id = auth.uid()
      AND p.code = _permission_code
  )
$$;
```

### 2.4 `fn_is_active_user()`

```sql
CREATE OR REPLACE FUNCTION fn_is_active_user()
RETURNS boolean
LANGUAGE sql STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND is_active = true
  )
$$;
```

---

## 3. RLS Policy Matrix

### 3.1 Policy Naming Convention

`{table}_{operation}_{scope}` — e.g., `dossiers_select_org`, `audit_logs_insert_only`

### 3.2 Core Pattern

Every tenant-scoped table gets this baseline:

```sql
ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;
ALTER TABLE {table} FORCE ROW LEVEL SECURITY;

-- SELECT: user sees rows in their org
CREATE POLICY "{table}_select_org" ON {table}
  FOR SELECT TO authenticated
  USING (organization_id = fn_current_org_id());

-- INSERT: user can only insert for their org
CREATE POLICY "{table}_insert_org" ON {table}
  FOR INSERT TO authenticated
  WITH CHECK (organization_id = fn_current_org_id());

-- UPDATE: user can only update within their org
CREATE POLICY "{table}_update_org" ON {table}
  FOR UPDATE TO authenticated
  USING (organization_id = fn_current_org_id())
  WITH CHECK (organization_id = fn_current_org_id());

-- DELETE: blocked by default (most tables)
-- Only tables in §8.3 of DATABASE_ARCHITECTURE.md get DELETE policies
```

### 3.3 Full Policy Matrix

#### Identity & Access Tables

| Table              | SELECT             | INSERT                    | UPDATE                          | DELETE        | Notes                               |
| ------------------ | ------------------ | ------------------------- | ------------------------------- | ------------- | ----------------------------------- |
| `organizations`    | Own org only       | BLOCKED (admin-only seed) | Own org only + `admin.org` perm | BLOCKED       |                                     |
| `branches`         | Own org            | Own org + `admin.branch`  | Own org + `admin.branch`        | BLOCKED       |                                     |
| `profiles`         | Own org            | Via auth trigger          | Own profile OR `admin.users`    | BLOCKED       | Self-edit limited to display fields |
| `roles`            | Own org            | Own org + `admin.roles`   | Own org + `admin.roles`         | BLOCKED       |                                     |
| `permissions`      | All (global)       | BLOCKED (seed only)       | BLOCKED                         | BLOCKED       |                                     |
| `user_roles`       | Own org (via join) | `admin.users`             | BLOCKED (delete + re-add)       | `admin.users` |                                     |
| `role_permissions` | Own org (via join) | `admin.roles`             | BLOCKED                         | `admin.roles` |                                     |

#### Master Data Tables

| Table                      | SELECT  | INSERT              | UPDATE              | DELETE  | Notes                     |
| -------------------------- | ------- | ------------------- | ------------------- | ------- | ------------------------- |
| `service_types`            | Own org | `admin.master_data` | `admin.master_data` | BLOCKED | Soft delete via is_active |
| `contract_types`           | Own org | `admin.master_data` | `admin.master_data` | BLOCKED |                           |
| `party_roles`              | Own org | `admin.master_data` | `admin.master_data` | BLOCKED |                           |
| `document_requirements`    | Own org | `admin.master_data` | `admin.master_data` | BLOCKED |                           |
| `fee_catalog`              | Own org | `admin.master_data` | `admin.master_data` | BLOCKED |                           |
| `number_sequences`         | Own org | `admin.numbering`   | `admin.numbering`   | BLOCKED |                           |
| `expense_categories`       | Own org | `admin.master_data` | `admin.master_data` | BLOCKED |                           |
| `financial_accounts`       | Own org | `admin.finance`     | `admin.finance`     | BLOCKED |                           |
| `financial_counterparties` | Own org | `admin.finance`     | `admin.finance`     | BLOCKED |                           |
| `witness_clause_templates` | Own org | `admin.templates`   | `admin.templates`   | BLOCKED |                           |

#### Business Data Tables

| Table                | SELECT                 | INSERT            | UPDATE          | DELETE                              |
| -------------------- | ---------------------- | ----------------- | --------------- | ----------------------------------- |
| `customers`          | Own org                | `customer.create` | `customer.edit` | BLOCKED                             |
| `customer_documents` | Own org (via customer) | `customer.edit`   | `customer.edit` | `customer.edit` (if not referenced) |
| `assets`             | Own org                | `asset.create`    | `asset.edit`    | BLOCKED                             |
| `land_assets`        | Own org (via asset)    | `asset.create`    | `asset.edit`    | BLOCKED                             |
| `vehicle_assets`     | Own org (via asset)    | `asset.create`    | `asset.edit`    | BLOCKED                             |

#### Dossier Tables

| Table                        | SELECT                | INSERT               | UPDATE                      | DELETE                             |
| ---------------------------- | --------------------- | -------------------- | --------------------------- | ---------------------------------- |
| `dossiers`                   | Own org               | `dossier.create`     | See §3.4                    | BLOCKED                            |
| `dossier_parties`            | Own org (via dossier) | `dossier.edit`       | `dossier.edit`              | `dossier.edit` (pre-issue only)    |
| `dossier_assets`             | Own org (via dossier) | `dossier.edit`       | `dossier.edit`              | `dossier.edit` (pre-issue only)    |
| `dossier_document_checklist` | Own org (via dossier) | `dossier.edit`       | `dossier.edit`              | BLOCKED                            |
| `dossier_contracts`          | Own org (via dossier) | `dossier.edit`       | `dossier.edit` (pre-SIGNED) | BLOCKED                            |
| `dossier_fee_items`          | Own org (via dossier) | `payment.fee_manage` | `payment.fee_manage`        | `payment.fee_manage` (pre-payment) |
| `dossier_step_history`       | Own org (via dossier) | Via RPC only         | BLOCKED                     | BLOCKED                            |
| `tasks`                      | Own org (via dossier) | `dossier.edit`       | Owner or `dossier.edit`     | DRAFT only                         |
| `comments`                   | Own org (via dossier) | Authenticated        | Author only                 | Author only (within window)        |

#### Numbering Tables

| Table            | SELECT                 | INSERT                        | UPDATE                                       | DELETE  |
| ---------------- | ---------------------- | ----------------------------- | -------------------------------------------- | ------- |
| `issued_numbers` | Own org (via sequence) | Via `rpc_issue_number()` only | Via `rpc_void_number()` only (status change) | BLOCKED |

#### Finance Tables

| Table                 | SELECT                           | INSERT                  | UPDATE                              | DELETE  |
| --------------------- | -------------------------------- | ----------------------- | ----------------------------------- | ------- |
| `payments`            | Own org                          | `payment.create`        | `payment.void` (status only)        | BLOCKED |
| `payment_allocations` | Own org (via payment)            | `payment.allocate`      | BLOCKED                             | BLOCKED |
| `expenses`            | Own org + `finance.expense_view` | `finance.expense_write` | `finance.expense_write` (pre-close) | BLOCKED |
| `period_closings`     | Own org + `report.period_view`   | `report.period_close`   | `report.period_reopen`              | BLOCKED |

#### Files & Audit

| Table            | SELECT                    | INSERT                       | UPDATE                       | DELETE                           |
| ---------------- | ------------------------- | ---------------------------- | ---------------------------- | -------------------------------- |
| `files`          | Own org                   | `file.upload`                | BLOCKED (immutable)          | BLOCKED                          |
| `audit_logs`     | Own org + `audit.read`    | INSERT only (app + triggers) | **BLOCKED FOR ALL**          | **BLOCKED FOR ALL**              |
| `report_exports` | Own org + `report.export` | `report.export`              | System only (status updates) | BLOCKED                          |
| `appointments`   | Own org                   | `intake.create`              | `intake.edit`                | `intake.cancel` (SCHEDULED only) |
| `notifications`  | Recipient only            | System                       | Recipient (mark read)        | BLOCKED                          |

### 3.4 Dossier UPDATE Restrictions

Dossier updates are split into categories:

```sql
-- General field updates (parties, assets, notes, etc.)
CREATE POLICY "dossiers_update_fields" ON dossiers
  FOR UPDATE TO authenticated
  USING (
    organization_id = fn_current_org_id()
    AND fn_has_permission('dossier.edit')
  )
  WITH CHECK (
    organization_id = fn_current_org_id()
    -- status column update is blocked here; only via RPC
  );
```

**CRITICAL**: The `status` column on `dossiers` must ONLY be modified by
`rpc_transition_dossier()`. The RLS UPDATE policy on dossiers should
ideally not allow status changes directly. This is enforced by:

1. Application code never writes `status` directly.
2. `rpc_transition_dossier()` runs as SECURITY DEFINER (bypasses RLS).
3. The audit trigger catches any direct status mutation as defense-in-depth.

---

## 4. Permission Catalog

### 4.1 Permission Codes

| Module        | Code                      | Description                                                   |
| ------------- | ------------------------- | ------------------------------------------------------------- |
| **dossier**   | `dossier.create`          | Create new dossiers                                           |
|               | `dossier.view`            | View dossier list and details                                 |
|               | `dossier.edit`            | Edit dossier data (parties, assets, checklist, etc.)          |
|               | `dossier.assign`          | Assign owner/notary                                           |
|               | `dossier.transition`      | Perform workflow transitions (general)                        |
|               | `dossier.approve`         | Transition to READY_FOR_REVIEW → WAITING_SIGN                 |
|               | `dossier.sign`            | Transition WAITING_SIGN → SIGNED (CCV only)                   |
|               | `dossier.cancel`          | Cancel a dossier                                              |
|               | `dossier.reopen`          | Reopen COMPLETED dossier                                      |
| **numbering** | `number.issue`            | Issue a legal number                                          |
|               | `number.void`             | Void an issued number                                         |
|               | `number.correct`          | Issue a correction number                                     |
| **payment**   | `payment.view`            | View payment records                                          |
|               | `payment.create`          | Record a payment                                              |
|               | `payment.allocate`        | Allocate payment to dossiers                                  |
|               | `payment.void`            | Void a payment                                                |
|               | `payment.fee_manage`      | Add/edit/remove fee items on dossiers                         |
| **finance**   | `finance.expense_view`    | View expenses                                                 |
|               | `finance.expense_write`   | Create/edit expenses                                          |
|               | `finance.expense_void`    | Void an expense                                               |
|               | `finance.account_manage`  | Manage financial accounts                                     |
| **report**    | `report.view_operational` | View operational reports (transaction register, productivity) |
|               | `report.view_finance`     | View financial reports (income-expense, cash balance)         |
|               | `report.view_legal_pii`   | View legal register with unmasked PII                         |
|               | `report.export`           | Export reports to XLSX/PDF                                    |
|               | `report.period_close`     | Close a reporting period                                      |
|               | `report.period_reopen`    | Reopen a closed period                                        |
| **file**      | `file.upload`             | Upload files                                                  |
|               | `file.download`           | Download files                                                |
|               | `archive.manage`          | Update archive status                                         |
| **customer**  | `customer.create`         | Create customers                                              |
|               | `customer.edit`           | Edit customer data                                            |
|               | `customer.view_pii`       | View unmasked PII (CCCD, DOB)                                 |
| **asset**     | `asset.create`            | Create assets                                                 |
|               | `asset.edit`              | Edit asset data                                               |
| **intake**    | `intake.create`           | Create appointments                                           |
|               | `intake.edit`             | Manage intake queue                                           |
| **admin**     | `admin.users`             | Manage users and role assignments                             |
|               | `admin.roles`             | Manage roles and permissions                                  |
|               | `admin.master_data`       | Manage master data tables                                     |
|               | `admin.templates`         | Manage contract/witness templates                             |
|               | `admin.numbering`         | Manage number sequences                                       |
|               | `admin.org`               | Manage organization settings                                  |
|               | `admin.branch`            | Manage branches                                               |
|               | `admin.finance`           | Manage financial accounts/counterparties                      |
| **audit**     | `audit.read`              | Read audit logs                                               |
|               | `audit.read_pii`          | Read audit logs with unredacted PII                           |

### 4.2 Default Role → Permission Mapping

| Permission                | ADMIN | MANAGER | NOTARY_STAFF (NV) | NOTARY (CCV) | CASHIER | ARCHIVE | RECEPTIONIST |
| ------------------------- | ----- | ------- | ----------------- | ------------ | ------- | ------- | ------------ |
| `dossier.create`          | ✓     | ✓       | ✓                 |              |         |         | ✓            |
| `dossier.view`            | ✓     | ✓       | ✓                 | ✓            | ✓†      | ✓†      | ✓            |
| `dossier.edit`            | ✓     | ✓       | ✓                 |              |         |         |              |
| `dossier.assign`          | ✓     | ✓       |                   |              |         |         |              |
| `dossier.transition`      | ✓     | ✓       | ✓                 | ✓            |         |         |              |
| `dossier.approve`         | ✓     | ✓       |                   | ✓            |         |         |              |
| `dossier.sign`            |       |         |                   | ✓            |         |         |              |
| `dossier.cancel`          | ✓     | ✓       |                   |              |         |         |              |
| `dossier.reopen`          | ✓     | ✓       |                   |              |         |         |              |
| `number.issue`            | ✓     | ✓       | ✓                 |              |         |         |              |
| `number.void`             | ✓     | ✓       |                   |              |         |         |              |
| `number.correct`          | ✓     | ✓       |                   |              |         |         |              |
| `payment.view`            | ✓     | ✓       | ✓                 |              | ✓       |         | ✓            |
| `payment.create`          | ✓     | ✓       |                   |              | ✓       |         | ✓            |
| `payment.allocate`        | ✓     | ✓       |                   |              | ✓       |         |              |
| `payment.void`            | ✓     | ✓       |                   |              |         |         |              |
| `payment.fee_manage`      | ✓     | ✓       | ✓                 |              | ✓       |         |              |
| `finance.expense_view`    | ✓     | ✓       |                   |              | ✓       |         |              |
| `finance.expense_write`   | ✓     | ✓       |                   |              |         |         |              |
| `finance.expense_void`    | ✓     | ✓       |                   |              |         |         |              |
| `report.view_operational` | ✓     | ✓       | ✓                 | ✓            |         |         |              |
| `report.view_finance`     | ✓     | ✓       |                   |              | ✓       |         |              |
| `report.view_legal_pii`   | ✓     | ✓       |                   |              |         |         |              |
| `report.export`           | ✓     | ✓       |                   |              |         |         |              |
| `report.period_close`     | ✓     | ✓       |                   |              |         |         |              |
| `report.period_reopen`    | ✓     |         |                   |              |         |         |              |
| `file.upload`             | ✓     | ✓       | ✓                 |              |         | ✓       | ✓            |
| `file.download`           | ✓     | ✓       | ✓                 | ✓            |         | ✓       |              |
| `archive.manage`          | ✓     | ✓       |                   |              |         | ✓       |              |
| `customer.create`         | ✓     | ✓       | ✓                 |              |         |         | ✓            |
| `customer.edit`           | ✓     | ✓       | ✓                 |              |         |         |              |
| `customer.view_pii`       | ✓     | ✓       | ✓                 | ✓            |         |         |              |
| `asset.create`            | ✓     | ✓       | ✓                 |              |         |         |              |
| `asset.edit`              | ✓     | ✓       | ✓                 |              |         |         |              |
| `intake.create`           | ✓     | ✓       | ✓                 |              |         |         | ✓            |
| `intake.edit`             | ✓     | ✓       | ✓                 |              |         |         | ✓            |
| `admin.*`                 | ✓     |         |                   |              |         |         |              |
| `audit.read`              | ✓     | ✓       |                   |              |         |         |              |
| `audit.read_pii`          | ✓     |         |                   |              |         |         |              |

`†` = limited view (payment-related fields only for CASHIER; archive-related only for ARCHIVE). Enforced at application layer, not RLS.

**Note**: This mapping addresses OQ-003. The granularity is designed so that
the client can reassign permissions without code changes. If the client wants
NV to issue numbers, add `number.issue` to the NV role — no code change needed.

---

## 5. SECURITY DEFINER Functions

### 5.1 Which Functions and Why

| Function                    | SECURITY DEFINER? | Reason                                                                                                                                                |
| --------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rpc_issue_number()`        | YES               | Needs `SELECT FOR UPDATE` on `number_sequences` + cross-table insert in `issued_numbers` + update `dossiers`. RLS would block cross-table operations. |
| `rpc_transition_dossier()`  | YES               | Must update `dossiers.status` (which direct RLS UPDATE policy should not allow for status field) + insert `dossier_step_history` + update `tasks`.    |
| `rpc_allocate_payment()`    | YES               | Must validate allocation sum across multiple rows + update `dossiers.payment_status` for multiple dossiers.                                           |
| `rpc_void_payment()`        | YES               | Must void allocations + recalculate payment_status on affected dossiers.                                                                              |
| `rpc_close_period()`        | YES               | Must insert period_closing + compute summary snapshot from multiple tables.                                                                           |
| `rpc_create_dossier()`      | OPTIONAL          | Could be application-managed TX. SECURITY DEFINER if checklist auto-population requires cross-table reads within single TX.                           |
| `fn_current_org_id()`       | NO                | Read-only helper, runs as invoker.                                                                                                                    |
| `fn_has_permission()`       | NO                | Read-only helper, runs as invoker.                                                                                                                    |
| `fn_normalize_vietnamese()` | NO                | Pure function, no security impact.                                                                                                                    |
| `fn_set_updated_at()`       | NO                | Trigger, runs in context of the modifying operation.                                                                                                  |
| `fn_audit_trigger()`        | YES               | Must INSERT into `audit_logs` regardless of the calling user's direct permissions on that table.                                                      |

### 5.2 Hardening Checklist for Every SECURITY DEFINER Function

- [ ] `SET search_path = public, pg_temp`
- [ ] Resolves `auth.uid()` to `_org_id` inside the function
- [ ] All queries filter by resolved `_org_id`
- [ ] Permission check via `fn_has_permission()` inside the function
- [ ] `REVOKE ALL ON FUNCTION ... FROM PUBLIC`
- [ ] `GRANT EXECUTE ON FUNCTION ... TO authenticated`
- [ ] No dynamic SQL without parameterized queries
- [ ] Raises specific error codes for known failure cases
- [ ] Returns a typed result (not raw table data)

---

## 6. Storage Security

### 6.1 Bucket Policy

Private bucket: `notasys-files`

```sql
-- Storage policy: only authenticated users can access their org's files
CREATE POLICY "files_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'notasys-files'
    AND (storage.foldername(name))[1] = fn_current_org_id()::text
  );

CREATE POLICY "files_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'notasys-files'
    AND (storage.foldername(name))[1] = fn_current_org_id()::text
  );
```

### 6.2 Signed URL Strategy

- All file downloads use short-lived signed URLs (15 minutes).
- Signed URLs are generated server-side in API routes.
- The browser never directly accesses storage without a signed URL.

---

## 7. RLS Bypass Risks

### 7.1 Service Role Key

The Supabase service role key bypasses ALL RLS policies. Rules:

- NEVER in browser code or `NEXT_PUBLIC_*` environment variables.
- Used ONLY in server-side API routes (`src/lib/supabase/admin.ts`).
- Used for: seed scripts, migration scripts, system-level operations.
- Every use is audited.

### 7.2 SECURITY DEFINER Bypass

SECURITY DEFINER functions run with the function owner's permissions
(typically `postgres`), bypassing RLS. Mitigations:

- Every function manually checks `organization_id` against `fn_current_org_id()`.
- Every function checks permissions via `fn_has_permission()`.
- Functions never accept `organization_id` as a trusted input parameter.

### 7.3 Direct Database Access

Supabase dashboard allows direct SQL. Mitigations:

- Production dashboard access restricted to admin users.
- All dashboard queries are logged by Supabase.
- Critical table audit triggers fire regardless of RLS bypass.
