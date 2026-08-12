# NotaSys v2 — Antigravity Prompt Pack

## 30% Opus / 70% Sonnet — theo Phase 0 → 4

> Mục tiêu: bộ prompt copy/paste theo đúng thứ tự. Opus chịu trách nhiệm các quyết định kiến trúc, tính toàn vẹn, bảo mật, workflow, numbering, tài chính/reconciliation và review release. Sonnet chịu trách nhiệm phần lớn implementation, UI/API, CRUD/domain modules, test và refinement.

---

# 0. SOURCE OF TRUTH DÙNG CHUNG

Trước khi chạy prompt, đặt các tài liệu sau trong repo, ví dụ `docs/specs/`:

- `A_SRS_BRD_Notary_Office_System_v2_Reports.docx` — yêu cầu nghiệp vụ/SRS/BRD.
- `B_Master_Instruction_Antigravity_Notary_System_v2_Reports.md` — master engineering instruction.
- `C_System_Design_Blueprint_Notary_System_v2_Reports.docx` — screen map, workflow, database, service boundaries, roadmap.
- `C_Core_Database_Schema_Starter_v2_Reports.sql` — schema starter, không được coi là migration production hoàn chỉnh.
- Tùy chọn để đối chiếu report: `D_Report_Module_Integration_Spec.md`.
- Nếu có: `work_flow_transaction.jpg`, `work_flow_contract.jpg`.

Thứ tự ưu tiên khi có xung đột:

1. SRS/BRD A cho nghiệp vụ.
2. Master Instruction B cho nguyên tắc kỹ thuật/non-negotiable.
3. Blueprint C cho kiến trúc đề xuất và screen/data model.
4. SQL starter C chỉ là baseline triển khai; được phép sửa nếu cần nhưng phải giải thích migration/ADR.
5. D chỉ bổ sung chi tiết report; không được tự biến open question thành hard rule.

Quy tắc chung cho mọi prompt:

- Không tự bịa nghiệp vụ chưa được A/B/C hỗ trợ.
- Mọi ambiguity tạo `docs/OPEN_QUESTIONS.md` hoặc ADR.
- Không hard-delete legal records đã cấp số/phát hành.
- Mọi action nhạy cảm phải audit.
- Numbering phải atomic tại DB.
- Private file storage; không public legal files.
- UI workflow: trái → phải là tiến trình; trên → dưới là ưu tiên.
- Mỗi dossier/card phải thể hiện `Current Step`, `Next Action`, `Owner`, `Due Date`, `Blocker/Alert`.
- Report doanh thu dùng actual `payments` + `payment_allocations`, không cộng `dossier_fee_items` như actual receipt.
- Một payment có thể allocate cho nhiều hồ sơ; global receipt totals không được double-count.
- Không coi module report tài chính nội bộ là hệ thống kế toán/thuế pháp định nếu chưa có rule chính thức.
- Sau mỗi task: chạy lint + typecheck + tests liên quan + build. Không để test đỏ rồi chuyển task.
- Không implement ngoài scope của prompt hiện tại trừ dependency tối thiểu; nếu phát hiện dependency mới thì ghi handoff.

Mỗi task hoàn tất phải tạo/cập nhật:

- `docs/handoffs/<task-id>.md`: mục tiêu, quyết định, file thay đổi, migration, test, open questions, việc tiếp theo.
- ADR nếu có quyết định kiến trúc quan trọng.

---

# PHASE 0 — FOUNDATION

## P0-O1 — OPUS — Architecture & Domain Foundation

```text
You are Claude Opus acting as Principal Software Architect for NotaSys v2.

READ FIRST, completely:
- docs/specs/A_SRS_BRD_Notary_Office_System_v2_Reports.docx
- docs/specs/B_Master_Instruction_Antigravity_Notary_System_v2_Reports.md
- docs/specs/C_System_Design_Blueprint_Notary_System_v2_Reports.docx
- docs/specs/C_Core_Database_Schema_Starter_v2_Reports.sql
If present, also inspect D_Report_Module_Integration_Spec.md and the two workflow images.

MISSION
Create the approved architecture baseline for NotaSys. Do not start broad feature implementation yet. Your output must be precise enough that Sonnet can implement without inventing architecture.

DESIGN:
1. Monorepo/repo architecture for React + TypeScript + Node.js/TypeScript + Supabase + Vercel + GitHub.
2. Frontend boundaries: app shell, feature modules, shared UI, validation, data fetching/cache, route structure.
3. Backend/service boundaries aligned with C:
   - Auth/RBAC
   - Dossier
   - Workflow
   - Numbering
   - Party/Customer
   - Asset
   - Contract/Template/Witness Clause
   - Payment/Reconciliation
   - File/Archive
   - Reporting
   - Audit
4. Canonical domain model and aggregate boundaries.
5. Dependency rules: which module may import/call which other module.
6. Error model, validation strategy, idempotency strategy, transaction boundaries.
7. Configuration strategy for master data, contract types, party roles, checklist, witness clauses, fee catalog and sequence formats.
8. Observability baseline: structured logs, correlation/request IDs, error reporting hooks.
9. Testing pyramid: unit/integration/E2E; identify business-critical E2E flows.
10. Environment strategy: local/dev/staging/prod; secrets and Supabase environments.

REQUIRED ARCHITECTURAL CONSTRAINTS
- UUID PKs, timestamptz.
- DB migrations only; no manual production schema edits.
- Workflow state changes through a workflow service/state machine, not arbitrary status mutation.
- Legal numbering is DB-atomic.
- Audit is append-only/immutable by policy.
- Private storage for legal files.
- Multi-branch ready; branch scope designed now even if MVP has one branch.
- Reports query canonical source tables/views; no manually maintained totals table.

DELIVERABLES
Create:
- docs/architecture/SYSTEM_ARCHITECTURE.md
- docs/architecture/DOMAIN_MODEL.md
- docs/architecture/MODULE_DEPENDENCIES.md
- docs/architecture/TEST_STRATEGY.md
- docs/architecture/DEPLOYMENT_ENVIRONMENTS.md
- docs/adr/ADR-0001-architecture-baseline.md
- docs/OPEN_QUESTIONS.md if needed

Do not write speculative features outside A/B/C.
Do not implement UI pages yet.
Do not implement final RLS/numbering logic yet; specify contracts for the next Opus task.

At the end, provide a concise implementation handoff to P0-O2 and P0-S1.
```

