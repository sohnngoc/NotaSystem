import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getTodaysAppointments,
  getServiceTypes,
  getBranches,
  getActiveProfiles,
  getPartyRoles,
} from '@/features/intake';
import { IntakeClientSection } from './IntakeClientSection';
import styles from './intake.module.css';

export const metadata: Metadata = {
  title: 'Tiếp nhận — NotaSys',
  description: 'Tiếp nhận hồ sơ mới và quản lý lịch hẹn hôm nay.',
};

export default async function IntakePage() {
  const [appointments, serviceTypes, branches, profiles, partyRoles] = await Promise.all([
    getTodaysAppointments(),
    getServiceTypes(),
    getBranches(),
    getActiveProfiles(),
    getPartyRoles(),
  ]);

  const notaryTypes = serviceTypes.filter((st) => !st.isFastService);
  const fastTypes = serviceTypes.filter((st) => st.isFastService);

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.heading}>Tiếp nhận</h1>
          <p className={styles.subheading}>
            Hôm nay:{' '}
            {new Date().toLocaleDateString('vi-VN', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
      </div>

      <div className={styles.layout}>
        {/* Left: Appointments */}
        <div className={styles.appointmentsPanel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Lịch hẹn hôm nay</h2>
            <span className={styles.badge}>{appointments.length}</span>
          </div>

          {appointments.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📅</div>
              <p className={styles.emptyTitle}>Không có lịch hẹn hôm nay</p>
              <p className={styles.emptyNote}>Tiếp nhận khách hàng qua mục &quot;Tạo hồ sơ&quot;</p>
            </div>
          ) : (
            <div className={styles.appointmentList}>
              {appointments.map((appt) => (
                <div key={appt.id} className={styles.appointmentCard}>
                  <div className={styles.appointmentTime}>
                    {new Date(appt.scheduledAt).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                  <div className={styles.appointmentInfo}>
                    <div className={styles.appointmentName}>
                      {appt.customerName ?? 'Khách hàng'}
                    </div>
                    {appt.customerPhone && (
                      <div className={styles.appointmentPhone}>{appt.customerPhone}</div>
                    )}
                    {appt.serviceTypeName && (
                      <div className={styles.appointmentService}>{appt.serviceTypeName}</div>
                    )}
                    {appt.note && <div className={styles.appointmentNote}>{appt.note}</div>}
                  </div>
                  <div className={styles.appointmentActions}>
                    {appt.dossierId ? (
                      <Link href={`/dossiers/${appt.dossierId}`} className={styles.btnSecondary}>
                        Xem hồ sơ
                      </Link>
                    ) : (
                      <span
                        className={`${styles.statusPill} ${styles[`apptStatus_${appt.status}`] ?? ''}`}
                      >
                        {apptStatusLabel(appt.status)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Quick intake form */}
        <div className={styles.formPanel}>
          <IntakeClientSection
            notaryTypes={notaryTypes}
            fastTypes={fastTypes}
            branches={branches}
            profiles={profiles}
            partyRoles={partyRoles}
            appointments={appointments}
          />
        </div>
      </div>
    </div>
  );
}

function apptStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    SCHEDULED: 'Đã hẹn',
    CHECKED_IN: 'Đã đến',
    IN_PROGRESS: 'Đang xử lý',
    COMPLETED: 'Hoàn tất',
    NO_SHOW: 'Vắng',
    CANCELLED: 'Hủy',
  };
  return labels[status] ?? status;
}
