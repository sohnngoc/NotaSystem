/**
 * Workflow presentation configuration.
 *
 * This is the SINGLE SOURCE OF TRUTH for workflow UI presentation.
 * All components must use these constants — never hardcode Vietnamese labels.
 *
 * The DB owns semantic action codes (dossiers.next_action).
 * This module maps those codes → Vietnamese display text.
 *
 * Structure:
 *   WORKFLOW_STATUS_CONFIG — per-status: label, step label, badge color, board group
 *   WORKFLOW_NEXT_ACTION_LABELS — semantic code → Vietnamese text
 *   WORKFLOW_TRANSITIONS — authoritative transition table (mirrors DB FSM)
 *   BOARD_GROUP_LABELS — board group display names
 */

import {
  NOTARY_STATUS,
  FAST_STATUS,
  NEXT_ACTION,
  type DossierStatus,
  type BoardGroup,
  type NextActionCode,
} from './types';

// ─── Per-status configuration ─────────────────────────────────────────────────

export interface StatusConfig {
  /** Vietnamese status label */
  label: string;
  /** Vietnamese current-step label (used in workspace header) */
  stepLabel: string;
  /** CSS variable name for badge color (hue-based) */
  colorVar: string;
  /** Badge style: 'filled' | 'outline' */
  badgeStyle: 'filled' | 'outline';
  /** Board group this status belongs to */
  boardGroup: BoardGroup;
  /** True if this is a terminal state (no outbound transitions) */
  isTerminal: boolean;
  /** True if this is a blocking/waiting state */
  isBlocking: boolean;
}

export const WORKFLOW_STATUS_CONFIG: Record<DossierStatus, StatusConfig> = {
  // ─── Notary FSM ───────────────────────────────────────────────────────────
  [NOTARY_STATUS.NEW]: {
    label: 'Mới',
    stepLabel: 'Tiếp nhận',
    colorVar: '--status-new',
    badgeStyle: 'outline',
    boardGroup: 'NEW',
    isTerminal: false,
    isBlocking: false,
  },
  [NOTARY_STATUS.ENTERING]: {
    label: 'Đang nhập liệu',
    stepLabel: 'Đang nhập liệu',
    colorVar: '--status-entering',
    badgeStyle: 'filled',
    boardGroup: 'PROCESSING',
    isTerminal: false,
    isBlocking: false,
  },
  [NOTARY_STATUS.DRAFTING]: {
    label: 'Đang soạn thảo',
    stepLabel: 'Đang soạn thảo',
    colorVar: '--status-drafting',
    badgeStyle: 'filled',
    boardGroup: 'PROCESSING',
    isTerminal: false,
    isBlocking: false,
  },
  [NOTARY_STATUS.WAITING_DOCUMENTS]: {
    label: 'Chờ bổ sung giấy tờ',
    stepLabel: 'Chờ bổ sung giấy tờ',
    colorVar: '--status-waiting',
    badgeStyle: 'filled',
    boardGroup: 'MISSING_DOCUMENTS',
    isTerminal: false,
    isBlocking: true,
  },
  [NOTARY_STATUS.READY_FOR_REVIEW]: {
    label: 'Chờ duyệt',
    stepLabel: 'Chờ duyệt',
    colorVar: '--status-review',
    badgeStyle: 'filled',
    boardGroup: 'READY',
    isTerminal: false,
    isBlocking: false,
  },
  [NOTARY_STATUS.WAITING_SIGN]: {
    label: 'Chờ ký',
    stepLabel: 'Chờ ký',
    colorVar: '--status-signing',
    badgeStyle: 'filled',
    boardGroup: 'SIGNING',
    isTerminal: false,
    isBlocking: false,
  },
  [NOTARY_STATUS.SIGNED]: {
    label: 'Đã ký',
    stepLabel: 'Đã ký',
    colorVar: '--status-signed',
    badgeStyle: 'filled',
    boardGroup: 'SIGNING',
    isTerminal: false,
    isBlocking: false,
  },
  [NOTARY_STATUS.ISSUED]: {
    label: 'Đã cấp số',
    stepLabel: 'Đã cấp số',
    colorVar: '--status-issued',
    badgeStyle: 'filled',
    boardGroup: 'ISSUED',
    isTerminal: false,
    isBlocking: false,
  },
  [NOTARY_STATUS.WAITING_ARCHIVE]: {
    label: 'Chờ lưu trữ',
    stepLabel: 'Chờ lưu trữ',
    colorVar: '--status-archive',
    badgeStyle: 'filled',
    boardGroup: 'ARCHIVING',
    isTerminal: false,
    isBlocking: false,
  },
  [NOTARY_STATUS.COMPLETED]: {
    label: 'Hoàn tất',
    stepLabel: 'Hoàn tất',
    colorVar: '--status-completed',
    badgeStyle: 'filled',
    boardGroup: 'COMPLETED',
    isTerminal: true,
    isBlocking: false,
  },
  [NOTARY_STATUS.CANCELLED]: {
    label: 'Đã hủy',
    stepLabel: 'Đã hủy',
    colorVar: '--status-cancelled',
    badgeStyle: 'filled',
    boardGroup: 'CANCELLED',
    isTerminal: true,
    isBlocking: false,
  },
  [NOTARY_STATUS.REOPENED]: {
    label: 'Mở lại',
    stepLabel: 'Mở lại',
    colorVar: '--status-reopened',
    badgeStyle: 'outline',
    boardGroup: 'PROCESSING',
    isTerminal: false,
    isBlocking: false,
  },

  // ─── Fast Service FSM ─────────────────────────────────────────────────────
  [FAST_STATUS.RECEIVED]: {
    label: 'Đã tiếp nhận',
    stepLabel: 'Đã tiếp nhận',
    colorVar: '--status-new',
    badgeStyle: 'outline',
    boardGroup: 'NEW',
    isTerminal: false,
    isBlocking: false,
  },
  [FAST_STATUS.PROCESSING]: {
    label: 'Đang xử lý',
    stepLabel: 'Đang xử lý',
    colorVar: '--status-entering',
    badgeStyle: 'filled',
    boardGroup: 'PROCESSING',
    isTerminal: false,
    isBlocking: false,
  },
  [FAST_STATUS.WAITING_CUSTOMER]: {
    label: 'Chờ khách hàng',
    stepLabel: 'Chờ khách hàng',
    colorVar: '--status-waiting',
    badgeStyle: 'filled',
    boardGroup: 'MISSING_DOCUMENTS',
    isTerminal: false,
    isBlocking: true,
  },
  [FAST_STATUS.READY]: {
    label: 'Sẵn sàng',
    stepLabel: 'Sẵn sàng',
    colorVar: '--status-signed',
    badgeStyle: 'filled',
    boardGroup: 'READY',
    isTerminal: false,
    isBlocking: false,
  },
  // ISSUED appears in both FSMs — notary config takes precedence in the Record
  // Fast service ISSUED is structurally identical to notary ISSUED
  [FAST_STATUS.ARCHIVED]: {
    label: 'Đã lưu trữ',
    stepLabel: 'Đã lưu trữ',
    colorVar: '--status-archive',
    badgeStyle: 'filled',
    boardGroup: 'COMPLETED',
    isTerminal: true,
    isBlocking: false,
  },
  // CANCELLED same config for both FSMs — notary config takes precedence
};

