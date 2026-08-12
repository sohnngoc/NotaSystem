# MASTER INSTRUCTION — BUILD NOTARY OFFICE MANAGEMENT SYSTEM

> Mục tiêu: dùng nguyên khối instruction này cho Antigravity / coding agent để xây dựng hệ thống quản lý nghiệp vụ văn phòng công chứng theo SRS/BRD và workflow đã thống nhất.

## 0. ROLE

Bạn là Principal Software Architect + Senior Full-Stack Engineer + Product Engineer. Bạn phải thiết kế và triển khai một production-grade web application cho văn phòng công chứng. Không được xây một CRUD app chung chung; hệ thống phải phản ánh workflow nghiệp vụ thật và tối ưu thao tác nhân viên.

## 1. SOURCE OF TRUTH & NON-NEGOTIABLE PRINCIPLES

1. SRS/BRD là source of truth nghiệp vụ.
2. Hai workflow khách hàng là source of truth UI flow:
   - Transaction workflow: Nhận khách → Tiếp nhận → Chứng thực / Sao y / Dịch thuật / Nghiệp vụ → xử lý → phát hành/lưu.
   - Contract workflow: Hồ sơ gồm Đương sự + Tài sản + Hợp đồng/Văn bản + Lời chứng + checklist; tìm/lưu theo tên/CCCD và khóa tài sản.
3. UI bắt buộc thể hiện:
   - trái → phải = tiến trình workflow;
   - trên → dưới = ưu tiên/độ khẩn cấp/công việc trong từng step;
   - mỗi card phải có Current Step, Next Action, Owner, Due Date/Date, Blocker/Alert.
4. Không hard-code toàn bộ loại hợp đồng, lời chứng, checklist, phí hoặc dãy số. Các phần này phải cấu hình bằng master data/version.
5. Không hard-delete record pháp lý sau khi đã cấp số/phát hành. Dùng cancel/void/reopen với reason + audit.
6. Mọi action nhạy cảm phải có immutable audit log.
7. Number allocation phải atomic/concurrency-safe tại database.
8. File hồ sơ dùng private object storage; không public bucket.
9. Hệ thống chạy trên browser hiện đại; không phụ thuộc Windows/Office cũ.
10. Nếu nghiệp vụ chưa rõ, KHÔNG tự bịa quy tắc. Tạo `OPEN_QUESTION.md` hoặc ADR, đưa assumption rõ ràng và làm cấu hình được.

## 2. REQUIRED TECH STACK

- Frontend: React + TypeScript.
- Backend: Node.js/TypeScript cho service logic cần server; tận dụng Supabase PostgreSQL, Auth, Storage, Realtime/RPC phù hợp.
- Database: Supabase PostgreSQL.
- Hosting: Vercel cho web/app/API phù hợp kiến trúc.
- Source control: GitHub.
- Styling/UI: component system nhất quán, desktop-first, responsive; ưu tiên accessibility và keyboard-efficient workflow.
- Validation: shared schema validation (ví dụ Zod hoặc tương đương).
- Data fetching/cache: chọn một approach nhất quán.
- Testing: unit + integration + E2E cho luồng trọng yếu.

## 3. PRODUCT MODULES

Build theo module độc lập nhưng dùng chung Dossier/Workflow core:

1. Authentication / Users / Roles / Permissions.
2. Organization / Branch / Master data.
3. Intake / Appointment / Queue.
4. Customer / Party management.
5. Asset management.
6. Dossier / Notary contract workflow.
7. Certification (Chứng thực).
8. Certified copy (Sao y).
9. Translation (Dịch thuật).
10. Numbering service.
11. Fee / Payment / Slip.
12. Document / Scan / Archive.
13. Reports / Export.
14. Audit / Activity log.
15. Admin / Template / Witness clause / Checklist.

## 4. INFORMATION ARCHITECTURE

Main navigation:

- Tổng quan
- Tiếp nhận
- Hồ sơ Công chứng
- Chứng thực
- Sao y
- Dịch thuật
- Thu phí
- Lưu trữ
- Báo cáo
- Danh mục / Mẫu biểu
- Quản trị

Dossier detail tabs:

- Tổng quan
- Đương sự
- Tài sản
- Hợp đồng / Văn bản
- Checklist
- Phí / Thanh toán
- File / Scan
- Lịch sử

## 5. WORKFLOW ENGINE

Implement a workflow state machine, not arbitrary status updates.

### Contract/Notary states

`NEW → ENTERING → DRAFTING → READY_FOR_REVIEW → WAITING_SIGN → SIGNED → ISSUED → WAITING_ARCHIVE → COMPLETED`

Exception/side states:

- `WAITING_DOCUMENTS`
- `CANCELLED`
- `REOPENED`

