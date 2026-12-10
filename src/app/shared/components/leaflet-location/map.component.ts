import { Component, Input, Output, EventEmitter, OnDestroy, ViewChild, ElementRef, ViewEncapsulation, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import * as L from 'leaflet';
import '@/shared/leaflet-global';
import { TranslationService } from '@/core/i18n/translation.service';

@Component({
  selector: 'app-map-viewer',
  standalone: true,
  imports: [CommonModule, DialogModule, ButtonModule],
  template: `
    <p-dialog
      [(visible)]="visible"
      [modal]="true"
      [appendTo]="'body'"
      styleClass="geo-map-viewer-dialog"
      [header]="title || t('tooltips.mapView', 'Map View')"
      [style]="{ width: dialogWidth, maxWidth: '92vw' }"
      [contentStyle]="{ padding: '0.65rem 0.9rem', display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: '0' }"
      [maximizable]="true"
      [resizable]="true"
      (onShow)="onDialogShow()"
      (onMaximize)="onMapContainerResize()"
      (onResizeEnd)="onMapContainerResize()"
      (onHide)="onClose()">

      <!-- Location Info -->
      <div *ngIf="address || hasValidCoordinates" class="location-info">
        <i class="pi pi-map-marker" style="color: #1976d2;"></i>
        <div class="info-text">
          <strong *ngIf="address"><b>{{ t('label.address', 'Address') }}:</b> {{ formattedAddress }}</strong>
          <span *ngIf="hasValidCoordinates"><b>{{ t('label.coordinates', 'Coordinates') }}:</b> {{ latitude }}, {{ longitude }}</span>
        </div>
      </div>

      <!-- Map Container -->
      <div
        #mapContainer
        [style.minHeight]="mapHeight"
        style="width: 100%; flex: 1 1 auto; background-color: #f0f0f0; border-radius: 4px;">
      </div>

      <ng-template pTemplate="footer">
        <button
          pButton
          [label]="t('buttons.openInGoogleMaps', 'Open in Google Maps')"
          icon="pi pi-external-link"
          class="p-button-text p-button-sm"
          (click)="openInGoogleMaps()"
          [disabled]="!hasValidCoordinates">
        </button>
        <button
          pButton
          [label]="t('buttons.close', 'Close')"
          icon="pi pi-times"
          class="p-button-sm"
          (click)="onClose()">
        </button>
      </ng-template>
    </p-dialog>
  `,
  styles: [`
    .geo-map-viewer-dialog.p-dialog-maximized {
      width: 100vw !important;
      max-width: 100vw !important;
      height: 100vh !important;
      max-height: 100vh !important;
    }

    .geo-map-viewer-dialog.p-dialog-maximized .p-dialog-content {
      flex: 1 1 auto !important;
      display: flex !important;
      flex-direction: column !important;
      min-height: 0 !important;
      height: 100% !important;
    }

    .geo-map-viewer-dialog .location-info {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 10px;
      margin-bottom: 8px;
      background-color: #f5f5f5;
      border-radius: 4px;
      flex-shrink: 0;
    }

    .geo-map-viewer-dialog .info-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .geo-map-viewer-dialog .info-text strong {
      font-size: 13px;
      color: #212121;
    }

    .geo-map-viewer-dialog .info-text span {
      font-size: 12px;
      color: #555555;
      word-break: break-word;
    }
  `],
  encapsulation: ViewEncapsulation.None
})
export class MapComponent implements OnDestroy {
  private readonly translationService = inject(TranslationService);
  readonly t = (key: string, fallback: string = '') => this.translationService.translate(key, fallback);

  @ViewChild('mapContainer') mapContainer!: ElementRef;

  @Input() visible = false;
  @Input() latitude: number | null = null;
  @Input() longitude: number | null = null;
  @Input() address = '';
  @Input() title = '';
  @Input() dialogWidth = '460px';
  @Input() mapHeight = '260px';

  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() close = new EventEmitter<void>();

  private map?: L.Map;
  private resizeObserver?: ResizeObserver;
  private initTimer: ReturnType<typeof setTimeout> | null = null;
  private resizeTimer: ReturnType<typeof setTimeout> | null = null;

  get hasValidCoordinates(): boolean {
    return (
      this.latitude !== null &&
      this.latitude !== undefined &&
      this.longitude !== null &&
      this.longitude !== undefined &&
      Number.isFinite(Number(this.latitude)) &&
      Number.isFinite(Number(this.longitude))
    );
  }

  get formattedAddress(): string {
    if (!this.address) return 'N/A';
    return this.address.replace(/_/g, ' ').replace(/,_/g, ', ');
  }

  onDialogShow(): void {
    this.clearTimers();
    this.initTimer = setTimeout(() => {
      if (this.visible) {
        this.initMap();
      }
    }, 200);
  }

  initMap(): void {
    if (!this.mapContainer || !this.hasValidCoordinates) {
      return;
    }

    const lat = Number(this.latitude);
    const lng = Number(this.longitude);
    const container = this.mapContainer.nativeElement;

    if (this.map) {
      this.map.remove();
      this.map = undefined;
    }

    const mapId = 'map-' + Date.now();
    container.id = mapId;

    this.map = L.map(mapId, {
      center: [lat, lng],
      zoom: 15,
      scrollWheelZoom: true,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19
    }).addTo(this.map);

    const markerIcon = L.divIcon({
      className: 'leaflet-geo-marker-icon',
      html: '<i class="pi pi-map-marker" style="font-size: 2rem; color: #ef4444; text-shadow: 0 1px 3px rgba(0,0,0,0.35);"></i>',
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      popupAnchor: [0, -32]
    });

    const marker = L.marker([lat, lng], { icon: markerIcon }).addTo(this.map);

    const popupEl = document.createElement('div');
    if (this.address) {
      const strong = document.createElement('strong');
      strong.textContent = this.formattedAddress;
      popupEl.appendChild(strong);
      popupEl.appendChild(document.createElement('br'));
    }
    const coordText = document.createElement('span');
    coordText.textContent = `${lat}, ${lng}`;
    popupEl.appendChild(coordText);
    marker.bindPopup(popupEl).openPopup();

    this.resizeTimer = setTimeout(() => {
      if (this.map) {
        this.map.invalidateSize({ animate: false });
      }
    }, 100);

    this.disconnectResizeObserver();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        if (this.map) {
          this.map.invalidateSize({ animate: false });
        }
      });
      this.resizeObserver.observe(container);
    }
  }

  onMapContainerResize(): void {
    if (this.resizeTimer !== null) {
      clearTimeout(this.resizeTimer);
    }
    this.resizeTimer = setTimeout(() => {
      if (this.map) {
        this.map.invalidateSize({ animate: false });
      }
    }, 150);
  }

  openInGoogleMaps(): void {
    if (!this.hasValidCoordinates) {
      return;
    }
    const url = `https://www.google.com/maps?q=${encodeURIComponent(String(this.latitude))},${encodeURIComponent(String(this.longitude))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  onClose(): void {
    this.clearTimers();
    this.disconnectResizeObserver();
    this.visible = false;
    this.visibleChange.emit(false);
    this.close.emit();

    if (this.map) {
      this.map.remove();
      this.map = undefined;
    }
  }

  private disconnectResizeObserver(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = undefined;
    }
  }

  private clearTimers(): void {
    if (this.initTimer !== null) {
      clearTimeout(this.initTimer);
      this.initTimer = null;
    }
    if (this.resizeTimer !== null) {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = null;
    }
  }

  ngOnDestroy(): void {
    this.clearTimers();
    this.disconnectResizeObserver();
    if (this.map) {
      this.map.remove();
      this.map = undefined;
    }
  }
}