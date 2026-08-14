# 11 REPOSITORY MAP — File Structure & Feature Locations

**System**: NotaSys v2 — Notary Office Management System  
**Repository**: `https://github.com/sohnngoc/NotaSystem`

---

## 1. Directory Tree Overview

```
/Users/panya/Documents/Notary
├── .github/
│   └── workflows/          # GitHub Actions CI/CD (db-migrate.yml, typecheck.yml)
├── docs/
│   ├── adr/                # Architecture Decision Records (ADR-0001 to ADR-0003)
│   ├── architecture/       # Deep technical specs (SYSTEM_ARCHITECTURE, DOMAIN_MODEL, etc.)
│   ├── handoffs/           # Historical phase handoffs (P0, P1, P2 final handoffs)
│   ├── handover/           # Developer Handover Package (00_START_HERE to 18_HANDOVER)
│   └── OPEN_QUESTIONS.md   # Authoritative list of unresolved business questions
├── scripts/                # Database test & concurrency execution shell scripts
├── src/
│   ├── app/                # Next.js App Router (Pages, API Routes, Layouts)
│   │   ├── (auth)/         # Login page & auth layouts
│   │   ├── (dashboard)/    # All authenticated dashboard routes
│   │   ├── api/            # Route Handlers (/api/health, /api/search/global)
│   │   ├── globals.css     # Design tokens, variables & root styles
│   │   ├── layout.tsx      # Root application layout
│   │   └── middleware.ts   # Auth redirects & correlation ID header injection
│   ├── components/         # Shared UI components
│   │   ├── layout/         # Topbar, Sidebar, GlobalSearchInput
│   │   └── ui/             # StatusBadge, buttons, dialogs
│   ├── features/           # 18 Modular Business Features (Domain Services & Types)
│   │   ├── admin/          # Admin master data & settings
│   │   ├── appointments/   # Appointment scheduling & check-in
│   │   ├── archive/        # File storage signed access & archive events
│   │   ├── assets/         # Land/House & Vehicle asset management
│   │   ├── audit/          # Security audit trail logging
│   │   ├── auth/           # Authentication context & hooks
│   │   ├── certification/  # Signature certification fast service DTOs
│   │   ├── certified-copy/ # Certified copy fast service DTOs
│   │   ├── customers/      # Master customer directory & duplicate doc check
│   │   ├── dashboard/      # Executive overview widgets
│   │   ├── dossiers/       # Core Dossier Workspace & 6-tab UI logic
│   │   ├── fast-services/  # Fast Service transaction services (CERT, COPY, TRANS)
│   │   ├── intake/         # Reception intake & dossier creation
│   │   ├── numbering/      # Legal number sequence issuing
│   │   ├── payments/       # Fee summaries & payment allocations
│   │   ├── reports/        # Notary registers & financial reporting
│   │   ├── templates/      # Contract templates, versions, witness clauses
│   │   ├── translation/    # Legal translation fast service DTOs
│   │   └── workflow/       # 9-state FSM workflow engine & tasks
│   ├── lib/                # Infrastructure & Shared Helpers
│   │   ├── api/            # Custom API error handling & fetch wrappers
│   │   ├── auth/           # Permission code constants & RBAC hooks
│   │   ├── config/         # App constants
│   │   ├── i18n/           # Vietnamese labels dictionary (`vi.ts`)
│   │   ├── supabase/       # Supabase client wrappers (`server.ts`, `client.ts`, `admin.ts`)
│   │   ├── utils/          # Formatting helpers, Vietnamese unaccenting, correlation IDs
│   │   └── validation/     # Zod schema primitives
│   └── types/              # Database types (`database.ts`) & API envelopes
├── supabase/
│   ├── migrations/         # 24 SQL migration files (`00001_` to `00024_`)
│   ├── seed.sql            # Master seed data for development
│   └── tests/              # pgTAP SQL database & concurrency tests
├── package.json            # Dependencies, scripts, and build target
├── README.md               # Repository README
└── tsconfig.json           # TypeScript configuration
```

---

## 2. Where to Make Changes for Each Module

| If You Are Modifying...          | Edit Files In...                                                            | Barrel Export                         |
| -------------------------------- | --------------------------------------------------------------------------- | ------------------------------------- |
| **Intake / Dossier Creation**    | `src/app/(dashboard)/intake/`, `src/features/intake/`                       | `src/features/intake/index.ts`        |
| **Dossier Workspace & Tabs**     | `src/app/(dashboard)/dossiers/[id]/`, `src/features/dossiers/`              | `src/features/dossiers/index.ts`      |
| **Workflow States & Tasks**      | `src/features/workflow/services/workflow.service.ts`                        | `src/features/workflow/index.ts`      |
| **Customers & Documents**        | `src/app/(dashboard)/customers/`, `src/features/customers/`                 | `src/features/customers/index.ts`     |
| **Land & Vehicle Assets**        | `src/app/(dashboard)/assets/`, `src/features/assets/`                       | `src/features/assets/index.ts`        |
| **Appointments & Check-in**      | `src/app/(dashboard)/appointments/`, `src/features/appointments/`           | `src/features/appointments/index.ts`  |
| **Fast Services (Copy/Cert)**    | `src/app/(dashboard)/fast-services/`, `src/features/fast-services/`         | `src/features/fast-services/index.ts` |
| **Contract Templates & Witness** | `src/app/(dashboard)/admin/templates/`, `src/features/templates/`           | `src/features/templates/index.ts`     |
| **Legal Numbering & Sequences**  | `src/features/numbering/`                                                   | `src/features/numbering/index.ts`     |
| **Payments & Allocations**       | `src/app/(dashboard)/payments/`, `src/features/payments/`                   | `src/features/payments/index.ts`      |
| **Files & Archive Events**       | `src/app/(dashboard)/archive/`, `src/features/archive/`                     | `src/features/archive/index.ts`       |
| **Global Search**                | `src/components/layout/GlobalSearchInput.tsx`, `src/app/api/search/global/` | —                                     |
| **Database Schema / Migration**  | `supabase/migrations/`                                                      | Run `npm run db:types`                |
