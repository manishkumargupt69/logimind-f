// src/app/pages/tracking/tracking-map.service.ts

import { Injectable, NgZone } from '@angular/core';
import * as L from 'leaflet';
import {
  Vehicle, PlaybackSession, TrackPoint,
  STATUS_COLORS, PlaybackSpeed
} from '@/pages/tracking/tracking.model';

@Injectable()
export class TrackingMapService {
  private map: L.Map | null = null;
  private clusterGroup: any = null;
  private tileLayer: L.TileLayer | null = null;
  private markers = new Map<string, L.Marker>();
  private vehicleDataMap = new Map<string, Vehicle>();

  // ── Playback state ─────────────────────────────────────────────────────────
  private playbackMarker: L.Marker | null = null;
  private playbackPolyline: L.Polyline | null = null;
  private traveledPolyline: L.Polyline | null = null;
  private playbackTimer: ReturnType<typeof setInterval> | null = null;
  private currentPointIndex = 0;
  private playbackSession: PlaybackSession | null = null;

  // ── Callbacks ──────────────────────────────────────────────────────────────
  private onMarkerClickCb?: (vehicle: Vehicle) => void;
  private onPlaybackProgressCb?: (progress: number, point: TrackPoint) => void;
  private onPlaybackEndCb?: () => void;

  // ── Tile URLs ──────────────────────────────────────────────────────────────
  private readonly TILE_LAYERS = {
    map: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
  };

  constructor(private ngZone: NgZone) {}

  // ─── Init ──────────────────────────────────────────────────────────────────

