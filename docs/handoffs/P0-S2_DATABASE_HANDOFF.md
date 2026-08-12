# NotaSys v2 — P0-S2 Implementation Handoff

> This document is the authoritative bridge between P0-O2 (design) and
> P0-S2 (implementation). Sonnet reads this document FIRST.
>
> **Updated by P0-O2R** — corrections applied. See `docs/handoffs/P0-O2R.md`
> for the full correction summary.

---

## 1. What Was Produced

P0-O2 produced the following design documents. **All are in `docs/architecture/`**:

| Document                     | Content                                                                                                                             | P0-S2 Action                            |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `DATABASE_ARCHITECTURE.md`   | Platform, conventions, type rules, tenant scoping, transaction boundaries, idempotency, search strategy, function conventions       | Read for all conventions                |
| `DATABASE_SCHEMA_CATALOG.md` | Complete table-by-table column specs, types, constraints, indexes, deletion policies                                                | Source of truth for migration SQL       |
| `RLS_SECURITY_MODEL.md`      | Helper functions, full RLS policy matrix, permission catalog, role-permission mapping, storage security, SECURITY DEFINER hardening | Source of truth for RLS migration       |
| `RPC_CONTRACTS.md`           | Signatures, behavior, guards, error codes, concurrency, testing for all SECURITY DEFINER RPCs                                       | Source of truth for RPC implementations |
| `REPORTING_DATA_MODEL.md`    | View contracts, column specifications, source table mappings, aggregation rules, anti-double-count rules, required indexes          | Source of truth for view SQL            |
| `DATA_INTEGRITY_DESIGN.md`   | Aggregate invariants, FK strategy, concurrency control, computed field derivation, temporal integrity                               | Reference for validation logic          |
| `MIGRATION_PLAN.md`          | 20 ordered migrations with dependencies                                                                                             | Execution plan for SQL file creation    |
| `SEED_AND_TEST_CONTRACT.md`  | All seed data values, test scenarios, test contracts                                                                                | Seed SQL file + test suite              |

---

## 2. P0-S2 Implementation Scope

### 2.1 MUST DO (Blocking for Phase 1)

1. **Create all 20 migration files** per `MIGRATION_PLAN.md`.
   - Output to: `supabase/migrations/00001_extensions.sql` through `00020_rls_policies.sql`
   - Follow conventions in `DATABASE_ARCHITECTURE.md` §2, §4, §10
   - Every table exactly matches `DATABASE_SCHEMA_CATALOG.md`

2. **Create seed file** per `SEED_AND_TEST_CONTRACT.md`.
   - Output to: `supabase/seed.sql`
   - All permissions, roles, role→permission mapping, contract types, party roles, number sequences, fee catalog, expense categories, financial accounts, financial counterparties

3. **Implement all SECURITY DEFINER RPCs** per `RPC_CONTRACTS.md`.
   - In migration `00019_rpc_functions.sql`
   - Follow exact signatures, behavior, error codes
   - Include REVOKE/GRANT statements

4. **Implement all RLS policies** per `RLS_SECURITY_MODEL.md`.
   - In migration `00020_rls_policies.sql`
   - Every table ENABLED + FORCED
   - Every policy named per convention

5. **Implement all report views** per `REPORTING_DATA_MODEL.md`.
   - In migration `00018_reporting_views.sql`
   - Column names and types match the view contracts

6. **Validate** by running migrations against a clean Supabase instance.

### 2.2 MUST NOT DO (Out of Scope for P0-S2)

- **No application code** (React, Node.js, API routes)
- **No UI implementation**
- **No deployment configuration** (Vercel, CI/CD)
- **No data migration tooling** (Phase 7)
- **No materialized views** (optimization, not MVP)
- **No queue/notification system implementation** (Phase 3+)

### 2.3 MAY DO (Optional Enhancements)

- Add comments to SQL for documentation
- Create a test script that validates schema integrity (T-001 through T-008)
- Create a helper script to run seeds in order

---

## 3. Critical Design Decisions (Do Not Override)

