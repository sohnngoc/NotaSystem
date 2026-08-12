import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Danh mục' };

export default function AdminMasterDataPage() {
  return (
    <div>
      <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 600, marginBottom: '1rem' }}>
        Danh mục
      </h1>
      <div
        style={{
          padding: '2rem',
          background: 'var(--color-surface)',
          border: '1px dashed var(--color-border)',
          borderRadius: 'var(--radius-lg)',
          textAlign: 'center',
          color: 'var(--color-text-muted)',
        }}
      >
        <p>
          Module: <strong>AdminMasterData</strong> — triển khai sau P0-S2.
        </p>
        <p style={{ marginTop: '0.5rem', fontSize: 'var(--text-xs)' }}>
          (Implementation pending: AdminMasterData)
        </p>
      </div>
    </div>
  );
}
