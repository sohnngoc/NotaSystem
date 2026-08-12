# NotaSys v2 — Test Strategy

> Testing pyramid, tooling choices, business-critical test scenarios, and
> coverage expectations.

---

## 1. Testing Pyramid

```
                    ┌───────────┐
                    │   E2E     │  ← Playwright (6-10 critical flows)
                    │  (few)    │
                ┌───┴───────────┴───┐
                │   Integration     │  ← Vitest (business logic + hooks)
                │   (moderate)      │
            ┌───┴───────────────────┴───┐
            │       Unit Tests          │  ← Vitest (pure logic, no DB)
            │       (many)              │
            └───────────────────────────┘
```

| Level        | Tool                                         | Runs Against                                    | CI Trigger                        |
| ------------ | -------------------------------------------- | ----------------------------------------------- | --------------------------------- |
| Unit         | Vitest                                       | Memory (no DB)                                  | Every PR                          |
| Integration  | Vitest                                       | Supabase Cloud DEV (via anon key)               | Every PR                          |
| Database     | pgTAP                                        | Supabase Cloud TEST (Session Pooler, port 5432) | Every PR (migration/test changes) |
| E2E          | Playwright                                   | Staging / Preview (Vercel + Supabase Cloud)     | Staging deploy, scheduled nightly |
| Concurrency  | `run-concurrency-test.sh` (20 parallel psql) | Supabase Cloud TEST                             | Targeted PRs, Phase-0 gate        |
| Security/RLS | pgTAP + real cloud JWT context               | Supabase Cloud TEST                             | Every PR (RLS changes)            |

> **No Docker.** No `supabase start`. No local containers.
> All database tests target `notasys-test` via `SUPABASE_TEST_DB_URL` (Session Pooler).

---

## 2. Unit Tests

### 2.1 What to Unit Test

Pure functions and logic that do not require database or network access:

| Module       | Unit Test Targets                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `workflow`   | Transition validation: valid/invalid transitions for every state; guard functions (checklistComplete, hasIssuedNumber, archiveComplete) |
| `numbering`  | Number format generation: prefix + zero-padded value + suffix; reset rule detection (year/month boundary)                               |
| `payments`   | Fee total computation: quantity × unit_amount; payment status derivation from allocations vs fees; allocation sum validation            |
| `auth`       | Permission predicates: `hasPermission()`, `requirePermission()` with mock role/permission sets                                          |
| `validation` | Zod schema validation: valid inputs pass, invalid inputs produce correct Vietnamese error messages                                      |
| `utils`      | `normalizeVietnamese()` diacritics stripping; `formatMoney()` VND formatting; `formatDate()` locale formatting                          |
| `reports`    | Filter validation; date range normalization; report code mapping                                                                        |

### 2.2 Unit Test Conventions

```typescript
// features/workflow/services/__tests__/workflow-transitions.test.ts

describe('WorkflowTransitions', () => {
  describe('Notary dossier', () => {
    it('allows NEW → ENTERING', () => { ... });
    it('rejects NEW → SIGNED (invalid skip)', () => { ... });
    it('requires reason for → WAITING_DOCUMENTS', () => { ... });
    it('requires dossier.reopen permission for COMPLETED → REOPENED', () => { ... });
  });

  describe('Fast service', () => {
    it('allows RECEIVED → PROCESSING', () => { ... });
    it('rejects RECEIVED → ISSUED (must go through PROCESSING)', () => { ... });
  });
});
```

### 2.3 Coverage Targets

| Module                                  | Line Coverage Target                |
| --------------------------------------- | ----------------------------------- |
| `workflow/services`                     | ≥ 95%                               |
| `numbering/services`                    | ≥ 95%                               |
| `payments/services` (calculation logic) | ≥ 90%                               |
| `auth/permissions`                      | ≥ 90%                               |
| `utils/*`                               | ≥ 85%                               |
| Overall project                         | ≥ 70% (meaningful, not boilerplate) |

---

## 3. Integration Tests

### 3.1 What to Integration Test

Multi-layer scenarios that exercise service → database round trips:

| Test Scenario                          | Services Involved                          | Key Assertions                                                                                                            |
| -------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Create dossier with parties and assets | DossierService, PartyService, AssetService | Dossier created with correct status NEW; parties linked; assets linked; step history has initial entry; audit log written |
| Workflow transition happy path         | WorkflowService                            | Status updated; step_history inserted; current_step_code/next_action denormalized; audit logged                           |
| Workflow transition with guard         | WorkflowService                            | DRAFTING → READY_FOR_REVIEW rejected when checklist incomplete; accepted when complete                                    |
| Issue number                           | NumberingService (RPC)                     | Sequence incremented; issued_numbers row created; dossier updated; number is unique                                       |
| Record payment with allocation         | PaymentService                             | Payment inserted; allocations sum ≤ payment amount; dossier payment_status recalculated                                   |
| Void payment                           | PaymentService                             | Payment status = VOID; allocations voided; dossier payment_status recalculated; audit logged with reason                  |
| Upload file and set archive status     | FileService                                | File metadata inserted; archive_status updated; audit logged                                                              |
| Create expense                         | ExpenseService                             | Expense inserted with category and counterparty; audit logged                                                             |
| Close period                           | ClosingService                             | Period closing created; snapshot stored; subsequent mutations in period blocked                                           |
| Customer dedup warning                 | PartyService                               | Creating customer with existing CCCD returns warning but succeeds                                                         |

### 3.2 Integration Test Setup

```typescript
// tests/fixtures/setup.ts

beforeAll(async () => {
  // Start Supabase local
  // Run migrations
  // Seed test organization, branch, profiles, roles, permissions
});

afterEach(async () => {
  // Truncate all test data (preserve seed master data)
});

afterAll(async () => {
  // Stop Supabase local
});
```

### 3.3 Test Data Factories

```typescript
// tests/fixtures/factories.ts

export const createTestOrganization = (overrides?: Partial<Organization>) => ({
  id: randomUUID(),
  name: 'Test Notary Office',
  ...overrides,
});

export const createTestDossier = (overrides?: Partial<DossierInsert>) => ({
  organization_id: DEFAULT_ORG_ID,
  branch_id: DEFAULT_BRANCH_ID,
  dossier_code: `TEST-${Date.now()}`,
  service_type_id: DEFAULT_NOTARY_SERVICE_TYPE_ID,
  status: 'NEW',
  // ...
  ...overrides,
});

// Similar for: Customer, Asset, Payment, Expense, etc.
```

---

## 4. Database Tests (pgTAP)

### 4.1 Schema Validation

```sql
-- supabase/tests/001_schema.test.sql

SELECT has_table('dossiers');
SELECT has_column('dossiers', 'organization_id');
SELECT col_type_is('dossiers', 'id', 'uuid');
SELECT col_type_is('dossiers', 'created_at', 'timestamp with time zone');
SELECT has_pk('dossiers');
SELECT has_fk('dossiers');
SELECT has_unique('issued_numbers', ARRAY['sequence_id', 'numeric_value']);
```

### 4.2 RPC Function Tests

```sql
-- supabase/tests/002_numbering.test.sql

-- Test: issue_number increments sequence and returns unique number
SELECT lives_ok(
  $$ SELECT issue_number('SCC', '{}'::jsonb, (SELECT id FROM dossiers LIMIT 1)) $$,
  'issue_number succeeds'
);

-- Test: issue_number prevents duplicate for same dossier+sequence
SELECT throws_ok(
  $$ SELECT issue_number('SCC', '{}'::jsonb, (SELECT id FROM dossiers LIMIT 1)) $$,
  'duplicate_number',
  'issue_number rejects duplicate'
);
```

### 4.3 RLS Tests

```sql
-- supabase/tests/003_rls.test.sql

-- Test: User in org A cannot read dossiers from org B
SET LOCAL role TO 'authenticated';
SET LOCAL request.jwt.claim.sub TO 'user-org-a-uuid';

SELECT is_empty(
  $$ SELECT * FROM dossiers WHERE organization_id = 'org-b-uuid' $$,
  'RLS blocks cross-org access'
);

-- Test: audit_logs cannot be updated
SELECT throws_ok(
  $$ UPDATE audit_logs SET action = 'TAMPERED' WHERE id = 'some-id' $$,
  '42501', -- permission denied
  'audit_logs UPDATE is blocked by RLS'
);

-- Test: audit_logs cannot be deleted
SELECT throws_ok(
  $$ DELETE FROM audit_logs WHERE id = 'some-id' $$,
  '42501',
  'audit_logs DELETE is blocked by RLS'
);
```