1. **Money type is `numeric(18,2)`** — never float, never PostgreSQL money type.
2. **Status fields use `text` with `CHECK`** — never PostgreSQL ENUM.
3. **Table-specific deletion policy** — `ON DELETE CASCADE` allowed ONLY on Category B dependent association tables (see DATABASE_ARCHITECTURE.md §9.2). NEVER on Category A legal/business tables.
4. **`audit_logs` is append-only** — no UPDATE/DELETE policy, ever.
5. **SECURITY DEFINER functions set `search_path = public, pg_temp`** — always.
6. **`fn_current_org_id()` resolves org from `auth.uid()`** — never trust client input.
7. **`dossier_fee_items.total_amount` is a GENERATED column** — never set directly.
8. **Payments connect to dossiers ONLY via `payment_allocations`** — no `dossier_id` on payments.
9. **Number sequences use `SELECT FOR UPDATE`** — pessimistic locking for atomic numbering.
10. **FSM-separated status enforcement** — dossier status validation via `fn_validate_dossier_status()` trigger that checks service_type's `is_fast_service` flag. Notary and fast-service FSMs cannot mix.
11. **File storage uses typed association tables** — `dossier_files`, `payment_files`, `expense_files`, `customer_document_files` with enforced FKs. No polymorphic `entity_type/entity_id`.
12. **No `verification_mark` column on dossiers** — OQ-005 unresolved. Do not add until business confirms meaning.

---

## 4. Open Questions Status

Refer to `docs/OPEN_QUESTIONS.md` for full details.

| OQ                         | Status           | Notes                                                                                                                 |
| -------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------- |
| OQ-001 (Number formats)    | **CONFIGURABLE** | All format params configurable. Reasonable defaults seeded. Exact SCC format NOT confirmed — do not hardcode.         |
| OQ-002 (Contract types)    | **PROVISIONAL**  | 17 types observed in images. Seeded with `data_source='LEGACY_REPORT'`, `is_verified=false`. Extensible via admin UI. |
| OQ-003 (Permission matrix) | **PROVISIONAL**  | Full 45-permission matrix. Role → permission mappings are provisional configuration.                                  |
| OQ-004 (Fee calculation)   | Defaulted        | Fee catalog suggests; staff overrides per dossier.                                                                    |
| OQ-005 (Checkmarks)        | **UNRESOLVED**   | No field added. Meaning of handwritten marks unknown.                                                                 |
| OQ-006 (SCC column)        | Configurable     | Shows primary issued number. Column header configurable.                                                              |
| OQ-007 (Two money columns) | **UNRESOLVED**   | `fee_type` provides grouping mechanism. Exact mapping unconfirmed.                                                    |
| OQ-008 (Bank/partner)      | **UNRESOLVED**   | Observed names seeded as `financial_counterparties`. Which are actual office accounts unknown.                        |
| OQ-009 (Report format)     | Defaulted        | Web grid normalized; PDF structural match.                                                                            |

---

## 5. Verification Checklist for P0-S2

After implementation, verify:

- [ ] All 20 migrations run without error on clean Supabase
- [ ] Seed data populates correctly
- [ ] `rpc_issue_number()` produces sequential numbers
- [ ] `rpc_issue_number()` is idempotent (same dossier → same number)
- [ ] `rpc_transition_dossier()` rejects invalid transitions
- [ ] `rpc_transition_dossier()` rejects cross-FSM status (e.g., notary dossier → RECEIVED)
- [ ] `fn_validate_dossier_status()` trigger blocks illegal status for service type
- [ ] `rpc_allocate_payment()` rejects over-allocation
- [ ] `vw_transaction_register` returns correct columns (no verification_mark)
- [ ] RLS blocks cross-org data access
- [ ] `audit_logs` cannot be updated or deleted
- [ ] All tables have RLS enabled and forced
- [ ] No ON DELETE CASCADE on Category A tables
- [ ] File association tables (`dossier_files`, etc.) have enforced FKs
- [ ] Contract types seeded with `data_source='LEGACY_REPORT'` and `is_verified=false`
