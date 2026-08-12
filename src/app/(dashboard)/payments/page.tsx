import type { Metadata } from 'next';
import Link from 'next/link';
import { getPaymentsList } from '@/features/payments';
import styles from '../dossiers/dossiers.module.css';

export const metadata: Metadata = {
  title: 'Thu chi — NotaSys',
  description: 'Quản lý thu phí công chứng và thù lao.',
};

export default async function PaymentsPage() {
  const payments = await getPaymentsList();

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.heading}>Quản lý thu chi</h1>
          <p className={styles.subheading}>{payments.length} phiếu thu phi</p>
        </div>
      </div>

      {payments.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>💰</div>
          <p className={styles.emptyTitle}>Chưa có phiếu thu phí nào</p>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Mã hồ sơ</th>
                <th>Phí công chứng</th>
                <th>Thù lao công chứng</th>
                <th>Tổng phí</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/dossiers/${p.dossierId}`} className={styles.dossierCode}>
                      {p.dossierCode}
                    </Link>
                  </td>
                  <td>{p.notaryFee.toLocaleString('vi-VN')} đ</td>
                  <td>{p.remunerationFee.toLocaleString('vi-VN')} đ</td>
                  <td>
                    <strong>{p.totalFee.toLocaleString('vi-VN')} đ</strong>
                  </td>
                  <td>
                    <span className={styles.partyRole}>{p.paymentStatus}</span>
                  </td>
                  <td>{new Date(p.createdAt).toLocaleDateString('vi-VN')}</td>
                  <td>
                    <Link href={`/dossiers/${p.dossierId}`} className={styles.btnSearch}>
                      Chi tiết
                    </Link>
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
