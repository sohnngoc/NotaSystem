# P1 — UI Information Architecture

> Phase 1 authoritative UI structure, page contracts, component hierarchy,
> and interaction design. Implementation must follow this spec.

---

## 1. Navigation Structure

### 1.1 Sidebar Navigation

The sidebar is the primary navigation. Phase 1 activates the following
items (previously skeleton stubs):

| Order | Icon | Label      | Route             | Permission       | Badge         |
| ----- | ---- | ---------- | ----------------- | ---------------- | ------------- |
| 1     | 📊   | Tổng quan  | `/`               | `dossier.view`   | —             |
| 2     | 📋   | Tiếp nhận  | `/intake`         | `intake.create`  | Pending count |
| 3     | 📁   | Hồ sơ      | `/dossiers`       | `dossier.view`   | Overdue count |
| 4     | ✅   | Chứng thực | `/certification`  | `dossier.view`   | Active count  |
| 5     | 📄   | Sao y      | `/certified-copy` | `dossier.view`   | Active count  |
| 6     | 🌐   | Dịch thuật | `/translation`    | `dossier.view`   | Active count  |
| 7     | 💰   | Thu chi    | `/payments`       | `payment.view`   | —             |
| 8     | 🗄️   | Lưu trữ    | `/archive`        | `archive.manage` | —             |
| 9     | 📈   | Báo cáo    | `/reports`        | `report.view_*`  | —             |
| 10    | ⚙️   | Quản trị   | `/admin`          | `admin.*`        | —             |

### 1.2 Permission-Based Visibility

- Sidebar items hidden if user lacks the listed permission
- Routes return 403 if user navigates directly without permission
- Badge counts are fetched via lightweight count queries

---

## 2. Intake / Reception Page

### 2.1 Route: `/intake`

**Purpose**: Appointment check-in and new dossier creation entry point.

### 2.2 Layout

