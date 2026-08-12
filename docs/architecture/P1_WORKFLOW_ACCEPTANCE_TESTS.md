# P1 — Workflow Acceptance Tests

> Authoritative acceptance criteria for Phase 1 implementation.
> Every test must pass before Phase 1 is approved. Tests are written as
> specifications, not implementations — the implementing agent chooses
> test framework (Vitest, Playwright, or pgTAP as appropriate).

---

## 1. Test Categories

| Category                   | Layer       | Framework             | Count |
| -------------------------- | ----------- | --------------------- | ----- |
| FSM transition correctness | Service/DB  | Vitest + Supabase RPC | 20    |
| Guard validation           | Service/DB  | Vitest + Supabase RPC | 5     |
| Permission enforcement     | Service/DB  | Vitest + Supabase RPC | 6     |
| Concurrency protection     | DB          | Direct SQL or Vitest  | 3     |
| Task lifecycle             | Service     | Vitest                | 6     |
| UI interaction flows       | E2E         | Playwright            | 10    |
| Board/list rendering       | Component   | Vitest + RTL          | 4     |
| Fast service flows         | Service/E2E | Vitest + Playwright   | 6     |

---

## 2. Notary Dossier FSM Tests

### AT-W01: Happy Path — Full Lifecycle

**Precondition**: Authenticated user with ADMIN role. Service type NOTARY.
Contract type MUA_BAN. One customer exists.

**Steps**:

1. Call `rpc_create_dossier({ service_type_id: NOTARY, contract_type_id: MUA_BAN })`
2. Assert dossier created with `status = 'NEW'`
3. Assert `dossier_step_history` has entry `NULL → NEW`
4. Transition NEW → ENTERING
5. Assert `status = 'ENTERING'`
6. Assert step_history records `NEW → ENTERING`
7. Transition ENTERING → DRAFTING
8. Assert `status = 'DRAFTING'`
9. Mark all checklist items as `received = true`
10. Transition DRAFTING → READY_FOR_REVIEW
11. Assert guard_checklist_complete passed
12. Transition READY_FOR_REVIEW → WAITING_SIGN (requires `dossier.approve`)
13. Transition WAITING_SIGN → SIGNED (requires `dossier.sign`)
14. Call `rpc_issue_number('NOTARY', dossier_id, actor_id)`
15. Assert `issued_numbers` row created with status='ACTIVE'
16. Transition SIGNED → ISSUED (guard_has_issued_number)
17. Assert `issued_at IS NOT NULL`
18. Transition ISSUED → WAITING_ARCHIVE
19. Set `archive_status = 'STORED'`
20. Transition WAITING_ARCHIVE → COMPLETED (guard_archive_complete)
21. Assert `completed_at IS NOT NULL`
22. Assert `status = 'COMPLETED'`
23. Count `dossier_step_history` entries = 10 (creation + 9 transitions)

**Expected**: All transitions succeed in sequence.

---

### AT-W02: Invalid Transition Rejection

**Steps**:

1. Create dossier (status = NEW)
2. Attempt transition NEW → SIGNED
3. Assert EXCEPTION with ERRCODE 'P0010' (invalid_transition)
4. Assert dossier status remains NEW
5. Attempt transition NEW → ISSUED
6. Assert EXCEPTION with ERRCODE 'P0010'

**Expected**: Invalid transitions are rejected with specific error code.

---

### AT-W03: WAITING_DOCUMENTS Round-Trip

**Steps**:

1. Create and transition to ENTERING
2. Transition ENTERING → WAITING_DOCUMENTS with reason "Thiếu CCCD"
3. Assert `status = 'WAITING_DOCUMENTS'`
4. Assert `step_history.reason = 'Thiếu CCCD'`
5. Transition WAITING_DOCUMENTS → ENTERING
6. Assert `status = 'ENTERING'`
7. Transition ENTERING → DRAFTING
8. Transition DRAFTING → WAITING_DOCUMENTS with reason "Thiếu CNQSDĐ"
9. Assert new step_history entry with reason "Thiếu CNQSDĐ"
10. Transition WAITING_DOCUMENTS → DRAFTING
11. Assert `status = 'DRAFTING'`

**Expected**: Round-trip through WAITING_DOCUMENTS works from both
ENTERING and DRAFTING, preserving reason in step_history.

---

### AT-W04: WAITING_DOCUMENTS → READY_FOR_REVIEW Direct

**Steps**:

1. Create dossier, transition to DRAFTING
2. Mark all checklist items received
3. Transition DRAFTING → WAITING_DOCUMENTS with reason
4. Transition WAITING_DOCUMENTS → READY_FOR_REVIEW
5. Assert `status = 'READY_FOR_REVIEW'`

