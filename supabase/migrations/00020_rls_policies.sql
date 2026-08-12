-- =============================================================================
-- 00020_rls_policies.sql
-- Row Level Security: ENABLE + FORCE on every tenant-scoped table.
-- Policies per RLS_SECURITY_MODEL.md §3.3.
-- Applied last so all tables and helper functions already exist.
-- =============================================================================

-- ===========================================================================
-- SECTION 1: Enable and Force RLS on all tenant-scoped tables
-- ===========================================================================

ALTER TABLE organizations                ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations                FORCE ROW LEVEL SECURITY;

ALTER TABLE branches                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches                     FORCE ROW LEVEL SECURITY;

ALTER TABLE profiles                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles                     FORCE ROW LEVEL SECURITY;

ALTER TABLE roles                        ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles                        FORCE ROW LEVEL SECURITY;

ALTER TABLE permissions                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions                  FORCE ROW LEVEL SECURITY;

ALTER TABLE user_roles                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles                   FORCE ROW LEVEL SECURITY;

ALTER TABLE role_permissions             ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions             FORCE ROW LEVEL SECURITY;

ALTER TABLE service_types                ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_types                FORCE ROW LEVEL SECURITY;

ALTER TABLE contract_types               ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_types               FORCE ROW LEVEL SECURITY;

ALTER TABLE party_roles                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE party_roles                  FORCE ROW LEVEL SECURITY;

ALTER TABLE document_requirements        ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_requirements        FORCE ROW LEVEL SECURITY;

ALTER TABLE fee_catalog                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_catalog                  FORCE ROW LEVEL SECURITY;

ALTER TABLE customers                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers                    FORCE ROW LEVEL SECURITY;

ALTER TABLE customer_documents           ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_documents           FORCE ROW LEVEL SECURITY;

ALTER TABLE assets                       ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets                       FORCE ROW LEVEL SECURITY;

ALTER TABLE land_assets                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE land_assets                  FORCE ROW LEVEL SECURITY;

ALTER TABLE vehicle_assets               ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_assets               FORCE ROW LEVEL SECURITY;

ALTER TABLE dossiers                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE dossiers                     FORCE ROW LEVEL SECURITY;

ALTER TABLE dossier_parties              ENABLE ROW LEVEL SECURITY;
ALTER TABLE dossier_parties              FORCE ROW LEVEL SECURITY;

ALTER TABLE dossier_assets               ENABLE ROW LEVEL SECURITY;
ALTER TABLE dossier_assets               FORCE ROW LEVEL SECURITY;

ALTER TABLE dossier_document_checklist   ENABLE ROW LEVEL SECURITY;
ALTER TABLE dossier_document_checklist   FORCE ROW LEVEL SECURITY;

ALTER TABLE dossier_step_history         ENABLE ROW LEVEL SECURITY;
ALTER TABLE dossier_step_history         FORCE ROW LEVEL SECURITY;

ALTER TABLE tasks                        ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks                        FORCE ROW LEVEL SECURITY;

ALTER TABLE comments                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments                     FORCE ROW LEVEL SECURITY;

ALTER TABLE contract_templates           ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_templates           FORCE ROW LEVEL SECURITY;

ALTER TABLE contract_template_versions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_template_versions   FORCE ROW LEVEL SECURITY;

ALTER TABLE witness_clause_templates     ENABLE ROW LEVEL SECURITY;
ALTER TABLE witness_clause_templates     FORCE ROW LEVEL SECURITY;

ALTER TABLE dossier_contracts            ENABLE ROW LEVEL SECURITY;
ALTER TABLE dossier_contracts            FORCE ROW LEVEL SECURITY;

ALTER TABLE number_sequences             ENABLE ROW LEVEL SECURITY;
ALTER TABLE number_sequences             FORCE ROW LEVEL SECURITY;

ALTER TABLE issued_numbers               ENABLE ROW LEVEL SECURITY;
ALTER TABLE issued_numbers               FORCE ROW LEVEL SECURITY;

ALTER TABLE financial_accounts           ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_accounts           FORCE ROW LEVEL SECURITY;

ALTER TABLE expense_categories           ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_categories           FORCE ROW LEVEL SECURITY;

