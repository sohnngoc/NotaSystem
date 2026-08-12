import 'server-only';

import { createClient } from '@/lib/supabase/server';

interface FeeRow {
  id: string;
  dossier_id: string;
  notary_fee: number;
  remuneration_fee: number;
  total_fee: number;
  payment_status: string;
  created_at: string;
  dossiers: { dossier_code: string } | null;
}

export async function getPaymentsList(): Promise<
  Array<{
    id: string;
    dossierId: string;
    dossierCode: string;
    notaryFee: number;
    remunerationFee: number;
    totalFee: number;
    paymentStatus: string;
    createdAt: string;
  }>
> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('dossier_fee_summaries')
    .select(
      `
      id, dossier_id, notary_fee, remuneration_fee, total_fee, payment_status, created_at,
      dossiers!fk_dossier_fee_summaries_dossier ( dossier_code )
      `
    )
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  return (data as unknown as FeeRow[])
    .filter((f) => f.dossiers !== null)
    .map((f) => ({
      id: f.id,
      dossierId: f.dossier_id,
      dossierCode: f.dossiers!.dossier_code,
      notaryFee: f.notary_fee ?? 0,
      remunerationFee: f.remuneration_fee ?? 0,
      totalFee: f.total_fee ?? 0,
      paymentStatus: f.payment_status ?? 'UNPAID',
      createdAt: f.created_at,
    }));
}
