# 08 DEPLOYMENT RUNBOOK — Infrastructure & Cloud Operations

**System**: NotaSys v2 — Notary Office Management System  
**Application Platform**: Vercel (Next.js 16.3 App Router)  
**Database Platform**: Supabase Cloud PostgreSQL  
**Supabase Project Ref**: `prztwexbafefsfutrrfs`  
**GitHub Repository**: `https://github.com/sohnngoc/NotaSystem`

---

## 1. Infrastructure Architecture

NotaSys operates entirely on a **Cloud-Only** deployment topology:

```
┌──────────────────────────┐
│      GitHub Push         │
│  (sohnngoc/NotaSystem)   │
└────────────┬─────────────┘
             │
             ├──────────────────────────────────────────┐
             ▼                                          ▼
┌──────────────────────────┐              ┌──────────────────────────┐
│    Vercel Deployment     │              │  GitHub Actions Workflow │
│   (Next.js Web App)      │              │  (.github/workflows/)    │
└────────────┬─────────────┘              └─────────────┬────────────┘
             │                                          │
             │ HTTPS API Calls                          │ Supabase CLI Migration
             ▼                                          ▼
┌──────────────────────────────────────────────────────────────────┐
│ Supabase Cloud PRIMARY Database (ref: prztwexbafefsfutrrfs)       │
└──────────────────────────────────────────────────────────────────┘
```

---

## 2. Environment Variables Reference

Configure environment variables in **Vercel Project Settings** and local `.env.local`.

> [!CAUTION]
> **NEVER EXPOSE `SUPABASE_SERVICE_ROLE_KEY` TO CLIENT CODE.**
> Any environment variable prefixed with `NEXT_PUBLIC_` is bundled into browser JavaScript. `SUPABASE_SERVICE_ROLE_KEY` must remain server-side only.

| Environment Variable Name       | Scope                    | Description                                                       |
| ------------------------------- | ------------------------ | ----------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Public (Client + Server) | Supabase project URL (`https://prztwexbafefsfutrrfs.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (Client + Server) | Supabase publishable / anon API key                               |
| `SUPABASE_SERVICE_ROLE_KEY`     | Secret (Server Only)     | Supabase service_role key (used ONLY in admin server tasks)       |

### GitHub Secrets for CI/CD Pipeline:

- `SUPABASE_PROJECT_REF`: `prztwexbafefsfutrrfs`
- `SUPABASE_ACCESS_TOKEN`: Supabase Personal Access Token for CLI deployment

---

## 3. Database Migration Deployment Workflow

Database schema updates are managed via Supabase CLI and GitHub Actions:

```bash
# 1. Link to Supabase Cloud project
supabase link --project-ref prztwexbafefsfutrrfs

# 2. Review pending local migrations in supabase/migrations/
supabase db diff

# 3. Apply migrations to hosted Supabase database
supabase db push

# 4. Regenerate TypeScript database types
supabase gen types typescript --project-id prztwexbafefsfutrrfs --schema public > src/types/database.ts
```

Automated Migration Workflow (`.github/workflows/db-migrate.yml`):

- Triggers on push to `main` branch when `supabase/migrations/**` files are updated.
- Executes `supabase db push` against `prztwexbafefsfutrrfs`.

---

## 4. Production Backup & Disaster Recovery

- **Supabase Point-in-Time Recovery (PITR)**: Enabled on Supabase Cloud for continuous database WAL archiving.
- **Vercel Instant Rollback**: Redeploy previous immutable build deployments directly from the Vercel Dashboard if application bugs occur.
- **Git Checkpoints**: Stable releases are tagged in git (`phase-2-complete`).
