import { Component, ChangeDetectionStrategy, ChangeDetectorRef, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ChartModule } from 'primeng/chart';
import { DatePickerModule } from 'primeng/datepicker';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import {
  CustomerDashboardApiResponse,
  CustomerDashboardOverviewPayload,
  CustomerDashboardService
} from './customer-dashboard.service';

export interface SummaryCardItem {
  count: number;
  label: string;
  description: string;
  icon: string;
  color: 'blue' | 'orange' | 'purple' | 'green' | string;
  onClick?: () => void;
}

export interface CustomerProfile {
  id: string;
  name: string;
  code: string;
  nameCode: string;
  mobile: string;
  email: string;
  panNo: string;
  city: string;
  state: string;
  accountManager: string;
  creditLimit: number;
  creditUtilized: number;
  creditAvailable: number | null;
  creditUtilizationPercent: number;
}

export interface PeriodInfo {
  appliedPeriod: string;
  startDate: string;
  endDate: string;
}

export interface KpiSummary {
  totalBookings: number;
  totalConsignments: number;
  activeShipments: number;
  deliveredShipments: number;
  cancelledShipments: number;
  totalWeightKg: number;
  totalWeightMT: number;
  totalPackages: number;
  totalVolume: number;
  totalFreightRevenue: number;
  bookingToCnConversionPercent: number;
}

export interface BookingsBreakdown {
  total: number;
  draft: number;
  confirmed: number;
  completed: number;
  cancelled: number;
  other: number;
  convertedToCN: number;
}

export interface ConsignmentsBreakdown {
  total: number;
  active: number;
  inTransit: number;
  delivered: number;
  cancelled: number;
}

export interface SlaPerformance {
  onTimeDeliveryPercent: number;
  onTimeCount: number;
  delayedCount: number;
  totalDeliveredEvaluated: number;
}

export interface PodAndBilling {
  totalDelivered: number;
  podCollected: number;
  podVerified: number;
  podPending: number;
  podRejected: number;
  podCompliancePercent: number;
  billedCount: number;
  unbilledCount: number;
  unbilledFreightAmount: number;
}

export interface QualityAndClaims {
  safeDeliveryPercent: number;
  totalDepsCases: number;
  totalIncidentItems: number;
  totalClaimAmount: number;
  totalSettledAmount: number;
}

export interface TopLaneItem {
  fromCity: string;
  toCity: string;
  lane: string;
  shipmentCount: number;
  totalWeightMT: number;
  totalFreight: number;
}

export interface ContractItem {
  id: string;
  contractName: string;
  version: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  status: string;
  daysRemaining: number;
  isExpiringSoon: boolean;
}

export interface MonthlyTrendItem {
  month: string;
  bookings: number;
  consignments: number;
  revenue: number;
  weightMT: number;
}

export interface CustomerDashboardResponse {
  customer: CustomerProfile;
  period: PeriodInfo;
  kpiSummary: KpiSummary;
  bookingsBreakdown: BookingsBreakdown;
  consignmentsBreakdown: ConsignmentsBreakdown;
  slaPerformance: SlaPerformance;
  podAndBilling: PodAndBilling;
  qualityAndClaims: QualityAndClaims;
  topLanes: TopLaneItem[];
  contracts: ContractItem[];
  monthlyTrend: MonthlyTrendItem[];
}

export interface DistributionItem {
  label: string;
  count: number;
  percentage: string;
  color: string;
}

