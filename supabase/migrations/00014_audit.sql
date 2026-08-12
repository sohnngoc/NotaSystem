-- =============================================================================
-- 00014_audit.sql
-- Audit log table. APPEND-ONLY. No UPDATE or DELETE ever permitted.
-- RLS enforces this — no UPDATE/DELETE policies exist on this table.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- audit_logs
-- Compliance audit trail for all sensitive operations.
-- before_data / after_data may contain PII — reading requires audit.read permission.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
  id               uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid        NOT NULL,
  branch_id        uuid,
  actor_id         uuid,
  action           text        NOT NULL,
  entity_type      text        NOT NULL,
  entity_id        uuid,
  before_data      jsonb,
  after_data       jsonb,
  reason           text,
  metadata         jsonb       NOT NULL DEFAULT '{}',
  created_at       timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_audit_logs PRIMARY KEY (id),
  CONSTRAINT fk_audit_logs_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_id)
    REFERENCES profiles(id) ON DELETE SET NULL
);

COMMENT ON TABLE audit_logs
  IS 'APPEND-ONLY compliance audit trail. No UPDATE or DELETE policies. before_data/after_data may contain PII.';

-- Indexes per DATABASE_SCHEMA_CATALOG.md §10.1
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_history
  ON audit_logs (entity_type, entity_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_history
  ON audit_logs (actor_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_org_timeline
  ON audit_logs (organization_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action_filter
  ON audit_logs (action, created_at DESC);
