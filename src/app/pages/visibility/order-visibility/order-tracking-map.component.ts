import { CommonModule, DatePipe } from '@angular/common';
import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, SimpleChanges, ViewChild } from '@angular/core';
import * as L from 'leaflet';

export interface OvMapNode {
    nodeId: string;
    nodeType: 'customer-origin' | 'packing-location' | 'pickup-point' | 'origin-hub' | 'transit-hub' | 'destination-hub' | 'delivery-address';
    label: string;
    address?: string;
    lat: number;
    lng: number;
}

export interface OvMapLeg {
    legId: string;
    fromNodeId: string;
    toNodeId: string;
    tripNumber?: string | null;
    tripType?: string;
    distance?: string;
    duration?: string;
    status: string;
    vehicle?: string;
    driver?: string;
}

export interface OvVehicleGps {
    tripNumber: string;
    vehicleNumber: string;
    driverName: string;
    driverMobile?: string;
    lat: number;
    lng: number;
    speed?: number;
    currentAddress?: string;
    eta?: string | null;
    remainingDistance?: string;
    lastUpdated?: string | null;
}

@Component({
    selector: 'app-order-tracking-map',
    standalone: true,
    imports: [CommonModule],
    template: `<div #mapHost class="otm-host" [style.height.px]="height"></div>`,
    styles: [`
        :host { display: block; }
        .otm-host {
            width: 100%;
            border-radius: 12px;
            overflow: hidden;
            background: #f1f5f9;
        }
        ::ng-deep .custom-map-pin-container {
            overflow: visible !important;
        }
        ::ng-deep .custom-map-pin-wrap {
            position: relative;
            display: flex;
            align-items: center;
            overflow: visible;
            width: 24px;
            height: 24px;
        }
        ::ng-deep .custom-map-pin {
            width: 24px;
            height: 24px;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            border: 1px solid rgba(255,255,255,0.2);
        }
        ::ng-deep .custom-map-pin-inner {
            width: 12px;
            height: 12px;
            background: white;
            border-radius: 50%;
            transform: rotate(45deg);
            display: flex;
            align-items: center;
            justify-content: center;
        }
        ::ng-deep .custom-map-pin-label {
            position: absolute;
            left: 28px;
            background: white;
            padding: 2px 6px;
            border-radius: 4px;
            border: 1px solid #e2e8f0;
            font-size: 10px;
            font-weight: 700;
            color: #1e293b;
            white-space: nowrap;
            box-shadow: 0 1px 3px rgba(0,0,0,0.15);
        }
        ::ng-deep .custom-vehicle-marker-container {
            overflow: visible !important;
        }
        ::ng-deep .custom-vehicle-marker-wrap {
            position: relative;
            display: flex;
            align-items: center;
            overflow: visible;
            width: 32px;
            height: 32px;
        }
        ::ng-deep .custom-vehicle-marker {
            background: #1e40af;
            border: 2px solid white;
            border-radius: 50%;
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 6px rgba(30,64,175,0.4);
            cursor: pointer;
            z-index: 10;
        }
        ::ng-deep .custom-vehicle-label {
            position: absolute;
            left: 36px;
            background: rgba(30, 41, 59, 0.9);
            color: white;
            padding: 3px 8px;
            border-radius: 6px;
            font-size: 10px;
            font-weight: 700;
            white-space: nowrap;
            box-shadow: 0 2px 4px rgba(0,0,0,0.25);
        }
    `]
})
export class OrderTrackingMapComponent implements AfterViewInit, OnChanges, OnDestroy {
    @ViewChild('mapHost') mapHost!: ElementRef<HTMLDivElement>;

    @Input() mapNodes: OvMapNode[] = [];
    @Input() mapLegs: OvMapLeg[] = [];
    @Input() vehicleGps: OvVehicleGps | null = null;
    @Input() height = 420;

    private map?: L.Map;
    private nodeLayer?: L.LayerGroup;
    private legLayer?: L.LayerGroup;
    private vehicleLayer?: L.LayerGroup;
    private datePipe = new DatePipe('en-IN');

    ngAfterViewInit(): void {
        this.initMap();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ((changes['mapNodes'] || changes['mapLegs'] || changes['vehicleGps'] || changes['height']) && this.map) {
            setTimeout(() => this.renderMap(), 0);
        }
    }

    ngOnDestroy(): void {
        this.map?.remove();
        this.map = undefined;
    }

