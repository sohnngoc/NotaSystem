-- =============================================================================
-- 00003_identity_tenant.sql
-- Root tenant entities: organizations and branches
-- =============================================================================

-- ---------------------------------------------------------------------------
-- organizations
-- Root tenant entity. Every piece of business data belongs to one organization.
-- Deletion: FORBIDDEN. Set is_active = false.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS organizations (
  id           uuid        NOT NULL DEFAULT gen_random_uuid(),
  name         text        NOT NULL,
  short_name   text,
  settings     jsonb       NOT NULL DEFAULT '{}',
  is_active    boolean     NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_organizations PRIMARY KEY (id)
);

COMMENT ON TABLE organizations IS 'Root tenant entity. All business data belongs to one organization.';

-- Auto-update updated_at
CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- branches
-- Physical office locations within an organization.
-- Deletion: Soft (is_active). Never hard-delete if referenced by dossiers.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS branches (
  id               uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid        NOT NULL,
  code             text        NOT NULL,
  name             text        NOT NULL,
  address          text,
  phone            text,
  is_active        boolean     NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_branches PRIMARY KEY (id),
  CONSTRAINT fk_branches_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT uq_branches_org_code UNIQUE (organization_id, code)
);

COMMENT ON TABLE branches IS 'Physical office locations within an organization.';

-- Auto-update updated_at
CREATE TRIGGER trg_branches_updated_at
  BEFORE UPDATE ON branches
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
