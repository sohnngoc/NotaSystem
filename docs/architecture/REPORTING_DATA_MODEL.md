# NotaSys v2 — Reporting Data Model

> View contracts, column specifications, aggregation rules, and anti-double-count
> design. Derived from real office report samples and spec D.

---

## 1. Report Architecture

Reports are SQL views over source tables. No summary tables. No manually
maintained totals. Every total drills down to source records.

```
Source Tables                    Views                         Application
─────────────                   ─────                         ───────────
dossiers ──────────┐
issued_numbers ────┤
customers ─────────┤───→ vw_transaction_register ───→ Web grid + filters
dossier_parties ───┤                                    ↓
payments ──────────┤                               XLSX/PDF export
payment_allocations┤
profiles ──────────┤───→ vw_legal_register ─────────→ ...
dossier_fee_items ─┤
contract_types ────┤───→ vw_payment_reconciliation ─→ ...
expenses ──────────┤
expense_categories ┤───→ vw_monthly_income_expense ─→ ...
financial_accounts ┤
financial_          │───→ vw_expense_breakdown ──────→ ...
  counterparties ──┘
                    ├───→ vw_daily_actual_receipts ──→ ...
                    ├───→ vw_cash_balance_daily ─────→ ...
                    └───→ vw_staff_productivity ─────→ ...
```

---

## 2. View Contracts

### 2.1 `vw_transaction_register`

**Purpose**: The primary daily transaction register matching the handwritten
"Sổ giao dịch" (columns: STT, Ngày, SCC, Nội dung, Khách hàng, Tiền thực thu, NV, CCV, Ghi chú).

**Source image reference**: `report_statistic_transaction_*.jpeg`

| #   | Column             | Type          | Source                                                          | Description                                       |
| --- | ------------------ | ------------- | --------------------------------------------------------------- | ------------------------------------------------- |
| 1   | `row_number`       | bigint        | `ROW_NUMBER() OVER (ORDER BY d.received_at, isn.numeric_value)` | STT — continuous row number                       |
| 2   | `transaction_date` | date          | `d.received_at::date`                                           | Ngày                                              |
| 3   | `scc_number`       | text          | `isn.number_text`                                               | SCC/Số — primary issued number                    |
| 4   | `scc_numeric`      | bigint        | `isn.numeric_value`                                             | For sorting                                       |
| 5   | `content`          | text          | `ct.short_name OR ct.name OR st.name`                           | Nội dung — contract/service type display          |
| 6   | `customer_name`    | text          | Primary party's `c.full_name`                                   | Khách hàng                                        |
| 7   | `actual_received`  | numeric(18,2) | `pa.allocated_amount`                                           | Tiền thực thu — allocated amount for this dossier |
| 8   | `staff_code`       | text          | `owner_profile.display_short_code`                              | NV                                                |
| 9   | `notary_code`      | text          | `notary_profile.display_short_code`                             | CCV                                               |
| 10  | `report_note`      | text          | `d.report_note`                                                 | Ghi chú — free-text note                          |
| 11  | `dossier_id`       | uuid          | `d.id`                                                          | For drill-down                                    |
| 12  | `organization_id`  | uuid          | `d.organization_id`                                             | For RLS/filtering                                 |
| 13  | `branch_id`        | uuid          | `d.branch_id`                                                   | For branch filter                                 |
| 14  | `service_type_id`  | uuid          | `d.service_type_id`                                             | For service filter                                |
| 15  | `contract_type_id` | uuid          | `d.contract_type_id`                                            | For contract filter                               |
| 16  | `payment_status`   | text          | `d.payment_status`                                              | For payment filter                                |
| 17  | `dossier_status`   | text          | `d.status`                                                      | For status filter                                 |

**Source tables**: `dossiers d`

