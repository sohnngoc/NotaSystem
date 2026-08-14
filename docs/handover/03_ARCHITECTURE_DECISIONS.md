# 03 ARCHITECTURE DECISIONS — System ADRs & Design Principles

**System**: NotaSys v2 — Notary Office Management System  
**Reference Docs**: `docs/adr/ADR-0001-architecture-baseline.md`, `ADR-0002-database-security-baseline.md`, `ADR-0003-cloud-only-infrastructure.md`

---

## 1. Key Architectural Decisions (ADRs)

### ADR-0001: Modular Monolith in Next.js App Router

- **Decision**: Build NotaSys as a modular monolith using Next.js App Router and TypeScript.
- **Rationale**: Keeps domain logic in cohesive feature modules (`src/features/*`) with clear barrel exports (`index.ts`), preventing premature microservices complexity while maintaining strong modularity.

### ADR-0002: Database Security Baseline & RLS Everywhere

- **Decision**: Enforce Row-Level Security (RLS) on all public database tables and implement sensitive workflow actions via `SECURITY DEFINER` RPC functions with strict tenant (`organization_id`) checks.
- **Rationale**: Prevents data leaks across notary tenants, guarantees atomic state transitions, and enforces security at the PostgreSQL database boundary.

### ADR-0003: Cloud-Only Infrastructure Baseline

- **Decision**: Standardize on hosted cloud services: GitHub -> Vercel -> ONE Supabase Cloud PRIMARY project (`prztwexbafefsfutrrfs`). Eliminate Docker, local Supabase containers, and separate local PostgreSQL instances.
- **Rationale**: Ensures identical development and production environment behavior, eliminates local environment drift, and simplifies CI/CD.

---

## 2. Core Design Patterns & Invariants

```
                                  ┌────────────────────────┐
                                  │   Client Component     │
                                  └───────────┬────────────┘
                                              │ Calls Server Action / API
                                              ▼
                                  ┌────────────────────────┐
                                  │ Server Action / Route  │
                                  │ (User Supabase Context)│
                                  └───────────┬────────────┘
                                              │ Executes RPC / Query
                                              ▼
 ┌────────────────────────────────────────────────────────────────────────────────────────┐
 │ Supabase Cloud PostgreSQL                                                              │
 │                                                                                        │
 │ ┌───────────────────────┐   ┌────────────────────────┐   ┌───────────────────────────┐ │
 │ │  RLS Tenant Scoping   │   │ SECURITY DEFINER RPCs  │   │  Append-Only Audit Logs   │ │
 │ │ (organization_id)     │   │ (workflow / numbering) │   │ (audit_logs table)        │ │
 │ └───────────────────────┘   └────────────────────────┘   └───────────────────────────┘ │
 └────────────────────────────────────────────────────────────────────────────────────────┘
```

1. **Permission-based RBAC**:
   - Authorization relies on granular permission codes (e.g. `dossier:view:all`, `dossier:update:workflow`, `numbering:issue`). Hard-coded role checks like `if (user.role === 'ADMIN')` are strictly forbidden.
2. **Authoritative Workflow RPC Guard**:
   - Status updates for dossiers must execute through `rpc_transition_dossier_workflow`. Direct mutations of `dossiers.status` from client code are blocked by database trigger guards.
3. **Database-Atomic Numbering**:
   - Legal numbers (`issued_numbers`) are generated inside database RPCs using row locks on `number_sequences`, guaranteeing zero gap generation and zero duplicate numbers under concurrent requests.
4. **Fee != Revenue & Payment Allocation**:
   - `dossier_fee_summaries` records calculated charges. `payments` and `payment_allocations` record actual cash collected. A single payment can allocate funds across multiple dossiers. Revenue calculations MUST derive from `payment_allocations`.
5. **Source-Derived Legal Reporting Views**:
   - Legal registers (`v_legal_register`, `v_income_expense_daily`) are defined as SQL views joining underlying operational tables. No secondary duplicate reporting tables are maintained.
6. **Typed Relational Storage**:
   - File uploads attach via `dossier_files` (joining `files` table with `file_category` enum). Untyped polymorphic foreign keys (`entity_type`, `entity_id`) are prohibited.
7. **Dual FSM Aggregates**:
   - Notary Dossiers (9-state FSM) and Fast Services (5-state FSM) maintain independent state machines and business logic, preventing Fast Services from being misclassified as incomplete Notary Dossiers.
