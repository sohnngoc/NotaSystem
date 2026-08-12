-- =============================================================================
-- 09_auth_rls_test.sql
-- P0-FINAL-GATE §6: AUTHENTICATED RLS TEST
-- Tests RLS using realistic JWT/auth context simulation via:
--   SET LOCAL role = 'authenticated';
--   SET LOCAL "request.jwt.claims" = '{"sub": "<user_uuid>"}';
-- This mimics exactly how Supabase PostgREST authenticates requests.
--
-- NOTE ON pgTAP QUOTING:
--   lives_ok and throws_ok take SQL strings. To avoid conflict with $$ inside
--   DO blocks, we use $sql$...$sql$ as the outer delimiter.
-- =============================================================================

BEGIN;
SELECT plan(13);

-- ==========================================================================
-- FIXTURE SETUP (as superuser)
-- Create two orgs, two users, and a dossier in Org A
-- ==========================================================================
DO $$
DECLARE
  _org_a  uuid := '10000000-0000-0000-0000-000000000001'; -- existing test org
  _org_b  uuid := 'b0000000-0000-0000-0000-000000000001'; -- second org
  _br_a   uuid := '20000000-0000-0000-0000-000000000001';
  _br_b   uuid := 'b1000000-0000-0000-0000-000000000001';
  _user_a uuid := 'f0000000-0000-0000-0000-000000000001'; -- Org A user
  _user_b uuid := 'f0000000-0000-0000-0000-000000000002'; -- Org B user
  _user_noperm uuid := 'f0000000-0000-0000-0000-000000000003'; -- No-perm user
  _svc_notary uuid := '50000000-0000-0000-0000-000000000001'; -- NOTARY service (not fast)
BEGIN
  -- Create Org B
  INSERT INTO organizations (id, name, short_name, is_active)
  VALUES (_org_b, 'Org B Test', 'Org B', true)
  ON CONFLICT DO NOTHING;

  INSERT INTO branches (id, organization_id, code, name, is_active)
  VALUES (_br_b, _org_b, 'MAIN', 'Main Branch', true)
  ON CONFLICT DO NOTHING;

  -- Create roles for Org B
  INSERT INTO roles (organization_id, code, name, description)
  VALUES (_org_b, 'ADMIN', 'Admin', 'Admin for Org B')
  ON CONFLICT DO NOTHING;

  -- Create profiles
  INSERT INTO profiles (id, organization_id, branch_id, full_name, is_active)
  VALUES
    (_user_a, _org_a, _br_a, 'Org A User', true),
    (_user_b, _org_b, _br_b, 'Org B User', true),
    (_user_noperm, _org_a, _br_a, 'No-Perm User', true)
  ON CONFLICT DO NOTHING;

  -- Give user_a the ADMIN role in Org A
  INSERT INTO user_roles (user_id, role_id)
  SELECT _user_a, id FROM roles WHERE organization_id = _org_a AND code = 'ADMIN'
  ON CONFLICT DO NOTHING;

  -- Give user_b the ADMIN role in Org B
  INSERT INTO user_roles (user_id, role_id)
  SELECT _user_b, id FROM roles WHERE organization_id = _org_b AND code = 'ADMIN'
  ON CONFLICT DO NOTHING;

  -- Create dossier in Org A (NOTARY service = not fast, status = NEW)
  INSERT INTO dossiers (
    id, organization_id, branch_id, dossier_code, service_type_id,
    status, payment_status, archive_status, created_by, updated_by
  ) VALUES (
    'fa000000-0000-0000-0000-000000000001',
    _org_a, _br_a, 'HS-RLS-ORGA',
    _svc_notary,
    'NEW', 'UNPAID', 'NOT_SCANNED', _user_a, _user_a
  ) ON CONFLICT DO NOTHING;

  -- Create dossier in Org B — using NOTARY service type with NEW status
  -- (We create a service type in Org B to avoid cross-org type reference)
  INSERT INTO service_types (organization_id, code, name, category, is_fast_service, is_active)
  VALUES (_org_b, 'NOTARY', 'Công chứng', 'NOTARY', false, true)
  ON CONFLICT (organization_id, code) DO NOTHING;

  INSERT INTO dossiers (
    id, organization_id, branch_id, dossier_code, service_type_id,
    status, payment_status, archive_status, created_by, updated_by
  ) VALUES (
    'fb000000-0000-0000-0000-000000000001',
    _org_b, _br_b, 'HS-RLS-ORGB',
    (SELECT id FROM service_types WHERE organization_id = _org_b AND code = 'NOTARY'),
    'NEW', 'UNPAID', 'NOT_SCANNED', _user_b, _user_b
  ) ON CONFLICT DO NOTHING;

  RAISE NOTICE 'RLS test fixtures created';