- `LEFT JOIN issued_numbers isn ON isn.dossier_id = d.id AND isn.status = 'ACTIVE'`
- `LEFT JOIN contract_types ct ON ct.id = d.contract_type_id`
- `LEFT JOIN service_types st ON st.id = d.service_type_id`
- `LEFT JOIN dossier_parties dp ON dp.dossier_id = d.id AND dp.sort_order = 0` (primary party)
- `LEFT JOIN customers c ON c.id = dp.customer_id`
- `LEFT JOIN payment_allocations pa ON pa.dossier_id = d.id`
- `LEFT JOIN payments p ON p.id = pa.payment_id AND p.status = 'PAID'`
- `LEFT JOIN profiles owner_profile ON owner_profile.id = d.owner_id`
- `LEFT JOIN profiles notary_profile ON notary_profile.id = d.notary_id`

**Aggregation**: `SUM(pa.allocated_amount)` grouped by dossier — gives the total actual received per dossier.

**Anti-double-count**: Uses `payment_allocations.allocated_amount`, NOT `payments.amount`. If one payment covers 2 dossiers, each dossier shows only its allocated portion.

**Filter dimensions**: `transaction_date` range, `branch_id`, `service_type_id`, `contract_type_id`, `owner_id`, `notary_id`, `payment_status`, `dossier_status`.

**Indexes needed on source tables**:

- `dossiers(organization_id, branch_id, received_at)` — already defined
- `issued_numbers(dossier_id, status)` — needed for join
- `payment_allocations(dossier_id)` — already defined
- `dossier_parties(dossier_id, sort_order)` — needed for primary party lookup

**Note on SCC column (OQ-006)**: The view shows the primary issued number for any dossier type. For notary dossiers, this is the SCC. For fast services, it shows their respective number. The column header in the UI is configurable.

---

### 2.2 `vw_legal_register`

**Purpose**: Detailed legal register matching "Hồ sơ pháp lý" — full party details,
CCCD numbers, asset descriptions, fee breakdown.

**Source image reference**: `report_legal Large.jpeg`

| #   | Column                  | Type          | Source                                                                 | Description                        |
| --- | ----------------------- | ------------- | ---------------------------------------------------------------------- | ---------------------------------- |
| 1   | `scc_number`            | text          | `isn.number_text`                                                      | Số công chứng                      |
| 2   | `scc_numeric`           | bigint        | `isn.numeric_value`                                                    | Sort key                           |
| 3   | `transaction_date`      | date          | `d.received_at::date`                                                  | Ngày                               |
| 4   | `parties_display`       | text          | Aggregated from `dossier_parties` + `customers` + `customer_documents` | Full party listing with CCCD (PII) |
| 5   | `contract_type_name`    | text          | `ct.name`                                                              | Loại hợp đồng/văn bản              |
| 6   | `notary_name`           | text          | `notary_profile.full_name`                                             | CCV                                |
| 7   | `fee_service_amount`    | numeric(18,2) | `SUM(dfi.total_amount) WHERE fee_type = 'SERVICE'`                     | Phí dịch vụ                        |
| 8   | `fee_government_amount` | numeric(18,2) | `SUM(dfi.total_amount) WHERE fee_type = 'GOVERNMENT'`                  | Phí nhà nước                       |
| 9   | `asset_description`     | text          | Aggregated from `dossier_assets` + `assets` + sub-type details         | Tài sản / nội dung                 |
| 10  | `note`                  | text          | `d.report_note`                                                        | Ghi chú                            |
| 11  | `dossier_id`            | uuid          | `d.id`                                                                 | Drill-down                         |
| 12  | `organization_id`       | uuid          |                                                                        | Filter                             |
| 13  | `branch_id`             | uuid          |                                                                        | Filter                             |

**Source tables**: `dossiers d`

- `INNER JOIN issued_numbers isn ...` (only issued dossiers appear in legal register)
- `LEFT JOIN contract_types ct ...`
- Subquery for parties: aggregate `dossier_parties` → `customers` → `customer_documents` into a formatted text block
- Subquery for assets: aggregate `dossier_assets` → `assets` → `land_assets` / `vehicle_assets` into description
- Subquery for fees: `dossier_fee_items` grouped by `fee_type`
- `LEFT JOIN profiles notary_profile ...`

