# ADR-0002: Database Security Baseline

**Status**: Accepted
**Date**: 2026-08-11
**Decision Makers**: P0-O2 (Principal Data Architect)

---

## Context

NotaSys v2 handles legally binding notary records, financial transactions,
and personally identifiable information (CCCD, addresses, phone numbers).
The database security model must protect against:

1. Cross-tenant data leakage (multi-org isolation)
2. Unauthorized access to sensitive operations (number issuance, payment voiding)
3. Privilege escalation via direct SQL (bypassing application layer)
4. Audit trail tampering
5. PII exposure to unauthorized users

## Decision

### 1. Row-Level Security (RLS) on ALL Tables

Every table with `organization_id` has:

- `ENABLE ROW LEVEL SECURITY`
- `FORCE ROW LEVEL SECURITY`

This prevents even the table owner from bypassing RLS in normal queries.
Only the Supabase service role key (used for migrations and admin) bypasses
RLS — this is a documented and monitored exception.

### 2. Organization Isolation via `fn_current_org_id()`

A helper function resolves the current user's organization from their
profile (which is linked 1:1 to `auth.users`). All RLS policies filter
on `organization_id = fn_current_org_id()`.

- Client-supplied `organization_id` is NEVER trusted for security.
- The function uses `auth.uid()` internally.
- If no profile exists, the function returns NULL, which causes
  all RLS policies to exclude all rows (fail-closed).

### 3. SECURITY DEFINER Functions for Critical Operations

Operations requiring cross-table atomicity or row-level locks use
SECURITY DEFINER functions with hardened search paths:

| Function                   | Operation          | Why SECURITY DEFINER          |
| -------------------------- | ------------------ | ----------------------------- |
| `rpc_issue_number()`       | Issue legal number | Row lock on sequence table    |
| `rpc_transition_dossier()` | Status change      | Cross-table atomicity         |
| `rpc_allocate_payment()`   | Payment allocation | Sum check + multi-row update  |
| `rpc_void_payment()`       | Void payment       | Multi-row status update       |
| `rpc_close_period()`       | Period closing     | Exclusion constraint handling |
| `rpc_correct_number()`     | Number correction  | Void + reissue atomicity      |
| `rpc_create_dossier()`     | Dossier creation   | Checklist population          |

Each function:

- Sets `search_path = public, pg_temp` (prevents schema injection)
- Resolves `auth.uid()` internally (never trusts parameters)
- Has `REVOKE ALL FROM PUBLIC` + `GRANT EXECUTE TO authenticated`
- Validates permissions via `fn_has_permission()`

### 4. Append-Only Audit Logs

`audit_logs` has:

- INSERT-only RLS policy (no SELECT/UPDATE/DELETE for application users)
- Reading requires `audit.read` permission
- PII in audit snapshots requires `audit.read_pii` permission
- Application-level redaction for non-admin users
- Defense-in-depth triggers on critical tables

### 5. Permission-Driven Authorization

Authorization uses a `permission-based` model, not a `role-based` model:

- `fn_has_permission(user_id, 'permission.code')` checks the
  `profiles → user_roles → roles → role_permissions → permissions` chain
- Roles are containers for permissions (configurable in admin UI)
- Permission codes are global and immutable
- Default role → permission mappings are PROVISIONAL (P0-O2R)

### 6. PII Protection

- CCCD numbers, addresses, and dates of birth are stored in plaintext
  (legal requirement for notary records)
- Application layer applies masking for users without `audit.read_pii`
- Legal register view (`vw_legal_register`) contains PII; access
  requires `report.view_legal_pii` permission
- Audit log snapshots containing PII are redacted at application level

## Consequences

### Positive

- Multi-tenant isolation is enforced at the database level, not just application
- SECURITY DEFINER functions prevent bypass of business rules via direct SQL
- Append-only audit trail is tamper-evident
- Permission model allows reconfiguration without code changes

### Negative

- SECURITY DEFINER functions add complexity to testing (must test with real auth contexts)
- RLS on every table adds query planning overhead (acceptable for expected volume)
- PII masking at application layer is not foolproof (admin/service role can still see raw data)

### Risks

- Service role key exposure would bypass all RLS — mitigated by:
  - Never exposing service role key to client
  - Using anon/authenticated keys for all API calls
  - Monitoring service role usage in audit logs

## References

- [RLS_SECURITY_MODEL.md](file:///Users/panya/Documents/Notary/docs/architecture/RLS_SECURITY_MODEL.md)
- [RPC_CONTRACTS.md](file:///Users/panya/Documents/Notary/docs/architecture/RPC_CONTRACTS.md)
- [DATA_INTEGRITY_DESIGN.md](file:///Users/panya/Documents/Notary/docs/architecture/DATA_INTEGRITY_DESIGN.md)
- Supabase RLS documentation
- PostgreSQL SECURITY DEFINER best practices
