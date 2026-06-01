import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, ViewChild, isDevMode } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import * as L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet-routing-machine';

export interface DynamicMapPoint {
  id: string;
  label: string;
  lat: number;
  lng: number;
  pickupWeight?: number;
  deliveryWeight?: number;
  balanceWeight?: number;
  loadCns?: string[];
  unloadCns?: string[];
}

interface RoutedDistancePoint {
  label?: string;
  lat: number;
  lng: number;
}

interface LeafletRoutingRoute {
  coordinates?: Array<{ lat: number; lng: number }>;
  summary?: {
    totalDistance?: number;
    distance?: number;
  };
}

interface LeafletRoutingApi {
  osrmv1: (options: { serviceUrl: string }) => {
    route: (waypoints: unknown[], callback: (error: unknown, routes?: LeafletRoutingRoute[]) => void) => void;
  };
  waypoint: (latLng: L.LatLng, name?: string) => unknown;
}

let hasLoggedLeafletRoutingSource = false;

function resolveLeafletRoutingApi(): LeafletRoutingApi | undefined {
  const moduleLeafletRouting = (L as unknown as { Routing?: LeafletRoutingApi }).Routing;
  if (isDevMode() && !hasLoggedLeafletRoutingSource) {
    const globalLeafletRoutingForLog = (globalThis as { L?: { Routing?: LeafletRoutingApi } }).L?.Routing;
    const source = moduleLeafletRouting ? 'module' : (globalLeafletRoutingForLog ? 'global' : 'unavailable');
    console.debug('[dynamic-map-viewer] Leaflet routing source:', source);
    hasLoggedLeafletRoutingSource = true;
  }

  if (moduleLeafletRouting) {
    return moduleLeafletRouting;
  }

  const globalLeafletRouting = (globalThis as { L?: { Routing?: LeafletRoutingApi } }).L?.Routing;
  return globalLeafletRouting;
}

export function getRoutedDistanceKm(points: RoutedDistancePoint[]): Promise<number> {
  const routing = resolveLeafletRoutingApi();
  if (!routing || points.length < 2) {
    return Promise.reject(new Error('Routing service is not available.'));
  }

  const router = routing.osrmv1({
    serviceUrl: 'https://router.project-osrm.org/route/v1'
  });
  const waypoints = points.map((point) => routing.waypoint(L.latLng(point.lat, point.lng), point.label));

  return new Promise((resolve, reject) => {
    router.route(waypoints, (error, routes) => {
      if (error || !routes?.length) {
        reject(error || new Error('No routed distance returned.'));
        return;
      }

      const routeSummary = routes[0]?.summary || {};
      const totalDistanceMeters = Number(routeSummary.totalDistance ?? routeSummary.distance ?? 0);
      if (!Number.isFinite(totalDistanceMeters) || totalDistanceMeters <= 0) {
        reject(new Error('Invalid routed distance returned.'));
        return;
      }

      resolve(Math.round((totalDistanceMeters / 1000) * 100) / 100);
    });
  });
}

@Component({
  selector: 'app-dynamic-map-viewer',
  standalone: true,
  imports: [CommonModule, DialogModule, ButtonModule, TableModule],
  templateUrl: './dynamic-map-viewer.component.html',
  styleUrl: './dynamic-map-viewer.component.scss'
})
export class DynamicMapViewerComponent implements OnChanges, AfterViewInit, OnDestroy {
  @ViewChild('mapContainer') mapContainer!: ElementRef<HTMLDivElement>;

  @Input() visible = false;
  @Input() title = 'Map View';
  @Input() routeName = '';
  @Input() routeKm: number | null = null;
  @Input() mode: 'single' | 'route' | 'cluster' = 'route';
  @Input() points: DynamicMapPoint[] = [];

  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() close = new EventEmitter<void>();
  @Output() pointsReordered = new EventEmitter<DynamicMapPoint[]>();
  @Output() reorderError = new EventEmitter<string>();

  displayPoints: DynamicMapPoint[] = [];
  totalRouteKm = 0;
  private committedDisplayPoints: DynamicMapPoint[] = [];

