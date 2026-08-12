-- =============================================================================
-- 00004_profiles_rbac.sql
-- User profiles linked to auth.users, roles, permissions, and assignments
-- =============================================================================

-- ---------------------------------------------------------------------------
-- profiles
-- Application user profile. id = auth.users.id (NOT auto-generated).
-- Deletion: Soft. Never hard-delete referenced profiles.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id                   uuid        NOT NULL,
  organization_id      uuid        NOT NULL,
  branch_id            uuid,
  full_name            text        NOT NULL,
  display_short_code   text,
  staff_code           text,
  email                text,
  phone                text,
  is_active            boolean     NOT NULL DEFAULT true,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_profiles PRIMARY KEY (id),
  CONSTRAINT fk_profiles_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_profiles_branch FOREIGN KEY (branch_id)
    REFERENCES branches(id) ON DELETE RESTRICT
);

COMMENT ON TABLE profiles IS 'Application user profile linked 1:1 to auth.users. id matches auth.users.id.';

-- Indexes per DATABASE_SCHEMA_CATALOG.md §1.3
CREATE INDEX IF NOT EXISTS idx_profiles_org_staff_code
  ON profiles (organization_id, staff_code)
  WHERE staff_code IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_org_active
  ON profiles (organization_id, is_active);

-- Auto-update updated_at
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- roles
-- Organization-scoped role definitions.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
  id               uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid        NOT NULL,
  code             text        NOT NULL,
  name             text        NOT NULL,
  description      text,
  is_active        boolean     NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_roles PRIMARY KEY (id),
  CONSTRAINT fk_roles_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT uq_roles_org_code UNIQUE (organization_id, code)
);

COMMENT ON TABLE roles IS 'Organization-scoped role definitions for RBAC.';

-- ---------------------------------------------------------------------------
-- permissions
-- Global permission definitions. Not org-scoped.
-- Seed: populated from predefined catalog. Not org-configurable.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS permissions (
  id           uuid NOT NULL DEFAULT gen_random_uuid(),
  code         text NOT NULL,
  name         text NOT NULL,
  module       text NOT NULL,
  description  text,

  CONSTRAINT pk_permissions PRIMARY KEY (id),
  CONSTRAINT uq_permissions_code UNIQUE (code)
);

COMMENT ON TABLE permissions IS 'Global permission definitions. Not org-scoped. Seed-only.';

-- ---------------------------------------------------------------------------
-- user_roles
-- Assigns roles to users. Category B: cascade from profiles/roles permitted.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_roles (
  user_id      uuid        NOT NULL,
  role_id      uuid        NOT NULL,
  assigned_at  timestamptz NOT NULL DEFAULT now(),
  assigned_by  uuid,

  CONSTRAINT pk_user_roles PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_user_roles_profile FOREIGN KEY (user_id)
    REFERENCES profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id)
    REFERENCES roles(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_roles_assigner FOREIGN KEY (assigned_by)
    REFERENCES profiles(id) ON DELETE SET NULL
);

COMMENT ON TABLE user_roles IS 'User-to-role assignments. Category B: cascades permitted from profiles and roles.';

-- ---------------------------------------------------------------------------
-- role_permissions
-- Maps roles to permission codes. Category B: cascade from roles permitted.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS role_permissions (
  role_id        uuid NOT NULL,
  permission_id  uuid NOT NULL,

  CONSTRAINT pk_role_permissions PRIMARY KEY (role_id, permission_id),
  CONSTRAINT fk_role_permissions_role FOREIGN KEY (role_id)
    REFERENCES roles(id) ON DELETE CASCADE,
  CONSTRAINT fk_role_permissions_permission FOREIGN KEY (permission_id)
    REFERENCES permissions(id) ON DELETE RESTRICT
);

COMMENT ON TABLE role_permissions IS 'Role-to-permission mappings. Category B: cascades from roles.';
