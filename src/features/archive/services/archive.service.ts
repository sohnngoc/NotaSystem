import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { DossierFileItem, ArchiveEventItem, ArchiveStatus } from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SB = any;

interface FileRow {
  id: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  uploaded_at: string;
}

interface DossierFileRow {
  id: string;
  dossier_id: string;
  file_id: string;
  file_category: string;
  files: FileRow | null;
}

interface EventRow {
  id: string;
  dossier_id: string;
  event_type: string;
  note: string | null;
  created_at: string;
  actor_id: string | null;
}

interface ProfileRow {
  id: string;
  display_name: string | null;
}

export async function getArchiveSummary(): Promise<{
  notScanned: number;
  scanned: number;
  attached: number;
  stored: number;
  verified: number;
}> {
  const supabase = await createClient();
  const { data } = await supabase.from('dossiers').select('archive_status');
  if (!data) return { notScanned: 0, scanned: 0, attached: 0, stored: 0, verified: 0 };

  const res = { notScanned: 0, scanned: 0, attached: 0, stored: 0, verified: 0 };
  for (const row of data as unknown as Array<{ archive_status: string | null }>) {
    switch (row.archive_status) {
      case 'NOT_SCANNED':
        res.notScanned++;
        break;
      case 'SCANNED':
        res.scanned++;
        break;
      case 'ATTACHED':
        res.attached++;
        break;
      case 'STORED':
        res.stored++;
        break;
      case 'VERIFIED':
        res.verified++;
        break;
    }
  }
  return res;
}

export async function getDossierFiles(dossierId: string): Promise<DossierFileItem[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('dossier_files')
    .select(
      `
      id, dossier_id, file_id, file_category,
      files ( id, original_name, mime_type, size_bytes, storage_path, uploaded_at )
      `
    )
    .eq('dossier_id', dossierId);

  if (error || !data) return [];

  return (data as unknown as DossierFileRow[])
    .filter((df) => df.files !== null)
    .map((df) => {
      const f = df.files!;
      return {
        id: df.id,
        dossierId: df.dossier_id,
        fileId: df.file_id,
        fileCategory: df.file_category,
        originalName: f.original_name,
        mimeType: f.mime_type,
        sizeBytes: f.size_bytes,
        storagePath: f.storage_path,
        uploadedAt: f.uploaded_at,
      };
    });
}

export async function getFileSignedUrl(storagePath: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from('dossier-files')
    .createSignedUrl(storagePath, 3600);
  if (error || !data) return null;
  return data.signedUrl;
}

export async function getArchiveEvents(dossierId: string): Promise<ArchiveEventItem[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('archive_events')
    .select('id, dossier_id, event_type, note, created_at, actor_id')
    .eq('dossier_id', dossierId)
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  const rows = data as unknown as EventRow[];
  const actorIds = [...new Set(rows.map((r) => r.actor_id).filter(Boolean))] as string[];

  let actorMap: Record<string, string> = {};
  if (actorIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', actorIds);
    actorMap = Object.fromEntries(
      ((profiles as unknown as ProfileRow[]) ?? []).map((p) => [p.id, p.display_name ?? ''])
    );
  }

  return rows.map((r) => ({
    id: r.id,
    dossierId: r.dossier_id,
    eventType: r.event_type,
    note: r.note,
    createdAt: r.created_at,
    actorName: r.actor_id ? (actorMap[r.actor_id] ?? null) : null,
  }));
}

export async function updateDossierArchiveStatus(
  dossierId: string,
  archiveStatus: ArchiveStatus,
  note?: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await (supabase as SB)
    .from('dossiers')
    .update({ archive_status: archiveStatus })
    .eq('id', dossierId);

  if (error) return { ok: false, message: error.message };

  await (supabase as SB).from('archive_events').insert({
    dossier_id: dossierId,
    event_type: `STATUS_CHANGE_${archiveStatus}`,
    actor_id: user?.id ?? null,
    note: note ?? null,
  });

  return { ok: true };
}
