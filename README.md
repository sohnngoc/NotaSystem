# NotaSys v2

**Hệ thống quản lý toàn diện cho văn phòng công chứng**

A comprehensive management system for Vietnamese notary offices.

---

## Stack

| Component      | Service                           |
| -------------- | --------------------------------- |
| Application    | Next.js (Vercel)                  |
| Database       | Supabase — `prztwexbafefsfutrrfs` |
| Source control | GitHub — `sohnngoc/NotaSystem`    |

No Docker. No local containers.

---

## Prerequisites

| Tool         | Minimum Version |
| ------------ | --------------- |
| Node.js      | 24.15.0         |
| npm          | 11.12.1         |
| Supabase CLI | 2.x             |

---

## Quick Start

```bash
# Clone and install
npm install

# Set up environment — fill in values from Supabase dashboard
cp .env.example .env.local

# Start development server (connects to Supabase Cloud)
npm run dev
```

App runs at: http://localhost:3000

---

## Environment Setup

1. Open [Supabase Dashboard](https://supabase.com/dashboard/project/prztwexbafefsfutrrfs)
2. Go to **Settings → API**
3. Copy **Project URL** and **Publishable key** (or anon key) into `.env.local`
4. Copy **Secret key** (or service_role key) into `.env.local` — **server-side only**

---

## Available Commands

| Command                 | Description                                      |
| ----------------------- | ------------------------------------------------ |
| `npm run dev`           | Start Next.js dev server                         |
| `npm run build`         | Production build                                 |
| `npm run start`         | Start production server                          |
| `npm run typecheck`     | TypeScript type check (0 errors required)        |
| `npm run lint`          | ESLint (0 warnings allowed)                      |
| `npm run format`        | Format all files with Prettier                   |
| `npm run format:check`  | Check formatting                                 |
| `npm run test`          | Run unit tests (Vitest)                          |
| `npm run test:watch`    | Unit tests in watch mode                         |
| `npm run test:coverage` | Unit tests with coverage report                  |
| `npm run test:e2e`      | End-to-end tests (Playwright)                    |
| `npm run db:types`      | Regenerate TypeScript types from Supabase schema |

### Database Commands

```bash
# Apply migrations to linked Supabase project
supabase link --project-ref prztwexbafefsfutrrfs
supabase db push

# Generate TypeScript types
supabase gen types typescript \
  --project-id prztwexbafefsfutrrfs \
  --schema public > src/types/database.ts

# Run pgTAP database tests (requires SUPABASE_DB_PASSWORD)
export SUPABASE_DB_PASSWORD="..."
./scripts/run-db-tests.sh

# Run true concurrency test
./scripts/run-concurrency-test.sh
```

---

## Architecture

See `docs/architecture/` for all design documents:

| Document                                                                   | Content                                      |
| -------------------------------------------------------------------------- | -------------------------------------------- |
| [SYSTEM_ARCHITECTURE.md](docs/architecture/SYSTEM_ARCHITECTURE.md)         | Repository structure, data flow, error model |
| [DOMAIN_MODEL.md](docs/architecture/DOMAIN_MODEL.md)                       | Bounded contexts, aggregates, state machines |
| [DATABASE_ARCHITECTURE.md](docs/architecture/DATABASE_ARCHITECTURE.md)     | DB platform, conventions, tenant scoping     |
| [RLS_SECURITY_MODEL.md](docs/architecture/RLS_SECURITY_MODEL.md)           | Row-level security, permission catalog       |
| [RPC_CONTRACTS.md](docs/architecture/RPC_CONTRACTS.md)                     | SECURITY DEFINER function signatures         |
| [TEST_STRATEGY.md](docs/architecture/TEST_STRATEGY.md)                     | Testing pyramid and CI requirements          |
| [DEPLOYMENT_ENVIRONMENTS.md](docs/architecture/DEPLOYMENT_ENVIRONMENTS.md) | Environment and secrets reference            |

## ADRs

| ADR                                                         | Decision                                           |
| ----------------------------------------------------------- | -------------------------------------------------- |
| [ADR-0001](docs/adr/ADR-0001-architecture-baseline.md)      | Modular monolith, Next.js App Router, Supabase     |
| [ADR-0002](docs/adr/ADR-0002-database-security-baseline.md) | RLS everywhere, SECURITY DEFINER hardening         |
| [ADR-0003](docs/adr/ADR-0003-cloud-only-infrastructure.md)  | Cloud-only stack: Supabase Cloud + GitHub + Vercel |

---

## Repository Structure

```
/
├── .github/workflows/    # CI/CD pipelines
├── docs/
│   ├── architecture/     # Architecture design documents
│   ├── adr/              # Architecture Decision Records
│   ├── handoffs/         # Phase handoff documents
│   └── OPEN_QUESTIONS.md # Unresolved business questions
├── scripts/              # Database migration and test scripts
├── src/
│   ├── app/              # Next.js App Router
│   │   ├── (auth)/       # Login page
│   │   ├── (dashboard)/  # All authenticated pages
│   │   └── api/          # API Route Handlers
│   ├── components/       # Shared UI components
│   ├── features/         # 18 business feature modules
│   ├── lib/              # Shared infrastructure
│   │   ├── api/          # Error types, fetch wrapper
│   │   ├── auth/         # Auth context, hooks, permissions
│   │   ├── config/       # App constants
│   │   ├── i18n/         # Vietnamese labels
│   │   ├── supabase/     # Client wrappers
│   │   ├── utils/        # format, vietnamese, correlation
│   │   └── validation/   # Zod primitives
│   ├── middleware.ts      # Auth redirect + correlationId
│   └── types/            # Database type, API envelope
├── supabase/
│   ├── migrations/       # SQL migrations
│   └── functions/        # Edge functions (future)
└── tests/e2e/            # Playwright E2E tests
```

---

## Key Rules

1. **`src/lib/supabase/admin.ts` is server-only** — never import in Client Components
2. **`SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` never in `NEXT_PUBLIC_*`**
3. **Business status enums live in `src/features/{module}/types.ts`** — not in `src/types/`
4. **Feature deep imports are forbidden** — use barrel `index.ts` only
5. **Permission checks use permission codes from `PERMISSIONS` constant** — never `if (role === 'X')`
6. **Never reset or truncate the Supabase database once production data exists**

---

## Phase Status

| Phase     | Scope / Deliverable                         | Status                       |
| --------- | ------------------------------------------- | ---------------------------- |
| P0-FINAL  | Core Infrastructure & Database Baseline     | ✅ Approved                  |
| P1-FINAL  | Workflow Engine & Dossier Workspace (P1)    | ✅ Approved                  |
| P2-FINAL  | Business Modules & Search Foundation (P2)   | ✅ Approved                  |
| **P3-O1** | **Finance, Legal Registers & Reports (P3)** | **🟡 Staged for next phase** |

---

## Open Questions

See [docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md) for unresolved business questions.
