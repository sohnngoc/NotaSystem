import type { Metadata } from 'next';
import Link from 'next/link';
import { getDashboardMetrics, getDossiers } from '@/features/dossiers';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getNextActionLabel } from '@/features/workflow/constants';
import type { DossierStatus } from '@/features/workflow/types';
import styles from './home.module.css';

export const metadata: Metadata = {
  title: 'Tổng quan — NotaSys',
  description: 'Tổng quan hệ thống quản lý công chứng NotaSys.',
};

export default async function DashboardHomePage() {
  const [metrics, { items: recentDossiers }, { items: overdueItems }] = await Promise.all([
    getDashboardMetrics(),
    getDossiers({ page: 1, pageSize: 8 }),
    getDossiers({ overdue: true, page: 1, pageSize: 5 }),
  ]);

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <div>
          <h1 className={styles.heading}>Tổng quan</h1>
          <p className={styles.subheading}>
            {new Date().toLocaleDateString('vi-VN', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
        <Link href="/intake" className={styles.btnPrimary}>
          + Tiếp nhận hồ sơ mới
        </Link>
      </div>

      {/* Metrics grid */}
      <div className={styles.metricsGrid}>
        <MetricCard
          label="Hồ sơ mới"
          value={metrics.newCount}
          icon="📥"
          color="blue"
          href="/dossiers?status=NEW,RECEIVED"
        />
        <MetricCard
          label="Đang xử lý"
          value={metrics.inProgressCount}
          icon="⚙️"
          color="purple"
          href="/dossiers?status=ENTERING,DRAFTING,PROCESSING"
        />
        <MetricCard
          label="Thiếu giấy tờ"
          value={metrics.waitingDocumentsCount}
          icon="📋"
          color="orange"
          href="/dossiers?status=WAITING_DOCUMENTS,WAITING_CUSTOMER"
        />
        <MetricCard
          label="Chờ ký / Duyệt"
          value={metrics.waitingSignCount}
          icon="✍️"
          color="teal"
          href="/dossiers?status=READY_FOR_REVIEW,WAITING_SIGN,READY"
        />
        <MetricCard
          label="Cấp số hôm nay"
          value={metrics.issuedTodayCount}
          icon="🔢"
          color="green"
          href="/dossiers?status=ISSUED"
        />
        <MetricCard
          label="Chờ lưu trữ"
          value={metrics.waitingArchiveCount}
          icon="📦"
          color="gray"
          href="/dossiers?status=WAITING_ARCHIVE"
        />
        <MetricCard
          label="Quá hạn"
          value={metrics.overdueCount}
          icon="⚠️"
          color="red"
          href="/dossiers?overdue=1"
          danger={metrics.overdueCount > 0}
        />
      </div>

      {/* Quick links */}
      <div className={styles.quickLinks}>
        <Link href="/intake" className={styles.quickLink}>
          <span className={styles.quickLinkIcon}>📥</span>
          <span>Tiếp nhận</span>
        </Link>
        <Link href="/dossiers" className={styles.quickLink}>
          <span className={styles.quickLinkIcon}>📁</span>
          <span>Hồ sơ công chứng</span>
        </Link>
        <Link href="/fast-services" className={styles.quickLink}>
          <span className={styles.quickLinkIcon}>⚡</span>
          <span>Dịch vụ nhanh</span>
        </Link>
        <Link href="/dossiers?view=board" className={styles.quickLink}>
          <span className={styles.quickLinkIcon}>⊞</span>
          <span>Bảng công việc</span>
        </Link>
      </div>

      <div className={styles.columns}>
        {/* Recent dossiers */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Hồ sơ gần đây</h2>
            <Link href="/dossiers" className={styles.sectionLink}>
              Xem tất cả →
            </Link>
          </div>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Mã hồ sơ</th>
                  <th>Bên tham gia</th>
                  <th>Trạng thái</th>
                  <th>Phụ trách</th>
                </tr>
              </thead>
              <tbody>
                {recentDossiers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className={styles.emptyCell}>
                      Chưa có hồ sơ. <Link href="/intake">Tạo hồ sơ đầu tiên →</Link>
                    </td>
                  </tr>
                ) : (
                  recentDossiers.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <Link href={`/dossiers/${d.id}`} className={styles.codeLink}>
                          {d.dossierCode}
                        </Link>
                      </td>
                      <td>{d.primaryPartyName ?? '—'}</td>
                      <td>
                        <StatusBadge status={d.status as DossierStatus} size="sm" />
                      </td>
                      <td>{d.ownerName ?? '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Overdue */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>⚠ Quá hạn</h2>
            {overdueItems.length > 0 && (
              <Link href="/dossiers?overdue=1" className={styles.sectionLink}>
                Xem tất cả →
              </Link>
            )}
          </div>
          {overdueItems.length === 0 ? (
            <div className={styles.emptySection}>
              <span>✅</span>
              <p>Không có hồ sơ quá hạn</p>
            </div>
          ) : (
            <div className={styles.overdueList}>
              {overdueItems.map((d) => (
                <Link key={d.id} href={`/dossiers/${d.id}`} className={styles.overdueCard}>
                  <div className={styles.overdueCode}>{d.dossierCode}</div>
                  <div className={styles.overdueParty}>{d.primaryPartyName ?? '—'}</div>
                  <div className={styles.overdueAction}>→ {getNextActionLabel(d.nextAction)}</div>
                  <div className={styles.overdueDue}>
                    📅 {d.dueAt ? new Date(d.dueAt).toLocaleDateString('vi-VN') : '—'}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon,
  color,
  href,
  danger = false,
}: {
  label: string;
  value: number;
  icon: string;
  color: 'blue' | 'purple' | 'orange' | 'teal' | 'green' | 'gray' | 'red';
  href: string;
  danger?: boolean;
}) {
  const colorStyles: Record<string, { bg: string; text: string; valueBg: string }> = {
    blue: { bg: 'hsl(220 80% 96%)', text: 'hsl(220 70% 35%)', valueBg: 'hsl(220 80% 50%)' },
    purple: { bg: 'hsl(260 70% 96%)', text: 'hsl(260 60% 35%)', valueBg: 'hsl(260 70% 52%)' },
    orange: { bg: 'hsl(38 80% 95%)', text: 'hsl(38 65% 30%)', valueBg: 'hsl(38 80% 52%)' },
    teal: { bg: 'hsl(180 60% 95%)', text: 'hsl(180 55% 28%)', valueBg: 'hsl(180 60% 40%)' },
    green: { bg: 'hsl(140 55% 95%)', text: 'hsl(140 50% 28%)', valueBg: 'hsl(140 60% 42%)' },
    gray: { bg: 'hsl(220 15% 96%)', text: 'hsl(220 20% 40%)', valueBg: 'hsl(220 15% 55%)' },
    red: { bg: 'hsl(0 60% 96%)', text: 'hsl(0 55% 35%)', valueBg: 'hsl(0 65% 50%)' },
  };

  const cs = colorStyles[color]!;

  return (
    <Link href={href} className={styles.metricCard} style={{ background: cs.bg }}>
      <div className={styles.metricIcon}>{icon}</div>
      <div className={styles.metricValue} style={{ color: danger ? 'hsl(0 65% 45%)' : cs.text }}>
        {value}
      </div>
      <div className={styles.metricLabel} style={{ color: cs.text }}>
        {label}
      </div>
    </Link>
  );
}
