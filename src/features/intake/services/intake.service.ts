import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { Json, TablesInsert, TablesUpdate } from '@/types/database';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SB = any;

export interface AppointmentListItem {
  id: string;
  customerName: string | null;
  customerPhone: string | null;
  customerId: string | null;
  serviceTypeName: string | null;
  scheduledAt: string;
  status: string;
  note: string | null;
  dossierId: string | null;
}

export interface ServiceTypeOption {
  id: string;
  name: string;
  isFastService: boolean;
  code: string;
}

export interface BranchOption {
  id: string;
  name: string;
}

export interface ProfileOption {
  id: string;
  displayName: string;
  isActive: boolean;
}

interface AppointmentRow {
  id: string;
  customer_name: string | null;
  customer_phone: string | null;
  customer_id: string | null;
  scheduled_at: string;
  status: string;
  note: string | null;
  dossier_id: string | null;
  service_types: { name: string } | null;
}

/**
 * Get today's appointments for the intake page.
 */
export async function getTodaysAppointments(): Promise<AppointmentListItem[]> {
  const supabase = await createClient();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const { data, error } = await supabase
    .from('appointments')
    .select(
      `id, customer_name, customer_phone, customer_id, scheduled_at, status, note, dossier_id,
       service_types ( name )`
    )
    .gte('scheduled_at', todayStart.toISOString())
    .lte('scheduled_at', todayEnd.toISOString())
    .order('scheduled_at', { ascending: true });

  if (error || !data) return [];

  return (data as unknown as AppointmentRow[]).map((row) => ({
    id: row.id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerId: row.customer_id,
    serviceTypeName: row.service_types?.name ?? null,
    scheduledAt: row.scheduled_at,
    status: row.status,
    note: row.note,
    dossierId: row.dossier_id,
  }));
}

/**
 * Get active service types for the organization.
 */
export async function getServiceTypes(): Promise<ServiceTypeOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('service_types')
    .select('id, name, is_fast_service, code')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error || !data) return [];

  return (
    data as unknown as Array<{
      id: string;
      name: string;
      is_fast_service: boolean;
      code: string;
    }>
  ).map((st) => ({
    id: st.id,
    name: st.name,
    isFastService: st.is_fast_service,
    code: st.code,
  }));
}

/**
 * Get active branches.
 */
export async function getBranches(): Promise<BranchOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('branches')
    .select('id, name')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error || !data) return [];
  return (data as unknown as Array<{ id: string; name: string }>).map((b) => ({
    id: b.id,
    name: b.name,
  }));
}

/**
 * Get active staff profiles for assignment dropdowns.
 */
export async function getActiveProfiles(): Promise<ProfileOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, is_active')
    .eq('is_active', true)
    .order('display_name', { ascending: true });

  if (error || !data) return [];

  return (
    data as unknown as Array<{
      id: string;
      display_name: string | null;
      is_active: boolean;
    }>
  ).map((p) => ({
    id: p.id,
    displayName: p.display_name ?? p.id,
    isActive: p.is_active,
  }));
}

/**
 * Create a new dossier via rpc_create_dossier.
 * Used for both notary dossiers and fast service transactions.
 * The RPC's _dossier_data parameter is typed as Json in the generated types.
 */
export async function createDossier(input: {
  serviceTypeId: string;
  contractTypeId?: string;
  branchId?: string;
  receivedAt?: string;
  ownerId?: string;
}): Promise<{ ok: true; dossierId: string; dossierCode: string } | { ok: false; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, message: 'Không xác thực được người dùng.' };

  // _dossier_data is typed as Json in the generated Database types.
  const dossierData: Json = {
    service_type_id: input.serviceTypeId,
    contract_type_id: input.contractTypeId ?? null,
    branch_id: input.branchId ?? null,
    received_at: input.receivedAt ?? null,
    owner_id: input.ownerId ?? null,
  };

  const { data, error } = await (supabase as SB).rpc('rpc_create_dossier', {
    _dossier_data: dossierData,
    _actor_id: user.id,
  });

  if (error) {
    let msg = 'Không thể tạo hồ sơ.';
    if ((error as { message: string }).message.includes('P0002'))
      msg = 'Bạn không có quyền tạo hồ sơ.';
    if ((error as { message: string }).message.includes('P0020'))
      msg = 'Vui lòng chọn loại dịch vụ.';
    if ((error as { message: string }).message.includes('P0021'))
      msg = 'Loại dịch vụ không hợp lệ.';
    return { ok: false, message: msg };
  }

  const rows = (data as unknown[]) ?? [];
  const row = rows[0] as { dossier_id: string; dossier_code: string } | undefined;
  if (!row) return { ok: false, message: 'Không thể tạo hồ sơ.' };

  return { ok: true, dossierId: row.dossier_id, dossierCode: row.dossier_code };
}

/**
 * Attach a customer to a dossier as a party.
 */
export async function attachCustomerToDossier(input: {
  dossierId: string;
  customerId: string;
  partyRoleId: string;
  sortOrder?: number;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient();

  const insertData: TablesInsert<'dossier_parties'> = {
    dossier_id: input.dossierId,
    customer_id: input.customerId,
    party_role_id: input.partyRoleId,
    sort_order: input.sortOrder ?? 0,
    metadata: {} as Json,
  };

  const { error } = await (supabase as SB).from('dossier_parties').insert(insertData);

  if (error) {
    const e = error as { code?: string; message: string };
    if (e.code === '23505') {
      // Duplicate — customer already attached with this role
      return { ok: true }; // Idempotent
    }
    return { ok: false, message: e.message };
  }

  return { ok: true };
}

/**
 * Get party roles for the organization.
 */
export async function getPartyRoles(): Promise<{ id: string; name: string; code: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('party_roles')
    .select('id, name, code')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error || !data) return [];
  return (data as unknown as Array<{ id: string; name: string; code: string }>).map((r) => ({
    id: r.id,
    name: r.name,
    code: r.code,
  }));
}

/**
 * Check in an appointment: update status → CHECKED_IN.
 */
export async function checkInAppointment(
  appointmentId: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient();

  const updateData: TablesUpdate<'appointments'> = { status: 'CHECKED_IN' };

  const { error } = await (supabase as SB)
    .from('appointments')
    .update(updateData)
    .eq('id', appointmentId)
    .eq('status', 'SCHEDULED');

  if (error) return { ok: false, message: (error as { message: string }).message };
  return { ok: true };
}

/**
 * Link a dossier to an appointment after creation.
 */
export async function linkDossierToAppointment(
  appointmentId: string,
  dossierId: string
): Promise<void> {
  const supabase = await createClient();
  const updateData: TablesUpdate<'appointments'> = {
    dossier_id: dossierId,
    status: 'IN_PROGRESS',
  };
  await (supabase as SB).from('appointments').update(updateData).eq('id', appointmentId);
}