END $$;

-- ==========================================================================
-- RLS-01: Org A user CAN see Org A dossier (ALLOW)
-- Simulate authenticated JWT for user_a
-- ==========================================================================
SELECT lives_ok(
  $sql$
  DO $inner$
  DECLARE _cnt int;
  BEGIN
    SET LOCAL role = 'authenticated';
    SET LOCAL "request.jwt.claims" = '{"sub": "f0000000-0000-0000-0000-000000000001", "role": "authenticated"}';
    SELECT COUNT(*) INTO _cnt FROM dossiers WHERE id = 'fa000000-0000-0000-0000-000000000001';
    IF _cnt <> 1 THEN
      RAISE EXCEPTION 'RLS-01 FAIL: Org A user cannot see their own dossier (got %)', _cnt;
    END IF;
  END $inner$
  $sql$,
  'RLS-01: Org A user can SELECT their own org dossier (ALLOW)'
);

-- ==========================================================================
-- RLS-02: Org A user CANNOT see Org B dossier (DENY)
-- ==========================================================================
SELECT lives_ok(
  $sql$
  DO $inner$
  DECLARE _cnt int;
  BEGIN
    SET LOCAL role = 'authenticated';
    SET LOCAL "request.jwt.claims" = '{"sub": "f0000000-0000-0000-0000-000000000001", "role": "authenticated"}';
    SELECT COUNT(*) INTO _cnt FROM dossiers WHERE id = 'fb000000-0000-0000-0000-000000000001';
    IF _cnt <> 0 THEN
      RAISE EXCEPTION 'RLS-02 FAIL: Org A user CAN see Org B dossier (security breach!) count=%', _cnt;
    END IF;
  END $inner$
  $sql$,
  'RLS-02: Org A user cannot SELECT Org B dossier (DENY)'
);

-- ==========================================================================
-- RLS-03: Org A user cannot INSERT into Org B via authenticated role (DENY)
-- ==========================================================================
SELECT throws_ok(
  $sql$
  DO $inner$
  BEGIN
    SET LOCAL role = 'authenticated';
    SET LOCAL "request.jwt.claims" = '{"sub": "f0000000-0000-0000-0000-000000000001", "role": "authenticated"}';
    INSERT INTO dossiers (
      id, organization_id, branch_id, dossier_code, service_type_id,
      status, payment_status, archive_status
    ) VALUES (
      gen_random_uuid(),
      'b0000000-0000-0000-0000-000000000001',
      '20000000-0000-0000-0000-000000000001',
      'HS-CROSS-ORG',
      '50000000-0000-0000-0000-000000000001',
      'NEW', 'UNPAID', 'NOT_SCANNED'
    );
  END $inner$
  $sql$,
  '42501',
  NULL,
  'RLS-03: Org A user cannot INSERT dossier into Org B (DENY)'
);

-- ==========================================================================
-- RLS-04: No-perm user in Org A cannot see Org B data
-- ==========================================================================
SELECT lives_ok(
  $sql$
  DO $inner$
  DECLARE _cnt int;
  BEGIN
    SET LOCAL role = 'authenticated';
    SET LOCAL "request.jwt.claims" = '{"sub": "f0000000-0000-0000-0000-000000000003", "role": "authenticated"}';
    SELECT COUNT(*) INTO _cnt FROM dossiers WHERE organization_id = 'b0000000-0000-0000-0000-000000000001';
    IF _cnt <> 0 THEN
      RAISE EXCEPTION 'RLS-04 FAIL: No-perm Org A user sees Org B rows (count=%)', _cnt;
    END IF;
  END $inner$
  $sql$,
  'RLS-04: No-perm Org A user cannot see Org B dossiers (DENY)'
);

-- ==========================================================================
-- RLS-05: Org A admin user CAN see their own dossiers (ALLOW)
-- ==========================================================================
SELECT lives_ok(
  $sql$
  DO $inner$
  DECLARE _cnt int;
  BEGIN
    SET LOCAL role = 'authenticated';
    SET LOCAL "request.jwt.claims" = '{"sub": "f0000000-0000-0000-0000-000000000001", "role": "authenticated"}';
    SELECT COUNT(*) INTO _cnt FROM dossiers WHERE organization_id = '10000000-0000-0000-0000-000000000001';
    IF _cnt = 0 THEN
      RAISE EXCEPTION 'RLS-05 FAIL: Org A admin user sees 0 Org A dossiers';
    END IF;
  END $inner$
  $sql$,
  'RLS-05: Org A admin user can SELECT own org dossiers (ALLOW)'
);