```
┌────────────────────────────────────────────────────────────────────┐
│ Tiếp nhận                                            [+ Lịch hẹn] │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  ┌─── Lịch hẹn hôm nay ─────────────────────────────────────────┐ │
│  │ Time  | Customer       | Service      | Status   | Actions   │ │
│  │ 09:00 | Nguyễn Văn A   | Mua bán      | Chờ      | [Check-in]│ │
│  │ 09:30 | Trần Thị B     | Ủy quyền     | Đã đến   | [Mở HS]  │ │
│  │ 10:00 | Lê Văn C       | Chứng thực   | Chưa đến | —        │ │
│  └───────────────────────────────────────────────────────────────┘ │
│                                                                    │
│  ┌─── Tiếp nhận nhanh ──────────────────────────────────────────┐ │
│  │                                                               │ │
│  │  Loại dịch vụ:  [Công chứng ▼] [Chứng thực] [Sao y] [Dịch]  │ │
│  │                                                               │ │
│  │  [→ Tạo hồ sơ mới]                                           │ │
│  └───────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

### 2.3 Appointment Table

| Column     | Source                                                | Sort          |
| ---------- | ----------------------------------------------------- | ------------- |
| Giờ hẹn    | `appointments.scheduled_at`                           | ASC (default) |
| Khách hàng | `appointments.customer_name` OR `customers.full_name` | —             |
| Dịch vụ    | `service_types.name`                                  | —             |
| Trạng thái | `appointments.status`                                 | —             |
| Hành động  | Buttons (see §2.4)                                    | —             |

### 2.4 Appointment Actions

| Action    | Condition              | Permission       | Result                                                                         |
| --------- | ---------------------- | ---------------- | ------------------------------------------------------------------------------ |
| Check-in  | `status = 'SCHEDULED'` | `intake.edit`    | Set `status = 'ARRIVED'`, show "Tạo hồ sơ?"                                    |
| Tạo hồ sơ | `status = 'ARRIVED'`   | `dossier.create` | Call `rpc_create_dossier`, set `appointment.dossier_id`, redirect to workspace |
| Hủy       | `status = 'SCHEDULED'` | `intake.edit`    | Set `status = 'CANCELLED'`                                                     |

### 2.5 Quick Create (Walk-in)

For walk-in customers without appointment:

1. Select service type from segmented control
2. Click "Tạo hồ sơ mới"
3. Opens a creation dialog:
   - Service type (pre-selected)
   - Contract type (if NOTARY — dropdown from `contract_types`)
   - Customer search or quick-add
   - Branch (auto-selected if single branch)
4. Calls `rpc_create_dossier`
5. Redirects to dossier workspace

### 2.6 Appointment Create Dialog

Fields:

- Customer (search existing or type name/phone for walk-in)
- Service type (dropdown)
- Scheduled date/time
- Note (optional)

Permission: `intake.create`

---

## 3. Dossier List Page

### 3.1 Route: `/dossiers`

**Purpose**: Central dossier management. Supports two views:
table (list) and Kanban board.

### 3.2 View Toggle

Two view modes accessible via toggle:

- **Bảng (Table)**: Filterable, sortable data grid — default
- **Bảng workflow (Board)**: Kanban columns by status

User preference for view mode persisted in `localStorage`.

### 3.3 Table View

```
┌────────────────────────────────────────────────────────────────────────────┐
│ Hồ sơ                            [Bảng | Board]  [Bộ lọc ▼]  [+ Hồ sơ]  │
├────────────────────────────────────────────────────────────────────────────┤
│ 🔍 [Tìm kiếm...]                                                         │
├──────┬──────────┬──────────┬────────────┬──────┬────────┬────────┬────────┤
│ Mã   │ Loại     │ Khách    │ Trạng thái │ CCV  │ Hạn    │ Phí    │ ⋮     │
├──────┼──────────┼──────────┼────────────┼──────┼────────┼────────┼────────┤
│ HS-01│ Mua bán  │ Nguyễn A │ 🟢 Đang ST │ Lê D │ 2 ngày │ Chưa   │ [→]   │
│ HS-02│ Thế chấp │ Trần B   │ 🔴 Quá hạn │ —    │ -3 ng  │ Đủ     │ [→]   │
│ HS-03│ Ủy quyền │ Phạm C   │ 🟡 Chờ GT  │ Võ E │ —      │ 1 phần │ [→]   │
└──────┴──────────┴──────────┴────────────┴──────┴────────┴────────┴────────┘
```

#### 3.3.1 Table Columns

| Column       | Source                                       | Sortable | Default Sort   |
| ------------ | -------------------------------------------- | -------- | -------------- |
| Mã HS        | `dossiers.dossier_code`                      | Yes      | —              |
| Loại         | `service_types.name` + `contract_types.name` | Yes      | —              |
| Khách hàng   | Primary party `customers.full_name`          | Yes      | —              |
| Trạng thái   | `dossiers.status` → mapped label + color     | Yes      | —              |
| CCV          | `notary → profiles.display_name`             | Yes      | —              |
| NV phụ trách | `owner → profiles.display_name`              | Yes      | —              |
| Hạn          | `dossiers.due_at` → relative time            | Yes      | ASC            |
| Thanh toán   | `dossiers.payment_status` → badge            | Yes      | —              |
| Ngày nhận    | `dossiers.received_at`                       | Yes      | —              |
| Ngày tạo     | `dossiers.created_at`                        | Yes      | DESC (default) |

#### 3.3.2 Filters

| Filter        | Type               | Values                     |
| ------------- | ------------------ | -------------------------- |
| Trạng thái    | Multi-select chips | All status values          |
| Loại dịch vụ  | Multi-select       | Service types              |
| Loại hợp đồng | Dropdown           | Contract types (if NOTARY) |
| CCV           | Dropdown           | Notary profiles            |
| NV phụ trách  | Dropdown           | Staff profiles             |
| Thanh toán    | Multi-select       | UNPAID, PARTIAL, PAID      |
| Ngày nhận     | Date range         | From–To                    |
| Quá hạn       | Toggle             | Only overdue               |

Filter state persisted in URL search params for shareability.

#### 3.3.3 Search

- Fuzzy search on: `dossier_code`, `customer.full_name` (normalized),
  `customer.id_number`
- Uses `fn_normalize_vietnamese()` for accent-insensitive search
- Debounce: 300ms

### 3.4 Kanban Board View

```
┌────────────────────────────────────────────────────────────────────────────┐
│ Hồ sơ (Board)                    [Bảng | Board]  [Bộ lọc ▼]             │
├────────┬────────┬────────┬────────┬────────┬────────┬────────┬───────────┤
│  Mới   │ Nhập   │ Soạn   │ Chờ GT │ Duyệt  │ Chờ ký │ Đã ký  │  Cấp số  │
│  (3)   │  (5)   │  (2)   │  (1)   │  (1)   │  (0)   │  (1)   │   (2)    │
├────────┼────────┼────────┼────────┼────────┼────────┼────────┼──────────┤
│ ┌────┐ │ ┌────┐ │ ┌────┐ │ ┌────┐ │ ┌────┐ │        │ ┌────┐ │ ┌────┐   │
│ │Card│ │ │Card│ │ │Card│ │ │Card│ │ │Card│ │        │ │Card│ │ │Card│   │
│ └────┘ │ └────┘ │ └────┘ │ └────┘ │ └────┘ │        │ └────┘ │ └────┘   │
│ ┌────┐ │ ┌────┐ │ ┌────┐ │        │        │        │        │ ┌────┐   │
│ │Card│ │ │Card│ │ │Card│ │        │        │        │        │ │Card│   │
│ └────┘ │ └────┘ │ └────┘ │        │        │        │        │ └────┘   │
│        │  ...   │        │        │        │        │        │          │
└────────┴────────┴────────┴────────┴────────┴────────┴────────┴──────────┘
```

#### 3.4.1 Board Columns (Notary)

Columns are ordered by workflow progression. Hidden columns for COMPLETED/CANCELLED/ARCHIVED (toggle to show).

| Column      | Status            | Color  |
| ----------- | ----------------- | ------ |
| Mới         | NEW               | Gray   |
| Nhập liệu   | ENTERING          | Blue   |
| Soạn thảo   | DRAFTING          | Indigo |
| Chờ giấy tờ | WAITING_DOCUMENTS | Amber  |
| Chờ duyệt   | READY_FOR_REVIEW  | Violet |
| Chờ ký      | WAITING_SIGN      | Orange |
| Đã ký       | SIGNED            | Teal   |
| Đã cấp số   | ISSUED            | Green  |
| Chờ lưu trữ | WAITING_ARCHIVE   | Slate  |

#### 3.4.2 Board Columns (Fast Service)

When filtered to fast services only:

| Column     | Status           | Color |
| ---------- | ---------------- | ----- |
| Đã nhận    | RECEIVED         | Gray  |
| Đang xử lý | PROCESSING       | Blue  |
| Chờ KH     | WAITING_CUSTOMER | Amber |
| Sẵn sàng   | READY            | Teal  |
| Đã cấp     | ISSUED           | Green |

#### 3.4.3 Card Design

Each card shows:

```
┌──────────────────────────────┐
│ HS-20260101-A3F2   🔴 Quá hạn│  ← dossier_code + overdue badge
│ Nguyễn Văn A                 │  ← primary party name
│ Mua bán                      │  ← contract_type or service_type
│ ──────────────────────────── │
│ 👤 Lê D (CCV)  📋 Trần E    │  ← notary + owner
│ 💰 Chưa TT   📅 còn 2 ngày  │  ← payment_status + due_at
│ ➡️ Soạn thảo HĐ             │  ← next_action (truncated)
└──────────────────────────────┘
```

Card click → navigate to dossier workspace.

#### 3.4.4 Board Behavior

- **No drag-and-drop**: Transitions require explicit action with confirmation
  and guard validation. Drag-and-drop would bypass guards.
- Cards sorted within column: overdue first, then by `received_at ASC`
- Column count badge shows total in that status (org-scoped)
- Realtime refresh: poll every 30s (Phase 3: Supabase Realtime)

---

## 4. Dossier Workspace

### 4.1 Route: `/dossiers/[id]`

**Purpose**: The central workspace for viewing and acting on a single
dossier. This is the most complex and important page in Phase 1.

### 4.2 Layout

```
┌──────────────────────────────────────────────────────────────────────────┐
│ [← Danh sách]   HS-20260101-A3F2   Mua bán                            │
│ ────────────────────────────────────────────────────────────────────── │
│ ┌─ Workflow Bar ─────────────────────────────────────────────────────┐ │
│ │ ● Mới  ● Nhập liệu  ◉ SOẠN THẢO  ○ Duyệt  ○ Ký  ○ Cấp  ○ Xong │ │
│ │ ──────────────────────────────────────────────────────────────────  │ │
│ │ ➡️ Soạn thảo hợp đồng/văn bản     [Gửi duyệt ▶]  [Chờ GT]  [✕]  │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌─────────────────────────────────────────────┬──────────────────────┐ │
│ │                 MAIN PANEL                   │    SIDEBAR PANEL    │ │
│ │                                              │                     │ │
│ │  [Tabs: Thông tin | Giấy tờ | Tài sản |     │  Assignment Panel   │ │
│ │         Hợp đồng | Phí | File | Lịch sử]    │  ── CCV: Lê D      │ │
│ │                                              │  ── NV: Trần E      │ │
│ │  ┌─ Selected Tab Content ────────────────┐   │  ── Hạn: 15/08      │ │
│ │  │                                       │   │                     │ │
│ │  │  (Tab-specific content)               │   │  Tasks Panel        │ │
│ │  │                                       │   │  ── ☐ Soạn HĐ      │ │
│ │  │                                       │   │  ── ☐ Kiểm tra GT   │ │
│ │  │                                       │   │                     │ │
│ │  │                                       │   │  Quick Info         │ │
│ │  │                                       │   │  ── SCC: 001234     │ │
│ │  │                                       │   │  ── Phí: 500K       │ │
│ │  │                                       │   │  ── TT: Chưa TT    │ │
│ │  └───────────────────────────────────────┘   │                     │ │
│ └─────────────────────────────────────────────┴──────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

