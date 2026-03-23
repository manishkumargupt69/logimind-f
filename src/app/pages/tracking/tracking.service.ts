import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import {
  Vehicle, PlaybackSession, VehicleEvent, TrackPoint,
  VehicleSummary, TrackingFilter
} from './tracking.model';

@Injectable({ providedIn: 'root' })
export class TrackingService {

  private readonly MOCK_VEHICLES: Vehicle[] = [
    {
      id: '1', vehicleNo: 'MH04JU5257', status: 'Stopped',
      lat: 19.0260, lng: 72.8957, speed: 0, ignition: false, heading: 45,
      vehicleType: 'Four Wheeler', segment: 'MSIL-OWN', container: 'TR9',
      fleet: 'MSIL B TR', owner: 'APML', customerName: 'Maruti Suzuki',
      statusDate: '23 Mar 26, 10:56 AM',
      gpsProvider: 'Axestrack', gpsStatus: 'Stopped',
      gpsDateTime: '23 Mar 26, 10:29 AM', receivedDateTime: '23 Mar 26, 10:29 AM',
      lastLocationTime: '23 Mar 26, 10:29 AM',
      address: 'APM Chowk, Dadar, Mumbai, Maharashtra',
      poi: 'APM Chowk', insidePoi: true,
      driver: 'HARI MANDAL', driverMobile: '9867132720',
      tripStatus: 'NA', lastUpdate: '20 Mar 2026 10:04',
      stoppedSince: '00 hrs:12 min', totalDistance: 113.9,
      runningTime: '3h 18m', stoppedTime: '20h 41m', alertCount: 0
    },
    {
      id: '2', vehicleNo: 'MH04JU5701', status: 'Running',
      lat: 19.0596, lng: 72.8295, speed: 52, ignition: true, heading: 90,
      vehicleType: 'Trailer', segment: 'MSIL-OWN', container: 'TR12',
      fleet: 'MSIL A TR', owner: 'APML', customerName: 'Maruti Suzuki',
      statusDate: '23 Mar 26, 10:15 AM',
      gpsProvider: 'Axestrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:15 AM', receivedDateTime: '23 Mar 26, 10:15 AM',
      lastLocationTime: '23 Mar 26, 10:15 AM',
      address: 'LBS Marg, Kurla West, Mumbai, Maharashtra',
      driver: 'RAVI KUMAR', driverMobile: '9823456789',
      tripStatus: 'In Transit', lastUpdate: '20 Mar 2026 10:15',
      totalDistance: 45.2, runningTime: '1h 20m', stoppedTime: '30m'
    },
    {
      id: '3', vehicleNo: 'MH01AB1234', status: 'Idle',
      lat: 19.0544, lng: 72.8402, speed: 0, ignition: true, heading: 180,
      vehicleType: 'Four Wheeler', segment: 'MSIL-MKT', container: '',
      fleet: 'MSIL C', owner: 'Vendor', customerName: 'Tata Motors',
      statusDate: '23 Mar 26, 10:10 AM',
      gpsProvider: 'Intellitrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:10 AM', receivedDateTime: '23 Mar 26, 10:10 AM',
      lastLocationTime: '23 Mar 26, 10:10 AM',
      address: 'Bandra East BKC, Mumbai, Maharashtra',
      driver: 'SURESH PATIL', driverMobile: '9812345678',
      tripStatus: 'Loading', lastUpdate: '20 Mar 2026 10:10',
      stoppedSince: '00 hrs:25 min', alertCount: 2
    },
    {
      id: '4', vehicleNo: 'MH02CD5678', status: 'Running',
      lat: 18.9988, lng: 72.8354, speed: 38, ignition: true, heading: 270,
      vehicleType: 'Heavy Truck', segment: 'MSIL-OWN', container: 'TR15',
      fleet: 'MSIL B TR', owner: 'APML', customerName: 'Maruti Suzuki',
      statusDate: '23 Mar 26, 10:18 AM',
      gpsProvider: 'Axestrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:18 AM', receivedDateTime: '23 Mar 26, 10:18 AM',
      lastLocationTime: '23 Mar 26, 10:18 AM',
      address: 'Worli Sea Link, Mumbai, Maharashtra',
      driver: 'AMIT SHARMA', driverMobile: '9834567890',
      tripStatus: 'In Transit', lastUpdate: '20 Mar 2026 10:18', totalDistance: 78.5
    },
    {
      id: '5', vehicleNo: 'MH03EF9012', status: 'Stopped',
      lat: 19.1136, lng: 72.8697, speed: 0, ignition: false, heading: 0,
      vehicleType: 'Four Wheeler', segment: 'MSIL-OWN', container: '',
      fleet: 'MSIL A', owner: 'APML', customerName: 'Honda Cars',
      statusDate: '23 Mar 26, 09:45 AM',
      gpsProvider: 'Trimble', gpsStatus: 'Stopped',
      gpsDateTime: '23 Mar 26, 09:45 AM', receivedDateTime: '23 Mar 26, 09:45 AM',
      lastLocationTime: '23 Mar 26, 09:45 AM',
      address: 'Andheri East MIDC, Mumbai, Maharashtra',
      driver: 'PRADEEP YADAV', driverMobile: '9845678901',
      tripStatus: 'Unloading', lastUpdate: '20 Mar 2026 09:45',
      stoppedSince: '00 hrs:32 min', alertCount: 1
    },
    {
      id: '6', vehicleNo: 'MH04GH3456', status: 'Running',
      lat: 19.1176, lng: 72.9059, speed: 65, ignition: true, heading: 135,
      vehicleType: 'Trailer', segment: 'MSIL-MKT', container: 'TR22',
      fleet: 'MSIL D TR', owner: 'Vendor', customerName: 'Maruti Suzuki',
      statusDate: '23 Mar 26, 10:20 AM',
      gpsProvider: 'Axestrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:20 AM', receivedDateTime: '23 Mar 26, 10:20 AM',
      lastLocationTime: '23 Mar 26, 10:20 AM',
      address: 'Powai Lake Road, Powai, Mumbai, Maharashtra',
      driver: 'DEEPAK SINGH', driverMobile: '9856789012',
      tripStatus: 'In Transit', lastUpdate: '20 Mar 2026 10:20', totalDistance: 156.8
    },
    {
      id: '7', vehicleNo: 'MH05IJ7890', status: 'Idle',
      lat: 19.2183, lng: 72.9781, speed: 0, ignition: true, heading: 225,
      vehicleType: 'Heavy Truck', segment: 'MSIL-OWN', container: '',
      fleet: 'MSIL B', owner: 'APML', customerName: 'Tata Motors',
      statusDate: '23 Mar 26, 10:05 AM',
      gpsProvider: 'Intellitrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:05 AM', receivedDateTime: '23 Mar 26, 10:05 AM',
      lastLocationTime: '23 Mar 26, 10:05 AM',
      address: 'Thane West Station Rd, Thane, Maharashtra',
      driver: 'MOHAN LAL', driverMobile: '9867890123',
      tripStatus: 'Waiting', lastUpdate: '20 Mar 2026 10:05',
      stoppedSince: '00 hrs:18 min'
    },
    {
      id: '8', vehicleNo: 'MH06KL2345', status: 'Running',
      lat: 19.0330, lng: 73.0297, speed: 48, ignition: true, heading: 45,
      vehicleType: 'Four Wheeler', segment: 'MSIL-OWN', container: '',
      fleet: 'MSIL A', owner: 'APML', customerName: 'Maruti Suzuki',
      statusDate: '23 Mar 26, 10:22 AM',
      gpsProvider: 'Axestrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:22 AM', receivedDateTime: '23 Mar 26, 10:22 AM',
      lastLocationTime: '23 Mar 26, 10:22 AM',
      address: 'Vashi Sector 30A, Navi Mumbai, Maharashtra',
      driver: 'RAJESH KUMAR', driverMobile: '9878901234',
      tripStatus: 'In Transit', lastUpdate: '20 Mar 2026 10:22', totalDistance: 89.3
    },
    {
      id: '9', vehicleNo: 'MH07MN6789', status: 'Offline',
      lat: 19.0176, lng: 72.8562, speed: 0, ignition: false, heading: 90,
      vehicleType: 'Trailer', segment: 'MSIL-MKT', container: 'TR31',
      fleet: 'MSIL C TR', owner: 'Vendor', customerName: 'Honda Cars',
      statusDate: '23 Mar 26, 09:00 AM',
      gpsProvider: 'Trimble', gpsStatus: 'Offline',
      gpsDateTime: '23 Mar 26, 09:00 AM', receivedDateTime: '23 Mar 26, 09:00 AM',
      lastLocationTime: '23 Mar 26, 09:00 AM',
      address: 'Worli, Mumbai, Maharashtra',
      driver: 'SANJAY MEHTA', driverMobile: '9889012345',
      tripStatus: 'NA', lastUpdate: '20 Mar 2026 10:00',
      stoppedSince: '01 hrs:05 min', alertCount: 3
    },
    {
      id: '10', vehicleNo: 'MH08OP1234', status: 'Idle',
      lat: 18.9093, lng: 72.8225, speed: 0, ignition: true, heading: 315,
      vehicleType: 'Four Wheeler', segment: 'MSIL-OWN', container: '',
      fleet: 'MSIL A', owner: 'APML', customerName: 'Maruti Suzuki',
      statusDate: '23 Mar 26, 10:08 AM',
      gpsProvider: 'Axestrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:08 AM', receivedDateTime: '23 Mar 26, 10:08 AM',
      lastLocationTime: '23 Mar 26, 10:08 AM',
      address: 'Colaba Causeway, Mumbai, Maharashtra',
      driver: 'VINOD TIWARI', driverMobile: '9890123456',
      tripStatus: 'Waiting', lastUpdate: '20 Mar 2026 10:08',
      stoppedSince: '00 hrs:42 min'
    },
    {
      id: '11', vehicleNo: 'MH09QR5678', status: 'Running',
      lat: 19.1873, lng: 72.8488, speed: 55, ignition: true, heading: 180,
      vehicleType: 'Heavy Truck', segment: 'MSIL-OWN', container: 'TR44',
      fleet: 'MSIL B TR', owner: 'APML', customerName: 'Maruti Suzuki',
      statusDate: '23 Mar 26, 10:25 AM',
      gpsProvider: 'Axestrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:25 AM', receivedDateTime: '23 Mar 26, 10:25 AM',
      lastLocationTime: '23 Mar 26, 10:25 AM',
      address: 'Malad West SV Rd, Mumbai, Maharashtra',
      driver: 'PRAKASH VERMA', driverMobile: '9901234567',
      tripStatus: 'In Transit', lastUpdate: '20 Mar 2026 10:25', totalDistance: 203.4
    },
    {
      id: '12', vehicleNo: 'MH10ST9012', status: 'Maintenance',
      lat: 19.2307, lng: 72.8567, speed: 0, ignition: false, heading: 270,
      vehicleType: 'Trailer', segment: 'MSIL-OWN', container: 'TR50',
      fleet: 'MSIL A TR', owner: 'APML', customerName: 'Maruti Suzuki',
      statusDate: '23 Mar 26, 08:00 AM',
      gpsProvider: 'Intellitrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 08:00 AM', receivedDateTime: '23 Mar 26, 08:00 AM',
      lastLocationTime: '23 Mar 26, 08:00 AM',
      address: 'Borivali East Workshop, Mumbai, Maharashtra',
      driver: 'RAMESH GUPTA', driverMobile: '9912345678',
      tripStatus: 'On Maintenance', lastUpdate: '20 Mar 2026 09:30',
      stoppedSince: '01 hrs:35 min'
    },
    {
      id: '13', vehicleNo: 'MH11UV3456', status: 'Running',
      lat: 19.1726, lng: 73.0288, speed: 42, ignition: true, heading: 90,
      vehicleType: 'Four Wheeler', segment: 'MSIL-MKT', container: '',
      fleet: 'MSIL C', owner: 'Vendor', customerName: 'Tata Motors',
      statusDate: '23 Mar 26, 10:28 AM',
      gpsProvider: 'Trimble', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:28 AM', receivedDateTime: '23 Mar 26, 10:28 AM',
      lastLocationTime: '23 Mar 26, 10:28 AM',
      address: 'Mulund West LBS Marg, Mumbai, Maharashtra',
      driver: 'ASHOK JOSHI', driverMobile: '9923456789',
      tripStatus: 'In Transit', lastUpdate: '20 Mar 2026 10:28', totalDistance: 67.1
    },
    {
      id: '14', vehicleNo: 'MH12WX7890', status: 'Idle',
      lat: 19.0748, lng: 73.0000, speed: 0, ignition: true, heading: 0,
      vehicleType: 'Heavy Truck', segment: 'MSIL-OWN', container: '',
      fleet: 'MSIL B', owner: 'APML', customerName: 'Honda Cars',
      statusDate: '23 Mar 26, 10:12 AM',
      gpsProvider: 'Axestrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:12 AM', receivedDateTime: '23 Mar 26, 10:12 AM',
      lastLocationTime: '23 Mar 26, 10:12 AM',
      address: 'Vashi Sector 17, Navi Mumbai, Maharashtra',
      driver: 'SUNIL PILLAI', driverMobile: '9934567890',
      tripStatus: 'Loading', lastUpdate: '20 Mar 2026 10:12',
      stoppedSince: '00 hrs:15 min'
    },
    {
      id: '15', vehicleNo: 'MH13YZ2345', status: 'Running',
      lat: 18.9894, lng: 73.1175, speed: 71, ignition: true, heading: 45,
      vehicleType: 'Trailer', segment: 'MSIL-OWN', container: 'TR62',
      fleet: 'MSIL D TR', owner: 'APML', customerName: 'Maruti Suzuki',
      statusDate: '23 Mar 26, 10:30 AM',
      gpsProvider: 'Axestrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:30 AM', receivedDateTime: '23 Mar 26, 10:30 AM',
      lastLocationTime: '23 Mar 26, 10:30 AM',
      address: 'Panvel NH-66, Raigad, Maharashtra',
      driver: 'MANOJ NAIR', driverMobile: '9945678901',
      tripStatus: 'In Transit', lastUpdate: '20 Mar 2026 10:30', totalDistance: 312.6
    },
    {
      id: '16', vehicleNo: 'NL01N1273', status: 'Stopped',
      lat: 18.5204, lng: 73.8567, speed: 0, ignition: false, heading: 180,
      vehicleType: 'Four Wheeler', segment: 'MSIL-OWN', container: 'TR9',
      fleet: 'MSIL B TR', owner: 'APML', customerName: 'Maruti Suzuki',
      statusDate: '23 Mar 26, 10:56 AM',
      gpsProvider: 'Axestrack', gpsStatus: 'Stopped',
      gpsDateTime: '23 Mar 26, 10:29 AM', receivedDateTime: '23 Mar 26, 10:29 AM',
      lastLocationTime: '23 Mar 26, 10:29 AM',
      address: 'Pune-Bengaluru Highway, Chandanahosahalli, Bangalore Rural, Karnataka',
      driver: '0', driverMobile: '',
      tripStatus: 'NA', lastUpdate: '23 Mar 2026 10:56',
      stoppedSince: '00 hrs:27 min'
    },
    {
      id: '17', vehicleNo: 'MH15CD0123', status: 'Stopped',
      lat: 19.1473, lng: 72.8545, speed: 0, ignition: false, heading: 135,
      vehicleType: 'Four Wheeler', segment: 'MSIL-MKT', container: '',
      fleet: 'MSIL A', owner: 'Vendor', customerName: 'Tata Motors',
      statusDate: '23 Mar 26, 10:02 AM',
      gpsProvider: 'Intellitrack', gpsStatus: 'Stopped',
      gpsDateTime: '23 Mar 26, 10:02 AM', receivedDateTime: '23 Mar 26, 10:02 AM',
      lastLocationTime: '23 Mar 26, 10:02 AM',
      address: 'Goregaon East JVLR, Mumbai, Maharashtra',
      driver: 'ARUN PATEL', driverMobile: '9967890123',
      tripStatus: 'Unloading', lastUpdate: '20 Mar 2026 10:02',
      stoppedSince: '00 hrs:28 min', alertCount: 1
    },
    {
      id: '18', vehicleNo: 'MH16EF4567', status: 'Running',
      lat: 19.0728, lng: 72.8826, speed: 33, ignition: true, heading: 270,
      vehicleType: 'Heavy Truck', segment: 'MSIL-OWN', container: 'TR77',
      fleet: 'MSIL C TR', owner: 'APML', customerName: 'Maruti Suzuki',
      statusDate: '23 Mar 26, 10:32 AM',
      gpsProvider: 'Axestrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:32 AM', receivedDateTime: '23 Mar 26, 10:32 AM',
      lastLocationTime: '23 Mar 26, 10:32 AM',
      address: 'Sion Circle, Mumbai, Maharashtra',
      driver: 'VIJAY RAO', driverMobile: '9978901234',
      tripStatus: 'In Transit', lastUpdate: '20 Mar 2026 10:32', totalDistance: 88.7
    },
    {
      id: '19', vehicleNo: 'MH17GH8901', status: 'Offline',
      lat: 19.0437, lng: 73.0619, speed: 0, ignition: false, heading: 90,
      vehicleType: 'Trailer', segment: 'MSIL-OWN', container: 'TR81',
      fleet: 'MSIL B TR', owner: 'APML', customerName: 'Honda Cars',
      statusDate: '23 Mar 26, 08:30 AM',
      gpsProvider: 'Trimble', gpsStatus: 'Offline',
      gpsDateTime: '23 Mar 26, 08:30 AM', receivedDateTime: '23 Mar 26, 08:30 AM',
      lastLocationTime: '23 Mar 26, 08:30 AM',
      address: 'Belapur CBD, Navi Mumbai, Maharashtra',
      driver: 'SURESH BABU', driverMobile: '9989012345',
      tripStatus: 'NA', lastUpdate: '20 Mar 2026 10:09',
      stoppedSince: '00 hrs:52 min'
    },
    {
      id: '20', vehicleNo: 'MH18IJ2345', status: 'Running',
      lat: 18.9610, lng: 72.8295, speed: 44, ignition: true, heading: 0,
      vehicleType: 'Four Wheeler', segment: 'MSIL-MKT', container: '',
      fleet: 'MSIL D', owner: 'Vendor', customerName: 'Tata Motors',
      statusDate: '23 Mar 26, 10:33 AM',
      gpsProvider: 'Intellitrack', gpsStatus: 'Active',
      gpsDateTime: '23 Mar 26, 10:33 AM', receivedDateTime: '23 Mar 26, 10:33 AM',
      lastLocationTime: '23 Mar 26, 10:33 AM',
      address: 'Mahalaxmi Race Course, Mumbai, Maharashtra',
      driver: 'DILIP SHAH', driverMobile: '9990123456',
      tripStatus: 'In Transit', lastUpdate: '20 Mar 2026 10:33', totalDistance: 134.2
    }
  ];

