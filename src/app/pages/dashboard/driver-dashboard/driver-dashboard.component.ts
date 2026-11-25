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
import { DatePickerModule } from 'primeng/datepicker';
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule } from 'primeng/tooltip';

// Services & Models
import { TranslationService } from '@/core/i18n/translation.service';
import { DriverDashboardService } from './driver-dashboard.service';
import {
  DriverDashboardData,
  DriverItem,
  RegistrationCardItem,
  DatePresetKey
} from './driver-dashboard.model';

@Component({
  selector: 'app-driver-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    DecimalPipe,
    ButtonModule,
    CardModule,
    DatePickerModule,
    SkeletonModule,
    TooltipModule
  ],
  templateUrl: './driver-dashboard.component.html',
  styleUrls: ['./driver-dashboard.component.scss']
})
export class DriverDashboardComponent implements OnInit, OnDestroy {
  private readonly dashboardService = inject(DriverDashboardService);
  private readonly translationService = inject(TranslationService);
  private readonly destroy$ = new Subject<void>();

  readonly t = this.translationService.translate.bind(this.translationService);

  // Reactive State Signals
  readonly isLoading = signal<boolean>(true);
  readonly isSearching = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly summaryData = signal<DriverDashboardData | null>(null);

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

  // Raw Summary Data Computeds
  readonly registrationStatus = computed(() => this.summaryData()?.registrationStatus);
  readonly overall = computed(() => this.summaryData()?.driverPerformance?.overall);
  readonly rawDrivers = computed(() => this.summaryData()?.driverPerformance?.drivers || []);

  // ==========================================
  // SECTION 1: REGISTRATION & COMPLIANCE KEYS
  // ==========================================
  readonly regTotalDrivers = computed(() => this.registrationStatus()?.totalDrivers ?? 0);
  readonly guarantorVerified = computed(() => this.registrationStatus()?.guarantorVerified ?? 0);
  readonly guarantorPending = computed(() => this.registrationStatus()?.guarantorPendingVerification ?? 0);
  readonly guarantorNotAssigned = computed(() => this.registrationStatus()?.guarantorNotAssigned ?? 0);
  readonly inactiveCount = computed(() => this.registrationStatus()?.inactive ?? 0);
  readonly blacklistedCount = computed(() => this.registrationStatus()?.blacklisted ?? 0);

  // Percentages for Registration Categories
  readonly verifiedPercent = computed(() => {
    const total = this.regTotalDrivers();
    return total > 0 ? ((this.guarantorVerified() / total) * 100).toFixed(1) : '0.0';
  });
  readonly pendingPercent = computed(() => {
    const total = this.regTotalDrivers();
    return total > 0 ? ((this.guarantorPending() / total) * 100).toFixed(1) : '0.0';
  });
  readonly notAssignedPercent = computed(() => {
    const total = this.regTotalDrivers();
    return total > 0 ? ((this.guarantorNotAssigned() / total) * 100).toFixed(1) : '0.0';
  });
  readonly inactivePercent = computed(() => {
    const total = this.regTotalDrivers();
    return total > 0 ? ((this.inactiveCount() / total) * 100).toFixed(1) : '0.0';
  });
  readonly blacklistedPercent = computed(() => {
    const total = this.regTotalDrivers();
    return total > 0 ? ((this.blacklistedCount() / total) * 100).toFixed(1) : '0.0';
  });

  // 5 Registration Status Cards (No duplicate keys)
  readonly registrationCards = computed<RegistrationCardItem[]>(() => {
    return [
      {
        key: 'verified',
        label: this.t('label.guarantorVerified', 'Guarantor Verified'),
        icon: 'pi pi-check-circle',
        count: this.guarantorVerified(),
        percent: this.verifiedPercent(),
        color: '#10b981',
        bgColor: '#ecfdf5',
        borderColor: '#a7f3d0',
        badgeClass: 'bg-emerald-100 text-emerald-700',
        badgeLabel: this.t('label.verified', 'Verified')
      },
      {
        key: 'pending',
        label: this.t('label.guarantorPendingVerification', 'Pending Verification'),
        icon: 'pi pi-clock',
        count: this.guarantorPending(),
        percent: this.pendingPercent(),
        color: '#f59e0b',
        bgColor: '#fffbeb',
        borderColor: '#fde68a',
        badgeClass: 'bg-amber-100 text-amber-700',
        badgeLabel: this.t('label.inReview', 'In Review')
      },
      {
        key: 'notAssigned',
        label: this.t('label.guarantorNotAssigned', 'Guarantor Not Assigned'),
        icon: 'pi pi-user-minus',
        count: this.guarantorNotAssigned(),
        percent: this.notAssignedPercent(),
        color: '#3b82f6',
        bgColor: '#eff6ff',
        borderColor: '#bfdbfe',
        badgeClass: 'bg-blue-100 text-blue-700',
        badgeLabel: this.t('label.actionNeeded', 'Action Needed')
      },
      {
        key: 'inactive',
        label: this.t('label.inactiveDrivers', 'Inactive Drivers'),
        icon: 'pi pi-ban',
        count: this.inactiveCount(),
        percent: this.inactivePercent(),
        color: '#64748b',
        bgColor: '#f8fafc',
        borderColor: '#cbd5e1',
        badgeClass: 'bg-slate-100 text-slate-700',
        badgeLabel: this.t('label.inactive', 'Inactive')
      },
      {
        key: 'blacklisted',
        label: this.t('label.blacklisted', 'Blacklisted'),
        icon: 'pi pi-times-circle',
        count: this.blacklistedCount(),
        percent: this.blacklistedPercent(),
        color: '#ef4444',
        bgColor: '#fef2f2',
        borderColor: '#fecaca',
        badgeClass: 'bg-red-100 text-red-700',
        badgeLabel: this.t('label.blocked', 'Blocked')
      }
    ];
  });

