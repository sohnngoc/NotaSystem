-- =============================================================================
-- 00008_dossiers_workflow.sql
-- Core dossier table plus all workflow-related child tables.
-- NOTE: No verification_mark field (OQ-005 UNRESOLVED).
-- NOTE: Status FSM validated by fn_validate_dossier_status() trigger,
--       NOT by a CHECK constraint referencing service_types (unsupported in PG).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- dossiers
-- Central business record. Every notary transaction is a dossier.
-- Deletion: FORBIDDEN after number issuance. Status → CANCELLED with reason.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dossiers (
  id                uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id   uuid        NOT NULL,
  branch_id         uuid,
  dossier_code      text        NOT NULL,
  service_type_id   uuid        NOT NULL,
  contract_type_id  uuid,
  status            text        NOT NULL,
  current_step_code text,
  next_action       text,
  owner_id          uuid,
  notary_id         uuid,
  received_at       timestamptz NOT NULL DEFAULT now(),
  due_at            timestamptz,
  issued_at         timestamptz,
  completed_at      timestamptz,
  payment_status    text        NOT NULL DEFAULT 'UNPAID',
  archive_status    text        NOT NULL DEFAULT 'NOT_SCANNED',
  report_note       text,
  created_by        uuid,
  updated_by        uuid,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_dossiers PRIMARY KEY (id),
  CONSTRAINT fk_dossiers_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dossiers_branch FOREIGN KEY (branch_id)
    REFERENCES branches(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dossiers_service_type FOREIGN KEY (service_type_id)
    REFERENCES service_types(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dossiers_contract_type FOREIGN KEY (contract_type_id)
    REFERENCES contract_types(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dossiers_owner FOREIGN KEY (owner_id)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_dossiers_notary FOREIGN KEY (notary_id)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_dossiers_created_by FOREIGN KEY (created_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_dossiers_updated_by FOREIGN KEY (updated_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT uq_dossiers_org_code UNIQUE (organization_id, dossier_code),

  -- Valid statuses: union of both FSMs. FSM separation enforced by trigger.
  CONSTRAINT chk_dossiers_status CHECK (
    status IN (
      -- Notary/contract FSM
      'NEW', 'ENTERING', 'DRAFTING', 'WAITING_DOCUMENTS',
      'READY_FOR_REVIEW', 'WAITING_SIGN', 'SIGNED',
      'ISSUED', 'WAITING_ARCHIVE', 'COMPLETED',
      'CANCELLED', 'REOPENED',
      -- Fast service FSM
      'RECEIVED', 'PROCESSING', 'WAITING_CUSTOMER',
      'READY', 'ARCHIVED'
      -- NOTE: 'ISSUED' appears in both FSMs and is correctly listed once
    )
  ),

  CONSTRAINT chk_dossiers_payment_status CHECK (
    payment_status IN ('UNPAID', 'PARTIAL', 'PAID', 'VOID')
  ),

  CONSTRAINT chk_dossiers_archive_status CHECK (
    archive_status IN ('NOT_SCANNED', 'SCANNED', 'ATTACHED', 'STORED', 'VERIFIED')
  )
);

COMMENT ON TABLE dossiers
  IS 'Central dossier record. status FSM enforced by fn_validate_dossier_status() trigger. No verification_mark (OQ-005).';

-- Indexes per DATABASE_SCHEMA_CATALOG.md §4.1
CREATE INDEX IF NOT EXISTS idx_dossiers_org_branch_status
  ON dossiers (organization_id, branch_id, status);

CREATE INDEX IF NOT EXISTS idx_dossiers_owner_status
  ON dossiers (owner_id, status);

CREATE INDEX IF NOT EXISTS idx_dossiers_notary_status
  ON dossiers (notary_id, status);

CREATE INDEX IF NOT EXISTS idx_dossiers_received_at
  ON dossiers (received_at);

CREATE INDEX IF NOT EXISTS idx_dossiers_service_type
  ON dossiers (service_type_id);

CREATE INDEX IF NOT EXISTS idx_dossiers_contract_type
  ON dossiers (contract_type_id)
  WHERE contract_type_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_dossiers_due_at_active
  ON dossiers (due_at)
  WHERE status NOT IN ('COMPLETED', 'CANCELLED', 'ARCHIVED');

-- Auto-update updated_at
CREATE TRIGGER trg_dossiers_updated_at
  BEFORE UPDATE ON dossiers
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- fn_validate_dossier_status
-- Enforces FSM separation: notary dossiers cannot use fast-service statuses
-- and vice versa. Fires BEFORE INSERT OR UPDATE on dossiers.
-- This is a trigger-based check because PostgreSQL CHECK constraints cannot
-- reference other tables.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_validate_dossier_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  _is_fast  boolean;
BEGIN
  -- Resolve whether this service type is a fast service
  SELECT is_fast_service INTO _is_fast
    FROM service_types
   WHERE id = NEW.service_type_id;

  IF _is_fast IS NULL THEN
    RAISE EXCEPTION 'invalid_service_type: service_type_id % not found', NEW.service_type_id
      USING ERRCODE = 'P0050';
  END IF;

  IF NOT _is_fast THEN
    -- Notary/contract FSM statuses only
    IF NEW.status NOT IN (
      'NEW', 'ENTERING', 'DRAFTING', 'WAITING_DOCUMENTS',
      'READY_FOR_REVIEW', 'WAITING_SIGN', 'SIGNED',
      'ISSUED', 'WAITING_ARCHIVE', 'COMPLETED',
      'CANCELLED', 'REOPENED'
    ) THEN
      RAISE EXCEPTION 'fsm_violation: status % is not valid for notary/contract service type', NEW.status
        USING ERRCODE = 'P0051';
    END IF;
  ELSE
    -- Fast service FSM statuses only
    IF NEW.status NOT IN (
      'RECEIVED', 'PROCESSING', 'WAITING_CUSTOMER',
      'READY', 'ISSUED', 'ARCHIVED', 'CANCELLED'
    ) THEN
      RAISE EXCEPTION 'fsm_violation: status % is not valid for fast service type', NEW.status
        USING ERRCODE = 'P0052';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_dossiers_validate_status
  BEFORE INSERT OR UPDATE OF status, service_type_id ON dossiers
  FOR EACH ROW EXECUTE FUNCTION fn_validate_dossier_status();

-- ---------------------------------------------------------------------------
-- dossier_parties
-- Links customers to dossiers with their role in the transaction.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dossier_parties (
  id             uuid        NOT NULL DEFAULT gen_random_uuid(),
  dossier_id     uuid        NOT NULL,
  customer_id    uuid        NOT NULL,
  party_role_id  uuid        NOT NULL,
  sort_order     int         NOT NULL DEFAULT 0,
  metadata       jsonb       NOT NULL DEFAULT '{}',
  created_at     timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_dossier_parties PRIMARY KEY (id),
  CONSTRAINT fk_dossier_parties_dossier FOREIGN KEY (dossier_id)
    REFERENCES dossiers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dossier_parties_customer FOREIGN KEY (customer_id)
    REFERENCES customers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dossier_parties_role FOREIGN KEY (party_role_id)
    REFERENCES party_roles(id) ON DELETE RESTRICT,
  CONSTRAINT uq_dossier_parties_dossier_customer_role
    UNIQUE (dossier_id, customer_id, party_role_id)
);

COMMENT ON TABLE dossier_parties IS 'Links customers to dossiers. Same person can appear in different roles.';

CREATE INDEX IF NOT EXISTS idx_dossier_parties_dossier_id
  ON dossier_parties (dossier_id);

CREATE INDEX IF NOT EXISTS idx_dossier_parties_customer_id
  ON dossier_parties (customer_id);

-- ---------------------------------------------------------------------------
-- dossier_assets
-- Links assets to dossiers. Pre-number deletion permitted.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dossier_assets (
  dossier_id        uuid NOT NULL,
  asset_id          uuid NOT NULL,
  role_description  text,
  sort_order        int  NOT NULL DEFAULT 0,

  CONSTRAINT pk_dossier_assets PRIMARY KEY (dossier_id, asset_id),
  CONSTRAINT fk_dossier_assets_dossier FOREIGN KEY (dossier_id)
    REFERENCES dossiers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dossier_assets_asset FOREIGN KEY (asset_id)
    REFERENCES assets(id) ON DELETE RESTRICT
);

COMMENT ON TABLE dossier_assets IS 'Asset-dossier associations. Hard-delete permitted before number issuance only.';

-- ---------------------------------------------------------------------------
-- dossier_document_checklist
-- Tracks which required documents have been received and verified per dossier.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dossier_document_checklist (
  id               uuid        NOT NULL DEFAULT gen_random_uuid(),
  dossier_id       uuid        NOT NULL,
  requirement_id   uuid        NOT NULL,
  received         boolean     NOT NULL DEFAULT false,
  verified         boolean     NOT NULL DEFAULT false,
  note             text,
  received_at      timestamptz,
  verified_at      timestamptz,
  verified_by      uuid,

  CONSTRAINT pk_dossier_document_checklist PRIMARY KEY (id),
  CONSTRAINT fk_ddc_dossier FOREIGN KEY (dossier_id)
    REFERENCES dossiers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ddc_requirement FOREIGN KEY (requirement_id)
    REFERENCES document_requirements(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ddc_verified_by FOREIGN KEY (verified_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT uq_ddc_dossier_requirement UNIQUE (dossier_id, requirement_id)
);

COMMENT ON TABLE dossier_document_checklist IS 'Document receipt/verification checklist per dossier.';

CREATE INDEX IF NOT EXISTS idx_ddc_dossier_id
  ON dossier_document_checklist (dossier_id);

-- ---------------------------------------------------------------------------
-- dossier_step_history
-- Append-only audit trail of every workflow status transition.
-- NEVER delete or update rows.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dossier_step_history (
  id           uuid        NOT NULL DEFAULT gen_random_uuid(),
  dossier_id   uuid        NOT NULL,
  from_status  text,
  to_status    text        NOT NULL,
  actor_id     uuid,
  reason       text,
  metadata     jsonb       NOT NULL DEFAULT '{}',
  created_at   timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_dossier_step_history PRIMARY KEY (id),
  CONSTRAINT fk_dsh_dossier FOREIGN KEY (dossier_id)
    REFERENCES dossiers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dsh_actor FOREIGN KEY (actor_id)
    REFERENCES profiles(id) ON DELETE SET NULL
);

COMMENT ON TABLE dossier_step_history IS 'Append-only workflow transition history. NEVER delete or update.';

CREATE INDEX IF NOT EXISTS idx_dsh_dossier_created_at
  ON dossier_step_history (dossier_id, created_at);

-- ---------------------------------------------------------------------------
-- tasks
-- Work items associated with a dossier.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tasks (
  id           uuid        NOT NULL DEFAULT gen_random_uuid(),
  dossier_id   uuid        NOT NULL,
  title        text        NOT NULL,
  description  text,
  owner_id     uuid,
  due_at       timestamptz,
  blocker      text,
  status       text        NOT NULL DEFAULT 'OPEN',
  completed_at timestamptz,
  created_by   uuid,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_tasks PRIMARY KEY (id),
  CONSTRAINT fk_tasks_dossier FOREIGN KEY (dossier_id)
    REFERENCES dossiers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_tasks_owner FOREIGN KEY (owner_id)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_tasks_created_by FOREIGN KEY (created_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT chk_tasks_status CHECK (
    status IN ('OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED')
  )
);

COMMENT ON TABLE tasks IS 'Work items for dossier processing. Draft-only tasks may be hard-deleted.';

CREATE INDEX IF NOT EXISTS idx_tasks_dossier_status
  ON tasks (dossier_id, status);

CREATE INDEX IF NOT EXISTS idx_tasks_owner_status
  ON tasks (owner_id, status);

CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- comments
-- Free-text comments on a dossier by staff.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS comments (
  id          uuid        NOT NULL DEFAULT gen_random_uuid(),
  dossier_id  uuid        NOT NULL,
  author_id   uuid        NOT NULL,
  content     text        NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_comments PRIMARY KEY (id),
  CONSTRAINT fk_comments_dossier FOREIGN KEY (dossier_id)
    REFERENCES dossiers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_comments_author FOREIGN KEY (author_id)
    REFERENCES profiles(id) ON DELETE RESTRICT
);

COMMENT ON TABLE comments IS 'Staff comments on dossiers. Author may delete within a configured window.';

CREATE INDEX IF NOT EXISTS idx_comments_dossier_created_at
  ON comments (dossier_id, created_at);

CREATE TRIGGER trg_comments_updated_at
  BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
