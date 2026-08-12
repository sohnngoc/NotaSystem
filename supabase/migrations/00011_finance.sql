-- =============================================================================
-- 00011_finance.sql
-- Financial subsystem: accounts, fee items, payments, allocations,
-- expenses, period closings.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- financial_accounts
-- Office-owned bank and cash accounts.
-- Only CONFIRMED office accounts are recorded here (OQ-008).
-- External counterparties go in financial_counterparties.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS financial_accounts (
  id               uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid        NOT NULL,
  branch_id        uuid,
  code             text        NOT NULL,
  name             text        NOT NULL,
  account_type     text        NOT NULL,
  bank_name        text,
  account_number   text,
  is_active        boolean     NOT NULL DEFAULT true,
  sort_order       int         NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_financial_accounts PRIMARY KEY (id),
  CONSTRAINT fk_financial_accounts_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_financial_accounts_branch FOREIGN KEY (branch_id)
    REFERENCES branches(id) ON DELETE RESTRICT,
  CONSTRAINT chk_financial_accounts_type CHECK (
    account_type IN ('CASH', 'BANK', 'OTHER')
  )
);

COMMENT ON TABLE financial_accounts
  IS 'Confirmed office-owned cash/bank accounts. OQ-008: external counterparties in financial_counterparties.';

-- Unique per org+branch+code
CREATE UNIQUE INDEX IF NOT EXISTS uq_financial_accounts_org_branch_code
  ON financial_accounts (organization_id, COALESCE(branch_id, '00000000-0000-0000-0000-000000000000'), code);

-- ---------------------------------------------------------------------------
-- expense_categories
-- Hierarchical expense categories for the office.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expense_categories (
  id               uuid    NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid    NOT NULL,
  code             text    NOT NULL,
  name             text    NOT NULL,
  parent_id        uuid,
  sort_order       int     NOT NULL DEFAULT 0,
  is_active        boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_expense_categories PRIMARY KEY (id),
  CONSTRAINT fk_expense_categories_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_expense_categories_parent FOREIGN KEY (parent_id)
    REFERENCES expense_categories(id) ON DELETE RESTRICT,
  CONSTRAINT uq_expense_categories_org_code UNIQUE (organization_id, code)
);

COMMENT ON TABLE expense_categories IS 'Hierarchical expense categories. parent_id for tree structure.';

-- ---------------------------------------------------------------------------
-- financial_counterparties
-- External entities in financial transactions: banks, partners, suppliers.
-- PROVISIONAL: observed names from reports, types are best-effort (OQ-008).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS financial_counterparties (
  id                 uuid    NOT NULL DEFAULT gen_random_uuid(),
  organization_id    uuid    NOT NULL,
  counterparty_type  text    NOT NULL DEFAULT 'OTHER',
  code               text,
  name               text    NOT NULL,
  metadata           jsonb   NOT NULL DEFAULT '{}',
  is_active          boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_financial_counterparties PRIMARY KEY (id),
  CONSTRAINT fk_financial_counterparties_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT chk_financial_counterparties_type CHECK (
    counterparty_type IN (
      'FINANCIAL_INSTITUTION', 'BANK', 'PARTNER', 'SUPPLIER', 'STAFF', 'OTHER'
    )
  )
);

COMMENT ON TABLE financial_counterparties
  IS 'External financial entities. Provisional (OQ-008) — business must confirm which are actual office accounts.';

-- ---------------------------------------------------------------------------
-- payments
-- Received payment records. NEVER hard-delete. Status → VOID.
-- Connects to dossiers ONLY via payment_allocations.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id                    uuid           NOT NULL DEFAULT gen_random_uuid(),
  organization_id       uuid           NOT NULL,
  branch_id             uuid,
  idempotency_key       uuid,
  amount                numeric(18,2)  NOT NULL,
  method                text           NOT NULL,
  status                text           NOT NULL DEFAULT 'PAID',
  financial_account_id  uuid,
  reference_no          text,
  receipt_no            text,
  received_by           uuid           NOT NULL,
  received_at           timestamptz    NOT NULL DEFAULT now(),
  note                  text,
  void_reason           text,
  voided_by             uuid,
  voided_at             timestamptz,
  created_by            uuid,
  created_at            timestamptz    NOT NULL DEFAULT now(),
  updated_at            timestamptz    NOT NULL DEFAULT now(),

  CONSTRAINT pk_payments PRIMARY KEY (id),
  CONSTRAINT fk_payments_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_payments_branch FOREIGN KEY (branch_id)
    REFERENCES branches(id) ON DELETE RESTRICT,
  CONSTRAINT fk_payments_financial_account FOREIGN KEY (financial_account_id)
    REFERENCES financial_accounts(id) ON DELETE RESTRICT,
  CONSTRAINT fk_payments_received_by FOREIGN KEY (received_by)
    REFERENCES profiles(id) ON DELETE RESTRICT,
  CONSTRAINT fk_payments_voided_by FOREIGN KEY (voided_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_payments_created_by FOREIGN KEY (created_by)
    REFERENCES profiles(id) ON DELETE SET NULL,

  CONSTRAINT chk_payments_amount CHECK (amount > 0),
  CONSTRAINT chk_payments_method CHECK (
    method IN ('CASH', 'TRANSFER', 'CARD', 'OTHER')
  ),
  CONSTRAINT chk_payments_status CHECK (
    status IN ('PAID', 'VOID')
  ),
  CONSTRAINT chk_payments_void_reason CHECK (
    status <> 'VOID' OR void_reason IS NOT NULL
  )
);

