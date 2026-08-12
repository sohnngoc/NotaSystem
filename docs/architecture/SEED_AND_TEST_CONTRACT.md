# NotaSys v2 — Seed Data & Test Contract

> Seed data specification for development/testing environments.
> Test contracts for database-level verification.

---

## 1. Seed Data Catalog

### 1.1 Permissions (Global)

Insert all permission codes from RLS_SECURITY_MODEL.md §4.1.
Total: ~45 permission codes across 10 modules.

```sql
INSERT INTO permissions (id, code, name, module) VALUES
  (gen_random_uuid(), 'dossier.create', 'Create dossiers', 'dossier'),
  (gen_random_uuid(), 'dossier.view', 'View dossiers', 'dossier'),
  -- ... all 45 permissions per §4.1
```

### 1.2 Organization

```sql
INSERT INTO organizations (id, name, short_name) VALUES
  ('00000000-0000-4000-a000-000000000001', 'Văn phòng công chứng Mẫu', 'VPCC Mẫu');
```

### 1.3 Branch

```sql
INSERT INTO branches (organization_id, code, name) VALUES
  ('00000000-0000-4000-a000-000000000001', 'MAIN', 'Trụ sở chính');
```

### 1.4 Roles

7 default roles per RLS_SECURITY_MODEL.md §4.2:

| Code           | Name (Vietnamese)     |
| -------------- | --------------------- |
| `ADMIN`        | Quản trị viên         |
| `MANAGER`      | Trưởng phòng          |
| `NOTARY_STAFF` | Nhân viên (NV)        |
| `NOTARY`       | Công chứng viên (CCV) |
| `CASHIER`      | Thu ngân              |
| `ARCHIVE`      | Lưu trữ               |
| `RECEPTIONIST` | Lễ tân                |

### 1.5 Role → Permission Mapping

Populate `role_permissions` per the matrix in RLS_SECURITY_MODEL.md §4.2.

> **PROVISIONAL CONFIGURATION**: These default role → permission mappings
> are reasonable starting points. They are NOT confirmed business rules.
> In particular:
>
> - Whether ordinary NV may issue legal numbers is **UNCONFIRMED**.
> - Whether only CCV can execute signing transitions is **UNCONFIRMED**.
> - Exact permission boundaries between MANAGER and ADMIN are **UNCONFIRMED**.
>
> The authorization system is permission-driven. Roles are containers for
> permissions. The mappings below can be reconfigured in the admin UI
> without code changes.

### 1.6 Test Profiles

| Email                  | Role         | display_short_code | Name             |
| ---------------------- | ------------ | ------------------ | ---------------- |
| `admin@test.local`     | ADMIN        | Admin              | Nguyễn Văn Admin |
| `manager@test.local`   | MANAGER      | QL                 | Trần Thị Quản Lý |
| `nv1@test.local`       | NOTARY_STAFF | Thư                | Lê Văn Thư       |
| `nv2@test.local`       | NOTARY_STAFF | L                  | Phạm Thị Linh    |
| `nv3@test.local`       | NOTARY_STAFF | Thảo               | Vũ Thị Thảo      |
| `ccv1@test.local`      | NOTARY       | H                  | Hoàng Văn Hùng   |
| `ccv2@test.local`      | NOTARY       | X                  | Nguyễn Thị Xuân  |
| `cashier@test.local`   | CASHIER      | TN                 | Đỗ Thị Thu Ngân  |
| `archive@test.local`   | ARCHIVE      | LT                 | Bùi Văn Lưu Trữ  |
| `reception@test.local` | RECEPTIONIST | LT                 | Ngô Thị Lễ Tân   |

**Note**: `display_short_code` values match those seen in the actual office
reports (e.g., "Thư", "L", "Thảo", "H", "X" in the transaction register).

### 1.7 Service Types

| Code     | Name       | Category         | is_fast_service |
| -------- | ---------- | ---------------- | --------------- |
| `NOTARY` | Công chứng | `NOTARY`         | false           |
| `CERT`   | Chứng thực | `CERTIFICATION`  | true            |
| `COPY`   | Sao y      | `CERTIFIED_COPY` | true            |
| `TRANS`  | Dịch thuật | `TRANSLATION`    | true            |

### 1.8 Contract Types

