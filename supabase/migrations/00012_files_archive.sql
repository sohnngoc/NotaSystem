-- =============================================================================
-- 00012_files_archive.sql
-- File storage metadata and typed file-entity association tables.
-- Typed association tables preserve FK integrity (no polymorphic entity_type).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- files
-- Base file metadata record. One row per uploaded file version.
-- Files are immutable: never overwrite, add a new version.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS files (
  id               uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid        NOT NULL,
  storage_bucket   text        NOT NULL,
  storage_path     text        NOT NULL,
  original_name    text        NOT NULL,
  mime_type        text,
  size_bytes       bigint,
  checksum         text,
  version          int         NOT NULL DEFAULT 1,
  uploaded_by      uuid,
  uploaded_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_files PRIMARY KEY (id),
  CONSTRAINT fk_files_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_files_uploaded_by FOREIGN KEY (uploaded_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT uq_files_bucket_path UNIQUE (storage_bucket, storage_path)
);

COMMENT ON TABLE files IS 'Immutable file metadata. Never overwrite — add new version row.';

CREATE INDEX IF NOT EXISTS idx_files_organization_id
  ON files (organization_id);

-- ---------------------------------------------------------------------------
-- dossier_files
-- Typed association: files attached to dossiers.
-- Both FKs are RESTRICT (dossiers is Category A; files is metadata).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dossier_files (
  id             uuid        NOT NULL DEFAULT gen_random_uuid(),
  dossier_id     uuid        NOT NULL,
  file_id        uuid        NOT NULL,
  file_category  text        NOT NULL,
  sort_order     int         NOT NULL DEFAULT 0,
  created_at     timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_dossier_files PRIMARY KEY (id),
  CONSTRAINT fk_dossier_files_dossier FOREIGN KEY (dossier_id)
    REFERENCES dossiers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dossier_files_file FOREIGN KEY (file_id)
    REFERENCES files(id) ON DELETE RESTRICT,
  CONSTRAINT uq_dossier_files_dossier_file UNIQUE (dossier_id, file_id),
  CONSTRAINT chk_dossier_files_category CHECK (
    file_category IN ('ORIGINAL', 'COPY', 'SCAN', 'CONTRACT', 'OTHER')
  )
);

COMMENT ON TABLE dossier_files IS 'Typed dossier-file association. Both FKs RESTRICT for legal record integrity.';

CREATE INDEX IF NOT EXISTS idx_dossier_files_dossier_id
  ON dossier_files (dossier_id);

-- ---------------------------------------------------------------------------
-- payment_files
-- Typed association: files (receipts/slips) attached to payments.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_files (
  id             uuid        NOT NULL DEFAULT gen_random_uuid(),
  payment_id     uuid        NOT NULL,
  file_id        uuid        NOT NULL,
  file_category  text        NOT NULL DEFAULT 'SLIP',
  created_at     timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_payment_files PRIMARY KEY (id),
  CONSTRAINT fk_payment_files_payment FOREIGN KEY (payment_id)
    REFERENCES payments(id) ON DELETE RESTRICT,
  CONSTRAINT fk_payment_files_file FOREIGN KEY (file_id)
    REFERENCES files(id) ON DELETE RESTRICT,
  CONSTRAINT uq_payment_files_payment_file UNIQUE (payment_id, file_id),
  CONSTRAINT chk_payment_files_category CHECK (
    file_category IN ('SLIP', 'RECEIPT', 'OTHER')
  )
);

COMMENT ON TABLE payment_files IS 'Payment receipt/slip file associations.';

CREATE INDEX IF NOT EXISTS idx_payment_files_payment_id
  ON payment_files (payment_id);

-- ---------------------------------------------------------------------------
-- expense_files
-- Typed association: files (receipts/invoices) attached to expenses.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expense_files (
  id             uuid        NOT NULL DEFAULT gen_random_uuid(),
  expense_id     uuid        NOT NULL,
  file_id        uuid        NOT NULL,
  file_category  text        NOT NULL DEFAULT 'RECEIPT',
  created_at     timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_expense_files PRIMARY KEY (id),
  CONSTRAINT fk_expense_files_expense FOREIGN KEY (expense_id)
    REFERENCES expenses(id) ON DELETE RESTRICT,
  CONSTRAINT fk_expense_files_file FOREIGN KEY (file_id)
    REFERENCES files(id) ON DELETE RESTRICT,
  CONSTRAINT uq_expense_files_expense_file UNIQUE (expense_id, file_id),
  CONSTRAINT chk_expense_files_category CHECK (
    file_category IN ('RECEIPT', 'INVOICE', 'OTHER')
  )
);

COMMENT ON TABLE expense_files IS 'Expense receipt/invoice file associations.';

CREATE INDEX IF NOT EXISTS idx_expense_files_expense_id
  ON expense_files (expense_id);

-- ---------------------------------------------------------------------------
-- customer_document_files
-- Typed association: scanned identity document images.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customer_document_files (
  id                    uuid        NOT NULL DEFAULT gen_random_uuid(),
  customer_document_id  uuid        NOT NULL,
  file_id               uuid        NOT NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_customer_document_files PRIMARY KEY (id),
  CONSTRAINT fk_cdf_customer_document FOREIGN KEY (customer_document_id)
    REFERENCES customer_documents(id) ON DELETE RESTRICT,
  CONSTRAINT fk_cdf_file FOREIGN KEY (file_id)
    REFERENCES files(id) ON DELETE RESTRICT,
  CONSTRAINT uq_customer_document_files_doc_file UNIQUE (customer_document_id, file_id)
);

COMMENT ON TABLE customer_document_files IS 'Scanned identity document image associations.';
