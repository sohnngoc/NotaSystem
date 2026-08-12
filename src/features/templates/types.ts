export interface WitnessClauseTemplate {
  id: string;
  code: string;
  name: string;
  content: string;
  version: number;
  isActive: boolean;
}

export interface ContractTemplateOption {
  id: string;
  name: string;
  code: string;
  contractTypeId: string | null;
  description?: string | null;
  isActive?: boolean;
}

export interface ContractTypeItem {
  id: string;
  name: string;
  code: string;
  isVerified: boolean;
  isActive: boolean;
}

export interface ContractTemplateVersionItem {
  id: string;
  templateId: string;
  versionNumber: number;
  content: string;
  isPublished: boolean;
  createdAt: string;
}

export interface DocumentRequirementItem {
  id: string;
  serviceTypeId: string | null;
  contractTypeId: string | null;
  name: string;
  description: string | null;
  isRequired: boolean;
  sortOrder: number;
}
