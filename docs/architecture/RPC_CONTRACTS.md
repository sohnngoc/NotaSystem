# NotaSys v2 — RPC Contracts

> Authoritative contracts for all SECURITY DEFINER RPCs and critical
> database functions. P0-S2 implements these exactly.

---

## 1. `rpc_issue_number`

### 1.1 Signature

```sql
CREATE OR REPLACE FUNCTION rpc_issue_number(
  _sequence_code  text,         -- e.g., 'NOTARY', 'CERT', 'COPY', 'TRANS'
  _dossier_id     uuid,         -- the dossier receiving the number
  _actor_id       uuid,         -- auth.uid() of the caller
  _idempotency_key uuid DEFAULT NULL  -- optional client-generated UUID for retry safety
) RETURNS TABLE (
  issued_number_id  uuid,
  number_text       text,
  numeric_value     bigint,
  already_existed   boolean      -- true if idempotent retry returned existing number
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
```

### 1.2 Behavior

1. **Resolve org**: `_org_id := (SELECT organization_id FROM profiles WHERE id = _actor_id)`. RAISE if NULL.

2. **Permission check**: `fn_has_permission(_actor_id, 'number.issue')`. RAISE `'unauthorized'` if false.

3. **Idempotency check**: If `_idempotency_key IS NOT NULL`, check `issued_numbers` for existing row with matching `(sequence_id, dossier_id)` where `status = 'ACTIVE'`. If found, RETURN with `already_existed = true`.

4. **Also check**: If dossier already has an ACTIVE number for this sequence code, RETURN existing with `already_existed = true`. This prevents double-issuance.

5. **Resolve sequence**: `SELECT * FROM number_sequences WHERE organization_id = _org_id AND code = _sequence_code AND is_active = true FOR UPDATE`. RAISE `'sequence_not_found'` if NULL.

6. **Compute reset key**: Based on `reset_rule`:
   - `YEARLY` → `to_char(now(), 'YYYY')`
   - `MONTHLY` → `to_char(now(), 'YYYY-MM')`
   - `DAILY` → `to_char(now(), 'YYYY-MM-DD')`
   - `NONE` → `''`

7. **Reset detection**: If `current_reset_key <> computed_reset_key`, reset `current_value` to 0 and update `current_reset_key`.

8. **Increment**: `current_value := current_value + 1`.

9. **Format number**: Combine `prefix || separator || lpad(current_value::text, pad_width, '0') || suffix`. Include reset key components as configured (e.g., year in prefix).

10. **Insert `issued_numbers`**: With `sequence_id`, `dossier_id`, `numeric_value`, `number_text`, `reset_key`, `issued_by = _actor_id`.

11. **Update `number_sequences`**: Set `current_value` and `current_reset_key`.

12. **Update `dossiers`**: Set `issued_at = now()` where `id = _dossier_id`.

13. **Audit**: INSERT into `audit_logs` with action `'NUMBER_ISSUED'`, entity_type `'issued_number'`, after_data containing the issued number details.

14. **RETURN** the new row.

### 1.3 Error Codes

| Condition                               | Error                                                                             |
| --------------------------------------- | --------------------------------------------------------------------------------- |
| No profile for actor                    | `RAISE EXCEPTION 'unauthorized: no profile' USING ERRCODE = 'P0001'`              |
| Missing permission                      | `RAISE EXCEPTION 'unauthorized: missing number.issue' USING ERRCODE = 'P0002'`    |
| Sequence not found                      | `RAISE EXCEPTION 'sequence_not_found: %', _sequence_code USING ERRCODE = 'P0003'` |
| Dossier not found in org                | `RAISE EXCEPTION 'dossier_not_found' USING ERRCODE = 'P0004'`                     |
| Duplicate number (constraint violation) | PostgreSQL unique violation `23505` — should not happen if logic is correct       |

### 1.4 Concurrency

- `SELECT ... FOR UPDATE` on `number_sequences` serializes concurrent calls.
- Two concurrent `rpc_issue_number()` calls for the same sequence will queue; the second waits for the first to commit/rollback.
- No deadlock risk (single row lock, always the same table).
- Expected wait time: < 100ms under normal load.

### 1.5 Testing Contract

- Sequential issuance: call twice, get N and N+1.
- Uniqueness: 20 concurrent calls produce 20 unique numbers.
- Idempotency: calling twice for same dossier returns same number with `already_existed = true`.
- Reset: calling after year boundary resets counter.
- Permission: call without `number.issue` fails.
- Cross-org: cannot issue number for dossier in different org.

