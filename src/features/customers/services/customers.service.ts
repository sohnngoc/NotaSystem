import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { TablesInsert, TablesUpdate } from '@/types/database';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SB = any;

export interface CustomerDocument {
  id: string;
  documentType: string;
  documentNo: string;
  issuedDate: string | null;
  issuedBy: string | null;
  expiryDate: string | null;
  isPrimary: boolean;
}

export interface CustomerSearchResult {
  id: string;
  customerType: 'INDIVIDUAL' | 'ORGANIZATION';
  fullName: string;
  phone: string | null;
  dateOfBirth: string | null;
  address: string | null;
  email?: string | null;
  note?: string | null;
  documents: CustomerDocument[];
}

export interface CreateCustomerInput {
  customerType?: 'INDIVIDUAL' | 'ORGANIZATION';
  fullName: string;
  phone?: string;
  dateOfBirth?: string;
  address?: string;
  email?: string;
  note?: string;
  documents?: {
    documentType: 'CCCD' | 'CMND' | 'PASSPORT' | 'BUSINESS_REG' | 'OTHER';
    documentNo: string;
    issuedDate?: string;
    issuedBy?: string;
    expiryDate?: string;
    isPrimary?: boolean;
  }[];
}

export interface CustomerListFilters {
  searchQuery?: string;
  customerType?: 'INDIVIDUAL' | 'ORGANIZATION';
  page?: number;
  pageSize?: number;
}

// Narrow row type for customer with documents as returned from DB
interface CustomerRow {
  id: string;
  customer_type: string;
  full_name: string;
  phone: string | null;
  date_of_birth: string | null;
  address: string | null;
  email?: string | null;
  note?: string | null;
  customer_documents: Array<{
    id: string;
    document_type: string;
    document_no: string;
    issued_date: string | null;
    issued_by: string | null;
    expiry_date: string | null;
    is_primary: boolean;
  }>;
}

function mapCustomer(c: CustomerRow): CustomerSearchResult {
  return {
    id: c.id,
    customerType: (c.customer_type ?? 'INDIVIDUAL') as 'INDIVIDUAL' | 'ORGANIZATION',
    fullName: c.full_name,
    phone: c.phone,
    dateOfBirth: c.date_of_birth,
    address: c.address,
    email: c.email ?? null,
    note: c.note ?? null,
    documents: (c.customer_documents ?? []).map((d) => ({
      id: d.id,
      documentType: d.document_type,
      documentNo: d.document_no,
      issuedDate: d.issued_date,
      issuedBy: d.issued_by,
      expiryDate: d.expiry_date,
      isPrimary: d.is_primary,
    })),
  };
}

const CUSTOMER_SELECT = `id, customer_type, full_name, phone, date_of_birth, address, email, note,
  customer_documents ( id, document_type, document_no, issued_date, issued_by, expiry_date, is_primary )` as const;

export async function searchCustomers(query: string, limit = 20): Promise<CustomerSearchResult[]> {
  const supabase = await createClient();
  const trimmed = query.trim();
  if (!trimmed) return [];

  const docResults: CustomerSearchResult[] = [];
  const seenIds = new Set<string>();

  // Search by document number — customers come back nested under customer_documents
  const { data: byDoc } = await supabase
    .from('customer_documents')
    .select(`customer_id, customers ( ${CUSTOMER_SELECT} )`)
    .ilike('document_no', `%${trimmed}%`)
    .limit(limit);

  if (byDoc) {
    for (const row of byDoc as unknown as Array<{
      customer_id: string;
      customers: CustomerRow | null;
    }>) {
      const c = row.customers;
      if (!c?.id || seenIds.has(c.id)) continue;
      seenIds.add(c.id);
      docResults.push(mapCustomer(c));
    }
  }

  if (docResults.length >= limit) return docResults;

  // Search by name or phone
  const remaining = limit - docResults.length;
  const { data: byName } = await supabase
    .from('customers')
    .select(CUSTOMER_SELECT)
    .or(`full_name.ilike.%${trimmed}%,phone.ilike.%${trimmed}%`)
    .limit(remaining);

  if (byName) {
    for (const c of byName as unknown as CustomerRow[]) {
      if (seenIds.has(c.id)) continue;
      seenIds.add(c.id);
      docResults.push(mapCustomer(c));
    }
  }

  return docResults;
}

