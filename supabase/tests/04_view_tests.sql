-- =============================================================================
-- 04_view_tests.sql
-- pgTAP view integrity tests: T-040 through T-047
-- Verifies all report views exist and return expected columns.
-- =============================================================================

BEGIN;
SELECT plan(8);

-- T-040: vw_transaction_register exists and has required columns
SELECT has_view('public', 'vw_transaction_register',
  'T-040: vw_transaction_register exists');

SELECT has_column('public', 'vw_transaction_register', 'actual_received',
  'T-040b: vw_transaction_register has actual_received (NOT payment.amount — anti-double-count)');

SELECT hasnt_column('public', 'vw_transaction_register', 'verification_mark',
  'T-040c: vw_transaction_register has no verification_mark (OQ-005)');

-- T-041: vw_legal_register exists
SELECT has_view('public', 'vw_legal_register',
  'T-041: vw_legal_register exists');

-- T-042: vw_payment_reconciliation exists and has unallocated_amount
SELECT has_view('public', 'vw_payment_reconciliation',
  'T-042a: vw_payment_reconciliation exists');
SELECT has_column('public', 'vw_payment_reconciliation', 'unallocated_amount',
  'T-042b: vw_payment_reconciliation has unallocated_amount');

-- T-043: vw_daily_actual_receipts exists
SELECT has_view('public', 'vw_daily_actual_receipts',
  'T-043: vw_daily_actual_receipts exists');

-- T-044: vw_monthly_income_expense exists and has management_delta (NOT profit)
SELECT has_view('public', 'vw_monthly_income_expense',
  'T-044a: vw_monthly_income_expense exists');

-- T-045: vw_expense_breakdown exists
SELECT has_view('public', 'vw_expense_breakdown',
  'T-045: vw_expense_breakdown exists');

-- T-046: vw_cash_balance_daily exists
SELECT has_view('public', 'vw_cash_balance_daily',
  'T-046: vw_cash_balance_daily exists');

-- T-047: vw_staff_productivity exists
SELECT has_view('public', 'vw_staff_productivity',
  'T-047: vw_staff_productivity exists');

SELECT has_column('public', 'vw_monthly_income_expense', 'management_delta',
  'T-044b: vw_monthly_income_expense has management_delta (not profit)');

SELECT * FROM finish();
ROLLBACK;