COMMENT ON TABLE payments
  IS 'Payment records. No dossier_id — connects via payment_allocations only. NEVER hard-delete.';

-- Idempotency key: unique when not null
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_idempotency_key
  ON payments (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_payments_org_branch_received_at
  ON payments (organization_id, branch_id, received_at);

CREATE INDEX IF NOT EXISTS idx_payments_org_status_received_at
  ON payments (organization_id, status, received_at);

CREATE INDEX IF NOT EXISTS idx_payments_financial_account
  ON payments (financial_account_id);

CREATE INDEX IF NOT EXISTS idx_payments_received_by
  ON payments (received_by);

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- payment_allocations
-- Distributes a payment across one or more dossiers.
-- SUM(allocated_amount) per payment must <= payments.amount (enforced by RPC).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_allocations (
  id                uuid           NOT NULL DEFAULT gen_random_uuid(),
  payment_id        uuid           NOT NULL,
  dossier_id        uuid           NOT NULL,
  allocated_amount  numeric(18,2)  NOT NULL,
  note              text,
  created_by        uuid,
  created_at        timestamptz    NOT NULL DEFAULT now(),

  CONSTRAINT pk_payment_allocations PRIMARY KEY (id),
  CONSTRAINT fk_payment_allocations_payment FOREIGN KEY (payment_id)
    REFERENCES payments(id) ON DELETE RESTRICT,
  CONSTRAINT fk_payment_allocations_dossier FOREIGN KEY (dossier_id)
    REFERENCES dossiers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_payment_allocations_created_by FOREIGN KEY (created_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT uq_payment_allocations_payment_dossier UNIQUE (payment_id, dossier_id),
  CONSTRAINT chk_payment_allocations_amount CHECK (allocated_amount > 0)
);

COMMENT ON TABLE payment_allocations
  IS 'Distributes payment amounts to dossiers. Invariant: SUM(allocated_amount) <= payment.amount — enforced by rpc_allocate_payment().';

CREATE INDEX IF NOT EXISTS idx_payment_allocations_dossier_id
  ON payment_allocations (dossier_id);

CREATE INDEX IF NOT EXISTS idx_payment_allocations_payment_id
  ON payment_allocations (payment_id);

-- ---------------------------------------------------------------------------
-- dossier_fee_items
-- Expected fee line items for a dossier.
-- total_amount is GENERATED (quantity * unit_amount). NEVER set directly.
-- fee_type is PROVISIONAL grouping key (OQ-007).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dossier_fee_items (
  id               uuid           NOT NULL DEFAULT gen_random_uuid(),
  dossier_id       uuid           NOT NULL,
  fee_catalog_id   uuid,
  description      text           NOT NULL,
  fee_type         text           NOT NULL DEFAULT 'OTHER',
  quantity         numeric(18,2)  NOT NULL DEFAULT 1,
  unit_amount      numeric(18,2)  NOT NULL,
  total_amount     numeric(18,2)  GENERATED ALWAYS AS (quantity * unit_amount) STORED,
  created_by       uuid,
  created_at       timestamptz    NOT NULL DEFAULT now(),

  CONSTRAINT pk_dossier_fee_items PRIMARY KEY (id),
  CONSTRAINT fk_dossier_fee_items_dossier FOREIGN KEY (dossier_id)
    REFERENCES dossiers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dossier_fee_items_fee_catalog FOREIGN KEY (fee_catalog_id)
    REFERENCES fee_catalog(id) ON DELETE RESTRICT,
  CONSTRAINT fk_dossier_fee_items_created_by FOREIGN KEY (created_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT chk_dossier_fee_items_quantity CHECK (quantity > 0),
  CONSTRAINT chk_dossier_fee_items_unit_amount CHECK (unit_amount >= 0),
  CONSTRAINT chk_dossier_fee_items_fee_type CHECK (
    fee_type IN ('SERVICE', 'GOVERNMENT', 'OTHER')
  )
);

COMMENT ON TABLE dossier_fee_items
  IS 'Expected fee items per dossier. total_amount is GENERATED (quantity*unit_amount). fee_type is provisional (OQ-007).';

CREATE INDEX IF NOT EXISTS idx_dossier_fee_items_dossier_id
  ON dossier_fee_items (dossier_id);

-- ---------------------------------------------------------------------------
-- expenses
-- Office expense records. NEVER hard-delete. Status → VOID.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expenses (
  id                    uuid           NOT NULL DEFAULT gen_random_uuid(),
  organization_id       uuid           NOT NULL,
  branch_id             uuid,
  expense_date          date           NOT NULL,
  category_id           uuid           NOT NULL,
  counterparty_id       uuid,
  financial_account_id  uuid,
  description           text           NOT NULL,
  amount                numeric(18,2)  NOT NULL,
  payment_method        text,
  reference_no          text,
  status                text           NOT NULL DEFAULT 'POSTED',
  note                  text,
  created_by            uuid,
  created_at            timestamptz    NOT NULL DEFAULT now(),
  updated_at            timestamptz    NOT NULL DEFAULT now(),
  voided_by             uuid,
  voided_at             timestamptz,
  void_reason           text,

  CONSTRAINT pk_expenses PRIMARY KEY (id),
  CONSTRAINT fk_expenses_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_expenses_branch FOREIGN KEY (branch_id)
    REFERENCES branches(id) ON DELETE RESTRICT,
  CONSTRAINT fk_expenses_category FOREIGN KEY (category_id)
    REFERENCES expense_categories(id) ON DELETE RESTRICT,
  CONSTRAINT fk_expenses_counterparty FOREIGN KEY (counterparty_id)
    REFERENCES financial_counterparties(id) ON DELETE RESTRICT,
  CONSTRAINT fk_expenses_financial_account FOREIGN KEY (financial_account_id)
    REFERENCES financial_accounts(id) ON DELETE RESTRICT,
  CONSTRAINT fk_expenses_created_by FOREIGN KEY (created_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_expenses_voided_by FOREIGN KEY (voided_by)
    REFERENCES profiles(id) ON DELETE SET NULL,

  CONSTRAINT chk_expenses_amount CHECK (amount > 0),
  CONSTRAINT chk_expenses_status CHECK (
    status IN ('DRAFT', 'POSTED', 'VOID')
  ),
  CONSTRAINT chk_expenses_payment_method CHECK (
    payment_method IS NULL OR payment_method IN ('CASH', 'TRANSFER', 'OTHER')
  ),
  CONSTRAINT chk_expenses_void_reason CHECK (
    status <> 'VOID' OR void_reason IS NOT NULL
  )
);

COMMENT ON TABLE expenses IS 'Office expense records. NEVER hard-delete. Status → VOID with reason.';

CREATE INDEX IF NOT EXISTS idx_expenses_org_branch_date
  ON expenses (organization_id, branch_id, expense_date);

CREATE INDEX IF NOT EXISTS idx_expenses_category_date
  ON expenses (category_id, expense_date);

CREATE TRIGGER trg_expenses_updated_at
  BEFORE UPDATE ON expenses
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- period_closings
-- Financial period closure records. EXCLUDE constraint prevents overlapping
-- periods for the same org/branch/type.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS period_closings (
  id               uuid     NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid     NOT NULL,
  branch_id        uuid,
  period_type      text     NOT NULL,
  period_start     date     NOT NULL,
  period_end       date     NOT NULL,
  status           text     NOT NULL DEFAULT 'CLOSED',
  summary_json     jsonb    NOT NULL DEFAULT '{}',
  source_hash      text,
  closed_by        uuid,
  closed_at        timestamptz NOT NULL DEFAULT now(),
  reopened_by      uuid,
  reopened_at      timestamptz,
  reopen_reason    text,

  CONSTRAINT pk_period_closings PRIMARY KEY (id),
  CONSTRAINT fk_period_closings_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_period_closings_branch FOREIGN KEY (branch_id)
    REFERENCES branches(id) ON DELETE RESTRICT,
  CONSTRAINT fk_period_closings_closed_by FOREIGN KEY (closed_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_period_closings_reopened_by FOREIGN KEY (reopened_by)
    REFERENCES profiles(id) ON DELETE SET NULL,

  CONSTRAINT chk_period_closings_type CHECK (
    period_type IN ('DAY', 'MONTH')
  ),
  CONSTRAINT chk_period_closings_status CHECK (
    status IN ('CLOSED', 'REOPENED')
  ),
  CONSTRAINT chk_period_closings_reopen_reason CHECK (
    status <> 'REOPENED' OR reopen_reason IS NOT NULL
  ),
  CONSTRAINT chk_period_closings_dates CHECK (period_start <= period_end)
);

COMMENT ON TABLE period_closings
  IS 'Financial period closures. EXCLUDE prevents overlap. reopen_reason required when REOPENED.';

-- Unique index with COALESCE for null branch_id handling
-- (expression cannot appear in table-level UNIQUE constraint)
CREATE UNIQUE INDEX IF NOT EXISTS uq_period_closings_org_branch_type_range
  ON period_closings (
    organization_id,
    COALESCE(branch_id, '00000000-0000-0000-0000-000000000000'),
    period_type,
    period_start,
    period_end
  );

-- Exclusion constraint to prevent overlapping periods for same org/branch/type
-- Uses btree_gist extension (loaded in 00001)
-- Note: COALESCE uuid with zero-uuid for NULL branch (btree_gist supports uuid WITH =)
ALTER TABLE period_closings
  ADD CONSTRAINT excl_period_closings_no_overlap
  EXCLUDE USING gist (
    organization_id WITH =,
    COALESCE(branch_id, '00000000-0000-0000-0000-000000000000'::uuid) WITH =,
    period_type WITH =,
    daterange(period_start, period_end, '[]') WITH &&
  );
