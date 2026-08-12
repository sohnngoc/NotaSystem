import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllCustomers } from '@/features/customers';
import styles from '../dossiers/dossiers.module.css';

export const metadata: Metadata = {
  title: 'Khách hàng — NotaSys',
  description: 'Quản lý danh sách khách hàng và giấy tờ tùy thân.',
};

interface PageProps {
  searchParams: Promise<{
    q?: string;
    type?: 'INDIVIDUAL' | 'ORGANIZATION';
    page?: string;
  }>;
}

export default async function CustomersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = parseInt(params.page ?? '1', 10);

  const { items, total } = await getAllCustomers({
    searchQuery: params.q || undefined,
    customerType: params.type || undefined,
    page,
    pageSize: 20,
  });

  const totalPages = Math.ceil(total / 20);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.heading}>Danh mục khách hàng</h1>
          <p className={styles.subheading}>{total} khách hàng trong hệ thống</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className={styles.toolbar}>
        <form className={styles.searchRow} method="get" action="/customers">
          <input
            type="search"
            name="q"
            className={styles.searchInput}
            placeholder="Tìm theo tên, sđt, số CCCD/CMND..."
            defaultValue={params.q ?? ''}
            aria-label="Tìm kiếm khách hàng"
          />
          <button type="submit" className={styles.btnSearch}>
            Tìm kiếm
          </button>
        </form>
      </div>

      {/* Table */}
      {items.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>👤</div>
          <p className={styles.emptyTitle}>Không tìm thấy khách hàng</p>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Họ và tên / Tên tổ chức</th>
                <th>Phân loại</th>
                <th>Số điện thoại</th>
                <th>Giấy tờ chính</th>
                <th>Địa chỉ</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((c) => {
                const primaryDoc = c.documents.find((d) => d.isPrimary) ?? c.documents[0];
                return (
                  <tr key={c.id}>
                    <td>
                      <Link
                        href={`/customers/${c.id}`}
                        className={styles.dossierCode}
                        style={{ fontWeight: 600 }}
                      >
                        {c.fullName}
                      </Link>
                    </td>
                    <td>
                      <span className={styles.partyRole}>
                        {c.customerType === 'INDIVIDUAL' ? 'Cá nhân' : 'Tổ chức'}
                      </span>
                    </td>
                    <td>{c.phone ?? '—'}</td>
                    <td>
                      {primaryDoc ? (
                        <span>
                          {primaryDoc.documentType}: <strong>{primaryDoc.documentNo}</strong>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className={styles.partyCell}>{c.address ?? '—'}</td>
                    <td>
                      <Link href={`/customers/${c.id}`} className={styles.btnSearch}>
                        Chi tiết
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className={styles.pagination}>
          <span className={styles.pageInfo}>
            Trang {page}/{totalPages}
          </span>
        </div>
      )}
    </div>
  );
}
