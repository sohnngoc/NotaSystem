/**
 * Workflow feature types.
 *
 * Semantic action codes are stored in the DB next_action column.
 * The UI layer maps these to Vietnamese labels via WORKFLOW_NEXT_ACTION_LABELS.
 *
 * FSM status types are defined here as const enums.
 * Do NOT use raw string literals for status — use these constants.
 */

// ─── Notary/Contract FSM Statuses ────────────────────────────────────────────

export const NOTARY_STATUS = {
  NEW: 'NEW',
  ENTERING: 'ENTERING',
  DRAFTING: 'DRAFTING',
  WAITING_DOCUMENTS: 'WAITING_DOCUMENTS',
  READY_FOR_REVIEW: 'READY_FOR_REVIEW',
  WAITING_SIGN: 'WAITING_SIGN',
  SIGNED: 'SIGNED',
  ISSUED: 'ISSUED',
  WAITING_ARCHIVE: 'WAITING_ARCHIVE',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  REOPENED: 'REOPENED',
} as const;

export type NotaryStatus = (typeof NOTARY_STATUS)[keyof typeof NOTARY_STATUS];

// ─── Fast Service FSM Statuses ────────────────────────────────────────────────

export const FAST_STATUS = {
  RECEIVED: 'RECEIVED',
  PROCESSING: 'PROCESSING',
  WAITING_CUSTOMER: 'WAITING_CUSTOMER',
  READY: 'READY',
  ISSUED: 'ISSUED',
  ARCHIVED: 'ARCHIVED',
  CANCELLED: 'CANCELLED',
} as const;

export type FastStatus = (typeof FAST_STATUS)[keyof typeof FAST_STATUS];

export type DossierStatus = NotaryStatus | FastStatus;

// ─── Semantic Next Action Codes ───────────────────────────────────────────────
// Stored in dossiers.next_action column. UI maps to Vietnamese.

export const NEXT_ACTION = {
  ENTER_DOSSIER_INFORMATION: 'ENTER_DOSSIER_INFORMATION',
  PREPARE_DRAFT: 'PREPARE_DRAFT',
  REQUEST_MISSING_DOCUMENTS: 'REQUEST_MISSING_DOCUMENTS',
  SUBMIT_FOR_REVIEW: 'SUBMIT_FOR_REVIEW',
  PREPARE_FOR_SIGNING: 'PREPARE_FOR_SIGNING',
  CONFIRM_SIGNING: 'CONFIRM_SIGNING',
  ISSUE_LEGAL_NUMBER: 'ISSUE_LEGAL_NUMBER',
  COLLECT_FEE_RETURN_DOSSIER: 'COLLECT_FEE_RETURN_DOSSIER',
  PREPARE_ARCHIVE: 'PREPARE_ARCHIVE',
  COMPLETE_ARCHIVE: 'COMPLETE_ARCHIVE',
  PROCESS_CERTIFICATION: 'PROCESS_CERTIFICATION',
  CONTACT_CUSTOMER: 'CONTACT_CUSTOMER',
  ISSUE_AND_RETURN: 'ISSUE_AND_RETURN',
  ARCHIVE_RECORD: 'ARCHIVE_RECORD',
  REVIEW_REOPENED_DOSSIER: 'REVIEW_REOPENED_DOSSIER',
} as const;

export type NextActionCode = (typeof NEXT_ACTION)[keyof typeof NEXT_ACTION];

// ─── Transition definition ────────────────────────────────────────────────────

export interface WorkflowTransition {
  from: DossierStatus;
  to: DossierStatus;
  /** Permission code required to perform this transition */
  permission: string;
  /** Whether a reason text is required */
  reasonRequired: boolean;
  /** Whether this is available in fast-service FSM */
  isFastService: boolean;
}

// ─── Board presentation group ─────────────────────────────────────────────────

export type BoardGroup =
  | 'NEW'
  | 'PROCESSING'
  | 'MISSING_DOCUMENTS'
  | 'READY'
  | 'SIGNING'
  | 'ISSUED'
  | 'ARCHIVING'
  | 'COMPLETED'
  | 'CANCELLED';

// ─── Dossier task ─────────────────────────────────────────────────────────────

export type TaskStatus = 'OPEN' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';

export interface DossierTask {
  id: string;
  dossierId: string;
  title: string;
  description: string | null;
  ownerId: string | null;
  ownerName: string | null;
  dueAt: string | null;
  blocker: string | null;
  status: TaskStatus;
  completedAt: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── Step history entry ───────────────────────────────────────────────────────

export interface StepHistoryEntry {
  id: string;
  dossierId: string;
  fromStatus: DossierStatus | null;
  toStatus: DossierStatus;
  actorId: string | null;
  actorName: string | null;
  reason: string | null;
  createdAt: string;
}

// ─── Transition request ───────────────────────────────────────────────────────

export interface TransitionRequest {
  dossierId: string;
  targetStatus: DossierStatus;
  reason?: string;
  assignment?: {
    ownerId?: string;
    notaryId?: string;
  };
}

export interface TransitionResult {
  success: boolean;
  dossierId: string;
  fromStatus: DossierStatus;
  toStatus: DossierStatus;
  stepHistoryId: string | null;
}
