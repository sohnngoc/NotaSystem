import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@/types/database';

/**
 * Creates a Supabase client for use in Client Components.
 *
 * This client uses the public anon key and is subject to RLS policies.
 * NEVER use the service-role key here.
 *
 * Per SYSTEM_ARCHITECTURE.md §6: Data Flow — Client Components use this client.
 */
export function createClient() {
  return createBrowserClient<Database>(
    process.env['NEXT_PUBLIC_SUPABASE_URL']!,
    process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY']!
  );
}
