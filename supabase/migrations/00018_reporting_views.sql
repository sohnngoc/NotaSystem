-- =============================================================================
-- 00018_reporting_views.sql
-- All report views per REPORTING_DATA_MODEL.md.
-- Views do NOT embed org filters — RLS provides defense-in-depth.
-- Application layer adds WHERE organization_id = :org_id at query time.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- vw_transaction_register
-- Primary daily transaction register (Sổ giao dịch).
-- Uses payment_allocations.allocated_amount NOT payments.amount
-- to prevent double-counting when one payment covers multiple dossiers.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_transaction_register AS
SELECT
  ROW_NUMBER() OVER (
    PARTITION BY d.organization_id
    ORDER BY d.received_at, isn.numeric_value NULLS LAST
  )                                                   AS row_number,
  d.received_at::date                                  AS transaction_date,
  isn.number_text                                      AS scc_number,
  isn.numeric_value                                    AS scc_numeric,
  COALESCE(ct.short_name, ct.name, st.name)            AS content,
  c.full_name                                          AS customer_name,
  COALESCE(SUM(pa.allocated_amount) FILTER (
    WHERE p.status = 'PAID'
  ), 0)                                               AS actual_received,
  owner_profile.display_short_code                     AS staff_code,
  notary_profile.display_short_code                    AS notary_code,
  d.report_note                                        AS report_note,
  d.id                                                 AS dossier_id,
  d.organization_id                                    AS organization_id,
  d.branch_id                                          AS branch_id,
  d.service_type_id                                    AS service_type_id,
  d.contract_type_id                                   AS contract_type_id,
  d.payment_status                                     AS payment_status,
  d.status                                             AS dossier_status
FROM dossiers d
LEFT JOIN issued_numbers isn
  ON isn.dossier_id = d.id AND isn.status = 'ACTIVE'
LEFT JOIN contract_types ct
  ON ct.id = d.contract_type_id
LEFT JOIN service_types st
  ON st.id = d.service_type_id
LEFT JOIN dossier_parties dp
  ON dp.dossier_id = d.id AND dp.sort_order = 0
LEFT JOIN customers c
  ON c.id = dp.customer_id
LEFT JOIN payment_allocations pa
  ON pa.dossier_id = d.id
LEFT JOIN payments p
  ON p.id = pa.payment_id
LEFT JOIN profiles owner_profile
  ON owner_profile.id = d.owner_id
LEFT JOIN profiles notary_profile
  ON notary_profile.id = d.notary_id
GROUP BY
  d.id, d.received_at, d.organization_id, d.branch_id,
  d.service_type_id, d.contract_type_id, d.payment_status,
  d.status, d.owner_id, d.notary_id, d.report_note,
  isn.number_text, isn.numeric_value,
  ct.short_name, ct.name, st.name,
  c.full_name,
  owner_profile.display_short_code,
  notary_profile.display_short_code;

COMMENT ON VIEW vw_transaction_register
  IS 'Daily transaction register. actual_received = allocated_amount to prevent double-count (OQ-006).';

-- ---------------------------------------------------------------------------
-- vw_legal_register
-- Legal register with party details, CCCD numbers, fee breakdown by type.
-- INNER JOIN issued_numbers: only issued dossiers appear.
-- PII present — application masks for users without report.view_legal_pii.
-- OQ-007: fee columns use fee_type as grouping key (not confirmed semantics).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_legal_register AS
WITH party_summary AS (
  SELECT
    dp.dossier_id,
    string_agg(
      c.full_name
      || COALESCE(' (' || cd.document_no || ')', ''),
      '; '
      ORDER BY dp.sort_order
    ) AS parties_display
  FROM dossier_parties dp
  JOIN customers c ON c.id = dp.customer_id
  LEFT JOIN customer_documents cd
    ON cd.customer_id = c.id AND cd.is_primary = true
  GROUP BY dp.dossier_id
),
asset_summary AS (
  SELECT
    da.dossier_id,
    string_agg(a.display_name, '; ' ORDER BY da.sort_order) AS asset_description
  FROM dossier_assets da
  JOIN assets a ON a.id = da.asset_id
  GROUP BY da.dossier_id
),
fee_summary AS (
  SELECT
    dfi.dossier_id,
    SUM(dfi.total_amount) FILTER (WHERE dfi.fee_type = 'SERVICE')    AS fee_service_amount,
    SUM(dfi.total_amount) FILTER (WHERE dfi.fee_type = 'GOVERNMENT') AS fee_government_amount
  FROM dossier_fee_items dfi
  GROUP BY dfi.dossier_id
)
SELECT
  isn.number_text                                      AS scc_number,
  isn.numeric_value                                    AS scc_numeric,
  d.received_at::date                                  AS transaction_date,
  ps.parties_display                                   AS parties_display,
  ct.name                                              AS contract_type_name,
  notary_profile.full_name                             AS notary_name,
  COALESCE(fs.fee_service_amount, 0)                   AS fee_service_amount,
  COALESCE(fs.fee_government_amount, 0)                AS fee_government_amount,
  as2.asset_description                                AS asset_description,
  d.report_note                                        AS note,
  d.id                                                 AS dossier_id,
  d.organization_id                                    AS organization_id,
  d.branch_id                                          AS branch_id