**Two money columns (OQ-007 — UNCONFIRMED)**: The view uses `fee_type` as a
grouping key to produce separate columns. Column 7 groups by one `fee_type`
value, column 8 by another. The exact mapping (e.g., SERVICE vs GOVERNMENT)
is **not confirmed by business**. Implementation should use configurable
grouping keys, not hardcoded semantics.

**PII**: This view contains CCCD numbers. Reading requires `report.view_legal_pii` permission. Application layer masks CCCD for users without this permission.

**Filter dimensions**: `scc_number` range, `transaction_date` range, `branch_id`, `contract_type_id`, `notary_id`.

---

### 2.3 `vw_payment_reconciliation`

**Purpose**: Reconciliation view showing each payment with allocated vs unallocated amounts.

| #   | Column                   | Type          | Source                                  |
| --- | ------------------------ | ------------- | --------------------------------------- |
| 1   | `payment_id`             | uuid          | `p.id`                                  |
| 2   | `received_at`            | timestamptz   | `p.received_at`                         |
| 3   | `payment_amount`         | numeric(18,2) | `p.amount`                              |
| 4   | `allocated_amount`       | numeric(18,2) | `COALESCE(SUM(pa.allocated_amount), 0)` |
| 5   | `unallocated_amount`     | numeric(18,2) | `p.amount - allocated_amount`           |
| 6   | `allocation_count`       | int           | `COUNT(pa.id)`                          |
| 7   | `method`                 | text          | `p.method`                              |
| 8   | `status`                 | text          | `p.status`                              |
| 9   | `reference_no`           | text          | `p.reference_no`                        |
| 10  | `received_by_name`       | text          | `profiles.full_name`                    |
| 11  | `financial_account_name` | text          | `fa.name`                               |
| 12  | `organization_id`        | uuid          | `p.organization_id`                     |
| 13  | `branch_id`              | uuid          | `p.branch_id`                           |

**Source**: `payments p LEFT JOIN payment_allocations pa ON pa.payment_id = p.id`
GROUP BY `p.id`

**Reconciliation badges** (application layer):

- `unallocated_amount > 0 AND received_at < now() - interval '7 days'` → "Unallocated > 7 days"
- `status = 'PAID' AND allocation_count = 0` → "No allocation"

---

### 2.4 `vw_daily_actual_receipts`

**Purpose**: Daily totals of actual received payments by branch, method, and account.

| #   | Column                 | Type          | Source                   |
| --- | ---------------------- | ------------- | ------------------------ |
| 1   | `receipt_date`         | date          | `p.received_at::date`    |
| 2   | `branch_id`            | uuid          | `p.branch_id`            |
| 3   | `method`               | text          | `p.method`               |
| 4   | `financial_account_id` | uuid          | `p.financial_account_id` |
| 5   | `total_amount`         | numeric(18,2) | `SUM(p.amount)`          |
| 6   | `payment_count`        | int           | `COUNT(p.id)`            |
| 7   | `organization_id`      | uuid          | `p.organization_id`      |

**Source**: `payments p WHERE status = 'PAID'`
GROUP BY `receipt_date, branch_id, method, financial_account_id, organization_id`

**Anti-double-count**: Uses `payments.amount` for daily total (the actual receipt amount, not allocations). This gives the true daily inflow. Allocation amounts are used only for per-dossier drill-down.

---

### 2.5 `vw_monthly_income_expense`

**Purpose**: Monthly management report matching the "BẢNG TỔNG THU-CHI THÁNG".

**Source image reference**: `report_expense_summary Large.jpeg`

| #   | Column             | Type          | Source                                         |
| --- | ------------------ | ------------- | ---------------------------------------------- |
| 1   | `month_start`      | date          | `date_trunc('month', ...)`                     |
| 2   | `organization_id`  | uuid          |                                                |
| 3   | `branch_id`        | uuid          |                                                |
| 4   | `total_income`     | numeric(18,2) | `SUM(payments.amount) WHERE status = 'PAID'`   |
| 5   | `total_expense`    | numeric(18,2) | `SUM(expenses.amount) WHERE status = 'POSTED'` |
| 6   | `management_delta` | numeric(18,2) | `total_income - total_expense`                 |

