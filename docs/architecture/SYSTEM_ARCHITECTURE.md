# NotaSys v2 — System Architecture

> Approved baseline. This document is the source of truth for project structure,
> service boundaries, data flow, and cross-cutting concerns. All implementation
> must conform to this architecture; deviations require an ADR.

## 1. Solution Overview

NotaSys is a production-grade web application for Vietnamese notary office
operations. It replaces manual registers, paper workflows, and Excel-based
reporting with a unified system covering four service categories (Certification,
Certified Copy, Translation, Notary/Contract), financial management, and
compliance reporting.

### 1.1 Key Architectural Drivers

| Driver                      | Decision                                                                                |
| --------------------------- | --------------------------------------------------------------------------------------- |
| Legal integrity             | Atomic numbering, immutable audit, append-only corrections                              |
| Multi-branch readiness      | Every tenant-scoped table carries `organization_id`; branch scope designed from day one |
| Workflow-first              | State machine governs all status transitions; no ad-hoc mutation                        |
| Report accuracy             | Reports query canonical source tables/views; no manually maintained totals              |
| Vietnamese legal compliance | Private file storage, PII access control, configurable master data                      |

### 1.2 Architectural Style

**Modular monolith** deployed as a single Next.js application on Vercel, backed
by Supabase (PostgreSQL, Auth, Storage, Realtime). Service boundaries are
enforced at the module/package level, not via network calls, enabling future
extraction if scale demands it.

---

## 2. Tech Stack

| Layer          | Technology                                   | Rationale                                           |
| -------------- | -------------------------------------------- | --------------------------------------------------- |
| Frontend       | React 18+ / TypeScript (strict)              | SRS §2 mandate                                      |
| Meta-framework | Next.js 14+ (App Router)                     | SSR for reports, API routes for RPCs, Vercel-native |
| Styling        | CSS Modules + design tokens                  | Desktop-first, accessible, keyboard-efficient       |
| Validation     | Zod                                          | Shared schemas between client and server            |
| Data fetching  | TanStack Query (React Query)                 | Cache, deduplication, optimistic UI where safe      |
| State          | Zustand (minimal global)                     | Workflow board filters, UI state only               |
| Backend        | Next.js API Routes + Supabase Edge Functions | Service logic that requires server authority        |
| Database       | Supabase PostgreSQL 15+                      | UUID PKs, `timestamptz`, RLS, SECURITY DEFINER RPCs |
| Auth           | Supabase Auth + custom RBAC                  | JWT + DB-side role/permission checks                |
| Storage        | Supabase Storage (private buckets)           | Signed URLs, RLS-aligned policies                   |
| Realtime       | Supabase Realtime (optional Phase 3+)        | Dashboard live updates                              |
| Hosting        | Vercel                                       | Preview deploys, edge functions, CI/CD              |
| Source control | GitHub                                       | Feature branches, PR-based reviews                  |
| Testing        | Vitest + Playwright + pgTAP                  | Unit/Integration/E2E pyramid                        |
| CI             | GitHub Actions                               | Typecheck + lint + test + build on every PR         |

---

## 3. Monorepo Structure

