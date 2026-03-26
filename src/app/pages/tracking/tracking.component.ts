// src/app/pages/tracking/tracking.component.ts

import {
  Component, OnInit, AfterViewInit, OnDestroy,
  signal, computed, inject, HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';

import {
  Vehicle, FilterTab, PlaybackSession, PlaybackProgress,
  PlaybackSpeed, VehicleSummary, TrackingFilter
} from '@/pages/tracking/tracking.model';
import { TrackingService } from '@/pages/tracking/tracking.service';
import { TrackingMapService } from '@/pages/tracking/tracking-map.service';
import { VehicleCardComponent } from '@/pages/tracking/components/vehicle-card/vehicle-card.component';
import { PlaybackBarComponent } from '@/pages/tracking/components/playback-bar/playback-bar.component';

@Component({
  selector: 'app-tracking',
  standalone: true,
  providers: [TrackingMapService],
  imports: [
    CommonModule, FormsModule,
    ButtonModule, InputTextModule, DropdownModule, CalendarModule,
    TooltipModule, TagModule, ProgressSpinnerModule,
    VehicleCardComponent, PlaybackBarComponent
  ],
  templateUrl: './tracking.component.html',
  styleUrls: ['./tracking.component.scss']
})
export class TrackingComponent implements OnInit, AfterViewInit, OnDestroy {

  private readonly trackingService = inject(TrackingService);
  private readonly mapService = inject(TrackingMapService);
  private readonly destroy$ = new Subject<void>();
  private hasCenteredOnce = false;

  // ─── State signals ─────────────────────────────────────────────────────────

  readonly allVehicles = signal<Vehicle[]>([]);
  readonly selectedVehicle = signal<Vehicle | null>(null);
  readonly activeFilter = signal<FilterTab>('All');
  readonly isLive = signal<boolean>(true);
  readonly isLoading = signal<boolean>(true);
  readonly isFilterPanelOpen = signal<boolean>(false);
  readonly isLeftPanelCollapsed = signal<boolean>(false);
  readonly mapType = signal<'map' | 'satellite'>('map');
  readonly summary = signal<VehicleSummary | null>(null);

  // ─── Draggable resize ─────────────────────────────────────────────────────

  readonly leftPanelWidth = signal<number>(340);
  isDragging = false;
  private dragStartX = 0;
  private dragStartWidth = 0;
  private readonly MIN_PANEL_WIDTH = 240;
  private readonly MAX_PANEL_WIDTH = 640;

  // ─── Filter form ───────────────────────────────────────────────────────────

  filter = signal<TrackingFilter>({
    vehicleNo: '', customerName: 'All', owner: 'All',
    gpsProvider: 'All', runningStatus: 'All', vehicleStatus: 'All',
    segment: 'All', fleet: 'All', startDate: null, endDate: null
  });

  readonly ddCustomers = signal<string[]>(['All']);
  readonly ddOwners = signal<string[]>(['All']);
  readonly ddGpsProviders = signal<string[]>(['All']);
  readonly ddSegments = signal<string[]>(['All']);
  readonly ddFleets = signal<string[]>(['All']);
  readonly ddRunningStatus = ['All', 'Running', 'Idle', 'Stopped', 'Offline', 'Maintenance'];
  readonly ddVehicleStatus = ['All', 'Active', 'Stopped', 'Offline', 'No GPS'];

  // ─── Playback state ────────────────────────────────────────────────────────

  readonly isPlaybackMode = signal<boolean>(false);
  readonly playbackSession = signal<PlaybackSession | null>(null);
  readonly isPlaybackLoading = signal<boolean>(false);
  readonly isPlaying = signal<boolean>(false);
  readonly playbackProgressData = signal<PlaybackProgress | null>(null);
  readonly playbackSpeed = signal<PlaybackSpeed>(1);
  readonly playbackDateRange = signal<Date[]>([
    new Date(Date.now() - 86400000), new Date()
  ]);

  // ─── Computed ──────────────────────────────────────────────────────────────

  readonly filteredVehicles = computed(() => {
    const f = this.filter();
    const tab = this.activeFilter();
    return this.allVehicles().filter(v => {
      if (tab !== 'All' && v.status !== tab) return false;
      if (f.vehicleNo && !v.vehicleNo.toLowerCase().includes(f.vehicleNo.toLowerCase())) return false;
      if (f.customerName !== 'All' && v.customerName !== f.customerName) return false;
      if (f.owner !== 'All' && v.owner !== f.owner) return false;
      if (f.gpsProvider !== 'All' && v.gpsProvider !== f.gpsProvider) return false;
      if (f.runningStatus !== 'All' && v.status !== f.runningStatus) return false;
      if (f.vehicleStatus !== 'All' && v.gpsStatus !== f.vehicleStatus) return false;
      if (f.segment !== 'All' && v.segment !== f.segment) return false;
      if (f.fleet !== 'All' && v.fleet !== f.fleet) return false;
      return true;
    });
  });

  readonly tabCounts = computed(() => {
    const all = this.allVehicles();
    return {
      All: all.length,
      Running: all.filter(v => v.status === 'Running').length,
      Idle: all.filter(v => v.status === 'Idle').length,
      Stopped: all.filter(v => v.status === 'Stopped').length,
      Offline: all.filter(v => v.status === 'Offline').length,
      Maintenance: all.filter(v => v.status === 'Maintenance').length
    };
  });

  readonly hasActiveFilters = computed(() => {
    const f = this.filter();
    return !!(f.vehicleNo || f.customerName !== 'All' || f.owner !== 'All' ||
      f.gpsProvider !== 'All' || f.runningStatus !== 'All' || f.vehicleStatus !== 'All' ||
      f.segment !== 'All' || f.fleet !== 'All' || f.startDate || f.endDate);
  });

  readonly filterTabs: { label: string; value: FilterTab; color: string; icon: string }[] = [
    { label: 'All',         value: 'All',         color: '',        icon: 'pi-list'        },
    { label: 'Running',     value: 'Running',     color: '#16a34a', icon: 'pi-play'        },
    { label: 'Idle',        value: 'Idle',        color: '#d97706', icon: 'pi-pause'       },
    { label: 'Stopped',     value: 'Stopped',     color: '#dc2626', icon: 'pi-minus-circle'},
    { label: 'Offline',     value: 'Offline',     color: '#4b5563', icon: 'pi-wifi'        },
    { label: 'Maintenance', value: 'Maintenance', color: '#7c3aed', icon: 'pi-cog'         }
  ];

  readonly today = new Date();

  // ── All summary tiles are now clickable and filter list ───────────────────
  getSummaryTiles() {
    const s = this.summary();
    if (!s) return [];
    return [
      { label: 'Total',       count: s.totalVehicles, color: '#1d4ed8', icon: 'pi-car',           filterKey: 'All'         },
      { label: 'With GPS',    count: s.withGps,       color: '#16a34a', icon: 'pi-map-marker',    filterKey: 'withGps'     },
      { label: 'No GPS',      count: s.withoutGps,    color: '#4b5563', icon: 'pi-ban',           filterKey: 'noGps'       },
      { label: 'Running',     count: s.running,       color: '#16a34a', icon: 'pi-play',          filterKey: 'Running'     },
      { label: 'Stopped',     count: s.stopped,       color: '#dc2626', icon: 'pi-minus-circle',  filterKey: 'Stopped'     },
      { label: 'Offline',     count: s.offline,       color: '#4b5563', icon: 'pi-wifi',          filterKey: 'Offline'     },
      { label: 'Maintenance', count: s.onMaintenance, color: '#7c3aed', icon: 'pi-cog',           filterKey: 'Maintenance' }
    ];
  }

  // ─── Lifecycle ─────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this.setupMapCallbacks();
    this.loadDropdownOptions();
    this.loadVehicles();
    this.loadSummary();
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.mapService.initMap('tracking-map'), 0);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.mapService.destroy();
  }

  // ─── Drag resize ───────────────────────────────────────────────────────────

  onResizeMouseDown(event: MouseEvent): void {
    event.preventDefault();
    this.isDragging = true;
    this.dragStartX = event.clientX;
    this.dragStartWidth = this.leftPanelWidth();
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  @HostListener('document:mousemove', ['$event'])
  onDocumentMouseMove(event: MouseEvent): void {
    if (!this.isDragging) return;
    const newWidth = Math.max(
      this.MIN_PANEL_WIDTH,
      Math.min(this.MAX_PANEL_WIDTH, this.dragStartWidth + event.clientX - this.dragStartX)
    );
    this.leftPanelWidth.set(newWidth);
    this.mapService.invalidateSize();
  }

  @HostListener('document:mouseup')
  onDocumentMouseUp(): void {
    if (this.isDragging) {
      this.isDragging = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
  }

  refreshTrackingData(): void {
    this.trackingService.getTrackingData(true).subscribe({
      next: (res) => {
        this.loadVehicles();
        this.loadSummary();
        this.loadDropdownOptions();
      },
      error: (err) => {
        console.error('Error:', err);
      }
    });

  }

  // ─── Data loaders ──────────────────────────────────────────────────────────

  loadVehicles(): void {
    this.isLoading.set(true);
    this.trackingService.getVehicles().pipe(takeUntil(this.destroy$)).subscribe({
      next: v => {
        this.allVehicles.set(v);
        this.isLoading.set(false);
        setTimeout(() => {
          this.refreshMapMarkers();
          if (!this.hasCenteredOnce) {
            this.mapService.fitAllVehicles({ fallbackToIndia: true, maxZoom: 10 });
            this.hasCenteredOnce = true;
          }
        }, 100);
      },
      error: () => this.isLoading.set(false)
    });
  }

  loadSummary(): void {
    this.trackingService.getVehicleSummary().pipe(takeUntil(this.destroy$))
      .subscribe(s => this.summary.set(s));
  }

  loadDropdownOptions(): void {
    this.trackingService.getDropdownOptions().pipe(takeUntil(this.destroy$)).subscribe(opts => {
      this.ddCustomers.set(opts.customers);
      this.ddOwners.set(opts.owners);
      this.ddGpsProviders.set(opts.gpsProviders);
      this.ddSegments.set(opts.segments);
      this.ddFleets.set(opts.fleets);
    });
  }

  loadPlaybackData(): void {
    const vehicle = this.selectedVehicle();
    const [start, end] = this.playbackDateRange();
    if (!vehicle || !start || !end) return;
    this.isPlaybackLoading.set(true);
    this.playbackSession.set(null);
    this.trackingService.getPlaybackData(vehicle.id, start, end)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: s => { this.playbackSession.set(s); this.isPlaybackLoading.set(false); },
        error: () => this.isPlaybackLoading.set(false)
      });
  }

  // ─── Filter handlers ───────────────────────────────────────────────────────

  onFilterChange(tab: FilterTab): void {
    this.activeFilter.set(tab);
    setTimeout(() => this.refreshMapMarkers(), 0);
  }

  onFilterFieldUpdate(field: keyof TrackingFilter, value: any): void {
    this.filter.update(f => ({ ...f, [field]: value }));
    setTimeout(() => this.refreshMapMarkers(), 0);
  }

  onApplyFilters(): void { this.isFilterPanelOpen.set(false); this.refreshMapMarkers(); }

  onClearFilters(): void {
    this.filter.set({
      vehicleNo: '', customerName: 'All', owner: 'All',
      gpsProvider: 'All', runningStatus: 'All', vehicleStatus: 'All',
      segment: 'All', fleet: 'All', startDate: null, endDate: null
    });
    this.activeFilter.set('All');
    this.refreshMapMarkers();
  }

  // ─── Summary tile click — ALL tiles filter ────────────────────────────────

  onSummaryTileClick(filterKey: string): void {
    if (filterKey === 'All') {
      this.activeFilter.set('All');
      this.filter.update(f => ({ ...f, vehicleStatus: 'All', runningStatus: 'All' }));
    } else if (filterKey === 'withGps') {
      this.activeFilter.set('All');
      this.filter.update(f => ({ ...f, vehicleStatus: 'Active', runningStatus: 'All' }));
    } else if (filterKey === 'noGps') {
      this.activeFilter.set('All');
      this.filter.update(f => ({ ...f, vehicleStatus: 'No GPS', runningStatus: 'All' }));
    } else {
      this.activeFilter.set(filterKey as FilterTab);
      this.filter.update(f => ({ ...f, runningStatus: 'All', vehicleStatus: 'All' }));
    }
    this.refreshMapMarkers();
  }


  downloadTrackingData(): void {

  }

  // ─── UI handlers ───────────────────────────────────────────────────────────

  onVehicleSelect(vehicle: Vehicle): void {
    this.selectedVehicle.set(vehicle);
    this.mapService.zoomToVehicle(vehicle);
  }

  onFitAll(): void {
    this.selectedVehicle.set(null);
    this.activeFilter.set('All');
    this.filter.update(f => ({ ...f, vehicleStatus: 'All', runningStatus: 'All' }));
    this.mapService.fitAllVehicles({ fallbackToIndia: true });
  }

  onToggleLive(): void { this.isLive.update(v => !v); }
  onToggleFilterPanel(): void { this.isFilterPanelOpen.update(v => !v); }

  onToggleLeftPanel(): void {
    this.isLeftPanelCollapsed.update(v => !v);
    setTimeout(() => this.mapService.invalidateSize(), 310);
  }

  onMapTypeChange(type: 'map' | 'satellite'): void {
    this.mapType.set(type);
    this.mapService.setMapType(type);
  }

  // ─── Playback handlers ─────────────────────────────────────────────────────

  onOpenPlayback(vehicle: Vehicle): void {
    this.selectedVehicle.set(vehicle);
    this.isPlaybackMode.set(true);
    this.mapService.setPlaybackMode(true);
    this.loadPlaybackData();
  }

  onClosePlayback(): void {
    this.isPlaybackMode.set(false);
    this.isPlaying.set(false);
    this.playbackSession.set(null);
    this.playbackProgressData.set(null);
    this.mapService.stopPlayback();
    this.mapService.setPlaybackMode(false);
    setTimeout(() => this.refreshMapMarkers(), 0);
  }

  onPlaybackPlay(): void {
    const s = this.playbackSession(); if (!s) return;
    this.isPlaying.set(true);
    this.mapService.startPlayback(s, this.playbackSpeed());
  }

  onPlaybackPause(): void { this.isPlaying.set(false); this.mapService.pausePlayback(); }
  onPlaybackResume(): void { this.isPlaying.set(true); this.mapService.resumePlayback(this.playbackSpeed()); }

  onPlaybackStop(): void {
    this.isPlaying.set(false);
    this.playbackProgressData.set(null);
    this.mapService.stopPlayback();
  }

  onPlaybackSeek(progress: number): void { this.mapService.seekPlayback(progress); }

  onPlaybackSpeedChange(speed: PlaybackSpeed): void {
    this.playbackSpeed.set(speed);
    if (this.isPlaying()) { this.mapService.pausePlayback(); this.mapService.resumePlayback(speed); }
  }

  onPlaybackDateRangeChange(dates: Date[]): void { this.playbackDateRange.set(dates); }

  onPlaybackLoad(): void {
    this.isPlaying.set(false);
    this.playbackProgressData.set(null);
    this.mapService.stopPlayback();
    this.loadPlaybackData();
  }

  // ─── Map callbacks ─────────────────────────────────────────────────────────

  private setupMapCallbacks(): void {
    this.mapService.onMarkerClick((vehicle: Vehicle) => this.selectedVehicle.set(vehicle));
    this.mapService.onPlaybackProgress((data: PlaybackProgress) => {
      this.playbackProgressData.set(data);
    });
    this.mapService.onPlaybackEnd(() => this.isPlaying.set(false));
  }

  private refreshMapMarkers(): void { this.mapService.addVehicles(this.filteredVehicles()); }

  getTabCount(tab: FilterTab): number {
    return (this.tabCounts() as Record<string, number>)[tab] ?? 0;
  }

  trackByVehicleId(_i: number, v: Vehicle): string { return v.id; }
}
