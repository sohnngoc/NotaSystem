import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDossierById } from '@/features/dossiers';
import { getActiveProfiles } from '@/features/intake';
import { DossierWorkspace } from './DossierWorkspace';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const dossier = await getDossierById(id);
  if (!dossier) return { title: 'Hồ sơ không tồn tại' };
  return {
    title: `${dossier.dossierCode} — NotaSys`,
    description: `Hồ sơ ${dossier.serviceTypeName} · ${dossier.primaryPartyName ?? ''}`,
  };
}

export default async function DossierDetailPage({ params }: Props) {
  const { id } = await params;
  const [dossier, profiles] = await Promise.all([getDossierById(id), getActiveProfiles()]);

  if (!dossier) notFound();

  return <DossierWorkspace dossier={dossier} profiles={profiles} />;
}
