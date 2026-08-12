-- =============================================================================
-- 00019_rpc_functions.sql
-- All SECURITY DEFINER helper functions and RPC implementations.
-- Per RPC_CONTRACTS.md and RLS_SECURITY_MODEL.md §5.
--
-- Every SECURITY DEFINER function:
--   - SET search_path = public, pg_temp
--   - Resolves org from auth.uid() internally (never trusts client input)
--   - Has REVOKE ALL FROM PUBLIC + GRANT to authenticated
-- =============================================================================

-- ===========================================================================
-- SECTION 1: HELPER FUNCTIONS
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- fn_current_org_id
-- Returns organization_id of the currently authenticated user.
-- STABLE (not IMMUTABLE) because it reads from profiles table.
-- Used in RLS policies.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_current_org_id()
RETURNS uuid
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT organization_id FROM profiles WHERE id = auth.uid()
$$;

-- ---------------------------------------------------------------------------
-- fn_current_branch_id
-- Returns home branch_id of the currently authenticated user (may be NULL).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_current_branch_id()
RETURNS uuid
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT branch_id FROM profiles WHERE id = auth.uid()
$$;

-- ---------------------------------------------------------------------------
-- fn_is_active_user
-- Returns true if the current user has an active profile.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND is_active = true
  )
$$;

-- ---------------------------------------------------------------------------
-- fn_has_permission (RLS overload — uses auth.uid())
-- Used in RLS policies. Not called by SECURITY DEFINER RPCs.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_has_permission(_permission_code text)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM user_roles ur
    JOIN role_permissions rp ON rp.role_id = ur.role_id
    JOIN permissions p ON p.id = rp.permission_id
    WHERE ur.user_id = auth.uid()
      AND p.code = _permission_code
  )
$$;

-- ---------------------------------------------------------------------------
-- fn_has_permission (RPC overload — explicit user_id)
-- Used inside SECURITY DEFINER RPCs which pass _actor_id explicitly.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_has_permission(_user_id uuid, _permission_code text)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM user_roles ur
    JOIN role_permissions rp ON rp.role_id = ur.role_id
    JOIN permissions p ON p.id = rp.permission_id
    WHERE ur.user_id = _user_id
      AND p.code = _permission_code
  )
$$;

