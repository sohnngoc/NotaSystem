# NotaSys v2 — Database Schema Catalog

> Complete table-by-table specification. P0-S2 uses this to write migrations.

---

## 1. Identity & Tenancy

### 1.1 `organizations`

| Aspect           | Detail                                                             |
| ---------------- | ------------------------------------------------------------------ |
| **Purpose**      | Root tenant entity. All business data belongs to one organization. |
| **PK**           | `id uuid DEFAULT gen_random_uuid()`                                |
| **Org scope**    | Self (this IS the org)                                             |
| **Branch scope** | N/A                                                                |

| Column       | Type        | Null | Default             | Constraint | Description                                                 |
| ------------ | ----------- | ---- | ------------------- | ---------- | ----------------------------------------------------------- |
| `id`         | uuid        | NO   | `gen_random_uuid()` | PK         |                                                             |
| `name`       | text        | NO   |                     |            | Legal name of the notary office                             |
| `short_name` | text        | YES  |                     |            | Display abbreviation                                        |
| `settings`   | jsonb       | NO   | `'{}'`              |            | Org-level configuration (multi-branch toggle, locale, etc.) |
| `is_active`  | boolean     | NO   | `true`              |            |                                                             |
| `created_at` | timestamptz | NO   | `now()`             |            |                                                             |
| `updated_at` | timestamptz | NO   | `now()`             |            |                                                             |

**Indexes**: None beyond PK (few rows).
**Deletion**: FORBIDDEN. Set `is_active = false`.
**Audit**: INSERT/UPDATE logged.

---

### 1.2 `branches`

| Aspect      | Detail                                            |
| ----------- | ------------------------------------------------- |
| **Purpose** | Physical office locations within an organization. |
| **PK**      | `id uuid`                                         |
| **FK**      | `organization_id → organizations(id)`             |
| **Unique**  | `(organization_id, code)`                         |

| Column            | Type        | Null | Default             | Constraint         |
| ----------------- | ----------- | ---- | ------------------- | ------------------ |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                 |
| `organization_id` | uuid        | NO   |                     | FK → organizations |
| `code`            | text        | NO   |                     | UNIQUE with org    |
| `name`            | text        | NO   |                     |                    |
| `address`         | text        | YES  |                     |                    |
| `phone`           | text        | YES  |                     |                    |
| `is_active`       | boolean     | NO   | `true`              |                    |
| `created_at`      | timestamptz | NO   | `now()`             |                    |
| `updated_at`      | timestamptz | NO   | `now()`             |                    |

**Deletion**: Soft (is_active). Never hard-delete if referenced by dossiers.

---

### 1.3 `profiles`

| Aspect      | Detail                                                         |
| ----------- | -------------------------------------------------------------- |
| **Purpose** | Application user profile, linked 1:1 to Supabase `auth.users`. |
| **PK**      | `id uuid` — matches `auth.users.id` (NOT auto-generated)       |
| **FK**      | `organization_id → organizations`, `branch_id → branches`      |

| Column               | Type        | Null | Default | Constraint                                        |
| -------------------- | ----------- | ---- | ------- | ------------------------------------------------- |
| `id`                 | uuid        | NO   |         | PK (= auth.users.id)                              |
| `organization_id`    | uuid        | NO   |         | FK → organizations                                |
| `branch_id`          | uuid        | YES  |         | FK → branches                                     |
| `full_name`          | text        | NO   |         |                                                   |
| `display_short_code` | text        | YES  |         | Short code for reports (e.g., "Thư", "L", "Thảo") |
| `staff_code`         | text        | YES  |         | Internal staff ID                                 |
| `email`              | text        | YES  |         |                                                   |
| `phone`              | text        | YES  |         |                                                   |
| `is_active`          | boolean     | NO   | `true`  |                                                   |
| `created_at`         | timestamptz | NO   | `now()` |                                                   |
| `updated_at`         | timestamptz | NO   | `now()` |                                                   |

**Indexes**: `(organization_id, staff_code) WHERE staff_code IS NOT NULL`, `(organization_id, is_active)`
**Deletion**: Soft. Never hard-delete referenced profiles.

---

### 1.4 `roles`

| Column            | Type        | Null | Default             | Constraint         |
| ----------------- | ----------- | ---- | ------------------- | ------------------ |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                 |
| `organization_id` | uuid        | NO   |                     | FK → organizations |
| `code`            | text        | NO   |                     | UNIQUE(org, code)  |
| `name`            | text        | NO   |                     |                    |
| `description`     | text        | YES  |                     |                    |
| `is_active`       | boolean     | NO   | `true`              |                    |
| `created_at`      | timestamptz | NO   | `now()`             |                    |

---

### 1.5 `permissions`

| Column        | Type | Null | Default             | Constraint                                              |
| ------------- | ---- | ---- | ------------------- | ------------------------------------------------------- |
| `id`          | uuid | NO   | `gen_random_uuid()` | PK                                                      |
| `code`        | text | NO   |                     | UNIQUE (global)                                         |
| `name`        | text | NO   |                     |                                                         |
| `module`      | text | NO   |                     | Grouping: `dossier`, `payment`, `report`, `admin`, etc. |
| `description` | text | YES  |                     |                                                         |

**Org scope**: NONE. Permissions are global definitions.
**Seed**: Populated from predefined permission catalog. Not org-configurable.

---

### 1.6 `user_roles`

| Column        | Type        | Null | Constraint             |
| ------------- | ----------- | ---- | ---------------------- |
| `user_id`     | uuid        | NO   | FK → profiles, PK part |
| `role_id`     | uuid        | NO   | FK → roles, PK part    |
| `assigned_at` | timestamptz | NO   | DEFAULT now()          |
| `assigned_by` | uuid        | YES  | FK → profiles          |

**PK**: `(user_id, role_id)`
**Audit**: Assignment/removal logged.

---

### 1.7 `role_permissions`

| Column          | Type | Null | Constraint                |
| --------------- | ---- | ---- | ------------------------- |
| `role_id`       | uuid | NO   | FK → roles, PK part       |
| `permission_id` | uuid | NO   | FK → permissions, PK part |

**PK**: `(role_id, permission_id)`

---

## 2. Master Data

### 2.1 `service_types`

| Column            | Type        | Null | Default             | Constraint                                                        |
| ----------------- | ----------- | ---- | ------------------- | ----------------------------------------------------------------- |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                                                                |
| `organization_id` | uuid        | NO   |                     | FK → organizations                                                |
| `code`            | text        | NO   |                     | UNIQUE(org, code)                                                 |
| `name`            | text        | NO   |                     |                                                                   |
| `category`        | text        | NO   |                     | CHECK: `NOTARY`, `CERTIFICATION`, `CERTIFIED_COPY`, `TRANSLATION` |
| `is_fast_service` | boolean     | NO   | `false`             | Derived from category but stored for query convenience            |
| `sort_order`      | int         | NO   | `0`                 |                                                                   |
| `is_active`       | boolean     | NO   | `true`              |                                                                   |
| `created_at`      | timestamptz | NO   | `now()`             |                                                                   |

