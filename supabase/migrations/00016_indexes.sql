-- =============================================================================
-- 00016_indexes.sql
-- Additional composite indexes required for report view performance.
-- Per REPORTING_DATA_MODEL.md §3.
--
-- NOTE: timestamptz::date cast is timezone-dependent (NOT IMMUTABLE).
-- Indexes on date-cast expressions require an IMMUTABLE wrapper function
-- or we index the raw timestamptz and use date-range queries.
-- We use the raw column approach for correctness.
-- =============================================================================

-- dossier_parties: primary party lookup (sort_order=0 join for transaction register)
CREATE INDEX IF NOT EXISTS idx_dossier_parties_dossier_sort_order
  ON dossier_parties (dossier_id, sort_order);

-- dossier_fee_items: fee breakdown per type for legal register
CREATE INDEX IF NOT EXISTS idx_dossier_fee_items_dossier_fee_type
  ON dossier_fee_items (dossier_id, fee_type);

-- payments: daily receipts query (org + status + received_at)
-- Application must filter by date range: received_at >= day_start AND received_at < day_end
-- We index received_at as timestamptz to avoid immutability issues with ::date cast
CREATE INDEX IF NOT EXISTS idx_payments_org_status_received_at
  ON payments (organization_id, status, received_at);

-- payments: cash balance by account + received_at
CREATE INDEX IF NOT EXISTS idx_payments_org_method_account_received_at
  ON payments (organization_id, method, financial_account_id, received_at);

-- expenses: monthly expense summary
CREATE INDEX IF NOT EXISTS idx_expenses_org_status_date
  ON expenses (organization_id, status, expense_date);

-- expenses: counterparty breakdown
CREATE INDEX IF NOT EXISTS idx_expenses_counterparty_date
  ON expenses (counterparty_id, expense_date);