  initMap(containerId: string): void {
    if (this.map) { this.map.remove(); }

    this.map = L.map(containerId, {
      center: [19.0760, 72.8777],
      zoom: 11,
      zoomControl: true,
      attributionControl: false
    });

    this.tileLayer = L.tileLayer(this.TILE_LAYERS.map, {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(this.map);

    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(this.map);
    this.initClusterGroup();
  }

  private initClusterGroup(): void {
    if (!(L as any).markerClusterGroup) {
      console.warn('leaflet.markercluster not loaded — using plain layer group as fallback');
      this.clusterGroup = L.layerGroup().addTo(this.map!);
      return;
    }

    this.clusterGroup = (L as any).markerClusterGroup({
      chunkedLoading: true,
      maxClusterRadius: 70,
      disableClusteringAtZoom: 15,
      spiderfyOnMaxZoom: true,
      iconCreateFunction: (cluster: any) => this.buildClusterIcon(cluster)
    });

    this.map!.addLayer(this.clusterGroup);
  }

  // ─── Register Callbacks ────────────────────────────────────────────────────

  onMarkerClick(cb: (v: Vehicle) => void): void { this.onMarkerClickCb = cb; }
  onPlaybackProgress(cb: (p: number, pt: TrackPoint) => void): void { this.onPlaybackProgressCb = cb; }
  onPlaybackEnd(cb: () => void): void { this.onPlaybackEndCb = cb; }

  // ─── Vehicle Markers ──────────────────────────────────────────────────────

  addVehicles(vehicles: Vehicle[]): void {
    if (!this.clusterGroup) return;
    this.clusterGroup.clearLayers?.();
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

  fitAllVehicles(): void {
    if (!this.map || this.markers.size === 0) return;
    const latlngs = Array.from(this.markers.values()).map(m => m.getLatLng());
    const bounds = L.latLngBounds(latlngs);
    this.map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
  }

  // ─── Map Type ─────────────────────────────────────────────────────────────

  setMapType(type: 'map' | 'satellite'): void {
    if (!this.map || !this.tileLayer) return;
    this.map.removeLayer(this.tileLayer);
    this.tileLayer = L.tileLayer(this.TILE_LAYERS[type], { maxZoom: 19 }).addTo(this.map);
    this.tileLayer.bringToBack();
  }

  // ─── Playback ─────────────────────────────────────────────────────────────

  startPlayback(session: PlaybackSession, speed: PlaybackSpeed): void {
    this.stopPlayback();
    this.playbackSession = session;
    this.currentPointIndex = 0;

    if (!this.map || session.points.length === 0) return;

    const latlngs: [number, number][] = session.points.map(p => [p.lat, p.lng]);

    // Full route — dashed grey
    this.playbackPolyline = L.polyline(latlngs, {
      color: '#94a3b8', weight: 3, opacity: 0.5, dashArray: '6,6'
    }).addTo(this.map);

    // Traveled route — solid blue
    this.traveledPolyline = L.polyline([], {
      color: '#3b82f6', weight: 4, opacity: 0.9
    }).addTo(this.map);

    this.map.fitBounds(this.playbackPolyline.getBounds(), { padding: [60, 60] });

    const firstPt = session.points[0];
    this.playbackMarker = L.marker([firstPt.lat, firstPt.lng], {
      icon: this.buildPlaybackTruckIcon(firstPt.speed, firstPt.eventType),
      zIndexOffset: 1000
    }).addTo(this.map);

    this.runPlaybackInterval(speed);
  }

  private runPlaybackInterval(speed: PlaybackSpeed): void {
    const intervalMs = Math.max(80, 400 / speed);

    this.playbackTimer = setInterval(() => {
      if (!this.playbackSession) { this.stopPlayback(); return; }
      if (this.currentPointIndex >= this.playbackSession.points.length) {
        this.stopPlayback();
        this.ngZone.run(() => this.onPlaybackEndCb?.());
        return;
      }

      const pt = this.playbackSession.points[this.currentPointIndex];
      this.playbackMarker?.setLatLng([pt.lat, pt.lng]);
      this.playbackMarker?.setIcon(this.buildPlaybackTruckIcon(pt.speed, pt.eventType));

      const traveled: [number, number][] = this.playbackSession.points
        .slice(0, this.currentPointIndex + 1).map(p => [p.lat, p.lng]);
      this.traveledPolyline?.setLatLngs(traveled);

      const progress = (this.currentPointIndex / (this.playbackSession.points.length - 1)) * 100;
      this.ngZone.run(() => this.onPlaybackProgressCb?.(Math.round(progress), pt));

      this.currentPointIndex++;
    }, intervalMs);
  }

  pausePlayback(): void {
    if (this.playbackTimer) { clearInterval(this.playbackTimer); this.playbackTimer = null; }
  }

  resumePlayback(speed: PlaybackSpeed): void { this.runPlaybackInterval(speed); }

  stopPlayback(): void {
    this.pausePlayback();
    this.currentPointIndex = 0;
    this.clearPlaybackLayers();
    this.playbackSession = null;
  }

  seekPlayback(progressPct: number): void {
    if (!this.playbackSession) return;
    const idx = Math.floor((progressPct / 100) * (this.playbackSession.points.length - 1));
    this.currentPointIndex = idx;
    const pt = this.playbackSession.points[idx];
    this.playbackMarker?.setLatLng([pt.lat, pt.lng]);
    this.playbackMarker?.setIcon(this.buildPlaybackTruckIcon(pt.speed, pt.eventType));
    this.ngZone.run(() => this.onPlaybackProgressCb?.(progressPct, pt));
  }

  setPlaybackMode(isPlayback: boolean): void {
    if (isPlayback) {
      this.clusterGroup?.clearLayers?.();
    } else {
      this.markers.forEach(marker => this.clusterGroup?.addLayer(marker));
    }
  }

  private clearPlaybackLayers(): void {
    this.playbackMarker?.remove(); this.playbackMarker = null;
    this.playbackPolyline?.remove(); this.playbackPolyline = null;
    this.traveledPolyline?.remove(); this.traveledPolyline = null;
  }

  // ─── Icon Builders ────────────────────────────────────────────────────────

  private buildVehicleMarker(vehicle: Vehicle): L.Marker {
    const marker = L.marker([vehicle.lat, vehicle.lng], {
      icon: this.buildVehicleIcon(vehicle, false),
      title: vehicle.vehicleNo
    });

    marker.bindPopup(this.buildPopupHtml(vehicle), {
      maxWidth: 280, minWidth: 240, className: 'trk-popup'
    });

    marker.on('click', () => {
      this.ngZone.run(() => this.onMarkerClickCb?.(vehicle));
    });

    return marker;
  }

  private buildVehicleIcon(vehicle: Vehicle, highlighted: boolean): L.DivIcon {
    const color = STATUS_COLORS[vehicle.status] ?? '#6b7280';
    const label = vehicle.vehicleNo.slice(-8);
    const border = highlighted ? '2px solid #facc15' : '1.5px solid rgba(255,255,255,0.8)';
    const shadow = highlighted
      ? '0 0 8px 3px rgba(250,204,21,0.7)'
      : '0 1px 5px rgba(0,0,0,0.45)';

    // Truck SVG inline (14×10px)
    const truckSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" fill="#fff">
      <path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zm-17 1h13v5H3V9zm3 8.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm10.5-1c0 .83-.67 1.5-1.5 1.5S14 18.33 14 17.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5zm-2-5.5V9.5h2.5l1.96 2.5H15z"/>
    </svg>`;

    const ignIcon = vehicle.ignition ? '▶' : '■';

    const html = `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
        <div style="
          background:${color};
          color:#fff;
          font-size:10px;
          font-weight:700;
          font-family:monospace;
          padding:3px 7px;
          border-radius:4px;
          border:${border};
          box-shadow:${shadow};
          white-space:nowrap;
          line-height:1.5;
          display:flex;
          align-items:center;
          gap:3px;
          min-width:60px;
          justify-content:center;
        ">
          ${truckSvg}
          <span>${ignIcon} ${label}</span>
        </div>
        <div style="
          width:0;height:0;
          border-left:5px solid transparent;
          border-right:5px solid transparent;
          border-top:7px solid ${color};
        "></div>
      </div>`;

    return L.divIcon({
      html,
      iconSize: [80, 32],
      iconAnchor: [40, 30],
      className: 'veh-div-icon'
    });
  }

  // ── Playback Truck Icon ────────────────────────────────────────────────────

  private buildPlaybackTruckIcon(speed: number, eventType: string): L.DivIcon {
    const color = eventType === 'running' ? '#3b82f6'
      : eventType === 'idle' ? '#f59e0b'
      : '#ef4444';

    const truckSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="#fff">
      <path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zm-17 1h13v5H3V9zm3 8.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm10.5-1c0 .83-.67 1.5-1.5 1.5S14 18.33 14 17.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5zm-2-5.5V9.5h2.5l1.96 2.5H15z"/>
    </svg>`;

    const speedLabel = `${speed} km/h`;

    const html = `
      <div style="
        position:relative;
        display:flex;
        flex-direction:column;
        align-items:center;
      ">
        <div style="
          background:${color};
          border-radius:50%;
          width:30px;height:30px;
          display:flex;align-items:center;justify-content:center;
          border:2.5px solid #fff;
          box-shadow:0 2px 7px rgba(0,0,0,0.4);
        ">${truckSvg}</div>
        <div style="
          background:${color};
          color:#fff;
          font-size:9px;
          font-weight:700;
          padding:1px 5px;
          border-radius:3px;
          white-space:nowrap;
          margin-top:1px;
          box-shadow:0 1px 3px rgba(0,0,0,0.3);
          font-family:monospace;
        ">${speedLabel}</div>
        <div style="
          width:0;height:0;
          border-left:4px solid transparent;
          border-right:4px solid transparent;
          border-top:5px solid ${color};
        "></div>
      </div>`;

    return L.divIcon({
      html,
      iconSize: [30, 48],
      iconAnchor: [15, 46],
      className: 'playback-div-icon'
    });
  }

  private buildClusterIcon(cluster: any): L.DivIcon {
    const count: number = cluster.getChildCount();
    const size = count > 50 ? 44 : count > 20 ? 38 : 32;
    const bg = count > 50 ? '#ef4444' : count > 20 ? '#f59e0b' : '#3b82f6';

    return L.divIcon({
      html: `<div style="
        width:${size}px;height:${size}px;border-radius:50%;background:${bg};
        color:#fff;font-size:12px;font-weight:700;
        display:flex;align-items:center;justify-content:center;
        border:2.5px solid rgba(255,255,255,0.85);
        box-shadow:0 2px 6px rgba(0,0,0,0.3);font-family:monospace;
      ">${count}</div>`,
      iconSize: [size, size], iconAnchor: [size / 2, size / 2], className: 'cluster-div-icon'
    });
  }

  private buildPopupHtml(v: Vehicle): string {
    const statusColor = STATUS_COLORS[v.status] ?? '#6b7280';
    return `
      <div class="trk-popup-inner">
        <div class="trk-popup-header">
          <span class="trk-popup-vno">${v.vehicleNo}</span>
          <span class="trk-popup-status" style="color:${statusColor}">${v.status}</span>
        </div>
        <div class="trk-popup-row"><span class="trk-pi">📍</span><span>${v.address}</span></div>
        ${v.poi ? `<div class="trk-popup-row"><span class="trk-pi">🏢</span><span>Inside POI: ${v.poi}</span></div>` : ''}
        <div class="trk-popup-row"><span class="trk-pi">👤</span><span>${v.driver}${v.driverMobile ? ' | ' + v.driverMobile : ''}</span></div>
        <div class="trk-popup-row">
          <span class="trk-pi">🚛</span>
          <span>${v.speed} km/h &nbsp;|&nbsp; IGN: ${v.ignition
            ? '<b style="color:#22c55e">ON</b>'
            : '<b style="color:#ef4444">OFF</b>'}</span>
        </div>
        <div class="trk-popup-row"><span class="trk-pi">📡</span><span>${v.gpsProvider} — ${v.gpsStatus}</span></div>
        <div class="trk-popup-row"><span class="trk-pi">📌</span><span>${v.lat.toFixed(5)}, ${v.lng.toFixed(5)}</span></div>
        <div class="trk-popup-row"><span class="trk-pi">🕐</span><span>${v.lastUpdate}</span></div>
        ${v.stoppedSince
          ? `<div class="trk-popup-row"><span class="trk-pi" style="color:#ef4444">⏸</span><span>Stopped: ${v.stoppedSince}</span></div>`
          : ''}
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