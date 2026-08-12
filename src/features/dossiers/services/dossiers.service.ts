import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { Json, TablesInsert, TablesUpdate } from '@/types/database';
import type { DossierStatus } from '@/features/workflow/types';
import { getDossierAssets, type DossierAssetItem } from '@/features/assets';

// ─── List/filter types ────────────────────────────────────────────────────────

export interface DossierListFilters {
  status?: DossierStatus | DossierStatus[];
  isFastService?: boolean;
  ownerId?: string;
  notaryId?: string;
  branchId?: string;
  searchQuery?: string;
  fromDate?: string;
  toDate?: string;
  overdue?: boolean;
  page?: number;
  pageSize?: number;
}

export interface DossierListItem {
  id: string;
  dossierCode: string;
  status: DossierStatus;
  currentStepCode: string | null;
  nextAction: string | null;
  serviceTypeName: string;
  isFastService: boolean;
  contractTypeName: string | null;
  ownerName: string | null;
  ownerId: string | null;
  notaryName: string | null;
  notaryId: string | null;
  receivedAt: string;
  dueAt: string | null;
  issuedAt: string | null;
  completedAt: string | null;
  paymentStatus: string;
  archiveStatus: string;
  primaryPartyName: string | null;
}

export interface DossierDetail extends DossierListItem {
  reportNote: string | null;
  parties: DossierParty[];
  assets: DossierAssetItem[];
  checklist: ChecklistItem[];
  tasks: DossierTaskItem[];
  stepHistory: StepHistoryItem[];
  issuedNumbers: IssuedNumberItem[];
  branchName: string | null;
  branchId: string | null;
}

export interface DossierParty {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string | null;
  customerType: string;
  partyRoleId: string;
  partyRoleName: string;
  sortOrder: number;
  primaryDocument: { documentType: string; documentNo: string } | null;
}

export interface ChecklistItem {
  id: string;
  requirementId: string;
  requirementName: string;
  requirementDescription: string | null;
  isRequired: boolean;
  received: boolean;
  verified: boolean;
  note: string | null;
  receivedAt: string | null;
  verifiedAt: string | null;
  verifiedByName: string | null;
}

export interface DossierTaskItem {
  id: string;
  title: string;
  description: string | null;
  ownerId: string | null;
  ownerName: string | null;
  dueAt: string | null;
  status: string;
  completedAt: string | null;
  isWorkflowTask: boolean;
  createdAt: string;
}

export interface StepHistoryItem {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  actorName: string | null;
  reason: string | null;
  createdAt: string;
}

export interface IssuedNumberItem {
  id: string;
  numberText: string;
  numericValue: number;
  sequenceCode: string;
  status: string;
  issuedAt: string;
}

// ─── Private narrow row types for DB query results ────────────────────────────
// These are used to narrow `as unknown as T[]` casts on complex join results.
// Note: Supabase TypeScript SDK v2 collapses complex join types to `never` for
// mutations when the Database type is large. The pattern we use:
//   - For SELECTs: `data as unknown as RowType[]` (narrow shape cast)
//   - For mutations: type the data variable with TablesInsert/Update<'T'>,
//     use (supabase as any) only on the builder call (complexity limit workaround)
//     See: https://github.com/supabase/supabase/issues/21335

interface DossierListRow {
  id: string;
  dossier_code: string;
  status: string;
  current_step_code: string | null;
  next_action: string | null;
  owner_id: string | null;
  notary_id: string | null;
  received_at: string;
  due_at: string | null;
  issued_at: string | null;
  completed_at: string | null;
  payment_status: string;
  archive_status: string;
  service_types: { name: string; is_fast_service: boolean } | null;
  contract_types: { name: string } | null;
  dossier_parties: Array<{
    sort_order: number;
    customers: { full_name: string } | null;
  }>;
}