---

### 2.2 `contract_types`

| Column            | Type        | Null | Default             | Constraint                                                 |
| ----------------- | ----------- | ---- | ------------------- | ---------------------------------------------------------- |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                                                         |
| `organization_id` | uuid        | NO   |                     | FK → organizations                                         |
| `code`            | text        | NO   |                     | UNIQUE(org, code)                                          |
| `name`            | text        | NO   |                     | e.g., "Hợp đồng mua bán", "Giấy ủy quyền"                  |
| `short_name`      | text        | YES  |                     | Abbreviated for reports: "HĐ MUA BÁN XE"                   |
| `requires_asset`  | boolean     | NO   | `false`             | Whether asset tab is mandatory                             |
| `data_source`     | text        | YES  |                     | Origin: `LEGACY_REPORT`, `ADMIN_CREATED`, `SYSTEM_DEFAULT` |
| `is_verified`     | boolean     | NO   | `false`             | Has this type been confirmed by business owner?            |
| `sort_order`      | int         | NO   | `0`                 |                                                            |
| `is_active`       | boolean     | NO   | `true`              |                                                            |
| `created_at`      | timestamptz | NO   | `now()`             |                                                            |

---

### 2.3 `party_roles`

| Column            | Type    | Null | Default             | Constraint                                               |
| ----------------- | ------- | ---- | ------------------- | -------------------------------------------------------- |
| `id`              | uuid    | NO   | `gen_random_uuid()` | PK                                                       |
| `organization_id` | uuid    | NO   |                     | FK → organizations                                       |
| `code`            | text    | NO   |                     | UNIQUE(org, code)                                        |
| `name`            | text    | NO   |                     | e.g., "Bên bán", "Bên mua", "Người ủy quyền", "Đại diện" |
| `is_active`       | boolean | NO   | `true`              |                                                          |

---

### 2.4 `document_requirements`

| Column             | Type    | Null | Default             | Constraint                       |
| ------------------ | ------- | ---- | ------------------- | -------------------------------- |
| `id`               | uuid    | NO   | `gen_random_uuid()` | PK                               |
| `organization_id`  | uuid    | NO   |                     | FK → organizations               |
| `service_type_id`  | uuid    | YES  |                     | FK → service_types (null = all)  |
| `contract_type_id` | uuid    | YES  |                     | FK → contract_types (null = all) |
| `code`             | text    | NO   |                     |                                  |
| `name`             | text    | NO   |                     | e.g., "CCCD/CMND", "Sổ hộ khẩu"  |
| `description`      | text    | YES  |                     |                                  |
| `is_required`      | boolean | NO   | `true`              |                                  |
| `sort_order`       | int     | NO   | `0`                 |                                  |
| `is_active`        | boolean | NO   | `true`              |                                  |

**Logic**: Requirements are matched to dossiers by `(service_type_id, contract_type_id)`. NULL in either dimension means "applies to all".

---

### 2.5 `fee_catalog`

| Column            | Type          | Null | Default             | Constraint                                |
| ----------------- | ------------- | ---- | ------------------- | ----------------------------------------- |
| `id`              | uuid          | NO   | `gen_random_uuid()` | PK                                        |
| `organization_id` | uuid          | NO   |                     | FK → organizations                        |
| `code`            | text          | NO   |                     | UNIQUE(org, code)                         |
| `name`            | text          | NO   |                     | e.g., "Phí công chứng", "Phí dịch vụ"     |
| `fee_type`        | text          | NO   | `'OTHER'`           | CHECK: configurable categories — see note |
| `default_amount`  | numeric(18,2) | YES  |                     | Suggested amount; staff can override      |
| `is_active`       | boolean       | NO   | `true`              |                                           |
| `created_at`      | timestamptz   | NO   | `now()`             |                                           |

**Note on `fee_type`**: Fee categories are configuration-driven. Initial CHECK values: `SERVICE`, `GOVERNMENT`, `OTHER`. The exact meaning of the two money columns in the legal register (OQ-007) is **UNCONFIRMED**. `fee_type` provides the grouping mechanism; the business must confirm which categories map to which column. Until confirmed, the legal register view uses `fee_type` as a generic grouping key, not as a confirmed semantic mapping.

---

## 3. Customers & Assets

### 3.1 `customers`

| Column              | Type        | Null | Default             | Constraint                          |
| ------------------- | ----------- | ---- | ------------------- | ----------------------------------- |
| `id`                | uuid        | NO   | `gen_random_uuid()` | PK                                  |
| `organization_id`   | uuid        | NO   |                     | FK → organizations                  |
| `customer_type`     | text        | NO   | `'INDIVIDUAL'`      | CHECK: `INDIVIDUAL`, `ORGANIZATION` |
| `full_name`         | text        | NO   |                     |                                     |
| `date_of_birth`     | date        | YES  |                     |                                     |
| `gender`            | text        | YES  |                     |                                     |
| `address`           | text        | YES  |                     |                                     |
| `phone`             | text        | YES  |                     |                                     |
| `email`             | text        | YES  |                     |                                     |
| `search_normalized` | text        | YES  |                     | Auto-populated by trigger           |
| `note`              | text        | YES  |                     |                                     |
| `created_by`        | uuid        | YES  |                     | FK → profiles                       |
| `created_at`        | timestamptz | NO   | `now()`             |                                     |
| `updated_at`        | timestamptz | NO   | `now()`             |                                     |
| `updated_by`        | uuid        | YES  |                     | FK → profiles                       |

**Indexes**:

- `gin(search_normalized gin_trgm_ops)` — fuzzy Vietnamese name search
- `btree(organization_id, phone) WHERE phone IS NOT NULL`
- `btree(organization_id)` — org filter

**Deletion**: NEVER hard-delete if referenced by `dossier_parties`.
**Branch scope**: None. Customers are org-wide.

---

### 3.2 `customer_documents`

| Column          | Type        | Null | Default             | Constraint                                                 |
| --------------- | ----------- | ---- | ------------------- | ---------------------------------------------------------- |
| `id`            | uuid        | NO   | `gen_random_uuid()` | PK                                                         |
| `customer_id`   | uuid        | NO   |                     | FK → customers                                             |
| `document_type` | text        | NO   |                     | CHECK: `CCCD`, `CMND`, `PASSPORT`, `BUSINESS_REG`, `OTHER` |
| `document_no`   | text        | NO   |                     |                                                            |
| `issued_date`   | date        | YES  |                     |                                                            |
| `issued_by`     | text        | YES  |                     | Issuing authority                                          |
| `expiry_date`   | date        | YES  |                     |                                                            |
| `is_primary`    | boolean     | NO   | `false`             |                                                            |
| `created_at`    | timestamptz | NO   | `now()`             |                                                            |

**Indexes**:

- `btree(customer_id)`
- `btree(document_no)` — for dedup warning lookup