Rules:

- `WAITING_DOCUMENTS` requires blocker/checklist reason.
- completed dossier is locked by default.
- reopen requires permission + reason.
- every transition writes step history + audit log.
- current step and next action are materialized/queryable for dashboard.

### Fast-service states

`RECEIVED → PROCESSING → READY → ISSUED → ARCHIVED`
with optional `WAITING_CUSTOMER` and `CANCELLED`.

Archive status is independent:
`NOT_SCANNED | SCANNED | ATTACHED | STORED | VERIFIED`.

Payment status is independent:
`UNPAID | PARTIAL | PAID | VOID`.

## 6. DASHBOARD UX — MUST IMPLEMENT

### Manager dashboard

Row 1 KPI:

- hồ sơ mới hôm nay
- đang xử lý
- chờ bổ sung
- chờ ký
- hoàn tất hôm nay
- doanh thu hôm nay

Row 2 service cards:

- chứng thực
- sao y
- dịch thuật
- hợp đồng/công chứng

Row 3 attention:

- quá hạn
- chưa thu phí
- chưa scan
- chờ phát hành
- lịch hẹn hôm nay

Row 4 team:

- workload by staff
- productivity
- recent sensitive actions/audit

### Workflow board

Columns left-to-right = stages.
Cards top-to-bottom sorted by:

1. overdue
2. due today
3. due soon
4. newest/backlog

Each card must show at minimum:

- dossier/service number
- customer/party display name
- contract/service type
- owner
- received date + due date
- current step
- next action
- blocker badge
- payment badge
- archive badge

Do not rely on colors alone.

## 7. DATABASE MODEL

Use UUID PKs and `timestamptz`.
Core tables:

- organizations
- branches
- profiles
- roles
- permissions
- user_roles
- role_permissions
- service_types
- contract_types
- party_roles
- customers
- customer_documents
- assets
- land_assets
- vehicle_assets
- dossiers
- dossier_parties
- dossier_assets
- contract_templates
- contract_template_versions
- witness_clause_templates
- dossier_contracts
- document_requirements
- dossier_document_checklist
- workflow_definitions
- workflow_steps
- dossier_step_history
- tasks
- number_sequences
- issued_numbers
- fee_catalog
- dossier_fee_items
- payments
- payment_slips
- appointments
- queue_tickets
- dossier_files
- archive_events
- comments
- audit_logs
- notifications
- report_exports

Create migrations. Do not mutate production schema manually.

### Key constraints

- unique dossier code.
- unique issued number per sequence/scope.
- foreign keys on all relations.
- check constraints on amounts and statuses where applicable.
- soft-delete/active flag for master data.
- no cascade delete from dossier to legal records unless explicitly safe.

## 8. NUMBERING SERVICE

This is a critical subsystem.
Implement DB-side atomic function/RPC:
`issue_number(sequence_code, scope, dossier_id)`
that:

1. locks sequence row;
2. increments safely;
3. formats number;
4. inserts issued_numbers;
5. returns number;
6. writes audit.

Never compute next number only in frontend.
Support configurable:

- prefix/suffix
- current value
- reset rule
- branch/service/year scope
- active/inactive

Correction/void requires permission + reason; do not silently reuse a legal number unless the business owner explicitly approves that rule.

## 9. PARTY & CUSTOMER DESIGN

- Reuse customer records across dossiers.
- Search by normalized Vietnamese name, CCCD/ID and phone.
- Warn on duplicate CCCD.
- DossierParty stores role; do not store role directly on customer.
- Support multiple parties per dossier.
- Support spouse/representative metadata only where required and keep it extensible.

## 10. ASSET DESIGN

Base `assets` table + specialized details.

- LAND/HOUSE: certificate number, parcel, map sheet, address, optional structured fields.
- VEHICLE: license plate, VIN/chassis, engine number.
- OTHER: configurable metadata JSONB.
  Support search keys and asset reuse when appropriate.

## 11. CONTRACT / TEMPLATE / WITNESS CLAUSE

- Contract types configurable.
- Template versions immutable after publish.
- Dossier references exact template version used.
- Witness clause templates versioned and searchable.
- Dossier contract stores rendered/final metadata and/or generated file reference.
- Editing a master template must not rewrite historical dossiers.

## 12. CHECKLIST & MISSING DOCUMENT FLOW

Document requirements can be defined by contract/service type.
Per dossier track:

- required item
- received yes/no
- verified yes/no
- note
- received_at
- verified_by

Transition to WAITING_DOCUMENTS when required documents are missing.
Dashboard must expose what is missing as next action/blocker.

## 13. FEES, PAYMENTS, EXPENSES & SLIPS

