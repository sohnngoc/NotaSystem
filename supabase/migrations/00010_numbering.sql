-- =============================================================================
-- 00010_numbering.sql
-- Legal number sequences and issued number records.
-- CRITICAL: current_value is ONLY modified inside rpc_issue_number()
--           using SELECT FOR UPDATE pessimistic locking.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- number_sequences
-- Configuration for each legal number register.
-- All format parameters (prefix, suffix, pad_width, separator, reset_rule)
-- are configurable. Exact formats are UNCONFIRMED (OQ-001).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS number_sequences (
  id                   uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id      uuid        NOT NULL,
  branch_id            uuid,
  code                 text        NOT NULL,
  name                 text        NOT NULL,
  prefix               text        NOT NULL DEFAULT '',
  suffix               text        NOT NULL DEFAULT '',
  pad_width            int         NOT NULL DEFAULT 6,
  separator            text        NOT NULL DEFAULT '',
  reset_rule           text        NOT NULL DEFAULT 'YEARLY',
  current_value        bigint      NOT NULL DEFAULT 0,
  current_reset_key    text        NOT NULL DEFAULT '',
  scope                jsonb       NOT NULL DEFAULT '{}',
  is_active            boolean     NOT NULL DEFAULT true,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_number_sequences PRIMARY KEY (id),
  CONSTRAINT fk_number_sequences_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_number_sequences_branch FOREIGN KEY (branch_id)
    REFERENCES branches(id) ON DELETE RESTRICT,
  CONSTRAINT chk_number_sequences_reset_rule CHECK (
    reset_rule IN ('YEARLY', 'MONTHLY', 'DAILY', 'NONE')
  ),
  CONSTRAINT chk_number_sequences_pad_width CHECK (pad_width > 0)
);

COMMENT ON TABLE number_sequences
  IS 'Legal number register configuration. All format params configurable (OQ-001). current_value modified ONLY by rpc_issue_number() under SELECT FOR UPDATE.';

-- UNIQUE index using COALESCE to handle NULL branch_id in unique constraint.
-- NULL branch_id = org-wide sequence.
CREATE UNIQUE INDEX IF NOT EXISTS uq_number_sequences_org_branch_code
  ON number_sequences (organization_id, COALESCE(branch_id, '00000000-0000-0000-0000-000000000000'), code);

CREATE TRIGGER trg_number_sequences_updated_at
  BEFORE UPDATE ON number_sequences
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- issued_numbers
-- Immutable record of every number ever issued.
-- NEVER hard-delete. Status → VOID with reason.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS issued_numbers (
  id              uuid        NOT NULL DEFAULT gen_random_uuid(),
  sequence_id     uuid        NOT NULL,
  dossier_id      uuid        NOT NULL,
  numeric_value   bigint      NOT NULL,
  number_text     text        NOT NULL,
  reset_key       text        NOT NULL,
  status          text        NOT NULL DEFAULT 'ACTIVE',
  issued_by       uuid        NOT NULL,
  issued_at       timestamptz NOT NULL DEFAULT now(),
  void_reason     text,
  voided_by       uuid,
  voided_at       timestamptz,
  replaces_id     uuid,

  CONSTRAINT pk_issued_numbers PRIMARY KEY (id),
  CONSTRAINT fk_issued_numbers_sequence FOREIGN KEY (sequence_id)
    REFERENCES number_sequences(id) ON DELETE RESTRICT,
  CONSTRAINT fk_issued_numbers_dossier FOREIGN KEY (dossier_id)
    REFERENCES dossiers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_issued_numbers_issued_by FOREIGN KEY (issued_by)
    REFERENCES profiles(id) ON DELETE RESTRICT,
  CONSTRAINT fk_issued_numbers_voided_by FOREIGN KEY (voided_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_issued_numbers_replaces FOREIGN KEY (replaces_id)
    REFERENCES issued_numbers(id) ON DELETE RESTRICT,

  -- No duplicate counter values within a sequence + reset period
  CONSTRAINT uq_issued_numbers_sequence_value_period
    UNIQUE (sequence_id, numeric_value, reset_key),

  -- No duplicate formatted number text within a sequence
  CONSTRAINT uq_issued_numbers_sequence_text
    UNIQUE (sequence_id, number_text),

  CONSTRAINT chk_issued_numbers_status CHECK (
    status IN ('ACTIVE', 'VOID')
  ),

  -- void_reason is required when status = VOID
  CONSTRAINT chk_issued_numbers_void_reason CHECK (
    status <> 'VOID' OR void_reason IS NOT NULL
  )
);

COMMENT ON TABLE issued_numbers
  IS 'Immutable record of every issued legal number. NEVER hard-delete. Status → VOID with reason.';

CREATE INDEX IF NOT EXISTS idx_issued_numbers_dossier_id
  ON issued_numbers (dossier_id);

CREATE INDEX IF NOT EXISTS idx_issued_numbers_sequence_issued_at
  ON issued_numbers (sequence_id, issued_at);

-- Needed for report view join (vw_transaction_register, vw_legal_register)
CREATE INDEX IF NOT EXISTS idx_issued_numbers_dossier_status
  ON issued_numbers (dossier_id, status);
