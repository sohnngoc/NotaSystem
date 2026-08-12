# NotaSys v2 — Domain Model & Aggregate Boundaries

> Canonical domain model derived from specs A (SRS/BRD), B (Master Instruction),
> C (System Design Blueprint), and D (Report Module Integration Spec).

---

## 1. Bounded Contexts

```mermaid
graph TB
    subgraph Identity ["Identity & Access"]
        Organization
        Branch
        Profile
        Role
        Permission
    end

    subgraph Operations ["Notary Operations"]
        Dossier
        DossierParty
        DossierAsset
        DossierContract
        Checklist
        Task
        StepHistory
    end

    subgraph Registry ["Party & Asset Registry"]
        Customer
        CustomerDocument
        Asset
        LandAsset
        VehicleAsset
    end

    subgraph Workflow ["Workflow Engine"]
        WorkflowDefinition
        WorkflowStep
        StateMachine
    end

    subgraph Numbering ["Legal Numbering"]
        NumberSequence
        IssuedNumber
    end

    subgraph Finance ["Financial Management"]
        FeeCatalog
        DossierFeeItem
        Payment
        PaymentAllocation
        FinancialAccount
        ExpenseCategory
        FinancialCounterparty
        Expense
        PeriodClosing
    end

    subgraph Documents ["Document & Archive"]
        DossierFile
        ArchiveEvent
        ContractTemplate
        ContractTemplateVersion
        WitnessClauseTemplate
    end

    subgraph Reporting ["Reporting & Audit"]
        ReportExport
        AuditLog
    end

    subgraph Intake ["Intake & Queue"]
        Appointment
        QueueTicket
    end

    Operations --> Registry
    Operations --> Workflow
    Operations --> Numbering
    Operations --> Finance
    Operations --> Documents
    Intake --> Operations
    Reporting --> Operations
    Reporting --> Finance
```

---

## 2. Aggregate Definitions

An **aggregate** is a cluster of domain objects treated as a single unit for
data changes. Each aggregate has a **root entity** that controls all access.

### 2.1 Organization Aggregate

**Root**: `Organization`

```
Organization
├── Branch[]
├── Role[]
│   └── RolePermission[] → Permission
└── (global master data tables scoped by organization_id)
```

**Invariants**:

- Branch code is unique within organization.
- Role code is unique within organization.
- Deleting an organization is forbidden (archival only).

---

### 2.2 Profile Aggregate

**Root**: `Profile`

```
Profile
└── UserRole[] → Role
```

**Invariants**:

- Profile.id matches `auth.users.id` (Supabase Auth).
- A profile belongs to exactly one organization.
- A profile has at most one home branch (nullable for org-wide staff).

---

### 2.3 Customer Aggregate

**Root**: `Customer`

```
Customer
└── CustomerDocument[]
```

**Invariants**:

- CCCD/ID document numbers should be unique per organization (warn, not block).
- `search_normalized` is derived from `full_name` (Vietnamese diacritics stripped).
- Customer is shared across dossiers (not owned by any single dossier).

**Lifecycle**: Created independently or during dossier intake. Never hard-deleted
if referenced by any dossier.

---

### 2.4 Asset Aggregate

**Root**: `Asset`

```
Asset
├── LandAsset? (1:1, when asset_type = 'LAND_HOUSE')
├── VehicleAsset? (1:1, when asset_type = 'VEHICLE')
└── metadata (JSONB, when asset_type = 'OTHER')
```

**Invariants**:

- Exactly one specialization exists per asset type.
- `search_text` is a denormalized search field derived from key fields.
- Assets can be reused across dossiers.

---

### 2.5 Dossier Aggregate (Core)

**Root**: `Dossier`

This is the **central aggregate** of the system.

```
Dossier
├── DossierParty[] → Customer, PartyRole
├── DossierAsset[] → Asset
├── DossierContract[] → ContractTemplateVersion
├── DossierDocumentChecklist[] → DocumentRequirement
├── DossierFeeItem[] → FeeCatalog
├── DossierFile[]
├── DossierStepHistory[]
├── Task[]
├── Comment[]
├── IssuedNumber[] (via dossier_id FK on issued_numbers)
└── PaymentAllocation[] (via dossier_id FK on payment_allocations)
```

**Key Fields on Root**:

| Field               | Type         | Description                                     |
| ------------------- | ------------ | ----------------------------------------------- |
| `id`                | UUID         | Primary key                                     |
| `organization_id`   | UUID         | Tenant scope                                    |
| `branch_id`         | UUID?        | Branch scope                                    |
| `dossier_code`      | text         | Unique business identifier                      |
| `service_type_id`   | UUID         | FK → service_types                              |
| `contract_type_id`  | UUID?        | FK → contract_types (null for fast services)    |
| `status`            | text         | Current workflow status (FSM-controlled)        |
| `current_step_code` | text         | Denormalized current step for dashboard queries |
| `next_action`       | text         | Denormalized next action label                  |
| `owner_id`          | UUID?        | FK → profiles (assigned staff)                  |
| `notary_id`         | UUID?        | FK → profiles (assigned CCV)                    |
| `received_at`       | timestamptz  | When dossier was received                       |
| `due_at`            | timestamptz? | SLA deadline                                    |
| `issued_at`         | timestamptz? | When legal number was issued                    |
| `completed_at`      | timestamptz? | When workflow reached COMPLETED                 |
| `payment_status`    | text         | Derived: UNPAID / PARTIAL / PAID / VOID         |
| `archive_status`    | text         | Derived: NOT_SCANNED → ... → VERIFIED           |
| `report_note`       | text?        | Note for register reports                       |
| `created_by`        | UUID         | Actor who created                               |
| `updated_by`        | UUID         | Last actor who modified                         |
| `created_at`        | timestamptz  |                                                 |
| `updated_at`        | timestamptz  |                                                 |

**Invariants**:

- `dossier_code` is unique per `(organization_id)`.
- `status` can only change through `WorkflowService.transition()`.
- `payment_status` is recomputed from fee items vs. payment allocations.
- `archive_status` follows its own independent state machine.
- After status = COMPLETED, the dossier is locked; reopen requires Manager + reason.
- Hard-delete is forbidden after number issuance.

**Consistency Boundary**:

- DossierParty, DossierAsset, DossierContract, DossierDocumentChecklist,
  DossierFeeItem, and DossierFile are **within the aggregate boundary** and
  are always accessed/modified through the Dossier root.
- Customer, Asset, and Payment are **outside the aggregate** — they are
  referenced but not owned by the dossier.

---

### 2.6 Number Sequence Aggregate

**Root**: `NumberSequence`

```
NumberSequence
└── IssuedNumber[]
```

**Key Fields**:

| Field             | Type    | Description                             |
| ----------------- | ------- | --------------------------------------- |
| `id`              | UUID    |                                         |
| `organization_id` | UUID    |                                         |
| `branch_id`       | UUID?   | Null = org-wide                         |
| `code`            | text    | e.g., `SCC`, `CERT`, `COPY`, `TRANS`    |
| `prefix`          | text    | e.g., `CC/`                             |
| `suffix`          | text    |                                         |
| `reset_rule`      | text    | `YEARLY` / `MONTHLY` / `DAILY` / `NONE` |
| `current_value`   | bigint  | Last issued numeric value               |
| `scope`           | JSONB   | Additional scope metadata               |
| `is_active`       | boolean |                                         |

**Invariants**:

- `(organization_id, branch_id, code)` is unique.
- `current_value` is only incremented inside `issue_number()` with row lock.
- `(sequence_id, numeric_value)` is unique — no duplicate numbers.
- `(sequence_id, number_text)` is unique — no duplicate formatted strings.
- IssuedNumber status transitions: `ACTIVE → VOID` (with reason), never reuse.

---

### 2.7 Payment Aggregate

**Root**: `Payment`

```
Payment
├── PaymentAllocation[] → Dossier
└── (linked files via payment_slips or dossier_files)
```

**Key Fields**:

| Field                  | Type          | Description                    |
| ---------------------- | ------------- | ------------------------------ |
| `id`                   | UUID          |                                |
| `organization_id`      | UUID          |                                |
| `branch_id`            | UUID?         |                                |
| `amount`               | numeric(18,2) | Total receipt amount (> 0)     |
| `method`               | text          | CASH / TRANSFER / CARD / OTHER |
| `status`               | text          | PAID / VOID                    |
| `financial_account_id` | UUID?         | FK → financial_accounts        |
| `reference_no`         | text?         | Bank reference, receipt number |
| `received_by`          | UUID          | FK → profiles                  |
| `received_at`          | timestamptz   |                                |
| `note`                 | text?         |                                |
| `void_reason`          | text?         | Required when status = VOID    |

**Invariants**:

- `sum(payment_allocations.allocated_amount)` ≤ `payment.amount`.
- A payment can allocate to **multiple dossiers** (FR-REP-014).
- Void requires permission + reason; does not delete the record.
- Reports use `payment.amount` for global totals; `allocation.allocated_amount`
  for per-dossier drill-down.

---

### 2.8 Expense Aggregate

**Root**: `Expense`

```
Expense
└── (optional attachment via file reference)
```

**Invariants**:

- Expenses are independent of dossiers (financial management, not case management).
- Status transitions: `DRAFT → POSTED → VOID`.
- Void requires permission + reason + audit.
- Expenses in a closed period cannot be modified without reopening the period.

---

### 2.9 Contract Template Aggregate

**Root**: `ContractTemplate`