---

## P0-O2 — OPUS — Database, RLS & Security Design

```text
You are Claude Opus acting as Database/Security Architect for NotaSys v2.

PRECONDITION
P0-O1 architecture baseline exists and is approved. Read it plus A/B/C v2 and the SQL starter.

MISSION
Turn the approved domain architecture into a production-grade PostgreSQL/Supabase database and security design. This is a design-and-review task. Create exact migration plan and policy contracts; do not rush into broad application UI.

DESIGN AND VALIDATE:
1. Canonical table model for:
   organizations, branches, profiles, roles, permissions, user_roles, role_permissions,
   service_types, contract_types, party_roles,
   customers, customer_documents,
   assets, land_assets, vehicle_assets,
   dossiers, dossier_parties, dossier_assets,
   contract_templates, contract_template_versions, witness_clause_templates, dossier_contracts,
   document_requirements, dossier_document_checklist,
   workflow_definitions, workflow_steps, dossier_step_history, tasks,
   number_sequences, issued_numbers,
   fee_catalog, dossier_fee_items,
   payments, payment_slips, payment_allocations,
   appointments, queue_tickets,
   dossier_files, archive_events,
   financial_accounts, expense_categories, financial_counterparties, expenses, period_closings,
   comments, notifications, audit_logs, report_exports.
2. Add `dossiers.notary_id` and staff short code support required by v2 reports.
3. Keys, unique constraints, check constraints, nullable rules, legal deletion policy.
4. Index/search strategy for dossier code, issued number, Vietnamese normalized name, CCCD, phone, land keys, vehicle keys and report date filters.
5. RLS threat model and matrix by branch + role + permission.
6. Explicit sensitive permissions:
   REPORT_VIEW_OPERATIONAL,
   REPORT_VIEW_FINANCE,
   REPORT_VIEW_LEGAL_PII,
   REPORT_EXPORT,
   FINANCE_EXPENSE_WRITE,
   PERIOD_CLOSE,
   PERIOD_REOPEN,
   plus numbering/reopen/cancel/template-management permissions.
7. Audit strategy: what uses application helper vs DB trigger; prevent unauthorized audit mutation.
8. Storage security policy and metadata linkage.
9. Migration ordering and rollback/forward-fix strategy.
10. Seed/master-data strategy without hard-coding client-specific open questions.

REPORT DATA CONTRACTS
Design canonical projections/views:
- vw_transaction_register
- vw_legal_register
- vw_payment_reconciliation
- vw_daily_actual_receipts
- vw_monthly_income_expense
- vw_expense_breakdown
- vw_cash_balance_daily
Also preserve the generic summaries from C where useful.

CRITICAL FINANCE RULE
`dossier_fee_items` = expected/charged values.
`payments` = actual receipts.
`payment_allocations` = allocation of an actual receipt to one or more dossiers/documents.
Never design a query that double-counts one payment in global receipt totals.

DELIVERABLES
Create:
- docs/database/SCHEMA_DESIGN.md
- docs/database/RLS_MATRIX.md
- docs/database/INDEXING_AND_SEARCH.md
- docs/database/MIGRATION_PLAN.md
- docs/security/THREAT_MODEL.md
- docs/adr/ADR-0002-database-rls-baseline.md
- a reviewed proposed migration sequence in `supabase/migrations/README.md`

If the starter SQL is unsafe/incomplete, document exactly what must change and why.
Do not silently invent the meaning of handwritten checkmarks or unresolved report money columns.

End with a precise handoff contract for Sonnet P0-S2.
```

---

## P0-S1 — SONNET — Repo Scaffold & Engineering Baseline

