import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAssetById, getAssetDossiers } from '@/features/assets';
import styles from '../../dossiers/[id]/workspace.module.css';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const asset = await getAssetById(id);
  if (!asset) return { title: 'Tài sản không tồn tại' };
  return {
    title: `${asset.name} — Tài sản`,
    description: `Chi tiết thông tin tài sản ${asset.name}`,
  };
}

export default async function AssetDetailPage({ params }: Props) {
  const { id } = await params;
  const [asset, dossierHistory] = await Promise.all([getAssetById(id), getAssetDossiers(id)]);

  if (!asset) notFound();

  return (
    <div className={styles.workspace}>
      {/* Breadcrumb */}
      <nav className={styles.breadcrumb} aria-label="Điều hướng">
        <Link href="/assets" className={styles.breadcrumbLink}>
          Tài sản
        </Link>
        <span className={styles.breadcrumbSep}>›</span>
        <span className={styles.breadcrumbCurrent}>{asset.name}</span>
      </nav>

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.dossierCodeRow}>
            <h1 className={styles.dossierCode}>
              {asset.assetType === 'LAND' ? '🏠 ' : asset.assetType === 'VEHICLE' ? '🚗 ' : '📦 '}
              {asset.name}
            </h1>
            <span className={styles.fastServiceBadge}>
              {asset.assetType === 'LAND'
                ? 'Thửa đất / Nhà ở'
                : asset.assetType === 'VEHICLE'
                  ? 'Phương tiện'
                  : 'Khác'}
            </span>
          </div>
        </div>
      </div>

      <div className={styles.layout}>
        {/* Main info */}
        <div className={styles.main}>
          <div className={styles.sidebarCard}>
            <h2 className={styles.sidebarCardTitle}>Chi tiết pháp lý tài sản</h2>
            {asset.landDetail && (
              <div className={styles.overviewGrid}>
                <div className={styles.infoField}>
                  <div className={styles.infoLabel}>Số Giấy chứng nhận</div>
                  <div className={`${styles.infoValue} ${styles.infoMono}`}>
                    {asset.landDetail.certificateNo ?? '—'}
                  </div>
                </div>
                <div className={styles.infoField}>
                  <div className={styles.infoLabel}>Thửa đất số</div>
                  <div className={styles.infoValue}>{asset.landDetail.parcelNo ?? '—'}</div>
                </div>
                <div className={styles.infoField}>
                  <div className={styles.infoLabel}>Tờ bản đồ số</div>
                  <div className={styles.infoValue}>{asset.landDetail.mapSheetNo ?? '—'}</div>
                </div>
                <div className={styles.infoField}>
                  <div className={styles.infoLabel}>Diện tích (m²)</div>
                  <div className={styles.infoValue}>{asset.landDetail.areaSqm ?? '—'}</div>
                </div>
                <div className={styles.infoField} style={{ gridColumn: 'span 2' }}>
                  <div className={styles.infoLabel}>Địa chỉ thửa đất</div>
                  <div className={styles.infoValue}>{asset.landDetail.address ?? '—'}</div>
                </div>
              </div>
            )}

            {asset.vehicleDetail && (
              <div className={styles.overviewGrid}>
                <div className={styles.infoField}>
                  <div className={styles.infoLabel}>Biển số xe</div>
                  <div className={`${styles.infoValue} ${styles.infoHighlight}`}>
                    {asset.vehicleDetail.licensePlate ?? '—'}
                  </div>
                </div>
                <div className={styles.infoField}>
                  <div className={styles.infoLabel}>Số khung (VIN)</div>
                  <div className={`${styles.infoValue} ${styles.infoMono}`}>
                    {asset.vehicleDetail.chassisNo ?? '—'}
                  </div>
                </div>
                <div className={styles.infoField}>
                  <div className={styles.infoLabel}>Số máy</div>
                  <div className={`${styles.infoValue} ${styles.infoMono}`}>
                    {asset.vehicleDetail.engineNo ?? '—'}
                  </div>
                </div>
                <div className={styles.infoField}>
                  <div className={styles.infoLabel}>Nhãn hiệu</div>
                  <div className={styles.infoValue}>{asset.vehicleDetail.brand ?? '—'}</div>
                </div>
              </div>
            )}
          </div>

          {/* Related dossiers */}
          <div className={styles.sidebarCard} style={{ marginTop: '1.5rem' }}>
            <h2 className={styles.sidebarCardTitle}>
              Hồ sơ công chứng sử dụng tài sản này ({dossierHistory.length})
            </h2>
            {dossierHistory.length === 0 ? (
              <p className={styles.blockerText}>Tài sản chưa gắn với hồ sơ nào.</p>
            ) : (
              <div className={styles.partiesList}>
                {dossierHistory.map((h) => (
                  <div key={h.dossierId} className={styles.partyCard}>
                    <div className={styles.partyInfo}>
                      <div className={styles.partyName}>
                        <Link href={`/dossiers/${h.dossierId}`} className={styles.breadcrumbLink}>
                          {h.dossierCode}
                        </Link>
                      </div>
                      {h.note && <div className={styles.partyRole}>Ghi chú: {h.note}</div>}
                      <div className={styles.partyMeta}>
                        Trạng thái: <strong>{h.status}</strong> · Ngày tiếp nhận:{' '}
                        {new Date(h.receivedAt).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