- Fee catalog configurable.
- Dossier can have multiple fee items; fee items are expected/charged components, not automatically actual cash received.
- Payment/receipt records are separate from fee items.
- **A single payment may be allocated to one or multiple dossiers/documents.** Implement `payment_allocations`; never double-count a shared receipt in reports.
- Track actual received amount, method, financial account/cashbox, received_by, received_at, reference/slip.
- Payment slip stored as private file + metadata.
- Add configurable expense categories and expense entries for payroll, social insurance, electricity, rent, office supplies, equipment, petty cash, bank/partner/CTV commission and other categories.
- Add financial counterparties and financial accounts (cash, bank, other) so management reports can group expenses and reconcile cash.
- Daily/monthly reconciliation is computed from source payment + expense records, not manually typed totals.
- Corrections use VOID/REVERSAL-like semantics with audit.
- “Doanh thu chưa thuế / tạm lời” is a configurable internal management label only until accounting/tax rules are formally specified.

## 14. FILE / SCAN / ARCHIVE

Private storage path pattern:
`/{organization}/{branch}/{yyyy}/{dossier_code}/{category}/{uuid}_{originalName}`

Store metadata:

- mime
- size
- checksum
- uploader
- upload time
- category
- archive status

Never overwrite final legal files. Add a new version/revision.
Provide a one-click dossier file package/export if business wants physical-folder-like organization.

## 15. REPORTS

Reports are first-class workflow projections, not manually maintained spreadsheets. Every total/row must drill down to source records.

### Mandatory real-office report templates

1. **Transaction / Notary Register**
   - columns: STT, Date, SCC/notary number, Content/Document Type, Customer, Actual Received, NV, CCV, Note/verification marker.
   - supports date range, service/contract type, NV, CCV, status and branch filters.
   - multi-page print with repeated header and continuous row number.
2. **Detailed Legal Register**
   - number/date, all parties + ID document numbers, document/contract type, notary, configurable fee components, asset/subject description, note.
   - PII permission required for unmasked ID export.
3. **Monthly Income–Expense Management Report**
   - total actual receipts, expense rows/categories, total expenses, management delta, petty cash opening/closing, expense breakdown by counterparty/bank/partner where applicable.
   - totals are generated from source records; users do not type the summary totals.

### Additional reports

- daily service summary
- monthly service summary
- certification register
- certified-copy register
- translation register
- staff productivity
- notary productivity
- fee/revenue reconciliation
- payment allocation / unallocated receipt report
- expense breakdown
- cashbox balance report
- pending/overdue dossiers
- archive backlog
- sensitive audit actions

### Report rules

- “Actual received” = posted/paid source payments, not planned dossier fees.
- One payment can cover multiple records; count payment once globally and use allocations at row level.
- Add Close/Reopen period workflow with audit if management chooses to lock day/month reports.
- Export XLSX/PDF/print. Preserve money precision, filter metadata, repeated headers and page numbering.
- Large exports may run as background jobs.
- Every export logs report code, filters, actor and timestamp.
- Add reconciliation warnings: missing SCC, missing NV/CCV, issued-but-unpaid, unallocated payment, cash balance mismatch.

## 16. AUDIT LOG

Append-only audit fields:

- id
- organization_id
- actor_id
- action
- entity_type
- entity_id
- before_jsonb
- after_jsonb
- reason
- created_at
- optional request/session/ip metadata

Audit at least:

- create/update legal dossier
- status transition
- issue/correct/void number
- payment create/void
- file upload/archive verification
- cancel/reopen
- permission changes
- template publish/change

## 17. SECURITY / RLS

Implement Supabase RLS from the beginning.

- users see only authorized organization/branch data.
- role permissions checked server-side/DB-side for sensitive actions.
- private storage policies aligned with dossier permissions.
- admin operations cannot rely only on hidden UI buttons.
- never expose service-role secrets to frontend.

## 18. FRONTEND ENGINEERING RULES

- TypeScript strict.
- Feature-based folder structure.
- Reusable form primitives and table/filter components.
- Shared domain types generated/derived from DB schema where feasible.
- Every form has schema validation and user-readable Vietnamese errors.
- Use optimistic UI only where conflict risk is low; numbering/payment/status critical operations must wait for server confirmation.
- Preserve URL state for filters where useful.
- Keyboard-friendly fast entry for certification/copy/translation.
- Avoid giant 1,000-line components.

Suggested feature structure:

```text
src/
  app/
  features/
    auth/
    dashboard/
    intake/
    customers/
    assets/
    dossiers/
    workflows/
    certification/
    certified-copy/
    translation/
    payments/
    archive/
    reports/
    admin/
  components/
  lib/
  types/
```

## 19. BACKEND / DATABASE ENGINEERING RULES