// ─── Next action code → Vietnamese label ─────────────────────────────────────

export const WORKFLOW_NEXT_ACTION_LABELS: Record<NextActionCode, string> = {
  [NEXT_ACTION.ENTER_DOSSIER_INFORMATION]: 'Nhập đầy đủ thông tin bên tham gia, tài sản, giấy tờ',
  [NEXT_ACTION.PREPARE_DRAFT]: 'Soạn thảo hợp đồng/văn bản công chứng',
  [NEXT_ACTION.REQUEST_MISSING_DOCUMENTS]: 'Liên hệ khách hàng bổ sung giấy tờ còn thiếu',
  [NEXT_ACTION.SUBMIT_FOR_REVIEW]: 'Công chứng viên / Trưởng phòng duyệt hồ sơ',
  [NEXT_ACTION.PREPARE_FOR_SIGNING]: 'Mời khách hàng và Công chứng viên ký hồ sơ',
  [NEXT_ACTION.CONFIRM_SIGNING]: 'Xác nhận ký hồ sơ',
  [NEXT_ACTION.ISSUE_LEGAL_NUMBER]: 'Cấp số công chứng / số chứng thực',
  [NEXT_ACTION.COLLECT_FEE_RETURN_DOSSIER]: 'Thu phí, trả hồ sơ cho khách hàng',
  [NEXT_ACTION.PREPARE_ARCHIVE]: 'Scan hồ sơ, đính kèm file, lưu trữ',
  [NEXT_ACTION.COMPLETE_ARCHIVE]: 'Hoàn tất lưu trữ hồ sơ',
  [NEXT_ACTION.PROCESS_CERTIFICATION]: 'Xử lý chứng thực / sao y / dịch thuật',
  [NEXT_ACTION.CONTACT_CUSTOMER]: 'Liên hệ khách hàng để hoàn tất',
  [NEXT_ACTION.ISSUE_AND_RETURN]: 'Cấp số, thu phí, trả kết quả cho khách',
  [NEXT_ACTION.ARCHIVE_RECORD]: 'Lưu trữ hồ sơ dịch vụ nhanh',
  [NEXT_ACTION.REVIEW_REOPENED_DOSSIER]: 'Xem xét và xử lý lại hồ sơ theo lý do mở lại',
};