**Unique**: No hard unique on `document_no` (per OQ-001 assumption: warn, not block on duplicate CCCD).

---

### 3.3 `assets`

| Column            | Type        | Null | Default             | Constraint                              |
| ----------------- | ----------- | ---- | ------------------- | --------------------------------------- |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                                      |
| `organization_id` | uuid        | NO   |                     | FK → organizations                      |
| `asset_type`      | text        | NO   |                     | CHECK: `LAND_HOUSE`, `VEHICLE`, `OTHER` |
| `display_name`    | text        | NO   |                     | Human-readable summary                  |
| `search_text`     | text        | YES  |                     | Derived normalized search field         |
| `metadata`        | jsonb       | NO   | `'{}'`              | For `OTHER` type extensible fields      |
| `created_by`      | uuid        | YES  |                     | FK → profiles                           |
| `created_at`      | timestamptz | NO   | `now()`             |                                         |
| `updated_at`      | timestamptz | NO   | `now()`             |                                         |
| `updated_by`      | uuid        | YES  |                     | FK → profiles                           |

**Indexes**: `gin(search_text gin_trgm_ops)`

---

### 3.4 `land_assets`

| Column                | Type | Null | Default | Constraint          |
| --------------------- | ---- | ---- | ------- | ------------------- |
| `asset_id`            | uuid | NO   |         | PK, FK → assets(id) |
| `certificate_no`      | text | YES  |         | Số giấy chứng nhận  |
| `certificate_book_no` | text | YES  |         | Số vào sổ cấp GCN   |
| `parcel_no`           | text | YES  |         | Thửa đất số         |
| `map_sheet_no`        | text | YES  |         | Tờ bản đồ số        |
| `land_area`           | text | YES  |         | Diện tích           |
| `address`             | text | YES  |         | Địa chỉ             |
| `land_use_purpose`    | text | YES  |         | Mục đích sử dụng    |
| `land_use_term`       | text | YES  |         | Thời hạn sử dụng    |
| `issued_by`           | text | YES  |         | Cơ quan cấp         |
| `issued_date`         | date | YES  |         | Ngày cấp            |

**Indexes**: `btree(certificate_no)`, `btree(parcel_no, map_sheet_no)`

---

### 3.5 `vehicle_assets`

| Column            | Type | Null | Default | Constraint          |
| ----------------- | ---- | ---- | ------- | ------------------- |
| `asset_id`        | uuid | NO   |         | PK, FK → assets(id) |
| `license_plate`   | text | YES  |         | Biển số             |
| `chassis_no`      | text | YES  |         | Số khung            |
| `engine_no`       | text | YES  |         | Số máy              |
| `vehicle_type`    | text | YES  |         | Loại xe             |
| `brand`           | text | YES  |         | Nhãn hiệu           |
| `model_year`      | int  | YES  |         | Năm sản xuất        |
| `color`           | text | YES  |         | Màu                 |
| `registration_no` | text | YES  |         | Số đăng ký          |

**Indexes**: `btree(license_plate)`, `btree(chassis_no)`, `btree(engine_no)`

---

## 4. Dossier & Workflow

### 4.1 `dossiers`

This is the central table of the system.

| Column              | Type        | Null | Default             | Constraint                                                        |
| ------------------- | ----------- | ---- | ------------------- | ----------------------------------------------------------------- |
| `id`                | uuid        | NO   | `gen_random_uuid()` | PK                                                                |
| `organization_id`   | uuid        | NO   |                     | FK → organizations                                                |
| `branch_id`         | uuid        | YES  |                     | FK → branches                                                     |
| `dossier_code`      | text        | NO   |                     | UNIQUE(org, code)                                                 |
| `service_type_id`   | uuid        | NO   |                     | FK → service_types                                                |
| `contract_type_id`  | uuid        | YES  |                     | FK → contract_types (null for fast services)                      |
| `status`            | text        | NO   |                     | CHECK: see §4.1.1                                                 |
| `current_step_code` | text        | YES  |                     | Denormalized for dashboard queries                                |
| `next_action`       | text        | YES  |                     | Denormalized next action label                                    |
| `owner_id`          | uuid        | YES  |                     | FK → profiles (assigned NV)                                       |
| `notary_id`         | uuid        | YES  |                     | FK → profiles (assigned CCV)                                      |
| `received_at`       | timestamptz | NO   | `now()`             |                                                                   |
| `due_at`            | timestamptz | YES  |                     | SLA deadline                                                      |
| `issued_at`         | timestamptz | YES  |                     | When legal number was issued                                      |
| `completed_at`      | timestamptz | YES  |                     |                                                                   |
| `payment_status`    | text        | NO   | `'UNPAID'`          | CHECK: `UNPAID`, `PARTIAL`, `PAID`, `VOID`                        |
| `archive_status`    | text        | NO   | `'NOT_SCANNED'`     | CHECK: `NOT_SCANNED`, `SCANNED`, `ATTACHED`, `STORED`, `VERIFIED` |
| `report_note`       | text        | YES  |                     | Note column for register reports                                  |
| `created_by`        | uuid        | YES  |                     | FK → profiles                                                     |
| `updated_by`        | uuid        | YES  |                     | FK → profiles                                                     |
| `created_at`        | timestamptz | NO   | `now()`             |                                                                   |
| `updated_at`        | timestamptz | NO   | `now()`             |                                                                   |

> **Removed**: `verification_mark` — The handwritten ✓/V/X marks in legacy reports
> have unknown business meaning (OQ-005 UNRESOLVED). Do not add a dossier field
> for this until the business confirms what these marks represent.

#### 4.1.1 Status Check Constraint — FSM-Separated

Notary/contract dossier statuses and fast service statuses are **separate FSMs**.
The database enforces this separation using a conditional CHECK constraint
that references the service type's `is_fast_service` flag.

**Implementation**: Use a function-based CHECK constraint or a trigger-based
validation that ensures:

```sql
-- Option A: Conditional CHECK via lookup (preferred)
CONSTRAINT chk_dossier_status_fsm CHECK (
  CASE
    -- Notary/contract dossier FSM
    WHEN NOT (SELECT is_fast_service FROM service_types WHERE id = service_type_id)
    THEN status IN (
      'NEW', 'ENTERING', 'DRAFTING', 'WAITING_DOCUMENTS',
      'READY_FOR_REVIEW', 'WAITING_SIGN', 'SIGNED',
      'ISSUED', 'WAITING_ARCHIVE', 'COMPLETED',
      'CANCELLED', 'REOPENED'
    )
    -- Fast service FSM
    WHEN (SELECT is_fast_service FROM service_types WHERE id = service_type_id)
    THEN status IN (
      'RECEIVED', 'PROCESSING', 'WAITING_CUSTOMER',
      'READY', 'ISSUED', 'ARCHIVED', 'CANCELLED'
    )
  END
)
```

> **Note**: If subquery-based CHECK is not supported by PG, use a BEFORE INSERT/UPDATE
> trigger `fn_validate_dossier_status()` that performs the same conditional validation.
> The `rpc_transition_dossier()` function also validates transitions, but the trigger
> provides defense-in-depth against direct SQL mutations.