---

## 5. Concurrency Tests

### 5.1 Number Issuance Concurrency

```sql
-- supabase/tests/004_concurrency.test.sql
-- Run from two parallel sessions

-- Session 1: SELECT issue_number('SCC', '{}', dossier_1_id);
-- Session 2: SELECT issue_number('SCC', '{}', dossier_2_id);
-- Assert: Both succeed with different numeric_values
-- Assert: No duplicate in issued_numbers
```

**Implementation**: Use `pgbench` or a test script that opens two concurrent
connections and issues `issue_number()` calls simultaneously. Verify:

- Both calls succeed (no deadlock).
- `issued_numbers` has exactly 2 rows with sequential numeric_values.
- `number_sequences.current_value` equals the higher of the two.

### 5.2 Payment Allocation Concurrency

Two users allocating from the same payment simultaneously must not exceed
`payment.amount` total.

---

## 6. E2E Tests (Playwright)

### 6.1 Business-Critical E2E Flows

These are the mandatory E2E scenarios that must pass before any release:

| ID     | Flow                                        | Steps                                                                                                                                                                             | Key Assertions                                                                      |
| ------ | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| E2E-01 | **Notary dossier full lifecycle**           | Login → Create dossier → Add party → Add asset → Complete checklist → Transition through all states → Issue number → Record payment → Upload file → Set archive status → Complete | Dossier reaches COMPLETED; number is unique; payment recorded; audit trail complete |
| E2E-02 | **Certification fast service**              | Login → Create certification → Issue number → Record payment → Issue → Archive                                                                                                    | Fast service completes; number unique; appears in daily report                      |
| E2E-03 | **Certified copy fast service**             | Login → Create copy → Issue number → Record payment → Issue → Archive                                                                                                             | Same as E2E-02 for certified copy category                                          |
| E2E-04 | **Translation fast service**                | Login → Create translation → Issue number → Record payment → Issue → Archive                                                                                                      | Same as E2E-02 for translation category                                             |
| E2E-05 | **Payment allocation to multiple dossiers** | Create 2 dossiers → Create 1 payment → Allocate to both → Verify report totals                                                                                                    | Payment counted once; allocations sum correct; no double-count in report            |
| E2E-06 | **Manager dashboard accuracy**              | Seed multiple dossiers in various states → Login as manager → Verify KPI cards → Verify workflow board columns → Verify overdue items                                             | Dashboard numbers match seeded data exactly                                         |
| E2E-07 | **Transaction register report**             | Seed 1 day of data → Generate transaction register → Verify columns, totals, row count                                                                                            | Report matches expected output                                                      |
| E2E-08 | **Monthly income-expense report**           | Seed 1 month of payments + expenses → Generate report → Verify income/expense/delta                                                                                               | Totals match source data                                                            |
| E2E-09 | **RBAC enforcement**                        | Login as restricted role → Attempt forbidden actions (issue number, void payment, access admin)                                                                                   | All forbidden actions are blocked with appropriate error                            |
| E2E-10 | **Customer reuse across dossiers**          | Create customer → Create dossier 1 with customer → Create dossier 2 → Search and reuse same customer                                                                              | Customer appears in both; no duplicate customer record                              |

### 6.2 E2E Test Structure

```typescript
// tests/e2e/notary-dossier-lifecycle.spec.ts

test.describe('Notary dossier full lifecycle', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'staff-user');
  });

  test('complete notary dossier from intake to archive', async ({ page }) => {
    // 1. Create dossier
    await page.goto('/intake');
    await page.click('[data-testid="create-dossier"]');
    // ... fill form, submit

    // 2. Add party
    await page.click('[data-testid="tab-parties"]');
    // ... search customer, add as BUYER

    // 3. Add asset
    await page.click('[data-testid="tab-assets"]');
    // ... add land asset

    // 4. Complete checklist
    await page.click('[data-testid="tab-checklist"]');
    // ... mark all required items received

    // 5. Transition through workflow
    await page.click('[data-testid="transition-to-entering"]');
    // ... continue through states

    // 6. Issue number
    await page.click('[data-testid="issue-number"]');
    // ... verify number displayed

    // 7. Record payment
    await page.click('[data-testid="tab-payment"]');
    // ... add fee, record payment

    // 8. Upload file
    await page.click('[data-testid="tab-files"]');
    // ... upload, set archive status

    // 9. Complete
    await page.click('[data-testid="transition-to-completed"]');

    // Assertions
    await expect(page.locator('[data-testid="dossier-status"]')).toHaveText('COMPLETED');
    await expect(page.locator('[data-testid="issued-number"]')).not.toBeEmpty();
    await expect(page.locator('[data-testid="payment-status"]')).toHaveText('PAID');
  });
});
```

