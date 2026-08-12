'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  BOARD_GROUP_LABELS,
  getNextActionLabel,
  isOverdue,
  getBoardGroup,
} from '@/features/workflow/constants';
import type { DossierListItem } from '@/features/dossiers';
import type { DossierStatus, BoardGroup } from '@/features/workflow/types';
import styles from './dossiers.module.css';

interface Props {
  items: DossierListItem[];
  total: number;
  page: number;
  pageSize: number;
  initialView: 'list' | 'board';
  isFastService: boolean;
}

const BOARD_GROUP_ORDER: BoardGroup[] = [
  'NEW',
  'PROCESSING',
  'MISSING_DOCUMENTS',
  'READY',
  'SIGNING',
  'ISSUED',
  'ARCHIVING',
];

export function DossierListClient({
  items,
  total,
  page,
  pageSize,
  initialView,
  isFastService,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [view, setView] = useState<'list' | 'board'>(initialView);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');

  const totalPages = Math.ceil(total / pageSize);
  const activeItems = items.filter(
    (i) => !['COMPLETED', 'CANCELLED', 'ARCHIVED'].includes(i.status)
  );

  function updateSearch() {
    const params = new URLSearchParams(searchParams);
    if (searchQuery) params.set('q', searchQuery);
    else params.delete('q');
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`);
  }

  function setPage(p: number) {
    const params = new URLSearchParams(searchParams);
    params.set('page', p.toString());
    router.push(`${pathname}?${params.toString()}`);
  }

  function toggleView(v: 'list' | 'board') {
    const params = new URLSearchParams(searchParams);
    params.set('view', v);
    setView(v);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.heading}>{isFastService ? 'Dịch vụ nhanh' : 'Hồ sơ công chứng'}</h1>
          <p className={styles.subheading}>{total} hồ sơ</p>
        </div>
        <div className={styles.headerActions}>
          <Link href="/intake" className={styles.btnPrimary}>
            + Tạo hồ sơ mới
          </Link>
        </div>
      </div>

      {/* Toolbar */}
      <div className={styles.toolbar}>
        {/* Search */}
        <div className={styles.searchRow}>
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Tìm mã hồ sơ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateSearch();
            }}
            id="dossier-search"
            aria-label="Tìm kiếm hồ sơ"
          />
          <button className={styles.btnSearch} onClick={updateSearch}>
            Tìm
          </button>
        </div>

        {/* View toggle */}
        <div className={styles.viewToggle} role="group" aria-label="Chế độ xem">
          <button
            className={`${styles.viewBtn} ${view === 'list' ? styles.viewBtnActive : ''}`}
            onClick={() => toggleView('list')}
            aria-pressed={view === 'list'}
          >
            ☰ Danh sách
          </button>
          <button
            className={`${styles.viewBtn} ${view === 'board' ? styles.viewBtnActive : ''}`}
            onClick={() => toggleView('board')}
            aria-pressed={view === 'board'}
          >
            ⊞ Bảng
          </button>
        </div>
      </div>

      {/* Content */}
      {items.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📂</div>
          <p className={styles.emptyTitle}>Không có hồ sơ</p>
          <Link href="/intake" className={styles.btnPrimary}>
            Tạo hồ sơ đầu tiên
          </Link>
        </div>
      ) : view === 'list' ? (
        <>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Mã hồ sơ</th>
                  <th>Bên tham gia</th>
                  <th>Loại dịch vụ</th>
                  <th>Trạng thái</th>
                  <th>Bước tiếp theo</th>
                  <th>Phụ trách</th>
                  <th>Công chứng viên</th>
                  <th>Ngày tiếp nhận</th>
                  <th>Hạn xử lý</th>
                </tr>
              </thead>
              <tbody>
                {items.map((d) => {
                  const overdue = isOverdue(d.dueAt, d.status);
                  return (
                    <tr key={d.id} className={overdue ? styles.rowOverdue : ''}>
                      <td>
                        <Link href={`/dossiers/${d.id}`} className={styles.dossierCode}>
                          {d.dossierCode}
                        </Link>
                      </td>
                      <td className={styles.partyCell}>{d.primaryPartyName ?? '—'}</td>
                      <td>{d.serviceTypeName}</td>
                      <td>
                        <StatusBadge status={d.status as DossierStatus} size="sm" />
                      </td>
                      <td className={styles.nextActionCell}>{getNextActionLabel(d.nextAction)}</td>
                      <td>{d.ownerName ?? '—'}</td>
                      <td>{d.notaryName ?? '—'}</td>
                      <td>{new Date(d.receivedAt).toLocaleDateString('vi-VN')}</td>
                      <td>
                        {d.dueAt ? (
                          <span className={overdue ? styles.textDanger : ''}>
                            {new Date(d.dueAt).toLocaleDateString('vi-VN')}
                            {overdue && ' ⚠'}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className={styles.pagination}>
              <button
                className={styles.pageBtn}
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                ← Trước
              </button>
              <span className={styles.pageInfo}>
                Trang {page}/{totalPages}
              </span>
              <button
                className={styles.pageBtn}
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                Tiếp →
              </button>
            </div>
          )}
        </>
      ) : (
        /* Board view */
        <div className={styles.board}>
          {BOARD_GROUP_ORDER.map((group) => {
            const groupItems = activeItems.filter(
              (i) => getBoardGroup(i.status as DossierStatus) === group
            );
            return (
              <div key={group} className={styles.boardColumn}>
                <div className={styles.boardColumnHeader}>
                  <span className={styles.boardColumnTitle}>{BOARD_GROUP_LABELS[group]}</span>
                  <span className={styles.boardColumnCount}>{groupItems.length}</span>
                </div>
                <div className={styles.boardCards}>
                  {groupItems.length === 0 ? (
                    <div className={styles.boardEmpty}>Trống</div>
                  ) : (
                    groupItems.map((d) => {
                      const overdue = isOverdue(d.dueAt, d.status);
                      return (
                        <Link key={d.id} href={`/dossiers/${d.id}`} className={styles.boardCard}>
                          <div className={styles.boardCardTop}>
                            <span className={styles.boardCardCode}>{d.dossierCode}</span>
                            <StatusBadge status={d.status as DossierStatus} size="sm" />
                          </div>
                          {d.primaryPartyName && (
                            <div className={styles.boardCardParty}>{d.primaryPartyName}</div>
                          )}
                          <div className={styles.boardCardService}>{d.serviceTypeName}</div>
                          {d.nextAction && (
                            <div className={styles.boardCardAction}>
                              → {getNextActionLabel(d.nextAction)}
                            </div>
                          )}
                          <div className={styles.boardCardMeta}>
                            {d.ownerName && <span>👤 {d.ownerName}</span>}
                            {d.dueAt && (
                              <span className={overdue ? styles.textDanger : ''}>
                                📅 {new Date(d.dueAt).toLocaleDateString('vi-VN')}
                                {overdue && ' ⚠'}
                              </span>
                            )}
                            <span className={d.paymentStatus === 'PAID' ? styles.textSuccess : ''}>
                              {d.paymentStatus === 'PAID'
                                ? '✓ Đã TT'
                                : d.paymentStatus === 'PARTIAL'
                                  ? '⊘ Một phần'
                                  : '⊘ Chưa TT'}
                            </span>
                          </div>
                        </Link>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
