/**
 * Database type helpers.
 *
 * Because Supabase TypeScript codegen must be re-run against the live database
 * after each migration, query results for tables added in later migrations may
 * resolve to `never` in the generated types.
 *
 * These utilities provide type-safe escape hatches to cast Supabase query
 * results to concrete shapes when codegen hasn't yet been re-run.
 *
 * Usage:
 *   const { data } = await supabase.from('my_table').select('...');
 *   const rows = asList<MyRow>(data);
 *   const row = asRow<MyRow>(data);
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DbAny = any;

/**
 * Cast Supabase select() result (potentially `never[]`) to a typed array.
 * Also handles null from failed queries.
 */
export function asList<T>(data: DbAny): T[] {
  if (!data) return [];
  return data as T[];
}

/**
 * Cast Supabase select().single() result (potentially `never`) to a typed row.
 */
export function asRow<T>(data: DbAny): T | null {
  if (!data) return null;
  return data as T;
}

/**
 * Cast Supabase rpc() result to a typed array.
 */
export function asRpcList<T>(data: DbAny): T[] {
  if (!data) return [];
  return data as T[];
}