export async function getAllCustomers(
  filters: CustomerListFilters = {}
): Promise<{ items: CustomerSearchResult[]; total: number }> {
  const supabase = await createClient();
  const page = filters.page ?? 1;
  const pageSize = Math.min(filters.pageSize ?? 20, 100);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('customers')
    .select(CUSTOMER_SELECT, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (filters.customerType) {
    query = query.eq('customer_type', filters.customerType);
  }

  if (filters.searchQuery) {
    const q = filters.searchQuery.trim();
    query = query.or(`full_name.ilike.%${q}%,phone.ilike.%${q}%`);
  }

  const { data, count, error } = await query;
  if (error || !data) return { items: [], total: 0 };

  return {
    items: (data as unknown as CustomerRow[]).map(mapCustomer),
    total: count ?? 0,
  };
}

/**
 * Check if a customer document (e.g. CCCD/CMND/Passport) already exists.
 * Returns existing customer if duplicate found (P2-S1 duplicate policy).
 */
export async function checkCustomerDuplicateDoc(
  documentNo: string,
  documentType?: string
): Promise<{ exists: boolean; existingCustomer: CustomerSearchResult | null }> {
  const supabase = await createClient();
  const trimmed = documentNo.trim();
  if (!trimmed) return { exists: false, existingCustomer: null };

  let query = supabase
    .from('customer_documents')
    .select(`customer_id, customers ( ${CUSTOMER_SELECT} )`)
    .eq('document_no', trimmed);

  if (documentType) {
    query = query.eq('document_type', documentType);
  }

  const { data } = await query.limit(1).maybeSingle();

  if (data) {
    const row = data as unknown as { customer_id: string; customers: CustomerRow | null };
    if (row.customers) {
      return { exists: true, existingCustomer: mapCustomer(row.customers) };
    }
  }

  return { exists: false, existingCustomer: null };
}

export async function createCustomer(
  input: CreateCustomerInput
): Promise<{ ok: true; customerId: string } | { ok: false; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Không xác thực được người dùng.' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('organization_id')
    .eq('id', user.id)
    .single();

  const orgId = (profile as unknown as { organization_id: string } | null)?.organization_id;
  if (!orgId) return { ok: false, message: 'Không tìm thấy tổ chức của người dùng.' };

  // Duplicate CCCD check
  if (input.documents && input.documents.length > 0) {
    const primaryDoc = input.documents.find((d) => d.isPrimary) ?? input.documents[0];
    if (primaryDoc) {
      const dupCheck = await checkCustomerDuplicateDoc(
        primaryDoc.documentNo,
        primaryDoc.documentType
      );
      if (dupCheck.exists && dupCheck.existingCustomer) {
        return {
          ok: false,
          message: `Giấy tờ ${primaryDoc.documentNo} đã tồn tại với khách hàng ${dupCheck.existingCustomer.fullName}.`,
        };
      }
    }
  }

  const customerInsert: TablesInsert<'customers'> = {
    organization_id: orgId,
    customer_type: input.customerType ?? 'INDIVIDUAL',
    full_name: input.fullName,
    phone: input.phone ?? null,
    date_of_birth: input.dateOfBirth ?? null,
    address: input.address ?? null,
    email: input.email ?? null,
    note: input.note ?? null,
    created_by: user.id,
    updated_by: user.id,
  };

  const { data: customer, error } = await (supabase as SB)
    .from('customers')
    .insert(customerInsert)
    .select('id')
    .single();

  if (error || !customer) {
    return {
      ok: false,
      message: (error as { message?: string } | null)?.message ?? 'Không thể tạo khách hàng.',
    };
  }

  const customerId = (customer as { id: string }).id;

  if (input.documents && input.documents.length > 0) {
    const docInserts: Array<TablesInsert<'customer_documents'>> = input.documents.map((doc) => ({
      customer_id: customerId,
      document_type: doc.documentType,
      document_no: doc.documentNo,
      issued_date: doc.issuedDate ?? null,
      issued_by: doc.issuedBy ?? null,
      expiry_date: doc.expiryDate ?? null,
      is_primary: doc.isPrimary ?? false,
    }));

    await (supabase as SB).from('customer_documents').insert(docInserts);
  }

  return { ok: true, customerId };
}

export async function updateCustomer(
  id: string,
  input: Partial<CreateCustomerInput>
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Không xác thực được người dùng.' };

  const updateData: TablesUpdate<'customers'> = {
    full_name: input.fullName,
    phone: input.phone ?? null,
    date_of_birth: input.dateOfBirth ?? null,
    address: input.address ?? null,
    email: input.email ?? null,
    note: input.note ?? null,
    updated_by: user.id,
  };

  const { error } = await (supabase as SB).from('customers').update(updateData).eq('id', id);

  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

export async function getCustomerById(id: string): Promise<CustomerSearchResult | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('customers')
    .select(CUSTOMER_SELECT)
    .eq('id', id)
    .single();

  if (error || !data) return null;
  return mapCustomer(data as unknown as CustomerRow);
}

/**
 * Get dossier transaction history for a customer (P2-S1 feature requirement).
 */
export async function getCustomerDossiers(customerId: string): Promise<
  Array<{
    dossierId: string;
    dossierCode: string;
    status: string;
    receivedAt: string;
    roleName: string;
  }>
> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('dossier_parties')
    .select(
      `
      dossier_id,
      dossiers!fk_dossier_parties_dossier ( id, dossier_code, status, received_at ),
      party_roles!fk_dossier_parties_role ( name )
    `
    )
    .eq('customer_id', customerId);

  if (error || !data) return [];

  type Row = {
    dossier_id: string;
    dossiers: { id: string; dossier_code: string; status: string; received_at: string } | null;
    party_roles: { name: string } | null;
  };

  return (data as unknown as Row[])
    .filter((r) => r.dossiers !== null)
    .map((r) => ({
      dossierId: r.dossiers!.id,
      dossierCode: r.dossiers!.dossier_code,
      status: r.dossiers!.status,
      receivedAt: r.dossiers!.received_at,
      roleName: r.party_roles?.name ?? '',
    }));
}
