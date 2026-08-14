# 00 START HERE — Developer Onboarding & Project Overview

**System**: NotaSys v2 — Notary Office Management System (Hệ thống quản lý toàn diện cho văn phòng công chứng)  
**Target Audience**: New Software Engineers, Lead Architects, AI Autonomous Agents  
**Target Reading Time**: ~15 minutes

---

## 1. What is NotaSys v2?

NotaSys v2 is an enterprise-grade Notary Office Management System built specifically for modern Vietnamese notary public offices (Văn phòng công chứng). It manages the complete lifecycle of legal notarization operations, fast reception services (certification, certified copy, translation), land & vehicle asset tracking, customer records, workflow state machines, legal numbering, payment allocations, archive digitization, and legal compliance reports.

---

## 2. Infrastructure & Technical Stack

NotaSys operates under a **Cloud-Only** architecture. There are **NO Docker containers**, **NO local Supabase instances**, and **NO separate TEST/STAGING database clusters**.

| Component                 | Service / Platform                                 | Authority & Reference                                |
| ------------------------- | -------------------------------------------------- | ---------------------------------------------------- |
| **Application Framework** | Next.js 16.3 (App Router, React Server Components) | Hosted on Vercel                                     |
| **Database & Backend**    | Supabase Cloud PostgreSQL                          | Ref: `prztwexbafefsfutrrfs` (Project: NotaSys)       |
| **Source Control**        | GitHub                                             | Repository: `https://github.com/sohnngoc/NotaSystem` |
| **Stable Checkpoint**     | Git Tag                                            | `phase-2-complete`                                   |

> [!IMPORTANT]
> The single Supabase Cloud project (`prztwexbafefsfutrrfs`) is used during development and will become the production database. **NEVER run `supabase db reset`, `TRUNCATE`, or destructive migrations against this database.**

---

## 3. Completed Project Phases & Current Status

| Phase       | Description                             | Scope & Verification                                                      | Status                     |
| ----------- | --------------------------------------- | ------------------------------------------------------------------------- | -------------------------- |
| **Phase 0** | Core Infrastructure & Database Baseline | Schema 00001–00024, RLS, RPCs, pgTAP tests, concurrency safeguards        | ✅ APPROVED                |
| **Phase 1** | Workflow Engine & Dossier Workspace     | FSM engine, Intake, Dossier Workspace, tasks, next action                 | ✅ APPROVED                |
| **Phase 2** | Business Modules & Search Foundation    | Customers, Assets, Appointments, Templates, Fast Services, Global Search  | ✅ APPROVED                |
| **Phase 3** | Sensitive Business Logic                | Legal Numbering, Payments, Allocations, Expenses, Reconciliation, Reports | 🟡 **NEXT TASK (P3-ARCH)** |
| **Phase 4** | Management & Production Release         | Executive dashboards, UX polish, performance, final launch                | ⏳ Not Started             |

---

## 4. Critical Core Invariants (MUST READ)

1. **TWO SEPARATE OPERATIONAL AGGREGATES**:
   - **Complex Notary Dossier**: Sale/purchase, donation, authorization, mortgage, real estate, vehicle transfers (`dossiers` table, 9-state FSM).
   - **Fast Service Transaction**: Certification (`CERT`), Certified Copy (`COPY`), Translation (`TRANS`) (`is_fast_service = true`, 5-state FSM). Fast Services are NOT fake dossiers.
2. **WORKFLOW MUTATION VIA RPC ONLY**:
   - Frontend components MUST NEVER directly update `dossiers.status`. All status transitions must be executed through authoritative database RPCs (`rpc_transition_dossier_workflow`).
3. **FEE IS NOT REVENUE**:
   - `dossier_fee_summaries` represents calculated fees. `payments` + `payment_allocations` represent actual money collected. Revenue reporting MUST calculate from `payment_allocations`.
4. **DATABASE-ATOMIC NUMBERING**:
   - Legal notary numbers (`issued_numbers`) are assigned atomically via database sequence locks. Sequence counters MUST NOT be modified from client code.
5. **PERMISSION-BASED AUTHORIZATION**:
   - Access control relies strictly on permission codes (`PERMISSIONS` catalog) evaluated via RLS and profile permissions. Do NOT authorize using hard-coded role names (`if (role === 'ADMIN')`).
6. **RLS & USER CONTEXT**:
   - Application requests must execute under the authenticated user's Supabase context (`createClient()`). NEVER bypass security using `SUPABASE_SERVICE_ROLE_KEY` in normal business routes.

---

## 5. Document Reading Order

To understand the full codebase efficiently, read the handover package in this sequence:

1. [00_START_HERE.md](file:///Users/panya/Documents/Notary/docs/handover/00_START_HERE.md) _(You are here)_
2. [01_SYSTEM_OVERVIEW.md](file:///Users/panya/Documents/Notary/docs/handover/01_SYSTEM_OVERVIEW.md) — Business architecture & module mapping
3. [02_CURRENT_STATE.md](file:///Users/panya/Documents/Notary/docs/handover/02_CURRENT_STATE.md) — Implementation inventory & verified baseline
4. [03_ARCHITECTURE_DECISIONS.md](file:///Users/panya/Documents/Notary/docs/handover/03_ARCHITECTURE_DECISIONS.md) — ADR summary & system rules
5. [04_DATABASE_AND_SUPABASE.md](file:///Users/panya/Documents/Notary/docs/handover/04_DATABASE_AND_SUPABASE.md) — Schema, RLS, RPCs, & migration policy
6. [05_BUSINESS_RULES.md](file:///Users/panya/Documents/Notary/docs/handover/05_BUSINESS_RULES.md) — Detailed domain invariants
7. [06_ROADMAP.md](file:///Users/panya/Documents/Notary/docs/handover/06_ROADMAP.md) — Roadmap for Phase 3 and Phase 4
8. [07_OPEN_QUESTIONS.md](file:///Users/panya/Documents/Notary/docs/handover/07_OPEN_QUESTIONS.md) — Unresolved business rules & rules against guessing
9. [08_DEPLOYMENT_RUNBOOK.md](file:///Users/panya/Documents/Notary/docs/handover/08_DEPLOYMENT_RUNBOOK.md) — Vercel + Supabase Cloud operations
10. [09_DEV_ONBOARDING.md](file:///Users/panya/Documents/Notary/docs/handover/09_DEV_ONBOARDING.md) — Step-by-step setup guide for new developers
11. [10_AI_BOOTSTRAP_PROMPT.md](file:///Users/panya/Documents/Notary/docs/handover/10_AI_BOOTSTRAP_PROMPT.md) — Pasteable prompt for AI coding agents
12. [11_REPOSITORY_MAP.md](file:///Users/panya/Documents/Notary/docs/handover/11_REPOSITORY_MAP.md) — Directory map & where to make changes

---

## 6. Immediate Next Task

The immediate next task in the project pipeline is **`P3-ARCH`** (Phase 3 Architecture Design for Sensitive Business Logic: Legal Numbering, Fee/Revenue Allocations, Cash Balance, Period Closing, Audit, and Legal Registers).

- **Recommended AI Model**: Claude Opus 4.6 Thinking (Fallback: Gemini 3.1 Pro High)
- **Execution Model after Approval**: Claude Sonnet 4.6 Thinking (Fallback: Gemini 3.6 Flash High)

---

> [!WARNING]
> DO NOT commit secret keys (`SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, DB passwords) into git or document files. Refer to environment variables by NAME ONLY.
