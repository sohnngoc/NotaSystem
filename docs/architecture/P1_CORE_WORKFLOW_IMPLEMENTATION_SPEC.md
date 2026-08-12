# P1 — Core Workflow Implementation Specification

> Phase 1 authoritative workflow, state-machine, task, and assignment
> design. All implementation must follow this spec. Deviations require
> explicit approval.

---

## 1. Dossier FSM — Notary/Contract Workflow

### 1.1 State Diagram

```
NEW → ENTERING → DRAFTING → READY_FOR_REVIEW → WAITING_SIGN → SIGNED → ISSUED → WAITING_ARCHIVE → COMPLETED
                    ↕                                                                                    ↓
              WAITING_DOCUMENTS                                                                      REOPENED
                                                                                                    ↓       ↓
                                                                                               ENTERING  DRAFTING

Any of NEW, ENTERING, DRAFTING, WAITING_DOCUMENTS → CANCELLED
```

### 1.2 Complete Transition Table

Every valid transition for the Notary/Contract dossier FSM. The DB RPC
`rpc_transition_dossier()` is authoritative. This table documents the
full implementation contract for the UI.

#### T-D01: NEW → ENTERING

| Field                 | Value                                                            |
| --------------------- | ---------------------------------------------------------------- |
| **from_state**        | `NEW`                                                            |
| **to_state**          | `ENTERING`                                                       |
| **Vietnamese label**  | Mới → Đang nhập liệu                                             |
| **Action label**      | Bắt đầu nhập liệu                                                |
| **Permission**        | `dossier.transition`                                             |
| **Required fields**   | None additional                                                  |
| **Guard**             | None                                                             |
| **Reason required**   | No                                                               |
| **Who may perform**   | Owner, NV, Manager, Admin                                        |
| **Owner behavior**    | If not set, prompt to assign                                     |
| **Notary behavior**   | No change                                                        |
| **Tasks to close**    | None                                                             |
| **Tasks to create**   | "Nhập thông tin hồ sơ" (OPEN, owner = dossier.owner_id)          |
| **Due date behavior** | No change                                                        |
| **Blocker behavior**  | No change                                                        |
| **Audit event**       | `STATUS_TRANSITIONED`                                            |
| **next_action**       | Nhập đầy đủ thông tin bên tham gia, tài sản, giấy tờ             |
| **current_step_code** | `ENTERING`                                                       |
| **UI success**        | Toast "Đã bắt đầu nhập liệu", redirect to dossier workspace      |
| **Failure message**   | Không thể chuyển trạng thái. Hồ sơ đã được xử lý bởi người khác. |

---

#### T-D02: NEW → CANCELLED

| Field                 | Value                                          |
| --------------------- | ---------------------------------------------- |
| **from_state**        | `NEW`                                          |
| **to_state**          | `CANCELLED`                                    |
| **Vietnamese label**  | Mới → Đã hủy                                   |
| **Action label**      | Hủy hồ sơ                                      |
| **Permission**        | `dossier.cancel`                               |
| **Required fields**   | `reason` (text, min 10 chars)                  |
| **Guard**             | None                                           |
| **Reason required**   | **Yes**                                        |
| **Who may perform**   | Manager, Admin                                 |
| **Owner behavior**    | No change                                      |
| **Notary behavior**   | No change                                      |
| **Tasks to close**    | All OPEN/IN_PROGRESS → CANCELLED               |
| **Tasks to create**   | None                                           |
| **Due date behavior** | No change (preserved for history)              |
| **Blocker behavior**  | Cleared                                        |
| **Audit event**       | `STATUS_TRANSITIONED` with reason              |
| **next_action**       | (none)                                         |
| **current_step_code** | `CANCELLED`                                    |
| **UI success**        | Toast "Đã hủy hồ sơ", redirect to dossier list |
| **Failure message**   | Không thể hủy. Vui lòng cung cấp lý do hủy.    |

---

#### T-D03: ENTERING → DRAFTING

| Field                 | Value                                                 |
| --------------------- | ----------------------------------------------------- |
| **from_state**        | `ENTERING`                                            |
| **to_state**          | `DRAFTING`                                            |
| **Vietnamese label**  | Đang nhập liệu → Đang soạn thảo                       |
| **Action label**      | Chuyển sang soạn thảo                                 |
| **Permission**        | `dossier.transition`                                  |
| **Required fields**   | None                                                  |
| **Guard**             | None                                                  |
| **Reason required**   | No                                                    |
| **Who may perform**   | Owner, NV, Manager, Admin                             |
| **Owner behavior**    | No change                                             |
| **Notary behavior**   | No change                                             |
| **Tasks to close**    | "Nhập thông tin hồ sơ" → DONE                         |
| **Tasks to create**   | "Soạn thảo hợp đồng" (OPEN, owner = dossier.owner_id) |
| **Due date behavior** | No change                                             |
| **Blocker behavior**  | No change                                             |
| **Audit event**       | `STATUS_TRANSITIONED`                                 |
| **next_action**       | Soạn thảo hợp đồng/văn bản công chứng                 |
| **current_step_code** | `DRAFTING`                                            |
| **UI success**        | Toast "Đã chuyển sang soạn thảo"                      |
| **Failure message**   | Không thể chuyển trạng thái.                          |

---

#### T-D04: ENTERING → WAITING_DOCUMENTS

