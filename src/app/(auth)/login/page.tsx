import type { Metadata } from 'next';
import styles from './login.module.css';

export const metadata: Metadata = {
  title: 'Đăng nhập — NotaSys',
  description: 'Đăng nhập vào hệ thống quản lý công chứng NotaSys',
};

/**
 * Login page shell.
 *
 * P0-S1: Form UI is a placeholder.
 * P0-S2+: Implement Supabase Auth email/password sign-in.
 *
 * Authentication is handled by middleware.ts which redirects
 * unauthenticated users to this page.
 */
export default function LoginPage() {
  return (
    <div className={styles.form}>
      <h1 className={styles.title}>Đăng nhập</h1>
      <p className={styles.subtitle}>Nhập thông tin tài khoản để truy cập hệ thống</p>

      {/* Form implementation — P0-S2 */}
      <div className={styles.placeholder}>
        <p>Tính năng đăng nhập sẽ được triển khai ở P0-S2.</p>
        <p
          style={{
            marginTop: '0.5rem',
            fontSize: 'var(--text-xs)',
            color: 'var(--color-text-muted)',
          }}
        >
          (Login feature — implementation pending P0-S2)
        </p>
      </div>
    </div>
  );
}
