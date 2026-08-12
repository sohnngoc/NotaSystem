-- =============================================================================
-- 08_number_targets_test.sql
-- P0-FINAL-GATE §5: NUMBER TARGETS
-- Verify rpc_issue_number works for ALL four number types:
--   NOTARY, CERT, COPY, TRANS
-- Each requires its own dossier and sequence.
-- Fast-service dossiers use service types with is_fast_service=true.
-- =============================================================================

BEGIN;
SELECT plan(16);

-- ===========================================================================
-- SETUP: Create actors and dossiers for all 4 number target tests
-- ===========================================================================
DO $$
DECLARE
  _org_id    uuid := '10000000-0000-0000-0000-000000000001';
  _branch_id uuid := '20000000-0000-0000-0000-000000000001';
  _actor_id  uuid := 'a1000000-0000-0000-0000-000000000001';
  _svc_notary    uuid := '50000000-0000-0000-0000-000000000001'; -- NOTARY (is_fast=false, pre-seeded)
  _svc_cert      uuid := '50000000-0000-0000-0000-000000000002'; -- CERTIFICATION (is_fast=true)
  _svc_copy      uuid := '50000000-0000-0000-0000-000000000003'; -- CERTIFIED_COPY (is_fast=true)
  _svc_trans     uuid := '50000000-0000-0000-0000-000000000004'; -- TRANSLATION (is_fast=true)
BEGIN
  -- Actor profile
  INSERT INTO profiles (id, organization_id, branch_id, full_name, is_active)
  VALUES (_actor_id, _org_id, _branch_id, 'Number Target Test Actor', true)
  ON CONFLICT DO NOTHING;

  -- Admin role for actor
  INSERT INTO user_roles (user_id, role_id)
  SELECT _actor_id, id FROM roles WHERE organization_id = _org_id AND code = 'ADMIN'
  ON CONFLICT DO NOTHING;

  -- Create fast-service service types if not present
  INSERT INTO service_types (id, organization_id, code, name, category, is_fast_service, is_active)
  VALUES
    (_svc_cert,  _org_id, 'CERTIFICATION',  'Chứng thực',      'CERTIFICATION', true,  true),
    (_svc_copy,  _org_id, 'CERTIFIED_COPY', 'Sao y bản chính', 'CERTIFIED_COPY',true,  true),
    (_svc_trans, _org_id, 'TRANSLATION',    'Dịch thuật',      'TRANSLATION',   true,  true)
  ON CONFLICT (organization_id, code) DO UPDATE SET id = EXCLUDED.id;

  -- Dossier for NOTARY number (FSM = notary path, status=NEW)
  INSERT INTO dossiers (
    id, organization_id, branch_id, dossier_code, service_type_id,
    status, payment_status, archive_status, created_by, updated_by
  ) VALUES (
    'd0100000-0000-0000-0000-000000000001', _org_id, _branch_id,
    'HS-NUM-NOTARY', _svc_notary,
    'NEW', 'UNPAID', 'NOT_SCANNED', _actor_id, _actor_id
  ) ON CONFLICT DO NOTHING;

  -- Dossier for CERT number (FSM = fast path, status=RECEIVED)
  INSERT INTO dossiers (
    id, organization_id, branch_id, dossier_code, service_type_id,
    status, payment_status, archive_status, created_by, updated_by
  ) VALUES (
    'd0200000-0000-0000-0000-000000000001', _org_id, _branch_id,
    'HS-NUM-CERT', _svc_cert,
    'RECEIVED', 'UNPAID', 'NOT_SCANNED', _actor_id, _actor_id
  ) ON CONFLICT DO NOTHING;

  -- Dossier for COPY number (FSM = fast path, status=RECEIVED)
  INSERT INTO dossiers (
    id, organization_id, branch_id, dossier_code, service_type_id,
    status, payment_status, archive_status, created_by, updated_by
  ) VALUES (
    'd0300000-0000-0000-0000-000000000002', _org_id, _branch_id,
    'HS-NUM-COPY', _svc_copy,
    'RECEIVED', 'UNPAID', 'NOT_SCANNED', _actor_id, _actor_id
  ) ON CONFLICT DO NOTHING;

  -- Dossier for TRANS number (FSM = fast path, status=RECEIVED)
  INSERT INTO dossiers (
    id, organization_id, branch_id, dossier_code, service_type_id,
    status, payment_status, archive_status, created_by, updated_by
  ) VALUES (
    'd0400000-0000-0000-0000-000000000001', _org_id, _branch_id,
    'HS-NUM-TRANS', _svc_trans,
    'RECEIVED', 'UNPAID', 'NOT_SCANNED', _actor_id, _actor_id
  ) ON CONFLICT DO NOTHING;

  RAISE NOTICE 'Setup: 4 dossiers + fast service types created for number target tests';
END $$;

-- ===========================================================================
-- NOTARY sequence
-- ===========================================================================
SELECT ok(
  EXISTS (
    SELECT 1 FROM rpc_issue_number(
      'NOTARY',
      'd0100000-0000-0000-0000-000000000001',
      'a1000000-0000-0000-0000-000000000001',
      NULL
    )
    WHERE issued_number_id IS NOT NULL AND already_existed = false
  ),
  'NT-001: rpc_issue_number(NOTARY) issues a new number'
);