### 4.3 Workflow Progress Bar

A horizontal stepper showing all states the dossier has been
through and remaining states.

- **Completed states**: Filled circle (●), muted color
- **Current state**: Large filled circle (◉), primary color, bold label
- **Future states**: Empty circle (○), gray
- **Skipped states** (e.g., WAITING_DOCUMENTS if never entered): dimmed
- **CANCELLED**: Red strike-through across entire bar

Below the stepper:

- **Next action text** (from §4 of Workflow Spec)
- **Primary action buttons** (available transitions for current state)
- **Secondary actions** (less common transitions, overflow menu)

### 4.4 Workspace Tabs

#### Tab 1: Thông tin (Information)

| Section         | Fields                                             | Editable When          |
| --------------- | -------------------------------------------------- | ---------------------- |
| Thông tin chung | Service type, Contract type, Branch, Received date | Before ISSUED          |
| Bên tham gia    | Party list (role, customer link)                   | Before ISSUED          |
| Ghi chú         | notes textarea                                     | Any non-terminal state |

**Bên tham gia (Parties)** sub-section:

```
┌────────────────────────────────────────────────────────────┐
│ Bên tham gia                                    [+ Thêm]  │
├────────────────────────────────────────────────────────────┤
│ Vai trò       │ Họ tên         │ CCCD/CMND   │ Hành động  │
│ Bên bán       │ Nguyễn Văn A   │ 0123456789  │ [✎] [✕]   │
│ Bên mua       │ Trần Thị B     │ 0987654321  │ [✎] [✕]   │
└────────────────────────────────────────────────────────────┘
```