  // ==========================================
  // SECTION 2: DRIVER PERFORMANCE OVERALL KEYS
  // ==========================================
  readonly perfTotalDrivers = computed(() => this.overall()?.totalDrivers ?? 0);
  readonly activeDrivers = computed(() => this.overall()?.activeDrivers ?? 0);
  readonly totalTrips = computed(() => this.overall()?.totalTrips ?? 0);
  readonly totalKm = computed(() => this.overall()?.totalKm ?? 0);
  readonly loadedKm = computed(() => this.overall()?.loadedKm ?? 0);
  readonly emptyKm = computed(() => this.overall()?.emptyKm ?? 0);
  readonly emptyRunPercent = computed(() => this.overall()?.emptyRunPercent ?? 0);
  readonly licenseExpiringCount = computed(() => this.overall()?.licenseExpiringIn1Month ?? 0);

  // Performance Derived Ratios & Bar Widths
  readonly activeDriversPercent = computed(() => {
    const total = this.perfTotalDrivers();
    return total > 0 ? ((this.activeDrivers() / total) * 100).toFixed(1) : '0.0';
  });

  readonly activeDriversBarWidth = computed(() => {
    const total = this.perfTotalDrivers();
    if (!total) return 0;
    return Math.min(100, Math.round((this.activeDrivers() / total) * 100));
  });

  readonly loadedRunPercent = computed(() => {
    const total = this.totalKm();
    if (total > 0) return Math.round((this.loadedKm() / total) * 100);
    const empty = this.emptyRunPercent();
    return empty > 0 ? Math.max(0, 100 - empty) : 0;
  });

  readonly emptyKmPercent = computed(() => {
    const total = this.totalKm();
    if (total > 0) return Math.round((this.emptyKm() / total) * 100);
    return this.emptyRunPercent();
  });

  readonly loadedKmBarWidth = computed(() => {
    const total = this.totalKm();
    if (!total) return 0;
    return Math.min(100, Math.round((this.loadedKm() / total) * 100));
  });

  readonly emptyKmBarWidth = computed(() => {
    const total = this.totalKm();
    if (!total) return Math.min(100, this.emptyRunPercent() || 0);
    return Math.min(100, Math.round((this.emptyKm() / total) * 100));
  });

  readonly avgKmPerTrip = computed(() => {
    const trips = this.totalTrips();
    return trips > 0 ? Math.round(this.totalKm() / trips) : 0;
  });

  readonly emptyEfficiencyStatus = computed(() => {
    const val = this.emptyRunPercent();
    if (val <= 15) {
      return {
        label: this.t('label.optimal', 'Optimal'),
        colorClass: 'text-emerald-700 bg-emerald-50 border-emerald-200'
      };
    }
    if (val <= 30) {
      return {
        label: this.t('label.moderate', 'Moderate'),
        colorClass: 'text-amber-700 bg-amber-50 border-amber-200'
      };
    }
    return {
      label: this.t('label.highEmptyRun', 'High Empty Run'),
      colorClass: 'text-red-700 bg-red-50 border-red-200'
    };
  });

  // Top Drivers Leaderboard (from driverPerformance.drivers)
  readonly topDriversLeaderboard = computed<DriverItem[]>(() => {
    const drivers = this.rawDrivers();
    if (!drivers || !drivers.length) return [];

    return [...drivers]
      .sort((a, b) => (b.totalKm - a.totalKm) || (b.trips - a.trips) || (b.loadedKm - a.loadedKm))
      .slice(0, 5);
  });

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

    const start = this.startDate();
    const end = this.endDate();

    const startDate = this.formatApiDate(start, false);
    const endDate = this.formatApiDate(end, true);

    this.dashboardService.getDriverSummary({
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
              response?.message || this.t('errorMessages.failedToLoadDriverDashboard', 'Failed to load driver dashboard summary.')
            );
          }
          this.isLoading.set(false);
          this.isSearching.set(false);
        },
        error: (err) => {
          const msg =
            err?.error?.message ||
            err?.message ||
            this.t('errorMessages.failedToLoadDriverDashboard', 'Failed to load driver dashboard summary.');
          this.errorMessage.set(msg);
          this.isLoading.set(false);
          this.isSearching.set(false);
        }
      });
  }

  onSearch(): void {
    this.loadData(true);
  }

  getStatusBadgeClass(status: string): string {
    const s = (status || '').toLowerCase();
    if (s.includes('available')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (s.includes('trip') || s.includes('loaded')) return 'bg-blue-50 text-blue-700 border-blue-200';
    if (s.includes('inactive')) return 'bg-slate-50 text-slate-600 border-slate-200';
    if (s.includes('blocked') || s.includes('blacklist')) return 'bg-red-50 text-red-700 border-red-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
}
