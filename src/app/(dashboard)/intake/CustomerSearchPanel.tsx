'use client';

import { useState, useCallback } from 'react';
import styles from './intake.module.css';

interface Props {
  onSelect: (customerId: string, customerName: string) => void;
}

interface SearchResult {
  id: string;
  fullName: string;
  phone: string | null;
  dateOfBirth: string | null;
  customerType: string;
  documents: { documentType: string; documentNo: string; isPrimary: boolean }[];
}

export function CustomerSearchPanel({ onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = useCallback(async () => {
    if (!query.trim() || query.trim().length < 2) return;
    setIsLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`/api/customers/search?q=${encodeURIComponent(query.trim())}`);
      if (res.ok) {
        const data = (await res.json()) as { customers: SearchResult[] };
        setResults(data.customers ?? []);
      }
    } finally {
      setIsLoading(false);
    }
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void handleSearch();
    }
  };

  return (
    <div className={styles.customerSearch}>
      <div className={styles.searchRow}>
        <input
          type="search"
          className={styles.input}
          placeholder="Tìm theo tên, số điện thoại, CCCD/CMND..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Tìm kiếm khách hàng"
          id="customer-search-input"
        />
        <button
          type="button"
          className={styles.btnSearch}
          onClick={() => void handleSearch()}
          disabled={isLoading}
          aria-label="Tìm kiếm"
        >
          {isLoading ? '…' : '🔍'}
        </button>
      </div>

      {searched && !isLoading && results.length === 0 && (
        <p className={styles.searchEmpty}>Không tìm thấy khách hàng. Vui lòng tạo mới.</p>
      )}

      {results.length > 0 && (
        <ul className={styles.searchResults} role="listbox">
          {results.map((r) => {
            const primaryDoc = r.documents.find((d) => d.isPrimary) ?? r.documents[0];
            return (
              <li key={r.id} role="option" aria-selected="false">
                <button
                  type="button"
                  className={styles.searchResultItem}
                  onClick={() => {
                    onSelect(r.id, r.fullName);
                    setResults([]);
                    setQuery('');
                    setSearched(false);
                  }}
                >
                  <div className={styles.searchResultName}>{r.fullName}</div>
                  <div className={styles.searchResultMeta}>
                    {r.phone && <span>{r.phone}</span>}
                    {primaryDoc && (
                      <span>
                        {primaryDoc.documentType}: {primaryDoc.documentNo}
                      </span>
                    )}
                    {r.dateOfBirth && (
                      <span>Sinh: {new Date(r.dateOfBirth).toLocaleDateString('vi-VN')}</span>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
