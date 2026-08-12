'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Sidebar.module.css';

/**
 * Navigation sidebar with active state highlighting.
 */

type NavItem = {
  href: string;
  label: string;
  icon: string;
  group: string;
  active: boolean;
};

const NAV_ITEMS: NavItem[] = [
  // Operations — Phase 1 & 2
  { href: '/', label: 'Tổng quan', icon: '⊞', group: 'Nghiệp vụ', active: true },
  { href: '/intake', label: 'Tiếp nhận', icon: '📥', group: 'Nghiệp vụ', active: true },
  { href: '/appointments', label: 'Lịch hẹn', icon: '📅', group: 'Nghiệp vụ', active: true },
  { href: '/dossiers', label: 'Hồ sơ công chứng', icon: '📁', group: 'Nghiệp vụ', active: true },
  { href: '/fast-services', label: 'Dịch vụ nhanh', icon: '⚡', group: 'Nghiệp vụ', active: true },
  { href: '/customers', label: 'Khách hàng', icon: '👤', group: 'Nghiệp vụ', active: true },
  { href: '/assets', label: 'Tài sản', icon: '🏠', group: 'Nghiệp vụ', active: true },

  // Finance — Phase 2
  { href: '/payments', label: 'Thu chi', icon: '💰', group: 'Tài chính', active: true },

  // Archive — Phase 2
  { href: '/archive', label: 'Lưu trữ', icon: '📦', group: 'Lưu trữ', active: true },

  // Reports — Phase 3
  { href: '/reports', label: 'Báo cáo', icon: '📊', group: 'Báo cáo', active: false },

  // Admin
  { href: '/admin', label: 'Quản trị', icon: '⚙', group: 'Quản trị', active: true },
];

export default function Sidebar() {
  const pathname = usePathname();

  const groups = NAV_ITEMS.reduce<Record<string, NavItem[]>>((acc, item) => {
    const key = item.group;
    if (!acc[key]) acc[key] = [];
    acc[key]!.push(item);
    return acc;
  }, {});

  function isActive(href: string) {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  }

  return (
    <nav className={styles.sidebar} aria-label="Điều hướng chính">
      {/* Brand */}
      <div className={styles.brand}>
        <Link href="/" className={styles.brandLink}>
          <span className={styles.brandMark}>N</span>
          <span className={styles.brandName}>NotaSys</span>
        </Link>
      </div>

      {/* Nav groups */}
      <div className={styles.navList}>
        {Object.entries(groups).map(([group, items]) => (
          <div key={group} className={styles.navGroup}>
            <span className={styles.groupLabel}>{group}</span>
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.active ? item.href : '#'}
                className={`${styles.navItem} ${isActive(item.href) && item.active ? styles.navItemActive : ''} ${!item.active ? styles.navItemInactive : ''}`}
                aria-current={isActive(item.href) && item.active ? 'page' : undefined}
                aria-disabled={!item.active}
              >
                <span className={styles.navIcon}>{item.icon}</span>
                <span>{item.label}</span>
                {!item.active && (
                  <span className={styles.comingSoon} aria-label="Sắp ra mắt">
                    Soon
                  </span>
                )}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
}