```text
You are Claude Sonnet acting as Senior Full-Stack Implementation Engineer.

READ:
- A/B/C v2 source documents
- docs/architecture/* produced by P0-O1

MISSION
Implement only the approved repository/foundation scaffold. Do not implement business modules yet.

IMPLEMENT:
1. React + TypeScript application shell.
2. Node.js/TypeScript server/service layer only as required by the approved architecture.
3. Supabase client/server utilities with correct environment separation.
4. Routing skeleton matching C information architecture.
5. Shared validation package/schema layer.
6. Shared error/result conventions approved by P0-O1.
7. UI component foundation and layout primitives suitable for desktop-first workflow grids.
8. Authentication guard placeholders/interfaces, but do not invent authorization rules not yet migrated.
9. ESLint/formatter/typecheck/test/build scripts.
10. Unit test setup + integration test setup + E2E harness skeleton.
11. GitHub CI: install, lint, typecheck, test, build.
12. `.env.example`, developer setup README, safe secret handling.

CREATE ROUTE PLACEHOLDERS ONLY for:
Tổng quan, Tiếp nhận, Hồ sơ Công chứng, Chứng thực, Sao y, Dịch thuật, Thu phí, Lưu trữ, Báo cáo, Danh mục/Mẫu biểu, Quản trị.

DO NOT:
- build fake business logic;
- add hard-coded roles/fees/contract types as permanent logic;
- implement numbering in frontend;
- expose public storage buckets.

ACCEPTANCE
- clean install works;
- lint passes;
- typecheck passes;
- test passes;
- production build passes;
- route shell renders;
- no secret committed.

Write `docs/handoffs/P0-S1.md` and stop.
```

---

## P0-S2 — SONNET — Schema Migrations, Auth, RBAC/RLS Foundation

```text
You are Claude Sonnet implementing the approved P0-O2 database/security design.

READ FIRST:
- A/B/C v2
- docs/database/SCHEMA_DESIGN.md
- docs/database/RLS_MATRIX.md
- docs/database/MIGRATION_PLAN.md
- docs/security/THREAT_MODEL.md

MISSION
Implement the approved foundation migrations and security skeleton faithfully. Do not redesign P0-O2 decisions. If a design conflict appears, stop that part and record an ADR/open question instead of improvising.

IMPLEMENT:
1. Ordered Supabase migrations for foundation/core schema approved for this phase.
2. organizations, branches, profiles and RBAC tables.
3. Auth profile provisioning strategy approved by architecture.
4. RLS helper functions/policies for branch membership and permission checks.
5. Master-data baseline tables needed by later phases.
6. Audit table + protected insert path/skeleton.
7. Private storage bucket/policies or migration/config scaffolding per approved design.
8. Seed data only for technical defaults; business master data must remain configurable.
9. Generated DB types if project conventions use them.
10. Tests proving unauthorized cross-branch access is denied and authorized access works.

SECURITY ACCEPTANCE
- unauthenticated users cannot read legal/business records;
- staff cannot cross branch boundaries unless explicitly authorized;
- normal users cannot mutate audit logs;
- permissions are not checked only in UI;
- private storage access requires authorized signed access pattern/policy.

Run migrations on local/test database, lint, typecheck, tests, build.
Write `docs/handoffs/P0-S2.md` with migration IDs and policy test evidence.
```

---

# PHASE 1 — CORE WORKFLOW

## P1-O1 — OPUS — Workflow State Machine & Dossier Orchestration Design

```text
You are Claude Opus designing the core NotaSys workflow engine.

READ:
- A/B/C v2
- architecture/domain/database/RLS artifacts from Phase 0

MISSION
Define the exact dossier workflow contract so Sonnet can implement UI/API without ad-hoc status mutation.

CANONICAL NOTARY FLOW
NEW / Intake
→ ENTERING / Information Entry
→ DRAFTING / Draft
→ READY_FOR_REVIEW / Ready
→ WAITING_SIGN / Signing
→ SIGNED
→ ISSUED
→ WAITING_ARCHIVE / Archive
→ COMPLETED

SIDE/EXCEPTION STATES
- WAITING_DOCUMENTS / Missing Documents
- CANCELLED
- REOPENED

FAST SERVICE FLOW
RECEIVED → PROCESSING → READY → ISSUED → ARCHIVED
optional WAITING_CUSTOMER, CANCELLED.

DESIGN:
1. State transition matrix: from, to, required permission, guard conditions, required reason, side effects.
2. `Current Step`, `Next Action`, `Owner`, `Due Date`, `Blocker` data contract.
3. Checklist → WAITING_DOCUMENTS behavior.
4. Reopen/cancel rules; completed dossiers locked by default.
5. Interaction with numbering, payment and archive states without incorrectly coupling independent state machines.
6. Task generation/closure rules per transition.
7. `dossier_step_history` and audit event payload.
8. Concurrency/idempotency behavior for transition requests.
9. API/RPC contract such as `transition_dossier(...)` and validation/error codes.
10. Dashboard query contract and sorting: overdue, due today, due soon, newest/backlog.
11. E2E/UAT cases including happy path, missing docs, unauthorized transition, cancel/reopen, concurrent update.

IMPORTANT
Do not force payment status or archive status to be the same enum as dossier workflow.
Do not allow UI to directly update `dossiers.status`.
Do not decide open legal numbering rules here; only define integration points.

DELIVERABLES
- docs/workflow/WORKFLOW_SPEC.md
- docs/workflow/TRANSITION_MATRIX.md
- docs/workflow/API_CONTRACT.md
- docs/workflow/UAT_SCENARIOS.md
- ADR if required

End with implementation slices for P1-S1, P1-S2, P1-S3.
```

