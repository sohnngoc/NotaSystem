# 05 BUSINESS RULES — Domain Invariants & Workflow Rules

**System**: NotaSys v2 — Notary Office Management System  
**Document Purpose**: Definitive developer reference for domain invariants, workflow rules, financial allocations, and legal compliance safeguards.

---

## 1. Operational Aggregates & State Machines

### A. Complex Notary Dossiers (`is_fast_service = false`)

Complex Notary Dossiers (real estate transactions, donations, authorizations, mortgages) execute a **9-State State Machine**:

```
[NEW] ──► [ENTERING] ──► [DRAFTING] ──► [READY_FOR_REVIEW] ──► [WAITING_SIGN]
                                                                      │
[COMPLETED] ◄── [WAITING_ARCHIVE] ◄── [ISSUED] ◄──────────────────────┘
      ▲
      │ (Controlled exception state)
[WAITING_DOCUMENTS]
```

- **Transitions**: Executed solely via `rpc_transition_dossier_workflow(p_dossier_id, p_target_status, p_note)`.
- **Validation**: Transitioning from `DRAFTING` to `READY_FOR_REVIEW` requires all mandatory `dossier_checklists` items to be marked complete.
- **Controlled Exception**: `WAITING_DOCUMENTS` can be entered when customer paperwork is incomplete, and cleared back to the active state once papers are submitted.
- **Terminal Cancellation**: `CANCELLED` requires a non-empty audit note explaining the cancellation rationale.

### B. Fast Service Transactions (`is_fast_service = true`)

Fast Services (Signature Certification `CERT`, Certified True Copy `COPY`, Translation `TRANS`) execute a streamlined **5-State State Machine**:

```
[RECEIVED] ──► [PROCESSING] ──► [READY] ──► [ISSUED] ──► [ARCHIVED]
```

- **Separation**: Fast Services share storage with `dossiers` but execute independently. Fast Services do NOT require complex party contracts or land/vehicle asset tracking.

---

## 2. Dossier Responsibility & Task Model

- **Staff Assignment**: A dossier maintains two distinct assigned staff members:
  - **Notary Public (`notary_id`)**: The legal notary public who reviews, signs, and assumes statutory legal responsibility for the contract.
  - **Specialist / Drafter (`created_by` / `assigned_drafter_id`)**: The legal assistant who collects customer paperwork, drafts the contract text, and prepares the dossier file.
- **Current Step & Next Action**: Derived from the current workflow state and active task checklist (`workflow_tasks`), providing clear operational guidance to reception and drafting staff.
- **Blocker Tracking**: Blockers (`blocker_reason`) record external impediments (e.g. missing land certificate verification from land registration office) to pause SLA due date timers.

---

## 3. Financial Invariants (Fee != Revenue)

> [!CRITICAL]
> **FEE IS NOT REVENUE.** Calculating revenue from expected fees is a financial violation.

1. **`dossier_fee_summaries`**: Represents expected or calculated charges (`notary_fee`, `remuneration_fee`, `translation_fee`, `other_fee`). It DOES NOT represent actual money received.
2. **`payments` & `payment_allocations`**: Represents actual cash/bank transfers received. A single customer payment of 1,000,000 VND can be allocated across multiple dossiers via `payment_allocations`:
   - Payment Total = 1,000,000 VND
   - Dossier A Allocation = 600,000 VND
   - Dossier B Allocation = 400,000 VND
   - Total Collected = 1,000,000 VND (NOT 2,000,000 VND).
3. **Revenue Calculation**: All income reports and cashier cash-balance registers MUST query `payment_allocations`.

---

## 4. Legal Numbering & Statutory Registers

1. **Atomic Issuance**: Legal notary numbers (`issued_numbers`) are generated inside database RPCs using row locks (`SELECT FOR UPDATE`) on `number_sequences`.
2. **Sequential Integrity**: Sequence counters increment monotonically per organization and calendar year. Gaps in legal notary books are prohibited by Vietnamese notary law.
3. **Immutable Notary Book**: Once a number is issued (`ISSUED`), it is recorded in the official transaction register (`v_legal_register`).

---

## 5. Security & Access Control

1. **Permission-Based RBAC**: Permissions are evaluated via user permissions (`PERMISSIONS` catalog). Role names are informational only.
2. **Append-Only Audit**: `audit_logs` records all entity mutations, RPC executions, and login events. `UPDATE` and `DELETE` operations on `audit_logs` are blocked by database triggers.
3. **Private Storage**: All file access requires short-lived signed URLs generated using the user's authenticated Supabase session.
