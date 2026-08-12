export type ArchiveStatus = 'NOT_SCANNED' | 'SCANNED' | 'ATTACHED' | 'STORED' | 'VERIFIED';

export interface DossierFileItem {
  id: string;
  dossierId: string;
  fileId: string;
  fileCategory: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  uploadedAt: string;
}

export interface ArchiveEventItem {
  id: string;
  dossierId: string;
  eventType: string;
  actorName: string | null;
  note: string | null;
  createdAt: string;
}