FROM dossiers d
INNER JOIN issued_numbers isn
  ON isn.dossier_id = d.id AND isn.status = 'ACTIVE'
LEFT JOIN contract_types ct
  ON ct.id = d.contract_type_id
LEFT JOIN profiles notary_profile
  ON notary_profile.id = d.notary_id
LEFT JOIN party_summary ps ON ps.dossier_id = d.id
LEFT JOIN asset_summary as2 ON as2.dossier_id = d.id
LEFT JOIN fee_summary fs ON fs.dossier_id = d.id;

COMMENT ON VIEW vw_legal_register
  IS 'Legal register — INNER JOIN issued_numbers (issued only). PII present. fee_type grouping provisional (OQ-007).';

-- ---------------------------------------------------------------------------
-- vw_payment_reconciliation
-- Per-payment allocation summary. Shows allocated vs unallocated amounts.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_payment_reconciliation AS
SELECT
  p.id                                                 AS payment_id,
  p.received_at                                        AS received_at,
  p.amount                                             AS payment_amount,
  COALESCE(SUM(pa.allocated_amount), 0)                AS allocated_amount,
  p.amount - COALESCE(SUM(pa.allocated_amount), 0)    AS unallocated_amount,
  COUNT(pa.id)::int                                    AS allocation_count,
  p.method                                             AS method,
  p.status                                             AS status,
  p.reference_no                                       AS reference_no,
  rcvr.full_name                                       AS received_by_name,
  fa.name                                              AS financial_account_name,
  p.organization_id                                    AS organization_id,
  p.branch_id                                          AS branch_id
FROM payments p
LEFT JOIN payment_allocations pa ON pa.payment_id = p.id
LEFT JOIN profiles rcvr ON rcvr.id = p.received_by
LEFT JOIN financial_accounts fa ON fa.id = p.financial_account_id
GROUP BY
  p.id, p.received_at, p.amount, p.method, p.status,
  p.reference_no, p.organization_id, p.branch_id,
  rcvr.full_name, fa.name;

COMMENT ON VIEW vw_payment_reconciliation
  IS 'Payment reconciliation. unallocated_amount = payment.amount - SUM(allocations).';

-- ---------------------------------------------------------------------------
-- vw_daily_actual_receipts
-- Daily payment totals by branch, method, and account.
-- Uses payments.amount (not allocations) for daily inflow total.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_daily_actual_receipts AS
SELECT
  p.received_at::date                                  AS receipt_date,
  p.branch_id                                          AS branch_id,
  p.method                                             AS method,
  p.financial_account_id                               AS financial_account_id,
  SUM(p.amount)                                        AS total_amount,
  COUNT(p.id)::int                                     AS payment_count,
  p.organization_id                                    AS organization_id
FROM payments p
WHERE p.status = 'PAID'
GROUP BY
  p.received_at::date, p.branch_id, p.method,
  p.financial_account_id, p.organization_id;

COMMENT ON VIEW vw_daily_actual_receipts
  IS 'Daily actual receipts. Uses payments.amount (not allocations) for true daily inflow.';

