import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { Json } from '@/types/database';
import type { TransitionRequest, TransitionResult, DossierStatus } from '../types';

/**
 * Workflow service — server-side only.
 *
 * All workflow mutations go through rpc_transition_dossier.
 * NEVER update dossier.status directly from application code.
 *
 * Error codes from the DB:
 *   P0001 — no active profile
 *   P0010 — invalid_transition
 *   P0011 — unauthorized (missing permission)
 *   P0012 — reason_required
 *   P0013 — guard_failed
 *   P0014 — concurrent_modification
 *   P0015 — dossier_not_found
 *
 * NOTE: `(supabase as SB).rpc(...)` uses a local any alias because TypeScript
 * hits complexity limits resolving the large Database schema's RPC args.
 * The _assignment parameter is explicitly typed as Json before the call.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SB = any;

export interface WorkflowServiceError {
  code: string;
  message: string;
  userMessage: string;
}

/** Maps DB ERRCODE/message to user-facing Vietnamese message */
function mapDbError(err: unknown): WorkflowServiceError {
  const msg = (err as { message?: string }).message ?? String(err);

  if (msg.includes('P0010') || msg.includes('invalid_transition')) {
    return { code: 'P0010', message: msg, userMessage: 'Chuyển trạng thái không hợp lệ.' };
  }
  if (msg.includes('P0011') || msg.includes('unauthorized')) {
    return {
      code: 'P0011',
      message: msg,
      userMessage: 'Bạn không có quyền thực hiện thao tác này.',
    };
  }
  if (msg.includes('P0012') || msg.includes('reason_required')) {
    return { code: 'P0012', message: msg, userMessage: 'Vui lòng cung cấp lý do.' };
  }
  if (msg.includes('guard_checklist_complete')) {
    return {
      code: 'P0013',
      message: msg,
      userMessage: 'Chưa nhận đủ giấy tờ theo yêu cầu. Vui lòng kiểm tra mục Giấy tờ.',
    };
  }
  if (msg.includes('guard_has_issued_number')) {
    return {
      code: 'P0013',
      message: msg,
      userMessage: 'Chưa cấp số. Vui lòng cấp số công chứng trước khi chuyển trạng thái.',
    };
  }
  if (msg.includes('guard_archive_complete')) {
    return {
      code: 'P0013',
      message: msg,
      userMessage: 'Chưa hoàn tất lưu trữ. Archive status phải là STORED hoặc VERIFIED.',
    };
  }
  if (msg.includes('P0014') || msg.includes('concurrent_modification')) {
    return {
      code: 'P0014',
      message: msg,
      userMessage: 'Hồ sơ đã được cập nhật bởi người khác. Vui lòng tải lại trang và thử lại.',
    };
  }
  if (msg.includes('P0015') || msg.includes('dossier_not_found')) {
    return { code: 'P0015', message: msg, userMessage: 'Không tìm thấy hồ sơ.' };
  }

  return { code: 'UNKNOWN', message: msg, userMessage: 'Có lỗi xảy ra. Vui lòng thử lại.' };
}

export type WorkflowTransitionResponse =
  { ok: true; result: TransitionResult } | { ok: false; error: WorkflowServiceError };

/**
 * Execute a workflow transition via rpc_transition_dossier.
 * The actor_id is derived server-side from auth.uid() via Supabase RLS.
 * The RPC itself validates org isolation, permission, reason, guards.
 */
export async function transitionDossier(
  req: TransitionRequest
): Promise<WorkflowTransitionResponse> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: {
        code: 'P0001',
        message: 'Not authenticated',
        userMessage: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      },
    };
  }

  try {
    // _assignment is typed as Json in the RPC signature.
    // We build a Json-compatible object explicitly.
    const assignment: Json = req.assignment
      ? { owner_id: req.assignment.ownerId ?? null, notary_id: req.assignment.notaryId ?? null }
      : null;

    // (supabase as SB).rpc is needed because TypeScript hits instantiation depth limits
    // when resolving RPC arg types for large Database schemas.
    const { data, error } = await (supabase as SB).rpc('rpc_transition_dossier', {
      _dossier_id: req.dossierId,
      _target_status: req.targetStatus,
      _actor_id: user.id,
      _reason: req.reason ?? null,
      _assignment: assignment,
    });

    if (error) {
      return { ok: false, error: mapDbError(error) };
    }

    const rows = (data as unknown[]) ?? [];
    if (rows.length === 0) {
      return {
        ok: false,
        error: {
          code: 'EMPTY',
          message: 'RPC returned empty result',
          userMessage: 'Có lỗi xảy ra. Vui lòng thử lại.',
        },
      };
    }

    const row = rows[0] as {
      success: boolean;
      dossier_id: string;
      from_status: string;
      to_status: string;
      step_history_id: string | null;
    };

    return {
      ok: true,
      result: {
        success: row.success,
        dossierId: row.dossier_id,
        fromStatus: row.from_status as DossierStatus,
        toStatus: row.to_status as DossierStatus,
        stepHistoryId: row.step_history_id,
      },
    };
  } catch (err) {
    return { ok: false, error: mapDbError(err) };
  }
}

/**
 * Issue a legal number for a dossier via rpc_issue_number.
 * Permission: number.issue
 */
export async function issueNumber(
  dossierId: string,
  sequenceCode: 'NOTARY' | 'CERT' | 'COPY' | 'TRANS'
): Promise<
  | {
      ok: true;
      result: {
        issuedNumberId: string;
        numberText: string;
        numericValue: number;
        alreadyExisted: boolean;
      };
    }
  | { ok: false; error: WorkflowServiceError }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: {
        code: 'P0001',
        message: 'Not authenticated',
        userMessage: 'Phiên đăng nhập đã hết hạn.',
      },
    };
  }

  try {
    const { data, error } = await (supabase as SB).rpc('rpc_issue_number', {
      _sequence_code: sequenceCode,
      _dossier_id: dossierId,
      _actor_id: user.id,
    });

    if (error) return { ok: false, error: mapDbError(error) };

    const rows = (data as unknown[]) ?? [];
    const row = rows[0] as {
      issued_number_id: string;
      number_text: string;
      numeric_value: number;
      already_existed: boolean;
    };

    return {
      ok: true,
      result: {
        issuedNumberId: row.issued_number_id,
        numberText: row.number_text,
        numericValue: row.numeric_value,
        alreadyExisted: row.already_existed,
      },
    };
  } catch (err) {
    return { ok: false, error: mapDbError(err) };
  }
}
