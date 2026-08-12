-- =============================================================================
-- supabase/seed.sql
-- NotaSys v2 Seed Data
-- Per SEED_AND_TEST_CONTRACT.md
--
-- Order:
--   1. Global permissions (no org_id)
--   2. Test organization + branch
--   3. Roles (provisional)
--   4. Role → permission mappings (PROVISIONAL CONFIGURATION)
--   5. Service types
--   6. Contract types (LEGACY_REPORT, is_verified=false)
--   7. Party roles
--   8. Number sequences (configurable defaults, unconfirmed formats - OQ-001)
--   9. Fee catalog
--   10. Expense categories
--   11. Financial accounts (confirmed: petty cash)
--   12. Financial counterparties (provisional - OQ-008)
--   13. Witness clause templates (sample)
-- =============================================================================

-- Use a fixed test org UUID for deterministic test setup
DO $$ BEGIN

-- ---------------------------------------------------------------------------
-- 1. GLOBAL PERMISSIONS (45 permissions across all modules)
-- Per RLS_SECURITY_MODEL.md §2 (permission catalog)
-- ---------------------------------------------------------------------------
-- Per RLS_SECURITY_MODEL.md §4.1 — EXACT permission catalog (49 codes)
INSERT INTO permissions (id, code, name, module) VALUES
  -- Dossier module (9 permissions)
  (gen_random_uuid(), 'dossier.create',          'Create new dossiers',                          'DOSSIER'),
  (gen_random_uuid(), 'dossier.view',            'View dossier list and details',                'DOSSIER'),
  (gen_random_uuid(), 'dossier.edit',            'Edit dossier data (parties, assets, etc.)',    'DOSSIER'),
  (gen_random_uuid(), 'dossier.assign',          'Assign dossier owner/notary',                  'DOSSIER'),
  (gen_random_uuid(), 'dossier.transition',      'Perform workflow transitions',                  'DOSSIER'),
  (gen_random_uuid(), 'dossier.approve',         'Approve dossier for signing',                  'DOSSIER'),
  (gen_random_uuid(), 'dossier.sign',            'Sign dossier (CCV only)',                      'DOSSIER'),
  (gen_random_uuid(), 'dossier.cancel',          'Cancel a dossier',                             'DOSSIER'),
  (gen_random_uuid(), 'dossier.reopen',          'Reopen completed dossier',                     'DOSSIER'),
  -- Numbering module (3 permissions)
  (gen_random_uuid(), 'number.issue',            'Issue a legal number',                         'NUMBER'),
  (gen_random_uuid(), 'number.void',             'Void an issued number',                        'NUMBER'),
  (gen_random_uuid(), 'number.correct',          'Issue a correction number',                    'NUMBER'),
  -- Payment module (5 permissions)
  (gen_random_uuid(), 'payment.view',            'View payment records',                         'PAYMENT'),
  (gen_random_uuid(), 'payment.create',          'Record a payment',                             'PAYMENT'),
  (gen_random_uuid(), 'payment.allocate',        'Allocate payment to dossiers',                 'PAYMENT'),
  (gen_random_uuid(), 'payment.void',            'Void a payment',                               'PAYMENT'),
  (gen_random_uuid(), 'payment.fee_manage',      'Add/edit/remove fee items on dossiers',        'PAYMENT'),
  -- Finance module (4 permissions)
  (gen_random_uuid(), 'finance.expense_view',    'View expenses',                                'FINANCE'),
  (gen_random_uuid(), 'finance.expense_write',   'Create/edit expenses',                         'FINANCE'),
  (gen_random_uuid(), 'finance.expense_void',    'Void an expense',                              'FINANCE'),
  (gen_random_uuid(), 'finance.account_manage',  'Manage financial accounts',                    'FINANCE'),
  -- Report module (6 permissions)
  (gen_random_uuid(), 'report.view_operational', 'View operational reports (register, productivity)', 'REPORT'),
  (gen_random_uuid(), 'report.view_finance',     'View financial reports (income-expense, cash)', 'REPORT'),
  (gen_random_uuid(), 'report.view_legal_pii',   'View legal register with unmasked PII',        'REPORT'),
  (gen_random_uuid(), 'report.export',           'Export reports to XLSX/PDF',                   'REPORT'),
  (gen_random_uuid(), 'report.period_close',     'Close a reporting period',                     'REPORT'),
  (gen_random_uuid(), 'report.period_reopen',    'Reopen a closed reporting period',             'REPORT'),
  -- File module (2 permissions)
  (gen_random_uuid(), 'file.upload',             'Upload files',                                 'FILE'),
  (gen_random_uuid(), 'file.download',           'Download files',                               'FILE'),
  -- Archive module (1 permission)
  (gen_random_uuid(), 'archive.manage',          'Update archive status',                        'ARCHIVE'),
  -- Customer module (3 permissions)
  (gen_random_uuid(), 'customer.create',         'Create customers',                             'CUSTOMER'),
  (gen_random_uuid(), 'customer.edit',           'Edit customer data',                           'CUSTOMER'),
  (gen_random_uuid(), 'customer.view_pii',       'View unmasked PII (CCCD, DOB)',                'CUSTOMER'),
  -- Asset module (2 permissions)
  (gen_random_uuid(), 'asset.create',            'Create assets',                                'ASSET'),
  (gen_random_uuid(), 'asset.edit',              'Edit asset data',                              'ASSET'),
  -- Intake module (2 permissions)
  (gen_random_uuid(), 'intake.create',           'Create appointments',                          'INTAKE'),
  (gen_random_uuid(), 'intake.edit',             'Manage intake queue',                          'INTAKE'),
  -- Admin module (8 permissions)
  (gen_random_uuid(), 'admin.users',             'Manage users and role assignments',            'ADMIN'),
  (gen_random_uuid(), 'admin.roles',             'Manage roles and permissions',                 'ADMIN'),
  (gen_random_uuid(), 'admin.master_data',       'Manage master data tables',                    'ADMIN'),
  (gen_random_uuid(), 'admin.templates',         'Manage contract/witness templates',            'ADMIN'),
  (gen_random_uuid(), 'admin.numbering',         'Manage number sequences',                      'ADMIN'),
  (gen_random_uuid(), 'admin.org',               'Manage organization settings',                 'ADMIN'),
  (gen_random_uuid(), 'admin.branch',            'Manage branches',                              'ADMIN'),
  (gen_random_uuid(), 'admin.finance',           'Manage financial accounts/counterparties',     'ADMIN'),
  -- Audit module (2 permissions)
  (gen_random_uuid(), 'audit.read',              'Read audit logs',                              'AUDIT'),
  (gen_random_uuid(), 'audit.read_pii',          'Read audit logs with unredacted PII',          'AUDIT')
