'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { transitionDossier } from '@/features/workflow';
import {
  createDossier,
  attachCustomerToDossier,
  checkInAppointment,
  linkDossierToAppointment,
} from '@/features/intake';
import { createCustomer } from '@/features/customers';
import { addDossierParty, removeDossierParty } from '@/features/dossiers';
import { attachAssetToDossier, detachAssetFromDossier } from '@/features/assets';
import type { DossierStatus } from '@/features/workflow/types';

// ─── Schemas ─────────────────────────────────────────────────────────────────

const CreateIntakeDossierSchema = z.object({
  serviceTypeId: z.string().uuid('Vui lòng chọn loại dịch vụ'),
  contractTypeId: z.string().uuid().optional(),
  branchId: z.string().uuid().optional(),
  ownerId: z.string().uuid().optional(),
  customerId: z.string().uuid().optional(),
  partyRoleId: z.string().uuid().optional(),
  // Appointment linking
  appointmentId: z.string().uuid().optional(),
  // If creating new customer inline
  newCustomer: z
    .object({
      fullName: z.string().min(2, 'Họ tên phải có ít nhất 2 ký tự'),
      phone: z.string().optional(),
      dateOfBirth: z.string().optional(),
      address: z.string().optional(),
      documentType: z.enum(['CCCD', 'CMND', 'PASSPORT', 'BUSINESS_REG', 'OTHER']).optional(),
      documentNo: z.string().optional(),
    })
    .optional(),
});

const TransitionSchema = z.object({
  dossierId: z.string().uuid(),
  targetStatus: z.string().min(1),
  reason: z.string().optional(),
  ownerId: z.string().uuid().optional(),
  notaryId: z.string().uuid().optional(),
});

// ─── Action result type ───────────────────────────────────────────────────────

type ActionResult = { ok: false; message: string } | { ok: true; message?: string };

// ─── Intake: Create dossier from reception ────────────────────────────────────

/**
 * Create a dossier (notary or fast service) from the intake page.
 * Optionally creates a new customer and attaches them as first party.
 * Redirects to the new dossier workspace on success.
 */
export async function actionCreateIntakeDossier(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const raw = {
    serviceTypeId: formData.get('serviceTypeId'),
    contractTypeId: formData.get('contractTypeId') ?? undefined,
    branchId: formData.get('branchId') ?? undefined,
    ownerId: formData.get('ownerId') ?? undefined,
    customerId: formData.get('customerId') ?? undefined,
    partyRoleId: formData.get('partyRoleId') ?? undefined,
    appointmentId: formData.get('appointmentId') ?? undefined,
    newCustomer: formData.get('newCustomerFullName')
      ? {
          fullName: formData.get('newCustomerFullName') as string,
          phone: (formData.get('newCustomerPhone') as string) || undefined,
          dateOfBirth: (formData.get('newCustomerDob') as string) || undefined,
          address: (formData.get('newCustomerAddress') as string) || undefined,
          documentType:
            (formData.get('newCustomerDocType') as
              'CCCD' | 'CMND' | 'PASSPORT' | 'BUSINESS_REG' | 'OTHER' | null) ?? undefined,
          documentNo: (formData.get('newCustomerDocNo') as string) || undefined,
        }
      : undefined,
  };

  const parsed = CreateIntakeDossierSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.errors.map((e) => e.message).join('; '),
    };
  }

  const input = parsed.data;

  // Step 1: Create dossier
  const dossierResult = await createDossier({
    serviceTypeId: input.serviceTypeId,
    contractTypeId: input.contractTypeId,
    branchId: input.branchId,
    ownerId: input.ownerId,
  });

  if (!dossierResult.ok) {
    return { ok: false, message: dossierResult.message };
  }

  const { dossierId } = dossierResult;

  // Step 2: Create new customer if provided
  let resolvedCustomerId = input.customerId;
  if (input.newCustomer && !resolvedCustomerId) {
    const docs =
      input.newCustomer.documentType && input.newCustomer.documentNo
        ? [
            {
              documentType: input.newCustomer.documentType,
              documentNo: input.newCustomer.documentNo,
              isPrimary: true,
            },
          ]
        : undefined;

    const customerResult = await createCustomer({
      fullName: input.newCustomer.fullName,
      phone: input.newCustomer.phone,
      dateOfBirth: input.newCustomer.dateOfBirth,
      address: input.newCustomer.address,
      documents: docs,
    });

    if (!customerResult.ok) {
      // Dossier created but customer failed — still redirect, staff can add customer later
      revalidatePath('/dossiers');
      redirect(`/dossiers/${dossierId}`);
    }

    resolvedCustomerId = customerResult.customerId;
  }

  // Step 3: Attach customer as first party
  if (resolvedCustomerId && input.partyRoleId) {
    await attachCustomerToDossier({
      dossierId,
      customerId: resolvedCustomerId,
      partyRoleId: input.partyRoleId,
      sortOrder: 0,
    });
  }

  // Step 4: Link appointment if check-in flow
  if (input.appointmentId) {
    await checkInAppointment(input.appointmentId);
    await linkDossierToAppointment(input.appointmentId, dossierId);
  }

  revalidatePath('/dossiers');
  revalidatePath('/intake');
  redirect(`/dossiers/${dossierId}`);
}