**Rationale**: A combined union CHECK would allow a notary dossier to be set
to `RECEIVED` or a fast service to be set to `WAITING_SIGN` — both illegal.
Separating the FSMs at the DB level prevents this class of bug entirely.

**Indexes**:

- `btree(organization_id, branch_id, status)` — dashboard/workflow board
- `btree(owner_id, status)` — my work queue
- `btree(notary_id, status)` — CCV workload
- `btree(received_at)` — date range filters
- `btree(organization_id, dossier_code)` — covered by unique constraint
- `btree(service_type_id)` — service type filter
- `btree(contract_type_id) WHERE contract_type_id IS NOT NULL` — contract filter
- `btree(due_at) WHERE status NOT IN ('COMPLETED','CANCELLED','ARCHIVED')` — overdue query

**Deletion**: FORBIDDEN after number issuance. Status → CANCELLED with reason.
**Audit**: Every INSERT and UPDATE logged (trigger + application).

---

### 4.2 `dossier_parties`

| Column          | Type        | Null | Default             | Constraint                                |
| --------------- | ----------- | ---- | ------------------- | ----------------------------------------- |
| `id`            | uuid        | NO   | `gen_random_uuid()` | PK                                        |
| `dossier_id`    | uuid        | NO   |                     | FK → dossiers                             |
| `customer_id`   | uuid        | NO   |                     | FK → customers                            |
| `party_role_id` | uuid        | NO   |                     | FK → party_roles                          |
| `sort_order`    | int         | NO   | `0`                 |                                           |
| `metadata`      | jsonb       | NO   | `'{}'`              | Extensible (representative details, etc.) |
| `created_at`    | timestamptz | NO   | `now()`             |                                           |

**Unique**: `(dossier_id, customer_id, party_role_id)` — same person can appear in different roles.
**Index**: `btree(dossier_id)`, `btree(customer_id)`

---

### 4.3 `dossier_assets`

| Column             | Type | Null | Constraint                              |
| ------------------ | ---- | ---- | --------------------------------------- |
| `dossier_id`       | uuid | NO   | FK → dossiers, PK part                  |
| `asset_id`         | uuid | NO   | FK → assets, PK part                    |
| `role_description` | text | YES  | Free text: role of asset in transaction |
| `sort_order`       | int  | NO   | DEFAULT 0                               |

**PK**: `(dossier_id, asset_id)`

---

### 4.4 `dossier_document_checklist`

| Column           | Type        | Null | Default             | Constraint                 |
| ---------------- | ----------- | ---- | ------------------- | -------------------------- |
| `id`             | uuid        | NO   | `gen_random_uuid()` | PK                         |
| `dossier_id`     | uuid        | NO   |                     | FK → dossiers              |
| `requirement_id` | uuid        | NO   |                     | FK → document_requirements |
| `received`       | boolean     | NO   | `false`             |                            |
| `verified`       | boolean     | NO   | `false`             |                            |
| `note`           | text        | YES  |                     |                            |
| `received_at`    | timestamptz | YES  |                     |                            |
| `verified_at`    | timestamptz | YES  |                     |                            |
| `verified_by`    | uuid        | YES  |                     | FK → profiles              |

**Unique**: `(dossier_id, requirement_id)`
**Index**: `btree(dossier_id)`

---

### 4.5 `dossier_step_history`

Append-only record of every workflow transition.

| Column        | Type        | Null | Default             | Constraint                       |
| ------------- | ----------- | ---- | ------------------- | -------------------------------- |
| `id`          | uuid        | NO   | `gen_random_uuid()` | PK                               |
| `dossier_id`  | uuid        | NO   |                     | FK → dossiers                    |
| `from_status` | text        | YES  |                     | NULL for initial creation        |
| `to_status`   | text        | NO   |                     |                                  |
| `actor_id`    | uuid        | YES  |                     | FK → profiles                    |
| `reason`      | text        | YES  |                     | Required for certain transitions |
| `metadata`    | jsonb       | NO   | `'{}'`              |                                  |
| `created_at`  | timestamptz | NO   | `now()`             |                                  |

**Index**: `btree(dossier_id, created_at)`
**Deletion**: NEVER. Append-only.

---

### 4.6 `tasks`

| Column         | Type        | Null | Default             | Constraint                                        |
| -------------- | ----------- | ---- | ------------------- | ------------------------------------------------- |
| `id`           | uuid        | NO   | `gen_random_uuid()` | PK                                                |
| `dossier_id`   | uuid        | NO   |                     | FK → dossiers                                     |
| `title`        | text        | NO   |                     |                                                   |
| `description`  | text        | YES  |                     |                                                   |
| `owner_id`     | uuid        | YES  |                     | FK → profiles                                     |
| `due_at`       | timestamptz | YES  |                     |                                                   |
| `blocker`      | text        | YES  |                     | Description of what's blocking                    |
| `status`       | text        | NO   | `'OPEN'`            | CHECK: `OPEN`, `IN_PROGRESS`, `DONE`, `CANCELLED` |
| `completed_at` | timestamptz | YES  |                     |                                                   |
| `created_by`   | uuid        | YES  |                     | FK → profiles                                     |
| `created_at`   | timestamptz | NO   | `now()`             |                                                   |
| `updated_at`   | timestamptz | NO   | `now()`             |                                                   |

**Index**: `btree(dossier_id, status)`, `btree(owner_id, status)`

---

### 4.7 `comments`

| Column       | Type        | Null | Default             | Constraint    |
| ------------ | ----------- | ---- | ------------------- | ------------- |
| `id`         | uuid        | NO   | `gen_random_uuid()` | PK            |
| `dossier_id` | uuid        | NO   |                     | FK → dossiers |
| `author_id`  | uuid        | NO   |                     | FK → profiles |
| `content`    | text        | NO   |                     |               |
| `created_at` | timestamptz | NO   | `now()`             |               |
| `updated_at` | timestamptz | NO   | `now()`             |               |

**Index**: `btree(dossier_id, created_at)`

---

## 5. Contracts & Templates

### 5.1 `contract_templates`

| Column             | Type        | Null | Default             | Constraint          |
| ------------------ | ----------- | ---- | ------------------- | ------------------- |
| `id`               | uuid        | NO   | `gen_random_uuid()` | PK                  |
| `organization_id`  | uuid        | NO   |                     | FK → organizations  |
| `contract_type_id` | uuid        | NO   |                     | FK → contract_types |
| `name`             | text        | NO   |                     |                     |
| `description`      | text        | YES  |                     |                     |
| `is_active`        | boolean     | NO   | `true`              |                     |
| `created_at`       | timestamptz | NO   | `now()`             |                     |
| `updated_at`       | timestamptz | NO   | `now()`             |                     |

---

### 5.2 `contract_template_versions`