### 6.3 E2E Test Data

- E2E tests use a **dedicated Supabase staging project** (or local with
  `supabase start`) with seeded test data.
- Each test suite has setup/teardown that creates and cleans its specific data.
- Tests must be independent and runnable in parallel where possible.

---

## 7. Test Naming Conventions

```
Unit:        features/{module}/services/__tests__/{service}.test.ts
             features/{module}/schemas/__tests__/{schema}.test.ts
Integration: features/{module}/services/__tests__/{service}.integration.test.ts
E2E:         tests/e2e/{flow-name}.spec.ts
DB:          supabase/tests/{NNN}_{topic}.test.sql
```

---

## 8. CI Pipeline

### 8.1 PR Pipeline (`ci.yml`)

```yaml
name: CI
on: [pull_request]
jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npm run typecheck # tsc --noEmit
      - run: npm run lint # eslint (includes boundary rules)
      - run: npm run test:unit # vitest run --reporter=verbose
      - run: npm run build # next build

  integration:
    runs-on: ubuntu-latest
    services:
      supabase: # Supabase CLI in CI
    steps:
      - uses: actions/checkout@v4
      - run: supabase start
      - run: supabase db reset # apply migrations + seed
      - run: npm run test:integration # vitest run --config vitest.integration.config.ts
      - run: supabase test db # pgTAP tests
```

### 8.2 Staging Pipeline (`e2e.yml`)

```yaml
name: E2E
on:
  deployment_status:
    # Triggered after Vercel preview/staging deploy
jobs:
  e2e:
    if: github.event.deployment_status.state == 'success'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npx playwright install --with-deps
      - run: npm run test:e2e
        env:
          BASE_URL: ${{ github.event.deployment_status.target_url }}
```

---

## 9. UAT Fixtures

Per spec D §11, UAT fixtures must include:

| Fixture                   | Data                                                                    |
| ------------------------- | ----------------------------------------------------------------------- |
| Multi-contract day        | 5+ dossiers created on same day, mix of service types                   |
| Shared payment            | 1 payment allocated to 2 dossiers                                       |
| Unpaid issued dossier     | 1 issued dossier with no payment                                        |
| Expense per category      | 1 expense entry per major expense category                              |
| Cash balance              | Opening balance + inflows − outflows = closing balance (exact)          |
| Multi-party legal dossier | 1 dossier with 3 parties (buyer, seller, representative) + 1 land asset |
| Overdue dossier           | 1 dossier past due_at with status = WAITING_DOCUMENTS                   |
| Voided payment            | 1 voided payment with reason                                            |

These fixtures are defined in `supabase/seed.sql` and extended in
`scripts/seed-dev.ts` for development environments.

---

## 10. Test Environment Matrix

| Test Type   | Database         | Auth                | Storage      | Network |
| ----------- | ---------------- | ------------------- | ------------ | ------- |
| Unit        | None (mocked)    | Mocked              | None         | None    |
| Integration | Supabase local   | Supabase local Auth | Mocked       | None    |
| DB (pgTAP)  | Supabase local   | Test roles          | N/A          | None    |
| E2E         | Staging Supabase | Real Auth           | Real Storage | Real    |

---

## 11. Regression Test Policy

- **Every bug fix** must include a regression test at the appropriate level.
- **Every new workflow transition** requires a unit test for valid and invalid
  transitions.
- **Every new report** requires an integration test verifying totals against
  seeded fixture data.
- **Every RLS policy change** requires a pgTAP test proving isolation.
