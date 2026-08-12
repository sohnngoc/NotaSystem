-- =============================================================================
-- 00007_assets.sql
-- Asset records: base table plus typed sub-tables for land and vehicles.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- assets
-- Base asset record. Sub-type details stored in land_assets or vehicle_assets.
-- search_text populated by trigger fn_asset_search_trigger().
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assets (
  id               uuid        NOT NULL DEFAULT gen_random_uuid(),
  organization_id  uuid        NOT NULL,
  asset_type       text        NOT NULL,
  display_name     text        NOT NULL,
  search_text      text,
  metadata         jsonb       NOT NULL DEFAULT '{}',
  created_by       uuid,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  updated_by       uuid,

  CONSTRAINT pk_assets PRIMARY KEY (id),
  CONSTRAINT fk_assets_organization FOREIGN KEY (organization_id)
    REFERENCES organizations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_assets_created_by FOREIGN KEY (created_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_assets_updated_by FOREIGN KEY (updated_by)
    REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT chk_assets_type CHECK (
    asset_type IN ('LAND_HOUSE', 'VEHICLE', 'OTHER')
  )
);

COMMENT ON TABLE assets IS 'Base asset record. Typed details in land_assets or vehicle_assets.';

-- GIN index for fuzzy asset search
CREATE INDEX IF NOT EXISTS idx_assets_search_text
  ON assets USING gin (search_text gin_trgm_ops);

-- Auto-update updated_at
CREATE TRIGGER trg_assets_updated_at
  BEFORE UPDATE ON assets
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ---------------------------------------------------------------------------
-- land_assets
-- Detailed land / real estate asset data.
-- PK is also FK to assets(id) — one-to-one.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS land_assets (
  asset_id            uuid NOT NULL,
  certificate_no      text,
  certificate_book_no text,
  parcel_no           text,
  map_sheet_no        text,
  land_area           text,
  address             text,
  land_use_purpose    text,
  land_use_term       text,
  issued_by           text,
  issued_date         date,

  CONSTRAINT pk_land_assets PRIMARY KEY (asset_id),
  CONSTRAINT fk_land_assets_asset FOREIGN KEY (asset_id)
    REFERENCES assets(id) ON DELETE RESTRICT
);

COMMENT ON TABLE land_assets IS 'Land/real estate asset details. PK=FK to assets(id).';

CREATE INDEX IF NOT EXISTS idx_land_assets_certificate_no
  ON land_assets (certificate_no);

CREATE INDEX IF NOT EXISTS idx_land_assets_parcel_map
  ON land_assets (parcel_no, map_sheet_no);

-- ---------------------------------------------------------------------------
-- vehicle_assets
-- Detailed vehicle asset data.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vehicle_assets (
  asset_id         uuid NOT NULL,
  license_plate    text,
  chassis_no       text,
  engine_no        text,
  vehicle_type     text,
  brand            text,
  model_year       int,
  color            text,
  registration_no  text,

  CONSTRAINT pk_vehicle_assets PRIMARY KEY (asset_id),
  CONSTRAINT fk_vehicle_assets_asset FOREIGN KEY (asset_id)
    REFERENCES assets(id) ON DELETE RESTRICT
);

COMMENT ON TABLE vehicle_assets IS 'Vehicle asset details. PK=FK to assets(id).';

CREATE INDEX IF NOT EXISTS idx_vehicle_assets_license_plate
  ON vehicle_assets (license_plate);

CREATE INDEX IF NOT EXISTS idx_vehicle_assets_chassis_no
  ON vehicle_assets (chassis_no);

CREATE INDEX IF NOT EXISTS idx_vehicle_assets_engine_no
  ON vehicle_assets (engine_no);

-- ---------------------------------------------------------------------------
-- fn_asset_search_trigger
-- Builds search_text from asset type-specific fields.
-- Called by separate triggers on land_assets and vehicle_assets.
-- For the base assets table, we refresh when display_name changes.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_asset_search_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.search_text = fn_normalize_vietnamese(NEW.display_name);
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_assets_search_text
  BEFORE INSERT OR UPDATE OF display_name ON assets
  FOR EACH ROW EXECUTE FUNCTION fn_asset_search_trigger();

-- ---------------------------------------------------------------------------
-- fn_land_asset_search_sync_trigger
-- When land_asset fields change, update parent asset.search_text.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_land_asset_search_sync_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  _search_parts text[];
BEGIN
  _search_parts := ARRAY[
    NEW.address,
    NEW.certificate_no,
    NEW.parcel_no,
    NEW.map_sheet_no,
    NEW.land_use_purpose
  ];
  UPDATE assets
    SET search_text = fn_normalize_vietnamese(
      COALESCE(display_name, '') || ' ' ||
      array_to_string(
        ARRAY(SELECT unnest(_search_parts) WHERE unnest IS NOT NULL),
        ' '
      )
    )
  WHERE id = NEW.asset_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_land_assets_search_sync
  AFTER INSERT OR UPDATE ON land_assets
  FOR EACH ROW EXECUTE FUNCTION fn_land_asset_search_sync_trigger();

-- ---------------------------------------------------------------------------
-- fn_vehicle_asset_search_sync_trigger
-- When vehicle_asset fields change, update parent asset.search_text.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_vehicle_asset_search_sync_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  _search_parts text[];
BEGIN
  _search_parts := ARRAY[
    NEW.license_plate,
    NEW.chassis_no,
    NEW.engine_no,
    NEW.brand,
    NEW.vehicle_type
  ];
  UPDATE assets
    SET search_text = fn_normalize_vietnamese(
      COALESCE(display_name, '') || ' ' ||
      array_to_string(
        ARRAY(SELECT unnest(_search_parts) WHERE unnest IS NOT NULL),
        ' '
      )
    )
  WHERE id = NEW.asset_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_vehicle_assets_search_sync
  AFTER INSERT OR UPDATE ON vehicle_assets
  FOR EACH ROW EXECUTE FUNCTION fn_vehicle_asset_search_sync_trigger();