---

## P1-S1 — SONNET — Intake, Appointment/Queue & Dossier Creation

```text
You are Claude Sonnet implementing the first vertical slice of NotaSys core workflow.

READ A/B/C v2 and the approved P1-O1 workflow specification.

SCOPE
Implement Intake from customer arrival/appointment to creation of a dossier at the NEW state.

FEATURES
1. Walk-in intake.
2. Appointment check-in path.
3. Search existing customer before creating a new one.
4. Select service type: Certification / Sao y / Translation / Contract-Notary / configurable types.
5. Assign initial owner/team.
6. Create dossier code using the approved non-legal dossier code mechanism; do NOT implement legal numbering unless already explicitly designed.
7. Create initial workflow history and task/next action.
8. Queue/list screen for customers waiting and appointments.
9. Intake form validation and duplicate warnings.
10. Role/branch enforcement in backend/RLS.

UI REQUIREMENTS
- keyboard-efficient desktop form;
- clear service selection;
- show Current Step, Next Action, Owner immediately after dossier creation;
- no color-only status communication.

TESTS
- walk-in happy path;
- appointment → check-in → dossier;
- duplicate customer warning;
- unauthorized branch access denied;
- validation failure does not leave partial dossier.

Run lint/typecheck/tests/build.
Write `docs/handoffs/P1-S1.md`.
```

---

## P1-S2 — SONNET — Dossier Detail Workspace

```text
You are Claude Sonnet implementing the dossier workspace specified in C.

READ A/B/C v2 + approved workflow/domain design.

IMPLEMENT dossier detail tabs:
- Tổng quan
- Đương sự
- Tài sản
- Hợp đồng / Văn bản
- Checklist
- Phí / Thanh toán (foundation display; deep finance comes later)
- File / Scan (foundation display; deep archive comes later)
- Lịch sử

OVERVIEW MUST SHOW
- dossier code / service / contract type
- current step
- next action
- owner
- notary when assigned
- received date / due date
- blocker/alert
- payment badge
- archive badge

BEHAVIOR
- edits follow permissions and branch scope;
- no direct arbitrary status dropdown;
- status changes call approved workflow service only;
- timeline combines step history and appropriate audit events;
- protect PII according to current permissions.

CHECKLIST FOUNDATION
- load requirements by service/contract type;
- mark present/missing;
- missing reason/note;
- do not invent legal document requirements not configured in master data.

TEST responsive desktop layout, permissions, and unsaved/failed update behavior.
Run all quality gates and write `docs/handoffs/P1-S2.md`.
```

---

## P1-S3 — SONNET — Workflow Service, Tasks & Board Implementation

```text
You are Claude Sonnet implementing the approved workflow engine. Follow P1-O1 exactly; do not invent transitions.

IMPLEMENT
1. Workflow transition backend/service/RPC contract.
2. Guard validation and permissions.
3. Atomic update of dossier state + step history + generated/closed tasks + audit event.
4. Required reason for cancel/reopen/manager override where specified.
5. `Current Step`, `Next Action`, `Owner`, `Due Date`, `Blocker` query model.
6. Workflow board columns left-to-right by approved stages.
7. Cards top-to-bottom sorted: overdue → due today → due soon → newest/backlog.
8. Card fields: dossier/service number, customer display, contract/service type, owner, dates, current/next step, blocker, payment badge, archive badge.
9. Optimistic UI only when safe; server is source of truth.
10. Conflict handling for concurrent updates.

TESTS
- every allowed transition;
- every forbidden transition;
- WAITING_DOCUMENTS requires blocker/checklist reason;
- COMPLETED locked;
- manager reopen requires permission + reason;
- unauthorized user cannot transition;
- audit/history generated once even under retry/idempotency scenario.

Run lint/typecheck/unit/integration/E2E/build.
Write `docs/handoffs/P1-S3.md`.
```

---

# PHASE 2 — BUSINESS MODULES — SONNET-HEAVY

## P2-S1 — SONNET — Customers & Parties

```text
You are Claude Sonnet implementing Customers and Parties for NotaSys v2.

READ A/B/C v2 and current architecture.

IMPLEMENT
1. Reusable customer master record.
2. Search by normalized Vietnamese name, CCCD/ID and phone.
3. Duplicate CCCD warning/block policy exactly as approved.
4. Customer document records.
5. DossierParty join entity with configurable party role and sort order.
6. Multiple parties per dossier.
7. Customer detail with transaction/dossier history subject to permissions.
8. Party selection UX optimized for repeated office use.
9. Importantly: role belongs to dossier_party, not customer.
10. No unsupported spouse/representative hard-coding; extensible metadata only where approved.

TEST dedup, search without diacritics, multiple roles, PII permission boundaries, cross-branch behavior.
Run quality gates and write `docs/handoffs/P2-S1.md`.
```

