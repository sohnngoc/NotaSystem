-- =============================================================================
-- 00015_report_exports.sql
-- Report export job tracking table.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- report_exports
-- Tracks asynchronous report generation jobs.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS report_exports (
  id               uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid        NOT NULL,
  branch_id        uuid,
  report_code      text        NOT NULL,
  format           text        NOT NULL,
  filter_json      jsonb       NOT NULL DEFAULT '{}',
  storage_path     text,
  status           text        NOT NULL DEFAULT 'QUEUED',
  row_count        int,
  generated_by     uuid,
  generated_at     timestamptz,
  error_message    text,
  created_at       timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_report_exports PRIMARY KEY (id),
  CONSTRAINT fk_report_exports_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_report_exports_branch FOREIGN KEY (branch_id)
    REFERENCES branches(id) ON DELETE RESTRICT,
  CONSTRAINT fk_report_exports_generated_by FOREIGN KEY (generated_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT chk_report_exports_format CHECK (
    format IN ('XLSX', 'PDF', 'CSV')
  ),
  CONSTRAINT chk_report_exports_status CHECK (
    status IN ('QUEUED', 'RUNNING', 'DONE', 'FAILED')
  )
);

COMMENT ON TABLE report_exports IS 'Async report export job tracking.';

CREATE INDEX IF NOT EXISTS idx_report_exports_org_code_created
  ON report_exports (organization_id, report_code, created_at DESC);
