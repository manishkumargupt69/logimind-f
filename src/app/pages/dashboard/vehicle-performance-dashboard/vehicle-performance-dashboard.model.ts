export interface VehicleStatusBySegment {
  segmentId: string;
  segmentName: string;
  total: number;
  tripLoaded: number;
  tripEmpty: number;
  dna: number;
  maintenance: number;
  available: number;
  other: number;
  [key: string]: any;
}

export interface VehicleStatusOverview {
  totalVehicles: number;
  tripLoaded: number;
  tripEmpty: number;
  dna: number;
  maintenance: number;
  available: number;
  other: number;
  bySegment: VehicleStatusBySegment[];
}

export interface KmRunOverall {
  totalVehicles: number;
  activeVehicles: number;
  loadedKm: number;
  emptyKm: number;
  totalKm: number;
  loadedRunPercent: number;
  emptyRunPercent: number;
}

export interface KmRunBySegment {
  segmentId: string;
  segmentName: string;
  totalVehicles: number;
  activeVehicles: number;
  loadedKm: number;
  emptyKm: number;
  totalKm: number;
  loadedRunPercent: number;
  emptyRunPercent: number;
  [key: string]: any;
}

export interface KmRunAnalytics {
  overall: KmRunOverall;
  bySegment: KmRunBySegment[];
}

export interface VehiclePerformanceDashboardData {
  period?: string;
  startDate?: string;
  endDate?: string;
  vehicleStatusOverview: VehicleStatusOverview;
  kmRunAnalytics: KmRunAnalytics;
}

export interface VehiclePerformanceDashboardResponse {
  status: string;
  message: string;
  data: VehiclePerformanceDashboardData;
}