---

## P2-S2 — SONNET — Assets

```text
You are Claude Sonnet implementing Asset management according to A/B/C v2.

IMPLEMENT
Base assets + specialized forms/details:
1. LAND/HOUSE: certificate number, parcel, map sheet, address and approved structured fields.
2. VEHICLE: license plate, VIN/chassis, engine number.
3. OTHER: configurable metadata, not a proliferation of hard-coded columns.
4. Search/reuse existing asset when appropriate.
5. DossierAsset relation supports one or multiple assets where configuration allows.
6. Asset detail/history subject to permission.
7. Search keys optimized and indexed per Phase 0 design.

UI
- choose asset type first;
- show only relevant fields;
- allow search before creating duplicate asset;
- display concise asset identity on dossier cards/detail.

TEST land search, vehicle search, duplicate/reuse, multiple asset relation and invalid metadata.
Run quality gates and write `docs/handoffs/P2-S2.md`.
```

---

## P2-S3 — SONNET — Fast Transactions: Certification, Certified Copy, Translation

```text
You are Claude Sonnet implementing NotaSys fast-service modules.

READ source-derived requirements carefully. The client expects daily operational numbering, staff tracking, issue dates, fees and end-of-day/month reporting.

IMPLEMENT three configurable service modules:
A. Certification / Chứng thực
B. Certified Copy / Sao y
C. Translation / Dịch thuật

USE shared fast-service workflow:
RECEIVED → PROCESSING → READY → ISSUED → ARCHIVED
with optional WAITING_CUSTOMER/CANCELLED.

COMMON DATA
- service record/dossier linkage
- customer
- owner/staff
- received date
- due/issue date where applicable
- payment/fee linkage
- status
- audit/history

SPECIFIC
- Sao y: number of copies if configured.
- Translation: language/document type and translator/processor where configured.
- Certification: legal/business subtype configurable.

NUMBERING
Call the approved numbering service interface only if Phase 3 numbering is already implemented. Otherwise implement a clean adapter/placeholder and do not fake legal next-number logic in frontend.

REPORT READINESS
Ensure data is queryable by date, employee, notary if applicable, service subtype, status and actual payment.

TEST all three flows, cancellation, branch permissions and report-ready fields.
Run quality gates and write `docs/handoffs/P2-S3.md`.
```

---

## P2-S4 — SONNET — Contracts, Templates, Witness Clauses & Checklist

```text
You are Claude Sonnet implementing Contract/Notary document modules.

IMPLEMENT
1. Configurable contract types.
2. Dossier contract record linked to exact template version.
3. Contract template master + immutable published versions.
4. Witness clause/lời chứng templates + versioning/search.
5. Document requirements/checklist templates per service/contract type.
6. Dossier-specific checklist results and missing-document notes.
7. Draft metadata/version history; do not rewrite historical records when master template changes.
8. Permission boundaries for edit/publish/template management.
9. Document generation interface/metadata hook without assuming unsupported Word-only legacy dependency.
10. Missing-document flow integrates with approved workflow transition service.

DO NOT
- hard-code the long list of contract types from paper samples;
- overwrite published template versions;
- change dossier state directly from UI.

TEST version immutability, exact-version linkage, missing-doc transition, permission to publish/edit.
Run quality gates and write `docs/handoffs/P2-S4.md`.
```

---

## P2-S5 — SONNET — File Upload, Scan/Archive Foundation & Global Search

```text
You are Claude Sonnet implementing private file handling and global search.

FILE/ARCHIVE
1. Private object storage only.
2. Suggested path: /{organization}/{branch}/{yyyy}/{dossier_code}/{category}/{uuid}_{original_name} or the approved equivalent.
3. Metadata: category, storage path, original name, mime, size, checksum, uploaded_by/at.
4. No overwrite of legal files; revisions create new records.
5. Archive state independent from dossier workflow:
   NOT_SCANNED | SCANNED | ATTACHED | STORED | VERIFIED.
6. Archive event timeline and permission checks.
7. Preview/download via authorized signed access mechanism.

GLOBAL SEARCH
Search by:
- dossier code
- issued number interface
- customer name/CCCD/phone
- land certificate/parcel/map sheet/address
- vehicle plate/VIN/engine
- file name/category where allowed

SECURITY
Never leak another branch's PII or file path through search suggestions.

TEST unauthorized file access, revision upload, checksum metadata, search relevance, Vietnamese normalized names, branch isolation.
Run quality gates and write `docs/handoffs/P2-S5.md`.
```

---

# PHASE 3 — SENSITIVE MODULES

## P3-O1 — OPUS — Numbering, Workflow & RLS Hardening Review

