# 16 PROJECT DECISION TIMELINE — Curated Decision History

**System**: NotaSys v2 — Notary Office Management System  
**Document Purpose**: Reconstruct major architectural, infrastructure, and domain decisions made throughout project development.

---

## 1. Decision Timeline

| Milestone / Task                         | Date / Stage | Major Decision & Rationale                                                                                                                 | Affected Components                                        | Source Reference                             |
| ---------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- | -------------------------------------------- |
| **Initial Requirements**                 | Aug 2026     | Re-architect legacy NotaSys into a modern Next.js 16 + Supabase Cloud system for Vietnamese notary public offices.                         | Entire system                                              | Requirement / BRD                            |
| **P0-O1 Architecture Baseline**          | Aug 2026     | Adopt Modular Monolith architecture, Next.js App Router, Supabase Auth, and RLS security model.                                            | Architecture baseline                                      | `docs/adr/ADR-0001`                          |
| **P0-O2 DB Architecture**                | Aug 2026     | Design 20 core SQL migrations (00001–00020) covering tenant scoping, RBAC, master data, dossiers, and finance.                             | `supabase/migrations/`                                     | `docs/architecture/DATABASE_ARCHITECTURE.md` |
| **P0-O2R Corrections**                   | Aug 2026     | Harden SECURITY DEFINER RPCs for workflow and numbering to prevent tenant data leakage.                                                    | `00019_rpc_functions.sql`                                  | `docs/handoffs/P0-O2R.md`                    |
| **Infrastructure Simplification**        | Aug 2026     | **ADR-0003**: Eliminate Docker and local containers. Standardize on ONE Supabase Cloud PRIMARY project (`prztwexbafefsfutrrfs`).           | Deployment topology                                        | `docs/adr/ADR-0003`                          |
| **P0-S1 & P0-S2 Bootstrap**              | Aug 2026     | Bootstrap Next.js App Router, setup UI design system in `globals.css`, and execute schema migration 00001–00020.                           | App shell & DB                                             | `docs/handoffs/PHASE-0-FINAL.md`             |
| **P1-O1 Workflow Design**                | Aug 2026     | Define 9-State Notary Dossier FSM vs 5-State Fast Service FSM. Establish RPC workflow transition guard.                                    | `src/features/workflow/`                                   | `docs/handoffs/P1-O1.md`                     |
| **P1 Execution (P1-S1 to P1-S3)**        | Aug 2026     | Build Reception Intake, Dossier List, and interactive 6-tab Dossier Workspace.                                                             | `src/app/(dashboard)/dossiers/`                            | `docs/handoffs/PHASE-1-FINAL.md`             |
| **P2 Business Modules (P2-S1 to P2-S5)** | Aug 2026     | Implement Customers (CCCD duplicate check), Assets (Land GCN & Vehicle plates), Appointments, Templates, Fast Services, and Global Search. | `src/features/customers`, `assets`, `templates`, `archive` | `docs/handoffs/PHASE-2-FINAL.md`             |
| **P2 Housekeeping & Git Tag**            | Aug 2026     | Clean placeholders, format codebase, verify 38/38 unit tests & 35/35 routes build. Tag `phase-2-complete` and push to GitHub.              | Repository baseline                                        | Git tag `phase-2-complete`                   |

---

## 2. Architectural Pivot Rationale

### Single Primary Supabase Project (ADR-0003)

- **Problem**: Early proposals suggested running local Docker PostgreSQL and multiple Supabase instances for local dev vs testing vs production.
- **Pivot**: Switched to a single hosted Supabase Cloud project (`prztwexbafefsfutrrfs`).
- **Benefit**: Eliminates local environment drift, ensures identical RLS and RPC behavior across all developer workstations, and reduces local tooling overhead.
