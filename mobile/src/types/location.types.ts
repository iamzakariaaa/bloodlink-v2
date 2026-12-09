export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface SavedDonorLocation extends Coordinates {
  donorProfileId: string;
}

export interface DonorLocation extends SavedDonorLocation {
  createdAt: string;
  updatedAt: string;
}

export interface RemoveLocationResult {
  isLocationShared: boolean;
}