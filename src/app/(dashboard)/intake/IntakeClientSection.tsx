'use client';

import { useState, useActionState, useTransition, useRef } from 'react';
import { actionCreateIntakeDossier } from '@/app/(dashboard)/actions';
import type {
  ServiceTypeOption,
  BranchOption,
  ProfileOption,
  AppointmentListItem,
} from '@/features/intake';
import { CustomerSearchPanel } from './CustomerSearchPanel';
import styles from './intake.module.css';

interface PartyRole {
  id: string;
  name: string;
  code: string;
}

interface Props {
  notaryTypes: ServiceTypeOption[];
  fastTypes: ServiceTypeOption[];
  branches: BranchOption[];
  profiles: ProfileOption[];
  partyRoles: PartyRole[];
  appointments: AppointmentListItem[];
}

type Tab = 'walkin' | 'appointment';

export function IntakeClientSection({
  notaryTypes,
  fastTypes,
  branches,
  profiles,
  partyRoles,
  appointments,
}: Props) {
  const [tab, setTab] = useState<Tab>('walkin');
  const [selectedServiceType, setSelectedServiceType] = useState<ServiceTypeOption | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const [state, formAction] = useActionState(actionCreateIntakeDossier, null);

  const allServiceTypes = [...notaryTypes, ...fastTypes];
  const pendingAppts = appointments.filter((a) => a.status === 'SCHEDULED');

  function handleSubmit(formData: FormData) {
    if (selectedCustomerId) formData.set('customerId', selectedCustomerId);
    if (selectedAppointmentId) formData.set('appointmentId', selectedAppointmentId);
    startTransition(() => formAction(formData));
  }

  return (
    <div className={styles.formCard}>
      {/* Tabs */}
      <div className={styles.tabs} role="tablist">
        <button
          role="tab"
          aria-selected={tab === 'walkin'}
          className={`${styles.tab} ${tab === 'walkin' ? styles.tabActive : ''}`}
          onClick={() => {
            setTab('walkin');
            setSelectedAppointmentId(null);
          }}
          type="button"
        >
          Khách vãng lai
        </button>
        <button
          role="tab"
          aria-selected={tab === 'appointment'}
          className={`${styles.tab} ${tab === 'appointment' ? styles.tabActive : ''}`}
          onClick={() => setTab('appointment')}
          type="button"
        >
          Từ lịch hẹn{' '}
          {pendingAppts.length > 0 && (
            <span className={styles.tabBadge}>{pendingAppts.length}</span>
          )}
        </button>
      </div>

      {/* Appointment picker */}
      {tab === 'appointment' && (
        <div className={styles.apptPicker}>
          {pendingAppts.length === 0 ? (
            <p className={styles.emptyNote}>Không có lịch hẹn chưa xử lý hôm nay.</p>
          ) : (
            pendingAppts.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`${styles.apptPickerItem} ${selectedAppointmentId === a.id ? styles.apptPickerItemSelected : ''}`}
                onClick={() => {
                  setSelectedAppointmentId(a.id);
                  if (a.customerId) setSelectedCustomerId(a.customerId);
                }}
              >
                <strong>{a.customerName ?? 'Khách hàng'}</strong>
                {a.customerPhone && <span> — {a.customerPhone}</span>}
                {a.serviceTypeName && (
                  <span className={styles.apptService}> · {a.serviceTypeName}</span>
                )}
              </button>
            ))
          )}
        </div>
      )}

      <form action={handleSubmit} ref={formRef} className={styles.form} id="intake-form">
        {/* Error */}
        {state && !state.ok && (
          <div className={styles.errorBanner} role="alert">
            {state.message}
          </div>
        )}

        {/* Service type */}
        <div className={styles.field}>
          <label htmlFor="serviceTypeId" className={styles.label}>
            Loại dịch vụ <span className={styles.required}>*</span>
          </label>
          <select
            id="serviceTypeId"
            name="serviceTypeId"
            className={styles.select}
            required
            onChange={(e) => {
              const st = allServiceTypes.find((s) => s.id === e.target.value) ?? null;
              setSelectedServiceType(st);
            }}
            defaultValue=""
          >
            <option value="" disabled>
              — Chọn loại dịch vụ —
            </option>
            {notaryTypes.length > 0 && (
              <optgroup label="Công chứng">
                {notaryTypes.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </optgroup>
            )}
            {fastTypes.length > 0 && (
              <optgroup label="Dịch vụ nhanh">
                {fastTypes.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        {/* Contract type — only for notary */}
        {selectedServiceType && !selectedServiceType.isFastService && (
          <div className={styles.field}>
            <label htmlFor="contractTypeId" className={styles.label}>
              Loại hợp đồng
            </label>
            <input
              id="contractTypeId"
              name="contractTypeId"
              className={styles.input}
              placeholder="UUID loại hợp đồng (nếu có)"
            />
          </div>
        )}

        {/* Branch */}
        {branches.length > 0 && (
          <div className={styles.field}>
            <label htmlFor="branchId" className={styles.label}>
              Chi nhánh
            </label>
            <select id="branchId" name="branchId" className={styles.select} defaultValue="">
              <option value="">— Chọn chi nhánh —</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Owner */}
        <div className={styles.field}>
          <label htmlFor="ownerId" className={styles.label}>
            Người phụ trách
          </label>
          <select id="ownerId" name="ownerId" className={styles.select} defaultValue="">
            <option value="">— Chọn người phụ trách —</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.displayName}
              </option>
            ))}
          </select>
        </div>

        {/* Customer */}
        <div className={styles.field}>
          <label className={styles.label}>Bên tham gia (khách hàng)</label>

          {selectedCustomerId ? (
            <div className={styles.selectedCustomer}>
              <span>✓ Đã chọn khách hàng</span>
              <button
                type="button"
                className={styles.btnLink}
                onClick={() => {
                  setSelectedCustomerId(null);
                  setShowNewCustomer(false);
                }}
              >
                Đổi
              </button>
            </div>
          ) : (
            <>
              <CustomerSearchPanel
                onSelect={(id) => {
                  setSelectedCustomerId(id);
                  setShowNewCustomer(false);
                }}
              />
              <div className={styles.orDivider}>hoặc</div>
              <button
                type="button"
                className={styles.btnOutline}
                onClick={() => setShowNewCustomer(!showNewCustomer)}
              >
                {showNewCustomer ? 'Ẩn form tạo mới' : '+ Tạo khách hàng mới'}
              </button>
            </>
          )}
        </div>

        {/* New customer inline form */}
        {showNewCustomer && !selectedCustomerId && (
          <div className={styles.newCustomerForm}>
            <div className={styles.field}>
              <label htmlFor="newCustomerFullName" className={styles.label}>
                Họ tên <span className={styles.required}>*</span>
              </label>
              <input
                id="newCustomerFullName"
                name="newCustomerFullName"
                className={styles.input}
                required
                placeholder="Nguyễn Văn A"
              />
            </div>
            <div className={styles.fieldRow}>
              <div className={styles.field}>
                <label htmlFor="newCustomerPhone" className={styles.label}>
                  Điện thoại
                </label>
                <input
                  id="newCustomerPhone"
                  name="newCustomerPhone"
                  className={styles.input}
                  placeholder="0912345678"
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="newCustomerDob" className={styles.label}>
                  Ngày sinh
                </label>
                <input
                  id="newCustomerDob"
                  name="newCustomerDob"
                  type="date"
                  className={styles.input}
                />
              </div>
            </div>
            <div className={styles.field}>
              <label htmlFor="newCustomerAddress" className={styles.label}>
                Địa chỉ
              </label>
              <input
                id="newCustomerAddress"
                name="newCustomerAddress"
                className={styles.input}
                placeholder="Số nhà, đường, phường, quận, tỉnh"
              />
            </div>
            <div className={styles.fieldRow}>
              <div className={styles.field}>
                <label htmlFor="newCustomerDocType" className={styles.label}>
                  Loại giấy tờ
                </label>
                <select
                  id="newCustomerDocType"
                  name="newCustomerDocType"
                  className={styles.select}
                  defaultValue=""
                >
                  <option value="">— Chọn —</option>
                  <option value="CCCD">CCCD</option>
                  <option value="CMND">CMND</option>
                  <option value="PASSPORT">Hộ chiếu</option>
                  <option value="BUSINESS_REG">Đăng ký kinh doanh</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="newCustomerDocNo" className={styles.label}>
                  Số giấy tờ
                </label>
                <input
                  id="newCustomerDocNo"
                  name="newCustomerDocNo"
                  className={styles.input}
                  placeholder="001234567890"
                />
              </div>
            </div>
          </div>
        )}

        {/* Party role */}
        {(selectedCustomerId || showNewCustomer) && partyRoles.length > 0 && (
          <div className={styles.field}>
            <label htmlFor="partyRoleId" className={styles.label}>
              Vai trò
            </label>
            <select id="partyRoleId" name="partyRoleId" className={styles.select} defaultValue="">
              <option value="">— Chọn vai trò —</option>
              {partyRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          className={styles.btnPrimary}
          disabled={isPending}
          id="intake-submit-btn"
        >
          {isPending ? 'Đang tạo hồ sơ...' : 'Tạo hồ sơ'}
        </button>
      </form>
    </div>
  );
}