interface DossierDetailRow {
  id: string;
  dossier_code: string;
  status: string;
  current_step_code: string | null;
  next_action: string | null;
  report_note: string | null;
  owner_id: string | null;
  notary_id: string | null;
  branch_id: string | null;
  received_at: string;
  due_at: string | null;
  issued_at: string | null;
  completed_at: string | null;
  payment_status: string;
  archive_status: string;
  service_types: { name: string; is_fast_service: boolean } | null;
  contract_types: { name: string } | null;
  branches: { name: string } | null;
}

interface ProfileRow {
  id: string;
  display_name: string | null;
}

interface DossierPartyRow {
  id: string;
  customer_id: string;
  sort_order: number;
  party_role_id: string;
  customers: {
    full_name: string;
    phone: string | null;
    customer_type: string;
    customer_documents: Array<{
      document_type: string;
      document_no: string;
      is_primary: boolean;
    }>;
  } | null;
  party_roles: { name: string } | null;
}

interface ChecklistRow {
  id: string;
  requirement_id: string;
  received: boolean;
  verified: boolean;
  note: string | null;
  received_at: string | null;
  verified_at: string | null;
  verified_by: string | null;
  document_requirements: {
    name: string;
    description: string | null;
    is_required: boolean;
  } | null;
}

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  owner_id: string | null;
  due_at: string | null;
  status: string;
  completed_at: string | null;
  created_by: string | null;
  created_at: string;
}

interface StepHistoryRow {
  id: string;
  from_status: string | null;
  to_status: string;
  reason: string | null;
  created_at: string;
  actor_id: string | null;
}

