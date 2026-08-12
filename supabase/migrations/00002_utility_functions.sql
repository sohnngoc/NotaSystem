-- =============================================================================
-- 00002_utility_functions.sql
-- Shared utility functions used across all migrations
-- =============================================================================

-- ---------------------------------------------------------------------------
-- fn_normalize_vietnamese
-- Strips Vietnamese diacritics, lowercases, and trims for search normalization.
-- IMMUTABLE: safe for use in index definitions.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_normalize_vietnamese(input text)
RETURNS text
LANGUAGE sql
IMMUTABLE STRICT
SET search_path = public, pg_temp
AS $$
  SELECT lower(unaccent(trim(input)))
$$;

-- ---------------------------------------------------------------------------
-- fn_set_updated_at
-- Auto-updates updated_at on every UPDATE. Attached as BEFORE UPDATE trigger.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
