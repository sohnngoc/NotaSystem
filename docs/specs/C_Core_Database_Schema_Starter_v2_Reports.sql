-- C companion: starter core schema for Notary Office Management System
-- This is a design baseline, not production-final. Review business fields, RLS, indexes, and sequence rules before go-live.
create extension if not exists pgcrypto;

create table if not exists organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists branches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  code text not null,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, code)
);

create table if not exists profiles (
  id uuid primary key, -- references auth.users(id) in Supabase deployment
  organization_id uuid not null references organizations(id),
  branch_id uuid references branches(id),
  full_name text not null,
  staff_code text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists roles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  code text not null,
  name text not null,
  unique (organization_id, code)
);

create table if not exists permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null
);

create table if not exists user_roles (
  user_id uuid not null references profiles(id),
  role_id uuid not null references roles(id),
  primary key (user_id, role_id)
);

create table if not exists role_permissions (
  role_id uuid not null references roles(id),
  permission_id uuid not null references permissions(id),
  primary key (role_id, permission_id)
);

create table if not exists service_types (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  code text not null,
  name text not null,
  is_fast_service boolean not null default false,
  is_active boolean not null default true,
  unique (organization_id, code)
);

create table if not exists contract_types (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  code text not null,
  name text not null,
  is_active boolean not null default true,
  unique (organization_id, code)
);

create table if not exists party_roles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  code text not null,
  name text not null,
  unique (organization_id, code)
);

create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  full_name text not null,
  id_document_no text,
  phone text,
  date_of_birth date,
  address text,
  search_normalized text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_customers_id_document on customers(organization_id, id_document_no);
create index if not exists idx_customers_phone on customers(organization_id, phone);

create table if not exists assets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  asset_type text not null check (asset_type in ('LAND_HOUSE','VEHICLE','OTHER')),
  display_name text not null,
  search_text text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists land_assets (
  asset_id uuid primary key references assets(id),
  certificate_no text,
  parcel_no text,
  map_sheet_no text,
  address text
);

create table if not exists vehicle_assets (
  asset_id uuid primary key references assets(id),
  license_plate text,
  chassis_no text,
  engine_no text
);

create table if not exists dossiers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  branch_id uuid references branches(id),
  dossier_code text not null,
  service_type_id uuid not null references service_types(id),
  contract_type_id uuid references contract_types(id),
  status text not null,
  current_step_code text,
  next_action text,
  owner_id uuid references profiles(id),
  received_at timestamptz not null default now(),
  due_at timestamptz,
  issued_at timestamptz,
  completed_at timestamptz,
  payment_status text not null default 'UNPAID',
  archive_status text not null default 'NOT_SCANNED',
  created_by uuid references profiles(id),
  updated_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, dossier_code)
);
create index if not exists idx_dossiers_status on dossiers(organization_id, branch_id, status);
create index if not exists idx_dossiers_owner on dossiers(owner_id, status);
create index if not exists idx_dossiers_received on dossiers(received_at);

create table if not exists dossier_parties (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references dossiers(id),
  customer_id uuid not null references customers(id),
  party_role_id uuid not null references party_roles(id),
  sort_order int not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  unique(dossier_id, customer_id, party_role_id)
);

create table if not exists dossier_assets (
  dossier_id uuid not null references dossiers(id),
  asset_id uuid not null references assets(id),
  role_code text,
  primary key(dossier_id, asset_id)
);

create table if not exists document_requirements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  service_type_id uuid references service_types(id),
  contract_type_id uuid references contract_types(id),
  code text not null,
  name text not null,
  is_required boolean not null default true,
  is_active boolean not null default true
);

create table if not exists dossier_document_checklist (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references dossiers(id),
  requirement_id uuid not null references document_requirements(id),
  received boolean not null default false,
  verified boolean not null default false,
  note text,
  received_at timestamptz,
  verified_at timestamptz,
  verified_by uuid references profiles(id),
  unique(dossier_id, requirement_id)
);

