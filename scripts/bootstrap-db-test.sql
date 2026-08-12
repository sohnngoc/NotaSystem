-- =============================================================================
-- scripts/bootstrap-db-test.sql
-- Bootstraps pgTAP on a dedicated TEST Supabase project.
--
-- Run ONCE against the Supabase TEST project before running any pgTAP suites.
-- This is NOT a production migration — it belongs in the TEST project only.
--
-- Usage:
--   psql "$SUPABASE_TEST_DB_URL" -f scripts/bootstrap-db-test.sql
--
-- Supabase Cloud includes pgTAP pre-installed. This script:
--   1. Enables the pgtap extension
--   2. Verifies the version
--   3. Confirms connectivity to notasys schema
-- =============================================================================

-- Enable pgTAP (pre-installed on Supabase Cloud, including free tier)
CREATE EXTENSION IF NOT EXISTS pgtap SCHEMA public;

-- Verify
DO $$
DECLARE
  _ver text;
BEGIN
  SELECT pgtap_version() INTO _ver;
  RAISE NOTICE 'pgTAP bootstrap OK — version %', _ver;
END $$;

-- Verify schema connectivity
DO $$
DECLARE
  _tbl_count int;
BEGIN
  SELECT COUNT(*) INTO _tbl_count
  FROM information_schema.tables
  WHERE table_schema = 'public'
    AND table_type = 'BASE TABLE';

  IF _tbl_count < 20 THEN
    RAISE EXCEPTION 'bootstrap-db-test.sql: Expected ≥20 public tables, found %. '
      'Have migrations been applied? Run scripts/apply-migrations.sh first.', _tbl_count;
  END IF;

  RAISE NOTICE 'Schema connectivity OK — % public tables found', _tbl_count;
END $$;
