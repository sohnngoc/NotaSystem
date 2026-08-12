-- =============================================================================
-- 00013_intake_appointments.sql
-- Intake scheduling and in-app notification tables.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- appointments
-- Customer scheduling / walk-in intake.
-- Customers can be pre-registered (customer_id) or walk-in (customer_name/phone).
-- dossier_id links back when a dossier is created from this appointment.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS appointments (
  id                uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id   uuid        NOT NULL,
  branch_id         uuid,
  customer_id       uuid,
  customer_name     text,
  customer_phone    text,
  service_type_id   uuid,
  scheduled_at      timestamptz NOT NULL,
  status            text        NOT NULL DEFAULT 'SCHEDULED',
  note              text,
  dossier_id        uuid,
  created_by        uuid,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_appointments PRIMARY KEY (id),
  CONSTRAINT fk_appointments_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_appointments_branch FOREIGN KEY (branch_id)
    REFERENCES branches(id) ON DELETE RESTRICT,
  CONSTRAINT fk_appointments_customer FOREIGN KEY (customer_id)
    REFERENCES customers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_appointments_service_type FOREIGN KEY (service_type_id)
    REFERENCES service_types(id) ON DELETE RESTRICT,
  CONSTRAINT fk_appointments_dossier FOREIGN KEY (dossier_id)
    REFERENCES dossiers(id) ON DELETE SET NULL,
  CONSTRAINT fk_appointments_created_by FOREIGN KEY (created_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT chk_appointments_status CHECK (
    status IN (
      'SCHEDULED', 'CHECKED_IN', 'IN_PROGRESS',
      'COMPLETED', 'NO_SHOW', 'CANCELLED'
    )
  )
);

COMMENT ON TABLE appointments IS 'Customer intake scheduling. customer_id or walk-in name/phone for pre-registration.';

CREATE INDEX IF NOT EXISTS idx_appointments_org_branch_scheduled_at
  ON appointments (organization_id, branch_id, scheduled_at);

CREATE INDEX IF NOT EXISTS idx_appointments_org_status_scheduled_at
  ON appointments (organization_id, status, scheduled_at);

CREATE TRIGGER trg_appointments_updated_at
  BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- notifications
-- In-app notifications for staff. Phase 3+ feature, schema scaffolded now.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id               uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid        NOT NULL,
  recipient_id     uuid        NOT NULL,
  type             text        NOT NULL,
  title            text        NOT NULL,
  body             text,
  entity_type      text,
  entity_id        uuid,
  is_read          boolean     NOT NULL DEFAULT false,
  read_at          timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT pk_notifications PRIMARY KEY (id),
  CONSTRAINT fk_notifications_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_id)
    REFERENCES profiles(id) ON DELETE CASCADE
);

COMMENT ON TABLE notifications IS 'In-app notifications. Phase 3+ feature — schema scaffolded.';

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_read_created
  ON notifications (recipient_id, is_read, created_at DESC);