| Field                 | Value                                                        |
| --------------------- | ------------------------------------------------------------ |
| **from_state**        | `ENTERING`                                                   |
| **to_state**          | `WAITING_DOCUMENTS`                                          |
| **Vietnamese label**  | Đang nhập liệu → Chờ bổ sung giấy tờ                         |
| **Action label**      | Chờ bổ sung giấy tờ                                          |
| **Permission**        | `dossier.transition`                                         |
| **Required fields**   | `reason` (text describing missing documents)                 |
| **Guard**             | None                                                         |
| **Reason required**   | **Yes**                                                      |
| **Who may perform**   | Owner, NV, Manager, Admin                                    |
| **Owner behavior**    | No change                                                    |
| **Notary behavior**   | No change                                                    |
| **Tasks to close**    | None (current tasks suspended, not closed)                   |
| **Tasks to create**   | "Bổ sung giấy tờ: [reason]" (OPEN, owner = dossier.owner_id) |
| **Due date behavior** | No change                                                    |
| **Blocker behavior**  | Set `blocker = reason` on dossier metadata via step_history  |
| **Audit event**       | `STATUS_TRANSITIONED` with reason                            |
| **next_action**       | Liên hệ khách hàng bổ sung giấy tờ còn thiếu                 |
| **current_step_code** | `WAITING_DOCUMENTS`                                          |
| **UI success**        | Toast "Đang chờ bổ sung giấy tờ"                             |
| **Failure message**   | Vui lòng nhập lý do chờ giấy tờ.                             |

---

#### T-D05: ENTERING → CANCELLED

| Field                                       | Value       |
| ------------------------------------------- | ----------- |
| **from_state**                              | `ENTERING`  |
| **to_state**                                | `CANCELLED` |
| Same contract as T-D02 except `from_state`. |

---

#### T-D06: DRAFTING → READY_FOR_REVIEW

| Field                 | Value                                                                                                       |
| --------------------- | ----------------------------------------------------------------------------------------------------------- |
| **from_state**        | `DRAFTING`                                                                                                  |
| **to_state**          | `READY_FOR_REVIEW`                                                                                          |
| **Vietnamese label**  | Đang soạn thảo → Sẵn sàng duyệt                                                                             |
| **Action label**      | Hoàn tất soạn thảo — Gửi duyệt                                                                              |
| **Permission**        | `dossier.transition`                                                                                        |
| **Required fields**   | None                                                                                                        |
| **Guard**             | `guard_checklist_complete` — all required items in `dossier_document_checklist` must have `received = true` |
| **Reason required**   | No                                                                                                          |
| **Who may perform**   | Owner, NV, Manager, Admin                                                                                   |
| **Owner behavior**    | No change                                                                                                   |
| **Notary behavior**   | Must be assigned before this point (UI warning, not guard)                                                  |
| **Tasks to close**    | "Soạn thảo hợp đồng" → DONE                                                                                 |
| **Tasks to create**   | "Duyệt hồ sơ" (OPEN, owner = dossier.notary_id or Manager)                                                  |
| **Due date behavior** | No change                                                                                                   |
| **Blocker behavior**  | No change                                                                                                   |
| **Audit event**       | `STATUS_TRANSITIONED`                                                                                       |
| **next_action**       | Công chứng viên / Trưởng phòng duyệt hồ sơ                                                                  |
| **current_step_code** | `READY_FOR_REVIEW`                                                                                          |
| **UI success**        | Toast "Hồ sơ đã gửi duyệt"                                                                                  |
| **Failure message**   | Chưa nhận đủ giấy tờ theo yêu cầu. Vui lòng kiểm tra mục Giấy tờ.                                           |

---

#### T-D07: DRAFTING → WAITING_DOCUMENTS

Same contract as T-D04 except `from_state = DRAFTING`.

Previous step: DRAFTING (preserved in `dossier_step_history`).

---

#### T-D08: DRAFTING → CANCELLED

Same contract as T-D02 except `from_state`.

---

#### T-D09: WAITING_DOCUMENTS → ENTERING

| Field                 | Value                                                   |
| --------------------- | ------------------------------------------------------- |
| **from_state**        | `WAITING_DOCUMENTS`                                     |
| **to_state**          | `ENTERING`                                              |
| **Vietnamese label**  | Chờ bổ sung giấy tờ → Đang nhập liệu                    |
| **Action label**      | Quay lại nhập liệu                                      |
| **Permission**        | `dossier.transition`                                    |
| **Required fields**   | None                                                    |
| **Guard**             | None                                                    |
| **Reason required**   | No                                                      |
| **Who may perform**   | Owner, NV, Manager, Admin                               |
| **Owner behavior**    | No change                                               |
| **Notary behavior**   | No change                                               |
| **Tasks to close**    | "Bổ sung giấy tờ" → DONE                                |
| **Tasks to create**   | "Nhập thông tin hồ sơ" (OPEN, owner = dossier.owner_id) |
| **Due date behavior** | No change                                               |
| **Blocker behavior**  | Cleared                                                 |
| **Audit event**       | `STATUS_TRANSITIONED`                                   |
| **next_action**       | Nhập đầy đủ thông tin bên tham gia, tài sản, giấy tờ    |
| **current_step_code** | `ENTERING`                                              |
| **UI success**        | Toast "Đã quay lại nhập liệu"                           |
| **Failure message**   | Không thể chuyển trạng thái.                            |

---

#### T-D10: WAITING_DOCUMENTS → DRAFTING

Same as T-D09 but `to_state = DRAFTING`, creates "Soạn thảo hợp đồng"
task, `next_action = Soạn thảo hợp đồng/văn bản công chứng`.

