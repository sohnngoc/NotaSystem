import type { Metadata } from 'next';
import Link from 'next/link';
import { getAppointments, type AppointmentStatus } from '@/features/appointments';
import styles from '../dossiers/dossiers.module.css';

export const metadata: Metadata = {
  title: 'Lịch hẹn — NotaSys',
  description: 'Quản lý lịch hẹn khách hàng và tiếp nhận.',
};

interface PageProps {
  searchParams: Promise<{
    status?: AppointmentStatus;
  }>;
}

export default async function AppointmentsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const appointments = await getAppointments({
    status: params.status,
  });

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.heading}>Lịch hẹn khách hàng</h1>
          <p className={styles.subheading}>{appointments.length} lịch hẹn</p>
        </div>
        <div className={styles.headerActions}>
          <Link href="/intake" className={styles.btnPrimary}>
            + Tiếp nhận / Check-in
          </Link>
        </div>
      </div>

      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.viewToggle} role="group" aria-label="Bộ lọc trạng thái">
          <Link
            href="/appointments"
            className={`${styles.viewBtn} ${!params.status ? styles.viewBtnActive : ''}`}
          >
            Tất cả
          </Link>
          <Link
            href="/appointments?status=SCHEDULED"
            className={`${styles.viewBtn} ${params.status === 'SCHEDULED' ? styles.viewBtnActive : ''}`}
          >
            Đã hẹn
          </Link>
          <Link
            href="/appointments?status=CHECKED_IN"
            className={`${styles.viewBtn} ${params.status === 'CHECKED_IN' ? styles.viewBtnActive : ''}`}
          >
            Đã đến
          </Link>
          <Link
            href="/appointments?status=COMPLETED"
            className={`${styles.viewBtn} ${params.status === 'COMPLETED' ? styles.viewBtnActive : ''}`}
          >
            Hoàn tất
          </Link>
        </div>
      </div>

      {/* Table */}
      {appointments.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📅</div>
          <p className={styles.emptyTitle}>Không có lịch hẹn nào</p>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Thời gian hẹn</th>
                <th>Khách hàng</th>
                <th>Số điện thoại</th>
                <th>Dịch vụ yêu cầu</th>
                <th>Trạng thái</th>
                <th>Ghi chú</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>
                      {new Date(a.scheduledAt).toLocaleString('vi-VN', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </strong>
                  </td>
                  <td>{a.customerName ?? '—'}</td>
                  <td>{a.customerPhone ?? '—'}</td>
                  <td>{a.serviceTypeName ?? '—'}</td>
                  <td>
                    <span className={styles.partyRole}>{statusLabel(a.status)}</span>
                  </td>
                  <td className={styles.partyCell}>{a.note ?? '—'}</td>
                  <td>
                    {a.dossierId ? (
                      <Link href={`/dossiers/${a.dossierId}`} className={styles.btnSearch}>
                        Xem hồ sơ
                      </Link>
                    ) : (
                      <Link href={`/intake`} className={styles.btnSearch}>
                        Check-in tiếp nhận
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function statusLabel(status: AppointmentStatus): string {
  const map: Record<AppointmentStatus, string> = {
    SCHEDULED: 'Đã hẹn',
    CHECKED_IN: 'Đã đến',
    IN_PROGRESS: 'Đang xử lý',
    COMPLETED: 'Hoàn tất',
    NO_SHOW: 'Vắng',
    CANCELLED: 'Hủy',
  };
  return map[status] ?? status;
}