**Expected**: Direct transition from WAITING_DOCUMENTS to
READY_FOR_REVIEW succeeds when guard passes.

---

### AT-W05: Cancellation from Multiple States

**Steps**:

1. Create dossier (NEW) → cancel with reason → assert CANCELLED
2. Create dossier → ENTERING → cancel with reason → assert CANCELLED
3. Create dossier → ENTERING → DRAFTING → cancel → assert CANCELLED
4. Create dossier → transition to WAITING_DOCUMENTS → cancel → assert CANCELLED
5. Attempt cancel from SIGNED → assert P0010 (invalid)
6. Attempt cancel from ISSUED → assert P0010 (invalid)
7. Attempt cancel from COMPLETED → assert P0010 (invalid)

**Expected**: Cancel valid from NEW, ENTERING, DRAFTING,
WAITING_DOCUMENTS. Invalid from READY_FOR_REVIEW onwards (except via REOPEN).

---

### AT-W06: Reopen Flow

**Steps**:

1. Complete a dossier (full happy path to COMPLETED)
2. Transition COMPLETED → REOPENED with reason "Lỗi số liệu"
3. Assert `status = 'REOPENED'`, step_history records reason
4. Transition REOPENED → ENTERING
5. Assert `status = 'ENTERING'`
6. Continue workflow normally back to COMPLETED

**Expected**: Reopen creates a new cycle, full audit trail preserved.

---

### AT-W07: Idempotent Transition

**Steps**:

1. Create dossier in ENTERING status
2. Call `rpc_transition_dossier(id, 'ENTERING', actor_id)`
3. Assert success = true, from_status = 'ENTERING', to_status = 'ENTERING'
4. Assert NO new step_history entry created
5. Assert dossier status unchanged

**Expected**: Transitioning to current state is idempotent (no error,
no side effects).

---

### AT-W08: CANCELLED Is Terminal

**Steps**:

1. Create and cancel a dossier
2. Attempt any transition from CANCELLED (ENTERING, NEW, REOPENED, etc.)
3. Assert all fail with P0010

**Expected**: CANCELLED is a terminal state with no outbound transitions.

---

## 3. Guard Tests

### AT-G01: guard_checklist_complete

**Steps**:

1. Create dossier with 3 auto-populated checklist items
2. Mark 2 of 3 as received
3. Attempt DRAFTING → READY_FOR_REVIEW
4. Assert EXCEPTION P0013 "guard_checklist_complete"
5. Mark remaining item as received
6. Retry transition
7. Assert success

**Expected**: Guard blocks until ALL checklist items received.

---

### AT-G02: guard_has_issued_number

**Steps**:

1. Transition dossier to SIGNED status
2. Attempt SIGNED → ISSUED WITHOUT calling rpc_issue_number
3. Assert EXCEPTION P0013 "guard_has_issued_number"
4. Call rpc_issue_number
5. Retry SIGNED → ISSUED
6. Assert success

**Expected**: Guard blocks transition until an ACTIVE issued number exists.

---

### AT-G03: guard_archive_complete

**Steps**:

1. Transition dossier to WAITING_ARCHIVE
2. Assert archive_status = 'NOT_SCANNED' (default)
3. Attempt WAITING_ARCHIVE → COMPLETED
4. Assert EXCEPTION P0013 "guard_archive_complete"
5. Update archive_status = 'STORED'
6. Retry transition
7. Assert success

**Expected**: Guard blocks until archive_status IN ('STORED', 'VERIFIED').

---

### AT-G04: guard_checklist_complete with Empty Checklist

**Steps**:

1. Create dossier with no matching document_requirements (empty checklist)
2. Transition to DRAFTING
3. Attempt DRAFTING → READY_FOR_REVIEW
4. Assert success (no items = all received = vacuously true)

**Expected**: Empty checklist passes the guard (NOT EXISTS returns true
when subquery has no rows).

---

### AT-G05: guard_has_issued_number After Void

**Steps**:

1. Issue a number for a dossier
2. Void the number via `rpc_correct_number` WITHOUT reissue
3. Transition to state requiring guard_has_issued_number
4. Assert EXCEPTION P0013

**Expected**: Voided numbers don't satisfy the guard.

---

## 4. Permission Tests

### AT-P01: dossier.create Required

**Steps**:

1. Authenticate as user with NO `dossier.create` permission
2. Call `rpc_create_dossier`
3. Assert EXCEPTION P0002 "unauthorized: missing dossier.create"

**Expected**: Missing permission blocks dossier creation.

