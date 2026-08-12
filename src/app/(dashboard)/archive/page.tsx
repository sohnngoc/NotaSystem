import type { Metadata } from 'next';
import Link from 'next/link';
import { getArchiveSummary } from '@/features/archive';
import styles from '../dossiers/dossiers.module.css';

export const metadata: Metadata = {
  title: 'Lưu trữ hồ sơ — NotaSys',
  description: 'Quản lý trạng thái lưu trữ và số hóa hồ sơ công chứng.',
};

export default async function ArchivePage() {
  const summary = await getArchiveSummary();

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.heading}>Lưu trữ & Số hóa hồ sơ</h1>
          <p className={styles.subheading}>Theo dõi quy trình quét, lưu kho và đối soát hồ sơ</p>
        </div>
      </div>

      {/* Summary cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
        }}
      >
        <div
          style={{
            padding: '1.25rem',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
          }}
        >
          <div
            style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--color-text-muted)',
              fontWeight: 600,
            }}
          >
            Chưa quét (NOT_SCANNED)
          </div>
          <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, marginTop: '0.25rem' }}>
            {summary.notScanned}
          </div>
        </div>

        <div
          style={{
            padding: '1.25rem',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
          }}
        >
          <div
            style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--color-text-muted)',
              fontWeight: 600,
            }}
          >
            Đã quét (SCANNED)
          </div>
          <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, marginTop: '0.25rem' }}>
            {summary.scanned}
          </div>
        </div>

        <div
          style={{
            padding: '1.25rem',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
          }}
        >
          <div
            style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--color-text-muted)',
              fontWeight: 600,
            }}
          >
            Đã đính kèm (ATTACHED)
          </div>
          <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, marginTop: '0.25rem' }}>
            {summary.attached}
          </div>
        </div>

        <div
          style={{
            padding: '1.25rem',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
          }}
        >
          <div
            style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--color-text-muted)',
              fontWeight: 600,
            }}
          >
            Vào kho (STORED)
          </div>
          <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, marginTop: '0.25rem' }}>
            {summary.stored}
          </div>
        </div>

        <div
          style={{
            padding: '1.25rem',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
          }}
        >
          <div
            style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--color-text-muted)',
              fontWeight: 600,
            }}
          >
            Đã đối soát (VERIFIED)
          </div>
          <div
            style={{
              fontSize: 'var(--text-2xl)',
              fontWeight: 700,
              marginTop: '0.25rem',
              color: 'var(--color-success)',
            }}
          >
            {summary.verified}
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: '1.5rem',
          padding: '1.5rem',
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
        }}
      >
        <h2 style={{ fontSize: 'var(--text-base)', fontWeight: 600, marginBottom: '0.5rem' }}>
          Quản lý tập tin đính kèm & Nhật ký lưu trữ
        </h2>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
          Mỗi hồ sơ công chứng quản lý đính kèm file trong không gian làm việc chi tiết. Vui lòng
          truy cập danh sách hồ sơ để cập nhật file quét và nhật ký lưu trữ.
        </p>
        <div style={{ marginTop: '1rem' }}>
          <Link href="/dossiers" className={styles.btnPrimary}>
            Đến danh sách hồ sơ
          </Link>
        </div>
      </div>
    </div>
  );
}