---

#### T-D11: WAITING_DOCUMENTS → READY_FOR_REVIEW

Same guard and contract as T-D06. The direct transition from
WAITING_DOCUMENTS to READY_FOR_REVIEW is valid when all documents
have been supplied and the drafting was already done.

---

#### T-D12: WAITING_DOCUMENTS → CANCELLED

Same contract as T-D02 except `from_state`.

---

#### T-D13: READY_FOR_REVIEW → WAITING_SIGN

| Field                 | Value                                           |
| --------------------- | ----------------------------------------------- |
| **from_state**        | `READY_FOR_REVIEW`                              |
| **to_state**          | `WAITING_SIGN`                                  |
| **Vietnamese label**  | Sẵn sàng duyệt → Chờ ký                         |
| **Action label**      | Duyệt hồ sơ — Chuyển chờ ký                     |
| **Permission**        | `dossier.approve`                               |
| **Required fields**   | None                                            |
| **Guard**             | None                                            |
| **Reason required**   | No                                              |
| **Who may perform**   | CCV (Notary), Manager, Admin                    |
| **Owner behavior**    | No change                                       |
| **Notary behavior**   | Must be assigned (UI validation, not DB guard)  |
| **Tasks to close**    | "Duyệt hồ sơ" → DONE                            |
| **Tasks to create**   | "Mời ký hồ sơ" (OPEN, owner = dossier.owner_id) |
| **Due date behavior** | No change                                       |
| **Blocker behavior**  | No change                                       |
| **Audit event**       | `STATUS_TRANSITIONED`                           |
| **next_action**       | Mời khách hàng và Công chứng viên ký hồ sơ      |
| **current_step_code** | `WAITING_SIGN`                                  |
| **UI success**        | Toast "Hồ sơ đã duyệt, chờ ký"                  |
| **Failure message**   | Bạn không có quyền duyệt hồ sơ.                 |

---

#### T-D14: WAITING_SIGN → SIGNED

| Field                 | Value                                                |
| --------------------- | ---------------------------------------------------- |
| **from_state**        | `WAITING_SIGN`                                       |
| **to_state**          | `SIGNED`                                             |
| **Vietnamese label**  | Chờ ký → Đã ký                                       |
| **Action label**      | Xác nhận đã ký                                       |
| **Permission**        | `dossier.sign`                                       |
| **Required fields**   | None                                                 |
| **Guard**             | None                                                 |
| **Reason required**   | No                                                   |
| **Who may perform**   | CCV (Notary) only                                    |
| **Owner behavior**    | No change                                            |
| **Notary behavior**   | No change                                            |
| **Tasks to close**    | "Mời ký hồ sơ" → DONE                                |
| **Tasks to create**   | "Cấp số công chứng" (OPEN, owner = dossier.owner_id) |
| **Due date behavior** | No change                                            |
| **Blocker behavior**  | No change                                            |
| **Audit event**       | `STATUS_TRANSITIONED`                                |
| **next_action**       | Cấp số công chứng / số chứng thực                    |
| **current_step_code** | `SIGNED`                                             |
| **UI success**        | Toast "Hồ sơ đã ký"                                  |
| **Failure message**   | Chỉ Công chứng viên mới có quyền xác nhận ký.        |

---

#### T-D15: SIGNED → ISSUED

| Field                 | Value                                                                                     |
| --------------------- | ----------------------------------------------------------------------------------------- |
| **from_state**        | `SIGNED`                                                                                  |
| **to_state**          | `ISSUED`                                                                                  |
| **Vietnamese label**  | Đã ký → Đã cấp số                                                                         |
| **Action label**      | Cấp số công chứng                                                                         |
| **Permission**        | `dossier.transition`                                                                      |
| **Required fields**   | None (number must be issued first via `rpc_issue_number`)                                 |
| **Guard**             | `guard_has_issued_number` — `EXISTS(issued_numbers WHERE dossier_id AND status='ACTIVE')` |
| **Reason required**   | No                                                                                        |
| **Who may perform**   | Owner, NV, Manager, Admin                                                                 |
| **Owner behavior**    | No change                                                                                 |
| **Notary behavior**   | No change                                                                                 |
| **Tasks to close**    | "Cấp số công chứng" → DONE                                                                |
| **Tasks to create**   | "Thu phí và trả hồ sơ" (OPEN, owner = dossier.owner_id)                                   |
| **Due date behavior** | No change                                                                                 |
| **Blocker behavior**  | No change                                                                                 |
| **Audit event**       | `STATUS_TRANSITIONED`                                                                     |
| **next_action**       | Thu phí, trả hồ sơ cho khách hàng                                                         |
| **current_step_code** | `ISSUED`                                                                                  |
| **UI success**        | Toast "Đã cấp số công chứng"                                                              |
| **Failure message**   | Chưa cấp số. Vui lòng cấp số công chứng trước khi chuyển trạng thái.                      |

---

#### T-D16: ISSUED → WAITING_ARCHIVE

