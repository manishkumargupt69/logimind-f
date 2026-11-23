export interface VehicleOverview {
  totalVehicles: number;
  withGps: number;
  withoutGps: number;
}

export interface DocumentExpirySegment {
  segmentId?: string;
  segmentName?: string;
  id?: string;
  name?: string;
  segment?: string;
  total?: number;
  expired?: number;
  expiringSoon?: number;
  expiringIn1Week?: number;
  expiringIn2Weeks?: number;
  expiringIn1Month?: number;
  valid?: number;
  [key: string]: any;
}

export interface DocumentExpiryRawItem {
  total?: number;
  expired?: number;
  expiringSoon?: number;
  expiringIn1Week?: number;
  expiringIn2Weeks?: number;
  expiringIn1Month?: number;
  valid?: number;
  bySegment?: DocumentExpirySegment[];
  [key: string]: any;
}

export interface DocumentCardItem {
  key: string;
  label: string;
  icon: string;
  color: string;
  bgColor: string;
  total: number;
  expired: number;
  expiringSoon: number;
  expiringIn1Week?: number;
  expiringIn2Weeks?: number;
  expiringIn1Month?: number;
  hasDetailedExpiry?: boolean;
  valid: number;
}

export type DocumentExpiriesRaw = Record<string, DocumentExpiryRawItem>;

export interface GpsLiveOverview {
  totalDevices: number;
  running: number;
  stopped: number;
  offline: number;
}

export interface VendorWiseLiveStatus {
  vendor: string;
  totalDevices: number;
  running: number;
  stopped: number;
  offline: number;
}

export interface VendorWisePerformance {
  vendor: string;
  period?: string;
  totalDevices: number;
  totalHrs: number;
  onlineHrs: number;
  onlinePercent: number;
  offlineHrs: number;
  offlinePercent: number;
}

export interface GpsDevicesSummary {
  liveOverview: GpsLiveOverview;
  vendorWiseLiveStatus: VendorWiseLiveStatus[];
  vendorWisePerformance: VendorWisePerformance[];
}

export interface VehicleMasterDashboardData {
  vehicleOverview: VehicleOverview;
  documentExpiries: DocumentExpiriesRaw;
  gpsDevices: GpsDevicesSummary;
}

export interface VehicleMasterDashboardResponse {
  status: string;
  message: string;
  data: VehicleMasterDashboardData;
}

export interface SegmentOption {
  label: string;
  value: string;
  ids?: string[];
  names?: string[];
}