ALTER TABLE financial_counterparties     ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_counterparties     FORCE ROW LEVEL SECURITY;

ALTER TABLE payments                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments                     FORCE ROW LEVEL SECURITY;

ALTER TABLE payment_allocations          ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_allocations          FORCE ROW LEVEL SECURITY;

ALTER TABLE dossier_fee_items            ENABLE ROW LEVEL SECURITY;
ALTER TABLE dossier_fee_items            FORCE ROW LEVEL SECURITY;

ALTER TABLE expenses                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses                     FORCE ROW LEVEL SECURITY;

ALTER TABLE period_closings              ENABLE ROW LEVEL SECURITY;
ALTER TABLE period_closings              FORCE ROW LEVEL SECURITY;

ALTER TABLE files                        ENABLE ROW LEVEL SECURITY;
ALTER TABLE files                        FORCE ROW LEVEL SECURITY;

ALTER TABLE dossier_files                ENABLE ROW LEVEL SECURITY;
ALTER TABLE dossier_files                FORCE ROW LEVEL SECURITY;

ALTER TABLE payment_files                ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_files                FORCE ROW LEVEL SECURITY;

ALTER TABLE expense_files                ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_files                FORCE ROW LEVEL SECURITY;

ALTER TABLE customer_document_files      ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_document_files      FORCE ROW LEVEL SECURITY;

ALTER TABLE appointments                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments                 FORCE ROW LEVEL SECURITY;

ALTER TABLE notifications                ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications                FORCE ROW LEVEL SECURITY;

ALTER TABLE audit_logs                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs                   FORCE ROW LEVEL SECURITY;

ALTER TABLE report_exports               ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_exports               FORCE ROW LEVEL SECURITY;

-- ===========================================================================
-- SECTION 2: Identity & Access Table Policies
-- ===========================================================================

-- organizations: view own org; update requires admin.org
CREATE POLICY "organizations_select_own" ON organizations
  FOR SELECT TO authenticated
  USING (id = fn_current_org_id());

CREATE POLICY "organizations_update_own" ON organizations
  FOR UPDATE TO authenticated
  USING (id = fn_current_org_id() AND fn_has_permission('admin.org'))
  WITH CHECK (id = fn_current_org_id());

-- branches: standard org-scoped CRUD
CREATE POLICY "branches_select_org" ON branches
  FOR SELECT TO authenticated
  USING (organization_id = fn_current_org_id());

CREATE POLICY "branches_insert_org" ON branches
  FOR INSERT TO authenticated
  WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.branch'));

CREATE POLICY "branches_update_org" ON branches
  FOR UPDATE TO authenticated
  USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.branch'))
  WITH CHECK (organization_id = fn_current_org_id());

-- profiles: view all in org; update own or with admin.users
CREATE POLICY "profiles_select_org" ON profiles
  FOR SELECT TO authenticated
  USING (organization_id = fn_current_org_id());

CREATE POLICY "profiles_insert_auth_trigger" ON profiles
  FOR INSERT TO authenticated
  WITH CHECK (organization_id = fn_current_org_id());

CREATE POLICY "profiles_update_self_or_admin" ON profiles
  FOR UPDATE TO authenticated
  USING (
    organization_id = fn_current_org_id()
    AND (id = auth.uid() OR fn_has_permission('admin.users'))
  )
  WITH CHECK (organization_id = fn_current_org_id());

-- roles: org-scoped + admin.roles permission for insert/update
CREATE POLICY "roles_select_org" ON roles
  FOR SELECT TO authenticated
  USING (organization_id = fn_current_org_id());

CREATE POLICY "roles_insert_org" ON roles
  FOR INSERT TO authenticated
  WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.roles'));

CREATE POLICY "roles_update_org" ON roles
  FOR UPDATE TO authenticated
  USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.roles'))
  WITH CHECK (organization_id = fn_current_org_id());

-- permissions: globally readable, no insert/update/delete by users
CREATE POLICY "permissions_select_all" ON permissions
  FOR SELECT TO authenticated
  USING (true);

-- user_roles: org-scoped via profile; assignment managed with admin.users
CREATE POLICY "user_roles_select_org" ON user_roles
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = user_roles.user_id
        AND p.organization_id = fn_current_org_id()
    )
  );

