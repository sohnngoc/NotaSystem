#!/usr/bin/env bash
# =============================================================================
# scripts/run-concurrency-test.sh
# True parallel concurrency test against Supabase Cloud TEST project.
#
# Tests:
#   Part A: 100 requests, 20 parallel workers, SAME sequence
#           → requires: distinct = 100, duplicates = 0
#   Part B: 20 parallel requests, SAME idempotency key (same dossier_id)
#           → requires: issued records = 1, sequence increment = 1
#
# Requires:
#   SUPABASE_TEST_DB_URL  — Session Pooler PostgreSQL URL (port 5432)
#
# Usage:
#   export SUPABASE_TEST_DB_URL="postgresql://..."
#   ./scripts/run-concurrency-test.sh
# =============================================================================

set -euo pipefail

DB_URL="${SUPABASE_TEST_DB_URL:?Error: SUPABASE_TEST_DB_URL is not set}"

# Unique run ID to isolate this test run's data
TEST_RUN_ID="cr-$(date +%Y%m%d%H%M%S)-$$"

WORKERS=20
REQUESTS_PER_WORKER=5  # 20 workers × 5 = 100 total
TOTAL_REQUESTS=$((WORKERS * REQUESTS_PER_WORKER))

TMPDIR_LOCAL=$(mktemp -d)
RESULTS_DIR="$TMPDIR_LOCAL/results"
mkdir -p "$RESULTS_DIR"

echo "============================================================"
echo "NotaSys TRUE Concurrency Test"
echo "Run ID:  $TEST_RUN_ID"
echo "Workers: $WORKERS"
echo "Total:   $TOTAL_REQUESTS requests"
echo "Target:  ${DB_URL%%@*}@***"
echo "============================================================"

# ---------------------------------------------------------------------------
# SETUP: Create test org, branch, sequence, actor, and dossiers
# ---------------------------------------------------------------------------
echo ""
echo "--- SETUP: Creating test fixtures ---"

SETUP_SQL=$(cat <<EOSQL
DO \$\$
DECLARE
  _run_id  text := '$TEST_RUN_ID';
  _org_id  uuid;
  _br_id   uuid;
  _svc_id  uuid;
  _actor   uuid;
  _seq_id  uuid;
  _dos_id  uuid;
BEGIN
  -- Generate deterministic UUIDs for this run using MD5
  _org_id  := md5(_run_id || '-org')::uuid;
  _br_id   := md5(_run_id || '-br')::uuid;
  _svc_id  := md5(_run_id || '-svc')::uuid;
  _actor   := md5(_run_id || '-actor')::uuid;

  -- Organization
  INSERT INTO organizations (id, name, short_name, is_active)
  VALUES (_org_id, 'Concurrency Test Org ' || _run_id, 'CTO-' || left(_run_id,8), true)
  ON CONFLICT DO NOTHING;

  -- Branch
  INSERT INTO branches (id, organization_id, code, name, is_active)
  VALUES (_br_id, _org_id, 'MAIN', 'Main Branch', true)
  ON CONFLICT DO NOTHING;

  -- Service type (NOTARY = not fast, uses NOTARY sequence)
  INSERT INTO service_types (id, organization_id, code, name, category, is_fast_service, is_active)
  VALUES (_svc_id, _org_id, 'NOTARY', 'Công chứng', 'NOTARY', false, true)
  ON CONFLICT DO NOTHING;

  -- Role
  INSERT INTO roles (organization_id, code, name, description)
  VALUES (_org_id, 'ADMIN', 'Admin', 'Admin')
  ON CONFLICT DO NOTHING;

  -- Actor profile
  INSERT INTO profiles (id, organization_id, branch_id, full_name, is_active)
  VALUES (_actor, _org_id, _br_id, 'Concurrency Test Actor', true)
  ON CONFLICT DO NOTHING;

  -- Assign ADMIN role
  INSERT INTO user_roles (user_id, role_id)
  SELECT _actor, id FROM roles WHERE organization_id = _org_id AND code = 'ADMIN'
  ON CONFLICT DO NOTHING;

  -- NOTARY number sequence for this org/branch
  INSERT INTO number_sequences (
    organization_id, branch_id, sequence_code, prefix, suffix,
    padding, current_value, reset_period, fiscal_year, fiscal_month, is_active
  ) VALUES (
    _org_id, _br_id, 'NOTARY', 'CC', '',
    4, 0, 'YEARLY', EXTRACT(YEAR FROM now())::int, NULL, true
  )
  ON CONFLICT DO NOTHING;

  -- Create 100 dossiers for Part A
  FOR i IN 1..$TOTAL_REQUESTS LOOP
    _dos_id := md5(_run_id || '-dos-' || i)::uuid;
    INSERT INTO dossiers (
      id, organization_id, branch_id, dossier_code, service_type_id,
      status, payment_status, archive_status, created_by, updated_by
    ) VALUES (
      _dos_id, _org_id, _br_id,
      'CR-DOS-' || _run_id || '-' || i,
      _svc_id,
      'NEW', 'UNPAID', 'NOT_SCANNED', _actor, _actor
    ) ON CONFLICT DO NOTHING;
  END LOOP;

  RAISE NOTICE 'Setup complete for run %', _run_id;
END \$\$;
EOSQL
)

