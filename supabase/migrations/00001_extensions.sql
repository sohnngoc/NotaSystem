-- =============================================================================
-- 00001_extensions.sql
-- Enable required PostgreSQL extensions
-- =============================================================================

-- UUID generation (gen_random_uuid)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Trigram indexes for Vietnamese fuzzy text search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Diacritics stripping for Vietnamese name normalization
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Exclusion constraints for period overlap prevention
CREATE EXTENSION IF NOT EXISTS btree_gist;
