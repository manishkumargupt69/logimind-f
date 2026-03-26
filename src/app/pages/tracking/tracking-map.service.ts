// src/app/pages/tracking/tracking-map.service.ts

import { Injectable, NgZone } from '@angular/core';
const L = (window as any).L;
import {
  Vehicle, PlaybackSession, TrackPoint,
  STATUS_COLORS, PlaybackSpeed,
  PlaybackProgress, buildCumulativeDistances, haversineKm
} from '@/pages/tracking/tracking.model';

@Injectable()
export class TrackingMapService {
  private map: L.Map | null = null;
  private clusterGroup: any = null;
  private tileLayer: L.TileLayer | null = null;
  private markers = new Map<string, L.Marker>();
  private vehicleDataMap = new Map<string, Vehicle>();

  // ── Playback
  private playbackMarker: L.Marker | null = null;
  private playbackPolylineFull: L.Polyline | null = null;
  private playbackPolylineCovered: L.Polyline | null = null;
  private arrowMarkers: L.Marker[] = [];
  private playbackTimer: ReturnType<typeof setInterval> | null = null;
  private currentPointIndex = 0;
  private playbackSession: PlaybackSession | null = null;
  private cumulativeDistances: number[] = [];

  // ── Callbacks
  private onMarkerClickCb?: (vehicle: Vehicle) => void;
  private onPlaybackProgressCb?: (data: PlaybackProgress) => void;
  private onPlaybackEndCb?: () => void;
  private readonly INDIA_BOUNDS = L.latLngBounds(
    [6.5546, 68.1114],
    [35.6745, 97.3956]
  );

  private readonly TILE_LAYERS = {
    map: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
  };

  constructor(private ngZone: NgZone) {}

  // ─── Init ──────────────────────────────────────────────────────────────────

  initMap(containerId: string): void {
    if (this.map) { this.map.remove(); }

    this.map = L.map(containerId, {
      center: [22.5, 79],
      zoom: 5,
      zoomControl: true,
      attributionControl: false
    });

    this.tileLayer = L.tileLayer(this.TILE_LAYERS.map, {
      maxZoom: 19, attribution: '© OpenStreetMap'
    }).addTo(this.map);

    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(this.map);
    this.initClusterGroup();
    this.fitIndia();
  }

  private initClusterGroup(): void {
    // Use global window.L for cluster check (Angular bundles may scope L differently)
    const LGlobal = (window as any).L ?? L;

    if (typeof LGlobal.markerClusterGroup !== 'function') {
      console.warn('MarkerCluster not available — using plain layer group fallback');
      this.clusterGroup = L.layerGroup().addTo(this.map!);
      return;
    }

    this.clusterGroup = LGlobal.markerClusterGroup({
      chunkedLoading: true,
      maxClusterRadius: 20,
      disableClusteringAtZoom: 16,   // show individual only at very high zoom
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      iconCreateFunction: (cluster: any) => this.buildClusterIcon(cluster)
    });

    this.map!.addLayer(this.clusterGroup);
  }

  // ─── Callbacks ────────────────────────────────────────────────────────────

  onMarkerClick(cb: (v: Vehicle) => void): void { this.onMarkerClickCb = cb; }
  onPlaybackProgress(cb: (d: PlaybackProgress) => void): void { this.onPlaybackProgressCb = cb; }
  onPlaybackEnd(cb: () => void): void { this.onPlaybackEndCb = cb; }

  // ─── Vehicle Markers ──────────────────────────────────────────────────────

  addVehicles(vehicles: Vehicle[]): void {
    if (!this.clusterGroup) return;
    // Clear all layers
    if (typeof this.clusterGroup.clearLayers === 'function') {
      this.clusterGroup.clearLayers();
    }
    this.markers.clear();
    this.vehicleDataMap.clear();

    vehicles.forEach(v => {
      this.vehicleDataMap.set(v.id, v);
      const marker = this.buildVehicleMarker(v);
      this.markers.set(v.id, marker);
      this.clusterGroup.addLayer(marker);
    });
  }

  zoomToVehicle(vehicle: Vehicle): void {
    if (!this.map) return;
    this.map.flyTo([vehicle.lat, vehicle.lng], 16, { animate: true, duration: 1.2 });
    setTimeout(() => {
      const marker = this.markers.get(vehicle.id);
      if (marker) marker.openPopup();
    }, 1300);
  }

