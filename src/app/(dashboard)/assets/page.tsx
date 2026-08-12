import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllAssets, type AssetType } from '@/features/assets';
import styles from '../dossiers/dossiers.module.css';

export const metadata: Metadata = {
  title: 'Tài sản — NotaSys',
  description: 'Quản lý tài sản (bất động sản, phương tiện, tài sản khác).',
};

interface PageProps {
  searchParams: Promise<{
    q?: string;
    type?: AssetType;
    page?: string;
  }>;
}

export default async function AssetsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = parseInt(params.page ?? '1', 10);

  const { items, total } = await getAllAssets({
    searchQuery: params.q || undefined,
    assetType: params.type || undefined,
    page,
    pageSize: 20,
  });

  const totalPages = Math.ceil(total / 20);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.heading}>Danh mục tài sản</h1>
          <p className={styles.subheading}>{total} tài sản trong hệ thống</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className={styles.toolbar}>
        <form className={styles.searchRow} method="get" action="/assets">
          <input
            type="search"
            name="q"
            className={styles.searchInput}
            placeholder="Tìm theo tên, số GCN, thửa đất, biển số xe..."
            defaultValue={params.q ?? ''}
            aria-label="Tìm kiếm tài sản"
          />
          <button type="submit" className={styles.btnSearch}>
            Tìm kiếm
          </button>
        </form>
      </div>

      {/* Table */}
      {items.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>🏠</div>
          <p className={styles.emptyTitle}>Không tìm thấy tài sản</p>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Tên tài sản</th>
                <th>Loại tài sản</th>
                <th>Thông tin định danh</th>
                <th>Địa chỉ / Chi tiết</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link
                      href={`/assets/${a.id}`}
                      className={styles.dossierCode}
                      style={{ fontWeight: 600 }}
                    >
                      {a.assetType === 'LAND' ? '🏠 ' : a.assetType === 'VEHICLE' ? '🚗 ' : '📦 '}
                      {a.name}
                    </Link>
                  </td>
                  <td>
                    <span className={styles.partyRole}>
                      {a.assetType === 'LAND'
                        ? 'Thửa đất / Nhà ở'
                        : a.assetType === 'VEHICLE'
                          ? 'Phương tiện'
                          : 'Tài sản khác'}
                    </span>
                  </td>
                  <td>
                    {a.landDetail ? (
                      <span>
                        GCN: <strong>{a.landDetail.certificateNo ?? '—'}</strong> · Thửa:{' '}
                        {a.landDetail.parcelNo ?? '—'} · Tờ: {a.landDetail.mapSheetNo ?? '—'}
                      </span>
                    ) : a.vehicleDetail ? (
                      <span>
                        Biển số: <strong>{a.vehicleDetail.licensePlate ?? '—'}</strong> · Khung:{' '}
                        {a.vehicleDetail.chassisNo ?? '—'}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className={styles.partyCell}>{a.landDetail?.address ?? '—'}</td>
                  <td>
                    <Link href={`/assets/${a.id}`} className={styles.btnSearch}>
                      Chi tiết
                    </Link>
                  </td>
                </tr>
              ))}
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