CREATE POLICY "user_roles_insert_admin" ON user_roles
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('admin.users'));

CREATE POLICY "user_roles_delete_admin" ON user_roles
  FOR DELETE TO authenticated
  USING (fn_has_permission('admin.users'));

-- role_permissions: org-scoped via role; managed with admin.roles
CREATE POLICY "role_permissions_select_org" ON role_permissions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM roles r
      WHERE r.id = role_permissions.role_id
        AND r.organization_id = fn_current_org_id()
    )
  );

CREATE POLICY "role_permissions_insert_admin" ON role_permissions
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('admin.roles'));

CREATE POLICY "role_permissions_delete_admin" ON role_permissions
  FOR DELETE TO authenticated
  USING (fn_has_permission('admin.roles'));

-- ===========================================================================
-- SECTION 3: Master Data Table Policies
-- ===========================================================================

-- Pattern: SELECT = org filter; INSERT/UPDATE = org + admin.master_data; DELETE = blocked

CREATE POLICY "service_types_select_org" ON service_types
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "service_types_insert_org" ON service_types
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.master_data'));
CREATE POLICY "service_types_update_org" ON service_types
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.master_data')) WITH CHECK (organization_id = fn_current_org_id());

CREATE POLICY "contract_types_select_org" ON contract_types
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "contract_types_insert_org" ON contract_types
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.master_data'));
CREATE POLICY "contract_types_update_org" ON contract_types
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.master_data')) WITH CHECK (organization_id = fn_current_org_id());

CREATE POLICY "party_roles_select_org" ON party_roles
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "party_roles_insert_org" ON party_roles
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.master_data'));
CREATE POLICY "party_roles_update_org" ON party_roles
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.master_data')) WITH CHECK (organization_id = fn_current_org_id());

CREATE POLICY "document_requirements_select_org" ON document_requirements
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "document_requirements_insert_org" ON document_requirements
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.master_data'));
CREATE POLICY "document_requirements_update_org" ON document_requirements
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.master_data')) WITH CHECK (organization_id = fn_current_org_id());

CREATE POLICY "fee_catalog_select_org" ON fee_catalog
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "fee_catalog_insert_org" ON fee_catalog
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.master_data'));
CREATE POLICY "fee_catalog_update_org" ON fee_catalog
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.master_data')) WITH CHECK (organization_id = fn_current_org_id());

CREATE POLICY "number_sequences_select_org" ON number_sequences
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "number_sequences_insert_org" ON number_sequences
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.numbering'));
CREATE POLICY "number_sequences_update_org" ON number_sequences
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.numbering')) WITH CHECK (organization_id = fn_current_org_id());

CREATE POLICY "expense_categories_select_org" ON expense_categories
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "expense_categories_insert_org" ON expense_categories
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.master_data'));
CREATE POLICY "expense_categories_update_org" ON expense_categories
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.master_data')) WITH CHECK (organization_id = fn_current_org_id());

CREATE POLICY "financial_accounts_select_org" ON financial_accounts
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "financial_accounts_insert_org" ON financial_accounts
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.finance'));
CREATE POLICY "financial_accounts_update_org" ON financial_accounts
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.finance')) WITH CHECK (organization_id = fn_current_org_id());

CREATE POLICY "financial_counterparties_select_org" ON financial_counterparties
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "financial_counterparties_insert_org" ON financial_counterparties
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.finance'));
CREATE POLICY "financial_counterparties_update_org" ON financial_counterparties
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.finance')) WITH CHECK (organization_id = fn_current_org_id());

CREATE POLICY "witness_clause_templates_select_org" ON witness_clause_templates
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "witness_clause_templates_insert_org" ON witness_clause_templates
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.templates'));
CREATE POLICY "witness_clause_templates_update_org" ON witness_clause_templates
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.templates')) WITH CHECK (organization_id = fn_current_org_id());

-- ===========================================================================
-- SECTION 4: Business Data Table Policies
-- ===========================================================================

-- customers
CREATE POLICY "customers_select_org" ON customers
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "customers_insert_org" ON customers
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('customer.create'));
CREATE POLICY "customers_update_org" ON customers
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('customer.edit')) WITH CHECK (organization_id = fn_current_org_id());