| Field                 | Value                                                                               |
| --------------------- | ----------------------------------------------------------------------------------- |
| **from_state**        | `ISSUED`                                                                            |
| **to_state**          | `WAITING_ARCHIVE`                                                                   |
| **Vietnamese label**  | Đã cấp số → Chờ lưu trữ                                                             |
| **Action label**      | Chuyển lưu trữ                                                                      |
| **Permission**        | `dossier.transition`                                                                |
| **Required fields**   | None                                                                                |
| **Guard**             | None                                                                                |
| **Reason required**   | No                                                                                  |
| **Who may perform**   | Owner, NV, Manager, Admin                                                           |
| **Owner behavior**    | No change                                                                           |
| **Notary behavior**   | No change                                                                           |
| **Tasks to close**    | "Thu phí và trả hồ sơ" → DONE                                                       |
| **Tasks to create**   | "Scan và lưu trữ hồ sơ" (OPEN, owner = Archive staff if any, else dossier.owner_id) |
| **Due date behavior** | No change                                                                           |
| **Blocker behavior**  | No change                                                                           |
| **Audit event**       | `STATUS_TRANSITIONED`                                                               |
| **next_action**       | Scan hồ sơ, đính kèm file, lưu trữ                                                  |
| **current_step_code** | `WAITING_ARCHIVE`                                                                   |
| **UI success**        | Toast "Hồ sơ chờ lưu trữ"                                                           |
| **Failure message**   | Không thể chuyển trạng thái.                                                        |

---

#### T-D17: WAITING_ARCHIVE → COMPLETED

| Field                 | Value                                                                 |
| --------------------- | --------------------------------------------------------------------- |
| **from_state**        | `WAITING_ARCHIVE`                                                     |
| **to_state**          | `COMPLETED`                                                           |
| **Vietnamese label**  | Chờ lưu trữ → Hoàn tất                                                |
| **Action label**      | Hoàn tất hồ sơ                                                        |
| **Permission**        | `dossier.transition`                                                  |
| **Required fields**   | None                                                                  |
| **Guard**             | `guard_archive_complete` — `archive_status IN ('STORED', 'VERIFIED')` |
| **Reason required**   | No                                                                    |
| **Who may perform**   | Owner, NV, Manager, Admin, Archive staff                              |
| **Owner behavior**    | No change                                                             |
| **Notary behavior**   | No change                                                             |
| **Tasks to close**    | All remaining OPEN/IN_PROGRESS → DONE                                 |
| **Tasks to create**   | None                                                                  |
| **Due date behavior** | No change                                                             |
| **Blocker behavior**  | Cleared                                                               |
| **Audit event**       | `STATUS_TRANSITIONED`, sets `completed_at = now()`                    |
| **next_action**       | (none — terminal)                                                     |
| **current_step_code** | `COMPLETED`                                                           |
| **UI success**        | Toast "Hồ sơ đã hoàn tất"                                             |
| **Failure message**   | Chưa hoàn tất lưu trữ. Archive status phải là STORED hoặc VERIFIED.   |

---

#### T-D18: COMPLETED → REOPENED

| Field                 | Value                                                        |
| --------------------- | ------------------------------------------------------------ |
| **from_state**        | `COMPLETED`                                                  |
| **to_state**          | `REOPENED`                                                   |
| **Vietnamese label**  | Hoàn tất → Mở lại                                            |
| **Action label**      | Mở lại hồ sơ                                                 |
| **Permission**        | `dossier.reopen`                                             |
| **Required fields**   | `reason` (text, mandatory)                                   |
| **Guard**             | None                                                         |
| **Reason required**   | **Yes**                                                      |
| **Who may perform**   | Manager, Admin only                                          |
| **Owner behavior**    | No change                                                    |
| **Notary behavior**   | No change                                                    |
| **Tasks to close**    | None                                                         |
| **Tasks to create**   | "Xử lý lại hồ sơ: [reason]" (OPEN, owner = dossier.owner_id) |
| **Due date behavior** | No change                                                    |
| **Blocker behavior**  | No change                                                    |
| **Audit event**       | `STATUS_TRANSITIONED` with reason (elevated audit)           |
| **next_action**       | Xem xét và xử lý lại hồ sơ theo lý do mở lại                 |
| **current_step_code** | `REOPENED`                                                   |
| **UI success**        | Toast "Đã mở lại hồ sơ"                                      |
| **Failure message**   | Bạn không có quyền mở lại hồ sơ. Vui lòng cung cấp lý do.    |

---

#### T-D19: REOPENED → ENTERING

Same as T-D01 except `from_state = REOPENED`.

---

#### T-D20: REOPENED → DRAFTING

Same as T-D03 except `from_state = REOPENED`.

---

### 1.3 Invalid Transitions

ALL transitions not in §1.2 are invalid. Key invalid examples that the
UI must explicitly prevent:

| From                   | To               | Why Invalid                              |
| ---------------------- | ---------------- | ---------------------------------------- |
| NEW                    | DRAFTING         | Must pass through ENTERING               |
| NEW                    | SIGNED           | Cannot skip workflow                     |
| ENTERING               | ISSUED           | Must go through DRAFTING → REVIEW → SIGN |
| DRAFTING               | SIGNED           | Must go through READY_FOR_REVIEW first   |
| READY_FOR_REVIEW       | ENTERING         | Cannot go backwards from review          |
| WAITING_SIGN           | ENTERING         | Cannot go backwards                      |
| SIGNED                 | WAITING_SIGN     | Cannot undo signature                    |
| ISSUED                 | ENTERING         | Cannot go backwards after issuance       |
| COMPLETED              | ENTERING         | Must use REOPENED first                  |
| CANCELLED              | any              | Terminal state — no outbound transitions |
| REOPENED               | CANCELLED        | Not supported — cancel before completing |
| Any fast-service state | any notary state | Wrong FSM                                |

---

## 2. WAITING_DOCUMENTS Semantics

### 2.1 Entry Conditions

