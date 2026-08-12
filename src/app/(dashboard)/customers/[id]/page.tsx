import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCustomerById, getCustomerDossiers } from '@/features/customers';
import styles from '../../dossiers/[id]/workspace.module.css';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const customer = await getCustomerById(id);
  if (!customer) return { title: 'Khách hàng không tồn tại' };
  return {
    title: `${customer.fullName} — Khách hàng`,
    description: `Chi tiết thông tin khách hàng ${customer.fullName}`,
  };
}

export default async function CustomerDetailPage({ params }: Props) {
  const { id } = await params;
  const [customer, dossierHistory] = await Promise.all([
    getCustomerById(id),
    getCustomerDossiers(id),
  ]);

  if (!customer) notFound();

  return (
    <div className={styles.workspace}>
      {/* Breadcrumb */}
      <nav className={styles.breadcrumb} aria-label="Điều hướng">
        <Link href="/customers" className={styles.breadcrumbLink}>
          Khách hàng
        </Link>
        <span className={styles.breadcrumbSep}>›</span>
        <span className={styles.breadcrumbCurrent}>{customer.fullName}</span>
      </nav>

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.dossierCodeRow}>
            <h1 className={styles.dossierCode}>{customer.fullName}</h1>
            <span className={styles.fastServiceBadge}>
              {customer.customerType === 'INDIVIDUAL' ? 'Cá nhân' : 'Tổ chức'}
            </span>
          </div>
          <div className={styles.headerMeta}>
            {customer.phone && <span>Điện thoại: {customer.phone}</span>}
            {customer.dateOfBirth && <span> · Ngày sinh: {customer.dateOfBirth}</span>}
          </div>
        </div>
      </div>

      <div className={styles.layout}>
        {/* Main info */}
        <div className={styles.main}>
          <div className={styles.sidebarCard}>
            <h2 className={styles.sidebarCardTitle}>Giấy tờ tùy thân</h2>
            {customer.documents.length === 0 ? (
              <p className={styles.blockerText}>Chưa cập nhật giấy tờ tùy thân.</p>
            ) : (
              <div className={styles.overviewGrid}>
                {customer.documents.map((doc) => (
                  <div key={doc.id} className={styles.infoField}>
                    <div className={styles.infoLabel}>
                      {doc.documentType} {doc.isPrimary ? '(Chính)' : ''}
                    </div>
                    <div className={`${styles.infoValue} ${styles.infoMono}`}>{doc.documentNo}</div>
                    {doc.issuedBy && (
                      <div className={styles.checklistDesc}>Cấp bởi: {doc.issuedBy}</div>
                    )}
                    {doc.issuedDate && (
                      <div className={styles.checklistDesc}>Ngày cấp: {doc.issuedDate}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Dossier transaction history */}
          <div className={styles.sidebarCard} style={{ marginTop: '1.5rem' }}>
            <h2 className={styles.sidebarCardTitle}>
              Lịch sử tham gia hồ sơ ({dossierHistory.length})
            </h2>
            {dossierHistory.length === 0 ? (
              <p className={styles.blockerText}>Khách hàng chưa tham gia hồ sơ nào.</p>
            ) : (
              <div className={styles.partiesList}>
                {dossierHistory.map((h) => (
                  <div key={h.dossierId} className={styles.partyCard}>
                    <div className={styles.partyInfo}>
                      <div className={styles.partyName}>
                        <Link href={`/dossiers/${h.dossierId}`} className={styles.breadcrumbLink}>
                          {h.dossierCode}
                        </Link>
                      </div>
                      <div className={styles.partyRole}>Vai trò: {h.roleName || '—'}</div>
                      <div className={styles.partyMeta}>
                        Trạng thái: <strong>{h.status}</strong> · Ngày tiếp nhận:{' '}
                        {new Date(h.receivedAt).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar contact info */}
        <div className={styles.sidebar}>
          <div className={styles.sidebarCard}>
            <h3 className={styles.sidebarCardTitle}>Thông tin liên hệ</h3>
            <div className={styles.assignmentRow}>
              <span className={styles.assignLabel}>Điện thoại:</span>
              <span className={styles.assignValue}>{customer.phone ?? '—'}</span>
            </div>
            <div className={styles.assignmentRow}>
              <span className={styles.assignLabel}>Email:</span>
              <span className={styles.assignValue}>{customer.email ?? '—'}</span>
            </div>
            <div className={styles.assignmentRow}>
              <span className={styles.assignLabel}>Địa chỉ:</span>
              <span className={styles.assignValue}>{customer.address ?? '—'}</span>
            </div>
            {customer.note && (
              <div className={styles.assignmentRow}>
                <span className={styles.assignLabel}>Ghi chú:</span>
                <span className={styles.assignValue}>{customer.note}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
