import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { TablesInsert } from '@/types/database';
import type {
  AssetSearchResult,
  DossierAssetItem,
  CreateLandAssetInput,
  CreateVehicleAssetInput,
  AssetType,
} from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SB = any;

export interface AssetListFilters {
  searchQuery?: string;
  assetType?: AssetType;
  page?: number;
  pageSize?: number;
}

interface LandRow {
  certificate_no: string | null;
  parcel_no: string | null;
  map_sheet_no: string | null;
  address: string | null;
  land_area: string | null;
  land_use_purpose: string | null;
}

interface VehicleRow {
  license_plate: string | null;
  chassis_no: string | null;
  engine_no: string | null;
  brand: string | null;
  vehicle_type: string | null;
  registration_no: string | null;
}

interface AssetRow {
  id: string;
  asset_type: string;
  display_name: string;
  land_assets: LandRow | null;
  vehicle_assets: VehicleRow | null;
}

interface DossierAssetRow {
  id: string;
  asset_id: string;
  role_description: string | null;
  sort_order: number;
  assets: AssetRow | null;
}

function mapAsset(a: AssetRow): AssetSearchResult {
  const land = a.land_assets;
  const veh = a.vehicle_assets;

  return {
    id: a.id,
    assetType: (a.asset_type ?? 'OTHER') as AssetType,
    name: a.display_name,
    description: null,
    landDetail: land
      ? {
          certificateNo: land.certificate_no,
          parcelNo: land.parcel_no,
          mapSheetNo: land.map_sheet_no,
          address: land.address,
          areaSqm: land.land_area ? parseFloat(land.land_area) || null : null,
          landUseType: land.land_use_purpose,
        }
      : null,
    vehicleDetail: veh
      ? {
          licensePlate: veh.license_plate,
          chassisNo: veh.chassis_no,
          engineNo: veh.engine_no,
          brand: veh.brand,
          vehicleType: veh.vehicle_type,
          registrationNo: veh.registration_no,
        }
      : null,
  };
}

export async function getAllAssets(
  filters: AssetListFilters = {}
): Promise<{ items: AssetSearchResult[]; total: number }> {
  const supabase = await createClient();
  const page = filters.page ?? 1;
  const pageSize = Math.min(filters.pageSize ?? 20, 100);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('assets')
    .select(
      `
      id, asset_type, display_name,
      land_assets ( certificate_no, parcel_no, map_sheet_no, address, land_area, land_use_purpose ),
      vehicle_assets ( license_plate, chassis_no, engine_no, brand, vehicle_type, registration_no )
      `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (filters.assetType) {
    query = query.eq('asset_type', filters.assetType);
  }

  if (filters.searchQuery) {
    const q = filters.searchQuery.trim();
    query = query.ilike('display_name', `%${q}%`);
  }

  const { data, count, error } = await query;
  if (error || !data) return { items: [], total: 0 };

  return {
    items: (data as unknown as AssetRow[]).map(mapAsset),
    total: count ?? 0,
  };
}

export async function getAssetById(id: string): Promise<AssetSearchResult | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('assets')
    .select(
      `
      id, asset_type, display_name,
      land_assets ( certificate_no, parcel_no, map_sheet_no, address, land_area, land_use_purpose ),
      vehicle_assets ( license_plate, chassis_no, engine_no, brand, vehicle_type, registration_no )
      `
    )
    .eq('id', id)
    .single();

  if (error || !data) return null;
  return mapAsset(data as unknown as AssetRow);
}

export async function getAssetDossiers(assetId: string): Promise<
  Array<{
    dossierId: string;
    dossierCode: string;
    status: string;
    receivedAt: string;
    note: string | null;
  }>
> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('dossier_assets')
    .select(
      `
      dossier_id, role_description,
      dossiers!fk_dossier_assets_dossier ( id, dossier_code, status, received_at )
    `
    )
    .eq('asset_id', assetId);

  if (error || !data) return [];

  type Row = {
    dossier_id: string;
    role_description: string | null;
    dossiers: { id: string; dossier_code: string; status: string; received_at: string } | null;
  };

  return (data as unknown as Row[])
    .filter((r) => r.dossiers !== null)
    .map((r) => ({
      dossierId: r.dossiers!.id,
      dossierCode: r.dossiers!.dossier_code,
      status: r.dossiers!.status,
      receivedAt: r.dossiers!.received_at,
      note: r.role_description,
    }));
}

/**
 * Search assets by display_name, certificate no, parcel no, address, license plate, or VIN.
 */
export async function searchAssets(
  query: string,
  assetType?: AssetType,
  limit = 20
): Promise<AssetSearchResult[]> {
  const supabase = await createClient();
  const trimmed = query.trim();
  if (!trimmed) return [];

  let builder = supabase
    .from('assets')
    .select(
      `
      id, asset_type, display_name,
      land_assets ( certificate_no, parcel_no, map_sheet_no, address, land_area, land_use_purpose ),
      vehicle_assets ( license_plate, chassis_no, engine_no, brand, vehicle_type, registration_no )
      `
    )
    .ilike('display_name', `%${trimmed}%`)
    .limit(limit);

  if (assetType) builder = builder.eq('asset_type', assetType);

  const { data, error } = await builder;
  if (error || !data) return [];

  return (data as unknown as AssetRow[]).map(mapAsset);
}

