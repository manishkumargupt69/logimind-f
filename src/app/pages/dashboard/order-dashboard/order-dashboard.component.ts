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

import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule } from 'primeng/tooltip';

import { TranslationService } from '@/core/i18n/translation.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { OrderDashboardService } from './order-dashboard.service';
import {
  AccidentCardVm,
  CustomerOptionItem,
  HorizontalBarVm,
  OrderDashboardData,
  OrderDatePresetKey,
  OrderStatusCardVm,
  PerformanceCardVm
} from './order-dashboard.model';

interface TranslatedLabelMeta {
  key: string;
  fallback: string;
}

export type OrderDashboardSectionKey =
  | 'orderStatus'
  | 'orderPerformance'
  | 'financialPerformance'
  | 'customerPerformance'
  | 'tripDelayReasons'
  | 'tripAccidents';

const ORDER_STATUS_META: Record<string, TranslatedLabelMeta & { accentColor: string }> = {
  DRAFT: { key: 'label.draft', fallback: 'Draft', accentColor: '#94a3b8' },
  SUBMITTED: { key: 'label.submitted', fallback: 'Submitted', accentColor: '#3b82f6' },
  CONFIRMED: { key: 'label.confirmed', fallback: 'Confirmed', accentColor: '#0284c7' },
  PICKED: { key: 'label.picked', fallback: 'Picked', accentColor: '#7c3aed' },
  IN_TRANSIT: { key: 'label.inTransitShort', fallback: 'In Transit', accentColor: '#b45309' },
  DELIVERED: { key: 'label.delivered', fallback: 'Delivered', accentColor: '#15803d' },
  BILLED: { key: 'label.billed', fallback: 'Billed', accentColor: '#166534' },
  CANCELLED: { key: 'label.cancelled', fallback: 'Cancelled', accentColor: '#b91c1c' }
};

const SERVICE_LABEL_META: Record<string, TranslatedLabelMeta> = {
  HOUSEHOLD_SHIFTING: { key: 'label.householdShifting', fallback: 'Household shifting' },
  VEHICLE_TRANSPORT: { key: 'label.vehicleTransport', fallback: 'Vehicle transport' },
  OFFICE_RELOCATION: { key: 'label.officeRelocation', fallback: 'Office relocation' },
  WAREHOUSING: { key: 'label.warehousing', fallback: 'Warehousing' }
};

const DELAY_REASON_LABEL_META: Record<string, TranslatedLabelMeta> = {
  TRAFFIC_ROAD_CLOSURE: { key: 'label.trafficRoadClosure', fallback: 'Traffic / road closure' },
  VEHICLE_BREAKDOWN: { key: 'label.vehicleBreakdown', fallback: 'Vehicle breakdown' },
  CUSTOMER_UNAVAILABLE: { key: 'label.customerUnavailable', fallback: 'Customer unavailable' },
  WEATHER: { key: 'label.weather', fallback: 'Weather' },
  EWAY_BILL_PERMIT: { key: 'label.ewayBillPermit', fallback: 'E-way bill / permit' },
  LABOUR_SHORTAGE: { key: 'label.labourShortage', fallback: 'Labour shortage' }
};

@Component({
  selector: 'app-order-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    DecimalPipe,
    ButtonModule,
    DatePickerModule,
    SkeletonModule,
    TooltipModule,
    LazyDropdownComponent
  ],
  templateUrl: './order-dashboard.component.html',
  styleUrls: ['./order-dashboard.component.scss']
})
export class OrderDashboardComponent implements OnInit, OnDestroy {
  private readonly dashboardService = inject(OrderDashboardService);
  private readonly translationService = inject(TranslationService);
  private readonly destroy$ = new Subject<void>();

  readonly t = this.translationService.translate.bind(this.translationService);

  readonly customerSearchEndpoint = this.dashboardService.customerSearchEndpoint;
  readonly customerLazyPayload = this.dashboardService.customerLazyPayload;

  readonly isLoading = signal<boolean>(true);
  readonly isSearching = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly dashboardData = signal<OrderDashboardData | null>(null);

  // Global Date Presets + Custom Range (From / To) & Customer Lazy Filter
  readonly selectedPreset = signal<OrderDatePresetKey>('thisWeek');
  readonly fromDate = signal<Date | null>(this.calculateDateRange('thisWeek').start);
  readonly toDate = signal<Date | null>(this.calculateDateRange('thisWeek').end);
  readonly selectedCustomerId = signal<string | null>(null);
  readonly selectedCustomerOption = signal<CustomerOptionItem | null>(null);