-- ---------------------------------------------------------------------------
-- vw_monthly_income_expense
-- Monthly management summary (BẢNG TỔNG THU-CHI THÁNG).
-- management_delta is NOT statutory profit — label configurable (spec D §6).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_monthly_income_expense AS
WITH income AS (
  SELECT
    date_trunc('month', received_at)::date  AS month_start,
    organization_id,
    branch_id,
    SUM(amount)                              AS total_income
  FROM payments
  WHERE status = 'PAID'
  GROUP BY date_trunc('month', received_at)::date, organization_id, branch_id
),
expense AS (
  SELECT
    date_trunc('month', expense_date)::date AS month_start,
    organization_id,
    branch_id,
    SUM(amount)                              AS total_expense
  FROM expenses
  WHERE status = 'POSTED'
  GROUP BY date_trunc('month', expense_date)::date, organization_id, branch_id
)
SELECT
  COALESCE(i.month_start, e.month_start)       AS month_start,
  COALESCE(i.organization_id, e.organization_id) AS organization_id,
  COALESCE(i.branch_id, e.branch_id)           AS branch_id,
  COALESCE(i.total_income, 0)                  AS total_income,
  COALESCE(e.total_expense, 0)                 AS total_expense,
  COALESCE(i.total_income, 0)
    - COALESCE(e.total_expense, 0)             AS management_delta
FROM income i
FULL JOIN expense e
  ON e.month_start = i.month_start
  AND e.organization_id = i.organization_id
  AND COALESCE(e.branch_id::text, '') = COALESCE(i.branch_id::text, '');

COMMENT ON VIEW vw_monthly_income_expense
  IS 'Monthly income-expense summary. management_delta = income - expense (NOT statutory profit, per spec D §6).';

-- ---------------------------------------------------------------------------
-- vw_expense_breakdown
-- Expense detail by category and counterparty.
-- OQ-008: counterparty grouping semantics unconfirmed.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_expense_breakdown AS
SELECT
  e.expense_date                                       AS expense_date,
  date_trunc('month', e.expense_date)::date            AS month_start,
  ec.code                                              AS category_code,
  ec.name                                              AS category_name,
  fc.name                                              AS counterparty_name,
  fc.counterparty_type                                 AS counterparty_type,
  e.description                                        AS description,
  e.amount                                             AS amount,
  e.payment_method                                     AS payment_method,
  fa.name                                              AS financial_account_name,
  e.status                                             AS status,
  e.organization_id                                    AS organization_id,
  e.branch_id                                          AS branch_id
FROM expenses e
JOIN expense_categories ec ON ec.id = e.category_id
LEFT JOIN financial_counterparties fc ON fc.id = e.counterparty_id
LEFT JOIN financial_accounts fa ON fa.id = e.financial_account_id;

COMMENT ON VIEW vw_expense_breakdown
  IS 'Expense breakdown by category and counterparty. Counterparty grouping provisional (OQ-008).';

-- ---------------------------------------------------------------------------
-- vw_cash_balance_daily
-- Daily cash inflow minus outflow by financial account.
-- Note: Opening balance NOT stored in view — computed by application from
-- prior period_closings + cumulative net_change.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_cash_balance_daily AS
WITH cash_in AS (
  SELECT
    received_at::date   AS balance_date,
    financial_account_id,
    organization_id,
    branch_id,
    SUM(amount)          AS cash_inflow
  FROM payments
  WHERE status = 'PAID'
    AND method = 'CASH'
    AND financial_account_id IS NOT NULL
  GROUP BY received_at::date, financial_account_id, organization_id, branch_id
),
cash_out AS (
  SELECT
    expense_date         AS balance_date,
    financial_account_id,
    organization_id,
    branch_id,
    SUM(amount)          AS cash_outflow
  FROM expenses
  WHERE status = 'POSTED'
    AND payment_method = 'CASH'
    AND financial_account_id IS NOT NULL
  GROUP BY expense_date, financial_account_id, organization_id, branch_id
)
SELECT
  COALESCE(ci.balance_date, co.balance_date)           AS balance_date,
  COALESCE(ci.financial_account_id, co.financial_account_id) AS financial_account_id,
  fa.name                                              AS account_name,
  fa.account_type                                      AS account_type,
  COALESCE(ci.cash_inflow, 0)                          AS cash_inflow,
  COALESCE(co.cash_outflow, 0)                         AS cash_outflow,
  COALESCE(ci.cash_inflow, 0) - COALESCE(co.cash_outflow, 0) AS net_change,
  COALESCE(ci.organization_id, co.organization_id)     AS organization_id,
  COALESCE(ci.branch_id, co.branch_id)                 AS branch_id
