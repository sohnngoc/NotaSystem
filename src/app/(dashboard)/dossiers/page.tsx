import type { Metadata } from 'next';
import { getDossiers } from '@/features/dossiers';
import { DossierListClient } from './DossierListClient';
import type { DossierStatus } from '@/features/workflow/types';

export const metadata: Metadata = {
  title: 'Hồ sơ — NotaSys',
  description: 'Danh sách hồ sơ công chứng.',
};

interface PageProps {
  searchParams: Promise<{
    status?: string;
    owner?: string;
    q?: string;
    page?: string;
    view?: 'list' | 'board';
    overdue?: string;
  }>;
}

export default async function DossiersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = parseInt(params.page ?? '1', 10);
  const view = params.view ?? 'list';

  const { items, total } = await getDossiers({
    isFastService: false,
    status: params.status ? (params.status.split(',') as DossierStatus[]) : undefined,
    ownerId: params.owner || undefined,
    searchQuery: params.q || undefined,
    overdue: params.overdue === '1',
    page,
    pageSize: view === 'board' ? 200 : 25,
  });

  return (
    <DossierListClient
      items={items}
      total={total}
      page={page}
      pageSize={25}
      initialView={view as 'list' | 'board'}
      isFastService={false}
    />
  );
}
