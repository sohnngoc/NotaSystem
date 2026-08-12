/**
 * ⚠️  SERVER-ONLY MODULE ⚠️
 *
 * This import will throw a build error if this module is ever imported
 * in a Client Component or client bundle. This is intentional.
 *
 * Per RLS_SECURITY_MODEL.md §7.1:
 * - The service role key BYPASSES ALL RLS policies.
 * - It must NEVER appear in browser code.
 * - It must NEVER be in a NEXT_PUBLIC_* environment variable.
 *
 * Permitted uses:
 *  - Server-side API Route Handlers requiring elevated access
 *  - Migration scripts (via scripts/)
 *  - Seed scripts (via scripts/)
 *  - System-level operations (e.g., audit log reads by admin)
 */
import 'server-only';

import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

/**
 * Creates a Supabase admin client using the service role key.
 * This client bypasses all RLS policies.
 *
 * Every use must be audited and justified in code comments.
 */
export function createAdminClient() {
  const supabaseUrl = process.env['NEXT_PUBLIC_SUPABASE_URL'];
  const serviceRoleKey = process.env['SUPABASE_SERVICE_ROLE_KEY'];

  if (!supabaseUrl) {
    throw new Error('[admin] NEXT_PUBLIC_SUPABASE_URL is not set');
  }
  if (!serviceRoleKey) {
    throw new Error('[admin] SUPABASE_SERVICE_ROLE_KEY is not set');
  }

  return createSupabaseClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      // Disable session persistence — admin client is stateless by design
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
