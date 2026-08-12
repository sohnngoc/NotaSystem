export type AppointmentStatus =
  'SCHEDULED' | 'CHECKED_IN' | 'IN_PROGRESS' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED';

export interface AppointmentItem {
  id: string;
  customerName: string | null;
  customerPhone: string | null;
  customerId: string | null;
  serviceTypeId: string | null;
  serviceTypeName: string | null;
  scheduledAt: string;
  status: AppointmentStatus;
  note: string | null;
  dossierId: string | null;
  branchId: string | null;
}

export interface CreateAppointmentInput {
  customerName: string;
  customerPhone?: string;
  customerId?: string;
  serviceTypeId?: string;
  branchId?: string;
  scheduledAt: string;
  note?: string;
}
