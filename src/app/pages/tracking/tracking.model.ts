export type VehicleStatus = 'Running' | 'Idle' | 'Stopped' | 'Offline' | 'Maintenance';
export type GpsStatus = 'Active' | 'Stopped' | 'No GPS' | 'Offline';
export type FilterTab = 'All' | 'Running' | 'Idle' | 'Stopped' | 'Offline' | 'Maintenance';
export type PlaybackSpeed = 1 | 2 | 5 | 10;
export type MapType = 'map' | 'satellite';

export interface Vehicle {
  id: string;
  vehicleNo: string;
  status: VehicleStatus;
  lat: number;
  lng: number;
  speed: number;
  ignition: boolean;
  heading: number;
  alertCount?: number;

  // Section 1 – Vehicle Info
  vehicleType: string;
  segment: string;
  container: string;
  fleet: string;
  owner: string;
  customerName: string;
  statusDate: string;

  // Section 2 – GPS Info
  gpsProvider: string;
  gpsStatus: GpsStatus;
  gpsDateTime: string;
  receivedDateTime: string;
  lastLocationTime: string;
  address: string;
  poi?: string;
  insidePoi?: boolean;

  // Section 3 – Trip Info
  driver: string;
  driverMobile: string;
  tripStatus: string;
  lastUpdate: string;
  stoppedSince?: string;
  totalDistance?: number;
  runningTime?: string;
  stoppedTime?: string;
}

export interface TrackPoint {
  lat: number;
  lng: number;
  timestamp: Date;
  speed: number;
  ignition: boolean;
  location?: string;
  eventType: 'running' | 'stopped' | 'idle';
}

export interface PlaybackSession {
  vehicleId: string;
  vehicleNo: string;
  startDate: Date;
  endDate: Date;
  points: TrackPoint[];
  runningTime: string;
  totalDistance: number;
  stoppedTime: string;
  events: VehicleEvent[];
}

export interface VehicleEvent {
  id: number;
  type: 'movement' | 'stoppage' | 'alert' | 'diagnostic';
  timestamp: string;
  duration?: string;
  distance?: number;
  location: string;
  description: string;
  stopNumber?: number;
}

export interface VehicleCounts {
  all: number;
  running: number;
  idle: number;
  stopped: number;
  offline: number;
  maintenance: number;
}

export interface VehicleSummary {
  totalVehicles: number;
  withGps: number;
  withoutGps: number;
  running: number;
  stopped: number;
  offline: number;
  onMaintenance: number;
}

export interface TrackingFilter {
  vehicleNo: string;
  customerName: string;
  owner: string;
  gpsProvider: string;
  runningStatus: string;
  vehicleStatus: string;
  segment: string;
  fleet: string;
  startDate: Date | null;
  endDate: Date | null;
}

export const STATUS_COLORS: Record<string, string> = {
  Running: '#22c55e',
  Idle: '#f59e0b',
  Stopped: '#ef4444',
  Offline: '#6b7280',
  Maintenance: '#8b5cf6'
};

export const GPS_STATUS_COLORS: Record<string, string> = {
  Active: '#22c55e',
  Stopped: '#ef4444',
  'No GPS': '#6b7280',
  Offline: '#f59e0b'
};