ON CONFLICT (code) DO NOTHING;

END $$;

-- ---------------------------------------------------------------------------
-- 2. TEST ORGANIZATION
-- Fixed UUID for deterministic test setup and foreign key references below.
-- ---------------------------------------------------------------------------
INSERT INTO organizations (
  id, name, short_name, settings, is_active
) VALUES (
  '10000000-0000-0000-0000-000000000001',
  'Văn phòng Công chứng NotaSys Test',
  'VPCC Test',
  '{"timezone": "Asia/Ho_Chi_Minh", "locale": "vi-VN"}',
  true
) ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 3. TEST BRANCH (MAIN)
-- ---------------------------------------------------------------------------
INSERT INTO branches (
  id, organization_id, code, name, address, is_active
) VALUES (
  '20000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  'MAIN',
  'Chi nhánh chính',
  'Địa chỉ cần cập nhật',
  true
) ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- 4. ROLES
-- PROVISIONAL: role definitions + permission mappings are provisional.
-- Role → permission mappings are configurable without code changes.
-- Per OQ-003: specific boundaries are UNCONFIRMED.
-- ---------------------------------------------------------------------------
-- Role codes per SEED_AND_TEST_CONTRACT.md §1.4
INSERT INTO roles (id, organization_id, code, name, description) VALUES
  ('30000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000001',
   'ADMIN',          'Quản trị viên',         'Full system access — org admin'),
  ('30000000-0000-0000-0000-000000000002',
   '10000000-0000-0000-0000-000000000001',
   'MANAGER',        'Trưởng phòng',           'Branch manager — PROVISIONAL (OQ-003)'),
  ('30000000-0000-0000-0000-000000000003',
   '10000000-0000-0000-0000-000000000001',
   'NOTARY',         'Công chứng viên',        'Notary (CCV) — PROVISIONAL boundary (OQ-003)'),
  ('30000000-0000-0000-0000-000000000004',
   '10000000-0000-0000-0000-000000000001',
   'NOTARY_STAFF',   'Nhân viên công chứng',   'Notary staff (NV) — PROVISIONAL (OQ-003)'),
  ('30000000-0000-0000-0000-000000000005',
   '10000000-0000-0000-0000-000000000001',
   'CASHIER',        'Thu ngân',               'Cashier — PROVISIONAL (OQ-003)'),
  ('30000000-0000-0000-0000-000000000006',
   '10000000-0000-0000-0000-000000000001',
   'ARCHIVE',        'Lưu trữ',               'Archive staff — PROVISIONAL (OQ-003)'),
  ('30000000-0000-0000-0000-000000000007',
   '10000000-0000-0000-0000-000000000001',
   'RECEPTIONIST',   'Lễ tân',                'Receptionist — PROVISIONAL (OQ-003)')
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- 5. ROLE → PERMISSION MAPPINGS (PROVISIONAL CONFIGURATION)
-- These are initial defaults. Reconfigurable without code changes.
-- Per OQ-003: exact mappings are UNCONFIRMED.
-- ---------------------------------------------------------------------------
-- ADMIN gets ALL permissions per architecture §4.2
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code = 'ADMIN'
ON CONFLICT DO NOTHING;

