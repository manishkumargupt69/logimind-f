export interface DriverRegistrationStatus {
  totalDrivers: number;
  inactive: number;
  guarantorNotAssigned: number;
  guarantorPendingVerification: number;
  guarantorVerified: number;
  blacklisted: number;
}

export interface DriverPerformanceOverall {
  totalDrivers: number;
  activeDrivers: number;
  totalTrips: number;
  loadedKm: number;
  emptyKm: number;
  totalKm: number;
  emptyRunPercent: number;
  licenseExpiringIn1Month: number;
}

export interface DriverItem {
  driverId: string;
  driverName: string;
  driverCode: string;
  mobile: string;
  licenseNumber: string;
  licenseValidTill: string | null;
  isLicenseExpiringIn1Month: boolean;
  status: string;
  trips: number;
  loadedKm: number;
  emptyKm: number;
  totalKm: number;
  emptyRunPercent: number;
}

export interface DriverPerformanceSummary {
  overall: DriverPerformanceOverall;
  drivers: DriverItem[];
}

export interface DriverDashboardData {
  period?: string;
  startDate?: string;
  endDate?: string;
  registrationStatus: DriverRegistrationStatus;
  driverPerformance: DriverPerformanceSummary;
}

export interface DriverDashboardResponse {
  status: string;
  message: string;
  data: DriverDashboardData;
}

export interface DriverDashboardFilterPayload {
  startDate?: string;
  endDate?: string;
  includeEmpty?: boolean;
}

export type DatePresetKey = 'today' | 'thisWeek' | 'thisMonth' | 'qtr' | 'year' | 'custom';

export interface QuickDatePreset {
  key: string;
  label: string;
}

export interface RegistrationCardItem {
  key: string;
  label: string;
  icon: string;
  count: number;
  percent: string;
  color: string;
  bgColor: string;
  borderColor: string;
  badgeClass: string;
  badgeLabel: string;
}

export interface DropdownFilterOption {
  label: string;
  value: string;
}