---

## 2. `rpc_transition_dossier`

### 2.1 Signature

```sql
CREATE OR REPLACE FUNCTION rpc_transition_dossier(
  _dossier_id       uuid,
  _target_status    text,
  _actor_id         uuid,
  _reason           text DEFAULT NULL,
  _assignment        jsonb DEFAULT NULL  -- { "owner_id": uuid, "notary_id": uuid }
) RETURNS TABLE (
  success           boolean,
  dossier_id        uuid,
  from_status       text,
  to_status         text,
  step_history_id   uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
```

### 2.2 Valid Transitions

#### Notary/Contract FSM

| From                | To                  | Permission           | Guard                      | Reason Required |
| ------------------- | ------------------- | -------------------- | -------------------------- | --------------- |
| `NEW`               | `ENTERING`          | `dossier.transition` | —                          | No              |
| `NEW`               | `CANCELLED`         | `dossier.cancel`     | —                          | Yes             |
| `ENTERING`          | `DRAFTING`          | `dossier.transition` | —                          | No              |
| `ENTERING`          | `WAITING_DOCUMENTS` | `dossier.transition` | —                          | Yes             |
| `ENTERING`          | `CANCELLED`         | `dossier.cancel`     | —                          | Yes             |
| `DRAFTING`          | `READY_FOR_REVIEW`  | `dossier.transition` | `guard_checklist_complete` | No              |
| `DRAFTING`          | `WAITING_DOCUMENTS` | `dossier.transition` | —                          | Yes             |
| `DRAFTING`          | `CANCELLED`         | `dossier.cancel`     | —                          | Yes             |
| `WAITING_DOCUMENTS` | `ENTERING`          | `dossier.transition` | —                          | No              |
| `WAITING_DOCUMENTS` | `DRAFTING`          | `dossier.transition` | —                          | No              |
| `WAITING_DOCUMENTS` | `READY_FOR_REVIEW`  | `dossier.transition` | `guard_checklist_complete` | No              |
| `WAITING_DOCUMENTS` | `CANCELLED`         | `dossier.cancel`     | —                          | Yes             |
| `READY_FOR_REVIEW`  | `WAITING_SIGN`      | `dossier.approve`    | —                          | No              |
| `WAITING_SIGN`      | `SIGNED`            | `dossier.sign`       | —                          | No              |
| `SIGNED`            | `ISSUED`            | `dossier.transition` | `guard_has_issued_number`  | No              |
| `ISSUED`            | `WAITING_ARCHIVE`   | `dossier.transition` | —                          | No              |
| `WAITING_ARCHIVE`   | `COMPLETED`         | `dossier.transition` | `guard_archive_complete`   | No              |
| `COMPLETED`         | `REOPENED`          | `dossier.reopen`     | —                          | Yes             |
| `REOPENED`          | `ENTERING`          | `dossier.transition` | —                          | No              |
| `REOPENED`          | `DRAFTING`          | `dossier.transition` | —                          | No              |

#### Fast Service FSM

| From               | To                 | Permission           | Guard                     | Reason Required |
| ------------------ | ------------------ | -------------------- | ------------------------- | --------------- |
| `RECEIVED`         | `PROCESSING`       | `dossier.transition` | —                         | No              |
| `RECEIVED`         | `CANCELLED`        | `dossier.cancel`     | —                         | Yes             |
| `PROCESSING`       | `WAITING_CUSTOMER` | `dossier.transition` | —                         | Yes             |
| `PROCESSING`       | `READY`            | `dossier.transition` | —                         | No              |
| `PROCESSING`       | `CANCELLED`        | `dossier.cancel`     | —                         | Yes             |
| `WAITING_CUSTOMER` | `PROCESSING`       | `dossier.transition` | —                         | No              |
| `READY`            | `ISSUED`           | `dossier.transition` | `guard_has_issued_number` | No              |
| `ISSUED`           | `ARCHIVED`         | `dossier.transition` | —                         | No              |

### 2.3 Guards

| Guard                      | Check                                                                                        |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| `guard_checklist_complete` | All required items in `dossier_document_checklist` have `received = true`                    |
| `guard_has_issued_number`  | `EXISTS (SELECT 1 FROM issued_numbers WHERE dossier_id = _dossier_id AND status = 'ACTIVE')` |
| `guard_archive_complete`   | `dossiers.archive_status IN ('STORED', 'VERIFIED')`                                          |