| Code               | Name                             | Short Name                    | requires_asset |
| ------------------ | -------------------------------- | ----------------------------- | -------------- |
| `MUA_BAN`          | Hợp đồng mua bán                 | HĐ MUA BÁN                    | true           |
| `MUA_BAN_XE`       | Hợp đồng mua bán xe              | HĐ MUA BÁN XE                 | true           |
| `MUA_BAN_CAN_HO`   | Hợp đồng mua bán căn hộ chung cư | HĐ MUA BÁN CĂN HỘ CHUNG CƯ    | true           |
| `THE_CHAP`         | Hợp đồng thế chấp                | HĐ THẾ CHẤP                   | true           |
| `TANG_CHO`         | Hợp đồng tặng cho                | HĐ TẶNG CHO                   | true           |
| `UY_QUYEN_HD`      | Hợp đồng ủy quyền                | HĐ ỦY QUYỀN                   | false          |
| `UY_QUYEN_GIAY`    | Giấy ủy quyền                    | GIẤY ỦY QUYỀN                 | false          |
| `DI_CHUC`          | Di chúc                          | DI CHÚC                       | true           |
| `THOA_THUAN`       | Văn bản thỏa thuận               | VB THỎA THUẬN                 | false          |
| `CHUYEN_NHUONG`    | Hợp đồng chuyển nhượng           | HĐ CHUYỂN NHƯỢNG              | true           |
| `PHAN_CHIA_DS`     | Văn bản phân chia di sản         | VB PHÂN CHIA DS               | true           |
| `TT_CHIA_TS_CHUNG` | Văn bản TT chia tài sản chung    | VĂN BẢN TT CHIA TÀI SẢN CHUNG | true           |
| `TU_CHOI_DI_SAN`   | Từ chối nhận di sản              | TỪ CHỐI NHẬN DI SẢN           | false          |
| `CAM_KET_TS_RIENG` | Cam kết tài sản riêng            | CAM KẾT TÀI SẢN RIÊNG         | false          |
| `VAY_TIEN`         | Hợp đồng vay tiền                | HĐ VAY TIỀN                   | false          |
| `CHAM_DUT_HD`      | Chấm dứt hợp đồng                | CHẤM DỨT HĐ                   | false          |
| `THUE_NHA`         | Hợp đồng thuê nhà                | HĐ THUÊ NHÀ                   | true           |

**Source**: Observed contract types from transaction register images.
**Data provenance**: All entries seeded with `data_source = 'LEGACY_REPORT'`
and `is_verified = false`.

> **PROVISIONAL**: These 17 types are OBSERVED in legacy reports. They are
> NOT proven to be the complete legal catalog. The admin UI allows creating,
> editing, and deactivating contract types. The business should review and
> verify each type before going live.

### 1.9 Party Roles

| Code                | Name                |
| ------------------- | ------------------- |
| `BEN_BAN`           | Bên bán             |
| `BEN_MUA`           | Bên mua             |
| `BEN_TANG`          | Bên tặng cho        |
| `BEN_NHAN_TANG`     | Bên được tặng cho   |
| `BEN_THE_CHAP`      | Bên thế chấp        |
| `BEN_NHAN_THE_CHAP` | Bên nhận thế chấp   |
| `BEN_UY_QUYEN`      | Bên ủy quyền        |
| `BEN_DUOC_UY_QUYEN` | Bên được ủy quyền   |
| `NGUOI_LAP`         | Người lập (di chúc) |
| `DAI_DIEN`          | Đại diện pháp luật  |
| `DONG_SO_HUU`       | Đồng sở hữu         |
| `BEN_THUE`          | Bên thuê            |
| `BEN_CHO_THUE`      | Bên cho thuê        |
| `BEN_VAY`           | Bên vay             |
| `BEN_CHO_VAY`       | Bên cho vay         |
| `NGUOI_LIEN_QUAN`   | Người liên quan     |

### 1.10 Number Sequences

| Code      | Name          | Prefix         | Pad Width      | Reset Rule     |
| --------- | ------------- | -------------- | -------------- | -------------- |
| `NOTARY`  | Sổ công chứng | _configurable_ | _configurable_ | _configurable_ |
| `CERT`    | Sổ chứng thực | _configurable_ | _configurable_ | _configurable_ |
| `COPY`    | Sổ sao y      | _configurable_ | _configurable_ | _configurable_ |
| `TRANS`   | Sổ dịch thuật | _configurable_ | _configurable_ | _configurable_ |
| `DOSSIER` | Mã hồ sơ      | _configurable_ | _configurable_ | _configurable_ |