interface IssuedNumberRow {
  id: string;
  number_text: string;
  numeric_value: number;
  status: string;
  issued_at: string;
  sequence_id: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SB = any;

// ─── Dossier list ─────────────────────────────────────────────────────────────

export async function getDossiers(filters: DossierListFilters = {}): Promise<{
  items: DossierListItem[];
  total: number;
}> {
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
      owner_id, notary_id, received_at, due_at, issued_at, completed_at,
      payment_status, archive_status,
      service_types ( name, is_fast_service ),
      contract_types ( name ),
      dossier_parties ( sort_order, customers ( full_name ) )
      `,
      { count: 'exact' }
    )
    .order('received_at', { ascending: false })
    .range(from, to);

  if (filters.isFastService !== undefined) {
    query = query.eq('service_types.is_fast_service', filters.isFastService);
  }
  if (filters.status) {
    const statuses = Array.isArray(filters.status) ? filters.status : [filters.status];
    query = query.in('status', statuses);
  }
  if (filters.ownerId) query = query.eq('owner_id', filters.ownerId);
  if (filters.notaryId) query = query.eq('notary_id', filters.notaryId);
  if (filters.branchId) query = query.eq('branch_id', filters.branchId);
  if (filters.fromDate) query = query.gte('received_at', filters.fromDate);
  if (filters.toDate) query = query.lte('received_at', filters.toDate);
  if (filters.overdue) {
    query = query
      .not('due_at', 'is', null)
      .lt('due_at', new Date().toISOString())
      .not('status', 'in', '("COMPLETED","CANCELLED","ARCHIVED")');
  }
  if (filters.searchQuery) {
    query = query.ilike('dossier_code', `%${filters.searchQuery}%`);
  }

  const { data: rawData, count, error } = await query;
  if (error || !rawData) return { items: [], total: 0 };

  const data = rawData as unknown as DossierListRow[];

  // Batch-resolve owner/notary display names
  const ownerIds = [...new Set(data.map((r) => r.owner_id).filter(Boolean))] as string[];
  const notaryIds = [...new Set(data.map((r) => r.notary_id).filter(Boolean))] as string[];
  const profileIds = [...new Set([...ownerIds, ...notaryIds])];

  let profileMap: Record<string, string> = {};
  if (profileIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', profileIds);
    profileMap = Object.fromEntries(
      (profiles as unknown as ProfileRow[]).map((p) => [p.id, p.display_name ?? ''])
    );
  }

  const items: DossierListItem[] = data.map((row) => {
    const parties = row.dossier_parties ?? [];
    const sortedParties = [...parties].sort((a, b) => a.sort_order - b.sort_order);
    const primaryPartyName = sortedParties[0]?.customers?.full_name ?? null;

    return {
      id: row.id,
      dossierCode: row.dossier_code,
      status: row.status as DossierStatus,
      currentStepCode: row.current_step_code,
      nextAction: row.next_action,
      serviceTypeName: row.service_types?.name ?? '',
      isFastService: row.service_types?.is_fast_service ?? false,
      contractTypeName: row.contract_types?.name ?? null,
      ownerName: row.owner_id ? (profileMap[row.owner_id] ?? null) : null,
      ownerId: row.owner_id,
      notaryName: row.notary_id ? (profileMap[row.notary_id] ?? null) : null,
      notaryId: row.notary_id,
      receivedAt: row.received_at,
      dueAt: row.due_at,
      issuedAt: row.issued_at,
      completedAt: row.completed_at,
      paymentStatus: row.payment_status,
      archiveStatus: row.archive_status,
      primaryPartyName,
    };
  });

  return { items, total: count ?? 0 };
}

// ─── Dossier detail ───────────────────────────────────────────────────────────

export async function getDossierById(id: string): Promise<DossierDetail | null> {
  const supabase = await createClient();

  const { data: rawRow, error } = await supabase
    .from('dossiers')
    .select(
      `
      id, dossier_code, status, current_step_code, next_action, report_note,
      owner_id, notary_id, branch_id, received_at, due_at, issued_at, completed_at,
      payment_status, archive_status,
      service_types ( name, is_fast_service ),
      contract_types ( name ),
      branches ( name )
      `
    )
    .eq('id', id)
    .single();

  if (error || !rawRow) return null;
  const row = rawRow as unknown as DossierDetailRow;

  // Resolve owner/notary display names
  const profileIds = [row.owner_id, row.notary_id].filter(Boolean) as string[];
  let profileMap: Record<string, string> = {};
  if (profileIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', profileIds);
    profileMap = Object.fromEntries(
      (profiles as unknown as ProfileRow[]).map((p) => [p.id, p.display_name ?? ''])
    );
  }

  // Fetch parties with role and primary document
  const { data: partiesRaw } = await supabase
    .from('dossier_parties')
    .select(
      `
      id, customer_id, sort_order, party_role_id,
      customers ( full_name, phone, customer_type,
        customer_documents ( document_type, document_no, is_primary )
      ),
      party_roles ( name )
      `
    )
    .eq('dossier_id', id)
    .order('sort_order', { ascending: true });

  const parties: DossierParty[] = (partiesRaw as unknown as DossierPartyRow[]).map((p) => {
    const docs = p.customers?.customer_documents ?? [];
    const primaryDoc = docs.find((d) => d.is_primary) ?? docs[0] ?? null;
    return {
      id: p.id,
      customerId: p.customer_id,
      customerName: p.customers?.full_name ?? '',
      customerPhone: p.customers?.phone ?? null,
      customerType: p.customers?.customer_type ?? 'INDIVIDUAL',
      partyRoleId: p.party_role_id,
      partyRoleName: p.party_roles?.name ?? '',
      sortOrder: p.sort_order,
      primaryDocument: primaryDoc
        ? { documentType: primaryDoc.document_type, documentNo: primaryDoc.document_no }
        : null,
    };
  });

  // Fetch checklist
  const { data: checklistRaw } = await supabase
    .from('dossier_document_checklist')
    .select(
      `
      id, requirement_id, received, verified, note, received_at, verified_at, verified_by,
      document_requirements ( name, description, is_required )
      `
    )
    .eq('dossier_id', id);

  const checklistRows = (checklistRaw as unknown as ChecklistRow[]) ?? [];

  // Batch-resolve verified_by profile names
  const verifierIds = [
    ...new Set(checklistRows.map((c) => c.verified_by).filter(Boolean)),
  ] as string[];
  let verifierMap: Record<string, string> = {};
  if (verifierIds.length > 0) {
    const { data: verifiers } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', verifierIds);
    verifierMap = Object.fromEntries(
      (verifiers as unknown as ProfileRow[]).map((v) => [v.id, v.display_name ?? ''])
    );
  }

  const checklist: ChecklistItem[] = checklistRows.map((c) => ({
    id: c.id,
    requirementId: c.requirement_id,
    requirementName: c.document_requirements?.name ?? '',
    requirementDescription: c.document_requirements?.description ?? null,
    isRequired: c.document_requirements?.is_required ?? true,
    received: c.received,
    verified: c.verified,
    note: c.note,
    receivedAt: c.received_at,
    verifiedAt: c.verified_at,
    verifiedByName: c.verified_by ? (verifierMap[c.verified_by] ?? null) : null,
  }));

  // Fetch tasks
  const { data: tasksRaw } = await supabase
    .from('tasks')
    .select(
      `id, title, description, owner_id, due_at, status, completed_at, created_by, created_at`
    )
    .eq('dossier_id', id)
    .order('created_at', { ascending: false });

  const taskRows = (tasksRaw as unknown as TaskRow[]) ?? [];
  const taskOwnerIds = [...new Set(taskRows.map((t) => t.owner_id).filter(Boolean))] as string[];
  let taskOwnerMap: Record<string, string> = {};
  if (taskOwnerIds.length > 0) {
    const { data: taskOwners } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', taskOwnerIds);
    taskOwnerMap = Object.fromEntries(
      (taskOwners as unknown as ProfileRow[]).map((p) => [p.id, p.display_name ?? ''])
    );
  }

  const tasks: DossierTaskItem[] = taskRows.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    ownerId: t.owner_id,
    ownerName: t.owner_id ? (taskOwnerMap[t.owner_id] ?? null) : null,
    dueAt: t.due_at,
    status: t.status,
    completedAt: t.completed_at,
    isWorkflowTask: t.created_by === null,
    createdAt: t.created_at,
  }));

  // Fetch step history
  const { data: historyRaw } = await supabase
    .from('dossier_step_history')
    .select(`id, from_status, to_status, reason, created_at, actor_id`)
    .eq('dossier_id', id)
    .order('created_at', { ascending: false });

  const historyRows = (historyRaw as unknown as StepHistoryRow[]) ?? [];
  const actorIds = [...new Set(historyRows.map((h) => h.actor_id).filter(Boolean))] as string[];
  let actorMap: Record<string, string> = {};
  if (actorIds.length > 0) {
    const { data: actors } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', actorIds);
    actorMap = Object.fromEntries(
      (actors as unknown as ProfileRow[]).map((a) => [a.id, a.display_name ?? ''])
    );
  }

  const stepHistory: StepHistoryItem[] = historyRows.map((h) => ({
    id: h.id,
    fromStatus: h.from_status,
    toStatus: h.to_status,
    actorName: h.actor_id ? (actorMap[h.actor_id] ?? null) : null,
    reason: h.reason,
    createdAt: h.created_at,
  }));

  // Fetch issued numbers
  const { data: numbersRaw } = await supabase
    .from('issued_numbers')
    .select(`id, number_text, numeric_value, status, issued_at, sequence_id`)
    .eq('dossier_id', id)
    .eq('status', 'ACTIVE');

  const numberRows = (numbersRaw as unknown as IssuedNumberRow[]) ?? [];
  const seqIds = [...new Set(numberRows.map((n) => n.sequence_id).filter(Boolean))] as string[];
  let seqMap: Record<string, string> = {};
  if (seqIds.length > 0) {
    const { data: seqs } = await supabase
      .from('number_sequences')
      .select('id, code')
      .in('id', seqIds);
    seqMap = Object.fromEntries(
      ((seqs as unknown as Array<{ id: string; code: string }>) ?? []).map((s) => [s.id, s.code])
    );
  }

  const issuedNumbers: IssuedNumberItem[] = numberRows.map((n) => ({
    id: n.id,
    numberText: n.number_text,
    numericValue: n.numeric_value,
    sequenceCode: seqMap[n.sequence_id] ?? '',
    status: n.status,
    issuedAt: n.issued_at,
  }));

  // Fetch assets
  const assets = await getDossierAssets(id);

  const primaryPartyName = parties[0]?.customerName ?? null;

  return {
    id: row.id,
    dossierCode: row.dossier_code,
    status: row.status as DossierStatus,
    currentStepCode: row.current_step_code,
    nextAction: row.next_action,
    reportNote: row.report_note,
    serviceTypeName: row.service_types?.name ?? '',
    isFastService: row.service_types?.is_fast_service ?? false,
    contractTypeName: row.contract_types?.name ?? null,
    branchName: row.branches?.name ?? null,
    branchId: row.branch_id,
    ownerName: row.owner_id ? (profileMap[row.owner_id] ?? null) : null,
    ownerId: row.owner_id,
    notaryName: row.notary_id ? (profileMap[row.notary_id] ?? null) : null,
    notaryId: row.notary_id,
    receivedAt: row.received_at,
    dueAt: row.due_at,
    issuedAt: row.issued_at,
    completedAt: row.completed_at,
    paymentStatus: row.payment_status,
    archiveStatus: row.archive_status,
    primaryPartyName,
    parties,
    assets,
    checklist,
    tasks,
    stepHistory,
    issuedNumbers,
  };
}

// ─── Checklist mutations ──────────────────────────────────────────────────────

export async function updateChecklistItem(
  itemId: string,
  data: { received?: boolean; verified?: boolean; note?: string }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Type the update payload with the generated TablesUpdate helper
  const update: TablesUpdate<'dossier_document_checklist'> = {};
  if (data.received !== undefined) {
    update.received = data.received;
    update.received_at = data.received ? new Date().toISOString() : null;
  }
  if (data.verified !== undefined) {
    update.verified = data.verified;
    update.verified_at = data.verified ? new Date().toISOString() : null;
    update.verified_by = data.verified ? (user?.id ?? null) : null;
  }
  if (data.note !== undefined) update.note = data.note;

  // (supabase as SB) is necessary because TypeScript hits complexity limits
  // when resolving mutation types for large Database schemas. The data variable
  // is typed with TablesUpdate<'dossier_document_checklist'> for safety.
  const { error } = await (supabase as SB)
    .from('dossier_document_checklist')
    .update(update)
    .eq('id', itemId);

  if (error) return { ok: false, message: (error as { message: string }).message };
  return { ok: true };
}

// ─── Task mutations ───────────────────────────────────────────────────────────

export async function createManualTask(
  dossierId: string,
  data: { title: string; description?: string; ownerId?: string; dueAt?: string }
): Promise<{ ok: true; taskId: string } | { ok: false; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const insertData: TablesInsert<'tasks'> = {
    dossier_id: dossierId,
    title: data.title,
    description: data.description ?? null,
    owner_id: data.ownerId ?? null,
    due_at: data.dueAt ?? null,
    status: 'OPEN',
    created_by: user?.id ?? null,
  };

  const { data: task, error } = await (supabase as SB)
    .from('tasks')
    .insert(insertData)
    .select('id')
    .single();

  if (error || !task) {
    return {
      ok: false,
      message: (error as { message?: string } | null)?.message ?? 'Không thể tạo công việc.',
    };
  }
  return { ok: true, taskId: (task as { id: string }).id };
}

export async function updateTaskStatus(
  taskId: string,
  status: 'OPEN' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED'
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient();
  const updateData: TablesUpdate<'tasks'> = {
    status,
    completed_at: status === 'DONE' ? new Date().toISOString() : null,
  };

  const { error } = await (supabase as SB).from('tasks').update(updateData).eq('id', taskId);

  if (error) return { ok: false, message: (error as { message: string }).message };
  return { ok: true };
}

// ─── Party mutations ──────────────────────────────────────────────────────────

export async function addDossierParty(
  dossierId: string,
  data: { customerId: string; partyRoleId: string; sortOrder?: number }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from('dossier_parties')
    .select('id')
    .eq('dossier_id', dossierId)
    .eq('customer_id', data.customerId)
    .eq('party_role_id', data.partyRoleId)
    .maybeSingle();

  if (existing) {
    return { ok: false, message: 'Bên tham gia với vai trò này đã tồn tại.' };
  }

  const insertData: TablesInsert<'dossier_parties'> = {
    dossier_id: dossierId,
    customer_id: data.customerId,
    party_role_id: data.partyRoleId,
    sort_order: data.sortOrder ?? 0,
    metadata: {} as Json,
  };

  const { error } = await (supabase as SB).from('dossier_parties').insert(insertData);

  if (error) return { ok: false, message: (error as { message: string }).message };
  return { ok: true };
}

export async function removeDossierParty(
  partyId: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient();
  const { error } = await (supabase as SB).from('dossier_parties').delete().eq('id', partyId);
  if (error) return { ok: false, message: (error as { message: string }).message };
  return { ok: true };
}

// ─── Assignment mutation ──────────────────────────────────────────────────────

export async function updateDossierAssignment(
  dossierId: string,
  data: { ownerId?: string | null; notaryId?: string | null; dueAt?: string | null }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const update: TablesUpdate<'dossiers'> & { updated_by?: string | null } = {
    updated_by: user?.id ?? null,
  };
  if ('ownerId' in data) update.owner_id = data.ownerId;
  if ('notaryId' in data) update.notary_id = data.notaryId;
  if ('dueAt' in data) update.due_at = data.dueAt;

  const { error } = await (supabase as SB).from('dossiers').update(update).eq('id', dossierId);

  if (error) return { ok: false, message: (error as { message: string }).message };
  return { ok: true };
}

// ─── Dashboard metrics ────────────────────────────────────────────────────────

export interface DashboardMetrics {
  newCount: number;
  inProgressCount: number;
  waitingDocumentsCount: number;
  waitingSignCount: number;
  issuedTodayCount: number;
  waitingArchiveCount: number;
  overdueCount: number;
}

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const supabase = await createClient();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    { count: newCount },
    { count: inProgressCount },
    { count: waitingDocumentsCount },
    { count: waitingSignCount },
    { count: issuedTodayCount },
    { count: waitingArchiveCount },
    { count: overdueCount },
  ] = await Promise.all([
    supabase.from('dossiers').select('*', { count: 'exact', head: true }).eq('status', 'NEW'),
    supabase
      .from('dossiers')
      .select('*', { count: 'exact', head: true })
      .in('status', ['ENTERING', 'DRAFTING', 'PROCESSING', 'RECEIVED']),
    supabase
      .from('dossiers')
      .select('*', { count: 'exact', head: true })
      .in('status', ['WAITING_DOCUMENTS', 'WAITING_CUSTOMER']),
    supabase
      .from('dossiers')
      .select('*', { count: 'exact', head: true })
      .in('status', ['READY_FOR_REVIEW', 'WAITING_SIGN', 'READY']),
    supabase
      .from('dossiers')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'ISSUED')
      .gte('issued_at', todayStart.toISOString()),
    supabase
      .from('dossiers')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'WAITING_ARCHIVE'),
    supabase
      .from('dossiers')
      .select('*', { count: 'exact', head: true })
      .not('due_at', 'is', null)
      .lt('due_at', new Date().toISOString())
      .not('status', 'in', '("COMPLETED","CANCELLED","ARCHIVED")'),
  ]);

  return {
    newCount: newCount ?? 0,
    inProgressCount: inProgressCount ?? 0,
    waitingDocumentsCount: waitingDocumentsCount ?? 0,
    waitingSignCount: waitingSignCount ?? 0,
    issuedTodayCount: issuedTodayCount ?? 0,
    waitingArchiveCount: waitingArchiveCount ?? 0,
    overdueCount: overdueCount ?? 0,
  };
}