- Add party: search existing customer or create new inline
- Customer creation requires `customer.create`
- Party role from `party_roles` dropdown
- Remove party only before ISSUED

#### Tab 2: Giấy tờ (Document Checklist)

```
┌────────────────────────────────────────────────────────────────┐
│ Giấy tờ yêu cầu                              [+ Thêm mục]   │
├────────────────────────────────────────────────────────────────┤
│ [✓] CCCD Bên bán                 │ Đã nhận  │ 2026-08-01     │
│ [✓] CCCD Bên mua                 │ Đã nhận  │ 2026-08-01     │
│ [✗] Giấy CNQSDĐ                  │ Chưa     │ —              │
│ [✓] Sổ hộ khẩu                   │ Đã nhận  │ 2026-08-02     │
└────────────────────────────────────────────────────────────────┘
│ Đã nhận: 3/4   [guard_checklist_complete: ✗ CHƯA ĐẠT]        │
└────────────────────────────────────────────────────────────────┘
```

- Checklist auto-populated from `document_requirements` on dossier creation
- Staff toggles `received` checkbox
- Shows guard status for READY_FOR_REVIEW transition
- Optional: note per checklist item

#### Tab 3: Tài sản (Assets) — Notary dossiers only

```
┌────────────────────────────────────────────────────────────────┐
│ Tài sản liên quan                                [+ Thêm]    │
├────────────────────────────────────────────────────────────────┤
│ Loại      │ Mô tả                  │ Giá trị     │ Hành động │
│ Đất       │ Thửa 123, xã ABC       │ 2.000.000.000│ [✎] [✕] │
│ Xe        │ Toyota Camry 2024      │ 800.000.000  │ [✎] [✕]  │
└────────────────────────────────────────────────────────────────┘
```

- Link existing asset or create new
- Asset types: LAND, VEHICLE, OTHER
- Remove only before ISSUED

#### Tab 4: Hợp đồng (Contract) — Notary dossiers only

```
┌────────────────────────────────────────────────────────────────┐
│ Hợp đồng                                                      │
├────────────────────────────────────────────────────────────────┤
│ Loại HĐ: Mua bán                                              │
│ Nội dung: [Rich text editor or plain textarea]                 │
│ Mẫu lời chứng: [Dropdown → witness_clause_templates]           │
│ ──────────────────────────────────────────────────────────────  │
│ Lời chứng:                                                     │
│ [Rendered witness clause with variable substitution]            │
└────────────────────────────────────────────────────────────────┘
```

- Contract record in `dossier_contracts`
- Witness clause template selection from `witness_clause_templates`
- Content editable before SIGNED only

#### Tab 5: Phí (Fees)

```
┌────────────────────────────────────────────────────────────────┐
│ Phí dịch vụ                                       [+ Thêm]    │
├────────────────────────────────────────────────────────────────┤
│ Loại phí      │ SL │ Đơn giá     │ Thành tiền   │ Hành động  │
│ Phí CC viên   │  1 │ 200.000     │ 200.000      │ [✎] [✕]   │
│ Phí soạn thảo │  1 │ 100.000     │ 100.000      │ [✎] [✕]   │
│ Lệ phí NN     │  1 │  50.000     │  50.000      │ [✎] [✕]   │
├────────────────────────────────────────────────────────────────┤
│ TỔNG:                               350.000 VNĐ               │
│ Đã thu:                              200.000 VNĐ               │
│ Còn lại:                             150.000 VNĐ               │
│ Trạng thái: 🟡 PARTIAL                                        │
└────────────────────────────────────────────────────────────────┘
```

