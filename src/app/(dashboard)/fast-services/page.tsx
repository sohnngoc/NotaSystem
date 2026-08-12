import type { Metadata } from 'next';
import { getFastServiceTransactions } from '@/features/fast-services';
import { DossierListClient } from '../dossiers/DossierListClient';
import type { DossierStatus } from '@/features/workflow/types';

export const metadata: Metadata = {
  title: 'Dịch vụ nhanh — NotaSys',
  description: 'Danh sách dịch vụ nhanh: chứng thực, sao y, dịch thuật.',
};

interface PageProps {
  searchParams: Promise<{
    status?: string;
    q?: string;
    page?: string;
    view?: 'list' | 'board';
  }>;
}

export default async function FastServicesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = parseInt(params.page ?? '1', 10);
  const view = params.view ?? 'list';

  const { items, total } = await getFastServiceTransactions({
    status: params.status ? (params.status.split(',') as DossierStatus[]) : undefined,
    searchQuery: params.q || undefined,
    page,
    pageSize: view === 'board' ? 200 : 25,
  });

  // Adapt FastServiceListItem to DossierListItem shape for display
  const dossierItems = items.map((item) => ({
    id: item.id,
    dossierCode: item.dossierCode,
    status: item.status,
    currentStepCode: item.currentStepCode,
    nextAction: item.nextAction,
    serviceTypeName: item.serviceTypeName,
    isFastService: true,
    contractTypeName: null,
    ownerName: null,
    ownerId: null,
    notaryName: null,
    notaryId: null,
    receivedAt: item.receivedAt,
    dueAt: item.dueAt,
    issuedAt: item.issuedAt,
    completedAt: item.completedAt,
    paymentStatus: 'UNPAID',
    archiveStatus: 'NOT_SCANNED',
    primaryPartyName: item.customerName,
  }));

  return (
    <DossierListClient
      items={dossierItems}
      total={total}
      page={page}
      pageSize={25}
      initialView={view as 'list' | 'board'}
      isFastService={true}
    />
  );
}
