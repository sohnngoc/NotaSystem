# P0-O2R: Architecture Correction Summary

**Task**: P0-O2R
**Role**: Principal Data Architect / Architecture Correction Review
**Date**: 2026-08-11
**Scope**: Correction pass over P0-O2 design documents. No implementation.

---

## Corrections Applied

### 1. Unsupported Report Semantics Restored as Open Questions

| Item                                | Previous (incorrect)                                                | Corrected                                                                                                                                                                                                     |
| ----------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **OQ-005 (handwritten marks)**      | `verification_mark` text field added to `dossiers`                  | **Field removed**. OQ-005 restored as UNRESOLVED. `report_note` available for free text.                                                                                                                      |
| **OQ-007 (two money columns)**      | Claimed resolved: SERVICE vs GOVERNMENT fee mapping                 | **Restored as UNRESOLVED**. `fee_type` provides configurable grouping mechanism but exact mapping is unconfirmed.                                                                                             |
| **OQ-008 (bank/partner breakdown)** | All observed names treated as bank accounts in `financial_accounts` | **Corrected**: Only confirmed account (TIEN_MAT/petty cash) in `financial_accounts`. All observed names moved to `financial_counterparties` with `counterparty_type = 'FINANCIAL_INSTITUTION'` (provisional). |

**Files changed**: `DATABASE_SCHEMA_CATALOG.md`, `REPORTING_DATA_MODEL.md`, `SEED_AND_TEST_CONTRACT.md`, `OPEN_QUESTIONS.md`

---

### 2. SCC Numbering Claims Removed

**Previous**: Claimed 4-digit padding, no prefix, annual reset as "confirmed by image evidence."
**Corrected**: All format parameters (prefix, suffix, pad_width, separator, reset_rule) remain configurable. Seed data uses reasonable defaults but marks them as **BUSINESS CONFIRMATION REQUIRED**.

**Files changed**: `SEED_AND_TEST_CONTRACT.md`, `OPEN_QUESTIONS.md`, `P0-S2_DATABASE_HANDOFF.md`

---

### 3. Contract Types Marked as Provisional

**Previous**: 17 contract types treated as confirmed catalog.
**Corrected**: Added `data_source` and `is_verified` columns to `contract_types`. All 17 types seeded with `data_source = 'LEGACY_REPORT'` and `is_verified = false`. Documented as extensible, not complete.

**Files changed**: `DATABASE_SCHEMA_CATALOG.md`, `SEED_AND_TEST_CONTRACT.md`

---

### 4. Permission Matrix Marked as Provisional

**Previous**: Role → permission mappings treated as business truth.
**Corrected**: Marked as **PROVISIONAL CONFIGURATION**. Specific uncertainties called out:

- Whether NV may issue legal numbers
- Whether only CCV can execute signing transitions
- Exact MANAGER vs ADMIN permission boundaries

Authorization remains permission-driven. Mappings are reconfigurable without code changes.

**Files changed**: `SEED_AND_TEST_CONTRACT.md`, `P0-S2_DATABASE_HANDOFF.md`, `OPEN_QUESTIONS.md`

---

### 5. File Storage Model Replaced

**Previous**: Polymorphic `files` table with `entity_type + entity_id` (no FK enforcement).
**Corrected**: Base `files` table + typed association tables with enforced FKs:

- `dossier_files` (FK → dossiers, FK → files)
- `payment_files` (FK → payments, FK → files)
- `expense_files` (FK → expenses, FK → files)
- `customer_document_files` (FK → customer_documents, FK → files)

**Rationale**: Legal records system requires FK integrity. Polymorphic references sacrifice referential integrity for convenience — unacceptable for NotaSys.

**Files changed**: `DATABASE_SCHEMA_CATALOG.md`, `MIGRATION_PLAN.md`, `P0-S2_DATABASE_HANDOFF.md`

---

### 6. Delete Policy Made Table-Specific

**Previous**: Blanket "No ON DELETE CASCADE anywhere."
**Corrected**: Three-tier deletion policy:

| Category                      | Policy                                         | Tables                                                                                                             |
| ----------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **A: Legal/Business records** | ON DELETE RESTRICT only                        | dossiers, issued_numbers, payments, expenses, customers, assets, audit_logs, dossier_step_history, period_closings |
| **B: Dependent associations** | ON DELETE CASCADE permitted from owning entity | dossier_files, payment_files, expense_files, customer_document_files, role_permissions, user_roles                 |
| **C: Soft-delete**            | `is_active = false`                            | Master data tables                                                                                                 |

**Files changed**: `DATABASE_ARCHITECTURE.md`, `DATA_INTEGRITY_DESIGN.md`, `SEED_AND_TEST_CONTRACT.md`, `P0-S2_DATABASE_HANDOFF.md`

---

### 7. Workflow Status FSMs Separated

