import type { Metadata } from 'next';
import {
  getContractTypes,
  getContractTemplates,
  getWitnessClauseTemplates,
  getDocumentRequirements,
} from '@/features/templates';
import styles from '../admin.module.css';

export const metadata: Metadata = { title: 'Mẫu hợp đồng & Lời chứng — Admin' };

export default async function AdminTemplatesPage() {
  const [types, templates, clauses, requirements] = await Promise.all([
    getContractTypes(),
    getContractTemplates(),
    getWitnessClauseTemplates(),
    getDocumentRequirements(),
  ]);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.heading}>Mẫu hợp đồng & Lời chứng</h1>
          <p className={styles.subheading}>Quản lý mẫu hợp đồng, lời chứng và danh mục hồ sơ</p>
        </div>
      </div>

      <div className={styles.grid}>
        {/* Contract Types */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Loại hợp đồng ({types.length})</h2>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Tên loại hợp đồng</th>
                  <th>Mã</th>
                  <th>Xác thực</th>
                </tr>
              </thead>
              <tbody>
                {types.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.name}</strong>
                    </td>
                    <td>
                      <code>{t.code}</code>
                    </td>
                    <td>{t.isVerified ? 'Đã duyệt' : 'Dự thảo'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Contract Templates */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Mẫu hợp đồng ({templates.length})</h2>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Tên mẫu</th>
                  <th>Mã</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {templates.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.name}</strong>
                    </td>
                    <td>
                      <code>{t.code}</code>
                    </td>
                    <td>{t.isActive !== false ? 'Đang hoạt động' : 'Tạm ẩn'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Witness Clause Templates */}
        <div className={styles.card} style={{ gridColumn: 'span 2' }}>
          <h2 className={styles.cardTitle}>Lời chứng mẫu ({clauses.length})</h2>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Tên lời chứng</th>
                  <th>Mã</th>
                  <th>Phiên bản</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {clauses.map((w) => (
                  <tr key={w.id}>
                    <td>
                      <strong>{w.name}</strong>
                    </td>
                    <td>
                      <code>{w.code}</code>
                    </td>
                    <td>v{w.version}</td>
                    <td>{w.isActive ? 'Đang áp dụng' : 'Tạm dừng'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Document Requirements */}
      <div className={styles.card} style={{ marginTop: '1.5rem' }}>
        <h2 className={styles.cardTitle}>Cấu hình danh mục giấy tờ (Checklist)</h2>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Thứ tự</th>
                <th>Tên giấy tờ / Yêu cầu</th>
                <th>Mô tả</th>
                <th>Bắt buộc</th>
              </tr>
            </thead>
            <tbody>
              {requirements.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--color-text-muted)' }}>
                    Chưa có cấu hình giấy tờ mẫu trong hệ thống.
                  </td>
                </tr>
              ) : (
                requirements.map((r) => (
                  <tr key={r.id}>
                    <td>{r.sortOrder}</td>
                    <td>
                      <strong>{r.name}</strong>
                    </td>
                    <td>{r.description ?? '—'}</td>
                    <td>{r.isRequired ? 'Bắt buộc' : 'Tùy chọn'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