  get datePresets(): { key: OrderDatePresetKey; label: string }[] {
    return [
      { key: 'today', label: this.t('label.today', 'Today') },
      { key: 'thisWeek', label: this.t('label.thisWeek', 'This Week') },
      { key: 'thisMonth', label: this.t('label.thisMonth', 'This Month') },
      { key: 'qtr', label: this.t('label.qtr', 'Qtr') },
      { key: 'year', label: this.t('label.year', 'Year') },
      { key: 'custom', label: this.t('label.customDates', 'Custom Dates') }
    ];
  }

  readonly collapsedSections = signal<Record<OrderDashboardSectionKey, boolean>>({
    orderStatus: false,
    orderPerformance: false,
    financialPerformance: false,
    customerPerformance: false,
    tripDelayReasons: false,
    tripAccidents: false
  });

  readonly totalOrdersCount = computed(() => this.dashboardData()?.orderStatus?.total ?? 0);

  readonly orderStatusCards = computed<OrderStatusCardVm[]>(() => {
    const items = this.dashboardData()?.orderStatus?.items ?? [];
    return items.map((item) => {
      const meta = ORDER_STATUS_META[item.status];
      return {
        status: item.status,
        label: meta ? this.t(meta.key, meta.fallback) : this.humanizeCode(item.status),
        count: item.count,
        accentColor: meta?.accentColor ?? '#64748b'
      };
    });
  });

  readonly inTransitTotal = computed(() => {
    const items = this.dashboardData()?.orderStatus?.items ?? [];
    const inTransitItem = items.find((item) => item.status === 'IN_TRANSIT');
    if (inTransitItem) {
      return inTransitItem.count;
    }
    const perf = this.dashboardData()?.orderPerformance;
    return (perf?.runningOnTime?.count ?? 0) + (perf?.runningLate?.count ?? 0);
  });

  readonly orderPerformanceCards = computed<PerformanceCardVm[]>(() => {
    const perf = this.dashboardData()?.orderPerformance;
    if (!perf) return [];

    const inTransit = this.inTransitTotal();

    return [
      {
        key: 'deliveredOnTime',
        label: this.t('label.deliveredOnTime', 'Delivered On Time'),
        count: perf.deliveredOnTime.count,
        subText: `${this.formatPercent(perf.deliveredOnTime.percent)} ${this.t('label.ofDelivered', 'of delivered')}`,
        accentColor: '#15803d'
      },
      {
        key: 'deliveredLate',
        label: this.t('label.deliveredLate', 'Delivered Late'),
        count: perf.deliveredLate.count,
        subText: `${this.formatPercent(perf.deliveredLate.percent)} ${this.t('label.ofDelivered', 'of delivered')}`,
        accentColor: '#b91c1c'
      },
      {
        key: 'runningOnTime',
        label: this.t('label.runningOnTime', 'Running On Time'),
        count: perf.runningOnTime.count,
        subText: `${this.t('label.ofPrefix', 'of')} ${inTransit.toLocaleString('en-IN')} ${this.t('label.inTransitSuffix', 'in transit')}`,
        accentColor: '#15803d'
      },
      {
        key: 'runningLate',
        label: this.t('label.runningLate', 'Running Late'),
        count: perf.runningLate.count,
        subText: `${this.t('label.ofPrefix', 'of')} ${inTransit.toLocaleString('en-IN')} ${this.t('label.inTransitSuffix', 'in transit')}`,
        accentColor: '#b91c1c'
      }
    ];
  });

  readonly financialPerformance = computed(() => this.dashboardData()?.financialPerformance ?? null);

  readonly overallProfitabilityDisplay = computed(() => {
    const val = this.financialPerformance()?.overallProfitabilityPercent ?? 0;
    return this.formatPercent(val);
  });

  readonly overallRevenueDisplay = computed(() => {
    const fin = this.financialPerformance();
    if (!fin) return '';
    return this.formatCompactCurrency(fin.revenue, fin.currency);
  });

  readonly serviceProfitabilityBars = computed<HorizontalBarVm[]>(() => {
    const items = this.financialPerformance()?.byService ?? [];
    const maxVal = Math.max(...items.map((item) => item.profitabilityPercent), 1);

    return items.map((item) => {
      const meta = SERVICE_LABEL_META[item.service];
      return {
        key: item.service,
        label: meta ? this.t(meta.key, meta.fallback) : this.humanizeCode(item.service),
        displayValue: this.formatPercent(item.profitabilityPercent),
        widthPercent: this.computeBarWidth(item.profitabilityPercent, maxVal, 82),
        barColor: '#0f4c81'
      };
    });
  });