| Column           | Type        | Null | Default             | Constraint                              |
| ---------------- | ----------- | ---- | ------------------- | --------------------------------------- |
| `id`             | uuid        | NO   | `gen_random_uuid()` | PK                                      |
| `template_id`    | uuid        | NO   |                     | FK → contract_templates                 |
| `version_number` | int         | NO   |                     |                                         |
| `content`        | jsonb       | NO   |                     | Template content (structured blocks)    |
| `status`         | text        | NO   | `'DRAFT'`           | CHECK: `DRAFT`, `PUBLISHED`, `ARCHIVED` |
| `published_at`   | timestamptz | YES  |                     |                                         |
| `published_by`   | uuid        | YES  |                     | FK → profiles                           |
| `created_at`     | timestamptz | NO   | `now()`             |                                         |

**Unique**: `(template_id, version_number)`
**Rule**: Once `status = 'PUBLISHED'`, the row is immutable.

---

### 5.3 `witness_clause_templates`

| Column            | Type        | Null | Default             | Constraint                      |
| ----------------- | ----------- | ---- | ------------------- | ------------------------------- |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                              |
| `organization_id` | uuid        | NO   |                     | FK → organizations              |
| `code`            | text        | NO   |                     | UNIQUE(org, code)               |
| `name`            | text        | NO   |                     |                                 |
| `content`         | text        | NO   |                     | Template text with placeholders |
| `version`         | int         | NO   | `1`                 |                                 |
| `is_active`       | boolean     | NO   | `true`              |                                 |
| `created_at`      | timestamptz | NO   | `now()`             |                                 |
| `updated_at`      | timestamptz | NO   | `now()`             |                                 |

---

### 5.4 `dossier_contracts`

| Column                    | Type        | Null | Default             | Constraint                         |
| ------------------------- | ----------- | ---- | ------------------- | ---------------------------------- |
| `id`                      | uuid        | NO   | `gen_random_uuid()` | PK                                 |
| `dossier_id`              | uuid        | NO   |                     | FK → dossiers                      |
| `template_version_id`     | uuid        | YES  |                     | FK → contract_template_versions    |
| `witness_clause_id`       | uuid        | YES  |                     | FK → witness_clause_templates      |
| `contract_content`        | jsonb       | NO   | `'{}'`              | Snapshot of rendered contract data |
| `witness_clause_snapshot` | text        | YES  |                     | Rendered witness clause text       |
| `sort_order`              | int         | NO   | `0`                 |                                    |
| `created_at`              | timestamptz | NO   | `now()`             |                                    |
| `updated_at`              | timestamptz | NO   | `now()`             |                                    |

**Unique**: `(dossier_id, sort_order)`
**Rule**: `template_version_id` is immutable after dossier reaches SIGNED status.

---

## 6. Numbering

### 6.1 `number_sequences`

| Column              | Type        | Null | Default             | Constraint                                                        |
| ------------------- | ----------- | ---- | ------------------- | ----------------------------------------------------------------- |
| `id`                | uuid        | NO   | `gen_random_uuid()` | PK                                                                |
| `organization_id`   | uuid        | NO   |                     | FK → organizations                                                |
| `branch_id`         | uuid        | YES  |                     | FK → branches (null = org-wide)                                   |
| `code`              | text        | NO   |                     | Sequence identifier: `NOTARY`, `CERT`, `COPY`, `TRANS`, `DOSSIER` |
| `name`              | text        | NO   |                     | Human-readable: "Sổ công chứng"                                   |
| `prefix`            | text        | NO   | `''`                | Configurable prefix                                               |
| `suffix`            | text        | NO   | `''`                |                                                                   |
| `pad_width`         | int         | NO   | `6`                 | Zero-padding width                                                |
| `separator`         | text        | NO   | `''`                | Between prefix and number                                         |
| `reset_rule`        | text        | NO   | `'YEARLY'`          | CHECK: `YEARLY`, `MONTHLY`, `DAILY`, `NONE`                       |
| `current_value`     | bigint      | NO   | `0`                 | Last issued numeric value                                         |
| `current_reset_key` | text        | NO   | `''`                | e.g., `'2026'` for yearly; used to detect reset boundary          |
| `scope`             | jsonb       | NO   | `'{}'`              | Additional scope metadata                                         |
| `is_active`         | boolean     | NO   | `true`              |                                                                   |
| `created_at`        | timestamptz | NO   | `now()`             |                                                                   |
| `updated_at`        | timestamptz | NO   | `now()`             |                                                                   |

**Unique**: `(organization_id, COALESCE(branch_id, '00000000-0000-0000-0000-000000000000'), code)` — handles NULL branch_id in unique constraint.

**Critical**: `current_value` is ONLY modified inside `rpc_issue_number()` under `SELECT FOR UPDATE`.

---

### 6.2 `issued_numbers`

| Column          | Type        | Null | Default             | Constraint                                              |
| --------------- | ----------- | ---- | ------------------- | ------------------------------------------------------- |
| `id`            | uuid        | NO   | `gen_random_uuid()` | PK                                                      |
| `sequence_id`   | uuid        | NO   |                     | FK → number_sequences                                   |
| `dossier_id`    | uuid        | NO   |                     | FK → dossiers                                           |
| `numeric_value` | bigint      | NO   |                     | The raw counter value                                   |
| `number_text`   | text        | NO   |                     | The formatted number string                             |
| `reset_key`     | text        | NO   |                     | The reset key when issued (e.g., '2026')                |
| `status`        | text        | NO   | `'ACTIVE'`          | CHECK: `ACTIVE`, `VOID`                                 |
| `issued_by`     | uuid        | NO   |                     | FK → profiles                                           |
| `issued_at`     | timestamptz | NO   | `now()`             |                                                         |
| `void_reason`   | text        | YES  |                     | Required when VOID                                      |
| `voided_by`     | uuid        | YES  |                     | FK → profiles                                           |
| `voided_at`     | timestamptz | YES  |                     |                                                         |
| `replaces_id`   | uuid        | YES  |                     | FK → issued_numbers (the void number this one replaces) |

**Unique**:

- `(sequence_id, numeric_value, reset_key)` — no duplicate values within a period
- `(sequence_id, number_text)` — no duplicate formatted strings

**Index**: `btree(dossier_id)`, `btree(sequence_id, issued_at)`
**Deletion**: NEVER. Status → VOID with reason.

---

## 7. Finance

### 7.1 `dossier_fee_items`

| Column           | Type          | Null | Default             | Constraint                                                                     |
| ---------------- | ------------- | ---- | ------------------- | ------------------------------------------------------------------------------ |
| `id`             | uuid          | NO   | `gen_random_uuid()` | PK                                                                             |
| `dossier_id`     | uuid          | NO   |                     | FK → dossiers                                                                  |
| `fee_catalog_id` | uuid          | YES  |                     | FK → fee_catalog                                                               |
| `description`    | text          | NO   |                     |                                                                                |
| `fee_type`       | text          | NO   | `'OTHER'`           | CHECK: configuration-driven category — copied from fee_catalog or set manually |
| `quantity`       | numeric(18,2) | NO   | `1`                 | CHECK > 0                                                                      |
| `unit_amount`    | numeric(18,2) | NO   |                     | CHECK >= 0                                                                     |
| `total_amount`   | numeric(18,2) |      |                     | GENERATED ALWAYS AS (quantity * unit_amount) STORED                            |
| `created_by`     | uuid          | YES  |                     | FK → profiles                                                                  |
| `created_at`     | timestamptz   | NO   | `now()`             |                                                                                |