**Source**: CTE with income from `payments` and expenses from `expenses`, FULL JOIN on month.

**Label**: `management_delta` is the configurable "doanh thu chưa thuế / tạm lời" — NOT statutory profit. Per spec D §6.

---

### 2.6 `vw_expense_breakdown`

**Purpose**: Expense breakdown by category and counterparty, matching the expense section of the monthly report.

| #   | Column                   | Type          | Source                                |
| --- | ------------------------ | ------------- | ------------------------------------- |
| 1   | `expense_date`           | date          | `e.expense_date`                      |
| 2   | `month_start`            | date          | `date_trunc('month', e.expense_date)` |
| 3   | `category_code`          | text          | `ec.code`                             |
| 4   | `category_name`          | text          | `ec.name`                             |
| 5   | `counterparty_name`      | text          | `fc.name`                             |
| 6   | `counterparty_type`      | text          | `fc.counterparty_type`                |
| 7   | `description`            | text          | `e.description`                       |
| 8   | `amount`                 | numeric(18,2) | `e.amount`                            |
| 9   | `payment_method`         | text          | `e.payment_method`                    |
| 10  | `financial_account_name` | text          | `fa.name`                             |
| 11  | `status`                 | text          | `e.status`                            |
| 12  | `organization_id`        | uuid          | `e.organization_id`                   |
| 13  | `branch_id`              | uuid          | `e.branch_id`                         |

**Source**: `expenses e` joined with `expense_categories ec`, `financial_counterparties fc`, `financial_accounts fa`

**Counterparty grouping (OQ-008 — UNCONFIRMED)**: The observed bank/partner
breakdown section on the expense report contains names that appear to be
financial institutions and at least one non-bank counterparty. These are
modeled via `financial_counterparties` (not `financial_accounts` — see
correction in P0-O2R). The application groups expenses by
`counterparty_name` to produce the breakdown section. The exact business
meaning of this grouping requires confirmation.

---

### 2.7 `vw_cash_balance_daily`

**Purpose**: Daily cash balance tracking — opening + inflow − outflow = closing.

| #   | Column                 | Type          | Source                                                                                         |
| --- | ---------------------- | ------------- | ---------------------------------------------------------------------------------------------- |
| 1   | `balance_date`         | date          |                                                                                                |
| 2   | `financial_account_id` | uuid          |                                                                                                |
| 3   | `account_name`         | text          | `fa.name`                                                                                      |
| 4   | `account_type`         | text          | `fa.account_type`                                                                              |
| 5   | `cash_inflow`          | numeric(18,2) | `SUM(payments.amount) WHERE method = 'CASH' AND financial_account_id = X AND date = Y`         |
| 6   | `cash_outflow`         | numeric(18,2) | `SUM(expenses.amount) WHERE payment_method = 'CASH' AND financial_account_id = X AND date = Y` |
| 7   | `net_change`           | numeric(18,2) | `cash_inflow - cash_outflow`                                                                   |
| 8   | `organization_id`      | uuid          |                                                                                                |
| 9   | `branch_id`            | uuid          |                                                                                                |

**Note**: Opening balance is NOT stored in the view. It requires either:

- A seed value in `financial_accounts.opening_balance` + cumulative sum of net_changes.
- Or the period_closings summary to carry forward the closing balance.

Application layer computes: `opening_balance + SUM(net_change over range) = closing_balance`.

The expense summary report's "Ghi chú lật vật tháng" section uses:

- Tồn đầu tháng (opening balance) from prior period closing
- Tổng chi lặt vặt (petty cash outflow) from CASH expenses in the month
- Tồn cuối tháng (closing) = opening − outflow

---

### 2.8 `vw_staff_productivity`

**Purpose**: Staff and notary productivity metrics.