  readonly locationProfitabilityBars = computed<HorizontalBarVm[]>(() => {
    const items = this.financialPerformance()?.byLocation ?? [];
    const maxVal = Math.max(...items.map((item) => item.profitabilityPercent), 1);

    return items.map((item) => ({
      key: item.location,
      label: item.location,
      displayValue: this.formatPercent(item.profitabilityPercent),
      widthPercent: this.computeBarWidth(item.profitabilityPercent, maxVal, 74),
      barColor: '#0e7490'
    }));
  });

  readonly customerPerformance = computed(() => this.dashboardData()?.customerPerformance ?? null);

  readonly activeCustomerDisplayName = computed(() => {
    const selected = this.selectedCustomerOption();
    if (selected) {
      return selected.name || selected.nameCode;
    }
    return this.customerPerformance()?.filters?.customerName ?? '';
  });

  readonly activePeriodDisplayLabel = computed(() => {
    const period = this.customerPerformance()?.filters?.period;
    if (!period) return '';
    if (period.label) return period.label;
    if (period.from && period.to) return `${period.from} - ${period.to}`;
    return period.from || period.to || '';
  });

  readonly customerRevenueDisplay = computed(() => {
    const cust = this.customerPerformance();
    if (!cust) return '';
    const currency = this.financialPerformance()?.currency ?? 'INR';
    return this.formatCompactCurrency(cust.revenue, currency);
  });

  readonly customerProfitabilityDisplay = computed(() => {
    const val = this.customerPerformance()?.profitabilityPercent ?? 0;
    return this.formatPercent(val);
  });

  readonly totalDelayedTrips = computed(() => this.dashboardData()?.tripDelayReasons?.totalDelayedTrips ?? 0);

  readonly tripDelayBars = computed<HorizontalBarVm[]>(() => {
    const items = this.dashboardData()?.tripDelayReasons?.items ?? [];
    const maxCount = Math.max(...items.map((item) => item.count), 1);

    return items.map((item) => {
      const meta = DELAY_REASON_LABEL_META[item.reason];
      return {
        key: item.reason,
        label: meta ? this.t(meta.key, meta.fallback) : this.humanizeCode(item.reason),
        displayValue: item.count.toLocaleString('en-IN'),
        widthPercent: this.computeBarWidth(item.count, maxCount, 92),
        barColor: '#b45309'
      };
    });
  });

  readonly tripAccidentCards = computed<AccidentCardVm[]>(() => {
    const acc = this.dashboardData()?.tripAccidents;
    if (!acc) return [];

    const ofTripsSuffix = this.t('label.ofTrips', 'of trips');

    return [
      {
        key: 'totalTrips',
        label: this.t('label.totalTripsLower', 'Total trips'),
        count: acc.totalTrips,
        subText: '',
        accentColor: '#1e4d8c'
      },
      {
        key: 'minorAccidents',
        label: this.t('label.minorAccidents', 'Minor accidents'),
        count: acc.minor.count,
        subText: `${this.formatPercent(acc.minor.percentOfTrips, 2)} ${ofTripsSuffix}`,
        accentColor: '#b45309'
      },
      {
        key: 'majorAccidents',
        label: this.t('label.majorAccidents', 'Major accidents'),
        count: acc.major.count,
        subText: `${this.formatPercent(acc.major.percentOfTrips, 2)} ${ofTripsSuffix}`,
        accentColor: '#b91c1c'
      },
      {
        key: 'transhipments',
        label: this.t('label.transhipments', 'Transhipments'),
        count: acc.transhipments.count,
        subText: `${this.formatPercent(acc.transhipments.percentOfTrips, 2)} ${ofTripsSuffix}`,
        accentColor: '#0e7490'
      }
    ];
  });

