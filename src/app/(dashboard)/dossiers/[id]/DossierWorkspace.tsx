'use client';

import { useState, useActionState, useTransition } from 'react';
import Link from 'next/link';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  WORKFLOW_STATUS_CONFIG,
  getAvailableTransitions,
  getNextActionLabel,
  isOverdue,
  getWaitingDocumentsResumeState,
  MISSING_DOCUMENT_SUGGESTIONS,
} from '@/features/workflow/constants';
import { actionTransitionDossier } from '@/app/(dashboard)/actions';
import type {
  DossierDetail,
  DossierTaskItem,
  StepHistoryItem,
  ChecklistItem,
} from '@/features/dossiers';
import type { ProfileOption } from '@/features/intake';
import type { DossierStatus } from '@/features/workflow/types';
import styles from './workspace.module.css';

interface Props {
  dossier: DossierDetail;
  profiles: ProfileOption[];
}

type Tab = 'overview' | 'parties' | 'assets' | 'checklist' | 'tasks' | 'fees' | 'history';

export function DossierWorkspace({ dossier, profiles }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [showTransitionDialog, setShowTransitionDialog] = useState(false);
  const [pendingTransition, setPendingTransition] = useState<{
    to: DossierStatus;
    label: string;
    reasonRequired: boolean;
  } | null>(null);
  const [transitionReason, setTransitionReason] = useState('');
  const [isPending, startTransition] = useTransition();
  const [actionState, transitionAction] = useActionState(actionTransitionDossier, null);

  const status = dossier.status as DossierStatus;
  const statusConfig = WORKFLOW_STATUS_CONFIG[status];
  const overdue = isOverdue(dossier.dueAt, status);
  const availableTransitions = getAvailableTransitions(status, dossier.isFastService);

  // WAITING_DOCUMENTS: derive resume state from step history
  const lastWaitingDocEntry = dossier.stepHistory.find((h) => h.toStatus === 'WAITING_DOCUMENTS');
  const waitingResumeState = getWaitingDocumentsResumeState(
    lastWaitingDocEntry?.fromStatus ?? null
  );

  function handleTransitionClick(
    to: DossierStatus,
    label: string,
    reasonRequired: boolean,
    requiresConfirm: boolean
  ) {
    if (requiresConfirm || reasonRequired) {
      setPendingTransition({ to, label, reasonRequired });
      setShowTransitionDialog(true);
      setTransitionReason('');
    } else {
      // Fire directly
      const fd = new FormData();
      fd.set('dossierId', dossier.id);
      fd.set('targetStatus', to);
      startTransition(() => transitionAction(fd));
    }
  }

  function handleTransitionConfirm() {
    if (!pendingTransition) return;
    const fd = new FormData();
    fd.set('dossierId', dossier.id);
    fd.set('targetStatus', pendingTransition.to);
    if (transitionReason) fd.set('reason', transitionReason);
    setShowTransitionDialog(false);
    setPendingTransition(null);
    startTransition(() => transitionAction(fd));
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Tổng quan' },
    { key: 'parties', label: `Bên tham gia (${dossier.parties.length})` },
    { key: 'assets', label: 'Tài sản' },
    { key: 'checklist', label: `Giấy tờ (${dossier.checklist.length})` },
    {
      key: 'tasks',
      label: `Công việc (${dossier.tasks.filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED').length})`,
    },
    { key: 'fees', label: 'Phí / Thanh toán' },
    { key: 'history', label: 'Lịch sử' },
  ];

  return (
    <div className={styles.workspace}>
      {/* Breadcrumb */}
      <nav className={styles.breadcrumb} aria-label="Điều hướng">
        <Link href="/dossiers" className={styles.breadcrumbLink}>
          Hồ sơ
        </Link>
        <span className={styles.breadcrumbSep}>›</span>
        <span className={styles.breadcrumbCurrent}>{dossier.dossierCode}</span>
      </nav>

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.dossierCodeRow}>
            <h1 className={styles.dossierCode}>{dossier.dossierCode}</h1>
            <StatusBadge status={status} size="md" />
            {overdue && <span className={styles.overdueBadge}>⚠ Quá hạn</span>}
            {dossier.isFastService && (
              <span className={styles.fastServiceBadge}>Dịch vụ nhanh</span>
            )}
          </div>
          <div className={styles.headerMeta}>
            <span>{dossier.serviceTypeName}</span>
            {dossier.contractTypeName && <span>· {dossier.contractTypeName}</span>}
            {dossier.primaryPartyName && <span>· {dossier.primaryPartyName}</span>}
          </div>
        </div>

        {/* Workflow actions */}
        <div className={styles.headerActions}>
          {isPending && <span className={styles.loadingText}>Đang xử lý...</span>}
          {actionState && !actionState.ok && (
            <div className={styles.errorBanner} role="alert">
              {actionState.message}
            </div>
          )}
          {actionState?.ok && (
            <div className={styles.successBanner} role="status">
              {actionState.message}
            </div>
          )}
          {!statusConfig?.isTerminal &&
            availableTransitions.map((t) => {
              const tDef = t;
              return (
                <button
                  key={`${t.from}-${t.to}`}
                  className={styles.transitionBtn}
                  disabled={isPending}
                  onClick={() =>
                    handleTransitionClick(
                      tDef.to as DossierStatus,
                      tDef.label,
                      tDef.reasonRequired,
                      tDef.requiresConfirm
                    )
                  }
                  id={`transition-btn-${t.to.toLowerCase()}`}
                >
                  {tDef.label}
                </button>
              );
            })}
        </div>
      </div>

      {/* Current step / Next action banner */}
      {!statusConfig?.isTerminal && (
        <div className={styles.workflowBanner}>
          <div className={styles.bannerLeft}>
            <div className={styles.bannerLabel}>Bước hiện tại</div>
            <div className={styles.bannerValue}>{statusConfig?.stepLabel ?? status}</div>
          </div>
          {dossier.nextAction && (
            <div className={styles.bannerRight}>
              <div className={styles.bannerLabel}>Hành động tiếp theo</div>
              <div className={styles.bannerValue}>{getNextActionLabel(dossier.nextAction)}</div>
            </div>
          )}
          {status === 'WAITING_DOCUMENTS' && lastWaitingDocEntry?.fromStatus && (
            <div className={styles.bannerNote}>
              💡 Nên quay lại:{' '}
              <strong>{waitingResumeState === 'DRAFTING' ? 'Soạn thảo' : 'Nhập liệu'}</strong>
            </div>
          )}
        </div>
      )}

      {/* Sidebar + content layout */}
      <div className={styles.layout}>
        {/* Main content */}
        <div className={styles.main}>
          {/* Tabs */}
          <div className={styles.tabs} role="tablist">
            {tabs.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={activeTab === t.key}
                className={`${styles.tab} ${activeTab === t.key ? styles.tabActive : ''}`}
                onClick={() => setActiveTab(t.key)}
                id={`tab-${t.key}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className={styles.tabContent} role="tabpanel">
            {activeTab === 'overview' && <OverviewTab dossier={dossier} overdue={overdue} />}
            {activeTab === 'parties' && <PartiesTab parties={dossier.parties} />}
            {activeTab === 'assets' && <AssetsTab assets={dossier.assets} />}
            {activeTab === 'checklist' && <ChecklistTab items={dossier.checklist} />}
            {activeTab === 'tasks' && <TasksTab tasks={dossier.tasks} />}
            {activeTab === 'fees' && <FeesTab dossier={dossier} />}
            {activeTab === 'history' && <HistoryTab history={dossier.stepHistory} />}
          </div>
        </div>

        {/* Sidebar */}
        <div className={styles.sidebar}>
          <SidebarInfo dossier={dossier} profiles={profiles} overdue={overdue} />
        </div>
      </div>

      {/* Transition dialog */}
      {showTransitionDialog && pendingTransition && (
        <div className={styles.dialogOverlay} onClick={() => setShowTransitionDialog(false)}>
          <div
            className={styles.dialog}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
          >
            <h2 id="dialog-title" className={styles.dialogTitle}>
              Xác nhận: {pendingTransition.label}
            </h2>

            {pendingTransition.reasonRequired && (
              <div className={styles.field}>
                <label htmlFor="transition-reason" className={styles.label}>
                  Lý do <span className={styles.required}>*</span>
                </label>

                {/* Suggestions for WAITING_DOCUMENTS */}
                {pendingTransition.to === 'WAITING_DOCUMENTS' && (
                  <div className={styles.suggestions}>
                    {MISSING_DOCUMENT_SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className={styles.suggestionChip}
                        onClick={() => setTransitionReason((prev) => (prev ? `${prev}; ${s}` : s))}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}

                <textarea
                  id="transition-reason"
                  className={styles.textarea}
                  value={transitionReason}
                  onChange={(e) => setTransitionReason(e.target.value)}
                  placeholder="Nhập lý do..."
                  rows={3}
                  minLength={10}
                  required
                />
              </div>
            )}

            <div className={styles.dialogActions}>
              <button className={styles.btnCancel} onClick={() => setShowTransitionDialog(false)}>
                Hủy
              </button>
              <button
                className={styles.btnConfirm}
                onClick={handleTransitionConfirm}
                disabled={pendingTransition.reasonRequired && transitionReason.length < 10}
                id="dialog-confirm-btn"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Tab components ───────────────────────────────────────────────────────────

function OverviewTab({ dossier, overdue }: { dossier: DossierDetail; overdue: boolean }) {
  return (
    <div className={styles.overviewGrid}>
      <InfoField label="Mã hồ sơ" value={dossier.dossierCode} mono />
      {dossier.issuedNumbers.length > 0 && (
        <InfoField
          label="Số công chứng"
          value={dossier.issuedNumbers.map((n) => n.numberText).join(', ')}
          highlight
        />
      )}
      <InfoField label="Loại dịch vụ" value={dossier.serviceTypeName} />
      {dossier.contractTypeName && (
        <InfoField label="Loại hợp đồng" value={dossier.contractTypeName} />
      )}
      <InfoField label="Chi nhánh" value={dossier.branchName ?? '—'} />
      <InfoField
        label="Ngày tiếp nhận"
        value={new Date(dossier.receivedAt).toLocaleDateString('vi-VN')}
      />
      {dossier.dueAt && (
        <InfoField
          label="Hạn xử lý"
          value={new Date(dossier.dueAt).toLocaleDateString('vi-VN')}
          danger={overdue}
        />
      )}
      {dossier.issuedAt && (
        <InfoField
          label="Ngày phát hành"
          value={new Date(dossier.issuedAt).toLocaleDateString('vi-VN')}
        />
      )}
      {dossier.completedAt && (
        <InfoField
          label="Ngày hoàn tất"
          value={new Date(dossier.completedAt).toLocaleDateString('vi-VN')}
        />
      )}
      <InfoField
        label="Thanh toán"
        value={PAYMENT_STATUS_LABELS[dossier.paymentStatus] ?? dossier.paymentStatus}
      />
      <InfoField
        label="Lưu trữ"
        value={ARCHIVE_STATUS_LABELS[dossier.archiveStatus] ?? dossier.archiveStatus}
      />
      {dossier.reportNote && <InfoField label="Ghi chú" value={dossier.reportNote} fullWidth />}
    </div>
  );
}

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  UNPAID: 'Chưa thanh toán',
  PARTIAL: 'Thanh toán một phần',
  PAID: 'Đã thanh toán',
  VOID: 'Đã hủy',
};

const ARCHIVE_STATUS_LABELS: Record<string, string> = {
  NOT_SCANNED: 'Chưa scan',
  SCANNED: 'Đã scan',
  ATTACHED: 'Đã đính kèm',
  STORED: 'Đã lưu trữ',
  VERIFIED: 'Đã kiểm tra',
};

function InfoField({
  label,
  value,
  mono = false,
  highlight = false,
  danger = false,
  fullWidth = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
  danger?: boolean;
  fullWidth?: boolean;
}) {
  return (
    <div className={`${styles.infoField} ${fullWidth ? styles.infoFieldFull : ''}`}>
      <div className={styles.infoLabel}>{label}</div>
      <div
        className={`${styles.infoValue} ${mono ? styles.infoMono : ''} ${highlight ? styles.infoHighlight : ''} ${danger ? styles.infoDanger : ''}`}
      >
        {value}
      </div>
    </div>
  );
}

function PartiesTab({ parties }: { parties: DossierDetail['parties'] }) {
  if (parties.length === 0) {
    return (
      <EmptyTabState icon="👥" message="Chưa có bên tham gia. Thêm khách hàng qua nút bên dưới." />
    );
  }
  return (
    <div className={styles.partiesList}>
      {parties.map((p, i) => (
        <div key={p.id} className={styles.partyCard}>
          <div className={styles.partyOrder}>{i + 1}</div>
          <div className={styles.partyInfo}>
            <div className={styles.partyName}>{p.customerName}</div>
            <div className={styles.partyRole}>{p.partyRoleName}</div>
            {p.customerPhone && <div className={styles.partyMeta}>{p.customerPhone}</div>}
            {p.primaryDocument && (
              <div className={styles.partyMeta}>
                {p.primaryDocument.documentType}: {p.primaryDocument.documentNo}
              </div>
            )}
            <div className={styles.partyMeta}>
              {p.customerType === 'INDIVIDUAL' ? 'Cá nhân' : 'Tổ chức'}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AssetsTab({ assets }: { assets: DossierDetail['assets'] }) {
  if (!assets || assets.length === 0) {
    return <EmptyTabState icon="🏠" message="Chưa có tài sản nào gắn với hồ sơ." />;
  }

  return (
    <div className={styles.partiesList}>
      {assets.map((asset, i) => (
        <div key={asset.id} className={styles.partyCard}>
          <div className={styles.partyOrder}>{i + 1}</div>
          <div className={styles.partyInfo}>
            <div className={styles.partyName}>
              {asset.assetType === 'LAND' ? '🏠 ' : asset.assetType === 'VEHICLE' ? '🚗 ' : '📦 '}
              {asset.name}
            </div>
            <div className={styles.partyRole}>
              {asset.assetType === 'LAND'
                ? 'Bất động sản / Thửa đất'
                : asset.assetType === 'VEHICLE'
                  ? 'Phương tiện'
                  : 'Tài sản khác'}
            </div>
            {asset.landDetail && (
              <div className={styles.partyMeta}>
                {asset.landDetail.certificateNo && (
                  <span>Số GCN: {asset.landDetail.certificateNo} · </span>
                )}
                {asset.landDetail.parcelNo && <span>Thửa số: {asset.landDetail.parcelNo} · </span>}
                {asset.landDetail.mapSheetNo && (
                  <span>Tờ bản đồ: {asset.landDetail.mapSheetNo}</span>
                )}
                {asset.landDetail.address && <div>Địa chỉ: {asset.landDetail.address}</div>}
              </div>
            )}
            {asset.vehicleDetail && (
              <div className={styles.partyMeta}>
                {asset.vehicleDetail.licensePlate && (
                  <span>Biển số: {asset.vehicleDetail.licensePlate} · </span>
                )}
                {asset.vehicleDetail.chassisNo && (
                  <span>Số máy: {asset.vehicleDetail.chassisNo} · </span>
                )}
                {asset.vehicleDetail.engineNo && (
                  <span>Số khung: {asset.vehicleDetail.engineNo}</span>
                )}
              </div>
            )}
            {asset.note && <div className={styles.partyMeta}>Ghi chú: {asset.note}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

function ChecklistTab({ items }: { items: ChecklistItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyTabState
        icon="☑"
        message="Không có yêu cầu giấy tờ nào được cấu hình cho loại dịch vụ này."
      />
    );
  }

  const received = items.filter((i) => i.received).length;

  return (
    <div className={styles.checklistSection}>
      <div className={styles.checklistProgress}>
        <span>
          {received}/{items.length} giấy tờ đã nhận
        </span>
        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{ width: `${items.length > 0 ? (received / items.length) * 100 : 0}%` }}
          />
        </div>
      </div>
      <div className={styles.checklistList}>
        {items.map((item) => (
          <div
            key={item.id}
            className={`${styles.checklistItem} ${item.received ? styles.checklistItemReceived : ''}`}
          >
            <div className={styles.checklistCheck}>{item.received ? '✓' : '○'}</div>
            <div className={styles.checklistInfo}>
              <div className={styles.checklistName}>
                {item.requirementName}
                {item.isRequired && <span className={styles.required}> *</span>}
              </div>
              {item.requirementDescription && (
                <div className={styles.checklistDesc}>{item.requirementDescription}</div>
              )}
              {item.note && <div className={styles.checklistNote}>Ghi chú: {item.note}</div>}
              {item.verified && item.verifiedByName && (
                <div className={styles.checklistVerified}>
                  ✓ Đã kiểm tra bởi {item.verifiedByName}
                </div>
              )}
            </div>
            <div className={styles.checklistStatus}>
              {item.received ? (
                <span className={styles.textSuccess}>Đã nhận</span>
              ) : (
                <span className={styles.textMuted}>Chưa nhận</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TasksTab({ tasks }: { tasks: DossierTaskItem[] }) {
  const open = tasks.filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS');
  const done = tasks.filter((t) => t.status === 'DONE' || t.status === 'CANCELLED');

  return (
    <div className={styles.tasksSection}>
      {open.length === 0 && done.length === 0 ? (
        <EmptyTabState icon="✅" message="Không có công việc nào." />
      ) : (
        <>
          {open.length > 0 && (
            <div className={styles.taskGroup}>
              <div className={styles.taskGroupTitle}>Đang mở ({open.length})</div>
              {open.map((task) => (
                <TaskCard key={task.id} task={task} />
              ))}
            </div>
          )}
          {done.length > 0 && (
            <div className={styles.taskGroup}>
              <div className={styles.taskGroupTitle}>Đã hoàn thành ({done.length})</div>
              {done.map((task) => (
                <TaskCard key={task.id} task={task} dimmed />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function TaskCard({ task, dimmed = false }: { task: DossierTaskItem; dimmed?: boolean }) {
  return (
    <div className={`${styles.taskCard} ${dimmed ? styles.taskCardDimmed : ''}`}>
      <div className={styles.taskCardLeft}>
        <div className={styles.taskTitle}>
          {task.isWorkflowTask && <span className={styles.workflowTaskBadge}>Auto</span>}
          {task.title}
        </div>
        {task.description && <div className={styles.taskDesc}>{task.description}</div>}
        <div className={styles.taskMeta}>
          {task.ownerName && <span>👤 {task.ownerName}</span>}
          {task.dueAt && <span>📅 {new Date(task.dueAt).toLocaleDateString('vi-VN')}</span>}
          <span className={task.status === 'OPEN' ? styles.textWarning : styles.textSuccess}>
            {task.status === 'OPEN'
              ? 'Mở'
              : task.status === 'IN_PROGRESS'
                ? 'Đang làm'
                : task.status === 'DONE'
                  ? 'Hoàn thành'
                  : 'Đã hủy'}
          </span>
        </div>
      </div>
    </div>
  );
}

function FeesTab({ dossier }: { dossier: DossierDetail }) {
  return (
    <div className={styles.feesSection}>
      <div className={styles.infoGrid}>
        <InfoField
          label="Trạng thái thanh toán"
          value={PAYMENT_STATUS_LABELS[dossier.paymentStatus] ?? dossier.paymentStatus}
          highlight={dossier.paymentStatus === 'PAID'}
        />
      </div>
      <EmptyTabState icon="💰" message="Chi tiết phí và thanh toán sẽ được hiển thị ở đây." />
    </div>
  );
}

function HistoryTab({ history }: { history: StepHistoryItem[] }) {
  if (history.length === 0) {
    return <EmptyTabState icon="📋" message="Chưa có lịch sử." />;
  }

  return (
    <div className={styles.historyList}>
      {history.map((h) => (
        <div key={h.id} className={styles.historyItem}>
          <div className={styles.historyDot} />
          <div className={styles.historyContent}>
            <div className={styles.historyTransition}>
              {h.fromStatus ? (
                <>
                  <StatusBadge status={h.fromStatus as DossierStatus} size="sm" /> →{' '}
                  <StatusBadge status={h.toStatus as DossierStatus} size="sm" />
                </>
              ) : (
                <StatusBadge status={h.toStatus as DossierStatus} size="sm" />
              )}
            </div>
            {h.actorName && <div className={styles.historyActor}>bởi {h.actorName}</div>}
            {h.reason && <div className={styles.historyReason}>Lý do: {h.reason}</div>}
            <div className={styles.historyTime}>
              {new Date(h.createdAt).toLocaleString('vi-VN')}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function SidebarInfo({
  dossier,
  profiles: _profiles,
  overdue,
}: {
  dossier: DossierDetail;
  profiles: ProfileOption[];
  overdue: boolean;
}) {
  return (
    <div className={styles.sidebarSection}>
      {/* Assignment */}
      <div className={styles.sidebarCard}>
        <h3 className={styles.sidebarCardTitle}>Phân công</h3>
        <div className={styles.assignmentRow}>
          <span className={styles.assignLabel}>Phụ trách:</span>
          <span className={styles.assignValue}>{dossier.ownerName ?? '—'}</span>
        </div>
        <div className={styles.assignmentRow}>
          <span className={styles.assignLabel}>CCV:</span>
          <span className={styles.assignValue}>{dossier.notaryName ?? '—'}</span>
        </div>
      </div>

      {/* Quick info */}
      <div className={styles.sidebarCard}>
        <h3 className={styles.sidebarCardTitle}>Thông tin nhanh</h3>
        <div className={styles.assignmentRow}>
          <span className={styles.assignLabel}>Số hồ sơ:</span>
          <span className={styles.assignValue} style={{ fontFamily: 'monospace', fontWeight: 700 }}>
            {dossier.dossierCode}
          </span>
        </div>
        {dossier.issuedNumbers.length > 0 && (
          <div className={styles.assignmentRow}>
            <span className={styles.assignLabel}>Số CC:</span>
            <span
              className={styles.assignValue}
              style={{ fontWeight: 700, color: 'hsl(220 80% 40%)' }}
            >
              {dossier.issuedNumbers[0]?.numberText}
            </span>
          </div>
        )}
        <div className={styles.assignmentRow}>
          <span className={styles.assignLabel}>Thanh toán:</span>
          <span
            className={`${styles.assignValue} ${dossier.paymentStatus === 'PAID' ? styles.textSuccess : styles.textWarning}`}
          >
            {PAYMENT_STATUS_LABELS[dossier.paymentStatus] ?? dossier.paymentStatus}
          </span>
        </div>
        {dossier.dueAt && (
          <div className={styles.assignmentRow}>
            <span className={styles.assignLabel}>Hạn:</span>
            <span className={`${styles.assignValue} ${overdue ? styles.textDanger : ''}`}>
              {new Date(dossier.dueAt).toLocaleDateString('vi-VN')}
              {overdue && ' ⚠'}
            </span>
          </div>
        )}
      </div>

      {/* Active tasks summary */}
      {dossier.tasks.some((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS') && (
        <div className={styles.sidebarCard}>
          <h3 className={styles.sidebarCardTitle}>Công việc đang mở</h3>
          {dossier.tasks
            .filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS')
            .slice(0, 3)
            .map((t) => (
              <div key={t.id} className={styles.sidebarTaskItem}>
                <span className={styles.sidebarTaskDot} />
                <span className={styles.sidebarTaskTitle}>{t.title}</span>
              </div>
            ))}
        </div>
      )}

      {/* Blocker from WAITING_DOCUMENTS */}
      {dossier.status === 'WAITING_DOCUMENTS' && (
        <div
          className={styles.sidebarCard}
          style={{ borderColor: 'hsl(38 75% 65%)', background: 'hsl(38 90% 97%)' }}
        >
          <h3 className={styles.sidebarCardTitle} style={{ color: 'hsl(38 70% 30%)' }}>
            ⚠ Blocker
          </h3>
          {dossier.stepHistory.find((h) => h.toStatus === 'WAITING_DOCUMENTS')?.reason ? (
            <p className={styles.blockerText}>
              {dossier.stepHistory.find((h) => h.toStatus === 'WAITING_DOCUMENTS')?.reason}
            </p>
          ) : (
            <p className={styles.blockerText}>Đang chờ bổ sung giấy tờ</p>
          )}
        </div>
      )}
    </div>
  );
}

function EmptyTabState({ icon, message }: { icon: string; message: string }) {
  return (
    <div className={styles.emptyTab}>
      <span className={styles.emptyTabIcon}>{icon}</span>
      <p className={styles.emptyTabMessage}>{message}</p>
    </div>
  );
}
