-- =============================================================================
-- 06_payment_double_count_test.sql
-- Payment anti-double-count test: RELEASE BLOCKER
-- Scenario:
--   - Payment of 1,000,000 allocated to dossier A (600,000) + dossier B (400,000)
--   - vw_transaction_register must show:
--       Dossier A = 600,000 (not 1,000,000)
--       Dossier B = 400,000 (not 1,000,000)
--   - vw_daily_actual_receipts must show 1,000,000 (payment.amount, not sum of allocations)
-- =============================================================================

DO $$
DECLARE
  _org_id    uuid := '10000000-0000-0000-0000-000000000001';
  _branch_id uuid := '20000000-0000-0000-0000-000000000001';
  _svc_id    uuid := '50000000-0000-0000-0000-000000000001';
  _actor_id  uuid := 'a0000000-0000-0000-0000-000000000001';
  _acct_id   uuid;
  _payment_id uuid := 'dc000000-0000-0000-0000-000000000001';
  _dos_a_id   uuid := 'dca00000-0000-0000-0000-000000000001';
  _dos_b_id   uuid := 'dcb00000-0000-0000-0000-000000000001';
  _result     record;
  _rcvd_a     numeric(18,2);
  _rcvd_b     numeric(18,2);
  _total_in   numeric(18,2);
BEGIN

  -- Ensure actor profile exists (FK requirement)
  INSERT INTO profiles (id, organization_id, branch_id, full_name, is_active)
  VALUES (_actor_id, _org_id, _branch_id, 'DC Test Actor', true)
  ON CONFLICT DO NOTHING;

  -- Grant ADMIN role so rpc_allocate_payment permission check passes
  INSERT INTO user_roles (user_id, role_id)
  SELECT _actor_id, id FROM roles
  WHERE organization_id = _org_id AND code = 'ADMIN'
  ON CONFLICT DO NOTHING;

  -- Get cash account
  SELECT id INTO _acct_id FROM financial_accounts
  WHERE organization_id = _org_id AND code = 'TIEN_MAT' LIMIT 1;

  -- Create dossier A
  INSERT INTO dossiers (
    id, organization_id, branch_id, dossier_code, service_type_id,
    status, payment_status, archive_status, created_by, updated_by
  ) VALUES (
    _dos_a_id, _org_id, _branch_id, 'HS-DC-A', _svc_id,
    'NEW', 'UNPAID', 'NOT_SCANNED', _actor_id, _actor_id
  ) ON CONFLICT DO NOTHING;

  -- Create dossier B
  INSERT INTO dossiers (
    id, organization_id, branch_id, dossier_code, service_type_id,
    status, payment_status, archive_status, created_by, updated_by
  ) VALUES (
    _dos_b_id, _org_id, _branch_id, 'HS-DC-B', _svc_id,
    'NEW', 'UNPAID', 'NOT_SCANNED', _actor_id, _actor_id
  ) ON CONFLICT DO NOTHING;

  -- Create payment for 1,000,000
  INSERT INTO payments (
    id, organization_id, branch_id, amount, method, status,
    financial_account_id, received_by, received_at
  ) VALUES (
    _payment_id, _org_id, _branch_id, 1000000, 'CASH', 'PAID',
    _acct_id, _actor_id, now()
  ) ON CONFLICT DO NOTHING;

  -- Allocate: 600,000 to A, 400,000 to B
  SELECT * INTO _result FROM rpc_allocate_payment(
    _payment_id,
    ('[{"dossier_id": "' || _dos_a_id || '", "amount": 600000},'
     || '{"dossier_id": "' || _dos_b_id || '", "amount": 400000}]')::jsonb,
    _actor_id
  );

  RAISE NOTICE 'Allocation result: total_allocated=%, remaining=%',
    _result.total_allocated, _result.remaining;

  -- Verify anti-double-count in vw_transaction_register
  SELECT actual_received INTO _rcvd_a
    FROM vw_transaction_register
   WHERE dossier_id = _dos_a_id;

  SELECT actual_received INTO _rcvd_b
    FROM vw_transaction_register
   WHERE dossier_id = _dos_b_id;

  IF _rcvd_a <> 600000 THEN
    RAISE EXCEPTION 'DOUBLE-COUNT FAIL: Dossier A shows %, expected 600,000', _rcvd_a;
  END IF;

  IF _rcvd_b <> 400000 THEN
    RAISE EXCEPTION 'DOUBLE-COUNT FAIL: Dossier B shows %, expected 400,000', _rcvd_b;
  END IF;

  RAISE NOTICE 'ANTI-DOUBLE-COUNT PASS: Dossier A=%, Dossier B=% (correct)',
    _rcvd_a, _rcvd_b;

  -- Verify vw_daily_actual_receipts shows 1,000,000 (payment.amount)
  SELECT SUM(total_amount) INTO _total_in
    FROM vw_daily_actual_receipts
   WHERE organization_id = _org_id
     AND receipt_date = now()::date
     AND financial_account_id = _acct_id;

  IF _total_in < 1000000 THEN
    RAISE EXCEPTION 'DAILY RECEIPTS FAIL: expected >= 1,000,000 but got %', _total_in;
  END IF;

  RAISE NOTICE 'DAILY RECEIPTS PASS: vw_daily_actual_receipts total_amount=% (payment.amount basis)',
    _total_in;

  -- Verify vw_payment_reconciliation
  SELECT allocated_amount, unallocated_amount INTO _rcvd_a, _rcvd_b
    FROM vw_payment_reconciliation
   WHERE payment_id = _payment_id;

  IF _rcvd_a <> 1000000 THEN
    RAISE EXCEPTION 'RECONCILIATION FAIL: allocated_amount=%, expected 1,000,000', _rcvd_a;
  END IF;

  IF _rcvd_b <> 0 THEN
    RAISE EXCEPTION 'RECONCILIATION FAIL: unallocated_amount=%, expected 0', _rcvd_b;
  END IF;

  RAISE NOTICE 'RECONCILIATION PASS: allocated_amount=1,000,000, unallocated=0';

END $$;

SELECT 'Payment anti-double-count tests PASSED' AS result;