**Previous**: Single combined CHECK constraint = union of notary + fast-service statuses.
**Corrected**: FSM-separated enforcement via conditional CHECK or `fn_validate_dossier_status()` BEFORE INSERT/UPDATE trigger:

- Notary FSM: NEW → ENTERING → DRAFTING → … → COMPLETED / CANCELLED
- Fast service FSM: RECEIVED → PROCESSING → … → ARCHIVED / CANCELLED
- Cross-FSM status assignment is now illegal at the DB level.

**Files changed**: `DATABASE_SCHEMA_CATALOG.md`, `MIGRATION_PLAN.md`, `P0-S2_DATABASE_HANDOFF.md`

---

### 8. Missing Deliverables Created

| Document                                          | Status                                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `docs/adr/ADR-0002-database-security-baseline.md` | **Created** — RLS everywhere, SECURITY DEFINER hardening, append-only audit, permission-driven auth, PII protection |
| `docs/handoffs/P0-O2.md`                          | **Created** — Design phase summary                                                                                  |
| `docs/handoffs/P0-O2R.md`                         | **Created** — This document                                                                                         |

---

### 9. Open Questions Updated

All 15 open questions classified as:

- **BLOCKING**: OQ-001, OQ-002, OQ-003
- **IMPORTANT BUT CONFIGURABLE**: OQ-004, OQ-005, OQ-006, OQ-007, OQ-008, OQ-009
- **NON-BLOCKING**: OQ-010 through OQ-015

Items previously marked as "resolved" solely based on report images have been
restored as OPEN with configurable defaults.

**Files changed**: `OPEN_QUESTIONS.md`

---

## Final Verification Checklist

| Check                                                           | Result                                                      |
| --------------------------------------------------------------- | ----------------------------------------------------------- |
| No unsupported business meaning inferred from handwritten marks | ✓ `verification_mark` removed                               |
| Legal report money columns remain unconfirmed                   | ✓ OQ-007 UNRESOLVED, `fee_type` is configurable             |
| Bank/partner list not incorrectly treated as bank accounts      | ✓ Moved to `financial_counterparties`                       |
| SCC reset/padding not treated as confirmed                      | ✓ Format params configurable, defaults not claimed as rules |
| Contract catalog remains extensible                             | ✓ `data_source`/`is_verified` added, marked provisional     |
| Permission mappings remain configurable                         | ✓ Marked PROVISIONAL CONFIGURATION                          |
| File relationships preserve FK integrity                        | ✓ Typed association tables with enforced FKs                |
| Dossier and fast-service FSM states cannot mix illegally        | ✓ FSM-separated via conditional constraint/trigger          |
| Audit remains append-only                                       | ✓ No changes to audit model                                 |
| Numbering remains atomic                                        | ✓ No changes to numbering model                             |
| Payments cannot double-count                                    | ✓ No changes to payment allocation model                    |
| Report totals derive from source data                           | ✓ No changes to view architecture                           |

---

## Documents Modified

| File                                           | Changes                                                                                                                                                                 |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture/DATABASE_ARCHITECTURE.md`   | §9.2 tiered deletion policy, §13 migration count                                                                                                                        |
| `docs/architecture/DATABASE_SCHEMA_CATALOG.md` | §2.2 contract_types metadata, §2.5 fee_catalog note, §4.1 remove verification_mark, §4.1.1 FSM separation, §7.1 fee_type provisional, §8 typed file associations        |
| `docs/architecture/REPORTING_DATA_MODEL.md`    | §2.1 remove verification_mark column, §2.2 OQ-007 unconfirmed, §2.6 OQ-008 unconfirmed, §5 OQ status table                                                              |
| `docs/architecture/DATA_INTEGRITY_DESIGN.md`   | §2.2 tiered cascade policy                                                                                                                                              |
| `docs/architecture/MIGRATION_PLAN.md`          | §00005 contract_types metadata, §00008 FSM trigger, §00012 typed file tables, §00017 FSM validation trigger                                                             |
| `docs/architecture/SEED_AND_TEST_CONTRACT.md`  | §1.5 provisional roles, §1.8 provisional contract types, §1.10 SCC configurable, §1.13 financial accounts corrected, §1.14 counterparties corrected, §3.1 T-008 updated |
| `docs/handoffs/P0-S2_DATABASE_HANDOFF.md`      | P0-O2R reference, critical decisions updated, OQ status corrected, verification checklist expanded                                                                      |
| `docs/OPEN_QUESTIONS.md`                       | Classification system, P0-O2R corrections noted, resolution log table added                                                                                             |

## Documents Created

| File                                              | Purpose                                        |
| ------------------------------------------------- | ---------------------------------------------- |
| `docs/adr/ADR-0002-database-security-baseline.md` | Database security architecture decision record |
| `docs/handoffs/P0-O2.md`                          | P0-O2 design phase summary                     |
| `docs/handoffs/P0-O2R.md`                         | This correction summary                        |
