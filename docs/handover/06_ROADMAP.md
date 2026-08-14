# 06 ROADMAP — Project Roadmap & AI Agent Instructions

**System**: NotaSys v2 — Notary Office Management System  
**Current Checkpoint**: `phase-2-complete`  
**Next Task**: `P3-ARCH` (Phase 3 Architecture Design)

---

## 1. Multi-Phase Development Roadmap

```
┌──────────────────────────┐    ┌──────────────────────────┐    ┌──────────────────────────┐
│  Phase 0: Foundation     │ ──►│  Phase 1: Core Workflow  │ ──►│  Phase 2: Business Modules│
│  - DB Schema 00001–00024 │    │  - Intake & Workspace    │    │  - Customers & Assets    │
│  - RLS Policies & RPCs   │    │  - 9-State & 5-State FSMs│    │  - Appointments & Search │
│  ✅ COMPLETE             │    │  ✅ COMPLETE             │    │  ✅ COMPLETE             │
└──────────────────────────┘    └──────────────────────────┘    └──────────────────────────┘
                                                                             │
                                                                             ▼
┌──────────────────────────┐    ┌──────────────────────────┐    ┌──────────────────────────┐
│  Phase 4: Launch Gate    │ ◄──│  Reports & Analytics     │ ◄──│ Phase 3: Sensitive Logic │
│  - Executive Dashboard   │    │  - Legal Registers Book  │    │  - Atomic Legal Numbering│
│  - UX & Performance      │    │  - Income/Expense Daily  │    │  - Payment Allocations   │
│  ⏳ Staged               │    │  🟡 NEXT                 │    │  🟡 NEXT TASK (P3-ARCH)  │
└──────────────────────────┘    └──────────────────────────┘    └──────────────────────────┘
```

---

## 2. Phase 3 Detailed Scope (Sensitive Business Logic)

Phase 3 implements critical financial and legal compliance engines. Because these modules handle legally binding notary book numbers and money allocations, Phase 3 MUST be executed with strict architectural oversight.

### Key Scope Items:

1. **Legal Numbering Engine (`numbering`)**:
   - Production UI for automatic number issuance during workflow transition `SIGNED` → `ISSUED`.
   - Sequence counter management, year-end reset policy, prefix/suffix handling.
2. **Payments & Money Allocation Engine (`payments`)**:
   - Cashier interface for recording customer payments.
   - Payment allocation modal allocating money across multiple dossiers.
   - Expense tracking and fee summary reconciliation.
3. **Legal Registers & Reports (`reports`)**:
   - Official Notary Transaction Book view (`v_legal_register`).
   - Daily Cash Balance report (`v_income_expense_daily`).
   - Staff Productivity report (`v_productivity`).
   - Pending Dossiers Backlog report.
   - PDF / Excel export functionality.
4. **Audit Log Inspection (`audit`)**:
   - Admin audit trail viewer querying append-only `audit_logs`.

---

## 3. Recommended AI Model Selection

To ensure maximum precision and zero hallucination during Phase 3, adhere strictly to the following AI model assignments:

| Phase 3 Stage | Role / Focus                 | Primary AI Model               | Fallback AI Model          |
| ------------- | ---------------------------- | ------------------------------ | -------------------------- |
| **P3-ARCH**   | Architecture & Specification | **Claude Opus 4.6 Thinking**   | Gemini 3.1 Pro (High)      |
| **P3-EXEC**   | Implementation & Code Edits  | **Claude Sonnet 4.6 Thinking** | Gemini 3.6 Flash (High)    |
| **P3-VERIFY** | Testing & Final Verification | **Gemini 3.6 Flash (High)**    | Claude Sonnet 4.6 Thinking |

---

## 4. Execution Protocol for Next Developer / Agent

1. **Start with `P3-ARCH`**: Produce the implementation specification `docs/architecture/P3_SENSITIVE_BUSINESS_LOGIC_SPEC.md`.
2. **Do NOT modify Phase 0, 1, or 2 schemas**: Use existing tables `issued_numbers`, `number_sequences`, `dossier_fee_summaries`, `payments`, `payment_allocations`, `expenses`.
3. **Verify all gates**: Every Phase 3 step MUST pass `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build`.