  getVehicles(): Observable<Vehicle[]> {
    return of(this.MOCK_VEHICLES).pipe(delay(200));
  }

  getFilteredVehicles(filter: Partial<TrackingFilter>): Observable<Vehicle[]> {
    const result = this.MOCK_VEHICLES.filter(v => {
      if (filter.vehicleNo && !v.vehicleNo.toLowerCase().includes(filter.vehicleNo.toLowerCase())) return false;
      if (filter.customerName && filter.customerName !== 'All' && v.customerName !== filter.customerName) return false;
      if (filter.owner && filter.owner !== 'All' && v.owner !== filter.owner) return false;
      if (filter.gpsProvider && filter.gpsProvider !== 'All' && v.gpsProvider !== filter.gpsProvider) return false;
      if (filter.runningStatus && filter.runningStatus !== 'All' && v.status !== filter.runningStatus) return false;
      if (filter.segment && filter.segment !== 'All' && v.segment !== filter.segment) return false;
      if (filter.fleet && filter.fleet !== 'All' && v.fleet !== filter.fleet) return false;
      return true;
    });
    return of(result).pipe(delay(200));
  }

  getVehicleSummary(): Observable<VehicleSummary> {
    const all = this.MOCK_VEHICLES;
    return of({
      totalVehicles: all.length,
      withGps: all.filter(v => v.gpsStatus !== 'No GPS').length,
      withoutGps: all.filter(v => v.gpsStatus === 'No GPS').length,
      running: all.filter(v => v.status === 'Running').length,
      stopped: all.filter(v => v.status === 'Stopped').length,
      offline: all.filter(v => v.status === 'Offline').length,
      onMaintenance: all.filter(v => v.status === 'Maintenance').length
    }).pipe(delay(100));
  }