```
notasys/
├── .github/
│   └── workflows/
│       ├── ci.yml                    # PR: typecheck + lint + unit + build
│       └── e2e.yml                   # Staging: Playwright E2E
├── docs/
│   ├── specs/                        # A/B/C/D source specifications
│   ├── architecture/                 # This file and siblings
│   ├── adr/                          # Architecture Decision Records
│   └── OPEN_QUESTIONS.md
├── supabase/
│   ├── migrations/                   # Sequential SQL migrations
│   │   ├── 00001_extensions.sql
│   │   ├── 00002_org_branch_auth.sql
│   │   ├── 00003_master_data.sql
│   │   ├── 00004_customer_asset.sql
│   │   ├── 00005_dossier_workflow.sql
│   │   ├── 00006_numbering.sql
│   │   ├── 00007_fee_payment.sql
│   │   ├── 00008_file_archive.sql
│   │   ├── 00009_reporting_finance.sql
│   │   └── 00010_audit_rls.sql
│   ├── seed.sql                      # Deterministic dev/UAT data
│   ├── functions/                    # SECURITY DEFINER RPCs
│   │   ├── issue_number.sql
│   │   ├── transition_dossier.sql
│   │   └── close_period.sql
│   └── tests/                        # pgTAP database tests
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── layout.tsx                # Root layout + providers
│   │   ├── (auth)/                   # Auth pages (login, etc.)
│   │   ├── (dashboard)/              # Authenticated shell
│   │   │   ├── layout.tsx            # App shell: sidebar + topbar
│   │   │   ├── page.tsx              # Dashboard home
│   │   │   ├── intake/
│   │   │   ├── dossiers/
│   │   │   │   └── [id]/
│   │   │   │       ├── page.tsx      # Dossier detail (tabs)
│   │   │   │       └── layout.tsx
│   │   │   ├── certification/
│   │   │   ├── certified-copy/
│   │   │   ├── translation/
│   │   │   ├── payments/
│   │   │   ├── archive/
│   │   │   ├── reports/
│   │   │   │   ├── transaction-register/
│   │   │   │   ├── legal-register/
│   │   │   │   ├── income-expense/
│   │   │   │   ├── reconciliation/
│   │   │   │   ├── cash-balance/
│   │   │   │   ├── productivity/
│   │   │   │   ├── backlog/
│   │   │   │   └── export-history/
│   │   │   └── admin/
│   │   │       ├── users/
│   │   │       ├── roles/
│   │   │       ├── master-data/
│   │   │       ├── templates/
│   │   │       ├── numbering/
│   │   │       └── settings/
│   │   └── api/                      # API routes
│   │       ├── dossiers/
│   │       ├── workflow/
│   │       ├── numbering/
│   │       ├── payments/
│   │       ├── reports/
│   │       └── admin/
│   ├── features/                     # Feature modules (see §4)
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── intake/
│   │   ├── customers/
│   │   ├── assets/
│   │   ├── dossiers/
│   │   ├── workflow/
│   │   ├── certification/
│   │   ├── certified-copy/
│   │   ├── translation/
│   │   ├── numbering/
│   │   ├── payments/
│   │   ├── archive/
│   │   ├── reports/
│   │   ├── audit/
│   │   └── admin/
│   ├── components/                   # Shared UI primitives
│   │   ├── ui/                       # Button, Input, Select, Modal, etc.
│   │   ├── layout/                   # AppShell, Sidebar, Topbar
│   │   ├── data-display/             # DataTable, KPICard, Badge
│   │   ├── forms/                    # FormField, DatePicker, MoneyInput
│   │   └── workflow/                 # WorkflowBoard, WorkflowCard
│   ├── lib/                          # Shared infrastructure
│   │   ├── supabase/
│   │   │   ├── client.ts             # Browser client
│   │   │   ├── server.ts             # Server client (API routes)
│   │   │   └── admin.ts              # Service-role client (NEVER in browser)
│   │   ├── auth/
│   │   │   ├── context.tsx
│   │   │   ├── hooks.ts
│   │   │   └── permissions.ts
│   │   ├── api/
│   │   │   ├── client.ts             # Typed fetch wrapper
│   │   │   └── errors.ts             # AppError hierarchy
│   │   ├── validation/
│   │   │   └── schemas.ts            # Re-exports from features
│   │   ├── i18n/
│   │   │   └── vi.ts                 # Vietnamese labels/messages
│   │   ├── utils/
│   │   │   ├── format.ts             # Money, date, name formatting
│   │   │   ├── vietnamese.ts         # Diacritics normalization
│   │   │   └── correlation.ts        # Request/correlation ID
│   │   └── config/
│   │       └── constants.ts
│   └── types/                        # Shared domain types
│       ├── database.ts               # Generated from Supabase schema
│       ├── domain.ts                 # Business type aliases
│       ├── enums.ts                  # Status, role, category enums
│       └── api.ts                    # Request/response shapes
├── tests/
│   ├── e2e/                          # Playwright E2E
│   └── fixtures/                     # Shared test factories
├── scripts/
│   ├── generate-types.ts             # Supabase type generation
│   └── seed-dev.ts                   # Extended dev seed
├── .env.example
├── .env.local                        # gitignored
├── next.config.ts
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
└── package.json
```