```text
You are Claude Opus performing a critical design/review for legal numbering, workflow transitions and RLS.

READ A/B/C v2, all Phase 0-2 architecture and implementation handoffs, current migrations and tests.

MISSION
Approve or correct the design before legal numbering goes live.

REVIEW/DESIGN
1. `number_sequences` scope model: organization/branch/service/year/sequence code.
2. Atomic DB-side function/RPC `issue_number(sequence_code, scope, dossier_id/entity_id)`:
   lock sequence → increment → format → insert issued_numbers → audit → return.
3. Idempotency/retry semantics so one action cannot issue two numbers accidentally.
4. Unique constraints preventing duplicate issued number in scope.
5. Reset rule/prefix/suffix configuration without hard-coded office-specific formats.
6. Void/correction behavior; no silent reuse unless business owner explicitly approves.
7. Permission matrix for issue/correct/void/reopen.
8. RLS review for every legal/sensitive table.
9. Workflow transition service review: no arbitrary status update path exists.
10. Audit coverage for issue/correct/void/transition/reopen/cancel.
11. Race-condition test plan using concurrent requests.
12. Determine which open numbering questions must block production activation.

DELIVERABLES
- docs/numbering/NUMBERING_SPEC.md
- docs/numbering/CONCURRENCY_TEST_PLAN.md
- docs/security/RLS_HARDENING_REVIEW.md
- docs/workflow/WORKFLOW_HARDENING_REVIEW.md
- migration change list for Sonnet

Do not implement client-specific sequence formats that A/B/C do not define.
Finish with an exact implementation checklist for P3-S1.
```

---

## P3-O2 — OPUS — Finance, Reconciliation, Audit & Reporting Consistency Design

```text
You are Claude Opus acting as Finance Data/Reporting Architect for NotaSys v2 internal management reporting.

READ A/B/C v2 and current implementation. If available, cross-check D_Report_Module_Integration_Spec.md.

MISSION
Guarantee that operational/legal/financial reports reconcile to source records and do not double-count receipts.

REVIEW/DESIGN
1. Distinguish `dossier_fee_items` (expected/charged) from `payments` (actual receipts).
2. Define `payment_allocations` so one payment may allocate to 1..N dossiers/documents.
3. Global actual-receipt total counts each payment once; row-level reports use allocated amount/shared marker as designed.
4. Expense model: financial account/cashbox, category, counterparty, amount, date, attachment/reference, status.
5. Cash balance equation and period closing/reopen behavior.
6. Reconciliation statuses and exception badges:
   - Unallocated receipt
   - Issued but unpaid
   - Missing SCC/issued number
   - Missing CCV/notary
   - Cash mismatch
7. Required report projections:
   vw_transaction_register
   vw_legal_register
   vw_payment_reconciliation
   vw_daily_actual_receipts
   vw_monthly_income_expense
   vw_expense_breakdown
   vw_cash_balance_daily
8. Filters and drill-down semantics for branch/date/service/contract/NV/CCV/payment/account/expense/counterparty.
9. Export/period close audit requirements.
10. PII/report permissions.
11. UAT fixtures exactly covering:
   - multiple contracts in one day
   - one payment allocated to 2 dossiers
   - one issued dossier unpaid
   - expense per major category
   - opening cash + inflow - outflow = closing cash
   - legal dossier with multiple parties and asset
12. Identify unresolved client questions and ensure schema remains configurable.

OUTPUT
- docs/reporting/REPORTING_DATA_CONTRACT.md
- docs/reporting/RECONCILIATION_RULES.md
- docs/reporting/REPORT_UAT_FIXTURES.md
- docs/audit/AUDIT_EVENT_CATALOG.md
- exact implementation checklist for P3-S2

IMPORTANT
Do not label internal management outputs as statutory tax/accounting reports unless client rules explicitly support it.
```

---

## P3-S1 — SONNET — Implement Legal Numbering & Sensitive RLS Fixes

```text
You are Claude Sonnet implementing the exact approved P3-O1 numbering/RLS hardening plan.

IMPLEMENT
1. number_sequences/issued_numbers migrations or corrections.
2. Atomic DB RPC/function for number issuance.
3. Idempotency/retry protection approved by Opus.
4. Unique constraints and sequence locking.
5. Permission checks for issue/correct/void.
6. Audit events for all numbering actions.
7. UI/API adapter that never computes next legal number in frontend.
8. Sequence admin screen: config, active state, current value visibility subject to permission.
9. Implement approved RLS/workflow hardening fixes from P3-O1.
10. Keep unresolved sequence format/reset rules configurable/inactive until confirmed.

CONCURRENCY TEST
Create an integration test that fires multiple concurrent issuance requests and proves no duplicate numbers and correct monotonic allocation within configured scope.

Run migration tests, unit/integration/E2E, lint, typecheck, build.
Write `docs/handoffs/P3-S1.md` including concurrency evidence.
```

---

## P3-S2 — SONNET — Payment Reconciliation, Expenses, Audit & Report Projections