-- MANAGER permissions per §4.2
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code = 'MANAGER'
  AND p.code IN (
    'dossier.create', 'dossier.view', 'dossier.edit', 'dossier.assign',
    'dossier.transition', 'dossier.approve', 'dossier.cancel', 'dossier.reopen',
    'number.issue', 'number.void', 'number.correct',
    'payment.view', 'payment.create', 'payment.allocate', 'payment.void', 'payment.fee_manage',
    'finance.expense_view', 'finance.expense_write', 'finance.expense_void',
    'report.view_operational', 'report.view_finance', 'report.view_legal_pii',
    'report.export', 'report.period_close',
    'file.upload', 'file.download',
    'archive.manage',
    'customer.create', 'customer.edit', 'customer.view_pii',
    'asset.create', 'asset.edit',
    'intake.create', 'intake.edit',
    'audit.read',
    'admin.master_data', 'admin.numbering'
  )
ON CONFLICT DO NOTHING;

-- NOTARY (CCV) permissions per §4.2
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code = 'NOTARY'
  AND p.code IN (
    'dossier.view', 'dossier.transition', 'dossier.approve', 'dossier.sign',
    'customer.view_pii',
    'number.issue',
    'payment.view',
    'report.view_operational',
    'file.upload', 'file.download'
  )
ON CONFLICT DO NOTHING;

-- NOTARY_STAFF (NV) permissions per §4.2
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code = 'NOTARY_STAFF'
  AND p.code IN (
    'dossier.create', 'dossier.view', 'dossier.edit', 'dossier.transition',
    'customer.create', 'customer.edit', 'customer.view_pii',
    'asset.create', 'asset.edit',
    -- NOTE: number.issue for NOTARY_STAFF is PROVISIONAL (OQ-003 UNCONFIRMED)
    'number.issue',
    'payment.view', 'payment.fee_manage',
    'report.view_operational',
    'file.upload', 'file.download',
    'intake.create', 'intake.edit'
  )
ON CONFLICT DO NOTHING;

-- CASHIER permissions per §4.2
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code = 'CASHIER'
  AND p.code IN (
    'dossier.view',
    'payment.view', 'payment.create', 'payment.allocate',
    'payment.fee_manage',
    'finance.expense_view',
    'report.view_finance',
    'file.upload'
  )
ON CONFLICT DO NOTHING;

-- ARCHIVE permissions per §4.2
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code = 'ARCHIVE'
  AND p.code IN (
    'dossier.view',
    'file.upload', 'file.download',
    'archive.manage'
  )
ON CONFLICT DO NOTHING;

-- RECEPTIONIST permissions per §4.2
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code = 'RECEPTIONIST'
  AND p.code IN (
    'dossier.create', 'dossier.view',
    'customer.create',
    'payment.view', 'payment.create',
    'intake.create', 'intake.edit',
    'file.upload'
  )
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- 6. SERVICE TYPES
-- ---------------------------------------------------------------------------
INSERT INTO service_types (id, organization_id, code, name, category, is_fast_service, sort_order) VALUES
  ('50000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000001',
   'NOTARY',         'Công chứng',       'NOTARY',        false, 1),
  ('50000000-0000-0000-0000-000000000002',
   '10000000-0000-0000-0000-000000000001',
   'CERTIFICATION',  'Chứng thực',       'CERTIFICATION', true,  2),
  ('50000000-0000-0000-0000-000000000003',
   '10000000-0000-0000-0000-000000000001',
   'CERTIFIED_COPY', 'Sao y bản chính',  'CERTIFIED_COPY', true, 3),
  ('50000000-0000-0000-0000-000000000004',
   '10000000-0000-0000-0000-000000000001',
   'TRANSLATION',    'Dịch thuật',       'TRANSLATION',   true,  4)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- 7. CONTRACT TYPES (17 observed from legacy reports)