---

## 4. Feature Module Structure

Each feature module follows a consistent internal structure:

```
features/{feature}/
├── components/          # Feature-specific UI components
├── hooks/               # Custom React hooks (data fetching, mutations)
├── services/            # Business logic functions (server-callable)
├── schemas/             # Zod validation schemas
├── types.ts             # Feature-specific types
├── constants.ts         # Feature constants/config
└── index.ts             # Public API (barrel export)
```

### 4.1 Module Public API Rule

- Every feature module exports **only** through its `index.ts` barrel file.
- Deep imports into a feature module from outside are **forbidden**.
- Cross-feature imports follow the dependency rules in `MODULE_DEPENDENCIES.md`.

---

## 5. Backend / Service Boundaries

Services are TypeScript modules under `src/features/*/services/` and
`src/app/api/`. They are NOT network microservices. Each service owns its
domain logic and database access patterns.

| Service                     | Module      | Responsibility                                     |
| --------------------------- | ----------- | -------------------------------------------------- |
| **AuthService**             | `auth`      | Supabase Auth session, profile CRUD, RBAC checks   |
| **DossierService**          | `dossiers`  | Dossier CRUD, orchestrates sub-entities            |
| **WorkflowService**         | `workflow`  | State machine transitions, step history, SLA       |
| **NumberingService**        | `numbering` | Atomic `issue_number()` RPC, correction/void       |
| **PartyService**            | `customers` | Customer CRUD, dedup, normalized search            |
| **AssetService**            | `assets`    | Asset CRUD, specialized sub-types                  |
| **ContractTemplateService** | `admin`     | Template/witness clause versioning                 |
| **PaymentService**          | `payments`  | Fee items, payments, allocations, reconciliation   |
| **ExpenseService**          | `payments`  | Expense CRUD, categories, counterparties           |
| **FileService**             | `archive`   | Upload to private storage, metadata, archive state |
| **ReportQueryService**      | `reports`   | Parameterized queries against canonical views      |
| **ReportExportService**     | `reports`   | Background XLSX/PDF generation, audit              |
| **ClosingService**          | `reports`   | Period close/reopen with snapshot                  |
| **AuditService**            | `audit`     | Append-only audit log helper                       |
| **AdminService**            | `admin`     | Master data, org/branch config, seed               |
| **IntakeService**           | `intake`    | Appointment, queue, walk-in creation               |

### 5.1 Service Interaction Rules

1. Services call each other via **direct function import**, not HTTP.
2. **WorkflowService** is the sole authority for status transitions. No other
   service may mutate `dossiers.status` directly.
3. **NumberingService** calls are routed through a Supabase RPC (`SECURITY
DEFINER`) for atomicity. The TypeScript service is a thin client wrapper.
4. **AuditService** is invoked by all mutating services; it may also be
   triggered by DB triggers for defense-in-depth.
5. **PaymentService** never reads or writes dossier status; it notifies
   WorkflowService if payment triggers a workflow transition.

---

## 6. Data Flow Architecture

```
┌─────────────┐     ┌──────────────────────────────────────────────────┐
│   Browser    │     │                  Vercel                          │
│  (React +   │────▶│  Next.js App Router                              │
│   TanStack  │     │  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │
│   Query)    │◀────│  │ Pages/   │  │ API      │  │ Server       │   │
│             │     │  │ Layouts  │  │ Routes   │  │ Components   │   │
└─────────────┘     │  └──────────┘  └────┬─────┘  └──────────────┘   │
                    │                     │                            │
                    │              ┌──────▼──────┐                     │
                    │              │  Feature    │                     │
                    │              │  Services   │                     │
                    │              └──────┬──────┘                     │
                    └────────────────────│──────────────────────────────┘
                                        │
                    ┌───────────────────▼───────────────────────────────┐
                    │               Supabase                            │
                    │  ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │
                    │  │ Auth     │ │ Postgres │ │ Storage          │  │
                    │  │ (JWT)    │ │ (RLS +   │ │ (Private bucket) │  │
                    │  │          │ │ RPCs)    │ │                  │  │
                    │  └──────────┘ └──────────┘ └──────────────────┘  │
                    └───────────────────────────────────────────────────┘
```

