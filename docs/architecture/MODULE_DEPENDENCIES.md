# NotaSys v2 — Module Dependencies

> Defines which modules may import from which other modules. Violations should
> be caught by ESLint boundaries plugin or code review.

---

## 1. Dependency Layers

```
┌─────────────────────────────────────────────────────────────────┐
│                        Application Layer                         │
│  src/app/ (pages, layouts, API routes)                           │
│  May import: any feature module, components, lib, types          │
└──────────────────────────────┬────────────────────────────────────┘
                               │
┌──────────────────────────────▼────────────────────────────────────┐
│                        Feature Layer                              │
│  src/features/*                                                   │
│  May import: own internals, lib, types, specific peer features    │
│  Must NOT import: src/app/*, other features except declared deps  │
└──────────────────────────────┬────────────────────────────────────┘
                               │
┌──────────────────────────────▼────────────────────────────────────┐
│                        Shared Layer                               │
│  src/components/  src/lib/  src/types/                            │
│  May import: only other shared modules (lib, types)               │
│  Must NOT import: src/app/*, src/features/*                       │
└───────────────────────────────────────────────────────────────────┘
```

**Rule**: Dependencies flow **downward only**. A lower layer must never import
from a higher layer.

---

## 2. Feature Module Dependency Matrix

Each row represents a feature module; columns represent modules it is
**allowed to import from**. ✓ = allowed, ✗ = forbidden.

| Feature Module     | `auth` | `customers` | `assets` | `dossiers` | `workflow` | `numbering` | `payments` | `archive` | `reports` | `audit` | `admin` | `intake` | `dashboard` | `certification` | `certified-copy` | `translation` |
| ------------------ | ------ | ----------- | -------- | ---------- | ---------- | ----------- | ---------- | --------- | --------- | ------- | ------- | -------- | ----------- | --------------- | ---------------- | ------------- |
| **auth**           | self   | ✗           | ✗        | ✗          | ✗          | ✗           | ✗          | ✗         | ✗         | ✗       | ✗       | ✗        | ✗           | ✗               | ✗                | ✗             |
| **customers**      | ✗      | self        | ✗        | ✗          | ✗          | ✗           | ✗          | ✗         | ✗         | ✓       | ✗       | ✗        | ✗           | ✗               | ✗                | ✗             |
| **assets**         | ✗      | ✗           | self     | ✗          | ✗          | ✗           | ✗          | ✗         | ✗         | ✓       | ✗       | ✗        | ✗           | ✗               | ✗                | ✗             |
| **dossiers**       | ✗      | ✓           | ✓        | self       | ✓          | ✗           | ✗          | ✗         | ✗         | ✓       | ✗       | ✗        | ✗           | ✗               | ✗                | ✗             |
| **workflow**       | ✗      | ✗           | ✗        | ✗          | self       | ✗           | ✗          | ✗         | ✗         | ✓       | ✗       | ✗        | ✗           | ✗               | ✗                | ✗             |
| **numbering**      | ✗      | ✗           | ✗        | ✗          | ✗          | self        | ✗          | ✗         | ✗         | ✓       | ✗       | ✗        | ✗           | ✗               | ✗                | ✗             |
| **payments**       | ✗      | ✗           | ✗        | ✓†         | ✗          | ✗           | self       | ✗         | ✗         | ✓       | ✗       | ✗        | ✗           | ✗               | ✗                | ✗             |
| **archive**        | ✗      | ✗           | ✗        | ✓†         | ✗          | ✗           | ✗          | self      | ✗         | ✓       | ✗       | ✗        | ✗           | ✗               | ✗                | ✗             |
| **reports**        | ✗      | ✗           | ✗        | ✓‡         | ✗          | ✗           | ✓‡         | ✗         | self      | ✓       | ✗       | ✗        | ✗           | ✗               | ✗                | ✗             |
| **audit**          | ✗      | ✗           | ✗        | ✗          | ✗          | ✗           | ✗          | ✗         | ✗         | self    | ✗       | ✗        | ✗           | ✗               | ✗                | ✗             |
| **admin**          | ✓      | ✗           | ✗        | ✗          | ✗          | ✗           | ✗          | ✗         | ✗         | ✓       | self    | ✗        | ✗           | ✗               | ✗                | ✗             |
| **intake**         | ✗      | ✓           | ✗        | ✓          | ✗          | ✗           | ✗          | ✗         | ✗         | ✓       | ✗       | self     | ✗           | ✗               | ✗                | ✗             |
| **dashboard**      | ✗      | ✗           | ✗        | ✓‡         | ✓‡         | ✗           | ✓‡         | ✓‡        | ✗         | ✓‡      | ✗       | ✗        | self        | ✗               | ✗                | ✗             |
| **certification**  | ✗      | ✓           | ✗        | ✓          | ✓          | ✓           | ✓          | ✗         | ✗         | ✓       | ✗       | ✗        | ✗           | self            | ✗                | ✗             |
| **certified-copy** | ✗      | ✓           | ✗        | ✓          | ✓          | ✓           | ✓          | ✗         | ✗         | ✓       | ✗       | ✗        | ✗           | ✗               | self             | ✗             |
| **translation**    | ✗      | ✓           | ✗        | ✓          | ✓          | ✓           | ✓          | ✗         | ✗         | ✓       | ✗       | ✗        | ✗           | ✗               | ✗                | self          |

