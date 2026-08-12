import type { Metadata } from 'next';
import Sidebar from '@/components/layout/Sidebar';
import Topbar from '@/components/layout/Topbar';
import styles from './dashboard.module.css';

export const metadata: Metadata = {
  title: {
    template: '%s | NotaSys',
    default: 'NotaSys',
  },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <Sidebar />
      <div className={styles.main}>
        <Topbar />
        <main className={styles.content} id="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}