### 6.1 Critical Data Paths

| Path              | Authority                                    | Mechanism                                                      |
| ----------------- | -------------------------------------------- | -------------------------------------------------------------- |
| Status transition | WorkflowService → `transition_dossier()` RPC | DB function validates FSM rules                                |
| Number issuance   | NumberingService → `issue_number()` RPC      | `SELECT FOR UPDATE` + insert in single TX                      |
| Payment recording | PaymentService → SQL transaction             | Insert payment + allocations + update `dossier.payment_status` |
| File upload       | FileService → Supabase Storage               | Signed upload → metadata insert → archive status update        |
| Report generation | ReportQueryService → canonical views         | SQL views join source tables; no summary tables                |
| Audit logging     | AuditService → `audit_logs` insert           | Append-only; no UPDATE/DELETE on audit_logs                    |

---

## 7. Error Model

### 7.1 Error Hierarchy

```typescript
// lib/api/errors.ts

abstract class AppError extends Error {
  abstract readonly code: string;
  abstract readonly statusCode: number;
  readonly correlationId?: string;
  readonly details?: Record<string, unknown>;
}

class ValidationError extends AppError {
  code = 'VALIDATION_ERROR';
  statusCode = 400;
  readonly fieldErrors: Record<string, string[]>;
}

class AuthenticationError extends AppError {
  code = 'AUTHENTICATION_ERROR';
  statusCode = 401;
}

class AuthorizationError extends AppError {
  code = 'AUTHORIZATION_ERROR';
  statusCode = 403;
  readonly requiredPermission: string;
}

class NotFoundError extends AppError {
  code = 'NOT_FOUND';
  statusCode = 404;
}

class ConflictError extends AppError {
  code = 'CONFLICT';
  statusCode = 409;
  // Used for: duplicate number, stale workflow transition, period closed
}

class BusinessRuleError extends AppError {
  code = 'BUSINESS_RULE_VIOLATION';
  statusCode = 422;
  // Used for: invalid workflow transition, checklist incomplete, etc.
}

class InternalError extends AppError {
  code = 'INTERNAL_ERROR';
  statusCode = 500;
}
```

### 7.2 API Response Envelope

```typescript
// Success
{ success: true, data: T, meta?: { page?, total?, correlationId } }

// Error
{ success: false, error: { code, message, details?, fieldErrors?, correlationId } }
```

### 7.3 Rules

- **Never leak raw DB errors** to the client. Map PostgreSQL error codes to
  `AppError` subclasses in a central error handler.
- **Every API route** wraps its handler in a try/catch that produces the
  standard envelope.
- **Validation errors** return field-level messages in Vietnamese.
- **Correlation IDs** are generated per request and propagated to audit logs.

---

## 8. Validation Strategy

### 8.1 Shared Zod Schemas

```
features/{feature}/schemas/
├── create-dossier.schema.ts
├── transition-dossier.schema.ts
├── create-payment.schema.ts
└── ...
```

- Schemas are **shared** between client and server.
- Client uses schemas for form validation (react-hook-form + Zod resolver).
- API routes call `schema.parse()` as the first line; failure returns
  `ValidationError` with field-level errors.
- Schema messages are in Vietnamese via Zod's `errorMap` customization.

### 8.2 Server-Side Authority