create table if not exists dossier_step_history (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references dossiers(id),
  from_status text,
  to_status text not null,
  actor_id uuid references profiles(id),
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references dossiers(id),
  title text not null,
  owner_id uuid references profiles(id),
  due_at timestamptz,
  blocker text,
  status text not null default 'OPEN',
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists number_sequences (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  branch_id uuid references branches(id),
  code text not null,
  prefix text not null default '',
  suffix text not null default '',
  reset_rule text not null default 'YEARLY',
  current_value bigint not null default 0,
  scope jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  unique(organization_id, branch_id, code)
);

create table if not exists issued_numbers (
  id uuid primary key default gen_random_uuid(),
  sequence_id uuid not null references number_sequences(id),
  dossier_id uuid not null references dossiers(id),
  numeric_value bigint not null,
  number_text text not null,
  status text not null default 'ACTIVE',
  issued_by uuid references profiles(id),
  issued_at timestamptz not null default now(),
  correction_reason text,
  unique(sequence_id, numeric_value),
  unique(sequence_id, number_text)
);

create table if not exists fee_catalog (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  code text not null,
  name text not null,
  default_amount numeric(18,2),
  is_active boolean not null default true,
  unique(organization_id, code)
);

create table if not exists dossier_fee_items (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references dossiers(id),
  fee_id uuid references fee_catalog(id),
  description text not null,
  quantity numeric(18,2) not null default 1 check (quantity > 0),
  unit_amount numeric(18,2) not null check (unit_amount >= 0),
  total_amount numeric(18,2) generated always as (quantity * unit_amount) stored
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references dossiers(id),
  amount numeric(18,2) not null check (amount > 0),
  method text not null,
  status text not null default 'PAID',
  reference_no text,
  received_by uuid references profiles(id),
  received_at timestamptz not null default now(),
  void_reason text
);

create table if not exists dossier_files (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references dossiers(id),
  file_category text not null,
  storage_bucket text not null,
  storage_path text not null,
  original_name text not null,
  mime_type text,
  size_bytes bigint,
  checksum text,
  uploaded_by uuid references profiles(id),
  uploaded_at timestamptz not null default now(),
  unique(storage_bucket, storage_path)
);

create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  branch_id uuid references branches(id),
  customer_id uuid references customers(id),
  service_type_id uuid references service_types(id),
  scheduled_at timestamptz not null,
  status text not null default 'SCHEDULED',
  note text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  actor_id uuid references profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  reason text,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_entity on audit_logs(entity_type, entity_id, created_at desc);
create index if not exists idx_audit_actor on audit_logs(actor_id, created_at desc);

-- Critical production TODOs:
-- 1. Add auth.users FK for profiles.id in Supabase.
-- 2. Add RLS policies to every tenant-scoped table.
-- 3. Implement atomic SECURITY DEFINER function for issue_number() with strict authorization.
-- 4. Add workflow transition validation function.
-- 5. Add update timestamp triggers.
-- 6. Add private Storage policies.
-- 7. Review exact legal fields and sequence rules with client before final migration.


-- ============================================================
-- V2 REPORT/FINANCE EXTENSION FROM REAL OFFICE REPORT SAMPLES
-- ============================================================
-- Review exact accounting/tax semantics with client. This models management reporting,
-- not a statutory accounting ledger by default.

alter table profiles add column if not exists display_short_code text;
alter table dossiers add column if not exists notary_id uuid references profiles(id);
alter table dossiers add column if not exists report_note text;

create table if not exists financial_accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  branch_id uuid references branches(id),
  code text not null,
  name text not null,
  account_type text not null check (account_type in ('CASH','BANK','OTHER')),
  is_active boolean not null default true,
  unique(organization_id, branch_id, code)
);

create table if not exists expense_categories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  code text not null,
  name text not null,
  parent_id uuid references expense_categories(id),
  is_active boolean not null default true,
  unique(organization_id, code)
);

create table if not exists financial_counterparties (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  counterparty_type text not null default 'OTHER',
  code text,
  name text not null,
  metadata jsonb not null default '{}'::jsonb,
  is_active boolean not null default true
);

create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  branch_id uuid references branches(id),
  expense_date date not null,
  category_id uuid not null references expense_categories(id),
  counterparty_id uuid references financial_counterparties(id),
  financial_account_id uuid references financial_accounts(id),
  description text not null,
  amount numeric(18,2) not null check (amount > 0),
  payment_method text,
  reference_no text,
  status text not null default 'POSTED' check (status in ('DRAFT','POSTED','VOID')),
  note text,
  attachment_file_id uuid references dossier_files(id), -- replace with generic finance_files if dossier_files FK is too restrictive
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  voided_by uuid references profiles(id),
  voided_at timestamptz,
  void_reason text
);
create index if not exists idx_expenses_date on expenses(organization_id, branch_id, expense_date);
create index if not exists idx_expenses_category on expenses(category_id, expense_date);