```text
You are Claude Sonnet implementing the approved P3-O2 finance/reporting/audit design.

IMPLEMENT
1. payment allocations with source-of-truth receipt semantics.
2. Payment reconciliation service and exception queries.
3. Financial accounts/cashbox, expense categories, counterparties, expenses.
4. Period closing/reopen with permission + reason + audit.
5. Report export audit records.
6. Immutable/append-only audit event coverage per catalog.
7. Required canonical SQL views/projections:
   vw_transaction_register
   vw_legal_register
   vw_payment_reconciliation
   vw_daily_actual_receipts
   vw_monthly_income_expense
   vw_expense_breakdown
   vw_cash_balance_daily
8. Backend reporting endpoints/query functions with canonical filters.
9. Seed UAT fixtures from P3-O2.
10. Automated assertions that report totals reconcile exactly to source data.

CRITICAL TESTS
- one 1,000,000 payment allocated 600,000 + 400,000 to two dossiers: global actual receipts = 1,000,000, not 2,000,000;
- issued unpaid dossier appears in reconciliation exception;
- closing cash = opening cash + cash inflow - cash outflow;
- unauthorized user cannot view finance/legal PII reports;
- export/close/reopen creates audit event.

Do not invent meaning for unresolved legacy report checkmarks or ambiguous money columns; keep configurable/open.
Run all quality gates and write `docs/handoffs/P3-S2.md`.
```

---

# PHASE 4 — DASHBOARD & REPORT UX

## P4-S1 — SONNET — Manager Dashboard & Workflow UX

```text
You are Claude Sonnet implementing the NotaSys operational dashboards using the existing source-of-truth services. Do not duplicate business calculations in frontend.

MANAGER DASHBOARD
Row 1 KPI:
- hồ sơ mới hôm nay
- đang xử lý
- chờ bổ sung
- chờ ký
- hoàn tất hôm nay
- actual receipts/doanh thu quản trị hôm nay

Row 2 service cards:
- chứng thực
- sao y
- dịch thuật
- hợp đồng/công chứng

Row 3 attention:
- quá hạn
- chưa thu
- chưa scan
- chờ phát hành
- lịch hẹn hôm nay

Row 4 team:
- workload by staff
- productivity
- SLA/aging where data supports it
- recent sensitive audit activity subject to permission

WORKFLOW BOARD
Columns left-to-right:
New → Processing/Entering/Drafting as designed → Missing Documents → Ready → Signing → Issued → Archiving → Completed.
Use exact backend state mapping; do not merge states destructively in data.

Cards top-to-bottom:
1. overdue
2. due today
3. due soon
4. newest/backlog

Every card must show:
- dossier/service number
- customer/party display
- contract/service type
- owner
- received/due dates
- current step
- next action
- blocker
- payment badge
- archive badge

UX
- filters persisted in URL where appropriate;
- keyboard-friendly;
- accessible; no status communicated by color alone;
- click card opens dossier detail without losing board filter context.

TEST KPI source consistency, sorting, filter persistence and role-specific visibility.
Run quality gates and write `docs/handoffs/P4-S1.md`.
```

---

## P4-S2 — SONNET — Report Center, Print & Export UX

```text
You are Claude Sonnet implementing NotaSys v2 Report Center on top of approved P3 report projections. Do not calculate financial totals independently in browser.

REPORT CENTER IA
- Sổ giao dịch / công chứng
- Sổ pháp lý chi tiết
- Thu–chi tháng
- Đối soát thu
- Quỹ tiền mặt
- Sản lượng NV/CCV
- Tồn đọng & lưu trữ
- Lịch sử export & đóng kỳ

CANONICAL FILTER BAR
- date basis/from/to
- branch
- service type
- contract type
- NV
- CCV
- payment status/method
- account/cashbox
- expense category
- counterparty
- verification status
Persist filters in URL/query state.

REPORT 1 — Transaction/Notary Register
Columns based on client sample:
STT, Ngày, SCC/issued number, Nội dung, Khách hàng, Tiền thực thu, NV, CCV, Ghi chú.

REPORT 2 — Detailed Legal Register
Number/date, parties + ID numbers, contract/document type, notary, configured money columns, asset/subject legal description, note.
Do not invent unresolved money-column semantics; render labels from configuration.

REPORT 3 — Monthly Income–Expense
Income rows, expense rows, totals, management delta, cash opening/closing, category/counterparty breakdown.
Label as internal management report unless formal accounting rules are supplied.

UX
- sticky filters and header;
- row click opens source-detail drawer;
- every total supports drill-down;
- reconciliation badges for exceptions;
- permission-gated export.

EXPORT
- XLSX
- PDF A4 portrait for compact reports
- A4/A3 landscape for legal register
- repeated header, page number, date/filter caption, continuous row numbering, currency formatting, avoid splitting a row where possible.

AUDIT
Every export, period close and reopen action must be recorded according to permissions/audit design.

TEST totals vs canonical views, filter reproducibility, XLSX/PDF generation, PII/finance permission boundaries.
Run quality gates and write `docs/handoffs/P4-S2.md`.
```

---

## P4-O1 — OPUS — Final Architecture, Security, Workflow & Reporting Release Review

