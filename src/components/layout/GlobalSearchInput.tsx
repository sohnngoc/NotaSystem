'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import styles from './Topbar.module.css';

interface GlobalSearchResults {
  dossiers: Array<{ id: string; dossierCode: string; status: string; receivedAt: string }>;
  customers: Array<{ id: string; fullName: string; phone: string | null; customerType: string }>;
  assets: Array<{ id: string; name: string; assetType: string }>;
  issuedNumbers: Array<{ id: string; dossierId: string; numberText: string; issuedAt: string }>;
}

export default function GlobalSearchInput() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GlobalSearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults(null);
      setOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search/global?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data);
          setOpen(true);
        }
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const totalResults = results
    ? results.dossiers.length +
      results.customers.length +
      results.assets.length +
      results.issuedNumbers.length
    : 0;

  return (
    <div className={styles.searchContainer} ref={dropdownRef}>
      <input
        type="search"
        className={styles.searchInput}
        placeholder="Tìm kiếm nhanh (hồ sơ, khách hàng, số CC, tài sản)..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => query.trim().length >= 2 && setOpen(true)}
        aria-label="Tìm kiếm toàn hệ thống"
      />
      {loading && <span className={styles.searchSpinner}>⏳</span>}

      {open && results && (
        <div className={styles.searchDropdown}>
          {totalResults === 0 ? (
            <div className={styles.noResults}>Không tìm thấy kết quả phù hợp</div>
          ) : (
            <>
              {results.dossiers.length > 0 && (
                <div className={styles.resultGroup}>
                  <div className={styles.groupHeader}>📁 Hồ sơ công chứng</div>
                  {results.dossiers.map((d) => (
                    <Link
                      key={d.id}
                      href={`/dossiers/${d.id}`}
                      className={styles.resultItem}
                      onClick={() => setOpen(false)}
                    >
                      <span className={styles.itemTitle}>{d.dossierCode}</span>
                      <span className={styles.itemMeta}>{d.status}</span>
                    </Link>
                  ))}
                </div>
              )}

              {results.customers.length > 0 && (
                <div className={styles.resultGroup}>
                  <div className={styles.groupHeader}>👤 Khách hàng</div>
                  {results.customers.map((c) => (
                    <Link
                      key={c.id}
                      href={`/customers/${c.id}`}
                      className={styles.resultItem}
                      onClick={() => setOpen(false)}
                    >
                      <span className={styles.itemTitle}>{c.fullName}</span>
                      <span className={styles.itemMeta}>{c.phone ?? c.customerType}</span>
                    </Link>
                  ))}
                </div>
              )}

              {results.assets.length > 0 && (
                <div className={styles.resultGroup}>
                  <div className={styles.groupHeader}>🏠 / 🚗 Tài sản</div>
                  {results.assets.map((a) => (
                    <Link
                      key={a.id}
                      href={`/assets/${a.id}`}
                      className={styles.resultItem}
                      onClick={() => setOpen(false)}
                    >
                      <span className={styles.itemTitle}>{a.name}</span>
                      <span className={styles.itemMeta}>{a.assetType}</span>
                    </Link>
                  ))}
                </div>
              )}

              {results.issuedNumbers.length > 0 && (
                <div className={styles.resultGroup}>
                  <div className={styles.groupHeader}>📜 Số công chứng</div>
                  {results.issuedNumbers.map((n) => (
                    <Link
                      key={n.id}
                      href={`/dossiers/${n.dossierId}`}
                      className={styles.resultItem}
                      onClick={() => setOpen(false)}
                    >
                      <span className={styles.itemTitle}>Số: {n.numberText}</span>
                      <span className={styles.itemMeta}>
                        {new Date(n.issuedAt).toLocaleDateString('vi-VN')}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