**Index**: `btree(dossier_id)`

> **Note**: `fee_type` is a configurable grouping key, NOT a confirmed semantic category.
> The initial values `SERVICE`, `GOVERNMENT`, `OTHER` are provisional. The exact
> meaning must be confirmed by the business (see OQ-007).

---

### 7.2 `financial_accounts`

| Column            | Type        | Null | Default             | Constraint                         |
| ----------------- | ----------- | ---- | ------------------- | ---------------------------------- |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                                 |
| `organization_id` | uuid        | NO   |                     | FK → organizations                 |
| `branch_id`       | uuid        | YES  |                     | FK → branches                      |
| `code`            | text        | NO   |                     | UNIQUE(org, branch, code)          |
| `name`            | text        | NO   |                     | e.g., "Tiền mặt VP", "Agribank DN" |
| `account_type`    | text        | NO   |                     | CHECK: `CASH`, `BANK`, `OTHER`     |
| `bank_name`       | text        | YES  |                     | For BANK type                      |
| `account_number`  | text        | YES  |                     |                                    |
| `is_active`       | boolean     | NO   | `true`              |                                    |
| `sort_order`      | int         | NO   | `0`                 |                                    |
| `created_at`      | timestamptz | NO   | `now()`             |                                    |

---

### 7.3 `payments`

| Column                 | Type          | Null | Default             | Constraint                                 |
| ---------------------- | ------------- | ---- | ------------------- | ------------------------------------------ |
| `id`                   | uuid          | NO   | `gen_random_uuid()` | PK                                         |
| `organization_id`      | uuid          | NO   |                     | FK → organizations                         |
| `branch_id`            | uuid          | YES  |                     | FK → branches                              |
| `idempotency_key`      | uuid          | YES  |                     | UNIQUE — client-generated for retry safety |
| `amount`               | numeric(18,2) | NO   |                     | CHECK > 0                                  |
| `method`               | text          | NO   |                     | CHECK: `CASH`, `TRANSFER`, `CARD`, `OTHER` |
| `status`               | text          | NO   | `'PAID'`            | CHECK: `PAID`, `VOID`                      |
| `financial_account_id` | uuid          | YES  |                     | FK → financial_accounts                    |
| `reference_no`         | text          | YES  |                     | Bank reference, receipt number             |
| `receipt_no`           | text          | YES  |                     | Internal receipt number                    |
| `received_by`          | uuid          | NO   |                     | FK → profiles                              |
| `received_at`          | timestamptz   | NO   | `now()`             |                                            |
| `note`                 | text          | YES  |                     |                                            |
| `void_reason`          | text          | YES  |                     | Required when VOID                         |
| `voided_by`            | uuid          | YES  |                     | FK → profiles                              |
| `voided_at`            | timestamptz   | YES  |                     |                                            |
| `created_by`           | uuid          | YES  |                     | FK → profiles                              |
| `created_at`           | timestamptz   | NO   | `now()`             |                                            |
| `updated_at`           | timestamptz   | NO   | `now()`             |                                            |

**Indexes**:

- `btree(organization_id, branch_id, received_at)` — date range queries
- `btree(organization_id, status, received_at)` — reconciliation
- `btree(financial_account_id)` — account-based queries
- `btree(received_by)` — cashier workload

**Deletion**: NEVER. Status → VOID.
**No dossier_id on payments**: Payments connect to dossiers only via `payment_allocations`.

---

### 7.4 `payment_allocations`

| Column             | Type          | Null | Default             | Constraint    |
| ------------------ | ------------- | ---- | ------------------- | ------------- |
| `id`               | uuid          | NO   | `gen_random_uuid()` | PK            |
| `payment_id`       | uuid          | NO   |                     | FK → payments |
| `dossier_id`       | uuid          | NO   |                     | FK → dossiers |
| `allocated_amount` | numeric(18,2) | NO   |                     | CHECK > 0     |
| `note`             | text          | YES  |                     |               |
| `created_by`       | uuid          | YES  |                     | FK → profiles |
| `created_at`       | timestamptz   | NO   | `now()`             |               |

**Unique**: `(payment_id, dossier_id)`
**Indexes**: `btree(dossier_id)`, `btree(payment_id)`

**Invariant**: `SUM(allocated_amount) WHERE payment_id = X` ≤ `payment.amount WHERE id = X`. Enforced by `rpc_allocate_payment()`.

---

### 7.5 `expense_categories`

| Column            | Type        | Null | Default             | Constraint                                               |
| ----------------- | ----------- | ---- | ------------------- | -------------------------------------------------------- |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                                                       |
| `organization_id` | uuid        | NO   |                     | FK → organizations                                       |
| `code`            | text        | NO   |                     | UNIQUE(org, code)                                        |
| `name`            | text        | NO   |                     |                                                          |
| `parent_id`       | uuid        | YES  |                     | FK → expense_categories (self-referencing for hierarchy) |
| `sort_order`      | int         | NO   | `0`                 |                                                          |
| `is_active`       | boolean     | NO   | `true`              |                                                          |
| `created_at`      | timestamptz | NO   | `now()`             |                                                          |

---

### 7.6 `financial_counterparties`

| Column              | Type        | Null | Default             | Constraint                                                                      |
| ------------------- | ----------- | ---- | ------------------- | ------------------------------------------------------------------------------- |
| `id`                | uuid        | NO   | `gen_random_uuid()` | PK                                                                              |
| `organization_id`   | uuid        | NO   |                     | FK → organizations                                                              |
| `counterparty_type` | text        | NO   | `'OTHER'`           | CHECK: `FINANCIAL_INSTITUTION`, `BANK`, `PARTNER`, `SUPPLIER`, `STAFF`, `OTHER` |
| `code`              | text        | YES  |                     |                                                                                 |
| `name`              | text        | NO   |                     |                                                                                 |
| `metadata`          | jsonb       | NO   | `'{}'`              | Bank details, contact info                                                      |
| `is_active`         | boolean     | NO   | `true`              |                                                                                 |
| `created_at`        | timestamptz | NO   | `now()`             |                                                                                 |

---

### 7.7 `expenses`