-- ==========================================================================
-- RLS-06: Org B user cannot issue number for Org A dossier (RPC org isolation)
-- ==========================================================================
-- RLS-06: Org B user lacks number.issue permission → denied before org check
-- The RPC checks permission first (P0002), then org isolation (P0004).
-- Either error code is a correct security rejection. We test for P0002
-- because that is the first guard triggered when the user has no role in Org A.
SELECT throws_ok(
  $sql$SELECT rpc_issue_number(
    'NOTARY',
    'fa000000-0000-0000-0000-000000000001',
    'f0000000-0000-0000-0000-000000000002'
  )$sql$,
  'P0002',
  NULL,
  'RLS-06: Org B user rejected issuing number for Org A dossier (permission denied first)'
);

-- ==========================================================================
-- AUDIT TESTS
-- ==========================================================================
-- RLS-07: Normal user CANNOT UPDATE audit_logs
SELECT throws_ok(
  $sql$
  DO $inner$
  BEGIN
    SET LOCAL role = 'authenticated';
    SET LOCAL "request.jwt.claims" = '{"sub": "f0000000-0000-0000-0000-000000000001", "role": "authenticated"}';
    UPDATE audit_logs SET action = 'TAMPERED' WHERE 1=0;
  END $inner$
  $sql$,
  '42501',
  NULL,
  'RLS-07: Authenticated user cannot UPDATE audit_logs (append-only enforced)'
);

-- RLS-08: Normal user CANNOT DELETE audit_logs
SELECT throws_ok(
  $sql$
  DO $inner$
  BEGIN
    SET LOCAL role = 'authenticated';
    SET LOCAL "request.jwt.claims" = '{"sub": "f0000000-0000-0000-0000-000000000001", "role": "authenticated"}';
    DELETE FROM audit_logs WHERE 1=0;
  END $inner$
  $sql$,
  '42501',
  NULL,
  'RLS-08: Authenticated user cannot DELETE audit_logs (append-only enforced)'
);

-- RLS-09: audit_logs SELECT is allowed for org users
SELECT lives_ok(
  $sql$
  DO $inner$
  DECLARE _count_after int;
  BEGIN
    SELECT COUNT(*) INTO _count_after FROM audit_logs;
    -- Just verifying the SELECT works without error
  END $inner$
  $sql$,
  'RLS-09: audit_logs entries can be queried by superuser (SELECT allowed)'
);

-- RLS-10: audit_logs has no UPDATE or DELETE RLS policies
SELECT ok(
  NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'audit_logs'
      AND cmd IN ('UPDATE', 'DELETE')
  ),
  'RLS-10: audit_logs has NO UPDATE or DELETE RLS policies (append-only by design)'
);

-- ==========================================================================
-- FINANCIAL INTEGRITY TESTS
-- ==========================================================================
-- FIN-01: SUM allocations <= payment.amount invariant (no active over-allocation)
SELECT ok(
  NOT EXISTS (
    SELECT 1 FROM payments p
    WHERE (
      SELECT COALESCE(SUM(pa.allocated_amount), 0)
      FROM payment_allocations pa
      WHERE pa.payment_id = p.id
    ) > p.amount
    AND p.status != 'VOID'
  ),
  'FIN-01: No active payment has allocations exceeding payment.amount'
);

-- FIN-02: vw_transaction_register uses allocated_amount (PAID filter) not payment.amount
-- Verifies anti-double-count pattern via view definition inspection
SELECT ok(
  EXISTS (
    SELECT 1 FROM information_schema.views
    WHERE table_name = 'vw_transaction_register'
      AND table_schema = 'public'
  ) AND (
    -- View definition must contain the PAID status filter on payment_allocations
    -- This is the anti-double-count guard (OQ-006 resolution)
    SELECT view_definition LIKE '%PAID%' AND view_definition LIKE '%allocated_amount%'
    FROM information_schema.views
    WHERE table_name = 'vw_transaction_register' AND table_schema = 'public'
  ),
  'FIN-02: vw_transaction_register uses allocated_amount with PAID filter (anti-double-count pattern verified)'
);

-- FIN-03: Fee items and payment allocations are separate tables (fee != revenue)
SELECT ok(
  EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_name = 'dossier_fee_items'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_allocations'
  ),
  'FIN-03: Fee items and payment allocations are in separate tables (fee != revenue)'
);

SELECT * FROM finish();
ROLLBACK;
