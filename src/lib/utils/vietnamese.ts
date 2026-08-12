/**
 * Vietnamese diacritics normalization utilities.
 *
 * Used to generate the `search_normalized` column value for Customer and Asset
 * records, enabling diacritics-insensitive search.
 *
 * Per DOMAIN_MODEL.md §5: SearchNormalized is a Vietnamese diacritics-stripped string.
 * Per DATABASE_ARCHITECTURE.md §1: `unaccent` extension handles this at DB level for
 * indexed search. This client-side version is for UI-level filtering.
 */

/**
 * Normalizes a Vietnamese string by:
 * 1. Decomposing unicode characters (NFD)
 * 2. Removing diacritic marks (combining characters)
 * 3. Lowercasing
 * 4. Trimming extra whitespace
 *
 * Examples:
 *   "Nguyễn Văn An" → "nguyen van an"
 *   "Trần Thị Bích" → "tran thi bich"
 */
export function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove combining diacritical marks
    .replace(/đ/g, 'd') // Handle đ (does not decompose fully in NFD)
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' '); // Normalize internal whitespace
}

/**
 * Returns true if the normalized haystack includes the normalized needle.
 * Suitable for client-side filtering of Vietnamese text.
 */
export function vietnameseIncludes(haystack: string, needle: string): boolean {
  if (!needle) return true;
  return normalizeVietnamese(haystack).includes(normalizeVietnamese(needle));
}