```text
You are Claude Opus performing the NotaSys v2 pre-release architecture and correctness review.

READ
- A/B/C v2 source documents
- every ADR
- every phase handoff
- current schema/migrations/RLS/functions/views
- critical tests and E2E results

DO NOT primarily add new features. Review, identify defects/drift, and produce a bounded release-fix plan.

AUDIT AREAS
1. Requirement traceability: Must requirements in A have implementation/test evidence or explicit approved deferral.
2. Architecture drift from B/C.
3. Dossier workflow correctness:
   NEW → ENTERING → DRAFTING → READY_FOR_REVIEW → WAITING_SIGN → SIGNED → ISSUED → WAITING_ARCHIVE → COMPLETED,
   plus WAITING_DOCUMENTS/CANCELLED/REOPENED.
4. No arbitrary direct status mutation path.
5. Numbering atomicity/concurrency/idempotency/uniqueness.
6. RLS cross-branch isolation and privilege escalation resistance.
7. Audit immutability/completeness for sensitive actions.
8. File storage privacy and legal-file revision behavior.
9. Payment actual receipt vs allocation correctness; no double counting.
10. Expense/cash/period-closing consistency.
11. Report projections reconcile exactly with seeded fixtures/source records.
12. Export permissions and PII restrictions.
13. Dashboard KPI source consistency.
14. Search privacy and correctness.
15. Migration safety from empty DB and upgrade path from previous migration state.
16. CI, lint, typecheck, unit, integration, E2E and build health.
17. Performance risks: indexes, N+1, report query plans, large grids.
18. Accessibility/keyboard usability for office workflow.
19. Open questions that must block production vs can remain configurable.
20. Backup/restore/operational readiness baseline appropriate to Supabase/Vercel.

DELIVERABLES
Create:
- docs/release/PRE_RELEASE_REVIEW.md
- docs/release/REQUIREMENT_TRACEABILITY_MATRIX.md
- docs/release/SECURITY_FINDINGS.md
- docs/release/DATA_INTEGRITY_FINDINGS.md
- docs/release/RELEASE_BLOCKERS.md
- docs/release/SONNET_FIX_PLAN.md

Classify findings:
P0 Release Blocker / P1 Must Fix / P2 Post-release Improvement.
For each finding include file/table/function, risk, reproduction/evidence, exact remediation and test required.

Do not approve release while a P0 remains open.
```

---

# 5. THỨ TỰ CHẠY KHUYẾN NGHỊ

1. **P0-O1 — Opus** — Architecture & domain baseline
2. **P0-O2 — Opus** — DB/RLS/security design
3. **P0-S1 — Sonnet** — Repo scaffold
4. **P0-S2 — Sonnet** — Migrations/Auth/RBAC/RLS
5. **P1-O1 — Opus** — Workflow engine design
6. **P1-S1 — Sonnet** — Intake
7. **P1-S2 — Sonnet** — Dossier workspace
8. **P1-S3 — Sonnet** — Workflow board/service
9. **P2-S1 — Sonnet** — Customers/Parties
10. **P2-S2 — Sonnet** — Assets
11. **P2-S3 — Sonnet** — Fast transactions
12. **P2-S4 — Sonnet** — Contracts/Templates/Checklist
13. **P2-S5 — Sonnet** — Files/Archive/Search
14. **P3-O1 — Opus** — Numbering/RLS/workflow hardening
15. **P3-O2 — Opus** — Finance/Audit/Reporting architecture
16. **P3-S1 — Sonnet** — Implement numbering/sensitive policies
17. **P3-S2 — Sonnet** — Reconciliation/Audit/Report projections
18. **P4-S1 — Sonnet** — Operational dashboard
19. **P4-S2 — Sonnet** — Report Center UI/exports
20. **P4-O1 — Opus** — Pre-release review

Prompt count: **6 Opus / 14 Sonnet = 30% / 70%**.

The workload is intentionally asymmetric: Opus is placed at architecture/security/data-integrity/review gates; Sonnet performs the majority of implementation.

---

# 6. QUY TẮC HANDOFF OPUS → SONNET

Mỗi task Opus phải kết thúc bằng một implementation checklist có thể kiểm chứng. Sonnet không được tự reinterpret checklist nếu không có lý do kỹ thuật rõ ràng.

Một handoff tốt phải chứa:

- architectural decision;
- exact schema/API/state contract;
- acceptance criteria;
- tests that must exist;
- things explicitly out of scope;
- open questions;
- migration impact;
- security impact.

Nếu Sonnet phát hiện thiết kế Opus gây lỗi hoặc conflict với source-of-truth A/B/C:

1. không silently change architecture;
2. tạo ADR/open question;
3. implement phần không conflict;
4. báo rõ blocker để quay lại Opus review.

---

# 7. DEFINITION OF DONE CHUNG CHO MỖI STEP

Một step chưa hoàn tất nếu thiếu bất kỳ mục nào áp dụng:

- acceptance criteria của prompt;
- migration chạy được trên DB sạch;
- RLS test nếu chạm dữ liệu;
- audit test nếu chạm action nhạy cảm;
- lint pass;
- typecheck pass;
- unit/integration test pass;
- E2E cho critical flow nếu scope yêu cầu;
- production build pass;
- handoff doc cập nhật;
- không còn TODO ẩn làm sai nghiệp vụ;
- open question được ghi rõ thay vì đoán.