  fitAllVehicles(options: { fallbackToIndia?: boolean; maxZoom?: number } = {}): void {
    if (!this.map) return;
    if (this.markers.size > 0) {
      const latlngs = Array.from(this.markers.values()).map(m => m.getLatLng());
      this.map.fitBounds(L.latLngBounds(latlngs), {
        padding: [50, 50],
        maxZoom: options.maxZoom ?? 14
      });
      return;
    }
    if (options.fallbackToIndia) {
      this.fitIndia();
    }
  }

  fitIndia(): void {
    if (!this.map) return;
    this.map.fitBounds(this.INDIA_BOUNDS, { padding: [50, 50], maxZoom: 6 });
  }

  // ─── Map Type ─────────────────────────────────────────────────────────────

  setMapType(type: 'map' | 'satellite'): void {
    if (!this.map || !this.tileLayer) return;
    this.map.removeLayer(this.tileLayer);
    this.tileLayer = L.tileLayer(this.TILE_LAYERS[type], { maxZoom: 19 }).addTo(this.map);
    if (this.tileLayer) {
      this.tileLayer.bringToBack();
    }
  }

  // ─── Playback ─────────────────────────────────────────────────────────────

  startPlayback(session: PlaybackSession, speed: PlaybackSpeed): void {
    this.stopPlayback();
    this.playbackSession = session;
    this.currentPointIndex = 0;

    if (!this.map || session.points.length === 0) return;

    this.cumulativeDistances = buildCumulativeDistances(session.points);
    const totalKm = this.cumulativeDistances[this.cumulativeDistances.length - 1];

    const latlngs: [number, number][] = session.points.map(p => [p.lat, p.lng]);

    // Full route — light dashed grey
    this.playbackPolylineFull = L.polyline(latlngs, {
      color: '#9ca3af', weight: 3, opacity: 0.5, dashArray: '7,7'
    }).addTo(this.map);

    // Covered route — thick dark blue
    this.playbackPolylineCovered = L.polyline([], {
      color: '#1d4ed8', weight: 5, opacity: 0.95
    }).addTo(this.map);

    if (this.map && this.playbackPolylineFull) {
      this.map.fitBounds(this.playbackPolylineFull.getBounds(), { padding: [60, 60] });
    }

    // Arrow markers along route
    this.addRouteArrows(session.points);

    const firstPt = session.points[0];
    this.playbackMarker = L.marker([firstPt.lat, firstPt.lng], {
      icon: this.buildPlaybackTruckIcon(firstPt.speed, firstPt.eventType, 0),
      zIndexOffset: 1000
    }).addTo(this.map);

    this.runPlaybackInterval(speed, totalKm);
  }

  private addRouteArrows(points: TrackPoint[]): void {
    if (!this.map) return;
    const step = Math.max(1, Math.floor(points.length / 12));
    for (let i = step; i < points.length - 1; i += step) {
      const p1 = points[i];
      const p2 = points[i + 1] ?? points[i];
      const angle = this.bearing(p1.lat, p1.lng, p2.lat, p2.lng);
      const arrow = L.marker([p1.lat, p1.lng], {
        icon: this.buildArrowIcon(angle),
        interactive: false,
        zIndexOffset: 500
      }).addTo(this.map);
      this.arrowMarkers.push(arrow);
    }
  }