- Client validation is for UX; server validation is authoritative.
- Critical business rules (e.g., "checklist must be complete before
  READY_FOR_REVIEW") are validated in the service layer, not only in Zod.
- DB-level `CHECK` constraints and FK constraints are the last line of defense.

---

## 9. Idempotency Strategy

| Operation           | Idempotency Mechanism                                                                               |
| ------------------- | --------------------------------------------------------------------------------------------------- |
| Number issuance     | `issue_number()` checks if dossier already has an active number for that sequence before allocating |
| Payment creation    | Client generates a UUID `idempotency_key`; DB unique constraint prevents double-insert              |
| Workflow transition | `transition_dossier()` checks `from_status` matches current; rejects stale transitions              |
| File upload         | Storage path includes UUID; metadata insert uses `ON CONFLICT DO NOTHING` on `(bucket, path)`       |
| Report export       | `report_exports` table tracks in-progress jobs; duplicate requests return existing job              |
| Period close        | Unique constraint on `(org, branch, period_type, start, end)` prevents double-close                 |

---

## 10. Transaction Boundaries

### 10.1 Rules

1. **Single-table mutations** use implicit Supabase transactions.
2. **Multi-table mutations** use explicit `BEGIN...COMMIT` in `SECURITY DEFINER`
   functions or server-side Supabase transactions.
3. **Critical atomic operations** (numbering, workflow transition, payment +
   allocation) MUST use DB-side functions to prevent partial commits.

### 10.2 Identified Transaction Groups

| Transaction Group  | Tables Involved                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Issue number       | `number_sequences` (lock + increment) → `issued_numbers` (insert) → `dossiers` (update number ref) → `audit_logs`          |
| Transition dossier | `dossiers` (status update) → `dossier_step_history` (insert) → `tasks` (update) → `audit_logs`                             |
| Record payment     | `payments` (insert) → `payment_allocations` (insert N) → `dossiers` (update payment_status for each) → `audit_logs`        |
| Void payment       | `payments` (update status=VOID) → `payment_allocations` (void) → `dossiers` (recalculate payment_status) → `audit_logs`    |
| Close period       | `period_closings` (insert) → validate no pending corrections → `audit_logs`                                                |
| Create dossier     | `dossiers` (insert) → `dossier_document_checklist` (insert requirements) → `dossier_step_history` (initial) → `audit_logs` |

---

## 11. Configuration Strategy

All business configuration is stored as **master data tables** with
`organization_id` scope, `is_active` flag, and version/audit fields. Nothing is
hard-coded in application logic.

| Configuration Area                | Table(s)                                            | Hot-reloadable?                         |
| --------------------------------- | --------------------------------------------------- | --------------------------------------- |
| Service types                     | `service_types`                                     | Yes (TanStack Query cache invalidation) |
| Contract types                    | `contract_types`                                    | Yes                                     |
| Party roles                       | `party_roles`                                       | Yes                                     |
| Document requirements / Checklist | `document_requirements`                             | Yes                                     |
| Witness clause templates          | `witness_clause_templates`                          | Yes (versioned)                         |
| Contract templates                | `contract_templates` + `contract_template_versions` | Yes (versioned)                         |
| Fee catalog                       | `fee_catalog`                                       | Yes                                     |
| Number sequences                  | `number_sequences`                                  | Admin-only; active immediately          |
| Expense categories                | `expense_categories`                                | Yes                                     |
| Financial accounts                | `financial_accounts`                                | Yes                                     |
| Workflow definitions              | `workflow_definitions` + `workflow_steps`           | Phase 2+; initially code-defined FSM    |
| Roles / Permissions               | `roles` + `permissions` + mappings                  | Admin-only; session refresh required    |

### 11.1 Workflow State Machine Configuration

For MVP, the state machine transitions are **code-defined** in
`features/workflow/machines/` as a typed transition map:

```typescript
// Pseudo-code — exact implementation in Phase 1
const NOTARY_TRANSITIONS: TransitionMap = {
  NEW:                { ENTERING: { requiredPermission: 'dossier.edit' } },
  ENTERING:           { DRAFTING: { ... }, WAITING_DOCUMENTS: { requiresReason: true } },
  DRAFTING:           { READY_FOR_REVIEW: { guard: 'checklistComplete' }, WAITING_DOCUMENTS: { requiresReason: true } },
  WAITING_DOCUMENTS:  { ENTERING: {}, DRAFTING: {}, READY_FOR_REVIEW: { guard: 'checklistComplete' } },
  READY_FOR_REVIEW:   { WAITING_SIGN: { requiredPermission: 'dossier.approve' } },
  WAITING_SIGN:       { SIGNED: { requiredPermission: 'dossier.sign' } },
  SIGNED:             { ISSUED: { guard: 'hasIssuedNumber' } },
  ISSUED:             { WAITING_ARCHIVE: {} },
  WAITING_ARCHIVE:    { COMPLETED: { guard: 'archiveComplete' } },
  COMPLETED:          { REOPENED: { requiredPermission: 'dossier.reopen', requiresReason: true } },
  CANCELLED:          {},
  REOPENED:           { ENTERING: {}, DRAFTING: {} },
};
```

Post-MVP: migrate to DB-configurable `workflow_definitions` / `workflow_steps`.

---

## 12. Observability Baseline

### 12.1 Structured Logging

- All server-side code logs JSON objects, not freeform strings.
- Log fields: `timestamp`, `level`, `correlationId`, `userId`, `action`,
  `module`, `duration_ms`, `error?`.
- Use Vercel's built-in log drain or connect to an external provider.

### 12.2 Correlation / Request IDs

- Every inbound request generates a `correlationId` (UUID v4) in middleware.
- The ID is:
  - Attached to all log entries for that request.
  - Passed to `audit_logs.metadata` for traceability.
  - Returned in the API response envelope.
  - Propagated to Supabase RPC calls via a session variable if needed.

### 12.3 Error Reporting

- Unhandled exceptions are caught by Next.js error boundaries (client) and
  global API error handler (server).
- Errors are tagged with `correlationId`, `userId`, `route`, and `statusCode`.
- Phase 0 uses Vercel log stream; Phase 7+ evaluates Sentry or equivalent.

### 12.4 Health Check

- `/api/health` returns `{ status: "ok", timestamp, dbConnected: bool }`.
- Used by uptime monitoring and deployment smoke tests.

### 12.5 Performance Monitoring

- TanStack Query devtools in development.
- Vercel Analytics for Web Vitals.
- Slow query logging enabled in Supabase dashboard (> 1s threshold).

---

## 13. Security Architecture

### 13.1 Authentication

- Supabase Auth handles registration, login, JWT issuance.
- JWTs contain `sub` (user UUID) and custom claims are NOT used for RBAC
  (claims can become stale); RBAC is checked against DB at request time.

### 13.2 RBAC

```
profiles ──N:N──▶ user_roles ──N:1──▶ roles ──N:N──▶ role_permissions ──N:1──▶ permissions
```

- Permissions are granular strings: `dossier.create`, `dossier.sign`,
  `number.issue`, `number.void`, `payment.create`, `report.view_finance`,
  `report.view_legal_pii`, `report.export`, `admin.users`, etc.
- Permission checks happen in API routes via `requirePermission()` middleware.
- RLS policies on tenant-scoped tables use `auth.uid()` to resolve org/branch.

### 13.3 Row-Level Security (RLS)

- **Every table** with `organization_id` gets an RLS policy.
- Users see only data for their `organization_id`.
- Branch-scoped filtering is applied at the application layer (Phase 1) and
  may move to RLS in Phase 7+ for defense-in-depth.
- `audit_logs` has INSERT-only policy; no UPDATE/DELETE.
- `issued_numbers` has restricted UPDATE policy (only status change with reason).

### 13.4 Storage Security

- Private bucket: `notasys-files`.
- Storage policies: only authenticated users with matching org can upload/read.
- Downloads use short-lived signed URLs (15-minute expiry).
- Service-role key is **never** exposed to the browser.

---

## 14. Multi-Branch Design

Even though MVP targets a single branch, the schema and application are
branch-aware from day one:

1. All tenant tables include `organization_id`; tables with branch-specific
   data also include `branch_id` (nullable for org-wide records).
2. `profiles` have a `branch_id` for home branch assignment.
3. Number sequences are scoped to `(organization_id, branch_id, code)`.
4. Reports accept `branch_id` as a filter parameter.
5. The app shell shows a branch selector (disabled/hidden in single-branch
   mode; toggled by org settings).

---

## 15. Route Structure

| Route             | Page                               | Access                       |
| ----------------- | ---------------------------------- | ---------------------------- |
| `/login`          | Login                              | Public                       |
| `/`               | Dashboard                          | Authenticated                |
| `/intake`         | Intake / Queue                     | `intake.create`              |
| `/dossiers`       | Dossier list + workflow board      | `dossier.view`               |
| `/dossiers/[id]`  | Dossier detail (tabbed)            | `dossier.view`               |
| `/certification`  | Certification fast-service         | `fast_service.certification` |
| `/certified-copy` | Certified copy fast-service        | `fast_service.copy`          |
| `/translation`    | Translation fast-service           | `fast_service.translation`   |
| `/payments`       | Payment management                 | `payment.view`               |
| `/archive`        | Archive management                 | `archive.view`               |
| `/reports/*`      | Report center + individual reports | `report.view_*`              |
| `/admin/*`        | Admin pages                        | `admin.*`                    |

---

## 16. Frontend Architecture Details

### 16.1 App Shell

The authenticated layout (`(dashboard)/layout.tsx`) provides:

- **Sidebar**: Main navigation matching §4 of spec B.
- **Topbar**: User profile, branch selector, notifications bell.
- **Breadcrumbs**: Auto-generated from route segments.
- **Toast system**: For success/error feedback.

### 16.2 Data Fetching Pattern

```typescript
// features/dossiers/hooks/use-dossiers.ts
export function useDossiers(filters: DossierFilters) {
  return useQuery({
    queryKey: ['dossiers', filters],
    queryFn: () => dossierService.list(filters),
    staleTime: 30_000,
  });
}

// features/dossiers/hooks/use-transition-dossier.ts
export function useTransitionDossier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: TransitionParams) => workflowService.transition(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dossiers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
```

### 16.3 Form Pattern

All forms use `react-hook-form` + Zod resolver + shared schemas:

```typescript
const form = useForm<CreateDossierInput>({
  resolver: zodResolver(createDossierSchema),
});
```

Validation messages are in Vietnamese via Zod custom error maps.

### 16.4 Optimistic UI Policy

| Operation           | Optimistic? | Reason                                  |
| ------------------- | ----------- | --------------------------------------- |
| Filter/sort         | Yes         | No server state change                  |
| Comment add         | Yes         | Low conflict risk                       |
| Checklist toggle    | Yes         | Low conflict risk                       |
| Workflow transition | **No**      | Must confirm server-side FSM validation |
| Number issuance     | **No**      | Must confirm atomicity                  |
| Payment creation    | **No**      | Financial integrity                     |
| Status update       | **No**      | Must confirm business rules             |

---

## 17. Deployment Architecture

See `DEPLOYMENT_ENVIRONMENTS.md` for full environment strategy.

```
Developer laptop          Vercel Preview           Vercel Staging        Vercel Production
  ├── Supabase Local        ├── Supabase Dev          ├── Supabase Stg      ├── Supabase Prod
  ├── .env.local             ├── env from Vercel       ├── env from Vercel   ├── env from Vercel
  └── seed data              └── seed data             └── UAT data          └── live data
```

---

## 18. Naming Conventions

| Entity                | Convention                | Example                         |
| --------------------- | ------------------------- | ------------------------------- |
| DB tables             | `snake_case` plural       | `dossier_parties`               |
| DB columns            | `snake_case`              | `created_at`                    |
| DB functions          | `snake_case`              | `issue_number()`                |
| TypeScript types      | `PascalCase`              | `DossierParty`                  |
| TypeScript variables  | `camelCase`               | `dossierParty`                  |
| API routes            | `kebab-case`              | `/api/dossiers/[id]/transition` |
| Feature modules       | `kebab-case`              | `certified-copy`                |
| CSS classes           | `camelCase` (CSS Modules) | `styles.workflowCard`           |
| Environment variables | `UPPER_SNAKE_CASE`        | `NEXT_PUBLIC_SUPABASE_URL`      |
| Permissions           | `dot.notation`            | `dossier.create`                |
| Enum values           | `UPPER_SNAKE_CASE`        | `WAITING_DOCUMENTS`             |

---

## 19. Key Architectural Constraints (from ADR-0001)

1. **UUID PKs, `timestamptz`** for all tables.
2. **DB migrations only**; no manual production schema edits.
3. **Workflow state changes** through WorkflowService/state machine only.
4. **Legal numbering is DB-atomic** via `SECURITY DEFINER` function.
5. **Audit is append-only/immutable** by RLS + application policy.
6. **Private storage** for all legal files.
7. **Multi-branch ready**; `organization_id` + `branch_id` on all scoped tables.
8. **Reports query canonical source tables/views**; no manually maintained totals.
9. **No hard-coded** contract types, party roles, checklists, fees, or sequences.
10. **No hard-delete** of legal records after number issuance; use CANCEL/VOID.
