# 07 OPEN QUESTIONS — Unresolved Business Rules & Strict Prohibition Against Guessing

**System**: NotaSys v2 — Notary Office Management System  
**Authoritative Reference**: `docs/OPEN_QUESTIONS.md`

---

## 1. Golden Rule for Developers & AI Agents

> [!WARNING]
> **DO NOT INVENT ANSWERS FOR UNRESOLVED BUSINESS RULES.**
> If a legal rule, numbering prefix format, fee allocation formula, or statutory report layout is underspecified, you MUST NOT invent business logic or hardcode arbitrary assumptions in production code. Use configurable database defaults or consult the Lead Domain Architect.

---

## 2. Key Unresolved Business Questions

The following unresolved items from `docs/OPEN_QUESTIONS.md` must be kept in mind during Phase 3 development:

| Item ID    | Domain Area       | Unresolved Business Question                                                                                             | Risk Level | Handling Strategy                                                                                                        |
| ---------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------ |
| **OQ-001** | Legal Numbering   | Exact number sequence formats (prefix/suffix/padding/reset policy) for certified true copies vs signature certification. | **HIGH**   | Use configurable format templates in `number_sequences`. Do not hardcode text patterns in frontend.                      |
| **OQ-002** | Master Data       | Complete official contract type catalog confirmation across various provincial Justice Departments.                      | **MEDIUM** | Query `contract_types` table dynamically. Do not create closed TypeScript string enums for contract types.               |
| **OQ-003** | RBAC Security     | Final role-to-permission mapping for Junior Notary vs Senior Notary vs Receptionist.                                     | **MEDIUM** | Rely on granular permission codes (`PERMISSIONS` catalog) and dynamic `role_permissions` mapping in DB.                  |
| **OQ-004** | Finance & Reports | Classification of ambiguous legacy accounting column symbols (e.g. handwritten `✓`, `V`, `X` in legacy paper registers). | **HIGH**   | Treat as unverified metadata. Map strictly to `payment_status` ('UNPAID', 'PAID', 'PARTIALLY_PAID').                     |
| **OQ-005** | Legal Registers   | Handling of cancelled notarization numbers in official paper books vs digital legal registers.                           | **HIGH**   | Maintain cancelled entries in `issued_numbers` with status `'VOID'` / `'CANCELLED'`. Never delete issued number records. |

---

## 3. How to Resolve Open Questions

When encountering an open business question during Phase 3:

1. Check `docs/OPEN_QUESTIONS.md` for existing notes.
2. Check if a database configuration table exists (e.g. `organization_settings`, `number_sequences`).
3. If no configuration exists, write code using clean fallback parameters and submit a clarifying question to the domain owner.