**Legend**:

- `✓` = Can import types AND services from this module
- `✓†` = Can import **types only** (read dossier status for payment_status sync, not mutate)
- `✓‡` = Can import **types and read-only query hooks** (for display, not mutation)
- `✗` = Must not import anything from this module
- `self` = Internal imports within the module

---

## 3. Shared Layer Dependencies

All feature modules may freely import from these shared packages:

| Shared Package        | Exports                                                                             | Import Restriction                                              |
| --------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `src/lib/supabase/`   | `createClient()`, `createServerClient()`, `createAdminClient()`                     | `createAdminClient()` only in API routes, never in browser code |
| `src/lib/auth/`       | `useAuth()`, `requirePermission()`, `hasPermission()`                               | All features                                                    |
| `src/lib/api/`        | `apiClient`, `AppError`, error classes                                              | All features                                                    |
| `src/lib/validation/` | Re-exports schemas; `zodErrorMap`                                                   | All features                                                    |
| `src/lib/i18n/`       | Vietnamese message strings                                                          | All features                                                    |
| `src/lib/utils/`      | `formatMoney()`, `formatDate()`, `normalizeVietnamese()`, `generateCorrelationId()` | All features                                                    |
| `src/lib/config/`     | App constants, env-derived config                                                   | All features                                                    |
| `src/types/`          | `Database`, domain types, enums, API shapes                                         | All features                                                    |
| `src/components/`     | UI primitives, layout, data-display, forms, workflow                                | All features                                                    |

---

## 4. API Route → Service Mapping

API routes orchestrate feature services. They are the **composition root** for
multi-service operations.

```
src/app/api/dossiers/
├── route.ts                  → DossierService.create()
├── [id]/
│   ├── route.ts              → DossierService.getById(), .update()
│   ├── transition/route.ts   → WorkflowService.transition()
│   ├── parties/route.ts      → DossierService.addParty(), .removeParty()
│   ├── assets/route.ts       → DossierService.addAsset(), .removeAsset()
│   ├── checklist/route.ts    → DossierService.updateChecklist()
│   ├── fees/route.ts         → PaymentService.addFeeItem(), .removeFeeItem()
│   ├── files/route.ts        → FileService.upload()
│   └── number/route.ts       → NumberingService.issue(), .void()

src/app/api/workflow/
└── transitions/route.ts      → WorkflowService.getAvailableTransitions()

src/app/api/payments/
├── route.ts                  → PaymentService.create()
├── [id]/
│   ├── route.ts              → PaymentService.getById(), .void()
│   └── allocations/route.ts  → PaymentService.allocate(), .unallocate()

src/app/api/reports/
├── [reportCode]/route.ts     → ReportQueryService.query()
└── exports/route.ts          → ReportExportService.enqueue()

src/app/api/admin/
├── master-data/route.ts      → AdminService.*
├── templates/route.ts        → ContractTemplateService.*
├── numbering/route.ts        → AdminService.manageSequences()
└── users/route.ts            → AuthService.manageUsers()
```

---

## 5. Dependency Rules for Service Layer

### 5.1 Service → Service Call Rules

```
WorkflowService
  ├── calls → AuditService (log transitions)
  └── reads → dossiers table directly (for current status validation)

NumberingService
  ├── calls → Supabase RPC (issue_number DB function)
  └── calls → AuditService

DossierService
  ├── calls → WorkflowService (for initial status set on create)
  ├── calls → AuditService
  └── reads → customers, assets tables (for validation)

PaymentService
  ├── calls → AuditService
  └── reads → dossier_fee_items (for allocation validation)
  NOTE: Does NOT call WorkflowService. Payment status is a derived field.

ReportQueryService
  ├── reads → canonical views (vw_transaction_register, etc.)
  └── reads → period_closings (for closed-period indicators)

ClosingService
  ├── calls → AuditService
  └── reads → canonical views (for snapshot generation)
```

