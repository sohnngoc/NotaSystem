import GlobalSearchInput from './GlobalSearchInput';
import styles from './Topbar.module.css';

/**
 * Application topbar with Global Search entry.
 */
export default function Topbar() {
  return (
    <header className={styles.topbar} role="banner">
      <div className={styles.left}>
        <GlobalSearchInput />
      </div>

      <div className={styles.right}>
        {/* Branch selector */}
        <div className={styles.branchPlaceholder} title="Chọn chi nhánh">
          <span>Chi nhánh</span>
        </div>

        {/* User avatar */}
        <div className={styles.userPlaceholder} aria-label="Tài khoản người dùng">
          <span className={styles.avatarInitial}>U</span>
        </div>
      </div>
    </header>
  );
}