-- customer_documents: scoped via customer's org
CREATE POLICY "customer_documents_select_org" ON customer_documents
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_documents.customer_id AND c.organization_id = fn_current_org_id())
  );
CREATE POLICY "customer_documents_insert_org" ON customer_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    fn_has_permission('customer.edit') AND
    EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_documents.customer_id AND c.organization_id = fn_current_org_id())
  );
CREATE POLICY "customer_documents_update_org" ON customer_documents
  FOR UPDATE TO authenticated
  USING (
    fn_has_permission('customer.edit') AND
    EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_documents.customer_id AND c.organization_id = fn_current_org_id())
  );

-- assets
CREATE POLICY "assets_select_org" ON assets
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "assets_insert_org" ON assets
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('asset.create'));
CREATE POLICY "assets_update_org" ON assets
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('asset.edit')) WITH CHECK (organization_id = fn_current_org_id());

-- land_assets: scoped via parent asset
CREATE POLICY "land_assets_select_org" ON land_assets
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM assets a WHERE a.id = land_assets.asset_id AND a.organization_id = fn_current_org_id()));
CREATE POLICY "land_assets_insert_org" ON land_assets
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('asset.create') AND EXISTS (SELECT 1 FROM assets a WHERE a.id = land_assets.asset_id AND a.organization_id = fn_current_org_id()));
CREATE POLICY "land_assets_update_org" ON land_assets
  FOR UPDATE TO authenticated
  USING (fn_has_permission('asset.edit') AND EXISTS (SELECT 1 FROM assets a WHERE a.id = land_assets.asset_id AND a.organization_id = fn_current_org_id()));

-- vehicle_assets: same pattern
CREATE POLICY "vehicle_assets_select_org" ON vehicle_assets
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM assets a WHERE a.id = vehicle_assets.asset_id AND a.organization_id = fn_current_org_id()));
CREATE POLICY "vehicle_assets_insert_org" ON vehicle_assets
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('asset.create') AND EXISTS (SELECT 1 FROM assets a WHERE a.id = vehicle_assets.asset_id AND a.organization_id = fn_current_org_id()));
CREATE POLICY "vehicle_assets_update_org" ON vehicle_assets
  FOR UPDATE TO authenticated
  USING (fn_has_permission('asset.edit') AND EXISTS (SELECT 1 FROM assets a WHERE a.id = vehicle_assets.asset_id AND a.organization_id = fn_current_org_id()));

-- ===========================================================================
-- SECTION 5: Dossier Table Policies
-- ===========================================================================

CREATE POLICY "dossiers_select_org" ON dossiers
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "dossiers_insert_org" ON dossiers
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('dossier.create'));
CREATE POLICY "dossiers_update_fields" ON dossiers
  FOR UPDATE TO authenticated
  USING (organization_id = fn_current_org_id() AND fn_has_permission('dossier.edit'))
  WITH CHECK (organization_id = fn_current_org_id());
-- NOTE: status column updates must go through rpc_transition_dossier() only.
-- SECURITY DEFINER functions bypass RLS. Audit trigger detects direct mutations.

-- dossier_parties
CREATE POLICY "dossier_parties_select_org" ON dossier_parties
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_parties.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "dossier_parties_insert_org" ON dossier_parties
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('dossier.edit') AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_parties.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "dossier_parties_update_org" ON dossier_parties
  FOR UPDATE TO authenticated
  USING (fn_has_permission('dossier.edit') AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_parties.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "dossier_parties_delete_pre_issue" ON dossier_parties
  FOR DELETE TO authenticated
  USING (
    fn_has_permission('dossier.edit') AND
    EXISTS (
      SELECT 1 FROM dossiers d
      WHERE d.id = dossier_parties.dossier_id
        AND d.organization_id = fn_current_org_id()
        AND d.issued_at IS NULL
    )
  );

-- dossier_assets
CREATE POLICY "dossier_assets_select_org" ON dossier_assets
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_assets.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "dossier_assets_insert_org" ON dossier_assets
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('dossier.edit') AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_assets.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "dossier_assets_update_org" ON dossier_assets
  FOR UPDATE TO authenticated
  USING (fn_has_permission('dossier.edit') AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_assets.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "dossier_assets_delete_pre_issue" ON dossier_assets
  FOR DELETE TO authenticated
  USING (
    fn_has_permission('dossier.edit') AND
    EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_assets.dossier_id AND d.organization_id = fn_current_org_id() AND d.issued_at IS NULL)
  );

-- dossier_document_checklist
CREATE POLICY "ddc_select_org" ON dossier_document_checklist
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_document_checklist.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "ddc_insert_org" ON dossier_document_checklist
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('dossier.edit') AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_document_checklist.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "ddc_update_org" ON dossier_document_checklist
  FOR UPDATE TO authenticated
  USING (fn_has_permission('dossier.edit') AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_document_checklist.dossier_id AND d.organization_id = fn_current_org_id()));

