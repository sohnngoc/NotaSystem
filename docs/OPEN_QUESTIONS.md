# NotaSys v2 — Open Questions

> Items requiring client/stakeholder confirmation before implementation. Each
> question includes impact level, proposed default, and the specification section
> that surfaced it.
>
> **Updated by P0-O2R** — classifications corrected. Items previously marked
> as resolved solely based on report image evidence have been restored as open.
>
> **Classification key**:
>
> - **BLOCKING**: Must resolve before implementing the related module.
> - **IMPORTANT BUT CONFIGURABLE**: Should resolve, but a configurable default
>   allows development to proceed.
> - **NON-BLOCKING**: Can proceed with defaults.

---

## BLOCKING (Must resolve before implementing the related module)

### OQ-001: Exact Number Sequence Formats

**Source**: A §16.1, B §8, C §6.1

**Question**: What are the exact format strings for each number sequence?

| Sequence                   | Example format we assume        | Needs confirmation                                  |
| -------------------------- | ------------------------------- | --------------------------------------------------- |
| Notary/SCC (số công chứng) | `{YYYY}/{branch_code}/{nnnnnn}` | Prefix, zero-pad width, separator, branch inclusion |
| Certification (chứng thực) | `CT-{YYYY}/{nnnnnn}`            | Same                                                |
| Certified Copy (sao y)     | `SY-{YYYY}/{nnnnnn}`            | Same                                                |
| Translation (dịch thuật)   | `DT-{YYYY}/{nnnnnn}`            | Same                                                |
| Dossier code               | `HS-{YYYY}{MM}{DD}-{nnnn}`      | Auto-generated or staff-entered?                    |

**Reset rule**: Do sequences reset yearly, monthly, or run continuously?

**Impact**: Blocking for NumberingService and `issue_number()` RPC implementation.

**Default assumption**: All format parameters (prefix, suffix, pad_width,
separator, reset_rule) are configurable per `number_sequences` table.
Seed data uses reasonable defaults (pad_width=4, reset_rule=YEARLY) but
these are NOT confirmed rules.

> **P0-O2R correction**: The report images show sequential SCC values
> (e.g., 1115, 1116) but do NOT prove fixed 4-digit padding, no prefix,
> or annual reset. These claims have been removed from the design.

---

### OQ-002: Contract Type Catalog

**Source**: A §16.2, B §7

**Question**: What is the complete list of contract types currently in use?

Partial list from spec context:

- Mua bán (Buy/Sell)
- Tặng cho (Gift/Donation)
- Thế chấp (Mortgage)
- Ủy quyền (Power of Attorney)
- Di chúc (Testament/Will)
- Văn bản thỏa thuận (Agreement)
- ... (others?)

**Impact**: Blocking for seed data and document requirement mapping.

**Default assumption**: 17 contract types observed in legacy reports are seeded
with `data_source = 'LEGACY_REPORT'` and `is_verified = false`. Admin UI
allows adding, editing, and deactivating contract types.

> **P0-O2R correction**: These 17 types are OBSERVED, not proven to be the
> complete legal catalog. The catalog is extensible by design.

---

### OQ-003: Permission Matrix Sign-Off

**Source**: A §18, C §5

**Question**: Has the proposed permission matrix (C §5) been approved by the
office manager? Specifically:

- Can staff (NV) issue numbers, or only CCV?
- Can thu ngân (cashier) view dossier details beyond payment info?
- Can lưu trữ (archive) staff modify dossier data?
- Who exactly can void a payment?
- Who can reopen a completed dossier?

**Impact**: Blocking for RLS policies and RBAC implementation in Phase 1.

**Default assumption**: Use C §5 as-is. Make permissions granular so
reassignment is a config change, not a code change.

> **P0-O2R correction**: Default role → permission mappings are marked as
> PROVISIONAL CONFIGURATION. In particular:
>
> - Whether ordinary NV may issue legal numbers is **UNCONFIRMED**.
> - Whether only CCV can execute signing transitions is **UNCONFIRMED**.
> - Exact permission boundaries between MANAGER and ADMIN are **UNCONFIRMED**.
>   The authorization system is permission-driven. Mappings are reconfigurable
>   without code changes.

---

## IMPORTANT BUT CONFIGURABLE (Should resolve; configurable defaults allow progress)