/** Get Vietnamese next action text from semantic code. Returns empty string for null/unknown. */
export function getNextActionLabel(code: string | null | undefined): string {
  if (!code) return '';
  return WORKFLOW_NEXT_ACTION_LABELS[code as NextActionCode] ?? '';
}

// ─── Board group labels ───────────────────────────────────────────────────────

export const BOARD_GROUP_LABELS: Record<BoardGroup, string> = {
  NEW: 'Mới',
  PROCESSING: 'Đang xử lý',
  MISSING_DOCUMENTS: 'Thiếu giấy tờ',
  READY: 'Sẵn sàng duyệt',
  SIGNING: 'Ký hồ sơ',
  ISSUED: 'Đã cấp số',
  ARCHIVING: 'Lưu trữ',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
};

// ─── Authoritative transition table (mirrors DB FSM) ─────────────────────────
// Used for UI validation before calling the RPC.
// Source of truth is always the DB; this is for UI guard rendering only.

export interface TransitionDef {
  from: DossierStatus;
  to: DossierStatus;
  label: string; // Action button label
  permission: string;
  reasonRequired: boolean;
  isFastService: boolean;
  /** Whether a confirm dialog is shown before executing */
  requiresConfirm: boolean;
}

export const WORKFLOW_TRANSITIONS: TransitionDef[] = [
  // ─── Notary FSM ───────────────────────────────────────────────────────────
  {
    from: 'NEW',
    to: 'ENTERING',
    label: 'Bắt đầu nhập liệu',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: false,
  },
  {
    from: 'NEW',
    to: 'CANCELLED',
    label: 'Hủy hồ sơ',
    permission: 'dossier.cancel',
    reasonRequired: true,
    isFastService: false,
    requiresConfirm: true,
  },
  {
    from: 'ENTERING',
    to: 'DRAFTING',
    label: 'Chuyển sang soạn thảo',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: false,
  },
  {
    from: 'ENTERING',
    to: 'WAITING_DOCUMENTS',
    label: 'Chờ bổ sung giấy tờ',
    permission: 'dossier.transition',
    reasonRequired: true,
    isFastService: false,
    requiresConfirm: false,
  },
  {
    from: 'ENTERING',
    to: 'CANCELLED',
    label: 'Hủy hồ sơ',
    permission: 'dossier.cancel',
    reasonRequired: true,
    isFastService: false,
    requiresConfirm: true,
  },
  {
    from: 'DRAFTING',
    to: 'READY_FOR_REVIEW',
    label: 'Gửi duyệt',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: false,
  },
  {
    from: 'DRAFTING',
    to: 'WAITING_DOCUMENTS',
    label: 'Chờ bổ sung giấy tờ',
    permission: 'dossier.transition',
    reasonRequired: true,
    isFastService: false,
    requiresConfirm: false,
  },
  {
    from: 'DRAFTING',
    to: 'CANCELLED',
    label: 'Hủy hồ sơ',
    permission: 'dossier.cancel',
    reasonRequired: true,
    isFastService: false,
    requiresConfirm: true,
  },
  {
    from: 'WAITING_DOCUMENTS',
    to: 'ENTERING',
    label: 'Quay lại nhập liệu',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: false,
  },
  {
    from: 'WAITING_DOCUMENTS',
    to: 'DRAFTING',
    label: 'Quay lại soạn thảo',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: false,
  },
  {
    from: 'WAITING_DOCUMENTS',
    to: 'READY_FOR_REVIEW',
    label: 'Gửi duyệt',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: false,
  },
  {
    from: 'WAITING_DOCUMENTS',
    to: 'CANCELLED',
    label: 'Hủy hồ sơ',
    permission: 'dossier.cancel',
    reasonRequired: true,
    isFastService: false,
    requiresConfirm: true,
  },
  {
    from: 'READY_FOR_REVIEW',
    to: 'WAITING_SIGN',
    label: 'Duyệt hồ sơ — Chuyển chờ ký',
    permission: 'dossier.approve',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: true,
  },
  {
    from: 'WAITING_SIGN',
    to: 'SIGNED',
    label: 'Xác nhận đã ký',
    permission: 'dossier.sign',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: true,
  },
  {
    from: 'SIGNED',
    to: 'ISSUED',
    label: 'Cấp số công chứng',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: false,
  },
  {
    from: 'ISSUED',
    to: 'WAITING_ARCHIVE',
    label: 'Chuyển lưu trữ',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: false,
  },
  {
    from: 'WAITING_ARCHIVE',
    to: 'COMPLETED',
    label: 'Hoàn tất hồ sơ',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: true,
  },
  {
    from: 'COMPLETED',
    to: 'REOPENED',
    label: 'Mở lại hồ sơ',
    permission: 'dossier.reopen',
    reasonRequired: true,
    isFastService: false,
    requiresConfirm: true,
  },
  {
    from: 'REOPENED',
    to: 'ENTERING',
    label: 'Quay lại nhập liệu',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: false,
  },
  {
    from: 'REOPENED',
    to: 'DRAFTING',
    label: 'Quay lại soạn thảo',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: false,
    requiresConfirm: false,
  },

  // ─── Fast Service FSM ─────────────────────────────────────────────────────
  {
    from: 'RECEIVED',
    to: 'PROCESSING',
    label: 'Bắt đầu xử lý',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: true,
    requiresConfirm: false,
  },
  {
    from: 'RECEIVED',
    to: 'CANCELLED',
    label: 'Hủy',
    permission: 'dossier.cancel',
    reasonRequired: true,
    isFastService: true,
    requiresConfirm: true,
  },
  {
    from: 'PROCESSING',
    to: 'WAITING_CUSTOMER',
    label: 'Chờ khách hàng',
    permission: 'dossier.transition',
    reasonRequired: true,
    isFastService: true,
    requiresConfirm: false,
  },
  {
    from: 'PROCESSING',
    to: 'READY',
    label: 'Hoàn tất xử lý',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: true,
    requiresConfirm: false,
  },
  {
    from: 'PROCESSING',
    to: 'CANCELLED',
    label: 'Hủy',
    permission: 'dossier.cancel',
    reasonRequired: true,
    isFastService: true,
    requiresConfirm: true,
  },
  {
    from: 'WAITING_CUSTOMER',
    to: 'PROCESSING',
    label: 'Tiếp tục xử lý',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: true,
    requiresConfirm: false,
  },
  {
    from: 'READY',
    to: 'ISSUED',
    label: 'Cấp số',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: true,
    requiresConfirm: false,
  },
  {
    from: 'ISSUED',
    to: 'ARCHIVED',
    label: 'Lưu trữ',
    permission: 'dossier.transition',
    reasonRequired: false,
    isFastService: true,
    requiresConfirm: false,
  },
];

