import type { Metadata } from 'next';
import styles from './auth.module.css';

export const metadata: Metadata = {
  title: 'Đăng nhập',
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.container}>
      <div className={styles.panel}>
        <div className={styles.brand}>
          <span className={styles.brandName}>NotaSys</span>
          <span className={styles.brandTagline}>Hệ thống quản lý công chứng</span>
        </div>
        {children}
      </div>
    </div>
  );
}
