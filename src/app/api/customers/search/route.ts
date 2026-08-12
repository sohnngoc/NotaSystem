import { NextRequest, NextResponse } from 'next/server';
import { searchCustomers } from '@/features/customers';

/**
 * GET /api/customers/search?q=<query>
 * Returns matching customers for the search panel.
 * Protected by Supabase RLS (org isolation enforced server-side).
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim() ?? '';

  if (!q || q.length < 2) {
    return NextResponse.json({ customers: [] });
  }

  const customers = await searchCustomers(q, 20);
  return NextResponse.json({ customers });
}
