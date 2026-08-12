import type { Metadata } from 'next';
import Link from 'next/link';
import styles from './admin.module.css';

export const metadata: Metadata = {
  title: 'Quản trị hệ thống — NotaSys',
  description: 'Trung tâm quản trị cấu hình, mẫu hợp đồng và người dùng.',
};

export default function AdminPage() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.heading}>Quản trị hệ thống</h1>
          <p className={styles.subheading}>Cấu hình tổ chức, danh mục và mẫu hợp đồng</p>
        </div>
      </div>

      <div className={styles.grid}>
        <Link href="/admin/templates" style={{ textDecoration: 'none' }}>
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>📄 Mẫu hợp đồng & Lời chứng</h2>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
              Quản lý mẫu hợp đồng, các phiên bản phát hành, lời chứng mẫu và cấu hình checklist
              giấy tờ.
            </p>
          </div>
        </Link>

        <div className={styles.card}>
          <h2 className={styles.cardTitle}>👥 Người dùng & Phân quyền</h2>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
            Quản lý tài khoản công chứng viên, chuyên viên, vai trò và phân quyền RLS.
          </p>
        </div>

        <div className={styles.card}>
          <h2 className={styles.cardTitle}>🔢 Cấu hình cấp số</h2>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
            Cấu hình quy tắc nhảy số công chứng, số chứng thực và số bản sao.
          </p>
        </div>
      </div>
    </div>
  );
}