-- ALL with data_source = 'LEGACY_REPORT' and is_verified = false
-- Per OQ-002: these are OBSERVED, not confirmed complete catalog.
-- ---------------------------------------------------------------------------
INSERT INTO contract_types (organization_id, code, name, data_source, is_verified, sort_order) VALUES
  ('10000000-0000-0000-0000-000000000001', 'MUA_BAN',       'Hợp đồng mua bán',                   'LEGACY_REPORT', false, 1),
  ('10000000-0000-0000-0000-000000000001', 'TANG_CHO',       'Hợp đồng tặng cho',                  'LEGACY_REPORT', false, 2),
  ('10000000-0000-0000-0000-000000000001', 'THE_CHAP',       'Hợp đồng thế chấp',                  'LEGACY_REPORT', false, 3),
  ('10000000-0000-0000-0000-000000000001', 'UY_QUYEN',       'Giấy ủy quyền',                      'LEGACY_REPORT', false, 4),
  ('10000000-0000-0000-0000-000000000001', 'DI_CHUC',        'Di chúc',                             'LEGACY_REPORT', false, 5),
  ('10000000-0000-0000-0000-000000000001', 'THOA_THUAN',     'Văn bản thỏa thuận',                  'LEGACY_REPORT', false, 6),
  ('10000000-0000-0000-0000-000000000001', 'CAM_CO',         'Hợp đồng cầm cố',                    'LEGACY_REPORT', false, 7),
  ('10000000-0000-0000-0000-000000000001', 'THUE_TAI_SAN',  'Hợp đồng thuê tài sản',               'LEGACY_REPORT', false, 8),
  ('10000000-0000-0000-0000-000000000001', 'HOP_DONG_VAY',  'Hợp đồng vay',                        'LEGACY_REPORT', false, 9),
  ('10000000-0000-0000-0000-000000000001', 'PHAN_CHIA',     'Văn bản phân chia di sản',            'LEGACY_REPORT', false, 10),
  ('10000000-0000-0000-0000-000000000001', 'THUA_NHAN',     'Văn bản thừa nhận',                   'LEGACY_REPORT', false, 11),
  ('10000000-0000-0000-0000-000000000001', 'HUY_BO_HOP_DONG','Văn bản hủy bỏ hợp đồng',           'LEGACY_REPORT', false, 12),
  ('10000000-0000-0000-0000-000000000001', 'CHUYEN_NHUONG', 'Hợp đồng chuyển nhượng',              'LEGACY_REPORT', false, 13),
  ('10000000-0000-0000-0000-000000000001', 'GOPY_VON',      'Hợp đồng góp vốn',                   'LEGACY_REPORT', false, 14),
  ('10000000-0000-0000-0000-000000000001', 'BIEN_LAI',      'Biên lai (khác)',                     'LEGACY_REPORT', false, 15),
  ('10000000-0000-0000-0000-000000000001', 'VAN_BAN_KHAC',  'Văn bản khác',                        'LEGACY_REPORT', false, 16),
  ('10000000-0000-0000-0000-000000000001', 'GIAY_TO_KHAC',  'Giấy tờ tài sản khác',               'LEGACY_REPORT', false, 17)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- 8. PARTY ROLES
