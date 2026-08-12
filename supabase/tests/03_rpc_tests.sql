-- =============================================================================
-- 03_rpc_tests.sql
-- pgTAP RPC tests: T-010 through T-025
-- Tests: idempotency, FSM guards, over-allocation rejection.
-- Requires seed.sql to have been applied first.
-- Run as superuser (bypasses RLS for setup).
-- UUID naming: d0=dossier1, d1=dossier2, a0=actor, aa=payment
-- =============================================================================

BEGIN;
SELECT plan(15);

-- Setup test fixtures
DO $$
DECLARE
  _org_id     uuid := '10000000-0000-0000-0000-000000000001';
  _branch_id  uuid := '20000000-0000-0000-0000-000000000001';
  _svc_id     uuid := '50000000-0000-0000-0000-000000000001'; -- NOTARY
  _dossier_id uuid := 'd0000000-0000-0000-0000-000000000001';
  _actor_id   uuid := 'a0000000-0000-0000-0000-000000000001';
BEGIN
  -- Create a test profile (superuser bypass, no auth.users needed for DB tests)
  INSERT INTO profiles (id, organization_id, branch_id, full_name, is_active)
  VALUES (_actor_id, _org_id, _branch_id, 'Test Actor', true)
  ON CONFLICT DO NOTHING;

  -- Give this profile all permissions via ADMIN role
  INSERT INTO user_roles (user_id, role_id)
  SELECT _actor_id, id FROM roles
  WHERE organization_id = _org_id AND code = 'ADMIN'
  ON CONFLICT DO NOTHING;

  -- Create a test dossier directly (superuser, bypasses RPC)
  INSERT INTO dossiers (
    id, organization_id, branch_id, dossier_code,
    service_type_id, status, payment_status, archive_status,
    created_by, updated_by
  ) VALUES (
    _dossier_id, _org_id, _branch_id, 'HS-TEST-001',
    _svc_id, 'NEW', 'UNPAID', 'NOT_SCANNED',
    _actor_id, _actor_id
  ) ON CONFLICT DO NOTHING;
END $$;

-- T-010: rpc_issue_number produces a number
SELECT ok(
  EXISTS (
    SELECT 1 FROM rpc_issue_number(
      'NOTARY',
      'd0000000-0000-0000-0000-000000000001',
      'a0000000-0000-0000-0000-000000000001',
      'f0000000-0000-0000-0000-000000000001'::uuid
    )
    WHERE issued_number_id IS NOT NULL
  ),
  'T-010: rpc_issue_number returns an issued_number_id'
);