  private map?: any;
  private markersLayer?: any;
  private routePolyline?: L.Polyline;
  private routeArrowsLayer?: L.LayerGroup;
  private routeRequestId = 0;
  private lastPointsSignature = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['points']) {
      const nextSignature = this.getPointsSignature(this.points || []);
      if (nextSignature !== this.lastPointsSignature) {
        this.lastPointsSignature = nextSignature;
        this.displayPoints = [...(this.points || [])];
        this.committedDisplayPoints = [...this.displayPoints];
        if (this.visible) {
          setTimeout(() => this.renderMap(), 0);
        }
      }
    }
    if (changes['visible'] && this.visible) {
      setTimeout(() => this.initMap(), 0);
    }
  }

  ngAfterViewInit(): void {
    if (this.visible) {
      this.initMap();
    }
  }

  onShow(): void {
    this.displayPoints = [...(this.points || [])];
    this.committedDisplayPoints = [...this.displayPoints];
    this.lastPointsSignature = this.getPointsSignature(this.displayPoints);
    setTimeout(() => this.initMap(), 120);
  }

  onHide(): void {
    this.visible = false;
    this.visibleChange.emit(false);
    this.close.emit();
  }

  onClose(): void {
    this.onHide();
  }

  onRouteRowsReorder(event: { dragIndex?: number; dropIndex?: number; value?: DynamicMapPoint[] }): void {
    const dragIndex = event?.dragIndex;
    const dropIndex = event?.dropIndex;
    if (dragIndex === undefined || dropIndex === undefined || dragIndex === dropIndex) {
      return;
    }

    const lastIndex = (this.displayPoints?.length || 0) - 1;
    const touchesBoundary = [dragIndex, dropIndex].some((index) => index === 0 || index === lastIndex);
    if (touchesBoundary) {
      this.displayPoints = [...this.committedDisplayPoints];
      this.lastPointsSignature = this.getPointsSignature(this.displayPoints);
      this.reorderError.emit('Source and destination cannot be reordered.');
      return;
    }

    const reorderedPoints = [...(event?.value || this.displayPoints)];
    const validation = this.validateRouteSequence(reorderedPoints);
    if (!validation.valid) {
      this.displayPoints = [...this.committedDisplayPoints];
      this.lastPointsSignature = this.getPointsSignature(this.displayPoints);
      this.reorderError.emit(validation.message);
      return;
    }

    this.displayPoints = reorderedPoints;
    this.committedDisplayPoints = [...this.displayPoints];
    this.lastPointsSignature = this.getPointsSignature(this.displayPoints);
    this.pointsReordered.emit([...this.displayPoints]);
    this.renderMap();
  }

  private validateRouteSequence(points: DynamicMapPoint[]): { valid: boolean; message: string } {
    let runningBalance = 0;
    const loadedCns = new Set<string>();

    for (const point of points || []) {
      const loadCns = this.normalizeCnList(point.loadCns);
      const unloadCns = this.normalizeCnList(point.unloadCns);

      loadCns.forEach((cn) => loadedCns.add(cn));

      for (const cn of unloadCns) {
        if (!loadedCns.has(cn)) {
          return {
            valid: false,
            message: `Invalid route sequence: CN ${cn} cannot be unloaded before it is loaded.`
          };
        }
      }

      runningBalance += this.normalizeWeightValue(point.pickupWeight) - this.normalizeWeightValue(point.deliveryWeight);
      if (runningBalance < 0) {
        return {
          valid: false,
          message: 'Without loading, unloading cannot be done. Balance weight cannot be negative.'
        };
      }
    }

    return { valid: true, message: '' };
  }

  private normalizeCnList(cns: string[] | string | undefined | null): string[] {
    const values = Array.isArray(cns)
      ? cns
      : String(cns || '')
          .split(',')
          .map((entry) => entry.trim())
          .filter(Boolean);

    return Array.from(new Set(values.map((cn) => String(cn || '').trim()).filter(Boolean)));
  }

  private normalizeWeightValue(value: number | string | undefined): number {
    const numeric = Number(value ?? 0);
    return Number.isFinite(numeric) ? numeric : 0;
  }

  private initMap(): void {
    if (!this.mapContainer || !this.mapContainer.nativeElement) {
      return;
    }

    if (!L) {
      return;
    }

    if (!this.map) {
      this.map = L.map(this.mapContainer.nativeElement, {
        center: [20.5937, 78.9629],
        zoom: 5,
        scrollWheelZoom: true,
        zoomControl: true
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19
      }).addTo(this.map);
    }

    this.renderMap();

    setTimeout(() => {
      if (this.map) {
        this.map.invalidateSize();
      }
    }, 120);
  }

  private renderMap(): void {
    if (!this.map) {
      return;
    }

    if (this.markersLayer) {
      this.map.removeLayer(this.markersLayer);
      this.markersLayer = undefined;
    }

    if (this.routePolyline) {
      this.map.removeLayer(this.routePolyline);
      this.routePolyline = undefined;
    }

    if (this.routeArrowsLayer) {
      this.map.removeLayer(this.routeArrowsLayer);
      this.routeArrowsLayer = undefined;
    }

    const validPoints = (this.displayPoints || []).filter((point) =>
      this.isValidCoordinatePair(point?.lat, point?.lng)
    );

    if (!validPoints.length) {
      this.totalRouteKm = 0;
      return;
    }

    if (this.mode === 'cluster' && typeof L.markerClusterGroup === 'function') {
      this.markersLayer = L.markerClusterGroup();
      validPoints.forEach((point, index) => {
        const marker = L.marker([point.lat, point.lng], { icon: this.getSvgIcon(index, validPoints.length) });
        marker.bindPopup(this.buildPopupText(point), { closeButton: false, autoPan: true });
        this.markersLayer.addLayer(marker);
      });
      this.map.addLayer(this.markersLayer);
    } else {
      this.markersLayer = L.layerGroup();
      validPoints.forEach((point, index) => {
        const marker = L.marker([point.lat, point.lng], { icon: this.getSvgIcon(index, validPoints.length) });
        marker.bindPopup(this.buildPopupText(point), { closeButton: false, autoPan: true });
        this.markersLayer.addLayer(marker);
      });
      this.markersLayer.addTo(this.map);
    }

    if (this.mode === 'route' && validPoints.length > 1) {
      this.drawRoutedPolyline(validPoints);
    } else {
      this.totalRouteKm = 0;
    }

    const bounds = L.latLngBounds(validPoints.map((point) => [point.lat, point.lng]));
    this.map.fitBounds(bounds, { padding: [24, 24] });
  }

  private buildPopupText(point: DynamicMapPoint): string {
    return `<div><strong>${point.label || '-'}</strong></div>`;
  }

  private drawRoutedPolyline(points: DynamicMapPoint[]): void {
    const routing = resolveLeafletRoutingApi();
    if (!this.map || !routing) {
      this.drawFallbackPolyline(points);
      return;
    }

    const requestId = ++this.routeRequestId;
    const router = routing.osrmv1({
      serviceUrl: 'https://router.project-osrm.org/route/v1'
    });
    const waypoints = points.map((point) => routing.waypoint(L.latLng(point.lat, point.lng), point.label));

    router.route(waypoints, (error: unknown, routes?: LeafletRoutingRoute[]) => {
      if (requestId !== this.routeRequestId || !this.map) {
        return;
      }

      if (error || !routes?.length) {
        this.drawFallbackPolyline(points);
        return;
      }

      const coordinates = (routes[0]?.coordinates || []).map((coord) => [coord.lat, coord.lng]);
      if (!coordinates.length) {
        this.drawFallbackPolyline(points);
        return;
      }

      const routeSummary = routes[0]?.summary || {};
      const totalDistanceMeters = Number(routeSummary.totalDistance ?? routeSummary.distance ?? 0);
      this.totalRouteKm = totalDistanceMeters > 0
        ? this.roundKm(totalDistanceMeters / 1000)
        : this.calculateStraightLineKm(points);

      if (this.routePolyline) {
        this.map.removeLayer(this.routePolyline);
      }

      this.routePolyline = L.polyline(coordinates as any, {
        color: '#0ea5e9',
        weight: 5,
        opacity: 0.95
      }).addTo(this.map);

      this.renderDirectionArrows(coordinates as [number, number][]);
    });
  }

  private drawFallbackPolyline(points: DynamicMapPoint[]): void {
    if (!this.map || points.length < 2) {
      this.totalRouteKm = 0;
      return;
    }

    if (this.routePolyline) {
      this.map.removeLayer(this.routePolyline);
    }

    const coordinates = points.map((point) => [point.lat, point.lng]);
    this.totalRouteKm = this.calculateStraightLineKm(points);
    this.routePolyline = L.polyline(coordinates as any, {
      color: '#0ea5e9',
      weight: 5,
      opacity: 0.95,
      dashArray: '6,4'
    }).addTo(this.map);

    this.renderDirectionArrows(coordinates as [number, number][]);
  }

  get formattedRouteKm(): string {
    const sourceKm = Number(this.routeKm);
    const effectiveKm = Number.isFinite(sourceKm) && sourceKm > 0
      ? sourceKm
      : this.totalRouteKm;
    return effectiveKm > 0 ? effectiveKm.toFixed(2) : '0.00';
  }

  private calculateStraightLineKm(points: DynamicMapPoint[]): number {
    let distanceKm = 0;
    for (let index = 1; index < points.length; index++) {
      const previous = points[index - 1];
      const current = points[index];
      distanceKm += this.getDistanceBetweenPointsKm(previous.lat, previous.lng, current.lat, current.lng);
    }
    return this.roundKm(distanceKm);
  }

  private getDistanceBetweenPointsKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const toRad = (value: number) => (value * Math.PI) / 180;
    const earthRadiusKm = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusKm * c;
  }

  private isValidCoordinatePair(lat: number, lng: number): boolean {
    const latitude = Number(lat);
    const longitude = Number(lng);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return false;
    }
    const inRange = latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
    const isZeroCoordinate = latitude === 0 && longitude === 0;
    return inRange && !isZeroCoordinate;
  }

  private roundKm(value: number): number {
    return Number.isFinite(value) ? Math.round(value * 100) / 100 : 0;
  }

  private renderDirectionArrows(coordinates: [number, number][]): void {
    if (!this.map || !coordinates?.length || coordinates.length < 2) {
      return;
    }

    if (this.routeArrowsLayer) {
      this.map.removeLayer(this.routeArrowsLayer);
      this.routeArrowsLayer = undefined;
    }

    this.routeArrowsLayer = L.layerGroup();
    const spacingPx = 10;
    let carryPx = 0;

    for (let index = 1; index < coordinates.length; index++) {
      const previous = coordinates[index - 1];
      const current = coordinates[index];

      const prevLatLng = L.latLng(previous[0], previous[1]);
      const currLatLng = L.latLng(current[0], current[1]);
      const prevPoint = this.map.latLngToContainerPoint(prevLatLng);
      const currPoint = this.map.latLngToContainerPoint(currLatLng);
      const dx = currPoint.x - prevPoint.x;
      const dy = currPoint.y - prevPoint.y;
      const segmentLengthPx = Math.hypot(dx, dy);

      if (segmentLengthPx < 1) {
        continue;
      }

      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      const available = carryPx + segmentLengthPx;
      const arrowsOnSegment = Math.floor(available / spacingPx);

      for (let arrowIndex = 1; arrowIndex <= arrowsOnSegment; arrowIndex++) {
        const distanceFromSegmentStart = (arrowIndex * spacingPx) - carryPx;
        if (distanceFromSegmentStart <= 0 || distanceFromSegmentStart > segmentLengthPx) {
          continue;
        }

        const ratio = distanceFromSegmentStart / segmentLengthPx;
        const lat = previous[0] + ((current[0] - previous[0]) * ratio);
        const lng = previous[1] + ((current[1] - previous[1]) * ratio);

        const marker = L.marker([lat, lng] as any, {
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: 'dynamic-map-route-arrow-icon',
            html: `<span class="dynamic-map-direction-arrow" style="transform: rotate(${angle}deg);"></span>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10]
          })
        });
        this.routeArrowsLayer.addLayer(marker);
      }

      carryPx = available - (arrowsOnSegment * spacingPx);
    }

    this.routeArrowsLayer.addTo(this.map);
  }

  private getSvgIcon(index: number, totalPoints: number): L.DivIcon {
    const isRouteMode = this.mode === 'route';
    const isSource = isRouteMode && index === 0;
    const isDestination = isRouteMode && index === totalPoints - 1;
    const color = isSource ? '#16a34a' : isDestination ? '#dc2626' : '#0ea5e9';
    const svg = `
      <svg width="20" height="20" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="${color}" stroke="#ffffff" stroke-width="2"></circle>
      </svg>
    `;
    return L.divIcon({
      html: svg,
      className: 'dynamic-map-point-icon',
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    });
  }

  private getPointsSignature(points: DynamicMapPoint[]): string {
    return (points || [])
      .map((point) => `${point.id}|${point.label}|${Number(point.lat).toFixed(6)}|${Number(point.lng).toFixed(6)}`)
      .join(';');
  }

  ngOnDestroy(): void {
    this.routeRequestId++;
    if (this.routePolyline && this.map) {
      this.map.removeLayer(this.routePolyline);
      this.routePolyline = undefined;
    }
    if (this.routeArrowsLayer && this.map) {
      this.map.removeLayer(this.routeArrowsLayer);
      this.routeArrowsLayer = undefined;
    }
    if (this.map) {
      this.map.remove();
      this.map = undefined;
    }
  }
}