- Fee items from `fee_catalog` (suggested amounts, staff can override)
- `total_amount = quantity * unit_amount` (GENERATED in DB)
- Payment summary shows aggregated status
- Permission: `payment.fee_manage`

#### Tab 6: File (Attachments)

```
┌────────────────────────────────────────────────────────────────┐
│ Tài liệu đính kèm                              [📎 Upload]   │
├────────────────────────────────────────────────────────────────┤
│ Tên file            │ Loại   │ Ngày tải │ Người tải │ ⬇️     │
│ CCCD_BenBan.pdf     │ PDF    │ 01/08    │ Trần E    │ [⬇]   │
│ GiayCNQSDD.jpg      │ Image  │ 02/08    │ Trần E    │ [⬇]   │
│ HopDong_scan.pdf    │ PDF    │ 05/08    │ Lê D      │ [⬇]   │
└────────────────────────────────────────────────────────────────┘
```

- Upload via Supabase Storage
- Files stored in `notasys-files/{org_id}/{dossier_id}/`
- Download via signed URL (15-min expiry)
- No delete after upload (immutable per architecture)

#### Tab 7: Lịch sử (History/Timeline)

```
┌────────────────────────────────────────────────────────────────┐
│ Lịch sử                                                       │
├────────────────────────────────────────────────────────────────┤
│ 📝 05/08 10:30 — Trần E đã cấp số: SCC/001234                │
│ ✍️  05/08 10:25 — Lê D đã ký hồ sơ                           │
│ ✅  04/08 15:00 — Lê D đã duyệt → Chờ ký                     │
│ 📤  03/08 09:00 — Trần E gửi duyệt                           │
│ 📎  02/08 14:00 — Trần E tải lên: GiayCNQSDD.jpg             │
│ 💬  02/08 11:00 — Trần E: "Đã nhận giấy CNQSDĐ"             │
│ ⚠️  01/08 16:00 — Trần E → Chờ bổ sung giấy tờ              │
│     Lý do: Thiếu giấy CNQSDĐ                                  │
│ 📋  01/08 09:00 — Trần E tạo hồ sơ                           │
└────────────────────────────────────────────────────────────────┘
```

- Composed from multiple sources (§9.1 of Workflow Spec)
- Sorted `created_at DESC` (newest first)
- Paginated (load more)
- Comments inline with history events

### 4.5 Sidebar Panel

#### Assignment Section

| Field        | Display                          | Edit                        |
| ------------ | -------------------------------- | --------------------------- |
| CCV          | `notary → profiles.display_name` | Dropdown + `dossier.assign` |
| NV phụ trách | `owner → profiles.display_name`  | Dropdown + `dossier.assign` |
| Hạn          | `due_at` relative + absolute     | Date picker                 |
| Chi nhánh    | `branches.name`                  | Read-only                   |

#### Tasks Section

- Shows all OPEN/IN_PROGRESS tasks for this dossier
- Click to mark IN_PROGRESS or DONE
- [+ Thêm] to create manual task
- Task owner displayed with avatar

#### Quick Info Section

| Field     | Source                                                    |
| --------- | --------------------------------------------------------- |
| SCC / Số  | Latest `issued_numbers.number_text` WHERE status='ACTIVE' |
| Tổng phí  | SUM(`dossier_fee_items.total_amount`)                     |
| Đã thu    | SUM of allocated payments (PAID only)                     |
| TT        | `dossiers.payment_status` badge                           |
| Lưu trữ   | `dossiers.archive_status` badge                           |
| Mã HS     | `dossiers.dossier_code`                                   |
| Loại DV   | `service_types.name`                                      |
| Loại HĐ   | `contract_types.name`                                     |
| Ngày nhận | `dossiers.received_at`                                    |
| Tạo bởi   | `profiles.display_name` via `created_by`                  |

### 4.6 Transition Dialog

When a transition requires a reason or assignment change, show a modal:

```
┌────────────────────────────────────────────────┐
│ Chuyển trạng thái                          [✕] │
├────────────────────────────────────────────────┤
│                                                │
│  Từ: Đang soạn thảo                           │
│  Đến: Chờ bổ sung giấy tờ                     │
│                                                │
│  Lý do: *                                      │
│  ┌────────────────────────────────────────┐    │
│  │ Thiếu giấy CNQSDĐ                     │    │
│  └────────────────────────────────────────┘    │
│                                                │
│  Gợi ý:                                       │
│  [Thiếu CCCD] [Thiếu sổ HK] [Thiếu CNQSDĐ]  │
│                                                │
│            [Hủy]  [Xác nhận chuyển ▶]         │
└────────────────────────────────────────────────┘
```

