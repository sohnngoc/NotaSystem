/**
 * Permission infrastructure helpers.
 *
 * ─── IMPORTANT: NO HARDCODED ROLE-PERMISSION MAPPINGS ───────────────────────
 *
 * Per P0-S1 scope correction #3:
 *  - DO NOT hard-code role → permission mappings here.
 *  - DO NOT use `if (role === 'manager')` patterns.
 *  - Final permission mappings come from the database (role_permissions table).
 *  - At runtime, permissions are checked via the `fn_has_permission()` DB function
 *    (called through Supabase RPC in P0-S2).
 *
 * Per RLS_SECURITY_MODEL.md §4:
 *  - RBAC is NOT in JWT claims (claims become stale).
 *  - Permission checks happen against DB tables at request time.
 *
 * ─── The permission catalog (code strings) is defined in: ───────────────────
 *  RLS_SECURITY_MODEL.md §4.1 — source of truth for all permission codes.
 *
 * ─── P0-S1 provides: ────────────────────────────────────────────────────────
 *  - Permission code constants (string literals only, NOT role-to-permission mapping)
 *  - Client-side helpers that will query DB in P0-S2
 *  - Type definitions for permission checking patterns
 */
import { AuthorizationError } from '@/lib/api/errors';

// ─── Permission code literals ─────────────────────────────────────────────────
// Copied verbatim from RLS_SECURITY_MODEL.md §4.1

export const PERMISSIONS = {
  // Dossier
  DOSSIER_CREATE: 'dossier.create',
  DOSSIER_VIEW: 'dossier.view',
  DOSSIER_EDIT: 'dossier.edit',
  DOSSIER_ASSIGN: 'dossier.assign',
  DOSSIER_TRANSITION: 'dossier.transition',
  DOSSIER_APPROVE: 'dossier.approve',
  DOSSIER_SIGN: 'dossier.sign',
  DOSSIER_CANCEL: 'dossier.cancel',
  DOSSIER_REOPEN: 'dossier.reopen',

  // Numbering
  NUMBER_ISSUE: 'number.issue',
  NUMBER_VOID: 'number.void',
  NUMBER_CORRECT: 'number.correct',

  // Payment
  PAYMENT_VIEW: 'payment.view',
  PAYMENT_CREATE: 'payment.create',
  PAYMENT_ALLOCATE: 'payment.allocate',
  PAYMENT_VOID: 'payment.void',
  PAYMENT_FEE_MANAGE: 'payment.fee_manage',

  // Finance
  FINANCE_EXPENSE_VIEW: 'finance.expense_view',
  FINANCE_EXPENSE_WRITE: 'finance.expense_write',
  FINANCE_EXPENSE_VOID: 'finance.expense_void',
  FINANCE_ACCOUNT_MANAGE: 'finance.account_manage',

  // Reports
  REPORT_VIEW_OPERATIONAL: 'report.view_operational',
  REPORT_VIEW_FINANCE: 'report.view_finance',
  REPORT_VIEW_LEGAL_PII: 'report.view_legal_pii',
  REPORT_EXPORT: 'report.export',
  REPORT_PERIOD_CLOSE: 'report.period_close',
  REPORT_PERIOD_REOPEN: 'report.period_reopen',

  // File
  FILE_UPLOAD: 'file.upload',
  FILE_DOWNLOAD: 'file.download',
  ARCHIVE_MANAGE: 'archive.manage',

  // Customer
  CUSTOMER_CREATE: 'customer.create',
  CUSTOMER_EDIT: 'customer.edit',
  CUSTOMER_VIEW_PII: 'customer.view_pii',

  // Asset
  ASSET_CREATE: 'asset.create',
  ASSET_EDIT: 'asset.edit',

  // Intake
  INTAKE_CREATE: 'intake.create',
  INTAKE_EDIT: 'intake.edit',

  // Admin
  ADMIN_USERS: 'admin.users',
  ADMIN_ROLES: 'admin.roles',
  ADMIN_MASTER_DATA: 'admin.master_data',
  ADMIN_TEMPLATES: 'admin.templates',
  ADMIN_NUMBERING: 'admin.numbering',
  ADMIN_ORG: 'admin.org',
  ADMIN_BRANCH: 'admin.branch',
  ADMIN_FINANCE: 'admin.finance',

  // Audit
  AUDIT_READ: 'audit.read',
  AUDIT_READ_PII: 'audit.read_pii',
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// ─── Permission check helpers ─────────────────────────────────────────────────

/**
 * Check if a set of permissions includes the required permission.
 *
 * P0-S1: operates on a locally-provided permissions array.
 * P0-S2: permissions will be fetched from DB via fn_has_permission() RPC.
 *
 * @param permissions - Set of permission codes the user currently has
 * @param required - The permission code to check
 */
export function hasPermission(
  permissions: ReadonlyArray<PermissionCode>,
  required: PermissionCode
): boolean {
  return permissions.includes(required);
}

/**
 * Assert that a user has the required permission.
 * Throws AuthorizationError if not.
 *
 * Used in service layer to guard business operations.
 */
export function requirePermission(
  permissions: ReadonlyArray<PermissionCode>,
  required: PermissionCode,
  correlationId?: string
): void {
  if (!hasPermission(permissions, required)) {
    throw new AuthorizationError(
      `Missing required permission: ${required}`,
      required,
      correlationId
    );
  }
}