FROM cash_in ci
FULL JOIN cash_out co
  ON co.balance_date = ci.balance_date
  AND co.financial_account_id = ci.financial_account_id
  AND co.organization_id = ci.organization_id
  AND COALESCE(co.branch_id::text, '') = COALESCE(ci.branch_id::text, '')
JOIN financial_accounts fa
  ON fa.id = COALESCE(ci.financial_account_id, co.financial_account_id);

COMMENT ON VIEW vw_cash_balance_daily
  IS 'Daily cash balance by account. Opening balance computed from prior period_closings + cumulative net_change.';

-- ---------------------------------------------------------------------------
-- vw_staff_productivity
-- Staff (NV and CCV) productivity metrics.
-- UNION ALL to count both owner (NV) and notary (CCV) roles.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_staff_productivity AS
-- NV (owner/staff) view
SELECT
  d.received_at::date                                  AS period_start,
  d.received_at::date                                  AS period_end,
  d.owner_id                                           AS staff_id,
  p.full_name                                          AS staff_name,
  p.display_short_code                                 AS staff_code,
  'NV'::text                                           AS role,
  COUNT(d.id)::int                                     AS dossier_count,
  COUNT(isn.id)::int                                   AS issued_count,
  COALESCE(SUM(dfi.total_amount), 0)                  AS total_fees,
  COALESCE(SUM(pa_sum.allocated), 0)                  AS total_received,
  d.organization_id                                    AS organization_id,
  d.branch_id                                          AS branch_id
FROM dossiers d
JOIN profiles p ON p.id = d.owner_id
LEFT JOIN issued_numbers isn
  ON isn.dossier_id = d.id AND isn.status = 'ACTIVE'
LEFT JOIN dossier_fee_items dfi
  ON dfi.dossier_id = d.id
LEFT JOIN (
  SELECT
    dossier_id,
    SUM(pa.allocated_amount) AS allocated
  FROM payment_allocations pa
  JOIN payments pmt ON pmt.id = pa.payment_id AND pmt.status = 'PAID'
  GROUP BY dossier_id
) pa_sum ON pa_sum.dossier_id = d.id
WHERE d.owner_id IS NOT NULL
GROUP BY
  d.received_at::date, d.owner_id, d.organization_id, d.branch_id,
  p.full_name, p.display_short_code

UNION ALL

-- CCV (notary) view
SELECT
  d.received_at::date                                  AS period_start,
  d.received_at::date                                  AS period_end,
  d.notary_id                                          AS staff_id,
  p.full_name                                          AS staff_name,
  p.display_short_code                                 AS staff_code,
  'CCV'::text                                          AS role,
  COUNT(d.id)::int                                     AS dossier_count,
  COUNT(isn.id)::int                                   AS issued_count,
  COALESCE(SUM(dfi.total_amount), 0)                  AS total_fees,
  COALESCE(SUM(pa_sum.allocated), 0)                  AS total_received,
  d.organization_id                                    AS organization_id,
  d.branch_id                                          AS branch_id
FROM dossiers d
JOIN profiles p ON p.id = d.notary_id
LEFT JOIN issued_numbers isn
  ON isn.dossier_id = d.id AND isn.status = 'ACTIVE'
LEFT JOIN dossier_fee_items dfi
  ON dfi.dossier_id = d.id
LEFT JOIN (
  SELECT
    dossier_id,
    SUM(pa.allocated_amount) AS allocated
  FROM payment_allocations pa
  JOIN payments pmt ON pmt.id = pa.payment_id AND pmt.status = 'PAID'
  GROUP BY dossier_id
) pa_sum ON pa_sum.dossier_id = d.id
WHERE d.notary_id IS NOT NULL
GROUP BY
  d.received_at::date, d.notary_id, d.organization_id, d.branch_id,
  p.full_name, p.display_short_code;

COMMENT ON VIEW vw_staff_productivity
  IS 'Staff productivity metrics. UNION ALL for NV (owner) and CCV (notary) roles.';
