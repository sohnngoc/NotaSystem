-- =============================================================================
-- 00006_customers.sql
-- Customer records and customer document verification records.
-- Customers are org-wide (no branch scope).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- customers
-- Individual or organization parties to notary transactions.
-- search_normalized populated by trigger fn_customer_search_trigger().
-- Deletion: NEVER hard-delete if referenced by dossier_parties.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
  id                uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id   uuid        NOT NULL,
  customer_type     text        NOT NULL DEFAULT 'INDIVIDUAL',
  full_name         text        NOT NULL,
  date_of_birth     date,
  gender            text,
  address           text,
  phone             text,
  email             text,
  search_normalized text,
  note              text,
  created_by        uuid,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  updated_by        uuid,

  CONSTRAINT pk_customers PRIMARY KEY (id),
  CONSTRAINT fk_customers_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_customers_created_by FOREIGN KEY (created_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_customers_updated_by FOREIGN KEY (updated_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT chk_customers_type CHECK (
    customer_type IN ('INDIVIDUAL', 'ORGANIZATION')
  )
);

COMMENT ON TABLE customers IS 'Customer records. Org-wide (no branch scope). Never hard-delete if in dossier_parties.';

-- Indexes per DATABASE_SCHEMA_CATALOG.md §3.1
CREATE INDEX IF NOT EXISTS idx_customers_search_normalized
  ON customers USING gin (search_normalized gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_customers_org_phone
  ON customers (organization_id, phone)
  WHERE phone IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_customers_org
  ON customers (organization_id);

-- Auto-update updated_at
CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- fn_customer_search_trigger
-- Populates search_normalized from full_name on INSERT and UPDATE.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_customer_search_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.search_normalized = fn_normalize_vietnamese(NEW.full_name);
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_customers_search_normalized
  BEFORE INSERT OR UPDATE OF full_name ON customers
  FOR EACH ROW EXECUTE FUNCTION fn_customer_search_trigger();

-- ---------------------------------------------------------------------------
-- customer_documents
-- Identity documents for customers (CCCD, CMND, Passport, etc.)
-- No hard UNIQUE on document_no per OQ-001 (warn, not block on duplicate CCCD).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customer_documents (
  id             uuid        NOT NULL DEFAULT gen_random_uuid(),
  customer_id    uuid        NOT NULL,
  document_type  text        NOT NULL,
  document_no    text        NOT NULL,
  issued_date    date,
  issued_by      text,
  expiry_date    date,
  is_primary     boolean     NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_customer_documents PRIMARY KEY (id),
  CONSTRAINT fk_customer_documents_customer FOREIGN KEY (customer_id)
    REFERENCES customers(id) ON DELETE RESTRICT,
  CONSTRAINT chk_customer_documents_type CHECK (
    document_type IN ('CCCD', 'CMND', 'PASSPORT', 'BUSINESS_REG', 'OTHER')
  )
);

COMMENT ON TABLE customer_documents
  IS 'Identity documents for customers. No UNIQUE on document_no (warn on dup per OQ-001).';

-- Indexes per DATABASE_SCHEMA_CATALOG.md §3.2
CREATE INDEX IF NOT EXISTS idx_customer_documents_customer_id
  ON customer_documents (customer_id);

CREATE INDEX IF NOT EXISTS idx_customer_documents_document_no
  ON customer_documents (document_no);