    private initMap(): void {
        if (!this.mapHost?.nativeElement || this.map) return;
        this.map = L.map(this.mapHost.nativeElement, {
            center: [22.5, 80.5],
            zoom: 5,
            scrollWheelZoom: false,
            zoomControl: true,
            attributionControl: true
        });
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 18
        }).addTo(this.map);
        this.renderMap();
    }

    private renderMap(): void {
        if (!this.map) return;

        this.legLayer?.remove();
        this.nodeLayer?.remove();
        this.vehicleLayer?.remove();

        this.legLayer = L.layerGroup().addTo(this.map);
        this.nodeLayer = L.layerGroup().addTo(this.map);
        this.vehicleLayer = L.layerGroup().addTo(this.map);

        const nodeMap = new Map<string, OvMapNode>(
            (this.mapNodes || []).map((n) => [n.nodeId, n])
        );

        // ── Draw legs ──────────────────────────────────────────────────────
        (this.mapLegs || []).forEach((leg) => {
            const from = nodeMap.get(leg.fromNodeId);
            const to = nodeMap.get(leg.toNodeId);
            if (!from || !to) return;

            const color = this.legColor(to.label);
            const isUpcoming = leg.status.toLowerCase() === 'upcoming' || leg.status.toLowerCase() === 'pending';
            const dash = (to.label.toLowerCase().includes('delhi') && isUpcoming) ? '6 4' : '';
            const weight = leg.status.toLowerCase().includes('progress') ? 5 : 4;

            const polyline = L.polyline([[from.lat, from.lng], [to.lat, to.lng]], {
                color,
                weight,
                opacity: 0.9,
                dashArray: dash || undefined
            });

            const popupHtml = `
                <div style="font-size:0.8rem;min-width:160px;line-height:1.7;">
                    <b style="color:#1e40af;">${leg.tripNumber || 'Route Leg'}</b><br/>
                    ${from.label} &rarr; ${to.label}<br/>
                    ${leg.distance ? `<span>📏 ${leg.distance}</span><br/>` : ''}
                    ${leg.duration ? `<span>⏱ ${leg.duration}</span><br/>` : ''}
                    ${leg.vehicle ? `<span>🚛 ${leg.vehicle}</span><br/>` : ''}
                    ${leg.driver ? `<span>👤 ${leg.driver}</span><br/>` : ''}
                    <span class="leg-status-badge" style="
                        display:inline-block;padding:1px 8px;border-radius:99px;
                        background:${this.legBadgeBg(leg.status)};color:${color};
                        font-weight:700;font-size:0.72rem;margin-top:2px;">
                        ${leg.status}
                    </span>
                </div>`;
            polyline.bindPopup(popupHtml, { maxWidth: 220 });
            polyline.addTo(this.legLayer!);

            // Arrow at midpoint
            const midLat = (from.lat + to.lat) / 2;
            const midLng = (from.lng + to.lng) / 2;
            const angle = this.bearing(from.lat, from.lng, to.lat, to.lng);
            const arrowIcon = L.divIcon({
                className: '',
                html: `<div style="
                    width:0;height:0;
                    border-left:5px solid transparent;
                    border-right:5px solid transparent;
                    border-bottom:10px solid ${color};
                    transform:rotate(${angle}deg);
                    opacity:0.85;"></div>`,
                iconSize: [10, 10],
                iconAnchor: [5, 5]
            });
            L.marker([midLat, midLng], { icon: arrowIcon, interactive: false }).addTo(this.legLayer!);

            // Animated pulse for active legs
            if (leg.status.toLowerCase().includes('progress')) {
                const pulseIcon = L.divIcon({
                    className: '',
                    html: `<div style="
                        width:12px;height:12px;border-radius:50%;
                        background:${color};opacity:0.6;
                        animation:pulse 1.5s infinite;"></div>`,
                    iconSize: [12, 12],
                    iconAnchor: [6, 6]
                });
                L.marker([midLat, midLng], { icon: pulseIcon, interactive: false }).addTo(this.legLayer!);
            }
        });

        // ── Draw node markers ──────────────────────────────────────────────
        (this.mapNodes || []).forEach((node) => {
            const icon = this.nodeIcon(node.nodeType, node.label);
            const marker = L.marker([node.lat, node.lng], { icon });
            marker.addTo(this.nodeLayer!);
        });

        // ── Draw vehicle GPS marker ────────────────────────────────────────
        if (this.vehicleGps) {
            const gps = this.vehicleGps;
            const vehicleIcon = L.divIcon({
                className: 'custom-vehicle-marker-container',
                html: `
                    <div class="custom-vehicle-marker-wrap">
                        <div class="custom-vehicle-marker">
                            <i class="pi pi-truck" style="font-size: 14px; color: white;"></i>
                        </div>
                        <div class="custom-vehicle-label">Vehicle Live Location</div>
                    </div>
                `,
                iconSize: [32, 32],
                iconAnchor: [16, 16]
            });

            const etaText = gps.eta
                ? this.datePipe.transform(gps.eta, 'dd MMM, hh:mm a') || ''
                : '';
            const updatedText = gps.lastUpdated
                ? this.datePipe.transform(gps.lastUpdated, 'dd MMM, hh:mm a') || ''
                : '';

            const popupHtml = `
                <div style="font-size:0.8rem;line-height:1.7;min-width:190px;">
                    <div style="font-weight:700;color:#1e40af;font-size:0.9rem;margin-bottom:4px;">
                        🚛 ${gps.vehicleNumber}
                    </div>
                    <div><b>Driver:</b> ${gps.driverName}</div>
                    ${gps.driverMobile ? `<div><b>Mobile:</b> ${gps.driverMobile}</div>` : ''}
                    ${gps.speed !== undefined ? `<div><b>Speed:</b> ${gps.speed} km/h</div>` : ''}
                    ${gps.currentAddress ? `<div><b>Location:</b> ${gps.currentAddress}</div>` : ''}
                    ${gps.remainingDistance ? `<div><b>Remaining:</b> ${gps.remainingDistance}</div>` : ''}
                    ${etaText ? `<div><b>ETA:</b> ${etaText}</div>` : ''}
                    <div style="color:#64748b;font-size:0.7rem;margin-top:4px;border-top:1px solid #f1f5f9;padding-top:4px;">
                        Updated: ${updatedText}
                    </div>
                </div>`;
            const vm = L.marker([gps.lat, gps.lng], { icon: vehicleIcon, zIndexOffset: 1000 });
            vm.bindPopup(popupHtml, { maxWidth: 240 });
            vm.addTo(this.vehicleLayer!);
        }

        // ── Fit bounds ─────────────────────────────────────────────────────
        const allCoords: [number, number][] = [
            ...(this.mapNodes || []).map((n): [number, number] => [n.lat, n.lng]),
            ...(this.vehicleGps ? [[this.vehicleGps.lat, this.vehicleGps.lng] as [number, number]] : [])
        ].filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));

        if (allCoords.length) {
            const bounds = L.latLngBounds(allCoords);
            this.map.fitBounds(bounds, { padding: [30, 30], maxZoom: 10 });
        }
        setTimeout(() => this.map?.invalidateSize(), 100);
    }

    private legColor(toLabel: string): string {
        const l = (toLabel || '').toLowerCase();
        if (l.includes('pune')) return '#22c55e';      // Green
        if (l.includes('bengaluru')) return '#2563eb';  // Blue
        if (l.includes('hyderabad')) return '#7c3aed';  // Purple
        if (l.includes('lucknow')) return '#f97316';    // Orange
        if (l.includes('delhi')) return '#ef4444';      // Red
        return '#3b82f6';
    }

    private legBadgeBg(status: string): string {
        const s = status.toLowerCase();
        if (s.includes('completed')) return '#dcfce7';
        if (s.includes('progress') || s.includes('active')) return '#dbeafe';
        if (s.includes('delayed')) return '#fef3c7';
        if (s.includes('failed')) return '#fee2e2';
        if (s.includes('cancelled')) return '#ede9fe';
        return '#f1f5f9';
    }

    private nodeIcon(nodeType: OvMapNode['nodeType'], label: string): L.DivIcon {
        let color = '#a855f7'; // default purple
        const l = label.toLowerCase();
        if (l.includes('pune')) {
            color = '#22c55e'; // green
        } else if (l.includes('bengaluru')) {
            color = '#2563eb'; // blue
        } else if (l.includes('hyderabad')) {
            color = '#7c3aed'; // purple
        } else if (l.includes('lucknow')) {
            color = '#f97316'; // orange
        } else if (l.includes('delhi')) {
            color = '#ef4444'; // red
        }

        return L.divIcon({
            className: 'custom-map-pin-container',
            html: `
                <div class="custom-map-pin-wrap">
                    <div class="custom-map-pin" style="background-color: ${color}; border-color: ${color};">
                        <div class="custom-map-pin-inner">
                            <i class="pi pi-home" style="font-size: 10px; color: ${color}; font-weight: bold;"></i>
                        </div>
                    </div>
                    <div class="custom-map-pin-label">${label}</div>
                </div>
            `,
            iconSize: [30, 30],
            iconAnchor: [12, 24]
        });
    }

    private bearing(lat1: number, lng1: number, lat2: number, lng2: number): number {
        const toRad = (d: number) => (d * Math.PI) / 180;
        const toDeg = (r: number) => (r * 180) / Math.PI;
        const dLng = toRad(lng2 - lng1);
        const φ1 = toRad(lat1);
        const φ2 = toRad(lat2);
        const y = Math.sin(dLng) * Math.cos(φ2);
        const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dLng);
        return (toDeg(Math.atan2(y, x)) + 360) % 360;
    }
}
