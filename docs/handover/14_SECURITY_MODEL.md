# 14 SECURITY MODEL — Access Control, RLS & Security Anti-Patterns

**System**: NotaSys v2 — Notary Office Management System  
**Reference Doc**: `docs/architecture/RLS_SECURITY_MODEL.md`

---

## 1. Security Architecture Stack

```
                          ┌───────────────────────────┐
                          │   Client Application      │
                          │ (Authenticated User Session)│
                          └─────────────┬─────────────┘
                                        │ JWT Bearer Token
                                        ▼
 ┌─────────────────────────────────────────────────────────────────────────────┐
 │ Supabase PostgreSQL RLS & Database Boundary                                 │
 │                                                                             │
 │ ┌─────────────────────────┐  ┌────────────────────────┐  ┌───────────────┐ │
 │ │ Tenant Scoping Policy   │  │ Permission Check Policy│  │ SECURITY      │ │
 │ │ (organization_id = auth)│  │ (has_permission RPC)   │  │ DEFINER RPCs  │ │
 │ └─────────────────────────┘  └────────────────────────┘  └───────────────┘ │
 └─────────────────────────────────────────────────────────────────────────────┘
```

1. **Authentication**: Handled via Supabase Auth (`supabase.auth.getUser()`). Auth sessions yield a JWT token containing `auth.uid()`.
2. **Tenant Isolation**: Every tenant query evaluates `organization_id = (SELECT organization_id FROM profiles WHERE id = auth.uid())`.
3. **Granular RBAC**: User permissions are dynamically resolved from `user_roles` → `role_permissions` → `permissions`.
4. **SECURITY DEFINER Functions**: Complex actions (FSM workflow transition, legal number issuing, payment allocation) run inside database RPCs with elevated privileges but enforce tenant validation internally.

---

## 2. Supabase Client Wrapper Hierarchy

| Wrapper Path                 | Import Environment                 | Service Role Key Used?         | Allowed Context                                                   |
| ---------------------------- | ---------------------------------- | ------------------------------ | ----------------------------------------------------------------- |
| `src/lib/supabase/client.ts` | Client Components (`'use client'`) | ❌ NEVER                       | Browser interactive components                                    |
| `src/lib/supabase/server.ts` | Server Components / Route Handlers | ❌ NEVER                       | Server-rendered pages & Server Actions                            |
| `src/lib/supabase/admin.ts`  | Background Scripts / Seed Scripts  | ⚠️ YES (`SUPABASE_SECRET_KEY`) | **SERVER-ONLY** admin CLI tasks. Never import in client/app code! |

---

## 3. Strict Security Anti-Patterns (NEVER DO THESE)

| Anti-Pattern               | Violation Description                                                                                                 | Correct Pattern                                                                                     |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **Service Role Leaks**     | Importing `src/lib/supabase/admin.ts` or exposing `SUPABASE_SERVICE_ROLE_KEY` in Client Components / `NEXT_PUBLIC_*`. | Use `createClient()` from `src/lib/supabase/server.ts` or `client.ts`.                              |
| **Hard-coded Role Checks** | Writing `if (profile.role === 'ADMIN')` or `if (role === 'NOTARY')` in TypeScript code.                               | Check permission codes using `hasPermission(userPermissions, PERMISSIONS.DOSSIER_UPDATE_WORKFLOW)`. |
| **Direct Status Mutation** | Executing `supabase.from('dossiers').update({ status: 'ISSUED' })` directly from client code.                         | Call `rpc_transition_dossier_workflow(...)` or `rpc_issue_dossier_number(...)`.                     |
| **Public Storage URLs**    | Using `getPublicUrl()` on confidential notarization files or customer CCCD scans.                                     | Use `getFileSignedUrl(storagePath)` to generate short-lived 3600s signed URLs.                      |
| **Direct Audit Mutation**  | Executing `UPDATE audit_logs` or `DELETE FROM audit_logs`.                                                            | `audit_logs` is append-only; database triggers block all modifications.                             |
| **Sequence Tampering**     | Manipulating `number_sequences.current_value` directly to manually jump legal numbers.                                | Issue numbers exclusively through atomic RPC `rpc_issue_dossier_number`.                            |