- Reason field: required when transition requires it
- Quick-fill suggestion chips
- Assignment fields (owner/notary) if applicable
- Confirmation button disabled until all required fields filled
- Optimistic concurrency: shows error if dossier was modified

---

## 5. Fast Service Pages

### 5.1 Certification: `/certification`

### 5.2 Certified Copy: `/certified-copy`

### 5.3 Translation: `/translation`

All three fast-service pages share the same layout structure, filtered
by service type. Each page is a pre-filtered view of the dossier list.

### 5.4 Shared Layout

```
┌────────────────────────────────────────────────────────────────────┐
│ Chứng thực (OR Sao y / Dịch thuật)     [Bảng | Board]  [+ Mới]  │
├────────────────────────────────────────────────────────────────────┤
│ Same table/board structure as §3, pre-filtered by service_type    │
│ Uses fast-service FSM columns for board view                      │
└────────────────────────────────────────────────────────────────────┘
```

### 5.5 Fast Service Workspace

Same workspace layout as §4, but:

- No "Hợp đồng" tab (no contract for fast services)
- No "Tài sản" tab (no assets for fast services)
- Uses fast-service FSM for workflow bar
- Simpler fee structure

---

## 6. Dashboard Page

### 6.1 Route: `/`

**Purpose**: At-a-glance overview of office activity.

