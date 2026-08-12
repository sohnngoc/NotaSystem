import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { searchCustomers } from '@/features/customers';
import { searchAssets } from '@/features/assets';

interface DossierSearchRow {
  id: string;
  dossier_code: string;
  status: string;
  received_at: string;
}

interface IssuedNumberRow {
  id: string;
  dossier_id: string;
  number_text: string;
  issued_at: string;
}

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim() ?? '';

  if (!q || q.length < 2) {
    return NextResponse.json({ dossiers: [], customers: [], assets: [], issuedNumbers: [] });
  }

  const supabase = await createClient();

  const [{ data: dossiersRaw }, customers, assets, { data: numbersRaw }] = await Promise.all([
    supabase
      .from('dossiers')
      .select('id, dossier_code, status, received_at')
      .ilike('dossier_code', `%${q}%`)
      .limit(10),
    searchCustomers(q, 10),
    searchAssets(q, undefined, 10),
    supabase
      .from('issued_numbers')
      .select('id, dossier_id, number_text, issued_at')
      .ilike('number_text', `%${q}%`)
      .limit(10),
  ]);

  const dossiers = ((dossiersRaw as unknown as DossierSearchRow[]) ?? []).map((d) => ({
    id: d.id,
    dossierCode: d.dossier_code,
    status: d.status,
    receivedAt: d.received_at,
  }));

  const issuedNumbers = ((numbersRaw as unknown as IssuedNumberRow[]) ?? []).map((n) => ({
    id: n.id,
    dossierId: n.dossier_id,
    numberText: n.number_text,
    issuedAt: n.issued_at,
  }));

  return NextResponse.json({
    dossiers,
    customers,
    assets,
    issuedNumbers,
  });
}
