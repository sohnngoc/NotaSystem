-- =============================================================================
-- 00024_workflow_tasks_next_action.sql
-- Pre-flight correction for Phase 1:
--   1. Replaces rpc_transition_dossier() to populate next_action with
--      SEMANTIC ACTION CODES (not Vietnamese text — UI owns presentation).
--   2. Adds atomic workflow-task lifecycle inside the RPC transaction:
--      - Auto-closes tasks matching a workflow-generated title pattern
--      - Auto-creates the next workflow task for each transition
--      This satisfies the atomicity requirement: status transition, step
--      history, task close, task create, and audit all occur in ONE transaction.
--
-- SEMANTIC ACTION CODES (stored in next_action column):
--   ENTER_DOSSIER_INFORMATION
--   PREPARE_DRAFT
--   REQUEST_MISSING_DOCUMENTS
--   SUBMIT_FOR_REVIEW
--   PREPARE_FOR_SIGNING
--   CONFIRM_SIGNING
--   ISSUE_LEGAL_NUMBER
--   COLLECT_FEE_RETURN_DOSSIER
--   PREPARE_ARCHIVE
--   COMPLETE_ARCHIVE
--   PROCESS_CERTIFICATION
--   PROCESS_CERTIFIED_COPY
--   PROCESS_TRANSLATION
--   CONTACT_CUSTOMER
--   ISSUE_AND_RETURN
--   ARCHIVE_RECORD
--   REVIEW_REOPENED_DOSSIER
--   (NULL = terminal state)
--
-- Task title constants (stored in tasks.title):
--   These are Vietnamese task titles as they appear to staff. The task title
--   is user-visible; the action code is system-level. Both are kept here as
--   DB constants so the app layer never has to invent them.
--
-- Forward-only. Safe for PRIMARY database.
-- =============================================================================

-- ===========================================================================
-- SECTION 1: Helper function for workflow-task title lookup
-- Maps (from_status, to_status, is_fast_service) → task management instructions
-- Returns: (close_title_prefix text, create_title text)
-- ===========================================================================
CREATE OR REPLACE FUNCTION fn_workflow_task_titles(
  _from_status  text,
  _to_status    text,
  _is_fast      boolean,
  _extra_label  text DEFAULT NULL  -- used for WAITING_DOCUMENTS reason
) RETURNS TABLE (
  close_title_prefix text,    -- LIKE pattern for task to close (NULL = close none)
  create_title       text     -- title for task to create (NULL = create none)
)
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT
    close_p,
    CASE
      WHEN create_t IS NOT NULL AND _extra_label IS NOT NULL
        THEN create_t || ': ' || _extra_label
      ELSE create_t
    END
  FROM (
    SELECT t.close_p, t.create_t
    FROM (VALUES
      -- ─── Notary/contract FSM task lifecycle ───────────────────────────────
      -- from              to                       close_prefix              create_title
      ('NEW',              'ENTERING',          NULL,                         'Nhập thông tin hồ sơ'),
      ('NEW',              'CANCELLED',         'Nhập thông tin hồ sơ',       NULL),
      ('ENTERING',         'DRAFTING',          'Nhập thông tin hồ sơ',       'Soạn thảo hợp đồng'),
      ('ENTERING',         'WAITING_DOCUMENTS', NULL,                         'Bổ sung giấy tờ'),
      ('ENTERING',         'CANCELLED',         NULL,                         NULL),
      ('DRAFTING',         'READY_FOR_REVIEW',  'Soạn thảo hợp đồng',        'Duyệt hồ sơ'),
      ('DRAFTING',         'WAITING_DOCUMENTS', NULL,                         'Bổ sung giấy tờ'),
      ('DRAFTING',         'CANCELLED',         NULL,                         NULL),
      ('WAITING_DOCUMENTS','ENTERING',          'Bổ sung giấy tờ',            'Nhập thông tin hồ sơ'),
      ('WAITING_DOCUMENTS','DRAFTING',          'Bổ sung giấy tờ',            'Soạn thảo hợp đồng'),
      ('WAITING_DOCUMENTS','READY_FOR_REVIEW',  'Bổ sung giấy tờ',            'Duyệt hồ sơ'),
      ('WAITING_DOCUMENTS','CANCELLED',         'Bổ sung giấy tờ',            NULL),
      ('READY_FOR_REVIEW', 'WAITING_SIGN',      'Duyệt hồ sơ',                'Mời ký hồ sơ'),
      ('WAITING_SIGN',     'SIGNED',            'Mời ký hồ sơ',               'Cấp số công chứng'),
      ('SIGNED',           'ISSUED',            'Cấp số công chứng',          'Thu phí và trả hồ sơ'),
      ('ISSUED',           'WAITING_ARCHIVE',   'Thu phí và trả hồ sơ',       'Scan và lưu trữ hồ sơ'),
      ('WAITING_ARCHIVE',  'COMPLETED',         'Scan và lưu trữ hồ sơ',      NULL),
      ('COMPLETED',        'REOPENED',          NULL,                         'Xử lý lại hồ sơ'),
      ('REOPENED',         'ENTERING',          'Xử lý lại hồ sơ',            'Nhập thông tin hồ sơ'),
      ('REOPENED',         'DRAFTING',          'Xử lý lại hồ sơ',            'Soạn thảo hợp đồng'),
      -- ─── Fast service FSM task lifecycle ─────────────────────────────────
      ('RECEIVED',         'PROCESSING',        NULL,                         'Xử lý dịch vụ'),
      ('RECEIVED',         'CANCELLED',         'Xử lý dịch vụ',              NULL),
      ('PROCESSING',       'WAITING_CUSTOMER',  NULL,                         'Liên hệ khách hàng'),
      ('PROCESSING',       'READY',             'Xử lý dịch vụ',              'Cấp số và trả khách'),
      ('PROCESSING',       'CANCELLED',         NULL,                         NULL),
      ('WAITING_CUSTOMER', 'PROCESSING',        'Liên hệ khách hàng',         'Xử lý dịch vụ'),
      ('READY',            'ISSUED',            'Cấp số và trả khách',         NULL),
      ('ISSUED',           'ARCHIVED',          NULL,                         NULL)
    ) AS t(from_s, to_s, close_p, create_t)
    WHERE t.from_s = _from_status AND t.to_s = _to_status
  ) sub
