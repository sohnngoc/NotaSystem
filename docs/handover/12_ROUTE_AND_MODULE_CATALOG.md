# 12 ROUTE AND MODULE CATALOG — Application Endpoints & Feature Modules

**System**: NotaSys v2 — Notary Office Management System  
**Framework**: Next.js 16.3 App Router

---

## 1. App Router Route Catalog (35 Routes)

| Route Path                      | Render Mode   | Primary Purpose                                | Feature Module  | Phase | Status                         |
| ------------------------------- | ------------- | ---------------------------------------------- | --------------- | ----- | ------------------------------ |
| `/`                             | Static        | System Overview Dashboard                      | `dashboard`     | P1    | ✅ Complete                    |
| `/login`                        | Static        | User Authentication Login                      | `auth`          | P0    | ✅ Complete                    |
| `/intake`                       | Dynamic       | Reception Intake & Creation                    | `intake`        | P1    | ✅ Complete                    |
| `/appointments`                 | Dynamic       | Customer Appointments & Check-in               | `appointments`  | P2    | ✅ Complete                    |
| `/dossiers`                     | Dynamic       | Dossier List, Kanban Board, Filters            | `dossiers`      | P1    | ✅ Complete                    |
| `/dossiers/[id]`                | Dynamic       | Interactive 6-tab Dossier Workspace            | `dossiers`      | P1    | ✅ Complete                    |
| `/customers`                    | Dynamic       | Customer Master Directory & Search             | `customers`     | P2    | ✅ Complete                    |
| `/customers/[id]`               | Dynamic       | Customer Detail & Dossier History              | `customers`     | P2    | ✅ Complete                    |
| `/assets`                       | Dynamic       | Assets Directory (Land & Vehicle)              | `assets`        | P2    | ✅ Complete                    |
| `/assets/[id]`                  | Dynamic       | Asset Detail & Dossier Attachment History      | `assets`        | P2    | ✅ Complete                    |
| `/fast-services`                | Dynamic       | Fast Services Hub (Cert, Copy, Trans)          | `fast-services` | P2    | ✅ Complete                    |
| `/certification`                | Dynamic       | Signature Certification List & Actions         | `fast-services` | P2    | ✅ Complete                    |
| `/certified-copy`               | Dynamic       | Certified True Copy List & Actions             | `fast-services` | P2    | ✅ Complete                    |
| `/translation`                  | Dynamic       | Legal Translation List & Actions               | `fast-services` | P2    | ✅ Complete                    |
| `/archive`                      | Dynamic       | Storage & Archive Summary Dashboard            | `archive`       | P2    | ✅ Complete                    |
| `/payments`                     | Dynamic       | Fee Summaries & Payment List View              | `payments`      | P2    | ✅ Complete (UI staged for P3) |
| `/admin`                        | Static        | Admin Hub Navigation                           | `admin`         | P2    | ✅ Complete                    |
| `/admin/templates`              | Dynamic       | Contract Templates, Witness Clauses, Checklist | `templates`     | P2    | ✅ Complete                    |
| `/admin/users`                  | Static        | User Accounts Placeholder                      | `admin`         | P4    | 🟡 Staged                      |
| `/admin/roles`                  | Static        | Role Permissions Matrix Placeholder            | `admin`         | P4    | 🟡 Staged                      |
| `/admin/master-data`            | Static        | Master Data Configuration Placeholder          | `admin`         | P4    | 🟡 Staged                      |
| `/admin/numbering`              | Static        | Number Sequence Counter Settings               | `admin`         | P3    | 🟡 Staged                      |
| `/admin/settings`               | Static        | Organization Settings Placeholder              | `admin`         | P4    | 🟡 Staged                      |
| `/reports`                      | Static        | Reports Hub                                    | `reports`       | P3    | 🟡 Staged                      |
| `/reports/transaction-register` | Static        | Notary Transaction Register View               | `reports`       | P3    | 🟡 Staged                      |
| `/reports/legal-register`       | Static        | Legal Notary Book View                         | `reports`       | P3    | 🟡 Staged                      |
| `/reports/income-expense`       | Static        | Income & Expense Daily View                    | `reports`       | P3    | 🟡 Staged                      |
| `/reports/cash-balance`         | Static        | Daily Cash Balance View                        | `reports`       | P3    | 🟡 Staged                      |
| `/reports/productivity`         | Static        | Staff Productivity View                        | `reports`       | P3    | 🟡 Staged                      |
| `/reports/reconciliation`       | Static        | Payment Reconciliation View                    | `reports`       | P3    | 🟡 Staged                      |
| `/reports/backlog`              | Static        | Dossier Backlog View                           | `reports`       | P3    | 🟡 Staged                      |
| `/reports/export-history`       | Static        | Report Export Audit History                    | `reports`       | P3    | 🟡 Staged                      |
| `/api/health`                   | Route Handler | Healthcheck API                                | `lib/api`       | P0    | ✅ Complete                    |
| `/api/search/global`            | Route Handler | Cross-Entity Global Search (RLS)               | `archive`       | P2    | ✅ Complete                    |
| `/api/customers/search`         | Route Handler | Customer Search API                            | `customers`     | P2    | ✅ Complete                    |

---

## 2. Feature Module Catalog (18 Modules)

Every feature module lives in `src/features/{module}` and exposes public functions via `index.ts`:

1. `src/features/admin` — Master data & settings constants
2. `src/features/appointments` — Appointment scheduling & reception check-in
3. `src/features/archive` — File storage, signed URL access & archive events
4. `src/features/assets` — Land GCN & vehicle plate asset tracking
5. `src/features/audit` — Audit trail logging DTOs
6. `src/features/auth` — Auth context provider & hooks
7. `src/features/certification` — Signature certification DTOs
8. `src/features/certified-copy` — Certified true copy DTOs
9. `src/features/customers` — Customer directory, CCCD duplicate check & history
10. `src/features/dashboard` — Overview dashboard widgets
11. `src/features/dossiers` — Interactive 6-tab Dossier Workspace
12. `src/features/fast-services` — Fast Services transaction logic
13. `src/features/intake` — Reception Intake & dossier creation
14. `src/features/numbering` — Legal numbering sequence queries
15. `src/features/payments` — Fee summaries & payment allocations
16. `src/features/reports` — Legal registers & financial reporting views
17. `src/features/templates` — Contract types, templates, versioning, witness clauses
18. `src/features/workflow` — 9-state FSM workflow state machine & tasks