-- dossier_step_history: SELECT only; INSERT via RPC only
CREATE POLICY "dsh_select_org" ON dossier_step_history
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_step_history.dossier_id AND d.organization_id = fn_current_org_id()));
-- No INSERT policy here — SECURITY DEFINER RPCs handle inserts.

-- tasks
CREATE POLICY "tasks_select_org" ON tasks
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM dossiers d WHERE d.id = tasks.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "tasks_insert_org" ON tasks
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('dossier.edit') AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = tasks.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "tasks_update_owner_or_editor" ON tasks
  FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM dossiers d WHERE d.id = tasks.dossier_id AND d.organization_id = fn_current_org_id())
    AND (tasks.owner_id = auth.uid() OR fn_has_permission('dossier.edit'))
  );

-- comments
CREATE POLICY "comments_select_org" ON comments
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM dossiers d WHERE d.id = comments.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "comments_insert_authenticated" ON comments
  FOR INSERT TO authenticated
  WITH CHECK (
    author_id = auth.uid() AND
    EXISTS (SELECT 1 FROM dossiers d WHERE d.id = comments.dossier_id AND d.organization_id = fn_current_org_id())
  );
CREATE POLICY "comments_update_author" ON comments
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid() AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = comments.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "comments_delete_author" ON comments
  FOR DELETE TO authenticated
  USING (author_id = auth.uid() AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = comments.dossier_id AND d.organization_id = fn_current_org_id()));

-- ===========================================================================
-- SECTION 6: Contract Template Policies
-- ===========================================================================

CREATE POLICY "contract_templates_select_org" ON contract_templates
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "contract_templates_insert_org" ON contract_templates
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('admin.templates'));
CREATE POLICY "contract_templates_update_org" ON contract_templates
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('admin.templates')) WITH CHECK (organization_id = fn_current_org_id());

CREATE POLICY "ctv_select_org" ON contract_template_versions
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM contract_templates ct WHERE ct.id = contract_template_versions.template_id AND ct.organization_id = fn_current_org_id()));
CREATE POLICY "ctv_insert_org" ON contract_template_versions
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('admin.templates') AND EXISTS (SELECT 1 FROM contract_templates ct WHERE ct.id = contract_template_versions.template_id AND ct.organization_id = fn_current_org_id()));

-- dossier_contracts
CREATE POLICY "dossier_contracts_select_org" ON dossier_contracts
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_contracts.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "dossier_contracts_insert_org" ON dossier_contracts
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('dossier.edit') AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_contracts.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "dossier_contracts_update_pre_signed" ON dossier_contracts
  FOR UPDATE TO authenticated
  USING (
    fn_has_permission('dossier.edit') AND
    EXISTS (
      SELECT 1 FROM dossiers d
      WHERE d.id = dossier_contracts.dossier_id
        AND d.organization_id = fn_current_org_id()
        AND d.status NOT IN ('SIGNED', 'ISSUED', 'WAITING_ARCHIVE', 'COMPLETED', 'ARCHIVED')
    )
  );

-- ===========================================================================
-- SECTION 7: Numbering Policies
-- ===========================================================================

-- issued_numbers: SELECT org; INSERT/UPDATE via SECURITY DEFINER RPCs only
CREATE POLICY "issued_numbers_select_org" ON issued_numbers
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM number_sequences ns
      WHERE ns.id = issued_numbers.sequence_id
        AND ns.organization_id = fn_current_org_id()
    )
  );