---

### AT-P02: dossier.sign Restricted to CCV

**Steps**:

1. Authenticate as NOTARY_STAFF (has dossier.transition but NOT dossier.sign)
2. Transition dossier to WAITING_SIGN
3. Attempt WAITING_SIGN → SIGNED
4. Assert EXCEPTION P0011 "unauthorized: missing dossier.sign"
5. Authenticate as NOTARY (has dossier.sign)
6. Retry WAITING_SIGN → SIGNED
7. Assert success

**Expected**: Only users with dossier.sign can execute signing transition.

---

### AT-P03: dossier.approve Required for Review

**Steps**:

1. Authenticate as NOTARY_STAFF
2. Attempt READY_FOR_REVIEW → WAITING_SIGN
3. Assert EXCEPTION P0011 (NV lacks dossier.approve)
4. Authenticate as NOTARY (has dossier.approve)
5. Retry
6. Assert success

---

### AT-P04: dossier.cancel and dossier.reopen

**Steps**:

1. Authenticate as NOTARY_STAFF
2. Attempt to cancel dossier
3. Assert EXCEPTION (NV lacks dossier.cancel)
4. Authenticate as MANAGER (has dossier.cancel + dossier.reopen)
5. Cancel succeeds
6. For reopen: complete a dossier as ADMIN, then reopen as MANAGER
7. Assert success

---

### AT-P05: number.issue Permission

**Steps**:

1. Authenticate as CASHIER (no number.issue)
2. Call `rpc_issue_number`
3. Assert EXCEPTION P0002
4. Authenticate as NOTARY_STAFF (has number.issue)
5. Retry
6. Assert success

---

### AT-P06: Org Isolation

**Steps**:

1. Create two organizations with separate users
2. User from org A creates a dossier
3. User from org B attempts to transition that dossier
4. Assert EXCEPTION P0015 "dossier_not_found" (not visible to other org)

**Expected**: RLS org isolation is enforced at the RPC level.

---

## 5. Concurrency Tests

### AT-C01: Optimistic Concurrency on Transition

**Steps**:

1. Create dossier in ENTERING status
2. Simulate two concurrent transition calls:
   - Call A: ENTERING → DRAFTING
   - Call B: ENTERING → WAITING_DOCUMENTS
3. One succeeds, one fails with P0014 "concurrent_modification"
4. Assert dossier is in exactly one target state

**Expected**: The `WHERE status = _dossier.status` clause prevents
both transitions from succeeding.

---

### AT-C02: Pessimistic Lock on Number Issuance

**Steps**:

1. Create two dossiers
2. Call `rpc_issue_number` concurrently for both dossiers, same sequence
3. Both succeed
4. Assert issued numbers have consecutive numeric_value (N, N+1)
5. Assert NO duplicate number_text values

**Expected**: `SELECT FOR UPDATE` serializes number issuance.

---

### AT-C03: Allocation Sum Enforcement

**Steps**:

1. Create payment with amount = 100,000
2. Call `rpc_allocate_payment` for dossier A with 60,000
3. Call `rpc_allocate_payment` for dossier B with 50,000
4. Assert second call fails with P0041 "allocation_exceeds_payment"
5. Verify first allocation exists, second does not

---

## 6. Task Lifecycle Tests

### AT-T01: Workflow Task Auto-Creation

**Steps**:

1. Create dossier, transition NEW → ENTERING
2. Assert task created: title = "Nhập thông tin hồ sơ", status = OPEN
3. Transition ENTERING → DRAFTING
4. Assert "Nhập thông tin hồ sơ" closed (DONE)
5. Assert new task: "Soạn thảo hợp đồng", status = OPEN

> Note: If task creation is app-layer only, test the service layer.

---

### AT-T02: Manual Task CRUD

**Steps**:

1. Create a manual task on a dossier
2. Assert task visible in task list
3. Update task status to IN_PROGRESS
4. Update task status to DONE
5. Assert completed_at set

---

### AT-T03: Task Cancellation on Dossier Cancel

**Steps**:

1. Create dossier with 2 open tasks
2. Cancel the dossier
3. Assert both tasks set to CANCELLED

---

### AT-T04: Duplicate Task Prevention

**Steps**:

1. Create dossier, transition to ENTERING
2. Task "Nhập thông tin hồ sơ" created
3. Manually create another task with same title
4. Transition to DRAFTING and back to ENTERING
5. Assert only ONE "Nhập thông tin hồ sơ" task exists (not duplicated)

---

### AT-T05: Task Owner Assignment

**Steps**:

