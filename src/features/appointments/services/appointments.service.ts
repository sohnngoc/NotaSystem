import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { TablesInsert, TablesUpdate } from '@/types/database';
import type { AppointmentItem, AppointmentStatus, CreateAppointmentInput } from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SB = any;

interface AppointmentRow {
  id: string;
  customer_name: string | null;
  customer_phone: string | null;
  customer_id: string | null;
  service_type_id: string | null;
  scheduled_at: string;
  status: string;
  note: string | null;
  dossier_id: string | null;
  branch_id: string | null;
  service_types: { name: string } | null;
}

export async function getAppointments(filters?: {
  status?: AppointmentStatus;
  fromDate?: string;
  toDate?: string;
}): Promise<AppointmentItem[]> {
  const supabase = await createClient();

  let query = supabase
    .from('appointments')
    .select(
      `
      id, customer_name, customer_phone, customer_id, service_type_id,
      scheduled_at, status, note, dossier_id, branch_id,
      service_types ( name )
      `
    )
    .order('scheduled_at', { ascending: true });

  if (filters?.status) {
    query = query.eq('status', filters.status);
  }
  if (filters?.fromDate) {
    query = query.gte('scheduled_at', filters.fromDate);
  }
  if (filters?.toDate) {
    query = query.lte('scheduled_at', filters.toDate);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  return (data as unknown as AppointmentRow[]).map((r) => ({
    id: r.id,
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    customerId: r.customer_id,
    serviceTypeId: r.service_type_id,
    serviceTypeName: r.service_types?.name ?? null,
    scheduledAt: r.scheduled_at,
    status: r.status as AppointmentStatus,
    note: r.note,
    dossierId: r.dossier_id,
    branchId: r.branch_id,
  }));
}

export async function createAppointment(
  input: CreateAppointmentInput
): Promise<{ ok: true; appointmentId: string } | { ok: false; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Không xác thực được người dùng.' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('organization_id, branch_id')
    .eq('id', user.id)
    .single();

  const orgId = (profile as unknown as { organization_id: string } | null)?.organization_id;
  if (!orgId) return { ok: false, message: 'Không tìm thấy tổ chức.' };

  const insertData: TablesInsert<'appointments'> = {
    organization_id: orgId,
    branch_id: input.branchId ?? (profile as unknown as { branch_id?: string })?.branch_id ?? null,
    customer_name: input.customerName,
    customer_phone: input.customerPhone ?? null,
    customer_id: input.customerId ?? null,
    service_type_id: input.serviceTypeId ?? null,
    scheduled_at: input.scheduledAt,
    status: 'SCHEDULED',
    note: input.note ?? null,
    created_by: user.id,
  };

  const { data: appt, error } = await (supabase as SB)
    .from('appointments')
    .insert(insertData)
    .select('id')
    .single();

  if (error || !appt) return { ok: false, message: error?.message ?? 'Không thể tạo lịch hẹn.' };
  return { ok: true, appointmentId: (appt as { id: string }).id };
}

export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient();
  const updateData: TablesUpdate<'appointments'> = { status };

  const { error } = await (supabase as SB).from('appointments').update(updateData).eq('id', id);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}