  private bearing(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const toRad = (d: number) => d * Math.PI / 180;
    const dLng = toRad(lng2 - lng1);
    const y = Math.sin(dLng) * Math.cos(toRad(lat2));
    const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
      Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  private buildArrowIcon(angleDeg: number): L.DivIcon {
    return L.divIcon({
      html: `<div style="
        width:0; height:0;
        border-left: 5px solid transparent;
        border-right: 5px solid transparent;
        border-bottom: 11px solid #1d4ed8;
        transform: rotate(${angleDeg}deg);
        opacity: 0.85;
      "></div>`,
      iconSize: [10, 11],
      iconAnchor: [5, 5],
      className: 'route-arrow-icon'
    });
  }

  private runPlaybackInterval(speed: PlaybackSpeed, totalKm: number): void {
    const intervalMs = Math.max(80, 400 / speed);

    this.playbackTimer = setInterval(() => {
      if (!this.playbackSession) { this.stopPlayback(); return; }

      const len = this.playbackSession.points.length;
      if (this.currentPointIndex >= len) {
        this.stopPlayback();
        this.ngZone.run(() => this.onPlaybackEndCb?.());
        return;
      }

      const pt = this.playbackSession.points[this.currentPointIndex];
      const nextPt = this.playbackSession.points[Math.min(this.currentPointIndex + 1, len - 1)];

      this.playbackMarker?.setLatLng([pt.lat, pt.lng]);

      // heading for rotation
      const angle = this.bearing(pt.lat, pt.lng, nextPt.lat, nextPt.lng);
      this.playbackMarker?.setIcon(this.buildPlaybackTruckIcon(pt.speed, pt.eventType, angle));

      // Covered polyline
      const traveled: [number, number][] = this.playbackSession.points
        .slice(0, this.currentPointIndex + 1).map(p => [p.lat, p.lng]);
      this.playbackPolylineCovered?.setLatLngs(traveled);

      const coveredKm = parseFloat((this.cumulativeDistances[this.currentPointIndex] ?? 0).toFixed(2));
      const remainingKm = parseFloat((totalKm - coveredKm).toFixed(2));
      const progress = Math.round((this.currentPointIndex / (len - 1)) * 100);

      this.ngZone.run(() => this.onPlaybackProgressCb?.({
        progress, point: pt,
        coveredKm, remainingKm, totalKm: parseFloat(totalKm.toFixed(2))
      }));

      this.currentPointIndex++;
    }, intervalMs);
  }

  pausePlayback(): void {
    if (this.playbackTimer) { clearInterval(this.playbackTimer); this.playbackTimer = null; }
  }

  resumePlayback(speed: PlaybackSpeed): void {
    const totalKm = this.cumulativeDistances[this.cumulativeDistances.length - 1] ?? 0;
    this.runPlaybackInterval(speed, totalKm);
  }

  stopPlayback(): void {
    this.pausePlayback();
    this.currentPointIndex = 0;
    this.clearPlaybackLayers();
    this.playbackSession = null;
    this.cumulativeDistances = [];
  }

  seekPlayback(progressPct: number): void {
    if (!this.playbackSession) return;
    const idx = Math.floor((progressPct / 100) * (this.playbackSession.points.length - 1));
    this.currentPointIndex = idx;
    const pt = this.playbackSession.points[idx];
    const totalKm = this.cumulativeDistances[this.cumulativeDistances.length - 1] ?? 0;
    const coveredKm = parseFloat((this.cumulativeDistances[idx] ?? 0).toFixed(2));

    this.playbackMarker?.setLatLng([pt.lat, pt.lng]);
    this.playbackMarker?.setIcon(this.buildPlaybackTruckIcon(pt.speed, pt.eventType, 0));

    const traveled: [number, number][] = this.playbackSession.points
      .slice(0, idx + 1).map(p => [p.lat, p.lng]);
    this.playbackPolylineCovered?.setLatLngs(traveled);

    this.ngZone.run(() => this.onPlaybackProgressCb?.({
      progress: progressPct, point: pt,
      coveredKm, remainingKm: parseFloat((totalKm - coveredKm).toFixed(2)),
      totalKm: parseFloat(totalKm.toFixed(2))
    }));
  }

  setPlaybackMode(isPlayback: boolean): void {
    if (isPlayback) {
      if (typeof this.clusterGroup.clearLayers === 'function') this.clusterGroup.clearLayers();
    } else {
      this.markers.forEach(marker => this.clusterGroup?.addLayer(marker));
    }
  }

  private clearPlaybackLayers(): void {
    this.playbackMarker?.remove(); this.playbackMarker = null;
    this.playbackPolylineFull?.remove(); this.playbackPolylineFull = null;
    this.playbackPolylineCovered?.remove(); this.playbackPolylineCovered = null;
    this.arrowMarkers.forEach(m => m.remove());
    this.arrowMarkers = [];
  }

  // ─── Icon Builders ────────────────────────────────────────────────────────

  private buildVehicleMarker(vehicle: Vehicle): L.Marker {
    const marker = L.marker([vehicle.lat, vehicle.lng], {
      icon: this.buildVehicleIcon(vehicle),
      title: vehicle.vehicleNo
    });

    marker.bindPopup(this.buildPopupHtml(vehicle), {
      maxWidth: 295, minWidth: 255, className: 'trk-popup'
    });

    marker.on('click', () => {
      this.ngZone.run(() => this.onMarkerClickCb?.(vehicle));
    });

    return marker;
  }

  private buildVehicleIcon(vehicle: Vehicle): L.DivIcon {
    const color = STATUS_COLORS[vehicle.status] ?? '#4b5563';
    const short = vehicle.vehicleNo.slice(-8);

    // SVG truck body
    const truck = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 38 24" width="32" height="20">
      <!-- 1. Cargo Body (High-sided Indian 'Dala') -->
      <rect x="2" y="8" width="22" height="11" rx="0.5" fill="${color}" stroke="white" stroke-width="0.8"/>
      
      <!-- Decorative Body Lines (Typical for Indian trucks) -->
      <line x1="2" y1="11" x2="24" y2="11" stroke="white" stroke-width="0.5" stroke-opacity="0.4"/>
      <line x1="2" y1="14" x2="24" y2="14" stroke="white" stroke-width="0.5" stroke-opacity="0.4"/>

      <!-- 2. The Tall Indian Cabin (Flat-front Lorry style) -->
      <path d="M24 19 L35 19 L35 7 L28 7 L24 9 Z" fill="${color}" stroke="white" stroke-width="0.8"/>
      
      <!-- 3. The 'Carrier' / Crown (Top luggage rack) -->
      <rect x="27" y="4" width="7" height="3" rx="0.5" fill="${color}" stroke="white" stroke-width="0.6"/>
      <line x1="29" y1="5.5" x2="32" y2="5.5" stroke="white" stroke-width="0.4"/>

      <!-- 4. Windshield -->
      <rect x="28" y="9" width="6" height="5" rx="0.5" fill="rgba(255,255,255,0.45)"/>

      <!-- 5. Front Bumper and Headlight -->
      <rect x="35.5" y="16" width="1.5" height="3" rx="0.5" fill="#1f2937"/>
      <circle cx="34.5" cy="15.5" r="1.2" fill="#fffae6" stroke="white" stroke-width="0.3"/>

      <!-- 6. Ignition Status Dot -->
      <circle cx="6" cy="12" r="2.5" fill="${vehicle.ignition ? '#4ade80' : '#f87171'}" stroke="white" stroke-width="0.6"/>

      <!-- 7. Heavy Wheels (3-Axle Setup) -->
      <circle cx="8" cy="20" r="3" fill="#111827" stroke="white" stroke-width="0.8"/>
      <circle cx="18" cy="20" r="3" fill="#111827" stroke="white" stroke-width="0.8"/>
      <circle cx="30" cy="20" r="3" fill="#111827" stroke="white" stroke-width="0.8"/>
      
      <!-- Wheel Hubs -->
      <circle cx="8" cy="20" r="0.8" fill="white"/>
      <circle cx="18" cy="20" r="0.8" fill="white"/>
      <circle cx="30" cy="20" r="0.8" fill="white"/>
    </svg>`;

    const html = `
      <div style="display:flex;flex-direction:column;align-items:center;pointer-events:none;">
        
        ${truck}
        <div style="width:0;height:0;
          border-left:5px solid transparent;
          border-right:5px solid transparent;
          border-top:6px solid ${color};
        "></div>
      </div>`;

    return L.divIcon({
      html,
      iconSize: [85, 44],
      iconAnchor: [42, 42],
      className: 'veh-div-icon'
    });
  }

  private buildPlaybackTruckIcon(speed: number, eventType: string, angleDeg: number): L.DivIcon {
    const color = eventType === 'running' ? '#1d4ed8'
      : eventType === 'idle' ? '#d97706'
      : '#dc2626';

    const truck = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 24" width="30" height="20"
      style="transform:rotate(${angleDeg - 90}deg);display:block;">
      <!-- Chassis / Base Frame -->
      <rect x="2" y="15" width="30" height="2" fill="#374151" rx="1"/>
      
      <!-- Cargo Body (Dala) - High-sided back -->
      <rect x="2" y="6" width="20" height="10" fill="${color}" stroke="white" stroke-width="0.8" rx="0.5"/>
      <!-- Cargo Slats/Lines (Typical for Indian wooden bodies) -->
      <line x1="2" y1="9" x2="22" y2="9" stroke="rgba(255,255,255,0.3)" stroke-width="0.5"/>
      <line x1="2" y1="12" x2="22" y2="12" stroke="rgba(255,255,255,0.3)" stroke-width="0.5"/>

      <!-- The Indian Cabin (Tall & Boxy) -->
      <path d="M22 16 L31 16 L31 7 L25 7 L22 9 Z" fill="${color}" stroke="white" stroke-width="0.8"/>
      
      <!-- The 'Carrier' (Iconic Rack on Top of Cabin) -->
      <rect x="24" y="4" width="6" height="3" fill="${color}" stroke="white" stroke-width="0.6" rx="0.5"/>
      <line x1="26" y1="4.5" x2="28" y2="4.5" stroke="white" stroke-width="0.4"/>

      <!-- Windshield -->
      <path d="M26 8 L30 8 L30 11 L24 11 Z" fill="rgba(255,255,255,0.5)"/>
      
      <!-- Front Bumper / Grill -->
      <rect x="31" y="13" width="1.5" height="3" fill="#1f2937" rx="0.5"/>

      <!-- Wheels (Three-axle setup) -->
      <circle cx="6" cy="17" r="2.8" fill="#111827" stroke="white" stroke-width="0.7"/>
      <circle cx="15" cy="17" r="2.8" fill="#111827" stroke="white" stroke-width="0.7"/>
      <circle cx="27" cy="17" r="2.8" fill="#111827" stroke="white" stroke-width="0.7"/>
      
      <!-- Wheel Hubs -->
      <circle cx="6" cy="17" r="0.8" fill="white"/>
      <circle cx="15" cy="17" r="0.8" fill="white"/>
      <circle cx="27" cy="17" r="0.8" fill="white"/>
    </svg>`;

    const html = `
      <div style="display:flex;flex-direction:column;align-items:center;">
        ${truck}
        <div style="
          background:${color};color:#fff;
          font-size:9px;font-weight:700;font-family:monospace;
          padding:1px 5px;border-radius:3px;
          white-space:nowrap;
          box-shadow:0 1px 4px rgba(0,0,0,0.35);
          margin-top:1px;
        ">${speed} km/h</div>
      </div>`;

    return L.divIcon({
      html,
      iconSize: [60, 36],
      iconAnchor: [30, 20],
      className: 'playback-div-icon'
    });
  }

  private buildClusterIcon(cluster: any): L.DivIcon {
    const count: number = cluster.getChildCount();
    const size = count > 100 ? 48 : count > 50 ? 42 : count > 20 ? 36 : 30;
    const bg = count > 50 ? '#dc2626' : count > 20 ? '#d97706' : '#1d4ed8';
    const ring = count > 50 ? 'rgba(220,38,38,0.25)' : count > 20 ? 'rgba(217,119,6,0.25)' : 'rgba(29,78,216,0.25)';

    return L.divIcon({
      html: `
        <div style="
          width:${size}px;height:${size}px;border-radius:50%;
          background:${bg};color:#fff;
          font-size:${size > 40 ? 13 : 12}px;font-weight:700;font-family:monospace;
          display:flex;align-items:center;justify-content:center;
          border:3px solid rgba(255,255,255,0.9);
          box-shadow:0 0 0 4px ${ring},0 2px 8px rgba(0,0,0,0.3);
        ">${count}</div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      className: 'cluster-div-icon'
    });
  }

  private buildPopupHtml(v: Vehicle): string {
    const col = STATUS_COLORS[v.status] ?? '#4b5563';
    return `
      <div class="trk-popup-inner">
        <div class="trk-popup-header">
          <span class="trk-popup-vno">${v.vehicleNo}</span>
          <span class="trk-popup-status" style="color:${col};font-weight:700">${v.status}</span>
        </div>
        <div class="trk-popup-row"><span class="trk-pi">📍</span><span>${v.address}</span></div>
        ${v.poi ? `<div class="trk-popup-row"><span class="trk-pi">🏢</span><span>POI: ${v.poi}</span></div>` : ''}
        <div class="trk-popup-row"><span class="trk-pi">👤</span><span><strong>${v.driver}</strong>${v.driverMobile ? ' | ' + v.driverMobile : ''}</span></div>
        <div class="trk-popup-row">
          <span class="trk-pi">🚛</span>
          <span>${v.speed} km/h &nbsp;|&nbsp; IGN: ${v.ignition
            ? '<b style="color:#16a34a">ON</b>' : '<b style="color:#dc2626">OFF</b>'}</span>
        </div>
        <div class="trk-popup-row"><span class="trk-pi">📡</span><span>${v.gpsProvider} — <strong>${v.gpsStatus}</strong></span></div>
        <div class="trk-popup-row"><span class="trk-pi">📌</span><span>${v.lat.toFixed(5)}, ${v.lng.toFixed(5)}</span></div>
        <div class="trk-popup-row"><span class="trk-pi">🕐</span><span>${v.lastUpdate}</span></div>
        ${v.stoppedSince ? `<div class="trk-popup-row"><span class="trk-pi" style="color:#dc2626">⏸</span><span>Stopped: <strong>${v.stoppedSince}</strong></span></div>` : ''}
      </div>`;
  }

  // ─── Utilities ────────────────────────────────────────────────────────────

  invalidateSize(): void { this.map?.invalidateSize(); }

  destroy(): void {
    this.stopPlayback();
    this.map?.remove();
    this.map = null;
    this.clusterGroup = null;
    this.markers.clear();
    this.vehicleDataMap.clear();
  }
}