1. Create dossier with owner_id = User A
2. Transition NEW → ENTERING
3. Assert created task.owner_id = User A
4. Reassign dossier to User B
5. Create new transition task
6. Assert new task.owner_id = User B (follows dossier owner)

---

### AT-T06: Task Persistence Across WAITING_DOCUMENTS

**Steps**:

1. Create dossier with task in ENTERING
2. Transition to WAITING_DOCUMENTS
3. Assert original task still OPEN (not closed)
4. New "Bổ sung giấy tờ" task created
5. Transition back to ENTERING
6. Assert "Bổ sung giấy tờ" → DONE
7. Assert original task still OPEN

---

## 7. Fast Service FSM Tests

### AT-FS01: Happy Path — Certification

**Steps**:

1. Create dossier with service_type = CERTIFICATION (is_fast_service=true)
2. Assert initial status = 'RECEIVED' (not NEW)
3. Transition RECEIVED → PROCESSING
4. Transition PROCESSING → READY
5. Call `rpc_issue_number('CERT', dossier_id, actor_id)`
6. Transition READY → ISSUED
7. Transition ISSUED → ARCHIVED
8. Assert `completed_at IS NOT NULL`

**Expected**: Full fast-service lifecycle completes.

---

### AT-FS02: WAITING_CUSTOMER Round-Trip

**Steps**:

1. Create fast-service dossier, transition to PROCESSING
2. Transition PROCESSING → WAITING_CUSTOMER with reason
3. Assert reason in step_history
4. Transition WAITING_CUSTOMER → PROCESSING
5. Continue to READY → ISSUED → ARCHIVED

---

### AT-FS03: Fast Service Cancellation

**Steps**:

1. Create fast-service dossier (RECEIVED)
2. Cancel with reason → assert CANCELLED
3. Create another, transition to PROCESSING
4. Cancel → assert CANCELLED
5. Create another, transition to READY
6. Attempt cancel → assert P0010 (invalid)

---

### AT-FS04: Wrong FSM Rejection

**Steps**:

1. Create notary dossier (is_fast_service = false)
2. Assert initial status = 'NEW' (not RECEIVED)
3. Attempt transition NEW → PROCESSING
4. Assert P0010 (PROCESSING is fast-service only)

5. Create fast-service dossier
6. Assert initial status = 'RECEIVED'
7. Attempt transition RECEIVED → ENTERING
8. Assert P0010 (ENTERING is notary only)

---

### AT-FS05: Correct Sequence Code per Service Type

**Steps**:

1. Create CERTIFICATION dossier, issue with code 'CERT'
2. Assert issued_numbers.sequence_id matches CERT sequence
3. Create CERTIFIED_COPY dossier, issue with code 'COPY'
4. Assert correct sequence
5. Create TRANSLATION dossier, issue with code 'TRANS'
6. Assert correct sequence

---

### AT-FS06: Fast Service Number Sequence Independence

**Steps**:

1. Issue 3 CERT numbers (values 1, 2, 3)
2. Issue 2 COPY numbers (values 1, 2)
3. Assert CERT sequence current_value = 3
4. Assert COPY sequence current_value = 2
5. Sequences are independent

---

## 8. UI Interaction Tests (Playwright)

### AT-UI01: Dossier Creation from Intake

**Steps**:

1. Navigate to `/intake`
2. Click "+ Hồ sơ mới"
3. Select service type "Công chứng"
4. Select contract type "Mua bán"
5. Search and select a customer
6. Click "Tạo hồ sơ"
7. Assert redirected to `/dossiers/[id]`
8. Assert workspace shows status = NEW

---

### AT-UI02: Workflow Board Navigation

**Steps**:

1. Navigate to `/dossiers`
2. Switch to Board view
3. Assert columns visible (Mới, Nhập liệu, Soạn thảo, ...)
4. Assert card count badges match
5. Click a card
6. Assert navigated to dossier workspace

---

### AT-UI03: Transition with Reason Dialog

**Steps**:

1. Navigate to a dossier in ENTERING state
2. Click "Chờ bổ sung giấy tờ"
3. Assert dialog appears with reason field
4. Assert confirm button disabled (reason empty)
5. Type "Thiếu CCCD"
6. Assert confirm button enabled
7. Click confirm
8. Assert status badge updates to "Chờ bổ sung GT"

---

### AT-UI04: Guard Failure Display

**Steps**:

1. Navigate to dossier in DRAFTING state
2. Ensure NOT all checklist items received
3. Click "Gửi duyệt"
4. Assert error toast: "Chưa nhận đủ giấy tờ theo yêu cầu"
5. Assert status remains DRAFTING

---

### AT-UI05: Checklist Toggle

