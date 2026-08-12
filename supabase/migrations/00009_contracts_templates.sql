-- =============================================================================
-- 00009_contracts_templates.sql
-- Contract templates, versioning, witness clause templates, and dossier contracts.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- contract_templates
-- Reusable document templates per contract type.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contract_templates (
  id                uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id   uuid        NOT NULL,
  contract_type_id  uuid        NOT NULL,
  name              text        NOT NULL,
  description       text,
  is_active         boolean     NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_contract_templates PRIMARY KEY (id),
  CONSTRAINT fk_contract_templates_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_contract_templates_contract_type FOREIGN KEY (contract_type_id)
    REFERENCES contract_types(id) ON DELETE RESTRICT
);

COMMENT ON TABLE contract_templates IS 'Reusable contract document templates per contract type.';

CREATE TRIGGER trg_contract_templates_updated_at
  BEFORE UPDATE ON contract_templates
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- contract_template_versions
-- Immutable published versions of a contract template.
-- Once status = PUBLISHED, the row is immutable.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contract_template_versions (
  id              uuid        NOT NULL DEFAULT gen_random_uuid(),
  template_id     uuid        NOT NULL,
  version_number  int         NOT NULL,
  content         jsonb       NOT NULL,
  status          text        NOT NULL DEFAULT 'DRAFT',
  published_at    timestamptz,
  published_by    uuid,
  created_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_contract_template_versions PRIMARY KEY (id),
  CONSTRAINT fk_ctv_template FOREIGN KEY (template_id)
    REFERENCES contract_templates(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ctv_published_by FOREIGN KEY (published_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT uq_ctv_template_version UNIQUE (template_id, version_number),
  CONSTRAINT chk_ctv_status CHECK (
    status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')
  )
);

COMMENT ON TABLE contract_template_versions IS 'Versioned template content. PUBLISHED rows are immutable.';

-- ---------------------------------------------------------------------------
-- witness_clause_templates
-- Versioned witness clause text templates with placeholders.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS witness_clause_templates (
  id               uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid        NOT NULL,
  code             text        NOT NULL,
  name             text        NOT NULL,
  content          text        NOT NULL,
  version          int         NOT NULL DEFAULT 1,
  is_active        boolean     NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_witness_clause_templates PRIMARY KEY (id),
  CONSTRAINT fk_wct_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT uq_wct_org_code UNIQUE (organization_id, code)
);

COMMENT ON TABLE witness_clause_templates IS 'Witness clause text templates with versioning.';

CREATE TRIGGER trg_witness_clause_templates_updated_at
  BEFORE UPDATE ON witness_clause_templates
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- dossier_contracts
-- The rendered contract content attached to a specific dossier.
-- template_version_id is immutable after dossier reaches SIGNED status.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dossier_contracts (
  id                        uuid        NOT NULL DEFAULT gen_random_uuid(),
  dossier_id                uuid        NOT NULL,
  template_version_id       uuid,
  witness_clause_id         uuid,
  contract_content          jsonb       NOT NULL DEFAULT '{}',
  witness_clause_snapshot   text,
  sort_order                int         NOT NULL DEFAULT 0,
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_dossier_contracts PRIMARY KEY (id),
  CONSTRAINT fk_dc_dossier FOREIGN KEY (dossier_id)
    REFERENCES dossiers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dc_template_version FOREIGN KEY (template_version_id)
    REFERENCES contract_template_versions(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dc_witness_clause FOREIGN KEY (witness_clause_id)
    REFERENCES witness_clause_templates(id) ON DELETE RESTRICT,
  CONSTRAINT uq_dc_dossier_sort_order UNIQUE (dossier_id, sort_order)
);

COMMENT ON TABLE dossier_contracts
  IS 'Rendered contract data per dossier. template_version_id immutable after SIGNED status.';

CREATE TRIGGER trg_dossier_contracts_updated_at
  BEFORE UPDATE ON dossier_contracts
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