> **BUSINESS CONFIRMATION REQUIRED**: The report images show sequential SCC
> values (e.g., 1115, 1116) but do NOT prove:
>
> - Fixed 4-digit padding
> - No prefix in all cases
> - Annual reset policy
>
> All format parameters (prefix, suffix, pad_width, separator, reset_rule)
> remain configurable per `number_sequences` table definition.
> Seed data should use reasonable defaults (e.g., pad_width=4, reset_rule=YEARLY)
> but these are **not confirmed rules**.

### 1.11 Fee Catalog

| Code             | Name           | fee_type   | Default Amount |
| ---------------- | -------------- | ---------- | -------------- |
| `PHI_CC`         | Phí công chứng | SERVICE    | NULL (varies)  |
| `PHI_DV`         | Phí dịch vụ    | SERVICE    | NULL           |
| `PHI_NN`         | Phí nhà nước   | GOVERNMENT | NULL           |
| `PHI_SAO_Y`      | Phí sao y      | SERVICE    | 10000          |
| `PHI_DICH_THUAT` | Phí dịch thuật | SERVICE    | NULL           |

### 1.12 Expense Categories

| Code              | Name                          |
| ----------------- | ----------------------------- |
| `LUONG`           | Chi lương                     |
| `TRICH_NHUONG_NH` | Tổng trích % cho NH, CTV      |
| `DIEN`            | Tiền điện                     |
| `HUY_TAI_LIEU`    | Trả tiền mua máy hủy tài liệu |
| `VAN_PHONG_PHAM`  | Trả tiền VPP                  |
| `THUE_NHA`        | Tiền thuê nhà                 |
| `BHXH`            | Văn phòng đóng BHXH           |
| `LAT_VAT`         | T.Mặt để chi lặt vặt VP       |
| `KHAC`            | Chi phí khác                  |

**Source**: Expense categories from `report_expense_summary Large.jpeg`.

### 1.13 Financial Accounts

> **Correction (P0-O2R)**: Only confirmed office accounts are seeded as
> `financial_accounts`. Observed names from the expense report that may be
> external counterparties (not office-owned accounts) are seeded as
> `financial_counterparties` instead.

| Code       | Name        | Type | Confirmed?                        |
| ---------- | ----------- | ---- | --------------------------------- |
| `TIEN_MAT` | Tiền mặt VP | CASH | Yes — every office has a cash box |

> **BUSINESS CONFIRMATION REQUIRED**: The following names were observed in
> the expense report. It is unclear which represent office-owned bank accounts
> vs. external counterparties. They are seeded as `financial_counterparties`
> until the business confirms which are actual office accounts.

### 1.14 Financial Counterparties

> **Provisional**: All observed from `report_expense_summary Large.jpeg`.
> `counterparty_type` values are best-effort classification — NOT confirmed.

| Name                                  | Type (provisional)    | Note                      |
| ------------------------------------- | --------------------- | ------------------------- |
| Agribank ĐN - P.Doanh nghiệp (C.Thảo) | FINANCIAL_INSTITUTION | May be office account     |
| Agribank ĐN - P.Cá nhân (C.Phượng)    | FINANCIAL_INSTITUTION | May be office account     |
| Quỹ Tín dụng                          | FINANCIAL_INSTITUTION | May be office account     |
| EXIM Đồng Nai                         | FINANCIAL_INSTITUTION | May be office account     |
| SG Công thương (kế VP)                | FINANCIAL_INSTITUTION | May be office account     |
| Kiên Long Đồng Nai                    | FINANCIAL_INSTITUTION | May be office account     |
| Vietin Đồng Nai (P.Bán lẻ)            | FINANCIAL_INSTITUTION | May be office account     |
| Vietin Đồng Nai (Pgd Bửu Hòa) - tuyến | FINANCIAL_INSTITUTION | May be office account     |
| ShinHan Biên Hòa (C.Kiều)             | FINANCIAL_INSTITUTION | May be office account     |
| Dịch thuật Anh Trung                  | PARTNER               | External service provider |
| NCB                                   | FINANCIAL_INSTITUTION | May be office account     |

> **Migration path**: When business confirms which counterparties are actual
> office accounts, create corresponding `financial_accounts` records and
> optionally link them via `financial_counterparties.linked_account_id` (if
> added) or by matching `code`.

### 1.15 Document Requirements

| Service Type     | Requirement                       |
| ---------------- | --------------------------------- |
| ALL              | CCCD/CMND                         |
| ALL              | Sổ hộ khẩu                        |
| NOTARY (Land)    | Giấy chứng nhận QSDĐ              |
| NOTARY (Land)    | Giấy xác nhận tình trạng hôn nhân |
| NOTARY (Vehicle) | Giấy đăng ký xe                   |
| NOTARY (Vehicle) | Chứng nhận đăng ký xe             |

