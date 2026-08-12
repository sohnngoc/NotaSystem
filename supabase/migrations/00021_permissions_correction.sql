-- =============================================================================
-- 00021_permissions_correction.sql
-- P0-FINAL-GATE: Correct permission codes to exactly match architecture.
-- Per RLS_SECURITY_MODEL.md §4.1 (authoritative permission catalog).
--
-- Changes:
--   ADD: 10 missing permissions from architecture
--   RENAME (via add+remove) 6 extra non-architecture permissions
--   Fix: report.view → report.view_operational + report.view_finance + report.view_legal_pii
--        customer.view → customer.view_pii
--        file.view → file.download
--        report.period_view → report.period_reopen (separate permission)
--        asset.view, intake.cancel → removed (not in architecture catalog)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- STEP 1: Add the 10 missing architecture permissions
-- ---------------------------------------------------------------------------
INSERT INTO permissions (id, code, name, module) VALUES
  (gen_random_uuid(), 'dossier.assign',          'Assign Dossier Owner/Notary',          'DOSSIER'),
  (gen_random_uuid(), 'finance.expense_void',    'Void an Expense',                      'FINANCE'),
  (gen_random_uuid(), 'finance.account_manage',  'Manage Financial Accounts',             'FINANCE'),
  (gen_random_uuid(), 'report.view_operational', 'View Operational Reports',              'REPORT'),
  (gen_random_uuid(), 'report.view_finance',     'View Financial Reports',                'REPORT'),
  (gen_random_uuid(), 'report.view_legal_pii',   'View Legal Register with Unmasked PII', 'REPORT'),
  (gen_random_uuid(), 'report.period_reopen',    'Reopen a Closed Period',               'REPORT'),
  (gen_random_uuid(), 'file.download',           'Download Files',                        'FILE'),
  (gen_random_uuid(), 'customer.view_pii',       'View Unmasked Customer PII',           'CUSTOMER'),
  (gen_random_uuid(), 'audit.read_pii',          'Read Audit Logs with Unredacted PII',  'AUDIT')
ON CONFLICT (code) DO NOTHING;

-- ---------------------------------------------------------------------------
-- STEP 2: Migrate role_permissions from extra codes to architecture codes
-- ---------------------------------------------------------------------------

-- report.view → grant report.view_operational + report.view_finance instead
-- (All roles that had report.view now get both operational and finance views)
INSERT INTO role_permissions (role_id, permission_id)
SELECT rp.role_id, p_new.id
FROM role_permissions rp
JOIN permissions p_old ON p_old.id = rp.permission_id AND p_old.code = 'report.view'
CROSS JOIN permissions p_new
WHERE p_new.code IN ('report.view_operational', 'report.view_finance')
ON CONFLICT DO NOTHING;

-- customer.view → customer.view_pii (same semantics in seed)
INSERT INTO role_permissions (role_id, permission_id)
SELECT rp.role_id, p_new.id
FROM role_permissions rp
JOIN permissions p_old ON p_old.id = rp.permission_id AND p_old.code = 'customer.view'
CROSS JOIN permissions p_new
WHERE p_new.code = 'customer.view_pii'
ON CONFLICT DO NOTHING;

-- file.view → file.download
INSERT INTO role_permissions (role_id, permission_id)
SELECT rp.role_id, p_new.id
FROM role_permissions rp
JOIN permissions p_old ON p_old.id = rp.permission_id AND p_old.code = 'file.view'
CROSS JOIN permissions p_new
WHERE p_new.code = 'file.download'
ON CONFLICT DO NOTHING;

-- report.period_view → keep for roles that had it (corresponds to report.view_finance)
INSERT INTO role_permissions (role_id, permission_id)
SELECT rp.role_id, p_new.id
FROM role_permissions rp
JOIN permissions p_old ON p_old.id = rp.permission_id AND p_old.code = 'report.period_view'
CROSS JOIN permissions p_new
WHERE p_new.code = 'report.view_finance'
ON CONFLICT DO NOTHING;

-- Grant report.period_reopen to ADMIN only (per architecture §4.2)
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code = 'ADMIN'
  AND p.code = 'report.period_reopen'
ON CONFLICT DO NOTHING;

-- Grant dossier.assign to ADMIN and MANAGER
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code IN ('ADMIN', 'MANAGER')
  AND p.code = 'dossier.assign'
ON CONFLICT DO NOTHING;

-- Grant report.view_legal_pii to ADMIN and MANAGER
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code IN ('ADMIN', 'MANAGER')
  AND p.code = 'report.view_legal_pii'
ON CONFLICT DO NOTHING;

-- Grant audit.read_pii to ADMIN only
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code = 'ADMIN'
  AND p.code = 'audit.read_pii'
ON CONFLICT DO NOTHING;

-- Grant finance.expense_void to ADMIN and MANAGER
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code IN ('ADMIN', 'MANAGER')
  AND p.code = 'finance.expense_void'
ON CONFLICT DO NOTHING;

-- Grant finance.account_manage to ADMIN only
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code = 'ADMIN'
  AND p.code = 'finance.account_manage'
ON CONFLICT DO NOTHING;

-- Grant customer.view_pii to ADMIN, MANAGER, CCV, NV
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code IN ('ADMIN', 'MANAGER', 'CCV', 'NV')
  AND p.code = 'customer.view_pii'
ON CONFLICT DO NOTHING;

-- Grant file.download to ADMIN, MANAGER, CCV, NV, LUU_TRU
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.organization_id = '10000000-0000-0000-0000-000000000001'
  AND r.code IN ('ADMIN', 'MANAGER', 'CCV', 'NV', 'LUU_TRU')
  AND p.code = 'file.download'
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- STEP 3: Remove the 6 extra non-architecture permissions
-- First remove their role_permission references, then delete the permissions
-- ---------------------------------------------------------------------------

-- Remove role_permissions for codes to be removed
DELETE FROM role_permissions
WHERE permission_id IN (
  SELECT id FROM permissions
  WHERE code IN ('asset.view', 'customer.view', 'file.view', 'intake.cancel',
                 'report.period_view', 'report.view')
);

-- Delete the non-architecture permissions
DELETE FROM permissions
WHERE code IN ('asset.view', 'customer.view', 'file.view', 'intake.cancel',
               'report.period_view', 'report.view');

-- ---------------------------------------------------------------------------
-- STEP 4: Align number_sequence codes to architecture codes
-- Architecture (SEED_AND_TEST_CONTRACT.md §1.10):
--   NOTARY, CERT, COPY, TRANS, DOSSIER
-- Current seed:
--   SCC, CT, SY, DT, HS
-- Resolution: rename codes. SCC→NOTARY, CT→CERT, SY→COPY, DT→TRANS, HS→DOSSIER
-- NOTE: This changes sequence codes that tests depend on.
--       Tests will be updated to use architecture codes.
-- ---------------------------------------------------------------------------
UPDATE number_sequences SET code = 'NOTARY'  WHERE organization_id = '10000000-0000-0000-0000-000000000001' AND code = 'SCC';
UPDATE number_sequences SET code = 'CERT'    WHERE organization_id = '10000000-0000-0000-0000-000000000001' AND code = 'CT';
UPDATE number_sequences SET code = 'COPY'    WHERE organization_id = '10000000-0000-0000-0000-000000000001' AND code = 'SY';
UPDATE number_sequences SET code = 'TRANS'   WHERE organization_id = '10000000-0000-0000-0000-000000000001' AND code = 'DT';
UPDATE number_sequences SET code = 'DOSSIER' WHERE organization_id = '10000000-0000-0000-0000-000000000001' AND code = 'HS';