export interface OverviewMetricItem {
  label: string;
  value: number;
  unit?: string;
  prefix?: string;
  icon: string;
  theme: string;
  description: string;
}

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ChartModule, DatePickerModule],
  templateUrl: './customer-dashboard.component.html',
  styleUrl: './customer-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomerDashboardComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private utilityService = inject(UtilityService);
  private customerDashboardService = inject(CustomerDashboardService);
  private destroy$ = new Subject<void>();
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  dashboardData: CustomerDashboardResponse | null = null;
  summaryCards: SummaryCardItem[] = [];
  trendMode: 'count' | 'revenue' = 'count';
  activePreset: '7d' | 'this_month' | '3m' | 'this_year' | 'custom' = 'this_month';
  dateRange: Date[] | null = null;
  fromDate: Date | null = null;
  toDate: Date | null = null;

  performanceChartData: any;
  performanceChartOptions: any;

  distributionChartData: any;
  distributionChartOptions: any;
  distributionTotal = 0;
  distributionBreakdown: DistributionItem[] = [];

  overviewMetrics: OverviewMetricItem[] = [];

  get customer(): CustomerProfile | null {
    return this.dashboardData?.customer || null;
  }

  get period(): PeriodInfo | null {
    return this.dashboardData?.period || null;
  }

  get topLanes(): TopLaneItem[] {
    return this.dashboardData?.topLanes || [];
  }

  get contracts(): ContractItem[] {
    return this.dashboardData?.contracts || [];
  }

  get podAndBilling(): PodAndBilling | null {
    return this.dashboardData?.podAndBilling || null;
  }

  get qualityAndClaims(): QualityAndClaims | null {
    return this.dashboardData?.qualityAndClaims || null;
  }

  get periodStartDisplay(): Date | string | null {
    if (this.fromDate) return this.fromDate;
    return this.period?.startDate ? this.period.startDate.slice(0, 10) : null;
  }

  get periodEndDisplay(): Date | string | null {
    if (this.toDate) return this.toDate;
    return this.period?.endDate ? this.period.endDate.slice(0, 10) : null;
  }

  ngOnInit(): void {
    this.initDashboardViews();
    this.loadCustomerDashboardOverview();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private formatDate(date: Date | null): string | undefined {
    if (!date) return undefined;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  selectDatePreset(preset: '7d' | 'this_month' | '3m' | 'this_year'): void {
    this.activePreset = preset;
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let start: Date;

    if (preset === '7d') {
      start = new Date(end);
      start.setDate(end.getDate() - 6);
    } else if (preset === '3m') {
      start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    } else if (preset === 'this_year') {
      start = new Date(now.getFullYear(), 0, 1);
    } else {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    this.fromDate = start;
    this.toDate = end;
    this.dateRange = [start, end];
    this.loadCustomerDashboardOverview();
  }

  onDateRangeSelect(): void {
    const [from, to] = this.dateRange || [];
    if (from && to) {
      this.activePreset = 'custom';
      this.fromDate = from;
      this.toDate = to;
      this.loadCustomerDashboardOverview();
    }
  }

  resetDateFilter(): void {
    this.activePreset = 'this_month';
    this.dateRange = null;
    this.fromDate = null;
    this.toDate = null;
    this.loadCustomerDashboardOverview();
  }

  loadCustomerDashboardOverview(): void {
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
    const branchId = localStorage.getItem('selectBranchId') || '';
    const fromDate = this.formatDate(this.fromDate);
    const toDate = this.formatDate(this.toDate);
    const payload: CustomerDashboardOverviewPayload = {
      customerId: userData?.customerId || '',
      branchId,
      ...(fromDate ? { fromDate } : {}),
      ...(toDate ? { toDate } : {})
    };

    this.customerDashboardService
      .getCustomerDashboardOverview(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: CustomerDashboardApiResponse | CustomerDashboardResponse) => {
          const data = (res as CustomerDashboardApiResponse)?.data ?? (res as CustomerDashboardResponse);
          if (data) {
            this.dashboardData = data;
            this.initDashboardViews();
          }
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          this.cdr.markForCheck();
          this.utilityService.showError(
            err?.error?.message ||
              err?.message ||
              this.t('errorMessages.failedToLoadCustomerDashboard', 'Failed to load customer dashboard overview.')
          );
        }
      });
  }

  private initDashboardViews(): void {
    this.initSummaryCards();
    this.initPerformanceChart();
    this.initDistributionChart();
    this.initOverviewMetrics();
  }

  private initSummaryCards(): void {
    const kpi = this.dashboardData?.kpiSummary;
    const bookings = this.dashboardData?.bookingsBreakdown;
    const sla = this.dashboardData?.slaPerformance;

    this.summaryCards = [
      {
        count: kpi?.totalBookings ?? 0,
        label: this.t('label.totalBookings', 'Total Bookings'),
        description: `${bookings?.confirmed ?? 0} ${this.t('label.confirmed', 'Confirmed')} • ${kpi?.bookingToCnConversionPercent ?? 0}% ${this.t('label.converted', 'Converted')}`,
        icon: 'pi pi-box',
        color: 'blue',
        onClick: () => this.goToBookings()
      },
      {
        count: kpi?.activeShipments ?? 0,
        label: this.t('label.activeShipments', 'Active Shipments'),
        description: `${kpi?.totalConsignments ?? 0} ${this.t('label.totalConsignments', 'Total Consignments')}`,
        icon: 'pi pi-truck',
        color: 'orange',
        onClick: () => this.goToConsignments()
      },
      {
        count: kpi?.totalPackages ?? 0,
        label: this.t('label.totalPackages', 'Total Packages'),
        description: `${kpi?.totalWeightKg ?? 0} KG (${kpi?.totalWeightMT ?? 0} MT)`,
        icon: 'pi pi-th-large',
        color: 'purple'
      },
      {
        count: kpi?.deliveredShipments ?? 0,
        label: this.t('label.delivered', 'Delivered'),
        description: `${sla?.onTimeDeliveryPercent ?? 0}% ${this.t('label.onTimeSla', 'On-Time SLA')}`,
        icon: 'pi pi-check-circle',
        color: 'green',
        onClick: () => this.goToTracking()
      }
    ];
  }

  setTrendMode(mode: 'count' | 'revenue'): void {
    if (this.trendMode === mode) return;
    this.trendMode = mode;
    this.initPerformanceChart();
    this.cdr.markForCheck();
  }

  private initPerformanceChart(): void {
    const trend = this.dashboardData?.monthlyTrend || [];
    const datasets =
      this.trendMode === 'revenue'
        ? [
            {
              label: this.t('label.revenue', 'Revenue') + ' (₹)',
              backgroundColor: '#0ea5e9',
              hoverBackgroundColor: '#0284c7',
              borderRadius: 4,
              maxBarThickness: 20,
              data: trend.map((item) => item.revenue)
            }
          ]
        : [
            {
              label: this.t('label.bookings', 'Bookings'),
              backgroundColor: '#2563eb',
              hoverBackgroundColor: '#1d4ed8',
              borderRadius: 4,
              maxBarThickness: 16,
              data: trend.map((item) => item.bookings)
            },
            {
              label: this.t('label.consignments', 'Consignments'),
              backgroundColor: '#16a34a',
              hoverBackgroundColor: '#15803d',
              borderRadius: 4,
              maxBarThickness: 16,
              data: trend.map((item) => item.consignments)
            }
          ];

    this.performanceChartData = {
      labels: trend.map((item) => item.month),
      datasets
    };

    this.performanceChartOptions = {
      maintainAspectRatio: false,
      responsive: true,
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: {
            usePointStyle: true,
            boxWidth: 8,
            boxHeight: 8,
            color: '#475569',
            font: { size: 11, weight: '500' }
          }
        },
        tooltip: {
          backgroundColor: '#0f172a',
          titleFont: { size: 12, weight: '600' },
          bodyFont: { size: 11 },
          padding: 8,
          cornerRadius: 6
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#64748b', font: { size: 11 } }
        },
        y: {
          beginAtZero: true,
          grid: { color: '#f1f5f9' },
          ticks: { color: '#64748b', font: { size: 11 }, precision: 0 }
        }
      }
    };
  }

  private initDistributionChart(): void {
    const dist = this.dashboardData?.consignmentsBreakdown;
    const active = dist?.active ?? 0;
    const inTransit = dist?.inTransit ?? 0;
    const delivered = dist?.delivered ?? 0;
    const cancelled = dist?.cancelled ?? 0;

    this.distributionTotal = dist?.total ?? active + inTransit + delivered + cancelled;

    const calcPct = (val: number): string =>
      this.distributionTotal > 0 ? ((val / this.distributionTotal) * 100).toFixed(0) : '0';

    this.distributionBreakdown = [
      {
        label: this.t('label.active', 'Active'),
        count: active,
        percentage: calcPct(active),
        color: '#2563eb'
      },
      {
        label: this.t('label.inTransit', 'In Transit'),
        count: inTransit,
        percentage: calcPct(inTransit),
        color: '#9333ea'
      },
      {
        label: this.t('label.delivered', 'Delivered'),
        count: delivered,
        percentage: calcPct(delivered),
        color: '#16a34a'
      },
      {
        label: this.t('label.cancelled', 'Cancelled'),
        count: cancelled,
        percentage: calcPct(cancelled),
        color: '#ef4444'
      }
    ];

    this.distributionChartData = {
      labels: this.distributionBreakdown.map((item) => item.label),
      datasets: [
        {
          data: this.distributionBreakdown.map((item) => item.count),
          backgroundColor: this.distributionBreakdown.map((item) => item.color),
          hoverBackgroundColor: ['#1d4ed8', '#7e22ce', '#15803d', '#dc2626'],
          borderWidth: 0
        }
      ]
    };

    this.distributionChartOptions = {
      cutout: '72%',
      maintainAspectRatio: false,
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          titleFont: { size: 12, weight: '600' },
          bodyFont: { size: 11 },
          padding: 8,
          cornerRadius: 6,
          callbacks: {
            label: (context: any) => {
              const val = context.parsed;
              const pct = calcPct(val);
              return ` ${context.label}: ${val} (${pct}%)`;
            }
          }
        }
      }
    };
  }

  private initOverviewMetrics(): void {
    const kpi = this.dashboardData?.kpiSummary;
    this.overviewMetrics = [
      {
        label: this.t('label.totalPackages', 'Total Packages'),
        value: kpi?.totalPackages ?? 0,
        unit: 'PKGS',
        icon: 'pi pi-box',
        theme: 'blue',
        description: this.t('label.allHandledPackages', 'All-time packages handled')
      },
      {
        label: this.t('label.totalShipmentWeight', 'Total Shipment Weight'),
        value: kpi?.totalWeightKg ?? 0,
        unit: 'KG',
        icon: 'pi pi-database',
        theme: 'teal',
        description: this.t('label.cumulativeWeight', 'Cumulative cargo weight carried')
      },
      {
        label: this.t('label.totalFreightRevenue', 'Total Freight Revenue'),
        value: kpi?.totalFreightRevenue ?? 0,
        prefix: '₹',
        icon: 'pi pi-indian-rupee',
        theme: 'orange',
        description: this.t('label.cumulativeFreightValue', 'Cumulative freight revenue')
      }
    ];
  }

  goToBookings(): void {
    this.router.navigate(['/operations/booking_request']);
  }

  goToTracking(): void {
    this.router.navigate(['/visibility/cn-tracking']);
  }

  goToConsignments(): void {
    this.router.navigate(['/operations/consignment']);
  }
}