psql "$DB_URL" -c "$SETUP_SQL"
echo "Setup OK"

# ---------------------------------------------------------------------------
# PART A: 20 workers × 5 requests each = 100 unique dossiers
# ---------------------------------------------------------------------------
echo ""
echo "--- PART A: 100 requests / 20 parallel workers ---"

worker_func() {
  local WORKER_ID="$1"
  local START_IDX=$(( (WORKER_ID - 1) * REQUESTS_PER_WORKER + 1 ))
  local END_IDX=$(( WORKER_ID * REQUESTS_PER_WORKER ))
  local OUT_FILE="$RESULTS_DIR/worker_${WORKER_ID}.txt"

  for i in $(seq "$START_IDX" "$END_IDX"); do
    local DOS_UUID
    DOS_UUID=$(psql "$DB_URL" -tAc "SELECT md5('${TEST_RUN_ID}-dos-${i}')::uuid")
    local ACTOR_UUID
    ACTOR_UUID=$(psql "$DB_URL" -tAc "SELECT md5('${TEST_RUN_ID}-actor')::uuid")

    RESULT=$(psql "$DB_URL" -tAc \
      "SELECT issued_number_id, number_text, already_existed
       FROM rpc_issue_number('NOTARY', '${DOS_UUID}', '${ACTOR_UUID}', NULL)
       LIMIT 1" 2>&1)
    echo "$RESULT" >> "$OUT_FILE"
  done
}

export -f worker_func
export DB_URL TEST_RUN_ID REQUESTS_PER_WORKER RESULTS_DIR

# Launch all workers in parallel
PIDS=()
for w in $(seq 1 $WORKERS); do
  worker_func "$w" &
  PIDS+=($!)
done

# Wait for all workers
for pid in "${PIDS[@]}"; do
  wait "$pid"
done

echo "All workers finished. Analyzing results..."

# ---------------------------------------------------------------------------
# VALIDATE PART A
# ---------------------------------------------------------------------------
VALIDATE_A=$(cat <<EOSQL
DO \$\$
DECLARE
  _run_id    text := '$TEST_RUN_ID';
  _org_id    uuid := md5('$TEST_RUN_ID' || '-org')::uuid;
  _seq_id    uuid;
  _total     int;
  _distinct  int;
  _dups      int;
  _min_val   bigint;
  _max_val   bigint;
BEGIN
  SELECT id INTO _seq_id
  FROM number_sequences
  WHERE organization_id = _org_id AND sequence_code = 'NOTARY';

  SELECT
    COUNT(*)::int,
    COUNT(DISTINCT number_text)::int,
    MIN(numeric_value),
    MAX(numeric_value)
  INTO _total, _distinct, _min_val, _max_val
  FROM issued_numbers
  WHERE sequence_id = _seq_id
    AND status = 'ACTIVE';

  _dups := _total - _distinct;

  RAISE NOTICE '=== PART A CONCURRENCY RESULTS ===';
  RAISE NOTICE 'Total issued    : %', _total;
  RAISE NOTICE 'Distinct numbers: %', _distinct;
  RAISE NOTICE 'Duplicates      : %', _dups;
  RAISE NOTICE 'Numeric range   : [%, %]', _min_val, _max_val;

  IF _total <> $TOTAL_REQUESTS THEN
    RAISE EXCEPTION 'PART A FAIL: Expected % issued numbers, got %', $TOTAL_REQUESTS, _total;
  END IF;

  IF _dups <> 0 THEN
    RAISE EXCEPTION 'PART A FAIL: % DUPLICATES DETECTED — concurrency control failed', _dups;
  END IF;

  RAISE NOTICE 'PART A PASS: % distinct numbers, 0 duplicates', _distinct;
END \$\$;
EOSQL
)

psql "$DB_URL" -c "$VALIDATE_A"

# ---------------------------------------------------------------------------
# PART B: 20 parallel requests, SAME dossier (idempotency)
# ---------------------------------------------------------------------------
echo ""
echo "--- PART B: 20 parallel requests, same idempotency key ---"

IDEM_DOS_UUID=$(psql "$DB_URL" -tAc "SELECT md5('${TEST_RUN_ID}-dos-1')::uuid")
ACTOR_UUID=$(psql "$DB_URL" -tAc "SELECT md5('${TEST_RUN_ID}-actor')::uuid")

# Record sequence value before
SEQ_BEFORE=$(psql "$DB_URL" -tAc \
  "SELECT current_value FROM number_sequences
   WHERE organization_id = md5('${TEST_RUN_ID}-org')::uuid AND sequence_code = 'NOTARY'")

IDEM_PIDS=()
for i in $(seq 1 20); do
  psql "$DB_URL" -tAc \
    "SELECT issued_number_id FROM rpc_issue_number('NOTARY', '${IDEM_DOS_UUID}', '${ACTOR_UUID}', NULL)" \
    > "$RESULTS_DIR/idem_${i}.txt" 2>&1 &
  IDEM_PIDS+=($!)
done

for pid in "${IDEM_PIDS[@]}"; do
  wait "$pid"
done

SEQ_AFTER=$(psql "$DB_URL" -tAc \
  "SELECT current_value FROM number_sequences
   WHERE organization_id = md5('${TEST_RUN_ID}-org')::uuid AND sequence_code = 'NOTARY'")

VALIDATE_B=$(cat <<EOSQL
DO \$\$
DECLARE
  _run_id      text  := '$TEST_RUN_ID';
  _dos_id      uuid  := md5('$TEST_RUN_ID' || '-dos-1')::uuid;
  _issued_cnt  int;
  _seq_before  bigint := $SEQ_BEFORE;
  _seq_after   bigint := $SEQ_AFTER;
  _seq_delta   bigint;
BEGIN
  SELECT COUNT(*)::int INTO _issued_cnt
  FROM issued_numbers
  WHERE dossier_id = _dos_id AND status = 'ACTIVE';

  _seq_delta := _seq_after - _seq_before;

  RAISE NOTICE '=== PART B IDEMPOTENCY RESULTS ===';
  RAISE NOTICE 'Issued records  : %', _issued_cnt;
  RAISE NOTICE 'Sequence before : %', _seq_before;
  RAISE NOTICE 'Sequence after  : %', _seq_after;
  RAISE NOTICE 'Sequence delta  : %', _seq_delta;

  IF _issued_cnt <> 1 THEN
    RAISE EXCEPTION 'PART B FAIL: Expected 1 issued record, got % (idempotency violated)', _issued_cnt;
  END IF;

  IF _seq_delta <> 1 THEN
    RAISE EXCEPTION 'PART B FAIL: Sequence incremented % times (expected 1)', _seq_delta;
  END IF;

  RAISE NOTICE 'PART B PASS: issued=1, seq_delta=1';
END \$\$;
EOSQL
)

psql "$DB_URL" -c "$VALIDATE_B"

# ---------------------------------------------------------------------------
# CLEANUP: Remove only this test run's data
# ---------------------------------------------------------------------------
echo ""
echo "--- CLEANUP: Removing test run $TEST_RUN_ID data ---"

CLEANUP_SQL=$(cat <<EOSQL
DO \$\$
DECLARE
  _org_id uuid := md5('$TEST_RUN_ID' || '-org')::uuid;
  _seq_id uuid;
BEGIN
  SELECT id INTO _seq_id FROM number_sequences WHERE organization_id = _org_id;

  DELETE FROM issued_numbers      WHERE sequence_id = _seq_id;
  DELETE FROM payment_allocations WHERE dossier_id IN (SELECT id FROM dossiers WHERE organization_id = _org_id);
  DELETE FROM dossier_fee_items   WHERE dossier_id IN (SELECT id FROM dossiers WHERE organization_id = _org_id);
  DELETE FROM dossiers            WHERE organization_id = _org_id;
  DELETE FROM number_sequences    WHERE organization_id = _org_id;
  DELETE FROM user_roles          WHERE user_id IN (SELECT id FROM profiles WHERE organization_id = _org_id);
  DELETE FROM profiles            WHERE organization_id = _org_id;
  DELETE FROM roles               WHERE organization_id = _org_id;
  DELETE FROM service_types       WHERE organization_id = _org_id;
  DELETE FROM branches            WHERE organization_id = _org_id;
  DELETE FROM organizations       WHERE id = _org_id;

  RAISE NOTICE 'Cleanup complete for run $TEST_RUN_ID';
END \$\$;
EOSQL
)

psql "$DB_URL" -c "$CLEANUP_SQL"

# Cleanup tmpdir
rm -rf "$TMPDIR_LOCAL"

echo ""
echo "============================================================"
echo "CONCURRENCY TEST: PASS"
echo "  Part A: $TOTAL_REQUESTS requests, $WORKERS workers — 0 duplicates"
echo "  Part B: 20 parallel retries — 1 issued record, 1 seq increment"
echo "============================================================"
exit 0