WAITING_DOCUMENTS may be entered from:

| Source State | Preserves                    |
| ------------ | ---------------------------- |
| `ENTERING`   | Previous position = ENTERING |
| `DRAFTING`   | Previous position = DRAFTING |

### 2.2 Previous State Preservation

The `dossier_step_history` table records the `from_status` on every
transition. When the dossier leaves WAITING_DOCUMENTS, the valid return
states are:

- ENTERING (always valid)
- DRAFTING (always valid)
- READY_FOR_REVIEW (valid if `guard_checklist_complete` passes)

The UI should suggest the most logical return state based on the most
recent `from_status` in `dossier_step_history` where `to_status = 'WAITING_DOCUMENTS'`.

### 2.3 Blocker Information

The `reason` field in `rpc_transition_dossier()` stores the description
of what documents are missing. This is persisted in:

1. `dossier_step_history.reason` — immutable record
2. The latest reason is displayed as the **active blocker** on the
   dossier workspace

### 2.4 Missing Document Reason

The reason text should describe what documents are specifically missing.
UI provides a text input (min 10 chars) with common suggestions:

- Thiếu CCCD/CMND
- Thiếu sổ hộ khẩu
- Thiếu giấy chứng nhận QSDĐ
- Thiếu giấy đăng ký xe
- Khách hàng cần bổ sung chữ ký
- (Custom text)

### 2.5 Task Behavior

When entering WAITING_DOCUMENTS:

- Current open tasks are NOT closed (they remain OPEN but suspended)
- A new "Bổ sung giấy tờ" task is created

When leaving WAITING_DOCUMENTS:

- The "Bổ sung giấy tờ" task is closed as DONE
- Previous suspended tasks resume

### 2.6 Due Date Behavior

Due date does NOT change when entering/leaving WAITING_DOCUMENTS.
The overdue clock continues running.

### 2.7 Checklist Integration

The `dossier_document_checklist` table shows which required documents
are received/missing. Staff should update checklist items before or
during the WAITING_DOCUMENTS period. When all required items are
`received = true`, the `guard_checklist_complete` guard passes and the
dossier can transition to READY_FOR_REVIEW.

---

## 3. Fast Service FSM

### 3.1 State Diagram

```
RECEIVED → PROCESSING → READY → ISSUED → ARCHIVED
                ↕
          WAITING_CUSTOMER

RECEIVED, PROCESSING → CANCELLED
```

### 3.2 Complete Transition Table

#### T-F01: RECEIVED → PROCESSING

| Field                 | Value                                 |
| --------------------- | ------------------------------------- |
| **from_state**        | `RECEIVED`                            |
| **to_state**          | `PROCESSING`                          |
| **Vietnamese label**  | Đã tiếp nhận → Đang xử lý             |
| **Action label**      | Bắt đầu xử lý                         |
| **Permission**        | `dossier.transition`                  |
| **Guard**             | None                                  |
| **Reason required**   | No                                    |
| **Who may perform**   | Owner, NV, Manager, Admin             |
| **Tasks to close**    | None                                  |
| **Tasks to create**   | "Xử lý [service_type_name]" (OPEN)    |
| **next_action**       | Xử lý chứng thực / sao y / dịch thuật |
| **current_step_code** | `PROCESSING`                          |

---

#### T-F02: RECEIVED → CANCELLED

| Field                            | Value            |
| -------------------------------- | ---------------- |
| **from_state**                   | `RECEIVED`       |
| **to_state**                     | `CANCELLED`      |
| **Permission**                   | `dossier.cancel` |
| **Reason required**              | **Yes**          |
| Terminal. Same pattern as T-D02. |

---

#### T-F03: PROCESSING → WAITING_CUSTOMER

| Field                 | Value                                    |
| --------------------- | ---------------------------------------- |
| **from_state**        | `PROCESSING`                             |
| **to_state**          | `WAITING_CUSTOMER`                       |
| **Vietnamese label**  | Đang xử lý → Chờ khách hàng              |
| **Action label**      | Chờ khách hàng                           |
| **Permission**        | `dossier.transition`                     |
| **Reason required**   | **Yes** (e.g., "Chờ khách mang bản gốc") |
| **Tasks to create**   | "Liên hệ khách hàng: [reason]"           |
| **next_action**       | Liên hệ khách hàng để hoàn tất           |
| **current_step_code** | `WAITING_CUSTOMER`                       |

---

#### T-F04: PROCESSING → READY

| Field                 | Value                                  |
| --------------------- | -------------------------------------- |
| **from_state**        | `PROCESSING`                           |
| **to_state**          | `READY`                                |
| **Vietnamese label**  | Đang xử lý → Sẵn sàng                  |
| **Action label**      | Hoàn tất xử lý                         |
| **Permission**        | `dossier.transition`                   |
| **Reason required**   | No                                     |
| **Tasks to close**    | "Xử lý..." → DONE                      |
| **Tasks to create**   | "Cấp số và trả khách"                  |
| **next_action**       | Cấp số, thu phí, trả kết quả cho khách |
| **current_step_code** | `READY`                                |

---

#### T-F05: PROCESSING → CANCELLED

Same as T-F02 except `from_state`.

---

#### T-F06: WAITING_CUSTOMER → PROCESSING

