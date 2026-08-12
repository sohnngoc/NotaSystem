/**
 * Vietnamese locale labels and Zod error messages.
 *
 * Per SYSTEM_ARCHITECTURE.md §14: The UI is in Vietnamese (vi-VN).
 *
 * Labels are organized by feature module. This file is the single source
 * of truth for display strings during P0-S1. Full i18n (with react-intl or
 * next-intl) may be added as a Phase 3+ enhancement.
 */

// ─── Zod error map ─────────────────────────────────────────────────────────────

import { z } from 'zod';

export const vietnameseErrorMap: z.ZodErrorMap = (issue, ctx) => {
  switch (issue.code) {
    case z.ZodIssueCode.too_small:
      if (issue.minimum === 1) return { message: 'Trường này là bắt buộc' };
      return { message: `Tối thiểu ${issue.minimum} ký tự` };
    case z.ZodIssueCode.too_big:
      return { message: `Tối đa ${issue.maximum} ký tự` };
    case z.ZodIssueCode.invalid_string:
      if (issue.validation === 'uuid') return { message: 'ID không hợp lệ' };
      if (issue.validation === 'email') return { message: 'Email không hợp lệ' };
      return { message: 'Giá trị không hợp lệ' };
    case z.ZodIssueCode.invalid_type:
      if (issue.received === 'undefined') return { message: 'Trường này là bắt buộc' };
      return { message: 'Kiểu dữ liệu không hợp lệ' };
    default:
      return { message: ctx.defaultError };
  }
};

// ─── Navigation labels ────────────────────────────────────────────────────────

export const NAV = {
  DASHBOARD: 'Tổng quan',
  INTAKE: 'Tiếp nhận',
  DOSSIERS: 'Hồ sơ',
  CERTIFICATION: 'Chứng thực',
  CERTIFIED_COPY: 'Sao y bản chính',
  TRANSLATION: 'Dịch thuật',
  PAYMENTS: 'Thu chi',
  ARCHIVE: 'Lưu trữ',
  REPORTS: 'Báo cáo',
  ADMIN: 'Quản trị',
} as const;

// ─── Report labels ────────────────────────────────────────────────────────────

export const REPORT_LABELS = {
  TRANSACTION_REGISTER: 'Sổ công chứng / sổ giao dịch',
  LEGAL_REGISTER: 'Sổ pháp lý',
  INCOME_EXPENSE: 'Thu chi',
  RECONCILIATION: 'Đối soát',
  CASH_BALANCE: 'Tồn quỹ',
  PRODUCTIVITY: 'Năng suất',
  BACKLOG: 'Tồn đọng',
  EXPORT_HISTORY: 'Lịch sử xuất báo cáo',
} as const;

// ─── Status display labels ────────────────────────────────────────────────────
// Note: These are DISPLAY labels only. Status enums live in feature modules.

export const DOSSIER_STATUS_LABELS: Record<string, string> = {
  NEW: 'Mới',
  ENTERING: 'Đang nhập liệu',
  DRAFTING: 'Đang soạn thảo',
  WAITING_DOCUMENTS: 'Chờ hồ sơ',
  READY_FOR_REVIEW: 'Chờ ký duyệt',
  WAITING_SIGN: 'Chờ ký',
  SIGNED: 'Đã ký',
  ISSUED: 'Đã phát hành',
  WAITING_ARCHIVE: 'Chờ lưu trữ',
  COMPLETED: 'Hoàn thành',
  REOPENED: 'Mở lại',
  CANCELLED: 'Hủy',
};

export const FAST_SERVICE_STATUS_LABELS: Record<string, string> = {
  RECEIVED: 'Đã tiếp nhận',
  PROCESSING: 'Đang xử lý',
  WAITING_CUSTOMER: 'Chờ khách hàng',
  READY: 'Sẵn sàng',
  ISSUED: 'Đã phát hành',
  ARCHIVED: 'Đã lưu trữ',
  CANCELLED: 'Hủy',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  UNPAID: 'Chưa thanh toán',
  PARTIAL: 'Thanh toán một phần',
  PAID: 'Đã thanh toán',
  VOID: 'Đã hủy',
};

export const ARCHIVE_STATUS_LABELS: Record<string, string> = {
  NOT_SCANNED: 'Chưa scan',
  SCANNED: 'Đã scan',
  ATTACHED: 'Đã đính kèm',
  STORED: 'Đã lưu trữ',
  VERIFIED: 'Đã kiểm tra',
};

// ─── Common UI labels ─────────────────────────────────────────────────────────

export const LABELS = {
  SAVE: 'Lưu',
  CANCEL: 'Hủy',
  CONFIRM: 'Xác nhận',
  SEARCH: 'Tìm kiếm',
  LOADING: 'Đang tải...',
  ERROR: 'Có lỗi xảy ra',
  NO_DATA: 'Không có dữ liệu',
  LOGOUT: 'Đăng xuất',
  LOGIN: 'Đăng nhập',
  USERNAME: 'Tên đăng nhập',
  PASSWORD: 'Mật khẩu',
} as const;