**Note**: Per OQ-014, this is a starter set. Admin UI allows customization.

---

## 2. Test Data Scenarios

### 2.1 Scenario: Normal Dossier Lifecycle

1. Create customer "TRỊNH QUANG KHÁNH" with CCCD
2. Create dossier: NOTARY service, GIẤY ỦY QUYỀN contract type
3. Add party with role BEN_UY_QUYEN
4. Transition: NEW → ENTERING → DRAFTING → READY_FOR_REVIEW → WAITING_SIGN → SIGNED
5. Issue number: SCC 1116
6. Transition: SIGNED → ISSUED → WAITING_ARCHIVE → COMPLETED
7. Record payment: 600,000 VND, CASH
8. Allocate payment to dossier
9. Verify: payment_status = PAID, archive_status progresses

### 2.2 Scenario: Multi-Dossier Payment

1. Create 2 dossiers for same customer
2. Record single payment of 2,100,000 VND
3. Allocate: dossier A = 1,000,000, dossier B = 1,100,000
4. Verify: both dossiers show correct payment_status
5. Transaction register shows 1,000,000 for A and 1,100,000 for B

### 2.3 Scenario: Number Correction

1. Issue number SCC 1200 to dossier A
2. Realize error → void SCC 1200 with reason
3. Reissue → get SCC 1201 with `replaces_id` pointing to 1200
4. Verify: 1200 shows as VOID, 1201 is ACTIVE, `replaces_id` links them
5. Transaction register shows 1201 (not 1200)

### 2.4 Scenario: Period Closing

1. Record payments and expenses for month of May 2026
2. Close period: MONTH, 2026-05-01 to 2026-05-31
3. Verify: summary_json contains correct totals
4. Attempt to create expense on May 15 → rejected
5. Reopen period with reason → expense allowed again

---

## 3. Test Contracts (Database Level)

These are verifiable assertions for database-level testing:

### 3.1 Schema Integrity Tests

```
T-001: Every table with organization_id has RLS ENABLED and FORCED
T-002: Every SECURITY DEFINER function has search_path = public, pg_temp
T-003: Every SECURITY DEFINER function has REVOKE ALL FROM PUBLIC
T-004: Every table with updated_at has fn_set_updated_at trigger
T-005: audit_logs has NO UPDATE or DELETE RLS policies
T-006: All status CHECK constraints match the documented valid values
T-007: All UNIQUE constraints match DATABASE_SCHEMA_CATALOG.md
T-008: No ON DELETE CASCADE on Category A legal/business tables (per DATABASE_ARCHITECTURE.md §9.2)
```

### 3.2 RPC Integrity Tests

```
T-010: rpc_issue_number returns same number for same dossier (idempotent)
T-011: rpc_issue_number under concurrent calls produces no duplicates
T-012: rpc_issue_number resets counter on year boundary
T-013: rpc_transition_dossier rejects invalid transitions
T-014: rpc_transition_dossier enforces permission checks
T-015: rpc_transition_dossier enforces guard_checklist_complete
T-016: rpc_allocate_payment rejects over-allocation
T-017: rpc_allocate_payment updates dossier.payment_status correctly
T-018: rpc_void_payment recalculates payment_status for affected dossiers
T-019: rpc_close_period prevents duplicate close
T-020: rpc_correct_number creates void + replacement chain
```

### 3.3 RLS Tests

```
T-030: User A cannot SELECT data from User B's organization
T-031: User A cannot INSERT data into User B's organization
T-032: User A cannot UPDATE data in User B's organization
T-033: No user can DELETE from audit_logs
T-034: No user can UPDATE audit_logs
T-035: User without dossier.create cannot INSERT dossiers (via RPC)
T-036: User without payment.void cannot void payments (via RPC)
T-037: SECURITY DEFINER functions still enforce org isolation
T-038: Service role key bypasses RLS (documented, not a bug)
```

### 3.4 View Integrity Tests

```
T-040: vw_transaction_register shows allocated_amount, not payment.amount
T-041: vw_transaction_register excludes voided payments
T-042: vw_transaction_register sorts by date then SCC number
T-043: vw_legal_register only shows ACTIVE issued numbers
T-044: vw_legal_register fee columns match dossier_fee_items by fee_type
T-045: vw_daily_actual_receipts uses payment.amount (not allocations)
T-046: vw_monthly_income_expense management_delta = income - expense
T-047: vw_payment_reconciliation unallocated = payment.amount - sum(allocations)
```