| Field                 | Value                                 |
| --------------------- | ------------------------------------- |
| **from_state**        | `WAITING_CUSTOMER`                    |
| **to_state**          | `PROCESSING`                          |
| **Vietnamese label**  | Chờ khách hàng → Đang xử lý           |
| **Action label**      | Tiếp tục xử lý                        |
| **Permission**        | `dossier.transition`                  |
| **Reason required**   | No                                    |
| **Tasks to close**    | "Liên hệ khách hàng" → DONE           |
| **Tasks to create**   | "Xử lý [service_type_name]"           |
| **next_action**       | Xử lý chứng thực / sao y / dịch thuật |
| **current_step_code** | `PROCESSING`                          |

---

#### T-F07: READY → ISSUED

| Field                 | Value                                                                                                    |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| **from_state**        | `READY`                                                                                                  |
| **to_state**          | `ISSUED`                                                                                                 |
| **Vietnamese label**  | Sẵn sàng → Đã cấp                                                                                        |
| **Action label**      | Cấp số                                                                                                   |
| **Permission**        | `dossier.transition`                                                                                     |
| **Guard**             | `guard_has_issued_number`                                                                                |
| **Reason required**   | No                                                                                                       |
| **Numbering**         | Must call `rpc_issue_number` with appropriate sequence code BEFORE this transition: CERT, COPY, or TRANS |
| **Payment**           | Typically collected at this point                                                                        |
| **Tasks to close**    | "Cấp số và trả khách" → DONE                                                                             |
| **next_action**       | Lưu trữ                                                                                                  |
| **current_step_code** | `ISSUED`                                                                                                 |
| **UI success**        | Toast "Đã cấp số [number_text]"                                                                          |

---

#### T-F08: ISSUED → ARCHIVED

| Field                 | Value                                              |
| --------------------- | -------------------------------------------------- |
| **from_state**        | `ISSUED`                                           |
| **to_state**          | `ARCHIVED`                                         |
| **Vietnamese label**  | Đã cấp → Đã lưu trữ                                |
| **Action label**      | Lưu trữ                                            |
| **Permission**        | `dossier.transition`                               |
| **Reason required**   | No                                                 |
| **Tasks to close**    | All remaining → DONE                               |
| **Audit event**       | `STATUS_TRANSITIONED`, sets `completed_at = now()` |
| **next_action**       | (none — terminal)                                  |
| **current_step_code** | `ARCHIVED`                                         |

---

### 3.3 Service-Specific Differences

| Aspect                | CERTIFICATION        | CERTIFIED_COPY    | TRANSLATION     |
| --------------------- | -------------------- | ----------------- | --------------- |
| Sequence code         | `CERT`               | `COPY`            | `TRANS`         |
| Typical speed         | Same-day             | Same-day          | 1-3 days        |
| Asset required        | No                   | No                | No              |
| Contract type         | NULL                 | NULL              | NULL            |
| Document requirements | Source document      | Original document | Source document |
| Notary assignment     | Optional (CCV signs) | Optional          | No              |
| Payment timing        | At ISSUED            | At ISSUED         | At ISSUED       |

---

### 3.4 Invalid Fast Service Transitions

| From             | To             | Why                          |
| ---------------- | -------------- | ---------------------------- |
| RECEIVED         | READY          | Must pass through PROCESSING |
| READY            | PROCESSING     | Cannot go backwards          |
| ISSUED           | PROCESSING     | Cannot go backwards          |
| ARCHIVED         | any            | Terminal state               |
| CANCELLED        | any            | Terminal state               |
| Any notary state | any fast state | Wrong FSM                    |

---

## 4. Current Step / Next Action Mappings

### 4.1 Notary Dossier

| Status              | Current Step (Vietnamese) | Next Action (Vietnamese)                             | Primary Responsible   | Quick Actions                                 |
| ------------------- | ------------------------- | ---------------------------------------------------- | --------------------- | --------------------------------------------- |
| `NEW`               | Tiếp nhận                 | Bắt đầu nhập liệu                                    | Owner or Receptionist | [Bắt đầu] [Hủy]                               |
| `ENTERING`          | Đang nhập liệu            | Nhập đầy đủ thông tin bên tham gia, tài sản, giấy tờ | Owner                 | [Soạn thảo] [Chờ giấy tờ] [Hủy]               |
| `DRAFTING`          | Đang soạn thảo            | Soạn thảo hợp đồng/văn bản công chứng                | Owner                 | [Gửi duyệt] [Chờ giấy tờ] [Hủy]               |
| `WAITING_DOCUMENTS` | Chờ bổ sung giấy tờ       | Liên hệ khách hàng bổ sung giấy tờ còn thiếu         | Owner                 | [Quay lại NL] [Quay lại ST] [Gửi duyệt] [Hủy] |
| `READY_FOR_REVIEW`  | Chờ duyệt                 | Công chứng viên / Trưởng phòng duyệt hồ sơ           | CCV or Manager        | [Duyệt → Chờ ký]                              |
| `WAITING_SIGN`      | Chờ ký                    | Mời khách hàng và Công chứng viên ký hồ sơ           | Owner + CCV           | [Xác nhận ký]                                 |
| `SIGNED`            | Đã ký                     | Cấp số công chứng / số chứng thực                    | Owner                 | [Cấp số]                                      |
| `ISSUED`            | Đã cấp số                 | Thu phí, trả hồ sơ cho khách hàng                    | Owner                 | [Chuyển lưu trữ]                              |
| `WAITING_ARCHIVE`   | Chờ lưu trữ               | Scan hồ sơ, đính kèm file, lưu trữ                   | Archive staff         | [Hoàn tất]                                    |
| `COMPLETED`         | Hoàn tất                  | (Không có)                                           | —                     | [Mở lại]                                      |
| `CANCELLED`         | Đã hủy                    | (Không có)                                           | —                     | —                                             |
| `REOPENED`          | Mở lại                    | Xem xét và xử lý lại hồ sơ                           | Owner                 | [Nhập liệu] [Soạn thảo]                       |