-- No INSERT or UPDATE policy — rpc_issue_number / rpc_correct_number are SECURITY DEFINER.

-- ===========================================================================
-- SECTION 8: Finance Policies
-- ===========================================================================

CREATE POLICY "payments_select_org" ON payments
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "payments_insert_org" ON payments
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('payment.create'));
CREATE POLICY "payments_update_void" ON payments
  FOR UPDATE TO authenticated
  USING (organization_id = fn_current_org_id() AND fn_has_permission('payment.void'))
  WITH CHECK (organization_id = fn_current_org_id());
-- NOTE: rpc_void_payment() is SECURITY DEFINER and bypasses this.
-- Application should prefer the RPC. This policy is defense-in-depth.

CREATE POLICY "payment_allocations_select_org" ON payment_allocations
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM payments p WHERE p.id = payment_allocations.payment_id AND p.organization_id = fn_current_org_id()));
-- No INSERT/UPDATE/DELETE policy — rpc_allocate_payment() is SECURITY DEFINER.

CREATE POLICY "dossier_fee_items_select_org" ON dossier_fee_items
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_fee_items.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "dossier_fee_items_insert_org" ON dossier_fee_items
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('payment.fee_manage') AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_fee_items.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "dossier_fee_items_update_org" ON dossier_fee_items
  FOR UPDATE TO authenticated
  USING (fn_has_permission('payment.fee_manage') AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_fee_items.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "dossier_fee_items_delete_pre_payment" ON dossier_fee_items
  FOR DELETE TO authenticated
  USING (
    fn_has_permission('payment.fee_manage') AND
    EXISTS (
      SELECT 1 FROM dossiers d
      WHERE d.id = dossier_fee_items.dossier_id
        AND d.organization_id = fn_current_org_id()
        AND d.payment_status = 'UNPAID'
    )
  );

CREATE POLICY "expenses_select_org" ON expenses
  FOR SELECT TO authenticated
  USING (organization_id = fn_current_org_id() AND fn_has_permission('finance.expense_view'));
CREATE POLICY "expenses_insert_org" ON expenses
  FOR INSERT TO authenticated
  WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('finance.expense_write'));
CREATE POLICY "expenses_update_org" ON expenses
  FOR UPDATE TO authenticated
  USING (organization_id = fn_current_org_id() AND fn_has_permission('finance.expense_write'))
  WITH CHECK (organization_id = fn_current_org_id());

CREATE POLICY "period_closings_select_org" ON period_closings
  FOR SELECT TO authenticated
  USING (organization_id = fn_current_org_id() AND fn_has_permission('report.period_view'));
-- INSERT via rpc_close_period() SECURITY DEFINER only.
-- UPDATE: rpc_void_payment / application TX for reopen.

-- ===========================================================================
-- SECTION 9: Files Policies
-- ===========================================================================

CREATE POLICY "files_select_org" ON files
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "files_insert_org" ON files
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('file.upload'));

-- File association tables: scoped via parent entity
CREATE POLICY "dossier_files_select_org" ON dossier_files
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_files.dossier_id AND d.organization_id = fn_current_org_id()));
CREATE POLICY "dossier_files_insert_org" ON dossier_files
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('file.upload') AND EXISTS (SELECT 1 FROM dossiers d WHERE d.id = dossier_files.dossier_id AND d.organization_id = fn_current_org_id()));

CREATE POLICY "payment_files_select_org" ON payment_files
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM payments p WHERE p.id = payment_files.payment_id AND p.organization_id = fn_current_org_id()));
CREATE POLICY "payment_files_insert_org" ON payment_files
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('file.upload') AND EXISTS (SELECT 1 FROM payments p WHERE p.id = payment_files.payment_id AND p.organization_id = fn_current_org_id()));

CREATE POLICY "expense_files_select_org" ON expense_files
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM expenses e WHERE e.id = expense_files.expense_id AND e.organization_id = fn_current_org_id()));
CREATE POLICY "expense_files_insert_org" ON expense_files
  FOR INSERT TO authenticated
  WITH CHECK (fn_has_permission('file.upload') AND EXISTS (SELECT 1 FROM expenses e WHERE e.id = expense_files.expense_id AND e.organization_id = fn_current_org_id()));

