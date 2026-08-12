export type AssetType = 'LAND' | 'VEHICLE' | 'OTHER';

export interface LandAssetDetail {
  certificateNo: string | null;
  parcelNo: string | null;
  mapSheetNo: string | null;
  address: string | null;
  areaSqm: number | null;
  landUseType: string | null;
}

export interface VehicleAssetDetail {
  licensePlate: string | null;
  chassisNo: string | null;
  engineNo: string | null;
  brand: string | null;
  vehicleType: string | null;
  registrationNo: string | null;
}

export interface AssetSearchResult {
  id: string;
  assetType: AssetType;
  name: string;
  description: string | null;
  landDetail: LandAssetDetail | null;
  vehicleDetail: VehicleAssetDetail | null;
}

export interface DossierAssetItem {
  id: string;
  assetId: string;
  assetType: AssetType;
  name: string;
  description: string | null;
  note: string | null;
  sortOrder: number;
  landDetail: LandAssetDetail | null;
  vehicleDetail: VehicleAssetDetail | null;
}

export interface CreateLandAssetInput {
  name: string;
  description?: string;
  certificateNo?: string;
  parcelNo?: string;
  mapSheetNo?: string;
  address?: string;
  areaSqm?: number;
  landUseType?: string;
}

export interface CreateVehicleAssetInput {
  name: string;
  description?: string;
  licensePlate?: string;
  chassisNo?: string;
  engineNo?: string;
  brand?: string;
  vehicleType?: string;
  registrationNo?: string;
}