### 4.2 Fast Service

| Status             | Current Step   | Next Action                           | Primary Responsible | Quick Actions             |
| ------------------ | -------------- | ------------------------------------- | ------------------- | ------------------------- |
| `RECEIVED`         | Đã tiếp nhận   | Bắt đầu xử lý                         | Owner               | [Bắt đầu] [Hủy]           |
| `PROCESSING`       | Đang xử lý     | Xử lý chứng thực / sao y / dịch thuật | Owner               | [Hoàn tất] [Chờ KH] [Hủy] |
| `WAITING_CUSTOMER` | Chờ khách hàng | Liên hệ khách hàng                    | Owner               | [Tiếp tục]                |
| `READY`            | Sẵn sàng       | Cấp số, thu phí, trả kết quả          | Owner               | [Cấp số]                  |
| `ISSUED`           | Đã cấp         | Lưu trữ                               | Owner / Archive     | [Lưu trữ]                 |
| `ARCHIVED`         | Đã lưu trữ     | (Không có)                            | —                   | —                         |
| `CANCELLED`        | Đã hủy         | (Không có)                            | —                   | —                         |

---

## 5. Task Model

### 5.1 Task Schema (from Phase 0)

Tasks table: `tasks` in DB.

| Field          | Type         | Description                                |
| -------------- | ------------ | ------------------------------------------ |
| `id`           | uuid         | PK                                         |
| `dossier_id`   | uuid         | FK → dossiers                              |
| `title`        | text         | Task title                                 |
| `description`  | text?        | Details                                    |
| `owner_id`     | uuid?        | FK → profiles                              |
| `due_at`       | timestamptz? | Task deadline                              |
| `blocker`      | text?        | Blocking description                       |
| `status`       | text         | `OPEN`, `IN_PROGRESS`, `DONE`, `CANCELLED` |
| `completed_at` | timestamptz? | When completed                             |
| `created_by`   | uuid?        | FK → profiles                              |
| `created_at`   | timestamptz  |                                            |
| `updated_at`   | timestamptz  |                                            |

### 5.2 Task Creation/Closure Rules

1. **Workflow-created tasks**: Created automatically by `rpc_transition_dossier()` side effects (implemented in application service layer, not in DB RPC currently).

2. **Manual tasks**: Staff can create ad-hoc tasks on any dossier.

3. **Duplicate prevention**: Before creating a workflow task, check for existing OPEN task with same title on same dossier. If found, skip creation.

4. **Auto-closure**: When transitioning, close the "expected" task for the previous state. Match by dossier_id + status pattern.

> **IMPLEMENTATION GAP**: The current `rpc_transition_dossier()` does NOT create/close tasks. Task management is an APPLICATION LAYER responsibility in Phase 1. The transition RPC handles status, step_history, and audit only. P1-S3 must implement task lifecycle in the service layer.

### 5.3 Task Status Transitions

```
OPEN → IN_PROGRESS → DONE
OPEN → CANCELLED
IN_PROGRESS → CANCELLED
```

---

## 6. Owner / Notary Assignment

### 6.1 Owner (`owner_id`)

- The staff member primarily responsible for the dossier
- Set on dossier creation or via assignment
- Can be changed at any workflow state except COMPLETED/CANCELLED
- Permission: `dossier.assign`
- When reassigned, an audit log entry is created
- History: recorded via `dossier_step_history` + `audit_logs`

### 6.2 Notary (`notary_id`)

- The CCV (Công chứng viên) who will approve/sign the dossier
- Required for notary dossiers before READY_FOR_REVIEW (UI warning)
- Not required for fast services
- Can be changed at any state before SIGNED
- Permission: `dossier.assign`

### 6.3 Assignment via Transition

The `_assignment` parameter on `rpc_transition_dossier()` allows
setting/changing owner_id and notary_id atomically with a transition.

```json
{ "owner_id": "uuid", "notary_id": "uuid" }
```

### 6.4 Inactive Staff

When a staff member becomes inactive (`profiles.is_active = false`):

- Their dossiers are NOT automatically reassigned
- They appear in the board with a visual indicator (inactive)
- A manager must manually reassign their open dossiers
- DB FK: `ON DELETE SET NULL` ensures dossiers survive staff deletion

---

## 7. Due Date / Overdue

### 7.1 `due_at`

- Set manually by staff or via configuration default
- No automatic statutory deadlines (per task rules — do not invent)
- Stored on `dossiers.due_at` (timestamptz)

### 7.2 Overdue Condition

```
overdue = due_at IS NOT NULL
      AND due_at < now()
      AND status NOT IN ('COMPLETED', 'CANCELLED', 'ARCHIVED')
```

### 7.3 Display

- If `due_at` is NULL: show "Chưa đặt hạn"
- If `due_at` is in the future: show relative time ("còn 2 ngày")
- If `due_at` is past: show red "Quá hạn [N] ngày"

### 7.4 Board Sorting

Overdue dossiers appear first within each board column, sorted by
`due_at ASC` (most overdue first).

---

## 8. Blocker

### 8.1 Blocker Concept

A blocker is a textual description of what prevents the dossier from
progressing. It is NOT a separate table — it is stored in:

1. `tasks.blocker` — on the specific blocking task
2. `dossier_step_history.reason` — when transitioning to WAITING_DOCUMENTS or WAITING_CUSTOMER

### 8.2 Display

The UI derives the active blocker from:

1. If status = WAITING_DOCUMENTS: show the `reason` from the most recent
   step_history entry where `to_status = 'WAITING_DOCUMENTS'`
2. If status = WAITING_CUSTOMER: same pattern
3. If any open task has `blocker IS NOT NULL`: show that blocker text

### 8.3 Resolution

Blockers are resolved implicitly by transitioning out of the blocking
state. No explicit "resolve blocker" action.

---

## 9. History / Timeline

### 9.1 Operational History

Assembled from multiple sources into a unified timeline:

| Source                                | Events                      | Query                  |
| ------------------------------------- | --------------------------- | ---------------------- |
| `dossier_step_history`                | Workflow transitions        | `WHERE dossier_id = ?` |
| `tasks`                               | Task create/complete/cancel | `WHERE dossier_id = ?` |
| `issued_numbers`                      | Number issuance, void       | `WHERE dossier_id = ?` |
| `payment_allocations` JOIN `payments` | Payment events              | `WHERE dossier_id = ?` |
| `dossier_files`                       | File uploads                | `WHERE dossier_id = ?` |
| `comments`                            | User comments               | `WHERE dossier_id = ?` |

All queries use `created_at` for chronological ordering.

### 9.2 Security Audit Log

The `audit_logs` table is separate. It is NOT displayed in the dossier
timeline by default. It requires `audit.read` permission and is
accessible from a dedicated audit viewer.

### 9.3 No Mutable History

Operational history is composed from immutable source tables. There is
no "edit history" or "delete history entry" capability.

---

## 10. Permission Contract Summary

| Operation                | Permission Code      | RPC / Service                        |
| ------------------------ | -------------------- | ------------------------------------ |
| Create dossier           | `dossier.create`     | `rpc_create_dossier`                 |
| View dossier             | `dossier.view`       | RLS SELECT                           |
| Edit dossier fields      | `dossier.edit`       | RLS UPDATE                           |
| Assign owner/notary      | `dossier.assign`     | Direct UPDATE or `_assignment` param |
| General transition       | `dossier.transition` | `rpc_transition_dossier`             |
| Approve (→ WAITING_SIGN) | `dossier.approve`    | `rpc_transition_dossier`             |
| Sign (→ SIGNED)          | `dossier.sign`       | `rpc_transition_dossier`             |
| Cancel                   | `dossier.cancel`     | `rpc_transition_dossier`             |
| Reopen                   | `dossier.reopen`     | `rpc_transition_dossier`             |
| Issue number             | `number.issue`       | `rpc_issue_number`                   |
| Create customer          | `customer.create`    | RLS INSERT                           |
| Edit customer            | `customer.edit`      | RLS UPDATE                           |
| Create asset             | `asset.create`       | RLS INSERT                           |
| Edit checklist           | `dossier.edit`       | RLS UPDATE                           |
| Add fee item             | `payment.fee_manage` | RLS INSERT                           |
| Record payment           | `payment.create`     | RLS INSERT                           |
| Allocate payment         | `payment.allocate`   | `rpc_allocate_payment`               |
| Upload file              | `file.upload`        | Supabase Storage + RLS INSERT        |
| Create appointment       | `intake.create`      | RLS INSERT                           |

---

## 11. Implementation Gap Report

| Need                             | Current Schema                                 | Limitation                                      | Minimal Change                                        | Impact                                                      | Blocks       |
| -------------------------------- | ---------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------- | ------------ |
| Task auto-creation on transition | `rpc_transition_dossier` does NOT create tasks | Tasks are created only by application layer     | Add task creation to app service layer (no DB change) | Low                                                         | P1-S3        |
| Task auto-closure on transition  | `rpc_transition_dossier` does NOT close tasks  | Same                                            | Add task closure to app service layer                 | Low                                                         | P1-S3        |
| `next_action` population         | RPC sets `next_action = NULL` (line 391)       | next_action is always NULL after transition     | Add next_action mapping in RPC or app layer           | Medium — requires DB migration OR app-layer denormalization | P1-S3        |
| `current_step_code` population   | RPC sets `current_step_code = _target_status`  | Maps to raw status string, not Vietnamese label | Acceptable — UI maps status→label                     | None                                                        | —            |
| Dossier `blocker` field          | No dedicated column                            | Blocker derived from step_history reason        | Acceptable — no schema change needed                  | None                                                        | —            |
| Appointment → Dossier linking    | `appointments.dossier_id` exists               | Works as designed                               | None                                                  | None                                                        | —            |
| Fast service quantity/pages      | No column for copies/pages count               | Cannot track "5 copies"                         | Add `metadata` JSONB usage or new column              | Low — use existing `dossier` or `dossier_fee_items`         | Not blocking |

> **CRITICAL GAP**: `next_action` — The RPC currently sets `next_action = NULL`. For P1 to display meaningful next-action text, either:
>
> 1. **(Recommended)** Update `rpc_transition_dossier` to populate `next_action` from a hardcoded mapping within the RPC, OR
> 2. Populate `next_action` in the application service layer after calling the RPC.
>
> Option 1 requires a **database migration** (alter the RPC function). Option 2 requires an additional UPDATE after each transition (extra round-trip). **Recommend Option 1** as a Phase 1 migration.