### OQ-004: Fee Calculation Rules

**Source**: A §16.6, B §13

**Question**: How are fees calculated?

- Fixed amount per contract/service type?
- Based on transaction value (percentage)?
- Based on number of copies/pages?
- Staff enters manually with catalog as guide?

**Impact**: Affects `dossier_fee_items` creation logic and fee catalog design.

**Default assumption**: Fee catalog provides suggested amounts; staff can
override per dossier. No automatic percentage-based calculation in MVP.

---

### OQ-005: Meaning of Handwritten Checkmarks in Transaction Register

**Source**: D §12

**Question**: The handwritten register photos show checkmarks (✓) in a column.
What do these represent?

- Verified by manager?
- Payment confirmed?
- Document returned to customer?
- Quality check completed?

**Impact**: Affects `vw_transaction_register` columns and report UI.

**Default assumption**: No dedicated field on `dossiers`. The `report_note`
column is available for free-text annotation. If business confirms the marks
represent a specific status/flag, a dedicated field can be added.

> **P0-O2R correction**: The `verification_mark` field has been REMOVED from
> the dossier table. Report images prove the existence of handwritten marks
> but NOT their business meaning. Do not model a field for this until the
> business confirms what ✓/V/X represent.

**Classification**: IMPORTANT BUT CONFIGURABLE

---

### OQ-006: "SCC" Column Mapping

**Source**: D §12

**Question**: Is "SCC" (số công chứng) always the notary number? Does every
row in the transaction register have an SCC, or only notary/contract dossiers?
For fast services (certification, copy, translation), which number appears
in this column?

**Impact**: Affects `vw_transaction_register` view definition.

**Default assumption**: SCC column shows the primary issued number for each
dossier, regardless of service type. The column header is "SCC/Số" (configurable
label).

---

### OQ-007: Two Money Columns in Legal Register

**Source**: D §12

**Question**: The legal register sample appears to have two separate money
columns. What do they represent?

- Notary fee vs. office fee?
- Government fee vs. service fee?
- Expected amount vs. actual received?

**Impact**: Affects `vw_legal_register` and fee item categorization.

**Default assumption**: The `fee_type` field on `dossier_fee_items` provides
a configurable grouping key. Initial CHECK values: `SERVICE`, `GOVERNMENT`,
`OTHER`. The legal register view uses `fee_type` as a generic grouping key
to produce separate columns, but the exact semantic mapping is NOT confirmed.

> **P0-O2R correction**: Do NOT assume the columns represent SERVICE vs
> GOVERNMENT fees without business confirmation. The `fee_type` mechanism
> is configuration-driven and supports any category names.

**Classification**: IMPORTANT BUT CONFIGURABLE

---

### OQ-008: Bank/Partner Commission Semantics

**Source**: D §12

**Question**: The expense samples mention "ngân hàng" (bank) and "đối tác"
(partner) amounts. Are these:

- Commissions paid to referral partners?
- Bank transfer fees?
- Revenue sharing with partner offices?
- Some other expense class?

**Impact**: Affects `financial_counterparties` categorization and expense
reporting.

**Default assumption**: Observed names from the expense report are seeded as
`financial_counterparties`, NOT as `financial_accounts`. The observed list
contains both what appear to be financial institutions and at least one
non-bank counterparty ("Dịch thuật Anh Trung"). All are seeded with
`counterparty_type` as best-effort classification.

Only confirmed office accounts (e.g., petty cash box) are seeded as
`financial_accounts`. When the business confirms which counterparties are
actual office-owned bank accounts, corresponding `financial_accounts`
records should be created.

> **P0-O2R correction**: The previous design incorrectly treated all observed
> names as confirmed bank accounts. They are now `financial_counterparties`
> with `counterparty_type = 'FINANCIAL_INSTITUTION'` (provisional).

**Classification**: IMPORTANT BUT CONFIGURABLE

---

### OQ-009: Report Format Compliance

**Source**: A §16.7, D §12

**Question**: Which reports must exactly match an official government/legal
form format, versus only preserving the same information in a readable format?

**Impact**: Affects PDF template design effort.

**Default assumption**: Web grid uses a clean, normalized layout. PDF/print
templates attempt to match the general structure of existing paper forms but
are not pixel-perfect replicas. Exact-match templates are built only for
reports explicitly identified as government-required.

