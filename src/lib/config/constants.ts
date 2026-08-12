/**
 * Application constants and environment configuration.
 *
 * All environment variable access is centralized here.
 * Throws explicit errors on startup if required vars are missing.
 *
 * Per DEPLOYMENT_ENVIRONMENTS.md §3.2 — environment variable inventory.
 */

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`[config] Required environment variable ${name} is not set`);
  }
  return value;
}

// ─── Supabase (public vars — safe to expose in browser) ───────────────────────

export const SUPABASE_URL = requireEnv('NEXT_PUBLIC_SUPABASE_URL');
export const SUPABASE_ANON_KEY = requireEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY');

// ─── Application ─────────────────────────────────────────────────────────────

export const APP_ENV = (process.env['NEXT_PUBLIC_APP_ENV'] ?? 'local') as
  'local' | 'staging' | 'production';

export const APP_URL = process.env['NEXT_PUBLIC_APP_URL'] ?? 'http://localhost:3000';

// ─── Pagination defaults ──────────────────────────────────────────────────────

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const;

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const AUTH = {
  LOGIN_PATH: '/login',
  DEFAULT_REDIRECT: '/',
} as const;

// ─── Storage bucket names ─────────────────────────────────────────────────────
// Per RLS_SECURITY_MODEL.md §6.1

export const STORAGE = {
  FILES_BUCKET: process.env['FILE_STORAGE_BUCKET'] ?? 'notasys-files-dev',
  REPORTS_BUCKET: process.env['REPORT_EXPORT_BUCKET'] ?? 'notasys-reports-dev',
  SIGNED_URL_TTL_SECONDS: 15 * 60, // 15 minutes per RLS_SECURITY_MODEL.md §6.2
} as const;

// ─── Feature flags (placeholder for Phase 3+ remote config) ──────────────────

export const FEATURES = {
  NOTIFICATIONS_ENABLED: false,
  MATERIALIZED_VIEWS_ENABLED: false,
} as const;
