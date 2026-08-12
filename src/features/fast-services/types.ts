import type { DossierStatus } from '@/features/workflow/types';

export type FastServiceTypeCode = 'CERT' | 'COPY' | 'TRANS';

export interface FastServiceListFilters {
  serviceCode?: FastServiceTypeCode;
  status?: DossierStatus | DossierStatus[];
  searchQuery?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}

export interface FastServiceListItem {
  id: string;
  dossierCode: string;
  serviceCode: string;
  serviceTypeName: string;
  status: DossierStatus;
  currentStepCode: string | null;
  nextAction: string | null;
  customerName: string | null;
  customerPhone: string | null;
  receivedAt: string;
  dueAt: string | null;
  issuedAt: string | null;
  completedAt: string | null;
}