**Steps**:

1. Navigate to dossier workspace, Giấy tờ tab
2. Assert checklist items displayed
3. Toggle "CCCD Bên bán" to received
4. Assert checkbox becomes checked
5. Assert guard status indicator updates

---

### AT-UI06: Assignment Change

**Steps**:

1. Navigate to dossier workspace
2. In sidebar, click CCV dropdown
3. Select a different notary
4. Assert assignment saved (toast confirmation)
5. Refresh page, assert assignment persisted

---

### AT-UI07: Filter and Search on Dossier List

**Steps**:

1. Navigate to `/dossiers`
2. Type dossier code in search
3. Assert table filters to matching dossier
4. Clear search
5. Select status filter "Đang soạn thảo"
6. Assert only DRAFTING dossiers shown
7. Assert URL params updated

---

### AT-UI08: Fast Service Quick Flow

**Steps**:

1. Navigate to `/certification`
2. Click "+ Mới"
3. Create certification dossier
4. Assert redirected to workspace with RECEIVED status
5. Click "Bắt đầu xử lý"
6. Assert PROCESSING
7. Click "Hoàn tất" → READY
8. Issue number (via UI)
9. Assert ISSUED
10. Click "Lưu trữ" → ARCHIVED

---

### AT-UI09: Permission-Based UI Hiding

**Steps**:

1. Login as RECEPTIONIST
2. Assert "Bắt đầu nhập liệu" button visible (has dossier.create)
3. Assert "Hủy hồ sơ" button NOT visible (lacks dossier.cancel)
4. Assert sidebar shows Tiếp nhận, Hồ sơ
5. Assert sidebar hides Quản trị, Báo cáo

---

### AT-UI10: Concurrent Modification Handling

**Steps**:

1. Open dossier workspace in two tabs (simulated)
2. In Tab A, transition NEW → ENTERING
3. In Tab B, attempt transition NEW → ENTERING
4. Tab B shows error: "Hồ sơ đã được cập nhật bởi người khác"
5. Tab B shows [Tải lại] button
6. Click [Tải lại], assert workspace refreshes with ENTERING status

---

## 9. Number Issuance Tests

### AT-N01: Basic Number Issuance

**Steps**:

1. Create NOTARY dossier, transition to SIGNED
2. Call `rpc_issue_number('NOTARY', dossier_id, actor_id)`
3. Assert returned number_text matches format (e.g., "000001")
4. Assert `dossiers.issued_at` set
5. Assert `issued_numbers.status = 'ACTIVE'`
6. Assert audit_log entry for NUMBER_ISSUED

---

### AT-N02: Idempotent Number Issuance

**Steps**:

1. Issue a number for dossier
2. Call `rpc_issue_number` again for same dossier + sequence
3. Assert `already_existed = true`
4. Assert same number_text returned
5. Assert NO new row in issued_numbers

---

### AT-N03: Number Reset on Year Boundary

**Steps**:

1. Issue numbers until current_value = 5
2. Simulate year change (set current_reset_key to previous year)
3. Issue new number
4. Assert new number starts at 1
5. Assert reset_key updated to current year

> Note: May need to manipulate DB state directly for year boundary testing.

---

### AT-N04: Number Void and Correction

**Steps**:

1. Issue number (text = "000001")
2. Call `rpc_correct_number(id, "Sai thông tin", reissue=true, actor_id)`
3. Assert original number status = 'VOID'
4. Assert new number created with next value
5. Assert new number.replaces_id = voided number id
6. Assert audit log entries for both VOID and ISSUE

---

## 10. Integration Scenario Tests

### AT-INT01: Dossier with Payments

**Steps**:

1. Create dossier, add 2 fee items (200K + 100K = 300K total)
2. Assert payment_status = 'UNPAID'
3. Create payment of 200K
4. Allocate 200K to dossier
5. Assert payment_status = 'PARTIAL'
6. Create payment of 100K
7. Allocate 100K to dossier
8. Assert payment_status = 'PAID'
9. Void first payment
10. Assert payment_status = 'PARTIAL' (only 100K remains)

---

### AT-INT02: Appointment → Dossier Flow

**Steps**:

1. Create appointment for customer
2. Check in appointment (status = ARRIVED)
3. Create dossier from appointment
4. Assert appointment.dossier_id linked
5. Assert dossier has customer info from appointment

---

### AT-INT03: Multi-Dossier Payment Allocation

**Steps**:

1. Create 2 dossiers with fees
2. Create one payment covering both
3. Allocate to both dossiers
4. Assert both dossiers' payment_status updated
5. Assert allocation sum ≤ payment amount
