import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { FastServiceListFilters, FastServiceListItem } from '../types';
import type { DossierStatus } from '@/features/workflow/types';

interface FastServiceRow {
  id: string;
  dossier_code: string;
  status: string;
  current_step_code: string | null;
  next_action: string | null;
  received_at: string;
  due_at: string | null;
  issued_at: string | null;
  completed_at: string | null;
  service_types: { code: string; name: string; is_fast_service: boolean } | null;
  dossier_parties: Array<{
    sort_order: number;
    customers: { full_name: string; phone: string | null } | null;
  }>;
}

export async function getFastServiceTransactions(
  filters: FastServiceListFilters = {}
): Promise<{ items: FastServiceListItem[]; total: number }> {
  const supabase = await createClient();
  const page = filters.page ?? 1;
  const pageSize = Math.min(filters.pageSize ?? 20, 100);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('dossiers')
    .select(
      `
      id, dossier_code, status, current_step_code, next_action,
      received_at, due_at, issued_at, completed_at,
      service_types!inner ( code, name, is_fast_service ),
      dossier_parties ( sort_order, customers ( full_name, phone ) )
      `,
      { count: 'exact' }
    )
    .eq('service_types.is_fast_service', true)
    .order('received_at', { ascending: false })
    .range(from, to);

  if (filters.serviceCode) {
    query = query.eq('service_types.code', filters.serviceCode);
  }
  if (filters.status) {
    const statuses = Array.isArray(filters.status) ? filters.status : [filters.status];
    query = query.in('status', statuses);
  }
  if (filters.fromDate) query = query.gte('received_at', filters.fromDate);
  if (filters.toDate) query = query.lte('received_at', filters.toDate);
  if (filters.searchQuery) {
    query = query.ilike('dossier_code', `%${filters.searchQuery}%`);
  }

  const { data: rawData, count, error } = await query;
  if (error || !rawData) return { items: [], total: 0 };

  const data = rawData as unknown as FastServiceRow[];

  const items: FastServiceListItem[] = data.map((row) => {
    const parties = row.dossier_parties ?? [];
    const sorted = [...parties].sort((a, b) => a.sort_order - b.sort_order);
    const primaryCust = sorted[0]?.customers;

    return {
      id: row.id,
      dossierCode: row.dossier_code,
      serviceCode: row.service_types?.code ?? '',
      serviceTypeName: row.service_types?.name ?? '',
      status: row.status as DossierStatus,
      currentStepCode: row.current_step_code,
      nextAction: row.next_action,
      customerName: primaryCust?.full_name ?? null,
      customerPhone: primaryCust?.phone ?? null,
      receivedAt: row.received_at,
      dueAt: row.due_at,
      issuedAt: row.issued_at,
      completedAt: row.completed_at,
    };
  });

  return { items, total: count ?? 0 };
}