### 2.4 Behavior

1. **Resolve org**: From `_actor_id`. RAISE if not found.

2. **Load dossier**: `SELECT * FROM dossiers WHERE id = _dossier_id AND organization_id = _org_id`. RAISE if not found.

3. **Determine FSM**: Check `service_types.is_fast_service` via `dossier.service_type_id` to select the correct transition table.

4. **Validate transition**: Look up `(_current_status, _target_status)` in the transition table. RAISE `'invalid_transition'` if not found.

5. **Permission check**: Validate the required permission for this transition. RAISE `'unauthorized'` if missing.

6. **Reason check**: If transition requires reason and `_reason IS NULL`, RAISE `'reason_required'`.

7. **Guard check**: Execute the guard function if defined. RAISE `'guard_failed: {guard_name}'` if guard returns false.

8. **Concurrency protection**: `UPDATE dossiers SET status = _target_status WHERE id = _dossier_id AND status = _current_status`. If `FOUND = false`, the status has changed since we read it — RAISE `'concurrent_modification'`.

9. **Update denormalized fields**: Set `current_step_code`, `next_action` based on the new status. Set `completed_at = now()` if target is COMPLETED/ARCHIVED. Set `updated_by = _actor_id`, `updated_at = now()`.

10. **Assignment**: If `_assignment` is provided, update `owner_id` and/or `notary_id`.

11. **Step history**: INSERT into `dossier_step_history`.

12. **Task management**: Close open tasks for previous step. Create task for new step if applicable.

13. **Audit**: INSERT into `audit_logs` with action `'STATUS_TRANSITIONED'`, before/after status snapshots.

14. **RETURN** success row.

### 2.5 Error Codes

| Condition               | ERRCODE |
| ----------------------- | ------- |
| Invalid transition      | `P0010` |
| Unauthorized            | `P0011` |
| Reason required         | `P0012` |
| Guard failed            | `P0013` |
| Concurrent modification | `P0014` |
| Dossier not found       | `P0015` |

### 2.6 Testing Contract

- Valid transitions: test every row in the FSM tables above.
- Invalid transitions: test representative invalid pairs (e.g., NEW→SIGNED, COMPLETED→NEW).
- Guard failure: DRAFTING→READY_FOR_REVIEW with incomplete checklist must fail.
- Permission: CCV-only transitions fail for NV.
- Reason: CANCELLED without reason fails.
- Concurrency: two simultaneous transitions on same dossier — one succeeds, one gets `concurrent_modification`.
- Idempotency: transitioning to current status returns success (no-op).

---

## 3. `rpc_allocate_payment`

### 3.1 Signature

```sql
CREATE OR REPLACE FUNCTION rpc_allocate_payment(
  _payment_id     uuid,
  _allocations    jsonb,    -- [{ "dossier_id": uuid, "amount": numeric, "note": text }]
  _actor_id       uuid
) RETURNS TABLE (
  allocation_count  int,
  total_allocated   numeric(18,2),
  remaining         numeric(18,2)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
```

### 3.2 Behavior

1. Resolve org, check `payment.allocate` permission.
2. Load payment, verify `status = 'PAID'` and `organization_id` matches.
3. Calculate current total allocated: `SUM(allocated_amount) FROM payment_allocations WHERE payment_id = _payment_id`.
4. Calculate new total: current + sum of new allocations.
5. Validate: `new_total <= payment.amount`. RAISE `'allocation_exceeds_payment'` if violated.
6. Validate each dossier exists in the same org.
7. INSERT `payment_allocations` for each entry (ON CONFLICT do nothing for idempotency).
8. Recalculate `payment_status` for each affected dossier:
   - Compute `total_fees = SUM(dossier_fee_items.total_amount)` for the dossier.
   - Compute `total_allocated = SUM(payment_allocations.allocated_amount)` for the dossier (from PAID payments only).
   - Set `payment_status` = `UNPAID` if 0, `PARTIAL` if < total_fees, `PAID` if ≥ total_fees.
9. Audit log.
10. RETURN summary.

### 3.3 Testing Contract

- Single allocation: 1 payment → 1 dossier, payment_status updated.
- Multi allocation: 1 payment → 2 dossiers, both payment_statuses updated.
- Over-allocation rejected: sum > payment.amount fails.
- Idempotency: duplicate allocation ignored.
- Void payment: allocations to voided payment rejected.