### 6.2 Layout

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Tổng quan — Hôm nay: 12/08/2026                                        │
├────────────────────────────────────┬─────────────────────────────────────┤
│  📊 Summary Cards                  │  📅 Lịch hẹn hôm nay               │
│  ┌──────┐ ┌──────┐ ┌──────┐       │  09:00 — Nguyễn A (Mua bán)        │
│  │ Đang  │ │ Quá  │ │ Hôm  │       │  10:30 — Trần B (Chứng thực)       │
│  │ XL: 23│ │ hạn:5│ │ nay:8│       │  14:00 — Lê C (Ủy quyền)          │
│  └──────┘ └──────┘ └──────┘       │                                     │
├────────────────────────────────────┤                                     │
│  📋 Hồ sơ của tôi (gần đây)       │                                     │
│  ┌────────────────────────────────┐│                                     │
│  │ HS-01 | Mua bán | Soạn thảo   ││                                     │
│  │ HS-05 | Thế chấp | Chờ ký     ││                                     │
│  │ HS-07 | Ủy quyền | Nhập liệu  ││                                     │
│  └────────────────────────────────┘│                                     │
├────────────────────────────────────┤                                     │
│  ⚡ Dịch vụ nhanh hôm nay         │                                     │
│  CT: 5 | SY: 3 | DT: 1            │                                     │
└────────────────────────────────────┴─────────────────────────────────────┘
```

### 6.3 Summary Cards

| Card       | Query                                               | Color   |
| ---------- | --------------------------------------------------- | ------- |
| Đang xử lý | COUNT dossiers WHERE status NOT IN terminal AND org | Primary |
| Quá hạn    | COUNT WHERE overdue condition                       | Red     |
| Hôm nay    | COUNT WHERE `received_at::date = today`             | Green   |
| Chờ ký     | COUNT WHERE status = WAITING_SIGN                   | Orange  |

### 6.4 My Dossiers

- `WHERE owner_id = auth.uid() AND status NOT IN terminal`
- Sorted by `updated_at DESC`
- Limit 10

---

## 7. Status Badge Design

### 7.1 Status Colors (Notary)

| Status              | Color                | Badge Style          | Vietnamese     |
| ------------------- | -------------------- | -------------------- | -------------- |
| `NEW`               | `hsl(220, 10%, 60%)` | Gray outline         | Mới            |
| `ENTERING`          | `hsl(210, 70%, 50%)` | Blue filled          | Đang nhập liệu |
| `DRAFTING`          | `hsl(240, 60%, 55%)` | Indigo filled        | Đang soạn thảo |
| `WAITING_DOCUMENTS` | `hsl(40, 90%, 50%)`  | Amber filled         | Chờ bổ sung GT |
| `READY_FOR_REVIEW`  | `hsl(270, 55%, 55%)` | Violet filled        | Chờ duyệt      |
| `WAITING_SIGN`      | `hsl(25, 85%, 55%)`  | Orange filled        | Chờ ký         |
| `SIGNED`            | `hsl(170, 60%, 40%)` | Teal filled          | Đã ký          |
| `ISSUED`            | `hsl(145, 65%, 40%)` | Green filled         | Đã cấp số      |
| `WAITING_ARCHIVE`   | `hsl(215, 15%, 45%)` | Slate filled         | Chờ lưu trữ    |
| `COMPLETED`         | `hsl(145, 65%, 40%)` | Green filled + check | Hoàn tất       |
| `CANCELLED`         | `hsl(0, 65%, 50%)`   | Red filled + strike  | Đã hủy         |
| `REOPENED`          | `hsl(30, 80%, 50%)`  | Orange outline       | Mở lại         |

### 7.2 Status Colors (Fast Service)

| Status             | Color | Vietnamese     |
| ------------------ | ----- | -------------- |
| `RECEIVED`         | Gray  | Đã tiếp nhận   |
| `PROCESSING`       | Blue  | Đang xử lý     |
| `WAITING_CUSTOMER` | Amber | Chờ khách hàng |
| `READY`            | Teal  | Sẵn sàng       |
| `ISSUED`           | Green | Đã cấp         |
| `ARCHIVED`         | Slate | Đã lưu trữ     |
| `CANCELLED`        | Red   | Đã hủy         |

### 7.3 Payment Status Colors

| Status    | Color                      | Vietnamese        |
| --------- | -------------------------- | ----------------- |
| `UNPAID`  | `hsl(0, 60%, 50%)` Red     | Chưa thanh toán   |
| `PARTIAL` | `hsl(40, 90%, 50%)` Amber  | Thanh toán 1 phần |
| `PAID`    | `hsl(145, 65%, 40%)` Green | Đã thanh toán     |

---

## 8. Component Hierarchy (Phase 1)

### 8.1 Shared Components (src/components/)

```
src/components/
├── layout/
│   ├── Sidebar.tsx              [EXISTS, update for P1]
│   ├── Topbar.tsx               [EXISTS, update for P1]
│   └── AppShell.module.css
├── ui/
│   ├── Button.tsx               [NEW] Primary, Secondary, Danger, Ghost
│   ├── Badge.tsx                [NEW] Status badges with color mapping
│   ├── Dialog.tsx               [NEW] Modal dialog (transition, create)
│   ├── Input.tsx                [NEW] Text, Number, Date, Select
│   ├── Textarea.tsx             [NEW]
│   ├── Select.tsx               [NEW] Single + Multi select
│   ├── Checkbox.tsx             [NEW]
│   ├── DatePicker.tsx           [NEW]
│   ├── Tabs.tsx                 [NEW] Tab container + panels
│   ├── Card.tsx                 [NEW] Content card
│   ├── DataTable.tsx            [NEW] Sortable, filterable table
│   ├── EmptyState.tsx           [NEW] Empty list placeholder
│   ├── LoadingSpinner.tsx       [NEW]
│   ├── Toast.tsx                [NEW] Success/error notifications
│   ├── Tooltip.tsx              [NEW]
│   ├── Avatar.tsx               [NEW] User avatar
│   └── SearchInput.tsx          [NEW] Debounced search
├── workflow/
│   ├── WorkflowStepper.tsx      [NEW] Horizontal step indicator
│   ├── TransitionButton.tsx     [NEW] Workflow action button
│   ├── TransitionDialog.tsx     [NEW] Reason/assignment modal
│   ├── StatusBadge.tsx          [NEW] Colored status badge
│   └── KanbanColumn.tsx         [NEW] Board column + cards
└── data/
    ├── DossierCard.tsx          [NEW] Kanban card
    ├── PartyList.tsx            [NEW] Party CRUD list
    ├── ChecklistPanel.tsx       [NEW] Document checklist
    ├── FeeTable.tsx             [NEW] Fee items table
    ├── FileList.tsx             [NEW] File list + upload
    └── Timeline.tsx             [NEW] History timeline
