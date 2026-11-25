import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject
} from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

// PrimeNG
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ChartModule } from 'primeng/chart';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule } from 'primeng/tooltip';

export type DatePresetKey = 'today' | 'thisWeek' | 'thisMonth' | 'qtr' | 'year' | 'custom';

// Services & Models
import { TranslationService } from '@/core/i18n/translation.service';
import { VehicleMasterDashboardService } from './vehicle-master-dashboard.service';
import {
  VehicleMasterDashboardData,
  VendorWiseLiveStatus,
  VendorWisePerformance,
  DocumentCardItem,
  SegmentOption
} from './vehicle-master-dashboard.model';

@Component({
  selector: 'app-vehicle-master-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    DecimalPipe,
    ButtonModule,
    CardModule,
    ChartModule,
    DatePickerModule,
    SelectModule,
    SkeletonModule,
    TooltipModule
  ],
  templateUrl: './vehicle-master-dashboard.component.html',
  styleUrls: ['./vehicle-master-dashboard.component.scss']
})
export class VehicleMasterDashboardComponent implements OnInit, OnDestroy {
  private readonly dashboardService = inject(VehicleMasterDashboardService);
  private readonly translationService = inject(TranslationService);
  private readonly destroy$ = new Subject<void>();

  readonly t = this.translationService.translate.bind(this.translationService);

  // Reactive State Signals
  readonly isLoading = signal<boolean>(true);
  readonly isSearching = signal<boolean>(false);
  readonly isRefreshing = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly summaryData = signal<VehicleMasterDashboardData | null>(null);
  readonly selectedSegment = signal<string>('all');
  readonly isAllVendorsVisible = signal<boolean>(false);

  // Date Presets & Custom Filter
  readonly selectedPreset = signal<DatePresetKey>('thisWeek');
  readonly startDate = signal<Date>(this.calculateDateRange('thisWeek').start);
  readonly endDate = signal<Date>(this.calculateDateRange('thisWeek').end);

  get datePresets() {
    return [
      { key: 'today' as const, label: this.t('label.today', 'Today') },
      { key: 'thisWeek' as const, label: this.t('label.thisWeek', 'This Week') },
      { key: 'thisMonth' as const, label: this.t('label.thisMonth', 'This Month') },
      { key: 'qtr' as const, label: this.t('label.qtr', 'Qtr') },
      { key: 'year' as const, label: this.t('label.year', 'Year') },
      { key: 'custom' as const, label: this.t('label.customDates', 'Custom Dates') }
    ];
  }