| #   | Column            | Type          | Source                        |
| --- | ----------------- | ------------- | ----------------------------- |
| 1   | `period_start`    | date          |                               |
| 2   | `period_end`      | date          |                               |
| 3   | `staff_id`        | uuid          | `d.owner_id` OR `d.notary_id` |
| 4   | `staff_name`      | text          | `profiles.full_name`          |
| 5   | `staff_code`      | text          | `profiles.display_short_code` |
| 6   | `role`            | text          | `'NV'` or `'CCV'`             |
| 7   | `dossier_count`   | int           | `COUNT(d.id)`                 |
| 8   | `issued_count`    | int           | `COUNT(isn.id)`               |
| 9   | `total_fees`      | numeric(18,2) | `SUM(dfi.total_amount)`       |
| 10  | `total_received`  | numeric(18,2) | `SUM(pa.allocated_amount)`    |
| 11  | `organization_id` | uuid          |                               |
| 12  | `branch_id`       | uuid          |                               |

**Source**: Dual query — one for `owner_id` (NV) and one for `notary_id` (CCV), UNION ALL.

**Filter dimensions**: date range, branch_id, staff_id, role.

---

## 3. Indexes Required for Report Performance

These indexes are critical for report view performance. They supplement the
indexes already defined on each table in DATABASE_SCHEMA_CATALOG.md.

| Table               | Index                                                                     | Purpose                          |
| ------------------- | ------------------------------------------------------------------------- | -------------------------------- |
| `issued_numbers`    | `btree(dossier_id, status)`                                               | Transaction/legal register join  |
| `dossier_parties`   | `btree(dossier_id, sort_order)`                                           | Primary party lookup             |
| `dossier_fee_items` | `btree(dossier_id, fee_type)`                                             | Fee breakdown for legal register |
| `payments`          | `btree(organization_id, status, received_at::date)`                       | Daily receipts                   |
| `payments`          | `btree(organization_id, method, financial_account_id, received_at::date)` | Cash balance                     |
| `expenses`          | `btree(organization_id, status, expense_date)`                            | Monthly expense                  |
| `expenses`          | `btree(category_id, expense_date)`                                        | Category breakdown               |
| `expenses`          | `btree(counterparty_id, expense_date)`                                    | Counterparty breakdown           |

---

## 4. Anti-Double-Count Rules Summary

| Scenario                      | Rule                                                                                                              |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| One payment covers 2 dossiers | Transaction register shows `allocated_amount` per dossier, not full `payment.amount`                              |
| Global daily/monthly totals   | Use `SUM(payments.amount)` — the actual receipt amount (counted once)                                             |
| Per-dossier received amount   | Use `SUM(payment_allocations.allocated_amount)` for the dossier                                                   |
| Fee vs. received distinction  | `dossier_fee_items.total_amount` = expected. `payment_allocations.allocated_amount` = actual received. Never mix. |
| Voided payment                | `WHERE p.status = 'PAID'` — voided payments excluded from all totals                                              |
| Voided expense                | `WHERE e.status = 'POSTED'` — voided expenses excluded                                                            |

---

## 5. Report-Specific Open Question Status

> **Important**: Items below marked UNCONFIRMED require business input.
> The data model provides a configurable mechanism for each, allowing
> development to proceed without blocking on confirmation.

| OQ                              | Status          | Data Model Mechanism                                                                            | Business Confirmation Needed                                                    |
| ------------------------------- | --------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| OQ-005 (handwritten marks)      | **UNCONFIRMED** | No dedicated field. `report_note` available for free text.                                      | What do ✓/V/X marks mean? Are they a status, a verification, or something else? |
| OQ-006 (SCC column)             | Configurable    | `vw_transaction_register` shows `issued_numbers.number_text`. Column header configurable in UI. | Confirmed: shows primary issued number regardless of service type.              |
| OQ-007 (two money columns)      | **UNCONFIRMED** | `fee_type` grouping key on `dossier_fee_items`. View can produce N columns grouped by fee_type. | What do the two columns represent? Are they SERVICE vs GOVERNMENT?              |
| OQ-008 (bank/partner breakdown) | **UNCONFIRMED** | `financial_counterparties` table with configurable `counterparty_type`.                         | Which observed names are real office accounts vs. external counterparties?      |
| OQ-009 (report format)          | Defaulted       | Web grid normalized. PDF configurable per report code.                                          | No blocking question.                                                           |
