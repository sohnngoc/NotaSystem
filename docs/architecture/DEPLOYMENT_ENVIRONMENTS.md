# NotaSys v2 — Deployment Environments

> Cloud-only, single-project infrastructure per ADR-0003.
> GitHub: `sohnngoc/NotaSystem`
> Supabase: `prztwexbafefsfutrrfs`
> Vercel: NotaSys Next.js

---

## 1. Infrastructure Overview

NotaSys uses **one Supabase project** for all environments.
There are no separate TEST, DEV, STAGING, or PROD projects.

| Component      | Service        | Identifier             |
| -------------- | -------------- | ---------------------- |
| Database       | Supabase Cloud | `prztwexbafefsfutrrfs` |
| App hosting    | Vercel         | NotaSys Next.js        |
| Source control | GitHub         | `sohnngoc/NotaSystem`  |

Multi-tenant data isolation is enforced by Row Level Security (RLS), not by
separate database projects.

---

## 2. Migration Strategy

All migrations live in `supabase/migrations/` and are applied to the single
Supabase project.

| Trigger                    | Action                                            |
| -------------------------- | ------------------------------------------------- |
| PR with migration changes  | Dry-run diff (`supabase db diff`) — no deployment |
| Developer push             | `supabase db push` against `prztwexbafefsfutrrfs` |
| Post-go-live schema change | Forward-only reviewed migration — PR required     |

**Rule**: Migrations are never edited after being applied.
New migrations must be additive or use backward-compatible alterations.

### Apply Migrations

```bash
# Link once
supabase link --project-ref prztwexbafefsfutrrfs

# Push all pending migrations
supabase db push
```

### Generate TypeScript Types

```bash
supabase gen types typescript \
  --project-id prztwexbafefsfutrrfs \
  --schema public \
  > src/types/database.ts
```

---

## 3. Data Safety Rules

| Phase                         | Allowed                                                                                                      |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Before production data exists | Development/demo data may be created, modified, or cleaned up                                                |
| After production data exists  | Forward-only migrations only. **NEVER** reset, truncate, drop production tables, or run destructive fixtures |

Concurrency test scripts (`scripts/run-concurrency-test.sh`) use a unique
`TEST_RUN_ID` per run and clean up only their own test data. They are safe
to run against the primary database before production data exists.

---

## 4. Environment Variables

### 4.1 Required Variables

| Variable                               | Value                                      | Sensitive? | Used In          |
| -------------------------------------- | ------------------------------------------ | ---------- | ---------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | `https://prztwexbafefsfutrrfs.supabase.co` | No         | All              |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key from dashboard             | No         | Browser + server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`        | Same as publishable key (legacy name)      | No         | Legacy codebase  |
| `SUPABASE_SECRET_KEY`                  | Secret key from dashboard                  | **Yes**    | Server-only      |
| `SUPABASE_SERVICE_ROLE_KEY`            | Same as secret key (legacy name)           | **Yes**    | Legacy codebase  |
| `NEXT_PUBLIC_APP_ENV`                  | `development` / `production`               | No         | All              |
| `NEXT_PUBLIC_APP_URL`                  | `http://localhost:3000` / production URL   | No         | All              |
| `REPORT_EXPORT_BUCKET`                 | `notasys-reports`                          | No         | Server           |
| `FILE_STORAGE_BUCKET`                  | `notasys-files`                            | No         | Server           |

### 4.2 Key: NEVER expose via `NEXT_PUBLIC_*`

`SUPABASE_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are **server-side only**.
Used exclusively in `src/lib/supabase/admin.ts`.

### 4.3 `.env.example`

See [.env.example](../../.env.example) for the full template.

```bash
NEXT_PUBLIC_SUPABASE_URL=https://prztwexbafefsfutrrfs.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key-here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here     # legacy
SUPABASE_SECRET_KEY=your-secret-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here  # legacy
NEXT_PUBLIC_APP_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4.4 Secret Storage

| Location                     | What Goes There                              |
| ---------------------------- | -------------------------------------------- |
| `.env.local` (gitignored)    | Local developer secrets                      |
| Vercel Environment Variables | Production secrets — set in Vercel dashboard |
| GitHub Secrets               | CI/CD secrets — see §5                       |

---

## 5. GitHub Secrets

| Secret                  | Description                                                          |
| ----------------------- | -------------------------------------------------------------------- |
| `SUPABASE_ACCESS_TOKEN` | Personal access token — Supabase Dashboard → Account → Access Tokens |
| `SUPABASE_PROJECT_REF`  | `prztwexbafefsfutrrfs`                                               |
| `SUPABASE_DB_PASSWORD`  | Database password — Supabase Dashboard → Project Settings → Database |

No `SUPABASE_TEST_*`, `SUPABASE_DEV_*`, `SUPABASE_STAGING_*`, or
`SUPABASE_PROD_*` secrets are used.

---

## 6. Vercel Configuration

Set in Vercel Dashboard → Project → Settings → Environment Variables:

| Variable                               | Value                                                |
| -------------------------------------- | ---------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | `https://prztwexbafefsfutrrfs.supabase.co`           |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key                                      |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`        | Anon key (legacy)                                    |
| `SUPABASE_SECRET_KEY`                  | Secret key — **never** `NEXT_PUBLIC_`                |
| `SUPABASE_SERVICE_ROLE_KEY`            | Service role key (legacy) — **never** `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_APP_ENV`                  | `production`                                         |
| `NEXT_PUBLIC_APP_URL`                  | Production URL                                       |

---

## 7. CI Workflow Summary

| Workflow          | File             | Trigger                                | Action                                     |
| ----------------- | ---------------- | -------------------------------------- | ------------------------------------------ |
| Quality + Build   | `ci.yml`         | Every PR                               | typecheck, lint, format, unit tests, build |
| Migration dry-run | `db-migrate.yml` | PR with migration changes              | `supabase db diff` — no deployment         |
| Database tests    | `db-test.yml`    | PR/push with migration or test changes | pgTAP + concurrency via Session Pooler     |
