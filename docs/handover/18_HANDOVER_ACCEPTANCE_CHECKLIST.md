# 18 HANDOVER ACCEPTANCE CHECKLIST — Developer Readiness Verification

**System**: NotaSys v2 — Notary Office Management System  
**Document Purpose**: Final checklist to verify that a new software engineer or AI agent is fully prepared to take over autonomous development.

---

## 1. Domain & Technical Knowledge Verification (16 Questions)

Before starting Phase 3 tasks, the new developer must be able to answer all 16 questions:

- [ ] **1. What is NotaSys v2?** An enterprise Notary Office Management System for Vietnamese notary public offices.
- [ ] **2. What business problem does it solve?** Streamlines complex notary dossier processing, reception intake, fast certification services, asset tracking, legal numbering, payment allocations, and statutory notary registers.
- [ ] **3. What is the current stack?** Next.js 16.3 App Router, TypeScript, Supabase Cloud PostgreSQL, Vercel.
- [ ] **4. Where is the database?** Hosted Supabase Cloud project (`prztwexbafefsfutrrfs`). No local Docker containers.
- [ ] **5. What phases are complete?** Phase 0 (Platform Baseline), Phase 1 (Core Workflow & Workspace), Phase 2 (Business Modules & Global Search).
- [ ] **6. What is the stable Git checkpoint?** Git tag `phase-2-complete` on branch `main`.
- [ ] **7. How does the Dossier FSM work?** 9-state FSM (`NEW` → `ENTERING` → `DRAFTING` → `READY_FOR_REVIEW` → `WAITING_SIGN` → `SIGNED` → `ISSUED` → `WAITING_ARCHIVE` → `COMPLETED`), plus `WAITING_DOCUMENTS` and `CANCELLED`.
- [ ] **8. How are Fast Services different?** Fast Services (Certification, Copy, Translation) execute a lightweight 5-state FSM (`RECEIVED` → `PROCESSING` → `READY` → `ISSUED` → `ARCHIVED`). They share database storage but are separate operational aggregates.
- [ ] **9. What is Current Step / Next Action?** Dynamic operational guidance derived from the workflow state and task checklist (`workflow_tasks`).
- [ ] **10. Why is Fee != Revenue?** `dossier_fee_summaries` records calculated charges; `payments` + `payment_allocations` record actual cash collected. Revenue reporting MUST calculate from `payment_allocations`.
- [ ] **11. How do payment allocations work?** A single customer payment receipt allocates money across one or more dossiers via `payment_allocations`.
- [ ] **12. How are legal numbers issued?** Atomically generated inside database RPC `rpc_issue_dossier_number` using row locks (`FOR UPDATE`) on `number_sequences`.
- [ ] **13. What security model is used?** Supabase Auth + RLS on all tables + granular permission codes (`PERMISSIONS` catalog).
- [ ] **14. What must never use service-role?** Client components and standard business routes must NEVER import `src/lib/supabase/admin.ts` or expose `SUPABASE_SERVICE_ROLE_KEY`.
- [ ] **15. What business rules remain unresolved?** Unresolved items in `docs/OPEN_QUESTIONS.md` (e.g. sequence prefix format, handwritten paper symbols). Developers MUST NOT guess or invent business rules.
- [ ] **16. What task comes next?** `P3-ARCH` (Phase 3 Architecture Design for Sensitive Business Logic).

---

## 2. Environment Technical Readiness

- [ ] **Repository Cloned**: `git clone https://github.com/sohnngoc/NotaSystem.git`
- [ ] **Tag Checked Out**: `git checkout phase-2-complete`
- [ ] **Dependencies Installed**: `npm ci`
- [ ] **Environment Configured**: `.env.local` filled with `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] **Quality Checks Pass**: `npm run format:check && npm run typecheck && npm run lint && npm run test && npm run build`
- [ ] **Dev Server Starts**: `npm run dev` running on [http://localhost:3000](http://localhost:3000)
- [ ] **Supabase Access Verified**: Able to query `prztwexbafefsfutrrfs`
- [ ] **Vercel Access Verified**: Access to Vercel deployment pipeline