// ─── Workflow transition action ───────────────────────────────────────────────

/**
 * Execute a workflow FSM transition.
 * Called from dossier workspace action buttons.
 */
export async function actionTransitionDossier(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const raw = {
    dossierId: formData.get('dossierId'),
    targetStatus: formData.get('targetStatus'),
    reason: (formData.get('reason') as string) || undefined,
    ownerId: (formData.get('ownerId') as string) || undefined,
    notaryId: (formData.get('notaryId') as string) || undefined,
  };

  const parsed = TransitionSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.errors.map((e) => e.message).join('; '),
    };
  }

  const { dossierId, targetStatus, reason, ownerId, notaryId } = parsed.data;

  const result = await transitionDossier({
    dossierId,
    targetStatus: targetStatus as DossierStatus,
    reason,
    assignment: ownerId || notaryId ? { ownerId, notaryId } : undefined,
  });

  if (!result.ok) {
    return { ok: false, message: result.error.userMessage };
  }

  revalidatePath(`/dossiers/${dossierId}`);
  revalidatePath('/dossiers');
  return { ok: true, message: 'Đã chuyển trạng thái thành công.' };
}

// ─── Party management actions ──────────────────────────────────────────────────

export async function actionAddDossierParty(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const dossierId = formData.get('dossierId') as string;
  const customerId = formData.get('customerId') as string;
  const partyRoleId = formData.get('partyRoleId') as string;
  const sortOrder = parseInt((formData.get('sortOrder') as string) ?? '0', 10);

  if (!dossierId || !customerId || !partyRoleId) {
    return { ok: false, message: 'Thiếu thông tin bên tham gia.' };
  }

  const result = await addDossierParty(dossierId, { customerId, partyRoleId, sortOrder });
  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(`/dossiers/${dossierId}`);
  return { ok: true, message: 'Đã thêm bên tham gia.' };
}

export async function actionRemoveDossierParty(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const partyId = formData.get('partyId') as string;
  const dossierId = formData.get('dossierId') as string;

  if (!partyId) return { ok: false, message: 'Thiếu ID bên tham gia.' };

  const result = await removeDossierParty(partyId);
  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(`/dossiers/${dossierId}`);
  return { ok: true, message: 'Đã xóa bên tham gia.' };
}

// ─── Asset management actions ──────────────────────────────────────────────────

export async function actionAttachAssetToDossier(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const dossierId = formData.get('dossierId') as string;
  const assetId = formData.get('assetId') as string;
  const note = (formData.get('note') as string) || undefined;

  if (!dossierId || !assetId) {
    return { ok: false, message: 'Thiếu thông tin tài sản.' };
  }

  const result = await attachAssetToDossier(dossierId, assetId, note);
  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(`/dossiers/${dossierId}`);
  return { ok: true, message: 'Đã gắn tài sản vào hồ sơ.' };
}

export async function actionDetachAssetFromDossier(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const dossierAssetId = formData.get('dossierAssetId') as string;
  const dossierId = formData.get('dossierId') as string;

  if (!dossierAssetId) return { ok: false, message: 'Thiếu ID tài sản hồ sơ.' };

  const result = await detachAssetFromDossier(dossierAssetId);
  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(`/dossiers/${dossierId}`);
  return { ok: true, message: 'Đã gỡ tài sản khỏi hồ sơ.' };
}
