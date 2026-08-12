#!/usr/bin/env bash
# =============================================================================
# scripts/apply-migrations.sh
# Applies all NotaSys migrations to the linked Supabase project and
# optionally generates TypeScript database types.
#
# Supabase project: prztwexbafefsfutrrfs
#
# Requires:
#   SUPABASE_ACCESS_TOKEN   — Personal access token
#   SUPABASE_PROJECT_REF    — prztwexbafefsfutrrfs
#   SUPABASE_DB_PASSWORD    — Database password
#
# Optional:
#   SUPABASE_TEST_DB_URL    — If set, applies seed.sql after push
#   GENERATE_TYPES          — If "true", generates src/types/database.ts
#
# Usage:
#   export SUPABASE_ACCESS_TOKEN="..."
#   export SUPABASE_PROJECT_REF="prztwexbafefsfutrrfs"
#   export SUPABASE_DB_PASSWORD="..."
#   ./scripts/apply-migrations.sh
# =============================================================================

set -euo pipefail

ACCESS_TOKEN="${SUPABASE_ACCESS_TOKEN:?Error: SUPABASE_ACCESS_TOKEN is not set}"
PROJECT_REF="${SUPABASE_PROJECT_REF:?Error: SUPABASE_PROJECT_REF is not set}"
DB_PASSWORD="${SUPABASE_DB_PASSWORD:?Error: SUPABASE_DB_PASSWORD is not set}"

GENERATE_TYPES="${GENERATE_TYPES:-false}"
TEST_DB_URL="${SUPABASE_TEST_DB_URL:-}"

echo "============================================================"
echo "NotaSys — Apply Migrations"
echo "Project: $PROJECT_REF"
echo "============================================================"

# Ensure Supabase CLI is available
if ! command -v supabase &>/dev/null; then
  echo "Installing Supabase CLI..."
  npm install -g supabase
fi

# Link to the project
echo ""
echo "--- Linking to Supabase project $PROJECT_REF ---"
SUPABASE_ACCESS_TOKEN="$ACCESS_TOKEN" supabase link \
  --project-ref "$PROJECT_REF" \
  --password "$DB_PASSWORD"

# Push migrations
echo ""
echo "--- Pushing migrations ---"
SUPABASE_ACCESS_TOKEN="$ACCESS_TOKEN" supabase db push \
  --password "$DB_PASSWORD"
echo "Migrations applied."

# Apply seed (only when TEST_DB_URL is explicitly provided)
if [[ -n "$TEST_DB_URL" ]]; then
  echo ""
  echo "--- Applying seed data ---"
  psql "$TEST_DB_URL" -f supabase/seed.sql
  echo "Seed applied."

  echo ""
  echo "--- Bootstrapping pgTAP ---"
  psql "$TEST_DB_URL" -f scripts/bootstrap-db-test.sql
  echo "pgTAP bootstrapped."
fi

# Generate TypeScript types
if [[ "$GENERATE_TYPES" == "true" ]]; then
  echo ""
  echo "--- Generating TypeScript types ---"
  SUPABASE_ACCESS_TOKEN="$ACCESS_TOKEN" supabase gen types typescript \
    --project-id "$PROJECT_REF" \
    --schema public \
    > src/types/database.ts
  echo "Types written to src/types/database.ts"
fi

echo ""
echo "============================================================"
echo "apply-migrations.sh: DONE"
echo "============================================================"