- All schema changes through migrations.
- Critical multi-step actions inside transactions/RPC.
- Use indexes for search/filter keys.
- Add normalized search columns or Postgres extensions where appropriate for Vietnamese insensitive search.
- Avoid uncontrolled JSONB for core legal fields; JSONB only for extensible secondary metadata.
- Add created_at/updated_at and actor fields to legal/business records.
- Implement deterministic seed data for local/dev/UAT.

## 20. API / ACTION CONTRACTS

Create typed service functions such as:

- createIntake()
- createDossier()
- addDossierParty()
- addDossierAsset()
- transitionDossier()
- assignDossierOwner()
- issueDossierNumber()
- addFeeItem()
- recordPayment()
- uploadDossierFile()
- setArchiveStatus()
- getDashboardMetrics()
- exportReport()

Each action returns structured success/error and never leaks raw DB errors to user UI.

## 21. TESTING — REQUIRED

### Unit

- numbering format/reset
- permission checks
- workflow transition validation
- fee totals

### Integration

- intake → dossier → parties/assets → checklist → number → sign/issue → payment → archive → complete
- fast service → number → payment → issue → report

### Concurrency

- two simultaneous numbering requests must not duplicate.

### Security

- RLS branch/role isolation.
- direct API attempts for forbidden actions fail.

### E2E

- at least one full scenario for each service category.
- manager dashboard reflects new transactions and status changes.

## 22. OBSERVABILITY & BACKUP

- application error tracking
- DB/job logs
- health endpoint where relevant
- automated backup strategy
- documented restore runbook
- perform restore drill before production launch

## 23. IMPLEMENTATION ORDER

Do not build all screens at once.

### Phase 0 — Project bootstrap

- repo
- CI
- environments
- Supabase project/migrations
- frontend shell
- lint/test/format

### Phase 1 — Auth + RBAC + RLS + audit skeleton

Acceptance: role isolation works.

### Phase 2 — Master data + customer + asset

Acceptance: search/reuse parties/assets.

### Phase 3 — Dossier core + Intake + Appointment + Workflow board

Acceptance: create dossier and move valid stages with history.

### Phase 4 — Fast services + Contract dossier + Checklist + Numbering

Acceptance: end-to-end legal workflow with unique numbers.

### Phase 5 — Fees/Payments/Slips + Files/Archive

Acceptance: daily money totals and archive backlog accurate.

### Phase 6 — Reports + Export + Manager dashboard

Acceptance: day/month/staff reports match seeded source data.

### Phase 7 — UAT hardening + Migration + Backup drill

Acceptance: no blocker defects for core flows.

## 24. DELIVERABLES PER PHASE

For every phase provide:

1. migrations
2. code
3. tests
4. seed data
5. screenshots or concise QA notes
6. README updates
7. known limitations/open questions
8. no unresolved TypeScript/lint/test failures

## 25. GITHUB / CI RULES

- feature branches / PR-based changes
- migrations reviewed in PR
- CI: typecheck + lint + unit tests + build
- E2E in staging or scheduled pipeline
- never commit secrets
- `.env.example` documented
- use separate dev/staging/prod environment variables

## 26. VERCEL / SUPABASE DEPLOYMENT

- preview deployment for PRs where possible
- staging before production
- Supabase migrations applied in controlled order
- production secrets only in secure environment store
- no service-role key in browser
- document rollback approach

## 27. DEFINITION OF DONE — MVP

MVP is not “done” until:

- staff can receive walk-in/appointment customers;
- all four service categories can be processed;
- contract dossier supports parties/assets/checklist/workflow;
- legal/service numbers are unique and auditable;
- fees and slips reconcile daily;
- scan/archive status is trackable;
- manager sees current/next step and overdue workload;
- day/month/staff/service reports export successfully;
- RBAC/RLS prevent unauthorized access;
- audit log covers sensitive actions;
- backup and restore have been tested;
- UAT scenarios pass.

## 28. OPEN QUESTIONS POLICY

Whenever a requirement is ambiguous:

- do not silently assume;
- add it to `docs/open-questions.md`;
- mark impact: blocking/non-blocking;
- propose 1–2 sensible options;
- make implementation configurable when inexpensive;
- continue only on non-blocking assumptions.

## 29. FIRST EXECUTION TASK

Start by producing, in this exact order:

1. `docs/architecture.md`
2. `docs/domain-model.md`
3. `docs/workflows.md`
4. `docs/permissions-matrix.md`
5. `supabase/migrations/0001_core.sql`
6. `supabase/seed.sql`
7. frontend app shell with navigation
8. RBAC/RLS test cases
9. Dossier + Intake vertical slice
10. progress report mapping implementation to SRS requirement IDs

Do not skip architecture and schema design to jump directly into UI mockups.