-- V2: make direct dossier_id optional so one receipt can allocate to many dossiers.
alter table payments alter column dossier_id drop not null;
alter table payments add column if not exists organization_id uuid references organizations(id);
alter table payments add column if not exists branch_id uuid references branches(id);
alter table payments add column if not exists financial_account_id uuid references financial_accounts(id);
alter table payments add column if not exists note text;

create table if not exists payment_allocations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references payments(id),
  dossier_id uuid not null references dossiers(id),
  allocated_amount numeric(18,2) not null check (allocated_amount >= 0),
  note text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  unique(payment_id, dossier_id)
);
create index if not exists idx_payment_alloc_dossier on payment_allocations(dossier_id);
create index if not exists idx_payment_alloc_payment on payment_allocations(payment_id);

create table if not exists period_closings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  branch_id uuid references branches(id),
  period_type text not null check (period_type in ('DAY','MONTH')),
  period_start date not null,
  period_end date not null,
  status text not null default 'CLOSED' check (status in ('CLOSED','REOPENED')),
  summary_json jsonb not null default '{}'::jsonb,
  source_hash text,
  closed_by uuid references profiles(id),
  closed_at timestamptz not null default now(),
  reopened_by uuid references profiles(id),
  reopened_at timestamptz,
  reopen_reason text,
  unique(organization_id, branch_id, period_type, period_start, period_end)
);

create table if not exists report_exports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  branch_id uuid references branches(id),
  report_code text not null,
  format text not null check (format in ('XLSX','PDF','CSV')),
  filter_json jsonb not null default '{}'::jsonb,
  storage_path text,
  status text not null default 'QUEUED' check (status in ('QUEUED','RUNNING','DONE','FAILED')),
  generated_by uuid references profiles(id),
  generated_at timestamptz,
  error_message text,
  created_at timestamptz not null default now()
);

-- Example canonical projections. Adapt issued-number sequence codes to actual client configuration.
create or replace view vw_payment_reconciliation as
select
  p.id as payment_id,
  p.received_at,
  p.amount as payment_amount,
  coalesce(sum(pa.allocated_amount),0)::numeric(18,2) as allocated_amount,
  (p.amount - coalesce(sum(pa.allocated_amount),0))::numeric(18,2) as unallocated_amount,
  p.method,
  p.status,
  p.received_by,
  p.financial_account_id
from payments p
left join payment_allocations pa on pa.payment_id = p.id
group by p.id;

create or replace view vw_monthly_income_expense as
with income as (
  select date_trunc('month', received_at)::date as month_start,
         coalesce(sum(amount),0)::numeric(18,2) as total_income
  from payments where status = 'PAID'
  group by 1
), expense as (
  select date_trunc('month', expense_date)::date as month_start,
         coalesce(sum(amount),0)::numeric(18,2) as total_expense
  from expenses where status = 'POSTED'
  group by 1
)
select coalesce(i.month_start,e.month_start) as month_start,
       coalesce(i.total_income,0)::numeric(18,2) as total_income,
       coalesce(e.total_expense,0)::numeric(18,2) as total_expense,
       (coalesce(i.total_income,0)-coalesce(e.total_expense,0))::numeric(18,2) as management_delta
from income i full join expense e using(month_start);

-- Production TODOs for reports:
-- A. add organization/branch filters to all canonical views (or expose SECURITY DEFINER RPC with tenant checks);
-- B. validate sum(payment_allocations) <= payment.amount using trigger/transaction;
-- C. prevent edits in a closed period except authorized reopen/correction;
-- D. build vw_transaction_register and vw_legal_register after sequence-code and legal-field mapping is confirmed;
-- E. store expense attachments in a generic private file table instead of dossier_files if finance files are independent;
-- F. RLS: finance and PII reports require separate permissions (REPORT_FINANCE, REPORT_LEGAL_PII, REPORT_EXPORT).
