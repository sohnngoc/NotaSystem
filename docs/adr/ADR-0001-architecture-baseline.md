# ADR-0001: Architecture Baseline

| Field               | Value                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| **Status**          | Accepted                                                                                             |
| **Date**            | 2026-08-11                                                                                           |
| **Decision Makers** | Principal Architect (Opus)                                                                           |
| **Supersedes**      | N/A (initial baseline)                                                                               |
| **Related**         | SRS/BRD (A), Master Instruction (B), System Design Blueprint (C), Report Module Integration Spec (D) |

---

## Context

NotaSys v2 is a production-grade web application for Vietnamese notary office
management. It must handle four service categories (Certification, Certified
Copy, Translation, Notary/Contract), financial management with reconciliation,
compliance reporting, and legal document archival.

The system replaces manual registers and Excel-based workflows. Key constraints
include: legal numbering integrity, immutable audit trails, private document
storage, and multi-branch readiness from day one.

This ADR establishes the foundational architecture decisions that all
subsequent implementation must follow.

---

## Decisions

### D1: Modular Monolith over Microservices

**Decision**: Build as a modular monolith (single Next.js application with
enforced module boundaries) rather than microservices.

**Rationale**:

- Team size is small (1-3 developers initially).
- The system has a single deployment target (Vercel + Supabase).
- Module boundaries enforce separation without network overhead.
- Future extraction to microservices is possible if scale demands it.
- Faster development velocity for MVP.

**Consequences**:

- All services share a single Node.js process and database connection pool.
- Module dependency rules must be enforced via ESLint and code review.
- Scaling is vertical (Vercel serverless functions auto-scale).

---

### D2: Next.js App Router as Meta-Framework

**Decision**: Use Next.js 14+ with App Router for the frontend and API layer.

**Rationale**:

- Vercel-native deployment with zero-config.
- Server Components for report pages (SSR, no client bundle).
- API Routes for server-side logic (RPCs, mutations).
- Built-in middleware for auth checks and correlation ID injection.
- Static and dynamic rendering for different page types.

**Alternatives Considered**:

- Vite + Express: More control but requires separate backend deployment.
- Remix: Strong data loading patterns but smaller ecosystem.

---

### D3: Supabase as Backend Platform

**Decision**: Use Supabase for PostgreSQL, Auth, Storage, and Realtime.

**Rationale**:

- Managed PostgreSQL with RLS, SECURITY DEFINER functions, and extensions.
- Built-in Auth with JWT that integrates with RLS.
- Private Storage buckets with signed URLs.
- Realtime subscriptions for dashboard updates (Phase 3+).
- Generous free tier for development; predictable scaling.

**Consequences**:

- RBAC is DB-level (RLS + permission tables), not JWT claims.
- Critical operations use `SECURITY DEFINER` functions for atomicity.
- Service-role key must never reach the browser.

---

### D4: Workflow State Machine, Not Ad-Hoc Status Mutation

**Decision**: All dossier status transitions are governed by a typed state
machine in `WorkflowService`. No other service or UI component may directly
write to `dossiers.status`.

**Rationale**:

- Prevents invalid state transitions (e.g., jumping from NEW to SIGNED).
- Each transition can enforce guards (checklist complete, number issued, etc.).
- Every transition automatically logs to `dossier_step_history` and `audit_logs`.
- Permissions are checked per transition, not per status value.

**Implementation**:

- MVP: Code-defined transition map (`features/workflow/machines/`).
- Post-MVP: DB-configurable `workflow_definitions` / `workflow_steps`.
- DB-side validation in `transition_dossier()` RPC as defense-in-depth.

---

### D5: DB-Atomic Legal Numbering

**Decision**: Number allocation is performed by a PostgreSQL `SECURITY DEFINER`
function (`issue_number()`) that atomically locks the sequence row, increments,
formats, inserts the issued number, and returns the result.

**Rationale**:

- Concurrent requests must never produce duplicate numbers (FR-NUM-003).
- Frontend cannot be trusted to compute next number.
- `SELECT FOR UPDATE` + single transaction guarantees serialized access.
- Correction/void requires explicit permission and reason; never silent reuse.

**Consequences**:

- Number issuance is a synchronous, blocking DB call (~100-500ms).
- Optimistic UI is forbidden for numbering operations.
- Reset rules (yearly/monthly) are evaluated inside the DB function.

---

### D6: Append-Only Audit Log

**Decision**: `audit_logs` is an immutable, append-only table. RLS policies
block UPDATE and DELETE for all roles including service-role in application
logic.

**Rationale**:

- Legal compliance requires tamper-evident audit trail.
- Before/after JSONB snapshots enable full reconstruction of entity history.
- Correlation IDs link audit entries to request context.

**Consequences**:

- The table will grow indefinitely; archival strategy needed post-MVP.
- Queries against audit_logs must use indexed columns (entity_type, entity_id,
  created_at, actor_id).

---

### D7: Private Storage with Signed URLs

**Decision**: All file uploads go to private Supabase Storage buckets. Access
is granted via short-lived signed URLs (15-minute expiry).

**Rationale**:

- Legal documents must not be publicly accessible.
- Signed URLs prevent unauthorized access even if a link is shared.
- Storage policies align with RLS (same organization check).

**Path Convention**: `/{organization}/{branch}/{yyyy}/{dossier_code}/{category}/{uuid}_{originalName}`

---

### D8: Reports Query Source Tables, Not Maintained Totals

**Decision**: All reports are computed from canonical SQL views that join
source tables (dossiers, issued_numbers, payments, payment_allocations,
expenses). There are no manually maintained summary/totals tables.

**Rationale**:

- Eliminates consistency drift between totals and source data.
- Every total can drill down to source records (FR-REP-016).
- One payment allocated to multiple dossiers is counted once globally,
  with allocations at the row level (FR-REP-014).

**Canonical Views**: `vw_transaction_register`, `vw_legal_register`,
`vw_payment_reconciliation`, `vw_daily_actual_receipts`,
`vw_monthly_income_expense`, `vw_expense_breakdown`, `vw_cash_balance_daily`.

**Consequences**:

- Report query performance depends on proper indexing.
- Materialized views may be introduced post-MVP if volume warrants.
- Large exports (> 5000 rows) run as background jobs.

---

### D9: Multi-Branch Ready from Day One

**Decision**: Every tenant-scoped table includes `organization_id`. Tables
with branch-specific data also include `branch_id`. The application shell
includes a branch selector (hidden in single-branch mode).

**Rationale**:

- Adding multi-branch later requires expensive schema migration.
- Number sequences are scoped to `(organization_id, branch_id, code)`.
- Reports accept branch as a filter parameter.

**Consequences**:

- All queries include `organization_id` filter (via RLS or explicit WHERE).
- Branch selector is a UI concern, not a fundamental architecture change.

---

### D10: Shared Zod Validation Schemas

**Decision**: Use Zod for both client-side form validation and server-side API
request validation. Schemas are defined in feature modules and shared across
layers.

**Rationale**:

- Single source of truth for validation rules.
- Automatic TypeScript type inference from schemas.
- Vietnamese error messages via custom error map.
- Server-side validation is authoritative; client is for UX only.

---

### D11: TanStack Query for Data Fetching

**Decision**: Use TanStack Query (React Query) for all data fetching, caching,
and cache invalidation.

**Rationale**:

- Automatic deduplication of concurrent requests.
- Configurable stale time and cache invalidation.
- Mutation hooks with `onSuccess` invalidation patterns.
- Optimistic updates where safe (comments, checklist toggles).

**Consequences**:

- All data fetching goes through `useQuery`/`useMutation` hooks.
- No global state store for server data (Zustand only for UI state).

---

### D12: Payment Allocations for Multi-Dossier Receipts

**Decision**: Implement `payment_allocations` table to support one payment
covering multiple dossiers. Reports use `payment.amount` for global totals
and `allocation.allocated_amount` for per-dossier drill-down.

**Rationale**:

- Real office workflow: one customer pays for multiple documents at once.
- Without allocations, reports would double-count revenue (FR-REP-014).
- Invariant: `sum(allocations) ≤ payment.amount`.

---

### D13: Configuration over Code for Business Rules

**Decision**: Contract types, party roles, document requirements, fee catalog,
number sequence formats, expense categories, and witness clause templates are
stored as configurable master data, not hard-coded in application logic.

**Rationale**:

- Business rules change without code deployment.
- Different organizations may have different configurations.
- Versioning (active/inactive flags) preserves historical references.

**Consequences**:

- Admin UI must be built for master data management.
- Seed data must cover realistic default configurations.
- UI components must load master data dynamically, not from hardcoded lists.

---

## Constraints Reaffirmed

These constraints from the specification are non-negotiable:

1. UUID primary keys and `timestamptz` for all temporal fields.
2. Database migrations only; no manual production schema edits.
3. No hard-delete of legal records after number issuance.
4. No service-role key in browser code.
5. All RLS policies must be present before Phase 1 is considered complete.
6. Every sensitive action must produce an audit log entry.

---

## Status

**Accepted** — This ADR is the approved baseline. Subsequent changes require
new ADRs (ADR-0002+).
