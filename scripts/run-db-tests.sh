#!/usr/bin/env bash
# =============================================================================
# scripts/run-db-tests.sh
# Runs all NotaSys pgTAP test suites against a Supabase Cloud TEST project.
#
# Requires:
#   SUPABASE_TEST_DB_URL  — Session Pooler PostgreSQL URL (port 5432)
#                           Format: postgresql://postgres.[ref]:[password]@[host]:5432/postgres
#
# Usage (local):
#   export SUPABASE_TEST_DB_URL="postgresql://..."
#   ./scripts/run-db-tests.sh
#
# Usage (CI):
#   env SUPABASE_TEST_DB_URL=${{ secrets.SUPABASE_TEST_DB_URL }} ./scripts/run-db-tests.sh
# =============================================================================

set -euo pipefail

DB_URL="${SUPABASE_TEST_DB_URL:?Error: SUPABASE_TEST_DB_URL is not set}"

TESTS=(
  "supabase/tests/01_schema_integrity.sql"
  "supabase/tests/02_rls_tests.sql"
  "supabase/tests/03_rpc_tests.sql"
  "supabase/tests/08_number_targets_test.sql"
  "supabase/tests/09_auth_rls_test.sql"
)

PASS=0
FAIL=0
ERRORS=()

echo "============================================================"
echo "NotaSys pgTAP Test Suite"
echo "Target: ${DB_URL%%@*}@***"
echo "============================================================"

for TEST_FILE in "${TESTS[@]}"; do
  if [[ ! -f "$TEST_FILE" ]]; then
    echo "  SKIP  $TEST_FILE (file not found)"
    continue
  fi

  echo ""
  echo "--- Running: $TEST_FILE ---"
  # Run test, capture output; fail if psql exits non-zero
  OUTPUT=$(psql "$DB_URL" -v ON_ERROR_STOP=0 -f "$TEST_FILE" 2>&1)
  EXIT_CODE=$?

  echo "$OUTPUT"

  # Check for pgTAP failures in output
  if echo "$OUTPUT" | grep -qE "^not ok|# Failed test|Looks like you failed"; then
    echo "  FAIL  $TEST_FILE"
    FAIL=$((FAIL + 1))
    ERRORS+=("$TEST_FILE")
  elif [[ $EXIT_CODE -ne 0 ]]; then
    echo "  ERROR $TEST_FILE (psql exit $EXIT_CODE)"
    FAIL=$((FAIL + 1))
    ERRORS+=("$TEST_FILE")
  else
    echo "  PASS  $TEST_FILE"
    PASS=$((PASS + 1))
  fi
done

echo ""
echo "============================================================"
echo "Results: ${PASS} passed, ${FAIL} failed"
echo "============================================================"

if [[ ${#ERRORS[@]} -gt 0 ]]; then
  echo "Failed suites:"
  for e in "${ERRORS[@]}"; do
    echo "  - $e"
  done
  exit 1
fi

echo "ALL PASS"
exit 0
