/**
 * StatusBadge — renders a workflow status with color-coded badge.
 * Uses the centralized WORKFLOW_STATUS_CONFIG for all presentation.
 * No hardcoded status labels here.
 */

import { WORKFLOW_STATUS_CONFIG } from '@/features/workflow/constants';
import type { DossierStatus } from '@/features/workflow/types';
import styles from './StatusBadge.module.css';

interface Props {
  status: DossierStatus;
  size?: 'sm' | 'md';
}

const STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  // Notary
  NEW: { bg: 'hsl(220 15% 92%)', text: 'hsl(220 30% 35%)', border: 'hsl(220 20% 80%)' },
  ENTERING: { bg: 'hsl(210 80% 93%)', text: 'hsl(210 60% 30%)', border: 'hsl(210 60% 75%)' },
  DRAFTING: { bg: 'hsl(250 80% 93%)', text: 'hsl(250 60% 35%)', border: 'hsl(250 60% 75%)' },
  WAITING_DOCUMENTS: { bg: 'hsl(38 90% 91%)', text: 'hsl(38 80% 25%)', border: 'hsl(38 75% 65%)' },
  READY_FOR_REVIEW: {
    bg: 'hsl(160 70% 90%)',
    text: 'hsl(160 50% 22%)',
    border: 'hsl(160 55% 60%)',
  },
  WAITING_SIGN: { bg: 'hsl(280 70% 91%)', text: 'hsl(280 55% 30%)', border: 'hsl(280 55% 72%)' },
  SIGNED: { bg: 'hsl(140 65% 90%)', text: 'hsl(140 50% 22%)', border: 'hsl(140 50% 62%)' },
  ISSUED: { bg: 'hsl(195 70% 88%)', text: 'hsl(195 60% 22%)', border: 'hsl(195 60% 62%)' },
  WAITING_ARCHIVE: { bg: 'hsl(24 70% 90%)', text: 'hsl(24 60% 26%)', border: 'hsl(24 55% 65%)' },
  COMPLETED: { bg: 'hsl(120 55% 88%)', text: 'hsl(120 45% 22%)', border: 'hsl(120 45% 60%)' },
  CANCELLED: { bg: 'hsl(0 55% 90%)', text: 'hsl(0 50% 30%)', border: 'hsl(0 50% 70%)' },
  REOPENED: { bg: 'hsl(330 60% 91%)', text: 'hsl(330 50% 28%)', border: 'hsl(330 50% 70%)' },
  // Fast service
  RECEIVED: { bg: 'hsl(220 15% 92%)', text: 'hsl(220 30% 35%)', border: 'hsl(220 20% 80%)' },
  PROCESSING: { bg: 'hsl(210 80% 93%)', text: 'hsl(210 60% 30%)', border: 'hsl(210 60% 75%)' },
  WAITING_CUSTOMER: { bg: 'hsl(38 90% 91%)', text: 'hsl(38 80% 25%)', border: 'hsl(38 75% 65%)' },
  READY: { bg: 'hsl(140 65% 90%)', text: 'hsl(140 50% 22%)', border: 'hsl(140 50% 62%)' },
  ARCHIVED: { bg: 'hsl(120 55% 88%)', text: 'hsl(120 45% 22%)', border: 'hsl(120 45% 60%)' },
};

export function StatusBadge({ status, size = 'md' }: Props) {
  const config = WORKFLOW_STATUS_CONFIG[status];
  const colors = STATUS_COLORS[status] ?? STATUS_COLORS.NEW!;
  const label = config?.label ?? status;

  return (
    <span
      className={`${styles.badge} ${styles[size]}`}
      style={{
        backgroundColor: colors.bg,
        color: colors.text,
        borderColor: colors.border,
      }}
      aria-label={`Trạng thái: ${label}`}
    >
      {label}
    </span>
  );
}
