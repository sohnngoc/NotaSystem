/**
 * Domain type aliases over the generated Database type.
 *
 * These provide ergonomic named types for business entities WITHOUT
 * defining business-specific logic or status enums here.
 *
 * Business-domain status enums live in their respective feature modules:
 *   src/features/dossiers/types.ts  — DossierStatus, FastServiceStatus
 *   src/features/payments/types.ts  — PaymentStatus, PaymentMethod
 *   src/features/archive/types.ts   — ArchiveStatus
 *   src/features/numbering/types.ts — NumberResetRule
 *
 * This file exists only to provide convenience re-exports of generated
 * Database row types. After P0-S2 generates src/types/database.ts,
 * add the appropriate type aliases below.
 *
 * P0-S1 Status: skeleton only — populated after P0-S2 schema generation.
 */

// ─── Value objects ────────────────────────────────────────────────────────────

/** Money value — always VND, always 2-decimal-place numeric */
export type Money = {
  amount: number;
  currency: 'VND';
};

/** Date range for report filters and period closings */
export type DateRange = {
  from: Date;
  to: Date;
};

/** Normalized Vietnamese search string (diacritics stripped) */
export type SearchNormalized = string;

// ─── Database row types (populated after P0-S2) ───────────────────────────────
// Example after generation:
// export type Organization = Tables<'organizations'>['Row'];
// export type Branch = Tables<'branches'>['Row'];
// export type Profile = Tables<'profiles'>['Row'];
// etc.
