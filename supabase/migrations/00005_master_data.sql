-- =============================================================================
-- 00005_master_data.sql
-- Organization-scoped master data tables: service types, contract types,
-- party roles, document requirements, and fee catalog.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- service_types
-- Defines the categories of notary work performed.
-- Soft-delete via is_active.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS service_types (
  id               uuid     NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid     NOT NULL,
  code             text     NOT NULL,
  name             text     NOT NULL,
  category         text     NOT NULL,
  is_fast_service  boolean  NOT NULL DEFAULT false,
  sort_order       int      NOT NULL DEFAULT 0,
  is_active        boolean  NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_service_types PRIMARY KEY (id),
  CONSTRAINT fk_service_types_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT uq_service_types_org_code UNIQUE (organization_id, code),
  CONSTRAINT chk_service_types_category CHECK (
    category IN ('NOTARY', 'CERTIFICATION', 'CERTIFIED_COPY', 'TRANSLATION')
  )
);

COMMENT ON TABLE service_types IS 'Defines categories of notary services. is_fast_service determines FSM used.';

-- ---------------------------------------------------------------------------
-- contract_types
-- Defines legal contract/document types for notary dossiers.
-- Provisional: data_source + is_verified track review status.
-- Soft-delete via is_active.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contract_types (
  id               uuid     NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid     NOT NULL,
  code             text     NOT NULL,
  name             text     NOT NULL,
  short_name       text,
  requires_asset   boolean  NOT NULL DEFAULT false,
  data_source      text,
  is_verified      boolean  NOT NULL DEFAULT false,
  sort_order       int      NOT NULL DEFAULT 0,
  is_active        boolean  NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_contract_types PRIMARY KEY (id),
  CONSTRAINT fk_contract_types_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT uq_contract_types_org_code UNIQUE (organization_id, code),
  CONSTRAINT chk_contract_types_data_source CHECK (
    data_source IS NULL OR data_source IN ('LEGACY_REPORT', 'ADMIN_CREATED', 'SYSTEM_DEFAULT')
  )
);

COMMENT ON TABLE contract_types IS 'Legal contract/document type catalog. is_verified=false = unconfirmed legacy data.';

-- ---------------------------------------------------------------------------
-- party_roles
-- Defines the roles parties play in a dossier (seller, buyer, grantor, etc.)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS party_roles (
  id               uuid    NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid    NOT NULL,
  code             text    NOT NULL,
  name             text    NOT NULL,
  is_active        boolean NOT NULL DEFAULT true,

  CONSTRAINT pk_party_roles PRIMARY KEY (id),
  CONSTRAINT fk_party_roles_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT uq_party_roles_org_code UNIQUE (organization_id, code)
);

COMMENT ON TABLE party_roles IS 'Roles that parties can play in a dossier transaction.';

-- ---------------------------------------------------------------------------
-- document_requirements
-- Defines which documents are required for a service/contract type combination.
-- NULL in service_type_id or contract_type_id means "applies to all".
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS document_requirements (
  id                uuid    NOT NULL DEFAULT gen_random_uuid(),
  organization_id   uuid    NOT NULL,
  service_type_id   uuid,
  contract_type_id  uuid,
  code              text    NOT NULL,
  name              text    NOT NULL,
  description       text,
  is_required       boolean NOT NULL DEFAULT true,
  sort_order        int     NOT NULL DEFAULT 0,
  is_active         boolean NOT NULL DEFAULT true,

  CONSTRAINT pk_document_requirements PRIMARY KEY (id),
  CONSTRAINT fk_document_requirements_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_document_requirements_service_type FOREIGN KEY (service_type_id)
    REFERENCES service_types(id) ON DELETE RESTRICT,
  CONSTRAINT fk_document_requirements_contract_type FOREIGN KEY (contract_type_id)
    REFERENCES contract_types(id) ON DELETE RESTRICT
);

COMMENT ON TABLE document_requirements
  IS 'Document requirements for service/contract type combos. NULL dimension = applies to all.';

-- ---------------------------------------------------------------------------
-- fee_catalog
-- Organization fee catalog entries. Amounts are suggestions; staff overrides per dossier.
-- PROVISIONAL: fee_type categories are configuration-driven, not confirmed semantics.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fee_catalog (
  id               uuid           NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid           NOT NULL,
  code             text           NOT NULL,
  name             text           NOT NULL,
  fee_type         text           NOT NULL DEFAULT 'OTHER',
  default_amount   numeric(18,2),
  is_active        boolean        NOT NULL DEFAULT true,
  created_at       timestamptz    NOT NULL DEFAULT now(),

  CONSTRAINT pk_fee_catalog PRIMARY KEY (id),
  CONSTRAINT fk_fee_catalog_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT uq_fee_catalog_org_code UNIQUE (organization_id, code),
  CONSTRAINT chk_fee_catalog_fee_type CHECK (
    fee_type IN ('SERVICE', 'GOVERNMENT', 'OTHER')
  )
);

COMMENT ON TABLE fee_catalog
  IS 'Fee catalog. fee_type is PROVISIONAL grouping key — business meaning unconfirmed (OQ-007).';