/**
 * Create a land asset record.
 */
export async function createLandAsset(
  input: CreateLandAssetInput
): Promise<{ ok: true; assetId: string } | { ok: false; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Không xác thực được người dùng.' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('organization_id')
    .eq('id', user.id)
    .single();

  const orgId = (profile as unknown as { organization_id: string } | null)?.organization_id;
  if (!orgId) return { ok: false, message: 'Không tìm thấy tổ chức.' };

  const baseInsert: TablesInsert<'assets'> = {
    organization_id: orgId,
    asset_type: 'LAND',
    display_name: input.name,
  };

  const { data: asset, error: baseErr } = await (supabase as SB)
    .from('assets')
    .insert(baseInsert)
    .select('id')
    .single();

  if (baseErr || !asset)
    return { ok: false, message: baseErr?.message ?? 'Không thể tạo tài sản.' };
  const assetId = (asset as { id: string }).id;

  const landInsert: TablesInsert<'land_assets'> = {
    asset_id: assetId,
    certificate_no: input.certificateNo ?? null,
    parcel_no: input.parcelNo ?? null,
    map_sheet_no: input.mapSheetNo ?? null,
    address: input.address ?? null,
    land_area: input.areaSqm ? input.areaSqm.toString() : null,
    land_use_purpose: input.landUseType ?? null,
  };

  await (supabase as SB).from('land_assets').insert(landInsert);
  return { ok: true, assetId };
}

/**
 * Create a vehicle asset record.
 */
export async function createVehicleAsset(
  input: CreateVehicleAssetInput
): Promise<{ ok: true; assetId: string } | { ok: false; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Không xác thực được người dùng.' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('organization_id')
    .eq('id', user.id)
    .single();

  const orgId = (profile as unknown as { organization_id: string } | null)?.organization_id;
  if (!orgId) return { ok: false, message: 'Không tìm thấy tổ chức.' };

  const baseInsert: TablesInsert<'assets'> = {
    organization_id: orgId,
    asset_type: 'VEHICLE',
    display_name: input.name,
  };

  const { data: asset, error: baseErr } = await (supabase as SB)
    .from('assets')
    .insert(baseInsert)
    .select('id')
    .single();

  if (baseErr || !asset)
    return { ok: false, message: baseErr?.message ?? 'Không thể tạo tài sản.' };
  const assetId = (asset as { id: string }).id;

  const vehicleInsert: TablesInsert<'vehicle_assets'> = {
    asset_id: assetId,
    license_plate: input.licensePlate ?? null,
    chassis_no: input.chassisNo ?? null,
    engine_no: input.engineNo ?? null,
    brand: input.brand ?? null,
    vehicle_type: input.vehicleType ?? null,
    registration_no: input.registrationNo ?? null,
  };

  await (supabase as SB).from('vehicle_assets').insert(vehicleInsert);
  return { ok: true, assetId };
}

/**
 * Get assets attached to a dossier.
 */
export async function getDossierAssets(dossierId: string): Promise<DossierAssetItem[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('dossier_assets')
    .select(
      `
      id, asset_id, role_description, sort_order,
      assets (
        id, asset_type, display_name,
        land_assets ( certificate_no, parcel_no, map_sheet_no, address, land_area, land_use_purpose ),
        vehicle_assets ( license_plate, chassis_no, engine_no, brand, vehicle_type, registration_no )
      )
      `
    )
    .eq('dossier_id', dossierId)
    .order('sort_order', { ascending: true });

  if (error || !data) return [];

  return (data as unknown as DossierAssetRow[])
    .filter((da) => da.assets !== null)
    .map((da) => {
      const a = da.assets!;
      const mapped = mapAsset(a);
      return {
        id: da.id,
        assetId: a.id,
        assetType: mapped.assetType,
        name: mapped.name,
        description: mapped.description,
        note: da.role_description,
        sortOrder: da.sort_order,
        landDetail: mapped.landDetail,
        vehicleDetail: mapped.vehicleDetail,
      };
    });
}

/**
 * Attach an asset to a dossier.
 */
export async function attachAssetToDossier(
  dossierId: string,
  assetId: string,
  note?: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient();

  const insertData: TablesInsert<'dossier_assets'> = {
    dossier_id: dossierId,
    asset_id: assetId,
    role_description: note ?? null,
  };

  const { error } = await (supabase as SB).from('dossier_assets').insert(insertData);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

/**
 * Detach an asset from a dossier.
 */
export async function detachAssetFromDossier(
  dossierAssetId: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = await createClient();
  const { error } = await (supabase as SB).from('dossier_assets').delete().eq('id', dossierAssetId);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}