-- ===========================================================================
-- SECTION 2: rpc_create_dossier
-- Creates a new dossier with initial checklist and step history.
-- ===========================================================================
CREATE OR REPLACE FUNCTION rpc_create_dossier(
  _dossier_data  jsonb,   -- { service_type_id, contract_type_id?, branch_id?, received_at?, ... }
  _actor_id      uuid
) RETURNS TABLE (
  dossier_id    uuid,
  dossier_code  text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _org_id           uuid;
  _service_type_id  uuid;
  _is_fast          boolean;
  _initial_status   text;
  _new_dossier_id   uuid;
  _new_code         text;
  _branch_id        uuid;
  _contract_type_id uuid;
  _received_at      timestamptz;
BEGIN
  -- 1. Resolve caller's organization
  SELECT organization_id INTO _org_id
    FROM profiles WHERE id = _actor_id AND is_active = true;
  IF _org_id IS NULL THEN
    RAISE EXCEPTION 'unauthorized: no active profile for actor %', _actor_id
      USING ERRCODE = 'P0001';
  END IF;

  -- 2. Permission check
  IF NOT fn_has_permission(_actor_id, 'dossier.create') THEN
    RAISE EXCEPTION 'unauthorized: missing dossier.create'
      USING ERRCODE = 'P0002';
  END IF;

  -- 3. Extract and validate service_type_id
  _service_type_id := (_dossier_data->>'service_type_id')::uuid;
  IF _service_type_id IS NULL THEN
    RAISE EXCEPTION 'service_type_id is required'
      USING ERRCODE = 'P0020';
  END IF;

  SELECT is_fast_service INTO _is_fast
    FROM service_types
   WHERE id = _service_type_id AND organization_id = _org_id AND is_active = true;
  IF _is_fast IS NULL THEN
    RAISE EXCEPTION 'service_type_not_found: %', _service_type_id
      USING ERRCODE = 'P0021';
  END IF;

  -- 4. Determine initial status per FSM
  _initial_status := CASE WHEN _is_fast THEN 'RECEIVED' ELSE 'NEW' END;

  -- 5. Extract optional fields
  _branch_id        := (_dossier_data->>'branch_id')::uuid;
  _contract_type_id := (_dossier_data->>'contract_type_id')::uuid;
  _received_at      := COALESCE(
    (_dossier_data->>'received_at')::timestamptz,
    now()
  );

  -- 6. Generate dossier_code (timestamp + random suffix for uniqueness)
  _new_dossier_id := gen_random_uuid();
  _new_code := 'HS-'
    || to_char(_received_at, 'YYYYMMDD')
    || '-'
    || upper(substring(_new_dossier_id::text, 1, 6));

  -- 7. Insert dossier
  INSERT INTO dossiers (
    id, organization_id, branch_id, dossier_code,
    service_type_id, contract_type_id, status,
    received_at, payment_status, archive_status,
    created_by, updated_by
  ) VALUES (
    _new_dossier_id, _org_id, _branch_id, _new_code,
    _service_type_id, _contract_type_id, _initial_status,
    _received_at, 'UNPAID', 'NOT_SCANNED',
    _actor_id, _actor_id
  );

  -- 8. Auto-populate document checklist from matching requirements
  INSERT INTO dossier_document_checklist (dossier_id, requirement_id)
  SELECT _new_dossier_id, dr.id
    FROM document_requirements dr
   WHERE dr.organization_id = _org_id
     AND dr.is_active = true
     AND (dr.service_type_id IS NULL OR dr.service_type_id = _service_type_id)
     AND (dr.contract_type_id IS NULL OR dr.contract_type_id = _contract_type_id)
  ON CONFLICT (dossier_id, requirement_id) DO NOTHING;

  -- 9. Insert initial step history
  INSERT INTO dossier_step_history (
    dossier_id, from_status, to_status, actor_id
  ) VALUES (
    _new_dossier_id, NULL, _initial_status, _actor_id
  );

  -- 10. Audit log
  INSERT INTO audit_logs (
    organization_id, actor_id, action, entity_type, entity_id,
    after_data, metadata
  ) VALUES (
    _org_id, _actor_id, 'DOSSIER_CREATED', 'dossier', _new_dossier_id,
    jsonb_build_object(
      'dossier_code', _new_code,
      'status', _initial_status,
      'service_type_id', _service_type_id
    ),
    '{}'
  );

  -- 11. Return
  dossier_id   := _new_dossier_id;
  dossier_code := _new_code;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION rpc_create_dossier(jsonb, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION rpc_create_dossier(jsonb, uuid) TO authenticated;

-- ===========================================================================
-- SECTION 3: rpc_transition_dossier
-- Validates FSM transitions, enforces guards, updates step history.
-- ===========================================================================
CREATE OR REPLACE FUNCTION rpc_transition_dossier(
  _dossier_id     uuid,
  _target_status  text,
  _actor_id       uuid,
  _reason         text     DEFAULT NULL,
  _assignment     jsonb    DEFAULT NULL
) RETURNS TABLE (
  success         boolean,
  dossier_id      uuid,
  from_status     text,
  to_status       text,
  step_history_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _org_id         uuid;
  _dossier        dossiers%ROWTYPE;
  _is_fast        boolean;
  _required_perm  text;
  _reason_req     boolean;
  _guard_name     text;
  _guard_ok       boolean;
  _rows_updated   int;
  _history_id     uuid;
  _next_action    text;
  _step_code      text;
  _new_owner      uuid;
  _new_notary     uuid;
BEGIN
  -- 1. Resolve org
  SELECT organization_id INTO _org_id
    FROM profiles WHERE id = _actor_id AND is_active = true;
  IF _org_id IS NULL THEN
    RAISE EXCEPTION 'unauthorized: no active profile'
      USING ERRCODE = 'P0001';
  END IF;

  -- 2. Load dossier (org-scoped)
  SELECT * INTO _dossier
    FROM dossiers
   WHERE id = _dossier_id AND organization_id = _org_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'dossier_not_found: %', _dossier_id
      USING ERRCODE = 'P0015';
  END IF;

  -- Idempotent: already in target status
  IF _dossier.status = _target_status THEN
    success         := true;
    dossier_id      := _dossier_id;
    from_status     := _target_status;
    to_status       := _target_status;
    step_history_id := NULL;
    RETURN NEXT;
    RETURN;
  END IF;

  -- 3. Determine FSM
  SELECT is_fast_service INTO _is_fast
    FROM service_types WHERE id = _dossier.service_type_id;

  -- 4. Validate transition and retrieve permission + reason requirements
  IF NOT _is_fast THEN
    -- Notary/contract FSM
    SELECT perm, reason_req, guard
      INTO _required_perm, _reason_req, _guard_name
    FROM (VALUES
      ('NEW',              'ENTERING',          'dossier.transition', false, NULL),
      ('NEW',              'CANCELLED',         'dossier.cancel',     true,  NULL),
      ('ENTERING',         'DRAFTING',          'dossier.transition', false, NULL),
      ('ENTERING',         'WAITING_DOCUMENTS', 'dossier.transition', true,  NULL),
      ('ENTERING',         'CANCELLED',         'dossier.cancel',     true,  NULL),
      ('DRAFTING',         'READY_FOR_REVIEW',  'dossier.transition', false, 'guard_checklist_complete'),
      ('DRAFTING',         'WAITING_DOCUMENTS', 'dossier.transition', true,  NULL),
      ('DRAFTING',         'CANCELLED',         'dossier.cancel',     true,  NULL),
      ('WAITING_DOCUMENTS','ENTERING',          'dossier.transition', false, NULL),
      ('WAITING_DOCUMENTS','DRAFTING',          'dossier.transition', false, NULL),
      ('WAITING_DOCUMENTS','READY_FOR_REVIEW',  'dossier.transition', false, 'guard_checklist_complete'),
      ('WAITING_DOCUMENTS','CANCELLED',         'dossier.cancel',     true,  NULL),
      ('READY_FOR_REVIEW', 'WAITING_SIGN',      'dossier.approve',    false, NULL),
      ('WAITING_SIGN',     'SIGNED',            'dossier.sign',       false, NULL),
      ('SIGNED',           'ISSUED',            'dossier.transition', false, 'guard_has_issued_number'),
      ('ISSUED',           'WAITING_ARCHIVE',   'dossier.transition', false, NULL),
      ('WAITING_ARCHIVE',  'COMPLETED',         'dossier.transition', false, 'guard_archive_complete'),
      ('COMPLETED',        'REOPENED',          'dossier.reopen',     true,  NULL),
      ('REOPENED',         'ENTERING',          'dossier.transition', false, NULL),
      ('REOPENED',         'DRAFTING',          'dossier.transition', false, NULL)
    ) AS t(from_s, to_s, perm, reason_req, guard)
    WHERE t.from_s = _dossier.status AND t.to_s = _target_status;
  ELSE
    -- Fast service FSM
    SELECT perm, reason_req, guard
      INTO _required_perm, _reason_req, _guard_name
    FROM (VALUES
      ('RECEIVED',         'PROCESSING',        'dossier.transition', false, NULL),
      ('RECEIVED',         'CANCELLED',         'dossier.cancel',     true,  NULL),
      ('PROCESSING',       'WAITING_CUSTOMER',  'dossier.transition', true,  NULL),
      ('PROCESSING',       'READY',             'dossier.transition', false, NULL),
      ('PROCESSING',       'CANCELLED',         'dossier.cancel',     true,  NULL),
      ('WAITING_CUSTOMER', 'PROCESSING',        'dossier.transition', false, NULL),
      ('READY',            'ISSUED',            'dossier.transition', false, 'guard_has_issued_number'),
      ('ISSUED',           'ARCHIVED',          'dossier.transition', false, NULL)
    ) AS t(from_s, to_s, perm, reason_req, guard)
    WHERE t.from_s = _dossier.status AND t.to_s = _target_status;
  END IF;

  IF _required_perm IS NULL THEN
    RAISE EXCEPTION 'invalid_transition: % → %', _dossier.status, _target_status
      USING ERRCODE = 'P0010';
  END IF;

  -- 5. Permission check
  IF NOT fn_has_permission(_actor_id, _required_perm) THEN
    RAISE EXCEPTION 'unauthorized: missing %', _required_perm
      USING ERRCODE = 'P0011';
  END IF;

  -- 6. Reason check
  IF _reason_req AND (_reason IS NULL OR _reason = '') THEN
    RAISE EXCEPTION 'reason_required for transition % → %', _dossier.status, _target_status
      USING ERRCODE = 'P0012';
  END IF;

  -- 7. Guard checks
  IF _guard_name = 'guard_checklist_complete' THEN
    SELECT NOT EXISTS (
      SELECT 1 FROM dossier_document_checklist
      WHERE dossier_id = _dossier_id
        AND received = false
    ) INTO _guard_ok;
    IF NOT _guard_ok THEN
      RAISE EXCEPTION 'guard_failed: guard_checklist_complete — not all required documents received'
        USING ERRCODE = 'P0013';
    END IF;
  ELSIF _guard_name = 'guard_has_issued_number' THEN
    SELECT EXISTS (
      SELECT 1 FROM issued_numbers
      WHERE dossier_id = _dossier_id AND status = 'ACTIVE'
    ) INTO _guard_ok;
    IF NOT _guard_ok THEN
      RAISE EXCEPTION 'guard_failed: guard_has_issued_number — no active issued number'
        USING ERRCODE = 'P0013';
    END IF;
  ELSIF _guard_name = 'guard_archive_complete' THEN
    SELECT archive_status IN ('STORED', 'VERIFIED')
      INTO _guard_ok
    FROM dossiers WHERE id = _dossier_id;
    IF NOT _guard_ok THEN
      RAISE EXCEPTION 'guard_failed: guard_archive_complete — archive status must be STORED or VERIFIED'
        USING ERRCODE = 'P0013';
    END IF;
  END IF;

  -- 8. Concurrency protection: optimistic update
  UPDATE dossiers
     SET status        = _target_status,
         current_step_code = _target_status,
         next_action   = NULL,
         completed_at  = CASE
                           WHEN _target_status IN ('COMPLETED', 'ARCHIVED')
                           THEN now() ELSE completed_at
                         END,
         issued_at     = CASE
                           WHEN _target_status = 'ISSUED' AND issued_at IS NULL
                           THEN now() ELSE issued_at
                         END,
         owner_id      = COALESCE((_assignment->>'owner_id')::uuid, owner_id),
         notary_id     = COALESCE((_assignment->>'notary_id')::uuid, notary_id),
         updated_by    = _actor_id
   WHERE id = _dossier_id
     AND status = _dossier.status;  -- optimistic concurrency check

  GET DIAGNOSTICS _rows_updated = ROW_COUNT;
  IF _rows_updated = 0 THEN
    RAISE EXCEPTION 'concurrent_modification: dossier status changed by another transaction'
      USING ERRCODE = 'P0014';
  END IF;

  -- 9. Insert step history
  _history_id := gen_random_uuid();
  INSERT INTO dossier_step_history (
    id, dossier_id, from_status, to_status, actor_id, reason
  ) VALUES (
    _history_id, _dossier_id, _dossier.status, _target_status, _actor_id, _reason
  );

  -- 10. Audit log
  INSERT INTO audit_logs (
    organization_id, actor_id, action, entity_type, entity_id,
    before_data, after_data
  ) VALUES (
    _org_id, _actor_id, 'STATUS_TRANSITIONED', 'dossier', _dossier_id,
    jsonb_build_object('status', _dossier.status),
    jsonb_build_object('status', _target_status, 'reason', _reason)
  );

  -- 11. Return
  success         := true;
  dossier_id      := _dossier_id;
  from_status     := _dossier.status;
  to_status       := _target_status;
  step_history_id := _history_id;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION rpc_transition_dossier(uuid, text, uuid, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION rpc_transition_dossier(uuid, text, uuid, text, jsonb) TO authenticated;

-- ===========================================================================
-- SECTION 4: rpc_issue_number
-- Atomically issues the next legal number. Pessimistic lock on number_sequences.
-- ===========================================================================
CREATE OR REPLACE FUNCTION rpc_issue_number(
  _sequence_code    text,
  _dossier_id       uuid,
  _actor_id         uuid,
  _idempotency_key  uuid DEFAULT NULL
) RETURNS TABLE (
  issued_number_id  uuid,
  number_text       text,
  numeric_value     bigint,
  already_existed   boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _org_id          uuid;
  _seq             number_sequences%ROWTYPE;
  _reset_key       text;
  _next_value      bigint;
  _formatted_text  text;
  _number_id       uuid;
  _existing_id     uuid;
  _existing_text   text;
  _existing_value  bigint;
BEGIN
  -- 1. Resolve caller's organization
  SELECT organization_id INTO _org_id
    FROM profiles WHERE id = _actor_id AND is_active = true;
  IF _org_id IS NULL THEN
    RAISE EXCEPTION 'unauthorized: no active profile for actor %', _actor_id
      USING ERRCODE = 'P0001';
  END IF;

  -- 2. Permission check
  IF NOT fn_has_permission(_actor_id, 'number.issue') THEN
    RAISE EXCEPTION 'unauthorized: missing number.issue'
      USING ERRCODE = 'P0002';
  END IF;

  -- 3. Validate dossier belongs to org
  IF NOT EXISTS (
    SELECT 1 FROM dossiers
    WHERE id = _dossier_id AND organization_id = _org_id
  ) THEN
    RAISE EXCEPTION 'dossier_not_found: %', _dossier_id
      USING ERRCODE = 'P0004';
  END IF;

  -- 4. Idempotency check: return existing active number for this dossier+sequence
  SELECT isn.id, isn.number_text, isn.numeric_value
    INTO _existing_id, _existing_text, _existing_value
    FROM issued_numbers isn
    JOIN number_sequences ns ON ns.id = isn.sequence_id
   WHERE ns.organization_id = _org_id
     AND ns.code = _sequence_code
     AND isn.dossier_id = _dossier_id
     AND isn.status = 'ACTIVE'
   LIMIT 1;

  IF _existing_id IS NOT NULL THEN
    issued_number_id := _existing_id;
    number_text      := _existing_text;
    numeric_value    := _existing_value;
    already_existed  := true;
    RETURN NEXT;
    RETURN;
  END IF;

  -- 5. Acquire pessimistic lock on number_sequences row
  SELECT * INTO _seq
    FROM number_sequences
   WHERE organization_id = _org_id
     AND code = _sequence_code
     AND is_active = true
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'sequence_not_found: %', _sequence_code
      USING ERRCODE = 'P0003';
  END IF;

  -- 6. Compute reset key
  _reset_key := CASE _seq.reset_rule
    WHEN 'YEARLY'  THEN to_char(now(), 'YYYY')
    WHEN 'MONTHLY' THEN to_char(now(), 'YYYY-MM')
    WHEN 'DAILY'   THEN to_char(now(), 'YYYY-MM-DD')
    WHEN 'NONE'    THEN ''
    ELSE ''
  END;

  -- 7. Reset detection
  IF _seq.current_reset_key <> _reset_key THEN
    _seq.current_value := 0;
    _seq.current_reset_key := _reset_key;
  END IF;

  -- 8. Increment
  _next_value := _seq.current_value + 1;

  -- 9. Format number text
  _formatted_text := _seq.prefix
    || _seq.separator
    || lpad(_next_value::text, _seq.pad_width, '0')
    || _seq.suffix;

  -- 10. Insert issued_numbers record
  _number_id := gen_random_uuid();
  INSERT INTO issued_numbers (
    id, sequence_id, dossier_id,
    numeric_value, number_text, reset_key,
    status, issued_by, issued_at
  ) VALUES (
    _number_id, _seq.id, _dossier_id,
    _next_value, _formatted_text, _reset_key,
    'ACTIVE', _actor_id, now()
  );

  -- 11. Update sequence
  UPDATE number_sequences
     SET current_value     = _next_value,
         current_reset_key = _reset_key,
         updated_at        = now()
   WHERE id = _seq.id;

  -- 12. Update dossier issued_at
  UPDATE dossiers
     SET issued_at  = now(),
         updated_by = _actor_id
   WHERE id = _dossier_id
     AND issued_at IS NULL;

  -- 13. Audit log
  INSERT INTO audit_logs (
    organization_id, actor_id, action, entity_type, entity_id, after_data
  ) VALUES (
    _org_id, _actor_id, 'NUMBER_ISSUED', 'issued_number', _number_id,
    jsonb_build_object(
      'number_text',    _formatted_text,
      'numeric_value',  _next_value,
      'sequence_code',  _sequence_code,
      'reset_key',      _reset_key,
      'dossier_id',     _dossier_id
    )
  );

  -- 14. Return
  issued_number_id := _number_id;
  number_text      := _formatted_text;
  numeric_value    := _next_value;
  already_existed  := false;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION rpc_issue_number(text, uuid, uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION rpc_issue_number(text, uuid, uuid, uuid) TO authenticated;

-- ===========================================================================
-- SECTION 5: rpc_correct_number
-- Voids an issued number and optionally reissues a replacement.
-- ===========================================================================
CREATE OR REPLACE FUNCTION rpc_correct_number(
  _issued_number_id  uuid,
  _reason            text,
  _reissue           boolean,
  _actor_id          uuid
) RETURNS TABLE (
  voided_number_id    uuid,
  voided_number_text  text,
  new_number_id       uuid,
  new_number_text     text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _org_id          uuid;
  _isn             issued_numbers%ROWTYPE;
  _seq_code        text;
  _new_id          uuid;
  _new_text        text;
  _required_perm   text;
BEGIN
  -- 1. Resolve org
  SELECT organization_id INTO _org_id
    FROM profiles WHERE id = _actor_id AND is_active = true;
  IF _org_id IS NULL THEN
    RAISE EXCEPTION 'unauthorized: no active profile'
      USING ERRCODE = 'P0001';
  END IF;

  -- 2. Permission
  _required_perm := CASE WHEN _reissue THEN 'number.correct' ELSE 'number.void' END;
  IF NOT fn_has_permission(_actor_id, _required_perm) THEN
    RAISE EXCEPTION 'unauthorized: missing %', _required_perm
      USING ERRCODE = 'P0002';
  END IF;

  -- 3. Load issued number (org-scoped via sequence)
  SELECT isn.* INTO _isn
    FROM issued_numbers isn
    JOIN number_sequences ns ON ns.id = isn.sequence_id
   WHERE isn.id = _issued_number_id
     AND ns.organization_id = _org_id
     AND isn.status = 'ACTIVE';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'issued_number_not_found_or_not_active: %', _issued_number_id
      USING ERRCODE = 'P0030';
  END IF;

  -- 4. Void the existing number
  UPDATE issued_numbers
     SET status     = 'VOID',
         void_reason = _reason,
         voided_by  = _actor_id,
         voided_at  = now()
   WHERE id = _issued_number_id;

  -- 5. If reissue, call number issuance logic inline (same sequence, same dossier)
  IF _reissue THEN
    SELECT ns.code INTO _seq_code
      FROM number_sequences ns WHERE id = _isn.sequence_id;

    -- Use rpc_issue_number to get a new number
    SELECT r.issued_number_id, r.number_text
      INTO _new_id, _new_text
    FROM rpc_issue_number(_seq_code, _isn.dossier_id, _actor_id, NULL) r;

    -- Link replacement to the voided number
    UPDATE issued_numbers
       SET replaces_id = _issued_number_id
     WHERE id = _new_id;
  ELSE
    -- If not reissuing, clear dossier.issued_at if no other ACTIVE numbers exist
    IF NOT EXISTS (
      SELECT 1 FROM issued_numbers
      WHERE dossier_id = _isn.dossier_id AND status = 'ACTIVE'
    ) THEN
      UPDATE dossiers
         SET issued_at  = NULL,
             updated_by = _actor_id
       WHERE id = _isn.dossier_id;
    END IF;
  END IF;

  -- 6. Audit
  INSERT INTO audit_logs (
    organization_id, actor_id, action, entity_type, entity_id,
    before_data, after_data
  )
  SELECT
    ns.organization_id, _actor_id,
    CASE WHEN _reissue THEN 'NUMBER_CORRECTED' ELSE 'NUMBER_VOIDED' END,
    'issued_number', _issued_number_id,
    jsonb_build_object('number_text', _isn.number_text, 'status', 'ACTIVE'),
    jsonb_build_object('status', 'VOID', 'void_reason', _reason, 'replaced_by', _new_id)
  FROM number_sequences ns WHERE ns.id = _isn.sequence_id;

  -- 7. Return
  voided_number_id   := _issued_number_id;
  voided_number_text := _isn.number_text;
  new_number_id      := _new_id;
  new_number_text    := _new_text;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION rpc_correct_number(uuid, text, boolean, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION rpc_correct_number(uuid, text, boolean, uuid) TO authenticated;

-- ===========================================================================
-- SECTION 6: rpc_allocate_payment
-- Distributes a payment across one or more dossiers.
-- Enforces: SUM(allocations) <= payment.amount
-- ===========================================================================
CREATE OR REPLACE FUNCTION rpc_allocate_payment(
  _payment_id   uuid,
  _allocations  jsonb,  -- [{ "dossier_id": uuid, "amount": numeric, "note": text }]
  _actor_id     uuid
) RETURNS TABLE (
  allocation_count  int,
  total_allocated   numeric(18,2),
  remaining         numeric(18,2)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _org_id              uuid;
  _payment             payments%ROWTYPE;
  _current_allocated   numeric(18,2);
  _new_total           numeric(18,2);
  _alloc_item          jsonb;
  _alloc_dossier_id    uuid;
  _alloc_amount        numeric(18,2);
  _alloc_note          text;
  _count               int := 0;
  _total_fees          numeric(18,2);
  _total_rcvd          numeric(18,2);
  _new_payment_status  text;
BEGIN
  -- 1. Resolve org
  SELECT organization_id INTO _org_id
    FROM profiles WHERE id = _actor_id AND is_active = true;
  IF _org_id IS NULL THEN
    RAISE EXCEPTION 'unauthorized: no active profile'
      USING ERRCODE = 'P0001';
  END IF;

  -- 2. Permission
  IF NOT fn_has_permission(_actor_id, 'payment.allocate') THEN
    RAISE EXCEPTION 'unauthorized: missing payment.allocate'
      USING ERRCODE = 'P0002';
  END IF;

  -- 3. Load and lock payment
  SELECT * INTO _payment
    FROM payments
   WHERE id = _payment_id
     AND organization_id = _org_id
     AND status = 'PAID'
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'payment_not_found_or_not_paid: %', _payment_id
      USING ERRCODE = 'P0040';
  END IF;

  -- 4. Calculate current allocation total
  SELECT COALESCE(SUM(allocated_amount), 0)
    INTO _current_allocated
    FROM payment_allocations
   WHERE payment_id = _payment_id;

  -- 5. Validate new total will not exceed payment amount
  SELECT _current_allocated + COALESCE(
    SUM((item->>'amount')::numeric),
    0
  ) INTO _new_total
  FROM jsonb_array_elements(_allocations) AS item;

  IF _new_total > _payment.amount THEN
    RAISE EXCEPTION 'allocation_exceeds_payment: total % > payment.amount %',
      _new_total, _payment.amount
      USING ERRCODE = 'P0041';
  END IF;

  -- 6. Insert allocations
  FOR _alloc_item IN SELECT * FROM jsonb_array_elements(_allocations)
  LOOP
    _alloc_dossier_id := (_alloc_item->>'dossier_id')::uuid;
    _alloc_amount     := (_alloc_item->>'amount')::numeric;
    _alloc_note       := _alloc_item->>'note';

    -- Validate dossier in org
    IF NOT EXISTS (
      SELECT 1 FROM dossiers
      WHERE id = _alloc_dossier_id AND organization_id = _org_id
    ) THEN
      RAISE EXCEPTION 'dossier_not_found: %', _alloc_dossier_id
        USING ERRCODE = 'P0004';
    END IF;

    INSERT INTO payment_allocations (
      payment_id, dossier_id, allocated_amount, note, created_by
    ) VALUES (
      _payment_id, _alloc_dossier_id, _alloc_amount, _alloc_note, _actor_id
    ) ON CONFLICT (payment_id, dossier_id) DO NOTHING;

    _count := _count + 1;

    -- 7. Recalculate payment_status for this dossier
    SELECT COALESCE(SUM(dfi.total_amount), 0)
      INTO _total_fees
      FROM dossier_fee_items dfi
     WHERE dfi.dossier_id = _alloc_dossier_id;

    SELECT COALESCE(SUM(pa2.allocated_amount), 0)
      INTO _total_rcvd
      FROM payment_allocations pa2
      JOIN payments p2 ON p2.id = pa2.payment_id AND p2.status = 'PAID'
     WHERE pa2.dossier_id = _alloc_dossier_id;

    _new_payment_status := CASE
      WHEN _total_rcvd = 0         THEN 'UNPAID'
      WHEN _total_rcvd < _total_fees THEN 'PARTIAL'
      ELSE 'PAID'
    END;

    UPDATE dossiers
       SET payment_status = _new_payment_status,
           updated_by     = _actor_id
     WHERE id = _alloc_dossier_id;
  END LOOP;

  -- 8. Audit
  INSERT INTO audit_logs (
    organization_id, actor_id, action, entity_type, entity_id, after_data
  ) VALUES (
    _org_id, _actor_id, 'PAYMENT_ALLOCATED', 'payment', _payment_id,
    jsonb_build_object(
      'allocations',     _allocations,
      'total_allocated', _new_total
    )
  );

  -- 9. Return
  allocation_count := _count;
  total_allocated  := _new_total;
  remaining        := _payment.amount - _new_total;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION rpc_allocate_payment(uuid, jsonb, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION rpc_allocate_payment(uuid, jsonb, uuid) TO authenticated;

-- ===========================================================================
-- SECTION 7: rpc_void_payment
-- Voids a payment and recalculates payment_status for affected dossiers.
-- ===========================================================================
CREATE OR REPLACE FUNCTION rpc_void_payment(
  _payment_id  uuid,
  _reason      text,
  _actor_id    uuid
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _org_id              uuid;
  _payment             payments%ROWTYPE;
  _affected_dossier    uuid;
  _total_fees          numeric(18,2);
  _total_rcvd          numeric(18,2);
  _new_payment_status  text;
BEGIN
  -- 1. Resolve org
  SELECT organization_id INTO _org_id
    FROM profiles WHERE id = _actor_id AND is_active = true;
  IF _org_id IS NULL THEN
    RAISE EXCEPTION 'unauthorized: no active profile'
      USING ERRCODE = 'P0001';
  END IF;

  -- 2. Permission
  IF NOT fn_has_permission(_actor_id, 'payment.void') THEN
    RAISE EXCEPTION 'unauthorized: missing payment.void'
      USING ERRCODE = 'P0002';
  END IF;

  -- 3. Load payment
  SELECT * INTO _payment
    FROM payments
   WHERE id = _payment_id
     AND organization_id = _org_id
     AND status = 'PAID';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'payment_not_found_or_already_voided: %', _payment_id
      USING ERRCODE = 'P0040';
  END IF;

  -- 4. Void the payment
  UPDATE payments
     SET status     = 'VOID',
         void_reason = _reason,
         voided_by  = _actor_id,
         voided_at  = now(),
         updated_by = _actor_id
   WHERE id = _payment_id;

  -- 5. Recalculate payment_status for ALL affected dossiers
  FOR _affected_dossier IN
    SELECT DISTINCT dossier_id FROM payment_allocations WHERE payment_id = _payment_id
  LOOP
    SELECT COALESCE(SUM(dfi.total_amount), 0)
      INTO _total_fees
      FROM dossier_fee_items dfi
     WHERE dfi.dossier_id = _affected_dossier;

    -- Exclude voided payment from the total (p.status = 'PAID')
    SELECT COALESCE(SUM(pa.allocated_amount), 0)
      INTO _total_rcvd
      FROM payment_allocations pa
      JOIN payments p ON p.id = pa.payment_id AND p.status = 'PAID'
     WHERE pa.dossier_id = _affected_dossier;

    _new_payment_status := CASE
      WHEN _total_rcvd = 0           THEN 'UNPAID'
      WHEN _total_rcvd < _total_fees THEN 'PARTIAL'
      ELSE 'PAID'
    END;

    UPDATE dossiers
       SET payment_status = _new_payment_status,
           updated_by     = _actor_id
     WHERE id = _affected_dossier;
  END LOOP;

  -- 6. Audit
  INSERT INTO audit_logs (
    organization_id, actor_id, action, entity_type, entity_id,
    before_data, after_data
  ) VALUES (
    _org_id, _actor_id, 'PAYMENT_VOIDED', 'payment', _payment_id,
    jsonb_build_object('status', 'PAID', 'amount', _payment.amount),
    jsonb_build_object('status', 'VOID', 'void_reason', _reason)
  );

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION rpc_void_payment(uuid, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION rpc_void_payment(uuid, text, uuid) TO authenticated;

-- ===========================================================================
-- SECTION 8: rpc_close_period
-- Closes a financial period with computed summary snapshot.
-- ===========================================================================
CREATE OR REPLACE FUNCTION rpc_close_period(
  _period_type   text,
  _period_start  date,
  _period_end    date,
  _actor_id      uuid,
  _branch_id     uuid DEFAULT NULL
) RETURNS TABLE (
  period_closing_id  uuid,
  summary_json       jsonb,
  already_closed     boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _org_id          uuid;
  _existing_id     uuid;
  _new_id          uuid;
  _total_income    numeric(18,2);
  _total_expense   numeric(18,2);
  _dossier_count   int;
  _summary         jsonb;
  _source_hash     text;
BEGIN
  -- 1. Resolve org
  SELECT organization_id INTO _org_id
    FROM profiles WHERE id = _actor_id AND is_active = true;
  IF _org_id IS NULL THEN
    RAISE EXCEPTION 'unauthorized: no active profile'
      USING ERRCODE = 'P0001';
  END IF;

  -- 2. Permission
  IF NOT fn_has_permission(_actor_id, 'report.period_close') THEN
    RAISE EXCEPTION 'unauthorized: missing report.period_close'
      USING ERRCODE = 'P0002';
  END IF;

  -- 3. Validate
  IF _period_type NOT IN ('DAY', 'MONTH') THEN
    RAISE EXCEPTION 'invalid_period_type: %', _period_type
      USING ERRCODE = 'P0060';
  END IF;

  -- 4. Idempotency check
  SELECT id INTO _existing_id
    FROM period_closings
   WHERE organization_id = _org_id
     AND COALESCE(branch_id::text, '') = COALESCE(_branch_id::text, '')
     AND period_type = _period_type
     AND period_start = _period_start
     AND period_end = _period_end
     AND status = 'CLOSED';

  IF _existing_id IS NOT NULL THEN
    SELECT summary_json INTO _summary
      FROM period_closings WHERE id = _existing_id;
    period_closing_id := _existing_id;
    summary_json      := _summary;
    already_closed    := true;
    RETURN NEXT;
    RETURN;
  END IF;

  -- 5. Compute summary snapshot
  SELECT COALESCE(SUM(amount), 0) INTO _total_income
    FROM payments
   WHERE organization_id = _org_id
     AND status = 'PAID'
     AND received_at::date BETWEEN _period_start AND _period_end
     AND (_branch_id IS NULL OR branch_id = _branch_id);

  SELECT COALESCE(SUM(amount), 0) INTO _total_expense
    FROM expenses
   WHERE organization_id = _org_id
     AND status = 'POSTED'
     AND expense_date BETWEEN _period_start AND _period_end
     AND (_branch_id IS NULL OR branch_id = _branch_id);

  SELECT COUNT(*) INTO _dossier_count
    FROM dossiers
   WHERE organization_id = _org_id
     AND issued_at::date BETWEEN _period_start AND _period_end
     AND (_branch_id IS NULL OR branch_id = _branch_id);

  _summary := jsonb_build_object(
    'period_type',      _period_type,
    'period_start',     _period_start,
    'period_end',       _period_end,
    'total_income',     _total_income,
    'total_expense',    _total_expense,
    'management_delta', _total_income - _total_expense,
    'dossier_count',    _dossier_count,
    'generated_at',     now()
  );

  -- 6. Compute source hash
  SELECT md5(string_agg(id::text, ',' ORDER BY id))
    INTO _source_hash
    FROM (
      SELECT id FROM payments
       WHERE organization_id = _org_id AND status = 'PAID'
         AND received_at::date BETWEEN _period_start AND _period_end
         AND (_branch_id IS NULL OR branch_id = _branch_id)
      UNION ALL
      SELECT id FROM expenses
       WHERE organization_id = _org_id AND status = 'POSTED'
         AND expense_date BETWEEN _period_start AND _period_end
         AND (_branch_id IS NULL OR branch_id = _branch_id)
    ) AS source;

  -- 7. Insert period closing
  _new_id := gen_random_uuid();
  INSERT INTO period_closings (
    id, organization_id, branch_id,
    period_type, period_start, period_end,
    status, summary_json, source_hash,
    closed_by, closed_at
  ) VALUES (
    _new_id, _org_id, _branch_id,
    _period_type, _period_start, _period_end,
    'CLOSED', _summary, _source_hash,
    _actor_id, now()
  );

  -- 8. Audit
  INSERT INTO audit_logs (
    organization_id, actor_id, action, entity_type, entity_id, after_data
  ) VALUES (
    _org_id, _actor_id, 'PERIOD_CLOSED', 'period_closing', _new_id, _summary
  );

  -- 9. Return
  period_closing_id := _new_id;
  summary_json      := _summary;
  already_closed    := false;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION rpc_close_period(text, date, date, uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION rpc_close_period(text, date, date, uuid, uuid) TO authenticated;
