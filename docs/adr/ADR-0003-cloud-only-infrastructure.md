# ADR-0003: Cloud-Only Infrastructure — Single Supabase Project

**Status**: Accepted
**Date**: 2026-08-12
**Deciders**: Project Owner, Principal Architect

---

## Context

NotaSys v2 requires a simple, maintainable infrastructure that eliminates
local environment complexity while preserving full schema reproducibility
and migration traceability.

An earlier version of this ADR described a multi-project topology
(TEST / DEV / STAGING / PROD). That model was superseded by the
authoritative single-project configuration below.

## Decision

**NotaSys v2 uses a single-project, cloud-only infrastructure stack:**

| Component      | Service        | Identifier             |
| -------------- | -------------- | ---------------------- |
| Database       | Supabase Cloud | `prztwexbafefsfutrrfs` |
| Application    | Vercel         | NotaSys Next.js        |
| Source control | GitHub         | `sohnngoc/NotaSystem`  |

**Docker is eliminated** from development, CI, and deployment.

### Single Supabase Project

There is **one** Supabase project. It serves all environments via a single
hosted PostgreSQL database. This project will become the production database
after go-live.

```
prztwexbafefsfutrrfs   ← primary database (development → production)
```

Multi-tenant isolation (Org A ≠ Org B) is enforced by RLS at the application
layer, not by separate database projects.

### Migration Strategy

Migrations are source-controlled in `supabase/migrations/` and applied to
the single project:

| Event                     | Action                            | Automation          |
| ------------------------- | --------------------------------- | ------------------- |
| PR with migration changes | Dry-run diff (`supabase db diff`) | Auto (CI)           |
| Manual / scheduled push   | `supabase db push`                | Developer-initiated |
| Production schema change  | Forward-only reviewed migration   | PR review required  |

### Data Safety Rules

| Phase                        | Rule                                                     |
| ---------------------------- | -------------------------------------------------------- |
| Before production data       | Development/demo data may be modified                    |
| After production data exists | NEVER reset, truncate, drop, or replace data for testing |

### Keys

Supabase currently issues two key types:

| Key                       | Variable                                                                                       | Used In          |
| ------------------------- | ---------------------------------------------------------------------------------------------- | ---------------- |
| Publishable key (anon)    | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (preferred) or `NEXT_PUBLIC_SUPABASE_ANON_KEY` (legacy) | Browser + server |
| Secret key (service_role) | `SUPABASE_SECRET_KEY` (preferred) or `SUPABASE_SERVICE_ROLE_KEY` (legacy)                      | Server-only      |

The secret key is **never** exposed via `NEXT_PUBLIC_*`.

## Required GitHub Secrets

| Secret                  | Value                                                                |
| ----------------------- | -------------------------------------------------------------------- |
| `SUPABASE_ACCESS_TOKEN` | Personal access token (Supabase Dashboard → Account → Access Tokens) |
| `SUPABASE_PROJECT_REF`  | `prztwexbafefsfutrrfs`                                               |
| `SUPABASE_DB_PASSWORD`  | Database password (Supabase Dashboard → Project Settings → Database) |

## Consequences

### Positive

- Zero Docker dependency anywhere in the stack
- Single source of truth for schema state
- Development and production share identical PostgreSQL behaviour
- Simple onboarding: `cp .env.example .env.local`, fill keys, `npm run dev`

### Negative

- No schema environment isolation between dev and prod work
- Destructive migrations require extra care (forward-only after go-live)
- Shared database means careless seed operations could affect real data

### Mitigations

- All seeds use deterministic UUIDs and `ON CONFLICT DO NOTHING`
- Concurrency test scripts use `TEST_RUN_ID` isolation and cleanup their own data
- GitHub Actions migration jobs are gated behind PR review

## Supersedes

- Multi-project topology (TEST / DEV / STAGING / PROD) described in earlier draft of ADR-0003 (2026-08-11)