```
ContractTemplate
└── ContractTemplateVersion[]
```

**Invariants**:

- Published versions are immutable. Editing creates a new version.
- Dossier contracts reference a specific `template_version_id`.
- Historical dossiers are never rewritten when a template changes.

---

### 2.10 Witness Clause Template (Value Object)

```
WitnessClauseTemplate
```

- Versioned and searchable.
- Selected per dossier contract; stored as snapshot or reference.

---

### 2.11 Period Closing Aggregate

**Root**: `PeriodClosing`

**Invariants**:

- Unique per `(organization_id, branch_id, period_type, period_start, period_end)`.
- Status: `CLOSED` or `REOPENED`.
- Close captures a summary snapshot (JSON) and source hash.
- Reopen requires Manager permission + mandatory reason.

---

### 2.12 Audit Log (Append-Only Event Store)

```
AuditLog
```

- **Not an aggregate** in the DDD sense — it is an immutable event log.
- No UPDATE or DELETE operations permitted.
- Fields: `id`, `organization_id`, `actor_id`, `action`, `entity_type`,
  `entity_id`, `before_data` (JSONB), `after_data` (JSONB), `reason`,
  `created_at`, `metadata` (JSONB for correlation ID, IP, etc.).

---

## 3. Entity Relationship Summary

```mermaid
erDiagram
    Organization ||--o{ Branch : has
    Organization ||--o{ Profile : employs
    Organization ||--o{ Role : defines
    Role ||--o{ RolePermission : grants
    Permission ||--o{ RolePermission : "granted by"
    Profile ||--o{ UserRole : "assigned to"
    Role ||--o{ UserRole : "assigns"

    Organization ||--o{ Customer : registers
    Customer ||--o{ CustomerDocument : "identified by"

    Organization ||--o{ Asset : records
    Asset ||--o| LandAsset : "specializes as"
    Asset ||--o| VehicleAsset : "specializes as"

    Organization ||--o{ Dossier : processes
    Dossier ||--o{ DossierParty : "involves"
    DossierParty }o--|| Customer : "references"
    DossierParty }o--|| PartyRole : "in role"
    Dossier ||--o{ DossierAsset : "concerns"
    DossierAsset }o--|| Asset : "references"
    Dossier ||--o{ DossierContract : "contains"
    DossierContract }o--o| ContractTemplateVersion : "based on"
    Dossier ||--o{ DossierDocumentChecklist : "requires"
    Dossier ||--o{ DossierFeeItem : "charges"
    Dossier ||--o{ DossierFile : "attaches"
    Dossier ||--o{ DossierStepHistory : "transitions through"
    Dossier ||--o{ Task : "generates"
    Dossier ||--o{ IssuedNumber : "receives"
    Dossier ||--o{ PaymentAllocation : "allocated from"

    NumberSequence ||--o{ IssuedNumber : "issues"

    Payment ||--o{ PaymentAllocation : "allocates to"

    ContractTemplate ||--o{ ContractTemplateVersion : "versions"

    Organization ||--o{ NumberSequence : configures
    Organization ||--o{ FeeCatalog : defines
    Organization ||--o{ ExpenseCategory : categorizes
    Organization ||--o{ FinancialAccount : manages
    Organization ||--o{ FinancialCounterparty : partners

    Expense }o--|| ExpenseCategory : "categorized as"
    Expense }o--o| FinancialCounterparty : "paid to"
    Expense }o--o| FinancialAccount : "from"
```

---

## 4. Domain Events

These are the key domain events that trigger side effects (audit logging,
dashboard recalculation, notifications):

| Event                  | Triggered By            | Side Effects                                            |
| ---------------------- | ----------------------- | ------------------------------------------------------- |
| `DossierCreated`       | IntakeService           | Audit log, checklist auto-populate, dashboard refresh   |
| `DossierTransitioned`  | WorkflowService         | Audit log, step history, task update, dashboard refresh |
| `NumberIssued`         | NumberingService        | Audit log, dossier update, register projection          |
| `NumberVoided`         | NumberingService        | Audit log, dossier update                               |
| `PaymentRecorded`      | PaymentService          | Audit log, dossier payment_status recalc                |
| `PaymentVoided`        | PaymentService          | Audit log, dossier payment_status recalc                |
| `PaymentAllocated`     | PaymentService          | Audit log, per-dossier payment_status recalc            |
| `FileUploaded`         | FileService             | Audit log, dossier archive_status recalc                |
| `ArchiveStatusChanged` | FileService             | Audit log, dashboard backlog update                     |
| `PeriodClosed`         | ClosingService          | Audit log, lock period mutations                        |
| `PeriodReopened`       | ClosingService          | Audit log, unlock period mutations                      |
| `TemplatePublished`    | ContractTemplateService | Audit log                                               |
| `ExpenseRecorded`      | ExpenseService          | Audit log                                               |
| `ExpenseVoided`        | ExpenseService          | Audit log                                               |
| `PermissionChanged`    | AuthService             | Audit log                                               |
| `DossierReopened`      | WorkflowService         | Audit log (elevated)                                    |

