import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type {
  WitnessClauseTemplate,
  ContractTemplateOption,
  ContractTypeItem,
  ContractTemplateVersionItem,
  DocumentRequirementItem,
} from '../types';

interface WitnessClauseRow {
  id: string;
  code: string;
  name: string;
  content: string;
  version: number;
  is_active: boolean;
}

interface ContractTemplateRow {
  id: string;
  name: string;
  code: string;
  contract_type_id: string | null;
  description: string | null;
  is_active: boolean;
}

interface ContractTypeRow {
  id: string;
  name: string;
  code: string;
  is_verified: boolean;
  is_active: boolean;
}

interface VersionRow {
  id: string;
  template_id: string;
  version_number: number;
  content: string;
  is_published: boolean;
  created_at: string;
}

interface RequirementRow {
  id: string;
  service_type_id: string | null;
  contract_type_id: string | null;
  name: string;
  description: string | null;
  is_required: boolean;
  sort_order: number;
}

export async function getContractTypes(): Promise<ContractTypeItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('contract_types')
    .select('id, name, code, is_verified, is_active')
    .order('name', { ascending: true });

  if (error || !data) return [];

  return (data as unknown as ContractTypeRow[]).map((c) => ({
    id: c.id,
    name: c.name,
    code: c.code,
    isVerified: c.is_verified,
    isActive: c.is_active,
  }));
}

export async function getWitnessClauseTemplates(): Promise<WitnessClauseTemplate[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('witness_clause_templates')
    .select('id, code, name, content, version, is_active')
    .order('name', { ascending: true });

  if (error || !data) return [];

  return (data as unknown as WitnessClauseRow[]).map((w) => ({
    id: w.id,
    code: w.code,
    name: w.name,
    content: w.content,
    version: w.version,
    isActive: w.is_active,
  }));
}

export async function getContractTemplates(): Promise<ContractTemplateOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('contract_templates')
    .select('id, name, code, contract_type_id, description, is_active')
    .order('name', { ascending: true });

  if (error || !data) return [];

  return (data as unknown as ContractTemplateRow[]).map((t) => ({
    id: t.id,
    name: t.name,
    code: t.code,
    contractTypeId: t.contract_type_id,
    description: t.description,
    isActive: t.is_active,
  }));
}

export async function getContractTemplateVersions(
  templateId: string
): Promise<ContractTemplateVersionItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('contract_template_versions')
    .select('id, template_id, version_number, content, is_published, created_at')
    .eq('template_id', templateId)
    .order('version_number', { ascending: false });

  if (error || !data) return [];

  return (data as unknown as VersionRow[]).map((v) => ({
    id: v.id,
    templateId: v.template_id,
    versionNumber: v.version_number,
    content: v.content,
    isPublished: v.is_published,
    createdAt: v.created_at,
  }));
}

export async function getDocumentRequirements(filters?: {
  serviceTypeId?: string;
  contractTypeId?: string;
}): Promise<DocumentRequirementItem[]> {
  const supabase = await createClient();
  let query = supabase
    .from('document_requirements')
    .select('id, service_type_id, contract_type_id, name, description, is_required, sort_order')
    .order('sort_order', { ascending: true });

  if (filters?.serviceTypeId) {
    query = query.eq('service_type_id', filters.serviceTypeId);
  }
  if (filters?.contractTypeId) {
    query = query.eq('contract_type_id', filters.contractTypeId);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  return (data as unknown as RequirementRow[]).map((r) => ({
    id: r.id,
    serviceTypeId: r.service_type_id,
    contractTypeId: r.contract_type_id,
    name: r.name,
    description: r.description,
    isRequired: r.is_required,
    sortOrder: r.sort_order,
  }));
}
