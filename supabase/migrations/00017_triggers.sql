-- =============================================================================
-- 00017_triggers.sql
-- Additional audit triggers for legally-sensitive tables.
-- All audit triggers are SECURITY DEFINER so they can INSERT into audit_logs
-- regardless of the calling user's direct permissions.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- fn_audit_trigger
-- Generic audit trigger function. Inserts a row into audit_logs on
-- INSERT, UPDATE, or DELETE. SECURITY DEFINER to bypass RLS on audit_logs.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_audit_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO audit_logs (
    organization_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    before_data,
    after_data,
    created_at
  ) VALUES (
    COALESCE(
      CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN OLD.organization_id ELSE NULL::uuid END,
      CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN NEW.organization_id ELSE NULL::uuid END
    ),
    auth.uid(),
    TG_TABLE_NAME || '_' || TG_OP,
    TG_TABLE_NAME,
    COALESCE(
      CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN NEW.id ELSE NULL::uuid END,
      CASE WHEN TG_OP = 'DELETE' THEN OLD.id ELSE NULL::uuid END
    ),
    CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END,
    now()
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- ---------------------------------------------------------------------------
-- Audit triggers on legally-sensitive tables
-- (dossiers, issued_numbers, payments, period_closings)
-- Per DATABASE_ARCHITECTURE.md §11.2
-- ---------------------------------------------------------------------------

-- dossiers: detect status mutations that bypass rpc_transition_dossier()
CREATE TRIGGER trg_audit_dossiers_status
  AFTER UPDATE OF status ON dossiers
  FOR EACH ROW EXECUTE FUNCTION fn_audit_trigger();

-- dossiers: detect creation (defense-in-depth)
CREATE TRIGGER trg_audit_dossiers_insert
  AFTER INSERT ON dossiers
  FOR EACH ROW EXECUTE FUNCTION fn_audit_trigger();

-- issued_numbers: every issuance and void is legally sensitive
-- NOTE: issued_numbers has no organization_id column — resolved via sequence_id → number_sequences
CREATE OR REPLACE FUNCTION fn_audit_trigger_issued_numbers()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _org_id uuid;
BEGIN
  -- Resolve org_id via the number sequence
  SELECT ns.organization_id INTO _org_id
    FROM number_sequences ns
   WHERE ns.id = COALESCE(NEW.sequence_id, OLD.sequence_id);

  INSERT INTO audit_logs (
    organization_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    before_data,
    after_data,
    created_at
  ) VALUES (
    _org_id,
    auth.uid(),
    'issued_numbers_' || TG_OP,
    'issued_number',
    COALESCE(NEW.id, OLD.id),
    CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END,
    now()
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_audit_issued_numbers_insert
  AFTER INSERT ON issued_numbers
  FOR EACH ROW EXECUTE FUNCTION fn_audit_trigger_issued_numbers();

CREATE TRIGGER trg_audit_issued_numbers_update
  AFTER UPDATE ON issued_numbers
  FOR EACH ROW EXECUTE FUNCTION fn_audit_trigger_issued_numbers();

-- payments: every payment creation and void
CREATE TRIGGER trg_audit_payments_insert
  AFTER INSERT ON payments
  FOR EACH ROW EXECUTE FUNCTION fn_audit_trigger();

CREATE TRIGGER trg_audit_payments_update
  AFTER UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION fn_audit_trigger();

-- period_closings: closing and reopening
CREATE TRIGGER trg_audit_period_closings_insert
  AFTER INSERT ON period_closings
  FOR EACH ROW EXECUTE FUNCTION fn_audit_trigger();

CREATE TRIGGER trg_audit_period_closings_update
  AFTER UPDATE ON period_closings
  FOR EACH ROW EXECUTE FUNCTION fn_audit_trigger();