| Column                 | Type          | Null | Default             | Constraint                         |
| ---------------------- | ------------- | ---- | ------------------- | ---------------------------------- |
| `id`                   | uuid          | NO   | `gen_random_uuid()` | PK                                 |
| `organization_id`      | uuid          | NO   |                     | FK → organizations                 |
| `branch_id`            | uuid          | YES  |                     | FK → branches                      |
| `expense_date`         | date          | NO   |                     |                                    |
| `category_id`          | uuid          | NO   |                     | FK → expense_categories            |
| `counterparty_id`      | uuid          | YES  |                     | FK → financial_counterparties      |
| `financial_account_id` | uuid          | YES  |                     | FK → financial_accounts            |
| `description`          | text          | NO   |                     |                                    |
| `amount`               | numeric(18,2) | NO   |                     | CHECK > 0                          |
| `payment_method`       | text          | YES  |                     | CHECK: `CASH`, `TRANSFER`, `OTHER` |
| `reference_no`         | text          | YES  |                     |                                    |
| `status`               | text          | NO   | `'POSTED'`          | CHECK: `DRAFT`, `POSTED`, `VOID`   |
| `note`                 | text          | YES  |                     |                                    |
| `created_by`           | uuid          | YES  |                     | FK → profiles                      |
| `created_at`           | timestamptz   | NO   | `now()`             |                                    |
| `updated_at`           | timestamptz   | NO   | `now()`             |                                    |
| `voided_by`            | uuid          | YES  |                     | FK → profiles                      |
| `voided_at`            | timestamptz   | YES  |                     |                                    |
| `void_reason`          | text          | YES  |                     |                                    |

**Indexes**:

- `btree(organization_id, branch_id, expense_date)` — date range
- `btree(category_id, expense_date)` — category breakdown

**Deletion**: NEVER. Status → VOID.

---

### 7.8 `period_closings`

| Column            | Type        | Null | Default             | Constraint                              |
| ----------------- | ----------- | ---- | ------------------- | --------------------------------------- |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                                      |
| `organization_id` | uuid        | NO   |                     | FK → organizations                      |
| `branch_id`       | uuid        | YES  |                     | FK → branches                           |
| `period_type`     | text        | NO   |                     | CHECK: `DAY`, `MONTH`                   |
| `period_start`    | date        | NO   |                     |                                         |
| `period_end`      | date        | NO   |                     |                                         |
| `status`          | text        | NO   | `'CLOSED'`          | CHECK: `CLOSED`, `REOPENED`             |
| `summary_json`    | jsonb       | NO   | `'{}'`              | Snapshot of totals at close time        |
| `source_hash`     | text        | YES  |                     | Hash of source data for drift detection |
| `closed_by`       | uuid        | YES  |                     | FK → profiles                           |
| `closed_at`       | timestamptz | NO   | `now()`             |                                         |
| `reopened_by`     | uuid        | YES  |                     | FK → profiles                           |
| `reopened_at`     | timestamptz | YES  |                     |                                         |
| `reopen_reason`   | text        | YES  |                     |                                         |

**Unique**: `(organization_id, COALESCE(branch_id, '00000000-...'), period_type, period_start, period_end)`

---

## 8. Files & Archive

### 8.1 `files` (Base Table)

File storage metadata — core record for every stored file.

| Column            | Type        | Null | Default             | Constraint                                  |
| ----------------- | ----------- | ---- | ------------------- | ------------------------------------------- |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                                          |
| `organization_id` | uuid        | NO   |                     | FK → organizations                          |
| `storage_bucket`  | text        | NO   |                     |                                             |
| `storage_path`    | text        | NO   |                     |                                             |
| `original_name`   | text        | NO   |                     |                                             |
| `mime_type`       | text        | YES  |                     |                                             |
| `size_bytes`      | bigint      | YES  |                     |                                             |
| `checksum`        | text        | YES  |                     | SHA-256                                     |
| `version`         | int         | NO   | `1`                 | File version (never overwrite; add version) |
| `uploaded_by`     | uuid        | YES  |                     | FK → profiles                               |
| `uploaded_at`     | timestamptz | NO   | `now()`             |                                             |

**Unique**: `(storage_bucket, storage_path)`
**Index**: `btree(organization_id)`

### 8.2 Typed Association Tables

File-to-entity relationships use typed association tables with enforced FKs.
This preserves referential integrity — critical for a legal records system.

#### `dossier_files`

| Column          | Type        | Null | Default             | Constraint                                             |
| --------------- | ----------- | ---- | ------------------- | ------------------------------------------------------ |
| `id`            | uuid        | NO   | `gen_random_uuid()` | PK                                                     |
| `dossier_id`    | uuid        | NO   |                     | FK → dossiers ON DELETE RESTRICT                       |
| `file_id`       | uuid        | NO   |                     | FK → files ON DELETE RESTRICT                          |
| `file_category` | text        | NO   |                     | CHECK: `ORIGINAL`, `COPY`, `SCAN`, `CONTRACT`, `OTHER` |
| `sort_order`    | int         | NO   | `0`                 |                                                        |
| `created_at`    | timestamptz | NO   | `now()`             |                                                        |

**Unique**: `(dossier_id, file_id)`
**Index**: `btree(dossier_id)`

#### `payment_files`

| Column          | Type        | Null | Default             | Constraint                        |
| --------------- | ----------- | ---- | ------------------- | --------------------------------- |
| `id`            | uuid        | NO   | `gen_random_uuid()` | PK                                |
| `payment_id`    | uuid        | NO   |                     | FK → payments ON DELETE RESTRICT  |
| `file_id`       | uuid        | NO   |                     | FK → files ON DELETE RESTRICT     |
| `file_category` | text        | NO   | `'SLIP'`            | CHECK: `SLIP`, `RECEIPT`, `OTHER` |
| `created_at`    | timestamptz | NO   | `now()`             |                                   |

**Unique**: `(payment_id, file_id)`
**Index**: `btree(payment_id)`

#### `expense_files`

| Column          | Type        | Null | Default             | Constraint                           |
| --------------- | ----------- | ---- | ------------------- | ------------------------------------ |
| `id`            | uuid        | NO   | `gen_random_uuid()` | PK                                   |
| `expense_id`    | uuid        | NO   |                     | FK → expenses ON DELETE RESTRICT     |
| `file_id`       | uuid        | NO   |                     | FK → files ON DELETE RESTRICT        |
| `file_category` | text        | NO   | `'RECEIPT'`         | CHECK: `RECEIPT`, `INVOICE`, `OTHER` |
| `created_at`    | timestamptz | NO   | `now()`             |                                      |

**Unique**: `(expense_id, file_id)`
**Index**: `btree(expense_id)`

#### `customer_document_files`

| Column                 | Type        | Null | Default             | Constraint                                 |
| ---------------------- | ----------- | ---- | ------------------- | ------------------------------------------ |
| `id`                   | uuid        | NO   | `gen_random_uuid()` | PK                                         |
| `customer_document_id` | uuid        | NO   |                     | FK → customer_documents ON DELETE RESTRICT |
| `file_id`              | uuid        | NO   |                     | FK → files ON DELETE RESTRICT              |
| `created_at`           | timestamptz | NO   | `now()`             |                                            |

**Unique**: `(customer_document_id, file_id)`