```

### 8.2 Feature Components (src/features/)

```
src/features/
├── dossiers/
│   ├── components/
│   │   ├── DossierList.tsx          [NEW] Table view
│   │   ├── DossierBoard.tsx         [NEW] Kanban view
│   │   ├── DossierWorkspace.tsx     [NEW] Detail page container
│   │   ├── DossierInfoTab.tsx       [NEW]
│   │   ├── DossierChecklistTab.tsx  [NEW]
│   │   ├── DossierAssetsTab.tsx     [NEW]
│   │   ├── DossierContractTab.tsx   [NEW]
│   │   ├── DossierFeesTab.tsx       [NEW]
│   │   ├── DossierFilesTab.tsx      [NEW]
│   │   ├── DossierHistoryTab.tsx    [NEW]
│   │   └── DossierSidebar.tsx       [NEW] Assignment + tasks + info
│   ├── services/
│   │   └── dossier.service.ts       [NEW] CRUD + transition orchestration
│   ├── hooks/
│   │   ├── useDossier.ts            [NEW] Single dossier query
│   │   ├── useDossierList.ts        [NEW] List query + filters
│   │   ├── useDossierTransition.ts  [NEW] Mutation hook
│   │   └── useDossierTasks.ts       [NEW] Task queries
│   ├── types.ts                     [UPDATE] Add dossier domain types
│   ├── constants.ts                 [UPDATE] Status mappings, colors
│   └── index.ts                     [UPDATE] Re-export
├── workflow/
│   ├── services/
│   │   └── workflow.service.ts      [NEW] Transition logic
│   ├── types.ts                     [UPDATE] FSM types
│   ├── constants.ts                 [UPDATE] Transition tables
│   └── index.ts                     [UPDATE]
├── intake/
│   ├── components/
│   │   ├── AppointmentList.tsx       [NEW]
│   │   ├── QuickCreate.tsx           [NEW]
│   │   └── AppointmentDialog.tsx     [NEW]
│   ├── services/
│   │   └── intake.service.ts         [NEW]
│   ├── hooks/
│   │   └── useAppointments.ts        [NEW]
│   ├── types.ts                      [UPDATE]
│   └── index.ts                      [UPDATE]
├── customers/
│   ├── components/
│   │   ├── CustomerSearch.tsx        [NEW] Typeahead search
│   │   └── CustomerQuickForm.tsx     [NEW] Inline creation form
│   ├── services/
│   │   └── customer.service.ts       [NEW]
│   ├── hooks/
│   │   └── useCustomerSearch.ts      [NEW]
│   ├── types.ts                      [UPDATE]
│   └── index.ts                      [UPDATE]
└── assets/
    ├── components/
    │   ├── AssetSearch.tsx            [NEW]
    │   └── AssetForm.tsx              [NEW]
    ├── services/
    │   └── asset.service.ts           [NEW]
    ├── types.ts                       [UPDATE]
    └── index.ts                       [UPDATE]
```

---

## 9. Responsive Design

### 9.1 Desktop-First

NotaSys is a desktop-first application (per SRS §2). Minimum viewport:
1280px width. The sidebar is always visible.

### 9.2 Tablet Adaptation

For 768–1279px:

- Sidebar collapses to icon-only
- Workspace sidebar panel moves to bottom sheet
- Kanban board becomes horizontally scrollable

### 9.3 Mobile

Not a Phase 1 target. Show a "please use desktop" banner for < 768px.

---

## 10. Data Fetching Strategy

### 10.1 Server Components (SSR)

| Page               | Server-fetched data                  | Client-fetched data       |
| ------------------ | ------------------------------------ | ------------------------- |
| Dashboard          | Summary counts, today's appointments | My dossiers (interactive) |
| Dossier list       | Initial page of dossiers             | Subsequent pages, filters |
| Dossier workspace  | Dossier detail with all relations    | Tasks (polling), comments |
| Intake             | Today's appointments                 | Check-in mutations        |
| Fast service pages | Same as dossier list, pre-filtered   | Same                      |

### 10.2 Client-Side (TanStack Query)

| Query Key                    | Cache Time | Stale Time         | Refetch         |
| ---------------------------- | ---------- | ------------------ | --------------- |
| `['dossiers', filters]`      | 5 min      | 30 sec             | On window focus |
| `['dossier', id]`            | 5 min      | 0 (always refetch) | On mutation     |
| `['dossier', id, 'tasks']`   | 2 min      | 15 sec             | 30s polling     |
| `['dossier', id, 'history']` | 5 min      | 60 sec             | On mutation     |
| `['appointments', date]`     | 5 min      | 30 sec             | On window focus |
| `['customers', search]`      | 2 min      | 0                  | On input        |
| `['service_types']`          | 30 min     | 10 min             | Never (stable)  |
| `['contract_types']`         | 30 min     | 10 min             | Never (stable)  |
| `['party_roles']`            | 30 min     | 10 min             | Never (stable)  |

### 10.3 Optimistic Updates

**Allowed** for:

- Task status toggle (OPEN → IN_PROGRESS → DONE)
- Checklist item toggle (received = true/false)
- Comment creation

**NOT allowed** for:

- Workflow transitions (must validate server-side)
- Number issuance (must be atomic)
- Payment operations (must validate server-side)

### 10.4 Error Handling

All mutations display:

- **Success**: Toast notification (2s auto-dismiss)
- **Conflict (P0014)**: Full-screen overlay "Hồ sơ đã được cập nhật bởi người khác. Vui lòng tải lại." with [Tải lại] button
- **Permission (P0011)**: Toast "Bạn không có quyền thực hiện thao tác này."
- **Guard (P0013)**: Toast with specific guard failure message
- **Network error**: Toast "Lỗi kết nối. Vui lòng thử lại."