---

## NON-BLOCKING (Can proceed with defaults)

### OQ-010: Historical Data Migration Volume

**Source**: A §16.10

**Question**: How many years of historical data need to be migrated? What
format (Excel, old database, paper scans)?

**Impact**: Affects migration tooling in Phase 7.

**Default assumption**: Migration tooling deferred to Phase 7. Schema supports
batch import with `migration_batch_id` tracking.

---

### OQ-011: Multi-Branch from Day One?

**Source**: A §16.11

**Question**: Will there be multiple branches at launch, or is this a
single-branch office initially?

**Impact**: Affects UI complexity (branch selector visibility) and testing scope.

**Default assumption**: Single branch at launch. Branch selector is hidden but
schema and RLS are multi-branch ready. Toggle via org settings.

---

### OQ-012: On-Premise Requirement

**Source**: A §16.12

**Question**: Is there any requirement for on-premise/local server alongside
cloud deployment?

**Impact**: Affects deployment architecture fundamentally.

**Default assumption**: Cloud-only (Supabase + Vercel). On-premise is out of
scope for MVP.

---

### OQ-013: Slip Content

**Source**: A §16.8

**Question**: Are payment slips stored as:

- Scanned images/PDFs only?
- Images + structured metadata (bank reference, transaction ID)?
- Auto-generated receipts from the system?

**Impact**: Affects payment slip data model.

**Default assumption**: Slip is an uploaded file (image/PDF) linked to the
payment record. Payment record already captures method, reference_no, and
amount. Auto-generated receipt is a post-MVP feature.

---

### OQ-014: Checklist Requirements per Contract Type

**Source**: B §12

**Question**: What is the complete document requirement checklist for each
contract type? Example: Buy/Sell requires {CCCD, certificate of land use right,
marriage certificate, ...}.

**Impact**: Affects seed data for `document_requirements`.

**Default assumption**: Create a generic checklist template with common
documents (CCCD, hộ khẩu, giấy CNQSDĐ, etc.) and link to contract types.
Admin UI allows customization. Exact per-type requirements populated after
client confirmation.

---

### OQ-015: Witness Clause Inventory

**Source**: B §11

**Question**: How many witness clause templates are currently in use? Are they
per contract type or per specific transaction scenario?

**Impact**: Affects seed data for `witness_clause_templates`.

**Default assumption**: Create 3-5 sample witness clause templates. Admin UI
allows adding/versioning more.

---

## Resolution Log

| OQ  | Resolution Date | Decision | Decided By |
| --- | --------------- | -------- | ---------- |
|     |                 |          |            |

> Update this log as questions are resolved. Link to relevant ADRs if the
> resolution changes architecture.

| OQ     | Status                                           | Classification             |
| ------ | ------------------------------------------------ | -------------------------- |
| OQ-001 | OPEN — configurable defaults seeded              | BLOCKING                   |
| OQ-002 | OPEN — 17 provisional types seeded               | BLOCKING                   |
| OQ-003 | OPEN — provisional mappings seeded               | BLOCKING                   |
| OQ-004 | Defaulted — fee catalog with overrides           | IMPORTANT BUT CONFIGURABLE |
| OQ-005 | **OPEN** — no field added (P0-O2R)               | IMPORTANT BUT CONFIGURABLE |
| OQ-006 | Configurable — shows primary issued number       | IMPORTANT BUT CONFIGURABLE |
| OQ-007 | **OPEN** — grouping mechanism only (P0-O2R)      | IMPORTANT BUT CONFIGURABLE |
| OQ-008 | **OPEN** — counterparties not confirmed (P0-O2R) | IMPORTANT BUT CONFIGURABLE |
| OQ-009 | Defaulted                                        | NON-BLOCKING               |
| OQ-010 | Defaulted                                        | NON-BLOCKING               |
| OQ-011 | Defaulted                                        | NON-BLOCKING               |
| OQ-012 | Defaulted                                        | NON-BLOCKING               |
| OQ-013 | Defaulted                                        | NON-BLOCKING               |
| OQ-014 | Defaulted                                        | NON-BLOCKING               |
| OQ-015 | Defaulted                                        | NON-BLOCKING               |