-- T-011: rpc_issue_number is idempotent (same dossier returns same number)
SELECT ok(
  (
    SELECT count(DISTINCT issued_number_id) = 1
    FROM (
      SELECT (rpc_issue_number('NOTARY', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', NULL)).issued_number_id
      UNION ALL
      SELECT (rpc_issue_number('NOTARY', 'd0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', NULL)).issued_number_id
    ) t
  ),
  'T-011: rpc_issue_number is idempotent — same dossier returns same number'
);

-- T-012: Second call returns already_existed = true
SELECT ok(
  (SELECT already_existed FROM rpc_issue_number(
    'NOTARY',
    'd0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000001',
    NULL
  )),
  'T-012: Second call returns already_existed = true'
);

-- T-013: Invalid FSM transition raises error
SELECT throws_ok(
  $sql$SELECT rpc_transition_dossier(
    'd0000000-0000-0000-0000-000000000001',
    'RECEIVED',
    'a0000000-0000-0000-0000-000000000001',
    NULL, NULL
  )$sql$,
  'P0010',
  NULL,
  'T-013: NOTARY dossier cannot transition to RECEIVED (fast-service status)'
);

-- T-014: Transition to SIGNED requires issued number (guard_has_issued_number)
SELECT throws_ok(
  $sql$SELECT rpc_transition_dossier(
    'd0000000-0000-0000-0000-000000000001',
    'SIGNED',
    'a0000000-0000-0000-0000-000000000001',
    NULL, NULL
  )$sql$,
  'P0010',
  NULL,
  'T-014: Cannot jump to SIGNED from NEW (invalid FSM transition)'
);

-- Setup: payment for allocation tests
DO $$
DECLARE
  _org_id     uuid := '10000000-0000-0000-0000-000000000001';
  _branch_id  uuid := '20000000-0000-0000-0000-000000000001';
  _actor_id   uuid := 'a0000000-0000-0000-0000-000000000001';
  _acct_id    uuid;
  _payment_id uuid := 'aa000000-0000-0000-0000-000000000001';
BEGIN
  SELECT id INTO _acct_id FROM financial_accounts
  WHERE organization_id = _org_id AND code = 'TIEN_MAT' LIMIT 1;

  -- Add a fee item so total_fees = 1,000,000 (allocation of 600k → PARTIAL)
  -- Delete any existing fee items first (no unique constraint on dossier_fee_items)
  DELETE FROM dossier_fee_items
  WHERE dossier_id = 'd0000000-0000-0000-0000-000000000001';
  INSERT INTO dossier_fee_items (dossier_id, description, fee_type, quantity, unit_amount, created_by)
  VALUES (
    'd0000000-0000-0000-0000-000000000001',
    'Phí công chứng (test)', 'SERVICE', 1, 1000000, _actor_id
  );

  INSERT INTO payments (
    id, organization_id, branch_id, amount, method, status,
    financial_account_id, received_by
  ) VALUES (
    _payment_id, _org_id, _branch_id, 1000000, 'CASH', 'PAID',
    _acct_id, _actor_id
  ) ON CONFLICT DO NOTHING;
END $$;

-- T-015: rpc_allocate_payment succeeds within bounds
SELECT ok(
  EXISTS (
    SELECT 1 FROM rpc_allocate_payment(
      'aa000000-0000-0000-0000-000000000001',
      '[{"dossier_id": "d0000000-0000-0000-0000-000000000001", "amount": 600000}]',
      'a0000000-0000-0000-0000-000000000001'
    )
    WHERE total_allocated = 600000
  ),
  'T-015: rpc_allocate_payment allocates 600,000 successfully'
);

-- T-016: rpc_allocate_payment rejects over-allocation
-- Create another dossier for the over-allocation test
DO $$
DECLARE
  _org_id    uuid := '10000000-0000-0000-0000-000000000001';
  _branch_id uuid := '20000000-0000-0000-0000-000000000001';
  _svc_id    uuid := '50000000-0000-0000-0000-000000000001';
  _actor_id  uuid := 'a0000000-0000-0000-0000-000000000001';
BEGIN
  INSERT INTO dossiers (
    id, organization_id, branch_id, dossier_code, service_type_id,
    status, payment_status, archive_status, created_by, updated_by
  ) VALUES (
    'd0000000-0000-0000-0000-000000000002',
    _org_id, _branch_id, 'HS-TEST-002', _svc_id,
    'NEW', 'UNPAID', 'NOT_SCANNED', _actor_id, _actor_id
  ) ON CONFLICT DO NOTHING;
END $$;

SELECT throws_ok(
  $sql$SELECT rpc_allocate_payment(
    'aa000000-0000-0000-0000-000000000001',
    '[{"dossier_id": "d0000000-0000-0000-0000-000000000002", "amount": 600001}]',
    'a0000000-0000-0000-0000-000000000001'
  )$sql$,
  'P0041',
  NULL,
  'T-016: Over-allocation rejected — total would exceed 1,000,000'
);

-- T-017: payment_allocations balance after T-015
SELECT ok(
  (
    SELECT allocated_amount = 600000
    FROM payment_allocations
    WHERE payment_id = 'aa000000-0000-0000-0000-000000000001'
      AND dossier_id = 'd0000000-0000-0000-0000-000000000001'
  ),
  'T-017: payment_allocations has correct allocated_amount after allocation'
);

-- T-018: unallocated remaining is 400,000
SELECT ok(
  (
    SELECT (p.amount - COALESCE(SUM(pa.allocated_amount), 0)) = 400000
    FROM payments p
    LEFT JOIN payment_allocations pa ON pa.payment_id = p.id
    WHERE p.id = 'aa000000-0000-0000-0000-000000000001'
    GROUP BY p.amount
  ),
  'T-018: Unallocated remaining is 400,000 after 600,000 allocation'
);

-- T-019: dossier payment_status updated to PARTIAL after partial allocation
SELECT ok(
  (
    SELECT payment_status = 'PARTIAL'
    FROM dossiers
    WHERE id = 'd0000000-0000-0000-0000-000000000001'
  ),
  'T-019: Dossier payment_status = PARTIAL after partial allocation'
);

-- T-020: vw_transaction_register actual_received uses allocated_amount
-- Anti-double-count: register should show 600,000 not 1,000,000
SELECT ok(
  (
    SELECT actual_received = 600000
    FROM vw_transaction_register
    WHERE dossier_id = 'd0000000-0000-0000-0000-000000000001'
  ),
  'T-020: vw_transaction_register actual_received = 600,000 (anti-double-count)'
);

-- T-021: invalid period_type in rpc_close_period
SELECT throws_ok(
  $sql$SELECT rpc_close_period(
    'WEEK',
    '2024-01-01',
    '2024-01-07',
    'a0000000-0000-0000-0000-000000000001',
    NULL
  )$sql$,
  'P0060',
  NULL,
  'T-021: rpc_close_period rejects invalid period_type WEEK'
);

-- T-022: FSM validation trigger blocks invalid status INSERT
SELECT throws_ok(
  $sql$INSERT INTO dossiers (
    organization_id, branch_id, dossier_code, service_type_id,
    status, payment_status, archive_status
  ) VALUES (
    '10000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'HS-INVALID-FSM',
    '50000000-0000-0000-0000-000000000001',
    'RECEIVED',
    'UNPAID', 'NOT_SCANNED'
  )$sql$,
  'P0051',
  NULL,
  'T-022: FSM trigger blocks RECEIVED status for NOTARY service type'
);

-- T-023: Number text is unique within sequence
SELECT ok(
  (
    SELECT COUNT(DISTINCT number_text) = COUNT(*)
    FROM issued_numbers
    WHERE sequence_id = (
      SELECT id FROM number_sequences
      WHERE organization_id = '10000000-0000-0000-0000-000000000001'
        AND code = 'NOTARY'
      LIMIT 1
    )
  ),
  'T-023: All issued number_texts are unique within sequence'
);

-- T-024: issued_numbers has no hard-delete (can only VOID)
SELECT ok(
  EXISTS (
    SELECT 1 FROM issued_numbers
    WHERE dossier_id = 'd0000000-0000-0000-0000-000000000001'
      AND status = 'ACTIVE'
  ),
  'T-024: Active issued number remains in issued_numbers (no hard-delete)'
);

-- T-025: fn_normalize_vietnamese works
SELECT ok(
  fn_normalize_vietnamese('Nguyễn Văn A') = 'nguyen van a',
  'T-025: fn_normalize_vietnamese strips diacritics and lowercases'
);

SELECT * FROM finish();
ROLLBACK;
