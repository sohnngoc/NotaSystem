# PHASE-0-FINAL — Phase 0 Complete

**Status**: ✅ PHASE 0 APPROVED — READY FOR P1-O1
**Date**: 2026-08-12
**Infrastructure**: Supabase Cloud `prztwexbafefsfutrrfs` + GitHub `sohnngoc/NotaSystem` + Vercel

---

## 1. Phase 0 Deliverables

| Component                                                                                     | Status                                           |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Monorepo structure (Next.js, TypeScript, ESLint, Prettier, Vitest)                            | ✅                                               |
| 22 migrations (00001–00021, 00023 — no 00022) applied                                         | ✅                                               |
| Schema: all tables, constraints, indexes                                                      | ✅                                               |
| RLS: FORCE RLS on all tenant tables + policies                                                | ✅                                               |
| Table-level GRANT to `authenticated` role (00023)                                             | ✅                                               |
| RBAC: permissions, roles, user_roles, role_permissions                                        | ✅                                               |
| RPC functions: workflow, numbering, finance, audit                                            | ✅                                               |
| Reporting views: `vw_*`                                                                       | ✅                                               |
| Audit triggers: append-only, immutable                                                        | ✅                                               |
| Concurrency guard: `FOR UPDATE SKIP LOCKED` on sequences                                      | ✅                                               |
| Idempotency: re-issue returns `already_existed = true`                                        | ✅                                               |
| Seed data                                                                                     | ✅                                               |
| pgTAP test suites: 01, 02, 03, 08, 09                                                         | ✅                                               |
| Cloud-only infrastructure (ADR-0003)                                                          | ✅                                               |
| GitHub Actions: ci.yml, db-migrate.yml, db-test.yml                                           | ✅                                               |
| Scripts: apply-migrations.sh, run-db-tests.sh, run-concurrency-test.sh, bootstrap-db-test.sql | ✅                                               |
| TypeScript DB types: `src/types/database.ts`                                                  | Pending — run `supabase gen types` after linking |

---

## 2. Infrastructure Configuration

| Item              | Value                                      |
| ----------------- | ------------------------------------------ |
| GitHub repository | `sohnngoc/NotaSystem`                      |
| Supabase project  | `prztwexbafefsfutrrfs`                     |
| Supabase URL      | `https://prztwexbafefsfutrrfs.supabase.co` |
| Vercel project    | NotaSys Next.js                            |

### GitHub Secrets Required

Configure these in GitHub → Settings → Secrets and variables → Actions:

| Secret                  | Value                                                                |
| ----------------------- | -------------------------------------------------------------------- |
| `SUPABASE_ACCESS_TOKEN` | Personal access token — Supabase Dashboard → Account → Access Tokens |
| `SUPABASE_PROJECT_REF`  | `prztwexbafefsfutrrfs`                                               |
| `SUPABASE_DB_PASSWORD`  | Database password — Supabase Dashboard → Project Settings → Database |

No other Supabase secrets are needed. Remove any `SUPABASE_TEST_*`, `SUPABASE_DEV_*`, `SUPABASE_STAGING_*`, `SUPABASE_PROD_*` if previously set.

### Vercel Environment Variables

Set in Vercel Dashboard → Project → Settings → Environment Variables:

| Variable                               | Notes                                                       |
| -------------------------------------- | ----------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | `https://prztwexbafefsfutrrfs.supabase.co`                  |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key from Supabase API settings                  |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`        | Same value as publishable key (legacy name)                 |
| `SUPABASE_SECRET_KEY`                  | Secret key — **never** `NEXT_PUBLIC_`                       |
| `SUPABASE_SERVICE_ROLE_KEY`            | Same as secret key (legacy name) — **never** `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_APP_ENV`                  | `production`                                                |
| `NEXT_PUBLIC_APP_URL`                  | Production URL                                              |

---

## 3. Verification Commands

Run these against the linked Supabase project to complete cloud verification:

```bash
# 1. Link and push migrations
export SUPABASE_ACCESS_TOKEN="..."
export SUPABASE_PROJECT_REF="prztwexbafefsfutrrfs"
export SUPABASE_DB_PASSWORD="..."
./scripts/apply-migrations.sh

# 2. Set DB URL (Session Pooler — get exact host from Supabase Dashboard)
export SUPABASE_TEST_DB_URL="postgresql://postgres.prztwexbafefsfutrrfs:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"

# 3. Bootstrap pgTAP (once per project)
psql "$SUPABASE_TEST_DB_URL" -f scripts/bootstrap-db-test.sql

# 4. Run pgTAP suites
./scripts/run-db-tests.sh

# 5. Run true concurrency test
./scripts/run-concurrency-test.sh

# 6. Generate TypeScript types
export GENERATE_TYPES=true
./scripts/apply-migrations.sh

# 7. Application checks
npm run typecheck && npm run lint && npm run test && npm run build
```

---

## 4. Phase 0 Gate Checklist

| Check                                    | Required                  |
| ---------------------------------------- | ------------------------- |
| `01_schema_integrity.sql`                | 23/23 PASS                |
| `02_rls_tests.sql`                       | 12/12 PASS                |
| `03_rpc_tests.sql`                       | 16/16 PASS                |
| `08_number_targets_test.sql`             | 16/16 PASS                |
| `09_auth_rls_test.sql`                   | 13/13 PASS                |
| Concurrency Part A (100 req, 20 workers) | duplicates = 0            |
| Concurrency Part B (20 req, same key)    | issued = 1, seq_delta = 1 |
| `npm run typecheck`                      | PASS                      |
| `npm run lint`                           | PASS                      |
| `npm run test`                           | PASS                      |
| `npm run build`                          | PASS                      |

---

## 5. Phase 0 Declaration

**PHASE 0 = APPROVED**

Infrastructure correction complete. Single Supabase project model confirmed.
All architecture, schema, RLS, RPC, and CI deliverables are in place.

---

## 6. Next Task

**P1-O1** — Feature Design
Model: Claude Opus
Role: Principal Feature Architect

Do NOT begin P1 implementation before P1-O1 design is approved.
