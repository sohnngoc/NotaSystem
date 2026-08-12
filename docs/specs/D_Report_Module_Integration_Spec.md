# NotaSys — Report Module Integration Spec v2

## 1. Source-derived report templates

The client samples establish three mandatory report families:

1. **Transaction / Notary Register** — STT, Ngày, SCC, Nội dung, Khách hàng, Tiền thực thu, NV, CCV, Ghi chú.
2. **Detailed Legal Register** — number/date, parties + ID numbers, contract/document type, notary, configurable fee components, detailed asset/subject description, note.
3. **Monthly Income–Expense Management Report** — income/expense rows, totals, management delta, petty-cash opening/closing, expense grouping by categories/counterparties (including bank/partner/CTV where configured).

## 2. Critical modelling decision: actual receipts and allocations

Do **not** calculate report revenue from dossier fee items. Fee items are expected/charged values. `payments` are actual receipts. One payment can cover multiple dossiers/documents, therefore implement `payment_allocations`. Global totals count the payment once; row reports display allocated amount or a shared-receipt marker.

## 3. Report Center IA

- Reports / Sổ giao dịch
- Reports / Sổ pháp lý
- Reports / Thu–chi tháng
- Reports / Đối soát thu
- Reports / Quỹ tiền mặt
- Reports / Sản lượng NV/CCV
- Reports / Tồn đọng & lưu trữ
- Reports / Lịch sử export & đóng kỳ

## 4. Canonical filter bar

Date basis, from/to, branch, service type, contract type, NV, CCV, payment status, payment method, account/cashbox, expense category, counterparty, verification status. Persist filters in URL/query state so a report view is shareable/reproducible inside the app.

## 5. UI behavior

- Web grid is normalized and readable; printed PDF may reproduce grouped/merged cells from legacy paper forms.
- Sticky filters + sticky table header.
- Row click opens a source-detail drawer; never show a total without drill-down.
- Show reconciliation badges: Unallocated receipt, Issued but unpaid, Missing SCC, Missing CCV, Cash mismatch.
- Export actions are permission-gated and audited.

## 6. Finance scope boundary

This module supports **internal management reporting** and reconciliation. It is not automatically a statutory accounting/tax system. Labels such as “doanh thu chưa thuế” or “tạm lời” are configurable until the client supplies formal accounting rules.

## 7. Data model additions

`dossiers.notary_id`, `profiles.display_short_code`, `financial_accounts`, `expense_categories`, `financial_counterparties`, `expenses`, `payment_allocations`, `period_closings`, `report_exports`.

## 8. Required report projections

- `vw_transaction_register`
- `vw_legal_register`
- `vw_payment_reconciliation`
- `vw_daily_actual_receipts`
- `vw_monthly_income_expense`
- `vw_expense_breakdown`
- `vw_cash_balance_daily`

## 9. Print/export

Support XLSX and PDF. PDF templates: A4 portrait for compact lists, A4/A3 landscape for legal register, repeated header, page numbers, filter/date caption, continuous row numbering, currency formatting, no row split where possible.

## 10. Security

Separate permissions: `REPORT_VIEW_OPERATIONAL`, `REPORT_VIEW_FINANCE`, `REPORT_VIEW_LEGAL_PII`, `REPORT_EXPORT`, `FINANCE_EXPENSE_WRITE`, `PERIOD_CLOSE`, `PERIOD_REOPEN`. All export/close/reopen actions write audit logs.

## 11. UAT fixtures

Create seeded fixtures that include: (a) multiple contracts in one day, (b) one payment allocated to 2 dossiers, (c) one issued dossier unpaid, (d) one expense per major category, (e) cash opening + inflow - outflow = closing, (f) a legal dossier with multiple parties and one asset. Assert report totals and row projections exactly.

## 12. Open questions for client

- Meaning of handwritten checkmarks / final status column in the transaction register.
- Exact names and semantics of the two money columns in the detailed legal register.
- Whether “SCC” is always the notary/certification number for every row and which numbering sequence maps to it.
- Whether bank/partner detail is commission, referral fee, deduction, or another expense class.
- Which reports must match an official government/legal form pixel-for-pixel, versus only preserve the same information.