  getDropdownOptions(): Observable<{
    customers: string[]; owners: string[];
    gpsProviders: string[]; segments: string[]; fleets: string[];
  }> {
    const all = this.MOCK_VEHICLES;
    const uniq = (arr: string[]) => ['All', ...Array.from(new Set(arr)).filter(Boolean)];
    return of({
      customers: uniq(all.map(v => v.customerName)),
      owners: uniq(all.map(v => v.owner)),
      gpsProviders: uniq(all.map(v => v.gpsProvider)),
      segments: uniq(all.map(v => v.segment)),
      fleets: uniq(all.map(v => v.fleet))
    });
  }

  getVehicleById(id: string): Observable<Vehicle | undefined> {
    return of(this.MOCK_VEHICLES.find(v => v.id === id));
  }

  getPlaybackData(vehicleId: string, startDate: Date, endDate: Date): Observable<PlaybackSession> {
    const vehicle = this.MOCK_VEHICLES.find(v => v.id === vehicleId);
    const points = this.generateMockRoutePoints(vehicle?.lat ?? 19.0260, vehicle?.lng ?? 72.8957);
    return of({
      vehicleId, vehicleNo: vehicle?.vehicleNo ?? '',
      startDate, endDate, points,
      runningTime: '3h 18m', totalDistance: 113.9,
      stoppedTime: '20h 41m', events: this.getMockEvents()
    }).pipe(delay(600));
  }

