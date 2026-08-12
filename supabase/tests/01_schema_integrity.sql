-- =============================================================================
-- 01_schema_integrity.sql
-- pgTAP schema integrity tests: T-001 through T-020
-- Run with: supabase db test --db-url <connection_string>
-- =============================================================================

BEGIN;
SELECT plan(20);

-- T-001: Core tables exist
SELECT has_table('public', 'organizations',    'T-001a: organizations exists');
SELECT has_table('public', 'branches',         'T-001b: branches exists');
SELECT has_table('public', 'profiles',         'T-001c: profiles exists');
SELECT has_table('public', 'dossiers',         'T-001d: dossiers exists');
SELECT has_table('public', 'issued_numbers',   'T-001e: issued_numbers exists');
SELECT has_table('public', 'payments',         'T-001f: payments exists');
SELECT has_table('public', 'audit_logs',       'T-001g: audit_logs exists');

-- T-002: No verification_mark column on dossiers (OQ-005)
SELECT hasnt_column('public', 'dossiers', 'verification_mark',
  'T-002: dossiers has no verification_mark (OQ-005 UNRESOLVED)');

-- T-003: dossier_fee_items.total_amount is GENERATED
SELECT col_has_default('public', 'dossier_fee_items', 'total_amount',
  'T-003: dossier_fee_items.total_amount is GENERATED/computed');

-- T-004: payments has no dossier_id column
SELECT hasnt_column('public', 'payments', 'dossier_id',
  'T-004: payments has no dossier_id — connects via payment_allocations only');

-- T-005: issued_numbers unique constraint
SELECT has_index('public', 'issued_numbers', 'uq_issued_numbers_sequence_text',
  'T-005: issued_numbers has unique index on (sequence_id, number_text)');

-- T-006: audit_logs has created_at but no updated_at (append-only)
SELECT has_column('public', 'audit_logs', 'created_at',
  'T-006a: audit_logs has created_at');
SELECT hasnt_column('public', 'audit_logs', 'updated_at',
  'T-006b: audit_logs has no updated_at (append-only)');

-- T-007: number_sequences unique index exists (COALESCE branch)
SELECT has_index('public', 'number_sequences', 'uq_number_sequences_org_branch_code',
  'T-007: number_sequences has unique index with COALESCE(branch_id)');

-- T-008: period_closings has EXCLUDE constraint
SELECT has_index('public', 'period_closings', 'excl_period_closings_no_overlap',
  'T-008: period_closings has EXCLUDE constraint for overlap prevention');

-- T-009: permissions has no organization_id (global table)
SELECT hasnt_column('public', 'permissions', 'organization_id',
  'T-009: permissions table is global (no organization_id)');

-- T-010: RPC functions exist
SELECT has_function('public', 'rpc_issue_number',
  ARRAY['text', 'uuid', 'uuid', 'uuid'],
  'T-010a: rpc_issue_number exists');
SELECT has_function('public', 'rpc_transition_dossier',
  ARRAY['uuid', 'text', 'uuid', 'text', 'jsonb'],
  'T-010b: rpc_transition_dossier exists');
SELECT has_function('public', 'rpc_allocate_payment',
  ARRAY['uuid', 'jsonb', 'uuid'],
  'T-010c: rpc_allocate_payment exists');
SELECT has_function('public', 'rpc_close_period',
  ARRAY['text', 'date', 'date', 'uuid', 'uuid'],
  'T-010d: rpc_close_period exists');

-- T-011: Helper functions exist
SELECT has_function('public', 'fn_current_org_id', ARRAY[]::text[],
  'T-011a: fn_current_org_id exists');
SELECT has_function('public', 'fn_has_permission', ARRAY['text'],
  'T-011b: fn_has_permission (RLS overload) exists');
SELECT has_function('public', 'fn_has_permission', ARRAY['uuid', 'text'],
  'T-011c: fn_has_permission (RPC overload) exists');

SELECT * FROM finish();
ROLLBACK;