SELECT ok(
  (SELECT number_text IS NOT NULL AND length(number_text) > 0
   FROM issued_numbers WHERE dossier_id = 'd0100000-0000-0000-0000-000000000001'
   AND status = 'ACTIVE' LIMIT 1),
  'NT-002: NOTARY number_text is non-empty'
);

SELECT ok(
  (SELECT numeric_value > 0
   FROM issued_numbers WHERE dossier_id = 'd0100000-0000-0000-0000-000000000001'
   AND status = 'ACTIVE' LIMIT 1),
  'NT-003: NOTARY numeric_value > 0'
);

SELECT ok(
  (SELECT already_existed FROM rpc_issue_number(
    'NOTARY',
    'd0100000-0000-0000-0000-000000000001',
    'a1000000-0000-0000-0000-000000000001',
    NULL
  )),
  'NT-004: NOTARY idempotent — second call returns already_existed=true'
);

-- ===========================================================================
-- CERT sequence (Certification — fast service)
-- ===========================================================================
SELECT ok(
  EXISTS (
    SELECT 1 FROM rpc_issue_number(
      'CERT',
      'd0200000-0000-0000-0000-000000000001',
      'a1000000-0000-0000-0000-000000000001',
      NULL
    )
    WHERE issued_number_id IS NOT NULL AND already_existed = false
  ),
  'NT-005: rpc_issue_number(CERT) issues a new number for CERTIFICATION dossier'
);

SELECT ok(
  (SELECT number_text LIKE 'CT-%'
   FROM issued_numbers WHERE dossier_id = 'd0200000-0000-0000-0000-000000000001'
   AND status = 'ACTIVE' LIMIT 1),
  'NT-006: CERT number_text has expected CT- prefix'
);

SELECT ok(
  (SELECT already_existed FROM rpc_issue_number(
    'CERT',
    'd0200000-0000-0000-0000-000000000001',
    'a1000000-0000-0000-0000-000000000001',
    NULL
  )),
  'NT-007: CERT idempotent — second call returns already_existed=true'
);

-- Fast service dossier has correct fields (service_type, status, auditability)
SELECT ok(
  (SELECT st.is_fast_service FROM dossiers d
   JOIN service_types st ON st.id = d.service_type_id
   WHERE d.id = 'd0200000-0000-0000-0000-000000000001'),
  'NT-008: CERTIFICATION dossier uses a fast_service=true service type'
);

-- ===========================================================================
-- COPY sequence (Certified Copy — fast service)
-- ===========================================================================
SELECT ok(
  EXISTS (
    SELECT 1 FROM rpc_issue_number(
      'COPY',
      'd0300000-0000-0000-0000-000000000002',
      'a1000000-0000-0000-0000-000000000001',
      NULL
    )
    WHERE issued_number_id IS NOT NULL AND already_existed = false
  ),
  'NT-009: rpc_issue_number(COPY) issues a new number for CERTIFIED_COPY dossier'
);

SELECT ok(
  (SELECT number_text LIKE 'SY-%'
   FROM issued_numbers WHERE dossier_id = 'd0300000-0000-0000-0000-000000000002'
   AND status = 'ACTIVE' LIMIT 1),
  'NT-010: COPY number_text has expected SY- prefix'
);

SELECT ok(
  (SELECT already_existed FROM rpc_issue_number(
    'COPY',
    'd0300000-0000-0000-0000-000000000002',
    'a1000000-0000-0000-0000-000000000001',
    NULL
  )),
  'NT-011: COPY idempotent — second call returns already_existed=true'
);

-- ===========================================================================
-- TRANS sequence (Translation — fast service)
-- ===========================================================================
SELECT ok(
  EXISTS (
    SELECT 1 FROM rpc_issue_number(
      'TRANS',
      'd0400000-0000-0000-0000-000000000001',
      'a1000000-0000-0000-0000-000000000001',
      NULL
    )
    WHERE issued_number_id IS NOT NULL AND already_existed = false
  ),
  'NT-012: rpc_issue_number(TRANS) issues a new number for TRANSLATION dossier'
);

SELECT ok(
  (SELECT number_text LIKE 'DT-%'
   FROM issued_numbers WHERE dossier_id = 'd0400000-0000-0000-0000-000000000001'
   AND status = 'ACTIVE' LIMIT 1),
  'NT-013: TRANS number_text has expected DT- prefix'
);

SELECT ok(
  (SELECT already_existed FROM rpc_issue_number(
    'TRANS',
    'd0400000-0000-0000-0000-000000000001',
    'a1000000-0000-0000-0000-000000000001',
    NULL
  )),
  'NT-014: TRANS idempotent — second call returns already_existed=true'
);

-- ===========================================================================
-- All 4 sequences have independent counters (no cross-pollution)
-- ===========================================================================
SELECT ok(
  (
    SELECT COUNT(DISTINCT ns.id) = 4
    FROM number_sequences ns
    WHERE ns.organization_id = '10000000-0000-0000-0000-000000000001'
      AND ns.code IN ('NOTARY', 'CERT', 'COPY', 'TRANS')
      AND ns.current_value > 0
  ),
  'NT-015: All 4 sequences independently incremented'
);

-- Verify FK integrity: all issued_numbers reference real dossiers
SELECT ok(
  NOT EXISTS (
    SELECT 1 FROM issued_numbers isn
    LEFT JOIN dossiers d ON d.id = isn.dossier_id
    WHERE d.id IS NULL
  ),
  'NT-016: All issued_numbers have valid FK to dossiers (no orphans)'
);

SELECT * FROM finish();
ROLLBACK;