**Implementation Note**: For MVP, domain events are implemented as **synchronous
service calls** (e.g., WorkflowService directly calls AuditService after a
transition). Post-MVP, these may be refactored to an event bus if complexity
warrants it.

---

## 5. Value Objects

| Value Object          | Description                                                        | Used In                         |
| --------------------- | ------------------------------------------------------------------ | ------------------------------- |
| `Money`               | `{ amount: number, currency: 'VND' }` — always 2 decimal precision | Fee items, payments, expenses   |
| `DateRange`           | `{ from: Date, to: Date }`                                         | Report filters, period closings |
| `PartyRoleAssignment` | `{ customerId, partyRoleId, sortOrder, metadata }`                 | DossierParty                    |
| `ChecklistItemResult` | `{ received, verified, note, receivedAt, verifiedBy }`             | DossierDocumentChecklist        |
| `WorkflowTransition`  | `{ fromStatus, toStatus, actorId, reason?, timestamp }`            | StepHistory                     |
| `FileMetadata`        | `{ mimeType, sizeBytes, checksum, category }`                      | DossierFile                     |
| `NumberFormat`        | `{ prefix, numericValue, suffix, resetRule, scope }`               | IssuedNumber                    |
| `SearchNormalized`    | Vietnamese diacritics-stripped string                              | Customer, Asset                 |

---

## 6. Cross-Aggregate References

When an aggregate references another aggregate, it does so **only by ID** (UUID).
No aggregate holds a direct object reference to another aggregate's internals.

| Referencing Aggregate | Referenced Aggregate    | Via                                     |
| --------------------- | ----------------------- | --------------------------------------- |
| Dossier               | Customer                | `dossier_parties.customer_id`           |
| Dossier               | Asset                   | `dossier_assets.asset_id`               |
| Dossier               | NumberSequence          | `issued_numbers.sequence_id`            |
| Dossier               | Payment                 | `payment_allocations.payment_id`        |
| Dossier               | ContractTemplateVersion | `dossier_contracts.template_version_id` |
| Payment               | Dossier                 | `payment_allocations.dossier_id`        |
| Expense               | ExpenseCategory         | `expenses.category_id`                  |
| Expense               | FinancialCounterparty   | `expenses.counterparty_id`              |

---

## 7. Workflow State Machines

### 7.1 Notary/Contract Dossier

```mermaid
stateDiagram-v2
    [*] --> NEW
    NEW --> ENTERING
    ENTERING --> DRAFTING
    ENTERING --> WAITING_DOCUMENTS
    DRAFTING --> READY_FOR_REVIEW
    DRAFTING --> WAITING_DOCUMENTS
    WAITING_DOCUMENTS --> ENTERING
    WAITING_DOCUMENTS --> DRAFTING
    WAITING_DOCUMENTS --> READY_FOR_REVIEW
    READY_FOR_REVIEW --> WAITING_SIGN
    WAITING_SIGN --> SIGNED
    SIGNED --> ISSUED
    ISSUED --> WAITING_ARCHIVE
    WAITING_ARCHIVE --> COMPLETED
    COMPLETED --> REOPENED
    REOPENED --> ENTERING
    REOPENED --> DRAFTING
    NEW --> CANCELLED
    ENTERING --> CANCELLED
    DRAFTING --> CANCELLED
    WAITING_DOCUMENTS --> CANCELLED
```

### 7.2 Fast Service (Certification / Copy / Translation)

```mermaid
stateDiagram-v2
    [*] --> RECEIVED
    RECEIVED --> PROCESSING
    PROCESSING --> WAITING_CUSTOMER
    PROCESSING --> READY
    WAITING_CUSTOMER --> PROCESSING
    READY --> ISSUED
    ISSUED --> ARCHIVED
    RECEIVED --> CANCELLED
    PROCESSING --> CANCELLED
```

### 7.3 Archive Status (Independent)

```mermaid
stateDiagram-v2
    [*] --> NOT_SCANNED
    NOT_SCANNED --> SCANNED
    SCANNED --> ATTACHED
    ATTACHED --> STORED
    STORED --> VERIFIED
```

### 7.4 Payment Status (Derived)

Computed from: `sum(allocated_amount)` vs `sum(fee_item.total_amount)`.

| Condition                   | Status    |
| --------------------------- | --------- |
| No allocations              | `UNPAID`  |
| 0 < allocated < total fees  | `PARTIAL` |
| allocated ≥ total fees      | `PAID`    |
| All related payments voided | `VOID`    |