---

## 4. `rpc_void_payment`

### 4.1 Signature

```sql
CREATE OR REPLACE FUNCTION rpc_void_payment(
  _payment_id   uuid,
  _reason       text,
  _actor_id     uuid
) RETURNS boolean
```

### 4.2 Behavior

1. Permission check: `payment.void`.
2. Load payment, verify `status = 'PAID'` and org matches.
3. Update `payments SET status = 'VOID', void_reason = _reason, voided_by = _actor_id, voided_at = now()`.
4. Recalculate `payment_status` for ALL dossiers that had allocations from this payment (exclude voided payment's allocations from sum).
5. Audit log with before/after.
6. RETURN true.

---

## 5. `rpc_close_period`

### 5.1 Signature

```sql
CREATE OR REPLACE FUNCTION rpc_close_period(
  _period_type    text,       -- 'DAY' or 'MONTH'
  _period_start   date,
  _period_end     date,
  _actor_id       uuid,
  _branch_id      uuid DEFAULT NULL
) RETURNS TABLE (
  period_closing_id  uuid,
  summary_json       jsonb,
  already_closed     boolean
)
```

### 5.2 Behavior

1. Permission check: `report.period_close`.
2. Resolve org.
3. Idempotency: check if period already closed (unique constraint). If found with `status = 'CLOSED'`, return with `already_closed = true`.
4. Compute summary snapshot:
   - Total payments in period (PAID status, received_at within range).
   - Total expenses in period (POSTED status, expense_date within range).
   - Count of dossiers issued in period.
   - Management delta.
5. Compute source_hash: MD5 of concatenated payment IDs + expense IDs in period (for later drift detection).
6. INSERT `period_closings`.
7. Audit log.
8. RETURN.

### 5.3 Impact

After a period is closed:

- Application layer checks `period_closings` before allowing:
  - New payments with `received_at` in the closed period.
  - New expenses with `expense_date` in the closed period.
  - Edits to existing payments/expenses in the closed period.
- The check is at the application layer, not a DB constraint, because
  the exact date mapping is complex (payment.received_at vs display date).

---

## 6. `rpc_correct_number`

### 6.1 Signature

```sql
CREATE OR REPLACE FUNCTION rpc_correct_number(
  _issued_number_id   uuid,     -- the number to void
  _reason             text,     -- mandatory
  _reissue            boolean,  -- true = allocate a new number on the same sequence
  _actor_id           uuid
) RETURNS TABLE (
  voided_number_id    uuid,
  voided_number_text  text,
  new_number_id       uuid,       -- null if _reissue = false
  new_number_text     text        -- null if _reissue = false
)
```

### 6.2 Behavior

1. Permission check: `number.correct` (or `number.void` if `_reissue = false`).
2. Load issued number, verify org, verify `status = 'ACTIVE'`.
3. Void the existing number: `UPDATE issued_numbers SET status = 'VOID', void_reason = _reason, voided_by = _actor_id, voided_at = now()`.
4. If `_reissue = true`:
   - Call the same logic as `rpc_issue_number()` for the same sequence and dossier.
   - Set `replaces_id = _issued_number_id` on the new number.
5. If `_reissue = false`:
   - Clear `dossiers.issued_at` if no other ACTIVE numbers exist for the dossier.
6. Audit log with action `'NUMBER_CORRECTED'` or `'NUMBER_VOIDED'`.
7. RETURN.

---

## 7. `rpc_create_dossier`

### 7.1 Signature

```sql
CREATE OR REPLACE FUNCTION rpc_create_dossier(
  _dossier_data   jsonb,    -- { service_type_id, contract_type_id?, branch_id?, ... }
  _actor_id       uuid
) RETURNS TABLE (
  dossier_id      uuid,
  dossier_code    text
)
```

### 7.2 Behavior

1. Permission check: `dossier.create`.
2. Resolve org.
3. Generate `dossier_code` (sequence or timestamp-based, configurable).
4. Determine initial status from service type: `NEW` (notary) or `RECEIVED` (fast service).
5. INSERT `dossiers`.
6. Auto-populate `dossier_document_checklist` from matching `document_requirements` for the service/contract type.
7. INSERT initial `dossier_step_history` entry (from_status = NULL, to_status = initial).
8. Audit log.
9. RETURN.