  ngOnInit(): void {
    this.loadData(true);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadData(showInitialSkeleton = false, isSearch = false): void {
    if (isSearch) {
      this.isSearching.set(true);
    } else if (showInitialSkeleton) {
      this.isLoading.set(true);
    }
    this.errorMessage.set(null);

    this.dashboardService
      .getOrderDashboardSummary({
        fromDate: this.formatApiDate(this.fromDate()),
        toDate: this.formatApiDate(this.toDate()),
        customerId: this.selectedCustomerId() || undefined
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (response?.data) {
            this.dashboardData.set(response.data);
          } else {
            this.dashboardData.set(null);
            this.errorMessage.set(
              response?.message ||
                this.t('errorMessages.failedToLoadOrderDashboard', 'Failed to load orders dashboard summary.')
            );
          }
          this.isLoading.set(false);
          this.isSearching.set(false);
        },
        error: (err) => {
          const msg =
            err?.error?.message ||
            err?.message ||
            this.t('errorMessages.failedToLoadOrderDashboard', 'Failed to load orders dashboard summary.');
          this.dashboardData.set(null);
          this.errorMessage.set(msg);
          this.isLoading.set(false);
          this.isSearching.set(false);
        }
      });
  }

  calculateDateRange(preset: OrderDatePresetKey, referenceDate = new Date()): { start: Date; end: Date } {
    const end = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate(),
      23,
      59,
      59
    );

    switch (preset) {
      case 'today': {
        const start = new Date(
          referenceDate.getFullYear(),
          referenceDate.getMonth(),
          referenceDate.getDate(),
          0,
          0,
          0
        );
        return { start, end };
      }
      case 'thisWeek': {
        const start = new Date(referenceDate);
        start.setDate(referenceDate.getDate() - 6);
        start.setHours(0, 0, 0, 0);
        return { start, end };
      }
      case 'thisMonth': {
        const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1, 0, 0, 0);
        return { start, end };
      }
      case 'qtr': {
        const currentQuarter = Math.floor(referenceDate.getMonth() / 3);
        const start = new Date(referenceDate.getFullYear(), currentQuarter * 3, 1, 0, 0, 0);
        return { start, end };
      }
      case 'year': {
        const start = new Date(referenceDate.getFullYear(), 0, 1, 0, 0, 0);
        return { start, end };
      }
      case 'custom':
      default: {
        return {
          start: this.fromDate?.() ?? new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1),
          end: this.toDate?.() ?? end
        };
      }
    }
  }

  selectPreset(key: OrderDatePresetKey): void {
    this.selectedPreset.set(key);
    if (key !== 'custom') {
      const { start, end } = this.calculateDateRange(key);
      this.fromDate.set(start);
      this.toDate.set(end);
      this.loadData(false, true);
    }
  }

  onFromDateChange(date: Date | null): void {
    this.selectedPreset.set('custom');
    this.fromDate.set(date);
    const to = this.toDate();
    if (date && to && date > to) {
      this.toDate.set(date);
    }
  }

  onToDateChange(date: Date | null): void {
    this.selectedPreset.set('custom');
    this.toDate.set(date);
    const from = this.fromDate();
    if (date && from && date < from) {
      this.fromDate.set(date);
    }
  }

  onSearch(): void {
    this.loadData(false, true);
  }

  onCustomerSelect(option: CustomerOptionItem | null): void {
    this.selectedCustomerOption.set(option);
    this.selectedCustomerId.set(option?.id ?? null);
    this.loadData(false, true);
  }

  toggleSection(section: OrderDashboardSectionKey): void {
    this.collapsedSections.update((state) => ({
      ...state,
      [section]: !state[section]
    }));
  }

  isSectionCollapsed(section: OrderDashboardSectionKey): boolean {
    return this.collapsedSections()[section];
  }

  private formatApiDate(date: Date | null): string | undefined {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      return undefined;
    }
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private computeBarWidth(value: number, maxValue: number, maxFillPercent: number): number {
    if (value <= 0 || maxValue <= 0) return 0;
    return Math.min(100, Math.round((value / maxValue) * maxFillPercent * 10) / 10);
  }

  private formatPercent(value: number, decimals = 1): string {
    return `${Number(value ?? 0).toFixed(decimals)}%`;
  }

  private formatCompactCurrency(amount: number, currency: string): string {
    const val = Number(amount ?? 0);
    if (currency === 'INR') {
      if (val >= 10_000_000) {
        return `₹${Number((val / 10_000_000).toFixed(2))} Cr`;
      }
      if (val >= 100_000) {
        return `₹${Number((val / 100_000).toFixed(2))} L`;
      }
      if (val >= 1_000) {
        return `₹${Number((val / 1_000).toFixed(1))} K`;
      }
      return `₹${val.toLocaleString('en-IN')}`;
    }

    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'INR',
      notation: 'compact',
      maximumFractionDigits: 2
    }).format(val);
  }

  private humanizeCode(code: string): string {
    return (code || '')
      .toLowerCase()
      .split('_')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
}