/** Get all valid transitions from a given status */
export function getAvailableTransitions(
  fromStatus: DossierStatus,
  isFastService: boolean
): TransitionDef[] {
  return WORKFLOW_TRANSITIONS.filter(
    (t) => t.from === fromStatus && t.isFastService === isFastService
  );
}

/** Check if a status is terminal (no outbound transitions) */
export function isTerminalStatus(status: DossierStatus): boolean {
  return WORKFLOW_STATUS_CONFIG[status]?.isTerminal ?? false;
}

/** Get the board group for a status */
export function getBoardGroup(status: DossierStatus): BoardGroup {
  return WORKFLOW_STATUS_CONFIG[status]?.boardGroup ?? 'PROCESSING';
}

// ─── WAITING_DOCUMENTS resume logic ──────────────────────────────────────────

/**
 * Determines the recommended resume state when leaving WAITING_DOCUMENTS,
 * based on the most recent step_history entry where to_status = WAITING_DOCUMENTS.
 * Falls back to ENTERING if no history found.
 */
export function getWaitingDocumentsResumeState(
  previousFromStatus: string | null
): 'ENTERING' | 'DRAFTING' {
  if (previousFromStatus === NOTARY_STATUS.DRAFTING) return 'DRAFTING';
  return 'ENTERING';
}

// ─── Overdue detection ────────────────────────────────────────────────────────

/** Returns true if the dossier is overdue based on due_at and status */
export function isOverdue(dueAt: string | null, status: DossierStatus): boolean {
  if (!dueAt) return false;
  if (isTerminalStatus(status)) return false;
  return new Date(dueAt) < new Date();
}

// ─── Missing document suggestions ────────────────────────────────────────────

export const MISSING_DOCUMENT_SUGGESTIONS = [
  'Thiếu CCCD/CMND',
  'Thiếu sổ hộ khẩu',
  'Thiếu giấy chứng nhận QSDĐ',
  'Thiếu giấy đăng ký xe',
  'Khách hàng cần bổ sung chữ ký',
  'Thiếu giấy tờ ủy quyền',
  'Thiếu đăng ký kinh doanh',
] as const;