**Rationale**: For a legal records system, FK integrity between files and their
owning entities is non-negotiable. Polymorphic `entity_type/entity_id` patterns
sacrifice database-enforced referential integrity for convenience. The typed
association tables add a small number of tables but guarantee that:

- A dossier file cannot reference a nonexistent dossier.
- A payment slip cannot reference a nonexistent payment.
- File-entity relationships survive schema refactoring.
- Orphaned files are detectable via standard FK constraint tooling.

---

## 9. Intake & Appointments

### 9.1 `appointments`

| Column            | Type        | Null | Default             | Constraint                                                                           |
| ----------------- | ----------- | ---- | ------------------- | ------------------------------------------------------------------------------------ |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                                                                                   |
| `organization_id` | uuid        | NO   |                     | FK → organizations                                                                   |
| `branch_id`       | uuid        | YES  |                     | FK → branches                                                                        |
| `customer_id`     | uuid        | YES  |                     | FK → customers                                                                       |
| `customer_name`   | text        | YES  |                     | For walk-in pre-registration without full customer record                            |
| `customer_phone`  | text        | YES  |                     |                                                                                      |
| `service_type_id` | uuid        | YES  |                     | FK → service_types                                                                   |
| `scheduled_at`    | timestamptz | NO   |                     |                                                                                      |
| `status`          | text        | NO   | `'SCHEDULED'`       | CHECK: `SCHEDULED`, `CHECKED_IN`, `IN_PROGRESS`, `COMPLETED`, `NO_SHOW`, `CANCELLED` |
| `note`            | text        | YES  |                     |                                                                                      |
| `dossier_id`      | uuid        | YES  |                     | FK → dossiers (linked when dossier created from appointment)                         |
| `created_by`      | uuid        | YES  |                     | FK → profiles                                                                        |
| `created_at`      | timestamptz | NO   | `now()`             |                                                                                      |
| `updated_at`      | timestamptz | NO   | `now()`             |                                                                                      |

**Index**: `btree(organization_id, branch_id, scheduled_at)`, `btree(organization_id, status, scheduled_at)`

---

## 10. Audit

### 10.1 `audit_logs`

| Column            | Type        | Null | Default             | Constraint                                                                        |
| ----------------- | ----------- | ---- | ------------------- | --------------------------------------------------------------------------------- |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                                                                                |
| `organization_id` | uuid        | NO   |                     | FK → organizations                                                                |
| `branch_id`       | uuid        | YES  |                     |                                                                                   |
| `actor_id`        | uuid        | YES  |                     | FK → profiles                                                                     |
| `action`          | text        | NO   |                     | e.g., `DOSSIER_CREATED`, `STATUS_TRANSITIONED`, `NUMBER_ISSUED`, `PAYMENT_VOIDED` |
| `entity_type`     | text        | NO   |                     | e.g., `dossier`, `payment`, `issued_number`                                       |
| `entity_id`       | uuid        | YES  |                     |                                                                                   |
| `before_data`     | jsonb       | YES  |                     | Snapshot before change                                                            |
| `after_data`      | jsonb       | YES  |                     | Snapshot after change                                                             |
| `reason`          | text        | YES  |                     | Required for sensitive actions                                                    |
| `metadata`        | jsonb       | NO   | `'{}'`              | `{ correlation_id, request_id, ip, user_agent }`                                  |
| `created_at`      | timestamptz | NO   | `now()`             |                                                                                   |

**Indexes**:

- `btree(entity_type, entity_id, created_at DESC)` — entity history lookup
- `btree(actor_id, created_at DESC)` — actor history
- `btree(organization_id, created_at DESC)` — org timeline
- `btree(action, created_at DESC)` — action type filter

**CRITICAL RULES**:

- No UPDATE on `audit_logs`. RLS policy blocks it.
- No DELETE on `audit_logs`. RLS policy blocks it.
- INSERT only via application or audit triggers.
- `before_data`/`after_data` may contain PII; reading requires `audit.read` permission.

### 10.2 Sensitive Field Redaction

When audit entries are read by non-admin users, the following fields in
`before_data`/`after_data` should be redacted at the application layer:

- `customer.id_document_no` → `"***REDACTED***"`
- `customer.date_of_birth` → `"***REDACTED***"`
- `customer.phone` → masked to last 4 digits
- `customer.address` → `"***REDACTED***"`

Redaction is NOT done at the DB level (the data must remain intact for legal
investigations). Application code applies redaction based on the caller's
`audit.read_pii` permission.

---

## 11. Reporting

### 11.1 `report_exports`

| Column            | Type        | Null | Default             | Constraint                                             |
| ----------------- | ----------- | ---- | ------------------- | ------------------------------------------------------ |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                                                     |
| `organization_id` | uuid        | NO   |                     | FK → organizations                                     |
| `branch_id`       | uuid        | YES  |                     | FK → branches                                          |
| `report_code`     | text        | NO   |                     | e.g., `TRANSACTION_REGISTER`, `MONTHLY_INCOME_EXPENSE` |
| `format`          | text        | NO   |                     | CHECK: `XLSX`, `PDF`, `CSV`                            |
| `filter_json`     | jsonb       | NO   | `'{}'`              | Exact filters used                                     |
| `storage_path`    | text        | YES  |                     | Path in storage bucket                                 |
| `status`          | text        | NO   | `'QUEUED'`          | CHECK: `QUEUED`, `RUNNING`, `DONE`, `FAILED`           |
| `row_count`       | int         | YES  |                     | Number of rows in export                               |
| `generated_by`    | uuid        | YES  |                     | FK → profiles                                          |
| `generated_at`    | timestamptz | YES  |                     |                                                        |
| `error_message`   | text        | YES  |                     |                                                        |
| `created_at`      | timestamptz | NO   | `now()`             |                                                        |

**Index**: `btree(organization_id, report_code, created_at DESC)`

---

## 12. Notifications (Phase 3+)

### 12.1 `notifications`

| Column            | Type        | Null | Default             | Constraint                                                   |
| ----------------- | ----------- | ---- | ------------------- | ------------------------------------------------------------ |
| `id`              | uuid        | NO   | `gen_random_uuid()` | PK                                                           |
| `organization_id` | uuid        | NO   |                     | FK → organizations                                           |
| `recipient_id`    | uuid        | NO   |                     | FK → profiles                                                |
| `type`            | text        | NO   |                     | `TASK_ASSIGNED`, `DOSSIER_OVERDUE`, `PAYMENT_RECEIVED`, etc. |
| `title`           | text        | NO   |                     |                                                              |
| `body`            | text        | YES  |                     |                                                              |
| `entity_type`     | text        | YES  |                     |                                                              |
| `entity_id`       | uuid        | YES  |                     |                                                              |
| `is_read`         | boolean     | NO   | `false`             |                                                              |
| `read_at`         | timestamptz | YES  |                     |                                                              |
| `created_at`      | timestamptz | NO   | `now()`             |                                                              |

**Index**: `btree(recipient_id, is_read, created_at DESC)`