CREATE POLICY "customer_document_files_select_org" ON customer_document_files
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customer_documents cd
      JOIN customers c ON c.id = cd.customer_id
      WHERE cd.id = customer_document_files.customer_document_id
        AND c.organization_id = fn_current_org_id()
    )
  );
CREATE POLICY "customer_document_files_insert_org" ON customer_document_files
  FOR INSERT TO authenticated
  WITH CHECK (
    fn_has_permission('customer.edit') AND
    EXISTS (
      SELECT 1 FROM customer_documents cd
      JOIN customers c ON c.id = cd.customer_id
      WHERE cd.id = customer_document_files.customer_document_id
        AND c.organization_id = fn_current_org_id()
    )
  );

-- ===========================================================================
-- SECTION 10: Audit Logs — INSERT only; NO UPDATE or DELETE
-- ===========================================================================

CREATE POLICY "audit_logs_select_org" ON audit_logs
  FOR SELECT TO authenticated
  USING (organization_id = fn_current_org_id() AND fn_has_permission('audit.read'));

CREATE POLICY "audit_logs_insert_only" ON audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (organization_id = fn_current_org_id());

-- CRITICAL: No UPDATE or DELETE policies on audit_logs — ever.

-- ===========================================================================
-- SECTION 11: Remaining Tables
-- ===========================================================================

-- appointments
CREATE POLICY "appointments_select_org" ON appointments
  FOR SELECT TO authenticated USING (organization_id = fn_current_org_id());
CREATE POLICY "appointments_insert_org" ON appointments
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('intake.create'));
CREATE POLICY "appointments_update_org" ON appointments
  FOR UPDATE TO authenticated USING (organization_id = fn_current_org_id() AND fn_has_permission('intake.edit')) WITH CHECK (organization_id = fn_current_org_id());
CREATE POLICY "appointments_delete_scheduled" ON appointments
  FOR DELETE TO authenticated
  USING (
    organization_id = fn_current_org_id() AND
    fn_has_permission('intake.cancel') AND
    status = 'SCHEDULED'
  );

-- notifications: recipient-only
CREATE POLICY "notifications_select_recipient" ON notifications
  FOR SELECT TO authenticated USING (recipient_id = auth.uid());
CREATE POLICY "notifications_insert_system" ON notifications
  FOR INSERT TO authenticated WITH CHECK (organization_id = fn_current_org_id());
CREATE POLICY "notifications_update_recipient_read" ON notifications
  FOR UPDATE TO authenticated
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

-- report_exports
CREATE POLICY "report_exports_select_org" ON report_exports
  FOR SELECT TO authenticated
  USING (organization_id = fn_current_org_id() AND fn_has_permission('report.export'));
CREATE POLICY "report_exports_insert_org" ON report_exports
  FOR INSERT TO authenticated
  WITH CHECK (organization_id = fn_current_org_id() AND fn_has_permission('report.export'));
CREATE POLICY "report_exports_update_system" ON report_exports
  FOR UPDATE TO authenticated
  USING (organization_id = fn_current_org_id() AND fn_has_permission('report.export'))
  WITH CHECK (organization_id = fn_current_org_id());

-- ===========================================================================
-- SECTION 12: Storage Bucket Policies
-- ===========================================================================

-- Private bucket: notasys-files
-- All files prefixed by org_id (folder-based org isolation)
INSERT INTO storage.buckets (id, name, public)
  VALUES ('notasys-files', 'notasys-files', false)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "notasys_files_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'notasys-files'
    AND (storage.foldername(name))[1] = fn_current_org_id()::text
  );

CREATE POLICY "notasys_files_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'notasys-files'
    AND (storage.foldername(name))[1] = fn_current_org_id()::text
    AND fn_has_permission('file.upload')
  );

CREATE POLICY "notasys_files_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'notasys-files'
    AND (storage.foldername(name))[1] = fn_current_org_id()::text
    AND fn_has_permission('archive.manage')
  );
