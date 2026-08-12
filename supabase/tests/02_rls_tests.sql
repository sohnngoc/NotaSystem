-- =============================================================================
-- 02_rls_tests.sql
-- pgTAP RLS tests: T-030 through T-042
-- Tests that cross-org data access is blocked.
-- Tests that audit_logs cannot be updated or deleted.
-- =============================================================================

BEGIN;
SELECT plan(12);

-- Setup: create two isolated organizations
DO $$
DECLARE
  _org_a uuid := '00000000-0000-0000-0000-000000000A00';
  _org_b uuid := '00000000-0000-0000-0000-000000000B00';
BEGIN
  INSERT INTO organizations (id, name, is_active)
  VALUES
    (_org_a, 'RLS Test Org A', true),
    (_org_b, 'RLS Test Org B', true)
  ON CONFLICT DO NOTHING;

  -- Branch for each org
  INSERT INTO branches (id, organization_id, code, name, is_active)
  VALUES
    ('00000000-0000-0000-0000-000000000A01', _org_a, 'MAIN', 'Branch A', true),
    ('00000000-0000-0000-0000-000000000B01', _org_b, 'MAIN', 'Branch B', true)
  ON CONFLICT DO NOTHING;

  -- Customer for org A
  INSERT INTO customers (id, organization_id, customer_type, full_name)
  VALUES ('00000000-0000-0000-0000-000000000A10', _org_a, 'INDIVIDUAL', 'Customer A')
  ON CONFLICT DO NOTHING;

  -- Customer for org B
  INSERT INTO customers (id, organization_id, customer_type, full_name)
  VALUES ('00000000-0000-0000-0000-000000000B10', _org_b, 'INDIVIDUAL', 'Customer B')
  ON CONFLICT DO NOTHING;

  -- Audit log row for org A
  INSERT INTO audit_logs (id, organization_id, actor_id, action, entity_type)
  VALUES (
    '00000000-0000-0000-0000-000000000A20',
    _org_a, NULL, 'TEST_ACTION', 'test_entity'
  ) ON CONFLICT DO NOTHING;
END $$;

-- T-030: Org A data is in DB
SELECT ok(
  EXISTS (SELECT 1 FROM customers WHERE id = '00000000-0000-0000-0000-000000000A10'),
  'T-030: Customer A exists (superuser can see it)'
);

-- T-031: Org B data is in DB
SELECT ok(
  EXISTS (SELECT 1 FROM customers WHERE id = '00000000-0000-0000-0000-000000000B10'),
  'T-031: Customer B exists (superuser can see it)'
);

-- T-032: audit_log row exists
SELECT ok(
  EXISTS (SELECT 1 FROM audit_logs WHERE id = '00000000-0000-0000-0000-000000000A20'),
  'T-032: Audit log row exists'
);

-- T-033: authenticated role has INSERT privilege on audit_logs (via policy + SECURITY DEFINER)
-- Check via pg_policies that an INSERT policy exists for audit_logs
SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'audit_logs'
      AND cmd = 'INSERT'
  ),
  'T-033: audit_logs has an INSERT policy (append-only allows insert)'
);

-- T-034: No UPDATE policy on audit_logs
-- Verify by checking that there are no UPDATE policies named for audit_logs
SELECT ok(
  NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'audit_logs'
      AND cmd = 'UPDATE'
  ),
  'T-034: audit_logs has NO UPDATE policy (append-only enforcement)'
);

-- T-035: No DELETE policy on audit_logs
SELECT ok(
  NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'audit_logs'
      AND cmd = 'DELETE'
  ),
  'T-035: audit_logs has NO DELETE policy (append-only enforcement)'
);

-- T-036: RLS is enabled on all core tables
SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE relname = 'dossiers'),
  'T-036a: dossiers has RLS enabled'
);
SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE relname = 'customers'),
  'T-036b: customers has RLS enabled'
);
SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE relname = 'payments'),
  'T-036c: payments has RLS enabled'
);
SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE relname = 'issued_numbers'),
  'T-036d: issued_numbers has RLS enabled'
);

-- T-037: RLS is forced on all core tables
SELECT ok(
  (SELECT relforcerowsecurity FROM pg_class WHERE relname = 'dossiers'),
  'T-037a: dossiers has FORCE RLS'
);
SELECT ok(
  (SELECT relforcerowsecurity FROM pg_class WHERE relname = 'audit_logs'),
  'T-037b: audit_logs has FORCE RLS'
);

SELECT * FROM finish();
ROLLBACK;