$$;

-- ===========================================================================
-- SECTION 2: next_action semantic code mapping
-- Maps target_status → semantic action code string
-- ===========================================================================
CREATE OR REPLACE FUNCTION fn_next_action_code(_status text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE _status
    -- Notary FSM
    WHEN 'NEW'               THEN 'ENTER_DOSSIER_INFORMATION'
    WHEN 'ENTERING'          THEN 'ENTER_DOSSIER_INFORMATION'
    WHEN 'DRAFTING'          THEN 'PREPARE_DRAFT'
    WHEN 'WAITING_DOCUMENTS' THEN 'REQUEST_MISSING_DOCUMENTS'
    WHEN 'READY_FOR_REVIEW'  THEN 'SUBMIT_FOR_REVIEW'
    WHEN 'WAITING_SIGN'      THEN 'PREPARE_FOR_SIGNING'
    WHEN 'SIGNED'            THEN 'ISSUE_LEGAL_NUMBER'
    WHEN 'ISSUED'            THEN 'COLLECT_FEE_RETURN_DOSSIER'
    WHEN 'WAITING_ARCHIVE'   THEN 'PREPARE_ARCHIVE'
    WHEN 'COMPLETED'         THEN NULL
    WHEN 'CANCELLED'         THEN NULL
    WHEN 'REOPENED'          THEN 'REVIEW_REOPENED_DOSSIER'
    -- Fast service FSM
    WHEN 'RECEIVED'          THEN 'ENTER_DOSSIER_INFORMATION'
    WHEN 'PROCESSING'        THEN 'PROCESS_CERTIFICATION'
    WHEN 'WAITING_CUSTOMER'  THEN 'CONTACT_CUSTOMER'
    WHEN 'READY'             THEN 'ISSUE_AND_RETURN'
    WHEN 'ARCHIVED'          THEN NULL
    ELSE NULL
  END
$$;

-- ===========================================================================
-- SECTION 3: Replace rpc_transition_dossier with atomic task lifecycle
-- All changes relative to previous version:
--   - next_action populated with semantic code via fn_next_action_code()
--   - Atomic task auto-closure of workflow tasks (title LIKE prefix)
--   - Atomic task auto-creation of next workflow task
--   - CANCELLED transition closes ALL open/in-progress tasks
--   - COMPLETED/ARCHIVED terminal states close ALL remaining tasks
--   - Duplicate prevention: skip create if open workflow task already exists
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
  _org_id          uuid;
  _dossier         dossiers%ROWTYPE;
  _is_fast         boolean;
  _required_perm   text;
  _reason_req      boolean;
  _guard_name      text;
  _guard_ok        boolean;
  _rows_updated    int;
  _history_id      uuid;
  _close_prefix    text;
  _create_title    text;
  _task_reason     text;
  _new_owner       uuid;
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

  -- 8. Concurrency protection: optimistic update with next_action semantic code
  _new_owner := COALESCE((_assignment->>'owner_id')::uuid, _dossier.owner_id);

  UPDATE dossiers
     SET status            = _target_status,
         current_step_code = _target_status,
         next_action       = fn_next_action_code(_target_status),
         completed_at      = CASE
                               WHEN _target_status IN ('COMPLETED', 'ARCHIVED')
                               THEN now() ELSE completed_at
                             END,
         issued_at         = CASE
                               WHEN _target_status = 'ISSUED' AND issued_at IS NULL
                               THEN now() ELSE issued_at
                             END,
         owner_id          = COALESCE((_assignment->>'owner_id')::uuid, owner_id),
         notary_id         = COALESCE((_assignment->>'notary_id')::uuid, notary_id),
         updated_by        = _actor_id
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

  -- 10. Atomic task lifecycle
  -- 10a. Get task close/create titles for this transition
  SELECT wt.close_title_prefix, wt.create_title
    INTO _close_prefix, _create_title
  FROM fn_workflow_task_titles(
    _dossier.status,
    _target_status,
    _is_fast,
    _reason  -- used for WAITING_DOCUMENTS/WAITING_CUSTOMER reason suffix
  ) wt;

  -- 10b. Terminal states: close ALL open tasks
  IF _target_status IN ('CANCELLED', 'COMPLETED', 'ARCHIVED') THEN
    UPDATE tasks
       SET status       = CASE WHEN _target_status = 'CANCELLED' THEN 'CANCELLED' ELSE 'DONE' END,
           completed_at = now(),
           updated_at   = now()
     WHERE dossier_id = _dossier_id
       AND status IN ('OPEN', 'IN_PROGRESS');
  ELSIF _close_prefix IS NOT NULL THEN
    -- 10c. Non-terminal: close matching workflow task (LIKE prefix)
    UPDATE tasks
       SET status       = 'DONE',
           completed_at = now(),
           updated_at   = now()
     WHERE dossier_id = _dossier_id
       AND status IN ('OPEN', 'IN_PROGRESS')
       AND title LIKE _close_prefix || '%'
       AND created_by IS NULL;  -- only auto-close workflow-generated tasks (created_by NULL = system)
  END IF;

  -- 10d. Create next workflow task (unless terminal or already exists)
  IF _create_title IS NOT NULL
     AND _target_status NOT IN ('CANCELLED', 'COMPLETED', 'ARCHIVED')
  THEN
    -- Duplicate prevention: only create if no open task with this title prefix exists
    IF NOT EXISTS (
      SELECT 1 FROM tasks
      WHERE dossier_id = _dossier_id
        AND title LIKE _create_title || '%'
        AND status IN ('OPEN', 'IN_PROGRESS')
    ) THEN
      INSERT INTO tasks (
        dossier_id, title, owner_id, status, created_by
      ) VALUES (
        _dossier_id,
        _create_title,
        _new_owner,
        'OPEN',
        NULL  -- NULL = workflow-generated (distinguishes from manual tasks)
      );
    END IF;
  END IF;

  -- 11. Audit log
  INSERT INTO audit_logs (
    organization_id, actor_id, action, entity_type, entity_id,
    before_data, after_data
  ) VALUES (
    _org_id, _actor_id, 'STATUS_TRANSITIONED', 'dossier', _dossier_id,
    jsonb_build_object('status', _dossier.status),
    jsonb_build_object('status', _target_status, 'reason', _reason, 'next_action', fn_next_action_code(_target_status))
  );

  -- 12. Return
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

-- Grant helper functions
REVOKE ALL ON FUNCTION fn_workflow_task_titles(text, text, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION fn_workflow_task_titles(text, text, boolean, text) TO authenticated;

REVOKE ALL ON FUNCTION fn_next_action_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION fn_next_action_code(text) TO authenticated;

-- ===========================================================================
-- SECTION 4: Populate next_action for all existing dossiers that have NULL
-- This is a one-time data fix for dossiers created before this migration.
-- Safe: only touches next_action column, no status change.
-- ===========================================================================
UPDATE dossiers
   SET next_action = fn_next_action_code(status)
 WHERE next_action IS NULL
   AND status NOT IN ('COMPLETED', 'CANCELLED', 'ARCHIVED');

-- ===========================================================================
-- COMMENT ON COLUMN: document the semantic codes
-- ===========================================================================
COMMENT ON COLUMN dossiers.next_action IS
  'Semantic action code for the next step. UI maps to Vietnamese. '
  'Set by fn_next_action_code(). NULL = terminal state. '
  'Valid codes: ENTER_DOSSIER_INFORMATION, PREPARE_DRAFT, '
  'REQUEST_MISSING_DOCUMENTS, SUBMIT_FOR_REVIEW, PREPARE_FOR_SIGNING, '
  'CONFIRM_SIGNING, ISSUE_LEGAL_NUMBER, COLLECT_FEE_RETURN_DOSSIER, '
  'PREPARE_ARCHIVE, COMPLETE_ARCHIVE, PROCESS_CERTIFICATION, '
  'CONTACT_CUSTOMER, ISSUE_AND_RETURN, ARCHIVE_RECORD, '
  'REVIEW_REOPENED_DOSSIER.';