### 5.2 Forbidden Dependencies

These dependencies are **explicitly forbidden** to prevent circular coupling:

| From        | To                   | Reason                                                                         |
| ----------- | -------------------- | ------------------------------------------------------------------------------ |
| `workflow`  | `dossiers` (service) | Workflow reads the DB directly, not via DossierService, to avoid circular deps |
| `audit`     | any feature service  | Audit is the leaf dependency; it must not import feature modules               |
| `auth`      | any feature service  | Auth is infrastructure; features depend on auth, not vice versa                |
| `numbering` | `payments`           | Numbering is independent of financial operations                               |
| `payments`  | `workflow`           | Payment status change does not trigger workflow transition directly            |
| Any feature | `dashboard`          | Dashboard is a consumer, not a provider                                        |

---

## 6. Type Import Rules

### 6.1 Database Types

Generated from Supabase schema into `src/types/database.ts`. This file is the
**single source of truth** for table row types.

```typescript
// types/database.ts — generated, do not edit manually
export type Database = {
  public: {
    Tables: {
      dossiers: { Row: {...}, Insert: {...}, Update: {...} };
      customers: { Row: {...}, Insert: {...}, Update: {...} };
      // ...
    };
    Views: {
      vw_transaction_register: { Row: {...} };
      // ...
    };
    Functions: {
      issue_number: { Args: {...}, Returns: {...} };
      // ...
    };
  };
};
```

### 6.2 Domain Types

`src/types/domain.ts` defines business-level type aliases that add semantic
meaning on top of database types:

```typescript
// types/domain.ts
import type { Database } from './database';

export type Dossier = Database['public']['Tables']['dossiers']['Row'];
export type DossierInsert = Database['public']['Tables']['dossiers']['Insert'];
export type Customer = Database['public']['Tables']['customers']['Row'];
// ... etc

// Business interfaces not directly mapped to a single table
export interface DossierDetail extends Dossier {
  parties: (DossierParty & { customer: Customer })[];
  assets: (DossierAsset & { asset: Asset })[];
  feeItems: DossierFeeItem[];
  checklist: DossierDocumentChecklist[];
  files: DossierFile[];
  stepHistory: DossierStepHistory[];
  issuedNumbers: IssuedNumber[];
  paymentAllocations: (PaymentAllocation & { payment: Payment })[];
}
```

### 6.3 Enum Types

`src/types/enums.ts` defines all status and category enums as TypeScript
`const` objects:

```typescript
export const DossierStatus = {
  NEW: 'NEW',
  ENTERING: 'ENTERING',
  DRAFTING: 'DRAFTING',
  WAITING_DOCUMENTS: 'WAITING_DOCUMENTS',
  READY_FOR_REVIEW: 'READY_FOR_REVIEW',
  WAITING_SIGN: 'WAITING_SIGN',
  SIGNED: 'SIGNED',
  ISSUED: 'ISSUED',
  WAITING_ARCHIVE: 'WAITING_ARCHIVE',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  REOPENED: 'REOPENED',
} as const;

export type DossierStatus = (typeof DossierStatus)[keyof typeof DossierStatus];

// FastServiceStatus, ArchiveStatus, PaymentStatus, PaymentMethod,
// AssetType, ExpenseStatus, PeriodClosingStatus, ReportExportStatus, etc.
```

---

## 7. Enforcement Strategy

### 7.1 ESLint Boundaries

Use `eslint-plugin-boundaries` (or equivalent) to enforce the dependency rules:

```json
{
  "rules": {
    "boundaries/element-types": [
      "error",
      {
        "default": "disallow",
        "rules": [
          { "from": "features/*", "allow": ["lib", "types", "components"] },
          {
            "from": "features/dossiers",
            "allow": [
              "features/customers",
              "features/assets",
              "features/workflow",
              "features/audit"
            ]
          }
          // ... per matrix above
        ]
      }
    ]
  }
}
```

### 7.2 Barrel Exports

Every feature module must export through `index.ts`. ESLint rule or a
`no-restricted-imports` pattern prevents deep imports:

```json
{
  "no-restricted-imports": [
    "error",
    {
      "patterns": [
        "src/features/*/components/*",
        "src/features/*/services/*",
        "src/features/*/hooks/*"
      ]
    }
  ]
}
```

### 7.3 Code Review Checklist

- [ ] Does this change introduce a new cross-feature import?
- [ ] Is the import direction compliant with the dependency matrix?
- [ ] Are database queries going through the feature's service, not direct?
- [ ] Is `createAdminClient()` used only in API routes?