-- ---------------------------------------------------------------------------
INSERT INTO party_roles (organization_id, code, name) VALUES
  ('10000000-0000-0000-0000-000000000001', 'BEN_BAN',     'Bên bán'),
  ('10000000-0000-0000-0000-000000000001', 'BEN_MUA',     'Bên mua'),
  ('10000000-0000-0000-0000-000000000001', 'BEN_TANG',    'Bên tặng cho'),
  ('10000000-0000-0000-0000-000000000001', 'BEN_NHAN',    'Bên nhận tặng cho'),
  ('10000000-0000-0000-0000-000000000001', 'BEN_THE_CHAP','Bên thế chấp'),
  ('10000000-0000-0000-0000-000000000001', 'BEN_NHAN_THE','Bên nhận thế chấp'),
  ('10000000-0000-0000-0000-000000000001', 'BEN_UY_QUYEN','Bên ủy quyền'),
  ('10000000-0000-0000-0000-000000000001', 'BEN_DUOC_UQ', 'Bên được ủy quyền'),
  ('10000000-0000-0000-0000-000000000001', 'NGUOI_DI_CHUC','Người lập di chúc'),
  ('10000000-0000-0000-0000-000000000001', 'NGUOI_THUA_KE','Người thừa kế'),
  ('10000000-0000-0000-0000-000000000001', 'BEN_VAY',     'Bên vay'),
  ('10000000-0000-0000-0000-000000000001', 'BEN_CHO_VAY', 'Bên cho vay'),
  ('10000000-0000-0000-0000-000000000001', 'BEN_THUE',    'Bên thuê'),
  ('10000000-0000-0000-0000-000000000001', 'BEN_CHO_THUE','Bên cho thuê'),
  ('10000000-0000-0000-0000-000000000001', 'NGUOI_LIEN_QUAN','Người liên quan'),
  ('10000000-0000-0000-0000-000000000001', 'KHAC',        'Khác')
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- 9. NUMBER SEQUENCES
-- All format parameters are CONFIGURABLE DEFAULTS only.
-- Per OQ-001: exact formats are UNCONFIRMED. Do NOT hardcode.
-- ---------------------------------------------------------------------------
-- Sequence codes per SEED_AND_TEST_CONTRACT.md §1.10
-- All format parameters are CONFIGURABLE DEFAULTS (OQ-001: exact formats UNCONFIRMED)
INSERT INTO number_sequences (
  organization_id, branch_id, code, name,
  prefix, suffix, pad_width, separator, reset_rule,
  current_value, current_reset_key
) VALUES
  ('10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000001',
   'NOTARY', 'Sổ công chứng',
   '', '', 6, '', 'YEARLY',
   0, ''),
  ('10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000001',
   'CERT', 'Sổ chứng thực',
   'CT-', '', 4, '', 'YEARLY',
   0, ''),
  ('10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000001',
   'COPY', 'Sổ sao y bản chính',
   'SY-', '', 4, '', 'YEARLY',
   0, ''),
  ('10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000001',
   'TRANS', 'Sổ dịch thuật',
   'DT-', '', 4, '', 'YEARLY',
   0, ''),
  ('10000000-0000-0000-0000-000000000001',
   NULL,
   'DOSSIER', 'Mã hồ sơ (org-wide)',
   'HS-', '', 6, '', 'NONE',
   0, '')
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- 10. FEE CATALOG (sample items)
-- fee_type is PROVISIONAL grouping (OQ-007).
-- ---------------------------------------------------------------------------
INSERT INTO fee_catalog (organization_id, code, name, fee_type, default_amount) VALUES
  ('10000000-0000-0000-0000-000000000001', 'PHI_CCVC',      'Phí công chứng viên chứng',  'SERVICE',    200000),
  ('10000000-0000-0000-0000-000000000001', 'PHI_SOAN_THAO', 'Phí soạn thảo hợp đồng',    'SERVICE',    100000),
  ('10000000-0000-0000-0000-000000000001', 'PHI_CHINH_PHU', 'Lệ phí nhà nước',            'GOVERNMENT',  50000),
  ('10000000-0000-0000-0000-000000000001', 'PHI_SAO_Y',     'Phí sao y bản chính',        'SERVICE',     20000),
  ('10000000-0000-0000-0000-000000000001', 'PHI_KHAC',      'Phí khác',                   'OTHER',           0)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- 11. EXPENSE CATEGORIES (hierarchical)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  _root_vp uuid;
  _root_nv uuid;
  _root_vp_id uuid;
  _root_nv_id uuid;
