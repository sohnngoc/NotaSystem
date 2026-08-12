-- =============================================================================
-- 00023_grant_table_privileges.sql
-- P0-FINAL-GATE §6: GRANT table-level privileges to 'authenticated' role.
--
-- PostgreSQL RLS requires TWO layers:
--   1. Table-level GRANT (this migration)
--   2. Row-level Policy (migration 00020)
-- Without table-level GRANT, even valid RLS policies return "permission denied"
-- when accessed by the 'authenticated' role.
--
-- Also fixes: period_closings policy references removed permission 'report.period_view'
--             → updated to 'report.view_finance' per architecture §4.1
-- =============================================================================

-- ---------------------------------------------------------------------------
-- GRANT table-level SELECT, INSERT, UPDATE, DELETE to 'authenticated' role
-- for all application tables.
-- RLS policies in 00020 provide the row-level filter on top of these grants.
-- ---------------------------------------------------------------------------

-- Identity & RBAC tables
GRANT SELECT ON organizations TO authenticated;
GRANT UPDATE ON organizations TO authenticated;

GRANT SELECT, INSERT, UPDATE ON branches TO authenticated;
GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON roles TO authenticated;
GRANT SELECT ON permissions TO authenticated;
GRANT SELECT, INSERT, DELETE ON user_roles TO authenticated;
GRANT SELECT, INSERT, DELETE ON role_permissions TO authenticated;

-- Master data tables
GRANT SELECT, INSERT, UPDATE ON service_types TO authenticated;
GRANT SELECT, INSERT, UPDATE ON contract_types TO authenticated;
GRANT SELECT, INSERT, UPDATE ON party_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON document_requirements TO authenticated;
GRANT SELECT, INSERT, UPDATE ON fee_catalog TO authenticated;
GRANT SELECT, INSERT, UPDATE ON number_sequences TO authenticated;
GRANT SELECT, INSERT, UPDATE ON expense_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE ON financial_accounts TO authenticated;
GRANT SELECT, INSERT, UPDATE ON financial_counterparties TO authenticated;
GRANT SELECT, INSERT, UPDATE ON witness_clause_templates TO authenticated;

-- Customer & asset tables
GRANT SELECT, INSERT, UPDATE ON customers TO authenticated;
GRANT SELECT, INSERT, UPDATE ON customer_documents TO authenticated;
GRANT SELECT, INSERT, UPDATE ON assets TO authenticated;
GRANT SELECT, INSERT, UPDATE ON land_assets TO authenticated;
GRANT SELECT, INSERT, UPDATE ON vehicle_assets TO authenticated;

-- Dossier tables
GRANT SELECT, INSERT, UPDATE ON dossiers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON dossier_parties TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON dossier_assets TO authenticated;
GRANT SELECT, INSERT, UPDATE ON dossier_document_checklist TO authenticated;
GRANT SELECT ON dossier_step_history TO authenticated;
GRANT SELECT, INSERT, UPDATE ON tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON comments TO authenticated;
GRANT SELECT, INSERT, UPDATE ON dossier_contracts TO authenticated;

-- Contract templates
GRANT SELECT, INSERT, UPDATE ON contract_templates TO authenticated;
GRANT SELECT, INSERT ON contract_template_versions TO authenticated;

-- Number tables (read-only for authenticated; inserts via SECURITY DEFINER RPCs)
GRANT SELECT ON issued_numbers TO authenticated;

-- Finance tables
GRANT SELECT, INSERT, UPDATE ON payments TO authenticated;
GRANT SELECT ON payment_allocations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON dossier_fee_items TO authenticated;
GRANT SELECT, INSERT, UPDATE ON expenses TO authenticated;
GRANT SELECT ON period_closings TO authenticated;

-- File tables
GRANT SELECT, INSERT ON files TO authenticated;
GRANT SELECT, INSERT ON dossier_files TO authenticated;
GRANT SELECT, INSERT ON payment_files TO authenticated;
GRANT SELECT, INSERT ON expense_files TO authenticated;
GRANT SELECT, INSERT ON customer_document_files TO authenticated;

-- Audit
GRANT SELECT, INSERT ON audit_logs TO authenticated;

-- Other tables
GRANT SELECT, INSERT, UPDATE, DELETE ON appointments TO authenticated;
GRANT SELECT, INSERT, UPDATE ON notifications TO authenticated;
GRANT SELECT, INSERT, UPDATE ON report_exports TO authenticated;

-- ---------------------------------------------------------------------------
-- FIX: period_closings policy uses removed permission 'report.period_view'
-- → Replace with 'report.view_finance' per architecture §4.1
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "period_closings_select_org" ON period_closings;
CREATE POLICY "period_closings_select_org" ON period_closings
  FOR SELECT TO authenticated
  USING (organization_id = fn_current_org_id() AND fn_has_permission('report.view_finance'));

-- ---------------------------------------------------------------------------
-- FIX: appointments_delete_scheduled uses removed 'intake.cancel'
-- → Replace with 'intake.edit' (closest remaining permission for cancellation)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "appointments_delete_scheduled" ON appointments;
CREATE POLICY "appointments_delete_scheduled" ON appointments
  FOR DELETE TO authenticated
  USING (
    organization_id = fn_current_org_id() AND
    fn_has_permission('intake.edit') AND
    status = 'SCHEDULED'
  );

COMMENT ON TABLE audit_logs IS 'Append-only audit log. GRANTs: SELECT + INSERT only. No UPDATE/DELETE ever.';