  private generateMockRoutePoints(startLat: number, startLng: number): TrackPoint[] {
    const points: TrackPoint[] = [];
    const baseTime = new Date(); baseTime.setHours(0, 0, 0, 0);
    const wp = [
      { lat: startLat, lng: startLng },
      { lat: startLat - 0.008, lng: startLng + 0.018 },
      { lat: startLat - 0.018, lng: startLng + 0.038 },
      { lat: startLat - 0.028, lng: startLng + 0.062 },
      { lat: startLat - 0.035, lng: startLng + 0.090 },
      { lat: startLat - 0.038, lng: startLng + 0.120 },
      { lat: startLat - 0.032, lng: startLng + 0.148 },
      { lat: startLat - 0.022, lng: startLng + 0.172 },
      { lat: startLat - 0.008, lng: startLng + 0.195 },
      { lat: startLat + 0.005, lng: startLng + 0.210 }
    ];
    let min = 0;
    for (let i = 0; i < wp.length - 1; i++) {
      const from = wp[i], to = wp[i + 1], stop = i === 2 || i === 5;
      const steps = stop ? 30 : 20, spd = stop ? 0 : Math.floor(30 + Math.random() * 45);
      const evType = stop ? 'stopped' : (i % 4 === 3 ? 'idle' : 'running');
      for (let j = 0; j < steps; j++) {
        const r = j / steps, jt = 0.0002;
        points.push({
          lat: from.lat + (to.lat - from.lat) * r + (Math.random() - 0.5) * jt,
          lng: from.lng + (to.lng - from.lng) * r + (Math.random() - 0.5) * jt,
          timestamp: new Date(baseTime.getTime() + min * 60000),
          speed: stop ? 0 : spd + Math.floor((Math.random() - 0.5) * 10),
          ignition: !stop, eventType: evType as 'running' | 'stopped' | 'idle',
          location: `Waypoint ${i + 1}`
        });
        min += stop ? 4 : 1.5;
      }
    }
    return points;
  }

  private getMockEvents(): VehicleEvent[] {
    return [
      { id: 1, type: 'movement', timestamp: '19th Mar, 2026 15:00 PM', duration: '1 Hour, 23 Mins', distance: 55, location: 'APM Chowk#Inside POI', description: 'Ran for 1 Hour, 23 Mins' },
      { id: 2, type: 'stoppage', timestamp: '19th Mar, 2026 12:02 PM', duration: '2 Hours, 58 Mins', location: 'Lower Parel Bridge, Parel, Mumbai', description: 'Stopped for 2 Hours 58 Mins', stopNumber: 2 },
      { id: 3, type: 'movement', timestamp: '19th Mar, 2026 09:00 AM', duration: '3 Hours, 02 Mins', distance: 38, location: 'Dadar, Mumbai', description: 'Ran for 3 Hours, 02 Mins' },
      { id: 4, type: 'alert', timestamp: '19th Mar, 2026 05:30 AM', location: 'Sion, Mumbai', description: 'Overspeed Alert: 95 km/h' }
    ];
  }
}