  calculateDateRange(preset: DatePresetKey): { start: Date; end: Date } {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    switch (preset) {
      case 'today': {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        return { start, end };
      }
      case 'thisWeek': {
        const start = new Date(now);
        start.setDate(now.getDate() - 6);
        start.setHours(0, 0, 0, 0);
        return { start, end };
      }
      case 'thisMonth': {
        const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
        return { start, end };
      }
      case 'qtr': {
        const currentQuarter = Math.floor(now.getMonth() / 3);
        const start = new Date(now.getFullYear(), currentQuarter * 3, 1, 0, 0, 0);
        return { start, end };
      }
      case 'year': {
        const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0);
        return { start, end };
      }
      case 'custom':
      default: {
        return { start: this.startDate?.() || now, end: this.endDate?.() || end };
      }
    }
  }

  selectPreset(key: DatePresetKey): void {
    this.selectedPreset.set(key);
    if (key !== 'custom') {
      const { start, end } = this.calculateDateRange(key);
      this.startDate.set(start);
      this.endDate.set(end);
      this.loadData();
    }
  }

  // Computed Values - Top 4 KPIs
  readonly vehicleOverview = computed(() => this.summaryData()?.vehicleOverview);

  readonly totalVehicles = computed(() => this.vehicleOverview()?.totalVehicles ?? 0);
  readonly withGps = computed(() => this.vehicleOverview()?.withGps ?? 0);
  readonly withoutGps = computed(() => this.vehicleOverview()?.withoutGps ?? 0);

  readonly gpsCoveragePercent = computed(() => {
    const total = this.totalVehicles();
    if (!total) return '0.0';
    return ((this.withGps() / total) * 100).toFixed(1);
  });

  readonly withoutGpsPercent = computed(() => {
    const total = this.totalVehicles();
    if (!total) return '0.0';
    return ((this.withoutGps() / total) * 100).toFixed(1);
  });

  // Aggregated GPS Live Overview
  readonly gpsLiveOverview = computed(() => {
    const live = this.summaryData()?.gpsDevices?.liveOverview;
    const vendorLive = this.summaryData()?.gpsDevices?.vendorWiseLiveStatus || [];

    if (live && (live.running > 0 || live.stopped > 0 || live.offline > 0 || live.totalDevices > 0)) {
      return live;
    }

    if (vendorLive.length > 0) {
      const running = vendorLive.reduce((acc, v) => acc + (v.running || 0), 0);
      const stopped = vendorLive.reduce((acc, v) => acc + (v.stopped || 0), 0);
      const offline = vendorLive.reduce((acc, v) => acc + (v.offline || 0), 0);
      const totalDevices = vendorLive.reduce((acc, v) => acc + (v.totalDevices || 0), 0);
      return {
        totalDevices: totalDevices || (running + stopped + offline),
        running,
        stopped,
        offline
      };
    }

    return live || { totalDevices: 0, running: 0, stopped: 0, offline: 0 };
  });

  readonly offlineGpsCount = computed(() => this.gpsLiveOverview().offline);
  readonly runningCount = computed(() => this.gpsLiveOverview().running);
  readonly stoppedCount = computed(() => this.gpsLiveOverview().stopped);

  readonly totalGpsDevices = computed(() => {
    const live = this.gpsLiveOverview();
    return live.totalDevices || (live.running + live.stopped + live.offline) || this.withGps() || 0;
  });

  readonly offlineGpsPercent = computed(() => {
    const total = this.totalGpsDevices();
    if (!total) return '0';
    return Math.round((this.offlineGpsCount() / total) * 100).toString();
  });

  readonly runningPercent = computed(() => {
    const total = this.totalGpsDevices();
    if (!total) return 0;
    return Math.round((this.runningCount() / total) * 100);
  });

  readonly stoppedPercent = computed(() => {
    const total = this.totalGpsDevices();
    if (!total) return 0;
    return Math.round((this.stoppedCount() / total) * 100);
  });

  readonly offlinePercent = computed(() => {
    const total = this.totalGpsDevices();
    if (!total) return 0;
    return Math.round((this.offlineGpsCount() / total) * 100);
  });

  readonly isAllOffline = computed(() => {
    return this.runningCount() === 0 && this.stoppedCount() === 0 && this.offlineGpsCount() > 0;
  });

  // Dynamic Segments from Document bySegment
  readonly segmentOptions = computed<SegmentOption[]>(() => {
    const defaultOption: SegmentOption = {
      label: this.t('label.allSegments', 'All Segments'),
      value: 'all',
      ids: ['all'],
      names: ['all']
    };

    const raw = this.summaryData()?.documentExpiries;
    if (!raw || typeof raw !== 'object') return [defaultOption];

    // Superset of unique segments across all document types
    const uniqueSegmentsMap = new Map<string, { label: string; value: string; ids: Set<string>; names: Set<string> }>();

    for (const docKey of Object.keys(raw)) {
      const doc = raw[docKey];
      if (!doc || !Array.isArray(doc.bySegment)) continue;

      for (const seg of doc.bySegment) {
        if (!seg || typeof seg !== 'object') continue;

        const rawName = (seg.segmentName || seg.name || seg.segment || '').trim();
        const rawId = (seg.segmentId !== undefined && seg.segmentId !== null
          ? String(seg.segmentId)
          : (seg.id !== undefined && seg.id !== null ? String(seg.id) : '')).trim();

        // Skip empty segment objects (e.g. {})
        if (!rawName && !rawId) continue;

        // Determine human-readable label
        let label = rawName || rawId;
        if (label.toLowerCase() === 'unassigned') {
          label = 'Unassigned';
        }

        const normalizedKey = rawName ? rawName.toLowerCase() : rawId.toLowerCase();

        let entry = uniqueSegmentsMap.get(normalizedKey);
        if (!entry) {
          entry = {
            label,
            value: normalizedKey,
            ids: new Set<string>(),
            names: new Set<string>()
          };
          uniqueSegmentsMap.set(normalizedKey, entry);
        }

        if (rawId) {
          entry.ids.add(rawId);
          entry.ids.add(rawId.toLowerCase());
        }
        if (rawName) {
          entry.names.add(rawName);
          entry.names.add(rawName.toLowerCase());
        }
      }
    }

    const dynamicSegments: SegmentOption[] = Array.from(uniqueSegmentsMap.values())
      .map((item) => ({
        label: item.label,
        value: item.value,
        ids: Array.from(item.ids),
        names: Array.from(item.names)
      }))
      .sort((a, b) => {
        if (a.label.toLowerCase() === 'unassigned') return 1;
        if (b.label.toLowerCase() === 'unassigned') return -1;
        return a.label.localeCompare(b.label);
      });

    return [defaultOption, ...dynamicSegments];
  });

  // Dynamic Document Cards List (Filtered by selectedSegment)
  readonly documentCards = computed<DocumentCardItem[]>(() => {
    const raw = this.summaryData()?.documentExpiries;
    if (!raw || typeof raw !== 'object') return [];

    const activeSegment = this.selectedSegment();
    const options = this.segmentOptions();
    const selectedOption = options.find((opt) => opt.value === activeSegment);

    return Object.keys(raw).map((key) => {
      const doc = raw[key] || {};
      const config = this.getDocumentStyleConfig(key);

      const isRC = key.toLowerCase().includes('registration');
      const docHasDetailed = isRC || doc.expiringIn1Week !== undefined || doc.expiringIn2Weeks !== undefined || doc.expiringIn1Month !== undefined;

      let total = 0;
      let expired = 0;
      let expiringSoon = 0;
      let valid = 0;
      let expiringIn1Week: number | undefined;
      let expiringIn2Weeks: number | undefined;
      let expiringIn1Month: number | undefined;
      let hasDetailedExpiry = docHasDetailed;

      if (!activeSegment || activeSegment === 'all') {
        // Show Document Overall Summary
        total = doc.total ?? 0;
        expired = doc.expired ?? 0;
        valid = doc.valid ?? 0;

        expiringIn1Week = doc.expiringIn1Week ?? 0;
        expiringIn2Weeks = doc.expiringIn2Weeks ?? 0;
        expiringIn1Month = doc.expiringIn1Month ?? 0;

        if (doc.expiringSoon !== undefined) {
          expiringSoon = doc.expiringSoon;
        } else if (docHasDetailed) {
          expiringSoon = (expiringIn1Week || 0) + (expiringIn2Weeks || 0) + (expiringIn1Month || 0);
        }
      } else {
        // Match selected segment against document's bySegment entries
        const segList = Array.isArray(doc.bySegment) ? doc.bySegment : [];

        const matchingSegments = segList.filter((s) => {
          if (!s || typeof s !== 'object') return false;

          const sId = (s.segmentId !== undefined && s.segmentId !== null
            ? String(s.segmentId)
            : (s.id !== undefined && s.id !== null ? String(s.id) : '')).trim();
          const sName = (s.segmentName || s.name || s.segment || '').trim();

          // 1. Direct match with activeSegment value
          if (activeSegment === sId || activeSegment.toLowerCase() === sId.toLowerCase()) return true;
          if (activeSegment.toLowerCase() === sName.toLowerCase()) return true;

          // 2. Check against selectedOption's registered IDs and Names
          if (selectedOption) {
            if (sId && selectedOption.ids && selectedOption.ids.some((id) => id.toLowerCase() === sId.toLowerCase())) {
              return true;
            }
            if (sName && selectedOption.names && selectedOption.names.some((name) => name.toLowerCase() === sName.toLowerCase())) {
              return true;
            }
            if (sName && selectedOption.value.toLowerCase() === sName.toLowerCase()) {
              return true;
            }
          }

          return false;
        });

        if (matchingSegments.length > 0) {
          let segTotal = 0;
          let segExpired = 0;
          let segExpiringSoon = 0;
          let segValid = 0;
          let segExp1W = 0;
          let segExp2W = 0;
          let segExp1M = 0;
          let segHasDetailed = false;
          let segHasExpiringSoonProp = false;

          for (const seg of matchingSegments) {
            segTotal += (seg.total ?? 0);
            segExpired += (seg.expired ?? 0);
            segValid += (seg.valid ?? 0);

            if (seg.expiringIn1Week !== undefined || seg.expiringIn2Weeks !== undefined || seg.expiringIn1Month !== undefined) {
              segHasDetailed = true;
              segExp1W += (seg.expiringIn1Week ?? 0);
              segExp2W += (seg.expiringIn2Weeks ?? 0);
              segExp1M += (seg.expiringIn1Month ?? 0);
            }

            if (seg.expiringSoon !== undefined) {
              segHasExpiringSoonProp = true;
              segExpiringSoon += seg.expiringSoon;
            }
          }

          total = segTotal;
          expired = segExpired;
          valid = segValid;

          if (docHasDetailed || segHasDetailed) {
            hasDetailedExpiry = true;
            expiringIn1Week = segExp1W;
            expiringIn2Weeks = segExp2W;
            expiringIn1Month = segExp1M;
            expiringSoon = segHasExpiringSoonProp ? segExpiringSoon : (segExp1W + segExp2W + segExp1M);
          } else {
            expiringSoon = segExpiringSoon;
          }
        } else {
          // Document has no data matching this segment -> show 0 for compliance metrics
          total = 0;
          expired = 0;
          expiringSoon = 0;
          valid = 0;
          if (docHasDetailed) {
            hasDetailedExpiry = true;
            expiringIn1Week = 0;
            expiringIn2Weeks = 0;
            expiringIn1Month = 0;
          }
        }
      }

      return {
        key,
        label: config.label,
        icon: config.icon,
        color: config.color,
        bgColor: config.bgColor,
        total,
        expired,
        expiringSoon,
        expiringIn1Week,
        expiringIn2Weeks,
        expiringIn1Month,
        hasDetailedExpiry,
        valid
      };
    });
  });

  // Fleet Summary Progress Bars
  readonly gpsEquippedBarWidth = computed(() => {
    const total = this.totalVehicles();
    if (!total) return 4;
    return Math.max(Math.round((this.withGps() / total) * 100), 4);
  });

  readonly withoutGpsBarWidth = computed(() => {
    const total = this.totalVehicles();
    if (!total) return 4;
    return Math.max(Math.round((this.withoutGps() / total) * 100), 4);
  });

  readonly gpsOfflineBarWidth = computed(() => {
    const total = this.totalVehicles();
    if (!total) return 4;
    return Math.max(Math.round((this.offlineGpsCount() / total) * 100), 4);
  });

  // Vendor Performance Table
  readonly vendorPerformanceRows = computed(() => {
    const rows = this.summaryData()?.gpsDevices?.vendorWisePerformance || [];
    if (this.isAllVendorsVisible()) {
      return rows;
    }
    return rows.slice(0, 5);
  });

  readonly totalPerformanceRowsCount = computed(() => {
    return this.summaryData()?.gpsDevices?.vendorWisePerformance?.length ?? 0;
  });

  // Doughnut Chart Data & Options
  readonly donutChartData = computed(() => {
    const running = this.runningCount();
    const stopped = this.stoppedCount();
    const offline = this.offlineGpsCount();
    const isEmpty = running === 0 && stopped === 0 && offline === 0;

    return {
      labels: [
        this.t('label.running', 'Running'),
        this.t('label.stopped', 'Stopped'),
        this.t('label.offline', 'Offline')
      ],
      datasets: [
        {
          data: isEmpty ? [0, 0, 1] : [running, stopped, offline],
          backgroundColor: isEmpty ? ['#e2e8f0', '#e2e8f0', '#ef4444'] : ['#22c55e', '#f59e0b', '#ef4444'],
          hoverBackgroundColor: isEmpty ? ['#cbd5e1', '#cbd5e1', '#dc2626'] : ['#16a34a', '#d97706', '#dc2626'],
          borderWidth: 0
        }
      ]
    };
  });

  readonly donutChartOptions = {
    cutout: '74%',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        enabled: true
      }
    }
  };

  ngOnInit(): void {
    this.loadData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // Format Date to "YYYY-MM-DD HH:mm:ss"
  private formatApiDate(date: Date, isEndOfDay = false): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const time = isEndOfDay ? '23:59:59' : '00:00:00';
    return `${y}-${m}-${d} ${time}`;
  }

  loadData(isSearch = false): void {
    if (isSearch) {
      this.isSearching.set(true);
    } else {
      this.isLoading.set(true);
    }
    this.errorMessage.set(null);

    const startDate = this.formatApiDate(this.startDate(), false);
    const endDate = this.formatApiDate(this.endDate(), true);

    this.dashboardService.getVehicleMasterSummary({
      startDate,
      endDate,
      includeEmpty: true
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (response?.status === 'success' && response.data) {
            this.summaryData.set(response.data);
          } else {
            this.errorMessage.set(
              response?.message || this.t('errorMessages.failedToLoadVehicleDashboard', 'Failed to load vehicle master dashboard summary.')
            );
          }
          this.isLoading.set(false);
          this.isSearching.set(false);
        },
        error: (err) => {
          const msg =
            err?.error?.message ||
            err?.message ||
            this.t('errorMessages.failedToLoadVehicleDashboard', 'Failed to load vehicle master dashboard summary.');
          this.errorMessage.set(msg);
          this.isLoading.set(false);
          this.isSearching.set(false);
        }
      });
  }

  onSearch(): void {
    this.loadData(true);
  }

  onRefresh(): void {
    this.loadData(true);
  }

  toggleShowAllVendors(): void {
    this.isAllVendorsVisible.update((v) => !v);
  }

  getDocumentStyleConfig(key: string): { label: string; icon: string; color: string; bgColor: string } {
    const normalizedKey = key.toLowerCase();

    if (normalizedKey.includes('insurance')) {
      return { label: 'Insurance', icon: 'pi pi-shield', color: '#2563eb', bgColor: '#eff6ff' };
    }
    if (normalizedKey.includes('fitness')) {
      return { label: 'Fitness Permit', icon: 'pi pi-check-square', color: '#059669', bgColor: '#ecfdf5' };
    }
    if (normalizedKey.includes('pollution')) {
      return { label: 'Pollution', icon: 'pi pi-compass', color: '#ea580c', bgColor: '#fff7ed' };
    }
    if (normalizedKey.includes('national')) {
      return { label: 'National Permit', icon: 'pi pi-id-card', color: '#4f46e5', bgColor: '#eef2ff' };
    }
    if (normalizedKey.includes('permit')) {
      return { label: 'Permit', icon: 'pi pi-file', color: '#9333ea', bgColor: '#faf5ff' };
    }
    if (normalizedKey.includes('tax')) {
      return { label: 'Tax', icon: 'pi pi-wallet', color: '#0d9488', bgColor: '#f0fdfa' };
    }
    if (normalizedKey.includes('registration')) {
      return { label: 'Registration Certificate', icon: 'pi pi-car', color: '#16a34a', bgColor: '#f0fdf4' };
    }
    if (normalizedKey.includes('other')) {
      return { label: 'Others', icon: 'pi pi-ellipsis-h', color: '#64748b', bgColor: '#f8fafc' };
    }

    // Default formatting for any other/new document key
    const formatted = key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase())
      .trim();

    return { label: formatted, icon: 'pi pi-file', color: '#6366f1', bgColor: '#eef2ff' };
  }
}