BEGIN
  -- Root: văn phòng phẩm
  INSERT INTO expense_categories (id, organization_id, code, name, sort_order)
  VALUES (
    '60000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    'VP',    'Văn phòng phẩm', 1
  ) ON CONFLICT DO NOTHING;

  -- Root: nhân viên
  INSERT INTO expense_categories (id, organization_id, code, name, sort_order)
  VALUES (
    '60000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001',
    'NV',    'Nhân viên', 2
  ) ON CONFLICT DO NOTHING;

  -- Root: đối tác / ngân hàng (OQ-008 PROVISIONAL)
  INSERT INTO expense_categories (id, organization_id, code, name, sort_order)
  VALUES (
    '60000000-0000-0000-0000-000000000003',
    '10000000-0000-0000-0000-000000000001',
    'DT',    'Đối tác (Provisional - OQ-008)', 3
  ) ON CONFLICT DO NOTHING;

  -- Root: phí hành chính
  INSERT INTO expense_categories (id, organization_id, code, name, sort_order)
  VALUES (
    '60000000-0000-0000-0000-000000000004',
    '10000000-0000-0000-0000-000000000001',
    'HC',    'Hành chính', 4
  ) ON CONFLICT DO NOTHING;

  -- Sub-categories (văn phòng phẩm)
  INSERT INTO expense_categories (organization_id, code, name, parent_id, sort_order) VALUES
    ('10000000-0000-0000-0000-000000000001', 'VP_VPP',   'Văn phòng phẩm',
     '60000000-0000-0000-0000-000000000001', 1),
    ('10000000-0000-0000-0000-000000000001', 'VP_DIEN',  'Điện - nước',
     '60000000-0000-0000-0000-000000000001', 2),
    ('10000000-0000-0000-0000-000000000001', 'VP_THIET_BI','Thiết bị văn phòng',
     '60000000-0000-0000-0000-000000000001', 3),
    -- Sub-categories (nhân viên)
    ('10000000-0000-0000-0000-000000000001', 'NV_LUONG', 'Lương nhân viên',
     '60000000-0000-0000-0000-000000000002', 1),
    ('10000000-0000-0000-0000-000000000001', 'NV_BHXH',  'BHXH / BHYT',
     '60000000-0000-0000-0000-000000000002', 2)
  ON CONFLICT DO NOTHING;
END $$;

-- ---------------------------------------------------------------------------
-- 12. FINANCIAL ACCOUNTS
-- Only confirmed office-owned accounts (OQ-008).
-- TIEN_MAT (petty cash) is a safe confirmed account.
-- ---------------------------------------------------------------------------
INSERT INTO financial_accounts (
  organization_id, branch_id, code, name, account_type
) VALUES (
  '10000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  'TIEN_MAT', 'Tiền mặt tại quỹ', 'CASH'
) ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- 13. FINANCIAL COUNTERPARTIES (PROVISIONAL - OQ-008)
-- Observed names from expense reports. Types are best-effort.
-- Do NOT treat these as confirmed office bank accounts until business confirms.
-- ---------------------------------------------------------------------------
INSERT INTO financial_counterparties (organization_id, counterparty_type, name) VALUES
  ('10000000-0000-0000-0000-000000000001', 'FINANCIAL_INSTITUTION', 'Ngân hàng (chưa xác định - OQ-008)'),
  ('10000000-0000-0000-0000-000000000001', 'PARTNER',               'Dịch thuật Anh Trung (Provisional)'),
  ('10000000-0000-0000-0000-000000000001', 'PARTNER',               'Đối tác 1 (Provisional)'),
  ('10000000-0000-0000-0000-000000000001', 'SUPPLIER',              'Nhà cung cấp văn phòng phẩm (Provisional)')
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- 14. WITNESS CLAUSE TEMPLATES (sample)
-- ---------------------------------------------------------------------------
INSERT INTO witness_clause_templates (organization_id, code, name, content, version) VALUES
  ('10000000-0000-0000-0000-000000000001',
   'CC_STANDARD',
   'Lời chứng công chứng viên (mẫu cơ bản)',
   'Tôi, {{notary_name}}, Công chứng viên phòng công chứng số {{office_number}}, tỉnh/thành phố {{province}}, chứng nhận: {{parties_declaration}} Hợp đồng được lập thành {{copies}} bản, giao cho mỗi bên giữ {{per_party}} bản, lưu tại phòng công chứng {{office_copy}} bản.',
   1),
  ('10000000-0000-0000-0000-000000000001',
   'CC_UY_QUYEN',
   'Lời chứng ủy quyền',
   'Tôi, {{notary_name}}, Công chứng viên, chứng nhận: Giấy ủy quyền này được ký trước mặt tôi bởi người ủy quyền là {{grantor_name}}. Người ủy quyền tự nguyện ký vào giấy ủy quyền.',
   1)
ON CONFLICT DO NOTHING;
