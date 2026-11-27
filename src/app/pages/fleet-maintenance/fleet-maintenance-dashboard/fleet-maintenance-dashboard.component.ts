import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  inject,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, forkJoin } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { ButtonModule } from 'primeng/button';
import { ChartModule, UIChart } from 'primeng/chart';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';
import { SelectModule } from 'primeng/select';
import { ProgressBarModule } from 'primeng/progressbar';
import { Popover, PopoverModule } from 'primeng/popover';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';

import { TranslationService } from '@/core/i18n/translation.service';
import { MetricCardData } from '@/pages/dashboard/analytics/dashboardanalytics.service';
import {
  FleetMaintenanceDashboardService,
  JobSheetDashboardResponse,
  JobSheetDelayAnalytics,
  JobSheetDelayItem,
  JobSheetSearchPayload,
  JobSheetSummaryApiResponse,
  MechanicDashboardItem,
  MechanicDashboardPagination,
  MechanicDashboardResponse,
  MechanicDashboardSummaryMetrics,
  OrmDashboardResponse,
  OrmSearchPayload,
  PreventiveOverdueVehicle,
  PreventiveOverdueWithoutJobSheet,
  TopItemUsed,
  TopJobWorkItem,
  VehicleDashboardResponse
} from './fleet-maintenance-dashboard.service';

@Component({
  selector: 'app-fleet-maintenance-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ButtonModule,
    ChartModule,
    TagModule,
    TooltipModule,
    SkeletonModule,
    SelectModule,
    ProgressBarModule,
    PopoverModule,
    DatePickerModule,
    DialogModule
  ],
  templateUrl: './fleet-maintenance-dashboard.component.html',
  styleUrl: './fleet-maintenance-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FleetMaintenanceDashboardComponent implements OnInit, OnDestroy {
  private readonly translationService = inject(TranslationService);
  private readonly dashboardService = inject(FleetMaintenanceDashboardService);
  private readonly router = inject(Router);
  readonly cdr = inject(ChangeDetectorRef);

  readonly t = this.translationService.translate.bind(this.translationService);
  readonly destroy$ = new Subject<void>();

  // Cached API responses for instant toggle between views without redundant network calls
  private cachedJobSheetResponse: JobSheetDashboardResponse | null = null;
  private cachedOrmResponse: OrmDashboardResponse | null = null;

  // Time range & filter signals for JobSheet trend
  readonly jobSheetTimePeriod = signal<'thisWeek' | 'thisMonth' | 'custom'>('thisMonth');
  readonly customFromDate = signal<Date | null>(null);
  readonly customToDate = signal<Date | null>(null);
  readonly todayDate = new Date();
  readonly trendDateSpanLabel = signal<string>('');

  // Trend breakdown count signals for JobSheet trend ribbon
  readonly trendTotalCount = signal<number>(0);
  readonly trendAccidentCount = signal<number>(0);
  readonly trendBreakdownCount = signal<number>(0);
  readonly trendPreventiveCount = signal<number>(0);

  // Time range & filter signals for ORM trend
  readonly ormTimePeriod = signal<'thisWeek' | 'thisMonth' | 'custom'>('thisMonth');
  readonly ormCustomFromDate = signal<Date | null>(null);
  readonly ormCustomToDate = signal<Date | null>(null);
  readonly ormTrendDateSpanLabel = signal<string>('');

  // Trend breakdown count signals for ORM trend ribbon
  readonly ormTrendTotalCount = signal<number>(0);
  readonly ormTrendAccidentCount = signal<number>(0);
  readonly ormTrendBreakdownCount = signal<number>(0);
  readonly ormTrendEmergencyCount = signal<number>(0);

  // Loading signals
  readonly jobSheetLoading = signal<boolean>(true);
  readonly ormLoading = signal<boolean>(true);
  readonly vehicleLoading = signal<boolean>(true);
  readonly kpiLoading = signal<boolean>(true);
  readonly summaryLoading = signal<boolean>(true);
  readonly summaryError = signal<boolean>(false);
  readonly mechanicLoading = signal<boolean>(true);
  readonly mechanicError = signal<boolean>(false);

  // Mechanic Dashboard Summary (jobsheet/mechanic-dashboard-summary) signals
  readonly mechanicLimit = signal<number>(5);
  readonly mechanicPage = signal<number>(1);
  readonly mechanicSummary = signal<MechanicDashboardSummaryMetrics | null>(null);
  readonly mechanicsList = signal<MechanicDashboardItem[]>([]);
  readonly mechanicPagination = signal<MechanicDashboardPagination | null>(null);

  // JobSheet Insights Summary (fleetDashboard/jobsheet-summary) signals
  readonly topLimit = signal<number>(5);
  readonly summaryPeriodLabel = signal<string>('');
  readonly delayedJobSheetsCount = signal<number>(0);
  readonly delayRatePercent = signal<number>(0);
  readonly vehiclesDueForPmWithoutJobSheet = signal<number>(0);
  readonly delayAnalytics = signal<JobSheetDelayAnalytics | null>(null);
  readonly preventiveOverdueData = signal<PreventiveOverdueWithoutJobSheet | null>(null);
  readonly topItemsUsed = signal<TopItemUsed[]>([]);
  readonly topJobWork = signal<TopJobWorkItem[]>([]);
  readonly expandedOverdueVehicleIds = signal<string[]>([]);
  readonly activeDetailDialog = signal<'delay' | 'pmOverdue' | 'topItems' | 'topJobWork' | 'mechanics' | null>(null);

  // Switchable Insights Horizontal Bar Chart state
  @ViewChild('insightChart') insightChart?: UIChart;
  readonly selectedInsightChart = signal<'topItemsUsed' | 'topJobWork' | 'delayAnalytics' | 'preventiveOverdue'>('topItemsUsed');
  insightChartData: any = null;
  insightChartOptions: any = null;

  readonly insightChartDropdownOptions = computed(() => [
    { label: this.t('label.topItemsUsed', 'Top Items Used'), value: 'topItemsUsed' as const },
    { label: this.t('label.topJobWork', 'Top Job Work'), value: 'topJobWork' as const },
    { label: this.t('label.delayAnalytics', 'Delay Analytics'), value: 'delayAnalytics' as const },
    { label: this.t('label.pmOverdueShort', 'PM Overdue'), value: 'preventiveOverdue' as const }
  ]);

  readonly insightChartItemCount = computed<number>(() => {
    switch (this.selectedInsightChart()) {
      case 'topItemsUsed':
        return this.topItemsUsed().length;
      case 'topJobWork':
        return this.topJobWork().length;
      case 'delayAnalytics':
        return this.delayedList().length;
      case 'preventiveOverdue':
        return this.preventiveOverdueVehicles().length;
    }
  });

  readonly insightChartHeight = computed<number>(() => 250);

  readonly insightChartEmptyMessage = computed<string>(() => {
    switch (this.selectedInsightChart()) {
      case 'topItemsUsed':
        return this.t('info.noTopItemsUsed', 'No item consumption data found for this period.');
      case 'topJobWork':
        return this.t('info.noTopJobWork', 'No job work data found for this period.');
      case 'delayAnalytics':
        return this.t('info.noDelayedJobSheets', 'No delayed job sheets found for this period.');
      case 'preventiveOverdue':
        return this.t('info.noPreventiveOverdueVehicles', 'All preventive maintenance schedules are covered by job sheets.');
    }
  });

  readonly delayedList = computed<JobSheetDelayItem[]>(() => {
    return this.delayAnalytics()?.delayedList ?? [];
  });

  readonly preventiveOverdueVehicles = computed<PreventiveOverdueVehicle[]>(() => {
    return this.preventiveOverdueData()?.vehicles ?? [];
  });

  readonly totalOverduePmItemsCount = computed<number>(() => {
    return this.preventiveOverdueVehicles().reduce(
      (acc, v) => acc + (Number(v.overdueWorkItemsCount) || v.overdueWorkItems?.length || 0),
      0
    );
  });

  readonly topItemsTotalAmount = computed<number>(() => {
    return this.topItemsUsed().reduce((acc, item) => acc + (Number(item.totalAmount) || 0), 0);
  });

  readonly topJobWorkTotalAssigned = computed<number>(() => {
    return this.topJobWork().reduce((acc, item) => acc + (Number(item.assignedCount) || 0), 0);
  });

  readonly topItemPreview = computed<TopItemUsed | null>(() => {
    return this.topItemsUsed()[0] ?? null;
  });

  readonly topJobWorkPreview = computed<TopJobWorkItem | null>(() => {
    return this.topJobWork()[0] ?? null;
  });

  readonly topMechanicPreview = computed<MechanicDashboardItem | null>(() => {
    return this.mechanicsList()[0] ?? null;
  });

  readonly topItemsMaxConsumed = computed<number>(() => {
    const list = this.topItemsUsed();
    if (!list.length) return 1;
    return Math.max(1, ...list.map(i => Number(i.totalConsumedQty) || 0));
  });

  readonly topJobWorkMaxAssigned = computed<number>(() => {
    const list = this.topJobWork();
    if (!list.length) return 1;
    return Math.max(1, ...list.map(i => Number(i.assignedCount) || 0));
  });

  readonly activeDetailDialogHeader = computed<string>(() => {
    switch (this.activeDetailDialog()) {
      case 'delay':
        return this.t('label.delayAnalytics', 'Delay Analytics');
      case 'pmOverdue':
        return this.t('label.preventiveOverdueWithoutJobSheet', 'Preventive Overdue (No Job Sheet)');
      case 'topItems':
        return this.t('label.topItemsUsed', 'Top Items Used');
      case 'topJobWork':
        return this.t('label.topJobWork', 'Top Job Work');
      case 'mechanics':
        return this.t('label.mechanicSummary', 'Mechanic Performance & Live Roster');
      default:
        return '';
    }
  });

  // JobSheet real count signals
  readonly totalJobSheets = signal<number>(0);
  readonly openJobSheets = signal<number>(0);
  readonly closedJobSheets = signal<number>(0);
  readonly cancelledJobSheets = signal<number>(0);
  readonly draftJobSheets = signal<number>(0);
  readonly submittedJobSheets = signal<number>(0);
  readonly preventiveCount = signal<number>(0);
  readonly breakdownCount = signal<number>(0);
  readonly accidentCount = signal<number>(0);

  readonly customDateRangeLabel = computed<string>(() => {
    const from = this.customFromDate();
    const to = this.customToDate();
    if (from && to) {
      return `${from.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} - ${to.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    }
    if (from) {
      return `From ${from.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    }
    if (to) {
      return `To ${to.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    }
    return '';
  });

  readonly hasCustomDateFilter = computed<boolean>(() => {
    return !!(this.customFromDate() && this.customToDate());
  });

  readonly ormCustomDateRangeLabel = computed<string>(() => {
    const from = this.ormCustomFromDate();
    const to = this.ormCustomToDate();
    if (from && to) {
      return `${from.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} - ${to.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    }
    if (from) {
      return `From ${from.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    }
    if (to) {
      return `To ${to.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    }
    return '';
  });

  readonly hasOrmCustomDateFilter = computed<boolean>(() => {
    return !!(this.ormCustomFromDate() && this.ormCustomToDate());
  });

  // ORM real count signals
  readonly totalOrm = signal<number>(0);
  readonly openOrm = signal<number>(0);
  readonly completedOrm = signal<number>(0);
  readonly ormAccidentCount = signal<number>(0);
  readonly ormBreakdownCount = signal<number>(0);
  readonly ormEmergencyCount = signal<number>(0);
  readonly hasOrmStatusSummary = signal<boolean>(false);

  // Vehicle real count signals
  readonly totalVehicles = signal<number>(0);
  readonly vehiclesInTrip = signal<number>(0);
  readonly vehiclesAvailable = signal<number>(0);
  readonly vehiclesInMaintenance = signal<number>(0);
  readonly vehiclesBreakdown = signal<number>(0);
  readonly vehiclesDnd = signal<number>(0);

  // Derived Operational Health Ratios
  readonly ormResolutionRate = computed<number>(() => {
    const total = this.totalOrm();
    if (total <= 0) return 100;
    return Math.min(100, Math.round((this.completedOrm() / total) * 100));
  });

  readonly preventiveRatio = computed<number>(() => {
    const total = this.totalJobSheets();
    if (total <= 0) return 0;
    return Math.min(100, Math.round((this.preventiveCount() / total) * 100));
  });

  readonly vehiclePercentages = computed(() => {
    const total = this.totalVehicles() || 1;
    const calcPct = (count: number) => {
      const pct = (count / total) * 100;
      if (pct > 0 && pct < 1) return pct.toFixed(1);
      return Math.round(pct).toString();
    };
    const barWidth = (count: number) => {
      if (count <= 0) return 0;
      const pct = (count / total) * 100;
      return Math.max(1.5, Math.min(100, pct));
    };
    return {
      trip: calcPct(this.vehiclesInTrip()),
      available: calcPct(this.vehiclesAvailable()),
      maintenance: calcPct(this.vehiclesInMaintenance()),
      breakdown: calcPct(this.vehiclesBreakdown()),
      dnd: calcPct(this.vehiclesDnd()),
      barTrip: barWidth(this.vehiclesInTrip()),
      barAvailable: barWidth(this.vehiclesAvailable()),
      barMaintenance: barWidth(this.vehiclesInMaintenance()),
      barBreakdown: barWidth(this.vehiclesBreakdown()),
      barDnd: barWidth(this.vehiclesDnd())
    };
  });

  // Chart data objects
  jobSheetBarChartData: any = null;
  ormBarChartData: any = null;
  vehiclePieChartData: any = null;

  // Backward-compatibility accessors
  get jobSheetAreaChartData(): any {
    return this.jobSheetBarChartData;
  }
  set jobSheetAreaChartData(val: any) {
    this.jobSheetBarChartData = val;
  }

  get ormAreaChartData(): any {
    return this.ormBarChartData;
  }
  set ormAreaChartData(val: any) {
    this.ormBarChartData = val;
  }

  // Chart options
  jobSheetBarOptions: any;
  ormBarOptions: any;
  areaChartOptions: any;
  barChartOptions: any;
  donutChartOptions: any;
  vehicleDonutOptions: any;

  // Tooltip full date reference arrays
  private jobSheetFullDateLabels: string[] = [];
  private ormFullDateLabels: string[] = [];

  // Today formatted string for header
  readonly todayDisplay = new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  // 3 Core KPI Scorecards
  readonly kpiCardList = computed<MetricCardData[]>(() => [
    {
      title: 'Workshop Job Sheets',
      titleKey: 'label.fleetJobSheets',
      subtitle: 'In-bay workshop maintenance',
      mainValue: this.totalJobSheets().toLocaleString(),
      mainLabel: this.t('label.totalJobSheets', 'Total Job Sheets'),
      mainTooltip: `${this.t('label.totalJobSheetsTooltip', 'Total maintenance job sheets generated in workshop')}: ${this.totalJobSheets()}`,
      highlightBadge: `${this.openJobSheets()} ${this.t('label.inProgress', 'In Progress')}`,
      badgeType: 'warning',
      badgeTooltip: `${this.openJobSheets()} ${this.t('label.inProgressJobSheetTooltip', 'Active job sheets currently undergoing repair')}`,
      icon: 'pi pi-wrench',
      iconBoxClass: 'bg-amber-50 text-amber-700',
      accentColor: '#f59e0b',
      isLoading: this.kpiLoading(),
      trendText: '',
      stats: [
        {
          label: this.t('label.operationallyClosed', 'Closed'),
          value: this.closedJobSheets().toLocaleString(),
          badgeClass: 'stat-closed',
          tooltip: `${this.closedJobSheets()} ${this.t('label.opClosedJobSheetTooltip', 'Job sheets completed and operationally closed')}`
        },
        {
          label: this.t('label.cancelled', 'Cancelled'),
          value: this.cancelledJobSheets().toLocaleString(),
          badgeClass: 'stat-cancel',
          tooltip: `${this.cancelledJobSheets()} ${this.t('label.cancelledJobSheetTooltip', 'Cancelled job sheets')}`
        }
      ],
      routeLink: '/fleet-maintenance/job-sheet'
    },
    {
      title: 'Roadside ORM',
      titleKey: 'label.fleetOrm',
      subtitle: 'Highway breakdown recovery',
      mainValue: this.totalOrm().toLocaleString(),
      mainLabel: this.t('label.totalOrm', 'Total ORM'),
      mainTooltip: `Total On-Road Maintenance incidents: ${this.totalOrm()}`,
      highlightBadge: this.hasOrmStatusSummary()
        ? `${this.openOrm()} ${this.t('label.open', 'Open')}`
        : `${this.totalOrm()} ${this.t('label.total', 'Total')}`,
      badgeType: 'info',
      badgeTooltip: `${this.totalOrm()} roadside breakdown & recovery incidents`,
      icon: 'pi pi-truck',
      iconBoxClass: 'bg-indigo-50 text-indigo-700',
      accentColor: '#6366f1',
      isLoading: this.kpiLoading(),
      trendText: '',
      stats: this.hasOrmStatusSummary()
        ? [
          {
            label: this.t('label.completed', 'Completed'),
            value: this.completedOrm().toLocaleString(),
            badgeClass: 'stat-available',
            tooltip: `${this.completedOrm()} resolved and completed ORM cases`
          },
          {
            label: this.t('label.resolutionRate', 'Resolved'),
            value: `${this.ormResolutionRate()}%`,
            badgeClass: 'stat-trip',
            tooltip: 'Percentage of roadside breakdowns successfully resolved'
          }
        ]
        : [
          {
            label: this.t('label.accidentRepairs', 'Accident'),
            value: this.ormAccidentCount().toLocaleString(),
            badgeClass: 'stat-cancel',
            tooltip: `${this.ormAccidentCount()} Accident Repair cases`
          },
          {
            label: this.t('label.breakdowns', 'Breakdown'),
            value: this.ormBreakdownCount().toLocaleString(),
            badgeClass: 'stat-closed',
            tooltip: `${this.ormBreakdownCount()} Breakdown cases (${this.ormEmergencyCount()} Emergency)`
          }
        ],
      routeLink: '/fleet-maintenance/orm'
    },
    {
      title: 'Fleet Vehicles',
      titleKey: 'label.fleetVehicles',
      subtitle: 'Vehicle availability & status',
      mainValue: this.totalVehicles().toLocaleString(),
      mainLabel: this.t('label.totalVehicles', 'Total Vehicles'),
      mainTooltip: `${this.t('label.totalVehiclesTooltip', 'Total registered fleet vehicles across all branches')}: ${this.totalVehicles()}`,
      highlightBadge: `${this.vehiclesInTrip()} ${this.t('label.inTrip', 'In Trip')}`,
      badgeType: 'info',
      badgeTooltip: `${this.vehiclesInTrip()} ${this.t('label.inTripVehiclesTooltip', 'Vehicles currently on road in trip')}`,
      icon: 'pi pi-car',
      iconBoxClass: 'bg-teal-50 text-teal-700',
      accentColor: '#0f8f8e',
      isLoading: this.kpiLoading(),
      trendText: '',
      stats: [
        {
          label: this.t('label.available', 'Available'),
          value: this.vehiclesAvailable().toLocaleString(),
          badgeClass: 'stat-available',
          tooltip: `${this.vehiclesAvailable()} ${this.t('label.availableVehiclesTooltip', 'Vehicles ready and available for trip assignment')}`
        },
        {
          label: this.t('label.maintenance', 'Maintenance'),
          value: (this.vehiclesInMaintenance() + this.vehiclesBreakdown()).toLocaleString(),
          badgeClass: 'stat-maint',
          tooltip: `${this.vehiclesInMaintenance()} in workshop bay, ${this.vehiclesBreakdown()} breakdown`
        }
      ],
      routeLink: '/fleet-maintenance/vehicle-status-log'
    }
  ]);

  ngOnInit(): void {
    this.initChartOptions();
    this.refreshDashboard();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  refreshDashboard(): void {
    this.cachedJobSheetResponse = null;
    this.cachedOrmResponse = null;
    this.loadKpiData();
  }

  formatDateToYMD(d: Date | null): string | undefined {
    if (!d) return undefined;
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  setJobSheetTimePeriod(period: 'thisWeek' | 'thisMonth'): void {
    if (this.jobSheetTimePeriod() === period && !this.hasCustomDateFilter()) {
      return;
    }
    this.jobSheetTimePeriod.set(period);
    this.customFromDate.set(null);
    this.customToDate.set(null);
    const trendPeriod = period === 'thisWeek' ? 'WEEKLY' : 'MONTHLY';
    this.loadJobSheetData({
      trendPeriod,
      trendDate: this.formatDateToYMD(new Date())
    });
  }

  applyCustomDateFilter(popover?: Popover): void {
    const from = this.customFromDate();
    const to = this.customToDate();
    if (!from || !to) return;
    popover?.hide();
    this.jobSheetTimePeriod.set('custom');
    this.loadJobSheetCustomDate(from, to);
  }

  clearCustomDateFilter(popover?: Popover): void {
    this.customFromDate.set(null);
    this.customToDate.set(null);
    popover?.hide();
    this.jobSheetTimePeriod.set('thisMonth');
    this.loadJobSheetData({
      trendPeriod: 'MONTHLY',
      trendDate: this.formatDateToYMD(new Date())
    });
  }

  loadJobSheetData(payload?: Partial<JobSheetSearchPayload>): void {
    this.jobSheetLoading.set(true);
    const period = this.jobSheetTimePeriod();
    const trendPeriod = period === 'thisWeek' ? 'WEEKLY' : 'MONTHLY';
    const trendDate = this.formatDateToYMD(new Date());

    this.dashboardService.getJobSheetStatusSummary({
      includeTrend: true,
      trendPeriod,
      trendDate,
      ...payload
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (jobSheets) => {
        this.applyJobSheetResponse(jobSheets);
        this.cdr.markForCheck();
      },
      error: () => {
        this.jobSheetLoading.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  loadJobSheetCustomDate(fromDate: Date, toDate: Date): void {
    this.jobSheetLoading.set(true);
    const fromYmd = this.formatDateToYMD(fromDate)!;
    const toYmd = this.formatDateToYMD(toDate)!;
    const fromIso = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 0, 0, 0, 0).toISOString();
    const toIso = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate(), 23, 59, 59, 999).toISOString();

    const isSameMonth = fromDate.getFullYear() === toDate.getFullYear() && fromDate.getMonth() === toDate.getMonth();

    if (isSameMonth) {
      this.dashboardService.getJobSheetStatusSummary({
        includeTrend: true,
        trendPeriod: 'MONTHLY',
        trendDate: fromYmd,
        filters: {
          createdAt: {
            gte: fromIso,
            lte: toIso
          }
        }
      }).pipe(takeUntil(this.destroy$)).subscribe({
        next: (res) => {
          this.applyJobSheetResponse(res, fromYmd, toYmd);
          this.cdr.markForCheck();
        },
        error: () => {
          this.jobSheetLoading.set(false);
          this.cdr.markForCheck();
        }
      });
    } else {
      const months: string[] = [];
      let curr = new Date(fromDate.getFullYear(), fromDate.getMonth(), 1);
      const end = new Date(toDate.getFullYear(), toDate.getMonth(), 1);
      while (curr <= end) {
        months.push(this.formatDateToYMD(curr)!);
        curr = new Date(curr.getFullYear(), curr.getMonth() + 1, 1);
      }

      const requests = months.map(mYmd =>
        this.dashboardService.getJobSheetStatusSummary({
          includeTrend: true,
          trendPeriod: 'MONTHLY',
          trendDate: mYmd,
          filters: {
            createdAt: {
              gte: fromIso,
              lte: toIso
            }
          }
        })
      );

      forkJoin(requests).pipe(takeUntil(this.destroy$)).subscribe({
        next: (responses) => {
          if (!responses.length) {
            this.jobSheetLoading.set(false);
            return;
          }
          const combinedTrend: any[] = [];
          for (const r of responses) {
            const list = r?.data?.trend?.trend || [];
            combinedTrend.push(...list);
          }
          const base = responses[responses.length - 1];
          const mergedResponse: JobSheetDashboardResponse = {
            ...base,
            data: {
              ...base.data,
              trend: {
                ...(base.data.trend || { period: 'MONTHLY', total: 0, startDate: fromYmd, endDate: toYmd, trend: [] }),
                startDate: fromYmd,
                endDate: toYmd,
                trend: combinedTrend
              }
            }
          };
          this.applyJobSheetResponse(mergedResponse, fromYmd, toYmd);
          this.cdr.markForCheck();
        },
        error: () => {
          this.jobSheetLoading.set(false);
          this.cdr.markForCheck();
        }
      });
    }
  }

  applyJobSheetResponse(
    jobSheets: JobSheetDashboardResponse,
    filterFromYmd?: string,
    filterToYmd?: string
  ): void {
    this.cachedJobSheetResponse = jobSheets;

    // 1. Parse real JobSheet data
    const jsSummary = jobSheets?.data?.statusSummary;
    const jsTotal = jsSummary?.total ?? jobSheets?.data?.totalRecords ?? 0;
    const jsByStatus = jsSummary?.byStatus || [];
    let openJs = 0, closedJs = 0, cancelledJs = 0, draftJs = 0, submittedJs = 0;
    for (const item of jsByStatus) {
      const name = (item?.statusName || '').trim().toUpperCase();
      const code = (item?.statusCode || item?.status?.codeValue || '').trim().toUpperCase();
      const count = Number(item?.count) || 0;
      if (name.includes('CANCEL') || code.includes('CANCEL')) {
        cancelledJs += count;
      } else if (name.includes('CLOSE') || code.includes('CLOSE')) {
        closedJs += count;
      } else if (name.includes('DRAFT') || code.includes('DRAFT')) {
        draftJs += count;
        openJs += count;
      } else if (name.includes('SUBMIT') || code.includes('SUBMIT')) {
        submittedJs += count;
        openJs += count;
      } else {
        openJs += count;
      }
    }
    this.totalJobSheets.set(jsTotal);
    this.openJobSheets.set(openJs);
    this.closedJobSheets.set(closedJs);
    this.cancelledJobSheets.set(cancelledJs);
    this.draftJobSheets.set(draftJs);
    this.submittedJobSheets.set(submittedJs);

    // Parse real JobSheet type counts from typeSummary
    const jsTypeSummary = jobSheets?.data?.typeSummary;
    const jsByType = jsTypeSummary?.byType || [];
    let prevC = 0, breakC = 0, accC = 0;
    for (const t of jsByType) {
      const code = (t?.typeCode || t?.typeName || '').toUpperCase();
      const count = Number(t?.count) || 0;
      if (code.includes('PREVENT')) prevC += count;
      else if (code.includes('BREAK')) breakC += count;
      else if (code.includes('ACCID')) accC += count;
    }
    this.preventiveCount.set(prevC);
    this.breakdownCount.set(breakC);
    this.accidentCount.set(accC);

    // Render Bar Chart Trend
    this.renderJobSheetBarChart(jobSheets, filterFromYmd, filterToYmd);
  }

  setOrmTimePeriod(period: 'thisWeek' | 'thisMonth'): void {
    if (this.ormTimePeriod() === period && !this.hasOrmCustomDateFilter()) {
      return;
    }
    this.ormTimePeriod.set(period);
    this.ormCustomFromDate.set(null);
    this.ormCustomToDate.set(null);
    const trendPeriod = period === 'thisWeek' ? 'WEEKLY' : 'MONTHLY';
    this.loadOrmData({
      trendPeriod,
      trendDate: this.formatDateToYMD(new Date())
    });
  }

  applyOrmCustomDateFilter(popover?: Popover): void {
    const from = this.ormCustomFromDate();
    const to = this.ormCustomToDate();
    if (!from || !to) return;
    popover?.hide();
    this.ormTimePeriod.set('custom');
    this.loadOrmCustomDate(from, to);
  }

  clearOrmCustomDateFilter(popover?: Popover): void {
    this.ormCustomFromDate.set(null);
    this.ormCustomToDate.set(null);
    popover?.hide();
    this.ormTimePeriod.set('thisMonth');
    this.loadOrmData({
      trendPeriod: 'MONTHLY',
      trendDate: this.formatDateToYMD(new Date())
    });
  }

  loadOrmData(payload?: Partial<OrmSearchPayload>): void {
    this.ormLoading.set(true);
    const period = this.ormTimePeriod();
    const trendPeriod = period === 'thisWeek' ? 'WEEKLY' : 'MONTHLY';
    const trendDate = this.formatDateToYMD(new Date());

    this.dashboardService.getOrmStatusSummary({
      includeTrend: true,
      trendPeriod,
      trendDate,
      ...payload
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (orm) => {
        this.applyOrmResponse(orm);
        this.cdr.markForCheck();
      },
      error: () => {
        this.ormLoading.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  loadOrmCustomDate(fromDate: Date, toDate: Date): void {
    this.ormLoading.set(true);
    const fromYmd = this.formatDateToYMD(fromDate)!;
    const toYmd = this.formatDateToYMD(toDate)!;
    const fromIso = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 0, 0, 0, 0).toISOString();
    const toIso = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate(), 23, 59, 59, 999).toISOString();

    const isSameMonth = fromDate.getFullYear() === toDate.getFullYear() && fromDate.getMonth() === toDate.getMonth();

    if (isSameMonth) {
      this.dashboardService.getOrmStatusSummary({
        includeTrend: true,
        trendPeriod: 'MONTHLY',
        trendDate: fromYmd,
        filters: {
          createdAt: {
            gte: fromIso,
            lte: toIso
          }
        }
      }).pipe(takeUntil(this.destroy$)).subscribe({
        next: (res) => {
          this.applyOrmResponse(res, fromYmd, toYmd);
          this.cdr.markForCheck();
        },
        error: () => {
          this.ormLoading.set(false);
          this.cdr.markForCheck();
        }
      });
    } else {
      const months: string[] = [];
      let curr = new Date(fromDate.getFullYear(), fromDate.getMonth(), 1);
      const end = new Date(toDate.getFullYear(), toDate.getMonth(), 1);
      while (curr <= end) {
        months.push(this.formatDateToYMD(curr)!);
        curr = new Date(curr.getFullYear(), curr.getMonth() + 1, 1);
      }

      const requests = months.map(mYmd =>
        this.dashboardService.getOrmStatusSummary({
          includeTrend: true,
          trendPeriod: 'MONTHLY',
          trendDate: mYmd,
          filters: {
            createdAt: {
              gte: fromIso,
              lte: toIso
            }
          }
        })
      );

      forkJoin(requests).pipe(takeUntil(this.destroy$)).subscribe({
        next: (responses) => {
          if (!responses.length) {
            this.ormLoading.set(false);
            return;
          }
          const combinedTrend: any[] = [];
          for (const r of responses) {
            const list = r?.data?.trend?.trend || [];
            combinedTrend.push(...list);
          }
          const base = responses[responses.length - 1];
          const mergedResponse: OrmDashboardResponse = {
            ...base,
            data: {
              ...base.data,
              trend: {
                ...(base.data.trend || { period: 'MONTHLY', total: 0, startDate: fromYmd, endDate: toYmd, trend: [] }),
                startDate: fromYmd,
                endDate: toYmd,
                trend: combinedTrend
              }
            }
          };
          this.applyOrmResponse(mergedResponse, fromYmd, toYmd);
          this.cdr.markForCheck();
        },
        error: () => {
          this.ormLoading.set(false);
          this.cdr.markForCheck();
        }
      });
    }
  }

  applyOrmResponse(
    orm: OrmDashboardResponse,
    filterFromYmd?: string,
    filterToYmd?: string
  ): void {
    this.cachedOrmResponse = orm;

    // 1. Parse real ORM scorecard counts
    const ormTotal = orm?.data?.totalRecords ?? orm?.data?.typeSummary?.total ?? 0;
    const ormStatusSummary = orm?.data?.statusSummary;
    const ormByStatus = ormStatusSummary?.byStatus || [];
    const hasStatus = ormByStatus.length > 0;
    this.hasOrmStatusSummary.set(hasStatus);

    let openOrmVal = 0, completedOrmVal = 0;
    if (hasStatus) {
      for (const item of ormByStatus) {
        const name = (item?.statusName || '').trim().toUpperCase();
        const code = (item?.statusCode || '').trim().toUpperCase();
        const count = Number(item?.count) || 0;
        if (name.includes('COMPLET') || code.includes('COMPLET') || name.includes('SETTL') || code.includes('SETTL') || name.includes('CLOSE') || code.includes('CLOSE')) {
          completedOrmVal += count;
        } else {
          openOrmVal += count;
        }
      }
    } else {
      openOrmVal = ormTotal;
    }
    this.totalOrm.set(ormTotal);
    this.openOrm.set(openOrmVal);
    this.completedOrm.set(completedOrmVal);

    // Parse real ORM type breakdown for scorecards
    const ormTypeSummary = orm?.data?.typeSummary;
    const ormByType = ormTypeSummary?.byType || [];
    let ormAcc = 0, ormBrk = 0, ormEmg = 0;
    for (const t of ormByType) {
      const code = (t?.typeCode || t?.typeName || '').toUpperCase();
      const count = Number(t?.count) || 0;
      if (code.includes('ACCID')) ormAcc += count;
      else if (code.includes('EMERG')) ormEmg += count;
      else if (code.includes('BREAK')) ormBrk += count;
    }
    this.ormAccidentCount.set(ormAcc);
    this.ormBreakdownCount.set(ormBrk);
    this.ormEmergencyCount.set(ormEmg);

    // 2. Render ORM Bar Chart Trend exclusively
    this.renderOrmBarChart(orm, filterFromYmd, filterToYmd);
  }

  loadKpiData(): void {
    this.kpiLoading.set(true);
    this.jobSheetLoading.set(true);
    this.ormLoading.set(true);
    this.vehicleLoading.set(true);
    this.loadJobSheetSummary();
    this.loadMechanicSummary();

    const trendPeriod = this.jobSheetTimePeriod() === 'thisWeek' ? 'WEEKLY' : 'MONTHLY';
    const ormTrendPeriod = this.ormTimePeriod() === 'thisWeek' ? 'WEEKLY' : 'MONTHLY';
    const trendDate = this.formatDateToYMD(new Date());

    forkJoin({
      jobSheets: this.dashboardService.getJobSheetStatusSummary({
        trendPeriod,
        trendDate
      }),
      orm: this.dashboardService.getOrmStatusSummary({
        trendPeriod: ormTrendPeriod,
        trendDate
      }),
      vehicles: this.dashboardService.getVehicleStatusSummary()
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: ({ jobSheets, orm, vehicles }) => {
        // 1. Process JobSheet data (sets counts + renders charts)
        this.applyJobSheetResponse(jobSheets);

        // 2. Process ORM data (sets counts + renders trend area chart)
        this.applyOrmResponse(orm);

        // 3. Parse real Vehicles data (handles both summary and statusSummary)
        const vSummary = vehicles?.data?.summary;
        const vStatusSummary = vehicles?.data?.statusSummary;
        const vTotal = vSummary?.total ?? vStatusSummary?.total ?? vehicles?.data?.totalRecords ?? 0;
        let trip = 0, avail = 0, maint = 0, dnd = 0, breakdown = 0;

        if (vSummary) {
          trip = Number(vSummary.totalInTrip) || 0;
          avail = Number(vSummary.totalAvailable) || 0;
          maint = Number(vSummary.totalMaintenance) || 0;
          dnd = Number(vSummary.totalDna) || 0;
          breakdown = Number(vSummary.totalBreakdown) || 0;
        } else if (vStatusSummary?.byStatus) {
          for (const item of vStatusSummary.byStatus) {
            const code = (item?.statusCode || '').trim().toUpperCase();
            const name = (item?.statusName || '').trim().toUpperCase();
            const count = Number(item?.count) || 0;
            if (code === 'DNA' || code === 'DND' || name.includes('DO NOT')) {
              dnd += count;
            } else if (code.includes('TRIP') || name.includes('TRIP')) {
              trip += count;
            } else if (code.includes('AVAIL') || name.includes('AVAIL')) {
              avail += count;
            } else if (code.includes('MAINT') || name.includes('MAINT')) {
              maint += count;
            } else if (code.includes('BREAK') || name.includes('BREAK')) {
              breakdown += count;
            }
          }
        }
        this.totalVehicles.set(vTotal);
        this.vehiclesInTrip.set(trip);
        this.vehiclesAvailable.set(avail);
        this.vehiclesInMaintenance.set(maint);
        this.vehiclesBreakdown.set(breakdown);
        this.vehiclesDnd.set(dnd);

        this.kpiLoading.set(false);

        // Render Vehicle chart
        this.renderVehiclePieChart();
        this.cdr.markForCheck();
      },
      error: () => {
        this.kpiLoading.set(false);
        this.jobSheetLoading.set(false);
        this.ormLoading.set(false);
        this.vehicleLoading.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  /**
   * Format human-readable date & time labels for trend bar chart X-axis and tooltips
   * Avoids bare numbers like "1", "24" and shows clear Days and Months (e.g. "Mon, 24 Nov" or "24 Nov")
   */
  private formatTrendLabel(
    item: { date?: string; day?: string; dayOfMonth?: number },
    period: 'thisWeek' | 'thisMonth' | 'custom'
  ): { tickLabel: string; fullDateLabel: string } {
    let dayNum = item.dayOfMonth;
    let monthName = '';
    let weekdayName = item.day ? item.day.slice(0, 3) : '';
    let yearNum = new Date().getFullYear();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    if (item.date) {
      const cleanDate = item.date.slice(0, 10);
      const parts = cleanDate.split('-');
      if (parts.length === 3) {
        yearNum = parseInt(parts[0], 10);
        const mIdx = parseInt(parts[1], 10) - 1;
        dayNum = parseInt(parts[2], 10);
        monthName = months[mIdx] || '';
        const dObj = new Date(yearNum, mIdx, dayNum);
        if (!weekdayName && !isNaN(dObj.getTime())) {
          weekdayName = days[dObj.getDay()] || '';
        }
      }
    }

    if (!monthName) {
      monthName = months[new Date().getMonth()];
    }

    // Full date for tooltip header, e.g. "Tue, 24 Nov 2026"
    const fullDateLabel = `${weekdayName ? weekdayName + ', ' : ''}${dayNum ?? ''} ${monthName} ${yearNum}`.trim();

    // Tick label for X-axis
    let tickLabel = '';
    if (period === 'thisWeek') {
      tickLabel = weekdayName
        ? `${weekdayName}, ${dayNum} ${monthName}`.trim()
        : `${dayNum} ${monthName}`.trim();
    } else {
      // thisMonth or custom: e.g. "24 Nov"
      tickLabel = `${dayNum} ${monthName}`.trim();
    }

    if (!tickLabel) {
      tickLabel = item.date || String(dayNum || '');
    }

    return { tickLabel, fullDateLabel };
  }

  private renderJobSheetBarChart(
    response: JobSheetDashboardResponse,
    filterFromYmd?: string,
    filterToYmd?: string
  ): void {
    const trendData = response?.data?.trend;
    let rawTrend = trendData?.trend || [];

    if (filterFromYmd && filterToYmd) {
      rawTrend = rawTrend.filter(d => d.date >= filterFromYmd && d.date <= filterToYmd);
    }

    if (!rawTrend.length) {
      this.jobSheetBarChartData = {
        labels: [],
        datasets: []
      };
      this.jobSheetFullDateLabels = [];
      this.trendAccidentCount.set(0);
      this.trendBreakdownCount.set(0);
      this.trendPreventiveCount.set(0);
      this.trendTotalCount.set(0);
      this.jobSheetLoading.set(false);
      return;
    }

    // Build labels
    const period = this.jobSheetTimePeriod();
    const labels: string[] = [];
    this.jobSheetFullDateLabels = [];
    const accidentData: number[] = [];
    const breakdownData: number[] = [];
    const preventiveData: number[] = [];
    let totalAcc = 0, totalBrk = 0, totalPrev = 0, totalAll = 0;

    for (const item of rawTrend) {
      const { tickLabel, fullDateLabel } = this.formatTrendLabel(item, period);
      labels.push(tickLabel);
      this.jobSheetFullDateLabels.push(fullDateLabel);

      // Extract type counts
      let acc = 0, brk = 0, prev = 0;
      if (item.typeCounts) {
        acc = item.typeCounts['Accident'] ?? item.typeCounts['ACCIDENT'] ?? 0;
        brk = item.typeCounts['Breakdown'] ?? item.typeCounts['BREAKDOWN'] ?? 0;
        prev = item.typeCounts['Preventive'] ?? item.typeCounts['PREVENTIVE'] ?? 0;
      }
      if (item.byType && (!acc && !brk && !prev)) {
        for (const t of item.byType) {
          const code = (t?.typeCode || t?.typeName || '').toUpperCase();
          const count = Number(t?.count) || 0;
          if (code.includes('ACCID')) acc = count;
          else if (code.includes('BREAK')) brk = count;
          else if (code.includes('PREVENT')) prev = count;
        }
      }
      accidentData.push(acc);
      breakdownData.push(brk);
      preventiveData.push(prev);
      const dayTotal = item.total ?? (acc + brk + prev);

      totalAcc += acc;
      totalBrk += brk;
      totalPrev += prev;
      totalAll += dayTotal;
    }

    this.trendAccidentCount.set(totalAcc);
    this.trendBreakdownCount.set(totalBrk);
    this.trendPreventiveCount.set(totalPrev);
    this.trendTotalCount.set(trendData?.total ?? totalAll);

    this.jobSheetBarChartData = {
      labels,
      datasets: [
        {
          label: this.t('label.accidentRepairs', 'Accident'),
          data: accidentData,
          backgroundColor: '#ef4444',
          hoverBackgroundColor: '#dc2626',
          borderRadius: 4,
          borderSkipped: false
        },
        {
          label: this.t('label.breakdowns', 'Breakdown'),
          data: breakdownData,
          backgroundColor: '#f59e0b',
          hoverBackgroundColor: '#d97706',
          borderRadius: 4,
          borderSkipped: false
        },
        {
          label: this.t('label.preventiveMaintenanceType', 'Preventive'),
          data: preventiveData,
          backgroundColor: '#0f8f8e',
          hoverBackgroundColor: '#0d7675',
          borderRadius: 4,
          borderSkipped: false
        }
      ]
    };

    // Update trend date span label (e.g. "1 Nov - 30 Nov 2026")
    if (trendData?.startDate && trendData?.endDate) {
      try {
        const s = new Date(filterFromYmd || trendData.startDate);
        const e = new Date(filterToYmd || trendData.endDate);
        const sStr = s.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        const eStr = e.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        this.trendDateSpanLabel.set(`${sStr} - ${eStr}`);
      } catch {
        this.trendDateSpanLabel.set('');
      }
    } else {
      this.trendDateSpanLabel.set('');
    }

    this.jobSheetLoading.set(false);
  }

  private renderJobSheetAreaChart(
    response: JobSheetDashboardResponse,
    filterFromYmd?: string,
    filterToYmd?: string
  ): void {
    this.renderJobSheetBarChart(response, filterFromYmd, filterToYmd);
  }

  private renderOrmBarChart(
    response: OrmDashboardResponse,
    filterFromYmd?: string,
    filterToYmd?: string
  ): void {
    const trendData = response?.data?.trend;
    let rawTrend = trendData?.trend || [];

    if (filterFromYmd && filterToYmd) {
      rawTrend = rawTrend.filter(d => d.date >= filterFromYmd && d.date <= filterToYmd);
    }

    if (!rawTrend.length) {
      this.ormBarChartData = {
        labels: [],
        datasets: []
      };
      this.ormFullDateLabels = [];
      this.ormTrendAccidentCount.set(0);
      this.ormTrendBreakdownCount.set(0);
      this.ormTrendEmergencyCount.set(0);
      this.ormTrendTotalCount.set(0);
      this.ormLoading.set(false);
      return;
    }

    // Build labels
    const period = this.ormTimePeriod();
    const labels: string[] = [];
    this.ormFullDateLabels = [];
    const accidentData: number[] = [];
    const breakdownData: number[] = [];
    const emergencyData: number[] = [];
    let totalAcc = 0, totalBrk = 0, totalEmg = 0, totalAll = 0;

    for (const item of rawTrend) {
      const { tickLabel, fullDateLabel } = this.formatTrendLabel(item, period);
      labels.push(tickLabel);
      this.ormFullDateLabels.push(fullDateLabel);

      // Extract type counts
      let acc = 0, brk = 0, emg = 0;
      if (item.typeCounts) {
        acc = item.typeCounts['Accident Repair'] ?? item.typeCounts['Accident'] ?? item.typeCounts['ACCIDENT REPAIR'] ?? 0;
        brk = item.typeCounts['Breakdown'] ?? item.typeCounts['BREAKDOWN'] ?? 0;
        emg = item.typeCounts['Emergency Repair'] ?? item.typeCounts['Emergency'] ?? item.typeCounts['EMERGENCY REPAIR'] ?? 0;
      }
      if (item.byType && (!acc && !brk && !emg)) {
        for (const t of item.byType) {
          const code = (t?.typeCode || t?.typeName || '').toUpperCase();
          const count = Number(t?.count) || 0;
          if (code.includes('ACCID')) acc = count;
          else if (code.includes('BREAK')) brk = count;
          else if (code.includes('EMERG')) emg = count;
        }
      }
      accidentData.push(acc);
      breakdownData.push(brk);
      emergencyData.push(emg);
      const dayTotal = item.total ?? (acc + brk + emg);

      totalAcc += acc;
      totalBrk += brk;
      totalEmg += emg;
      totalAll += dayTotal;
    }

    this.ormTrendAccidentCount.set(totalAcc);
    this.ormBreakdownCount.set(totalBrk);
    this.ormTrendEmergencyCount.set(totalEmg);
    this.ormTrendTotalCount.set(trendData?.total ?? totalAll);

    const datasets: any[] = [
      {
        label: this.t('label.accidentRepairs', 'Accident Repair'),
        data: accidentData,
        backgroundColor: '#ef4444',
        hoverBackgroundColor: '#dc2626',
        borderRadius: 4,
        borderSkipped: false
      },
      {
        label: this.t('label.breakdowns', 'Breakdown'),
        data: breakdownData,
        backgroundColor: '#f59e0b',
        hoverBackgroundColor: '#d97706',
        borderRadius: 4,
        borderSkipped: false
      }
    ];

    if (totalEmg > 0 || rawTrend.some(d => (d.byType || []).some(bt => (bt.typeName || '').toLowerCase().includes('emergency')))) {
      datasets.push({
        label: this.t('label.emergencyRepairs', 'Emergency Repair'),
        data: emergencyData,
        backgroundColor: '#dc2626',
        hoverBackgroundColor: '#b91c1c',
        borderRadius: 4,
        borderSkipped: false
      });
    }

    this.ormBarChartData = {
      labels,
      datasets
    };

    // Update trend date span label
    if (trendData?.startDate && trendData?.endDate) {
      try {
        const s = new Date(filterFromYmd || trendData.startDate);
        const e = new Date(filterToYmd || trendData.endDate);
        const sStr = s.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        const eStr = e.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        this.ormTrendDateSpanLabel.set(`${sStr} - ${eStr}`);
      } catch {
        this.ormTrendDateSpanLabel.set('');
      }
    } else {
      this.ormTrendDateSpanLabel.set('');
    }

    this.ormLoading.set(false);
  }

  private renderOrmAreaChart(
    response: OrmDashboardResponse,
    filterFromYmd?: string,
    filterToYmd?: string
  ): void {
    this.renderOrmBarChart(response, filterFromYmd, filterToYmd);
  }

  private renderVehiclePieChart(): void {
    this.vehicleLoading.set(true);
    const trip = this.vehiclesInTrip();
    const avail = this.vehiclesAvailable();
    const maint = this.vehiclesInMaintenance();
    const breakdown = this.vehiclesBreakdown();
    const dnd = this.vehiclesDnd();

    const labels = [
      this.t('label.onTrip', 'In Trip (Running)'),
      this.t('label.atHub', 'Available at Hub'),
      this.t('label.inWorkshop', 'In Workshop Bay'),
      this.t('label.breakdowns', 'Breakdown'),
      this.t('label.groundedDnd', 'Grounded / DNA')
    ];
    const data = [trip, avail, maint, breakdown, dnd];
    const colors = ['#0f8f8e', '#10b981', '#f59e0b', '#ef4444', '#94a3b8'];

    this.vehiclePieChartData = {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: '#ffffff',
        hoverOffset: 6
      }]
    };
    this.vehicleLoading.set(false);
  }

  navigate(route: string | undefined): void {
    if (route) {
      // Normalize leading '0/' if present to ensure proper Angular router resolution
      const target = route.startsWith('0/') ? '/' + route.slice(2) : route;
      this.router.navigate([target]);
    }
  }

  loadJobSheetSummary(): void {
    this.summaryLoading.set(true);
    this.summaryError.set(false);
    this.dashboardService.getJobSheetDashboardSummary({ limit: this.topLimit() })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.applyJobSheetSummaryResponse(res);
          this.cdr.markForCheck();
        },
        error: () => {
          this.summaryLoading.set(false);
          this.summaryError.set(true);
          this.cdr.markForCheck();
        }
      });
  }

  private applyJobSheetSummaryResponse(res: JobSheetSummaryApiResponse): void {
    const data = res?.data;
    if (!data) {
      this.summaryLoading.set(false);
      return;
    }

    const summary = data.summary;
    const delay = data.delayAnalytics;
    const pmOverdue = data.preventiveOverdueWithoutJobSheet;

    this.delayedJobSheetsCount.set(Number(summary?.delayedJobSheets ?? delay?.totalDelayed) || 0);
    this.delayRatePercent.set(Number(summary?.delayRatePercent ?? delay?.delayRatePercent) || 0);
    this.vehiclesDueForPmWithoutJobSheet.set(
      Number(summary?.vehiclesDueForPmWithoutJobSheet ?? pmOverdue?.totalVehicles) || 0
    );

    this.delayAnalytics.set(delay ?? null);
    this.preventiveOverdueData.set(pmOverdue ?? null);
    this.topItemsUsed.set(Array.isArray(data.topItemsUsed) ? data.topItemsUsed : []);
    this.topJobWork.set(Array.isArray(data.topJobWork) ? data.topJobWork : []);

    if (data.startDate && data.endDate) {
      const sStr = this.formatDisplayDate(data.startDate, false);
      const eStr = this.formatDisplayDate(data.endDate, true);
      this.summaryPeriodLabel.set(sStr && eStr ? `${sStr} - ${eStr}` : '');
    } else {
      this.summaryPeriodLabel.set('');
    }

    const vehicles = pmOverdue?.vehicles ?? [];
    const validIds = new Set(vehicles.map(v => v.vehicleId));
    this.expandedOverdueVehicleIds.update(ids => ids.filter(id => validIds.has(id)));

    this.buildInsightChart();
    this.summaryLoading.set(false);
  }

  onInsightChartChange(mode: 'topItemsUsed' | 'topJobWork' | 'delayAnalytics' | 'preventiveOverdue'): void {
    if (!mode || this.selectedInsightChart() === mode) return;
    this.selectedInsightChart.set(mode);
    this.buildInsightChart(true);
  }

  openSelectedInsightDetailDialog(): void {
    switch (this.selectedInsightChart()) {
      case 'topItemsUsed':
        this.openDetailDialog('topItems');
        break;
      case 'topJobWork':
        this.openDetailDialog('topJobWork');
        break;
      case 'delayAnalytics':
        this.openDetailDialog('delay');
        break;
      case 'preventiveOverdue':
        this.openDetailDialog('pmOverdue');
        break;
    }
  }

  private truncateAxisLabel(label: string, maxLen = 15): string {
    if (!label) return '';
    return label.length > maxLen ? `${label.slice(0, maxLen - 1)}…` : label;
  }

  private buildInsightChart(forceReinit = false): void {
    const mode = this.selectedInsightChart();
    const textColor = '#475569';
    const gridColor = '#f1f5f9';

    const baseHorizontalOptions = (
      xAxisTitle: string,
      stacked: boolean,
      showLegend: boolean,
      titleCallback: (index: number) => string,
      afterBodyCallback: (index: number) => string[]
    ) => ({
      indexAxis: 'y' as const,
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: { top: 4, right: 12, bottom: 0, left: 0 }
      },
      interaction: {
        mode: 'index' as const,
        axis: 'y' as const,
        intersect: false
      },
      plugins: {
        legend: {
          display: showLegend,
          position: 'top' as const,
          align: 'end' as const,
          labels: {
            color: textColor,
            font: { size: 11, weight: '600' },
            usePointStyle: true,
            boxWidth: 8,
            boxHeight: 8,
            padding: 8
          }
        },
        tooltip: {
          backgroundColor: '#0c3155',
          titleFont: { size: 12, weight: 'bold' },
          bodyFont: { size: 11, weight: '500' },
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            title: (items: any[]) => {
              if (!items?.length) return '';
              return titleCallback(items[0].dataIndex);
            },
            afterBody: (items: any[]) => {
              if (!items?.length) return [];
              return afterBodyCallback(items[0].dataIndex);
            }
          }
        }
      },
      scales: {
        x: {
          stacked,
          beginAtZero: true,
          title: {
            display: true,
            text: xAxisTitle,
            color: '#64748b',
            font: { size: 11, weight: '600' }
          },
          ticks: {
            color: textColor,
            font: { size: 11 },
            precision: mode === 'delayAnalytics' ? 1 : 0
          },
          grid: { color: gridColor }
        },
        y: {
          stacked,
          afterFit: (axis: any) => {
            axis.width = Math.min(Math.max(axis.width, 90), 120);
          },
          ticks: {
            color: '#0c3155',
            font: { size: 10.5, weight: '600' },
            padding: 6,
            autoSkip: false
          },
          grid: { display: false }
        }
      }
    });

    if (mode === 'topItemsUsed') {
      const items = this.topItemsUsed();
      this.insightChartData = {
        labels: items.map(i => this.truncateAxisLabel(i.itemName, 15)),
        datasets: [
          {
            label: this.t('label.consumedQty', 'Consumed Qty'),
            data: items.map(i => Number(i.totalConsumedQty) || 0),
            backgroundColor: '#0f8f8e',
            hoverBackgroundColor: '#0d7675',
            borderRadius: 6,
            barPercentage: 0.65,
            categoryPercentage: 0.78,
            maxBarThickness: 26
          }
        ]
      };
      this.insightChartOptions = baseHorizontalOptions(
        this.t('label.consumedQty', 'Total Consumed Qty'),
        false,
        false,
        (idx) => {
          const item = items[idx];
          return item ? `${item.itemName} (${item.itemCode})` : '';
        },
        (idx) => {
          const item = items[idx];
          if (!item) return [];
          const amount = Number(item.totalAmount || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
          return [
            `${this.t('label.issuedQty', 'Issued Qty')}: ${item.totalIssuedQty} ${item.uom}`,
            `${this.t('label.totalAmount', 'Total Amount')}: ₹${amount}`,
            `${this.t('label.jobSheetsCount', 'Job Sheets')}: ${item.jobSheetsCount}`
          ];
        }
      );
    } else if (mode === 'topJobWork') {
      const list = this.topJobWork();
      this.insightChartData = {
        labels: list.map(j => this.truncateAxisLabel(j.workItemName, 15)),
        datasets: [
          {
            label: this.t('label.completedCount', 'Completed'),
            data: list.map(j => Number(j.completedCount) || 0),
            backgroundColor: '#10b981',
            hoverBackgroundColor: '#059669',
            borderRadius: 4,
            barPercentage: 0.65,
            categoryPercentage: 0.78,
            maxBarThickness: 24
          },
          {
            label: this.t('label.pendingCount', 'Pending'),
            data: list.map(j => Number(j.pendingCount) || 0),
            backgroundColor: '#f59e0b',
            hoverBackgroundColor: '#d97706',
            borderRadius: 4,
            barPercentage: 0.65,
            categoryPercentage: 0.78,
            maxBarThickness: 24
          }
        ]
      };
      this.insightChartOptions = baseHorizontalOptions(
        this.t('label.assignedCount', 'Assigned Count'),
        true,
        true,
        (idx) => {
          const jw = list[idx];
          return jw ? `${jw.workItemName} (${jw.workItemCode})` : '';
        },
        (idx) => {
          const jw = list[idx];
          if (!jw) return [];
          return [
            `${this.t('label.workGroup', 'Work Group')}: ${jw.workGroup}`,
            `${this.t('label.assignedCount', 'Assigned')}: ${jw.assignedCount}`,
            `${this.t('label.jobSheetsCount', 'Job Sheets')}: ${jw.jobSheetsCount}`
          ];
        }
      );
    } else if (mode === 'delayAnalytics') {
      const delayed = this.delayedList();
      this.insightChartData = {
        labels: delayed.map(d => this.truncateAxisLabel(d.jobSheetNumber, 15)),
        datasets: [
          {
            label: this.t('label.delayDays', 'Delay Days'),
            data: delayed.map(d => Number(d.delayDays) || 0),
            backgroundColor: delayed.map(d => (d.delayDays >= 10 ? '#ef4444' : '#f59e0b')),
            hoverBackgroundColor: delayed.map(d => (d.delayDays >= 10 ? '#dc2626' : '#d97706')),
            borderRadius: 6,
            barPercentage: 0.65,
            categoryPercentage: 0.78,
            maxBarThickness: 26
          }
        ]
      };
      this.insightChartOptions = baseHorizontalOptions(
        this.t('label.delayDays', 'Delay Days'),
        false,
        false,
        (idx) => {
          const d = delayed[idx];
          return d ? `${d.jobSheetNumber} • ${d.vehicleNumber}` : '';
        },
        (idx) => {
          const d = delayed[idx];
          if (!d) return [];
          return [
            `${this.t('label.delayHours', 'Delay Hours')}: ${d.delayHours} ${this.t('label.hours', 'hrs')}`,
            `${this.t('label.status', 'Status')}: ${d.status}`,
            `${this.t('label.location', 'Location')}: ${d.locationName}`,
            `${this.t('label.expectedCompletionDate', 'Expected Date')}: ${this.formatDisplayDate(d.expectedCompletionDate)}`,
            `${this.t('label.delayType', 'Delay Type')}: ${this.getDelayTypeLabel(d.delayType)}`
          ];
        }
      );
    } else {
      const vehicles = this.preventiveOverdueVehicles();
      this.insightChartData = {
        labels: vehicles.map(v => this.truncateAxisLabel(v.vehicleNumber, 15)),
        datasets: [
          {
            label: this.t('label.overdueWorkItems', 'Overdue Work Items'),
            data: vehicles.map(v => Number(v.overdueWorkItemsCount) || 0),
            backgroundColor: '#6366f1',
            hoverBackgroundColor: '#4f46e5',
            borderRadius: 6,
            barPercentage: 0.65,
            categoryPercentage: 0.78,
            maxBarThickness: 26
          }
        ]
      };
      this.insightChartOptions = baseHorizontalOptions(
        this.t('label.overdueWorkItems', 'Overdue Work Items'),
        false,
        false,
        (idx) => {
          const v = vehicles[idx];
          return v ? `${v.vehicleNumber} • ${v.make} ${v.model}` : '';
        },
        (idx) => {
          const v = vehicles[idx];
          if (!v) return [];
          return [
            `${this.t('label.maxOverdueDays', 'Max Overdue Days')}: ${v.maxOverdueDays} ${this.t('label.days', 'Days')}`,
            `${this.t('label.maxOverdueKm', 'Max Overdue KM')}: ${v.maxOverdueKm} ${this.t('label.km', 'KM')}`,
            `${this.t('label.status', 'Status')}: ${v.vehicleStatus}`,
            `${this.t('label.currentKm', 'Current KM')}: ${v.currentKm} ${this.t('label.km', 'KM')}`
          ];
        }
      );
    }

    if (forceReinit) {
      this.cdr.markForCheck();
      setTimeout(() => this.insightChart?.reinit());
    }
  }

  openDetailDialog(type: 'delay' | 'pmOverdue' | 'topItems' | 'topJobWork' | 'mechanics'): void {
    this.activeDetailDialog.set(type);
  }

  onKpiCardClick(card: MetricCardData): void {
    if (card.titleKey === 'label.workshopMechanics') {
      this.openDetailDialog('mechanics');
      return;
    }
    this.navigate(card.routeLink);
  }

  loadMechanicSummary(): void {
    this.mechanicLoading.set(true);
    this.mechanicError.set(false);
    this.dashboardService.getMechanicDashboardSummary({
      limit: this.mechanicLimit(),
      page: this.mechanicPage()
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.applyMechanicSummaryResponse(res);
          this.cdr.markForCheck();
        },
        error: () => {
          this.mechanicLoading.set(false);
          this.mechanicError.set(true);
          this.cdr.markForCheck();
        }
      });
  }

  private applyMechanicSummaryResponse(res: MechanicDashboardResponse): void {
    const data = res?.data;
    if (!data) {
      this.mechanicLoading.set(false);
      return;
    }
    this.mechanicSummary.set(data.summary ?? null);
    this.mechanicsList.set(Array.isArray(data.mechanics) ? data.mechanics : []);
    this.mechanicPagination.set(data.pagination ?? null);
    this.mechanicLoading.set(false);
  }

  changeMechanicLimit(limit: number): void {
    if (this.mechanicLimit() === limit) return;
    this.mechanicLimit.set(limit);
    this.mechanicPage.set(1);
    this.loadMechanicSummary();
  }

  changeMechanicPage(page: number): void {
    const totalPages = this.mechanicPagination()?.totalPages ?? 1;
    if (page < 1 || page > totalPages || page === this.mechanicPage()) return;
    this.mechanicPage.set(page);
    this.loadMechanicSummary();
  }

  openAssignmentJobSheet(jobSheetId: string, jobSheetNumber: string, status?: string): void {
    if (!jobSheetId) return;
    const normalizedStatus = (status || '').toUpperCase();
    const isClosedOrCancelled = normalizedStatus.includes('CLOSE') || normalizedStatus.includes('CANCEL');
    this.router.navigate(['/fleet-maintenance/job-sheet/job-sheet-form'], {
      info: {
        initialValue: {
          id: jobSheetId,
          jobSheetNumber,
          status: status || ''
        },
        returnUrl: this.router.url,
        viewOnly: isClosedOrCancelled
      }
    } as any);
  }

  getMechanicLiveStatusClass(liveStatus: string): string {
    const s = (liveStatus || '').toUpperCase();
    if (s.includes('WORK') || s.includes('PROGRESS') || s.includes('ACTIVE')) {
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }
    if (s.includes('HOLD')) {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    if (s.includes('PEND')) {
      return 'bg-amber-50 text-amber-800 border-amber-200';
    }
    if (s.includes('AVAIL')) {
      return 'bg-teal-50 text-teal-800 border-teal-200';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200';
  }

  formatMechanicLiveStatus(liveStatus: string): string {
    if (!liveStatus) return '-';
    return liveStatus
      .toLowerCase()
      .split('_')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  closeDetailDialog(): void {
    this.activeDetailDialog.set(null);
  }

  changeTopLimit(limit: number): void {
    if (this.topLimit() === limit) return;
    this.topLimit.set(limit);
    this.loadJobSheetSummary();
  }

  toggleOverdueVehicle(vehicleId: string): void {
    this.expandedOverdueVehicleIds.update(curr =>
      curr.includes(vehicleId) ? curr.filter(id => id !== vehicleId) : [...curr, vehicleId]
    );
  }

  isOverdueVehicleExpanded(vehicleId: string): boolean {
    return this.expandedOverdueVehicleIds().includes(vehicleId);
  }

  expandAllOverdueVehicles(): void {
    this.expandedOverdueVehicleIds.set(this.preventiveOverdueVehicles().map(v => v.vehicleId));
  }

  collapseAllOverdueVehicles(): void {
    this.expandedOverdueVehicleIds.set([]);
  }

  openDelayedJobSheet(item: JobSheetDelayItem): void {
    if (!item?.jobSheetId) return;
    const normalizedStatus = (item.status || '').toUpperCase();
    const isClosedOrCancelled = normalizedStatus.includes('CLOSE') || normalizedStatus.includes('CANCEL');
    this.router.navigate(['/fleet-maintenance/job-sheet/job-sheet-form'], {
      info: {
        initialValue: {
          id: item.jobSheetId,
          jobSheetNumber: item.jobSheetNumber,
          status: item.status
        },
        returnUrl: this.router.url,
        viewOnly: isClosedOrCancelled
      }
    } as any);
  }

  createJobSheetForOverdueVehicle(): void {
    try {
      sessionStorage.removeItem('job_sheet_form_session');
    } catch {
      // ignore storage errors
    }
    this.router.navigate(['/fleet-maintenance/job-sheet/job-sheet-form'], {
      info: {
        initialValue: {},
        returnUrl: this.router.url
      }
    } as any);
  }

  formatDisplayDate(dateStr: string | null | undefined, includeYear = true): string {
    if (!dateStr) return '-';
    const normalized = dateStr.includes(' ') && !dateStr.includes('T')
      ? dateStr.replace(' ', 'T')
      : dateStr;
    const parsed = new Date(normalized);
    if (isNaN(parsed.getTime())) {
      return dateStr.slice(0, 10);
    }
    return parsed.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      ...(includeYear ? { year: 'numeric' } : {})
    });
  }

  getDelayTypeLabel(delayType: string): string {
    const normalized = (delayType || '').toUpperCase();
    if (normalized === 'CURRENTLY_OVERDUE') {
      return this.t('label.currentlyOverdueStatus', 'Currently Overdue');
    }
    if (normalized === 'COMPLETED_WITH_DELAY') {
      return this.t('label.completedLateStatus', 'Completed Late');
    }
    return delayType || '-';
  }

  getDelaySeverityClass(delayDays: number): string {
    if (delayDays >= 10) return 'bg-rose-50 text-rose-700 border-rose-200';
    if (delayDays >= 3) return 'bg-amber-50 text-amber-800 border-amber-200';
    return 'bg-orange-50 text-orange-700 border-orange-200';
  }

  getJobSheetStatusClass(status: string): string {
    const s = (status || '').toUpperCase();
    if (s.includes('CLOSE')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (s.includes('SUBMIT')) return 'bg-sky-50 text-sky-700 border-sky-200';
    if (s.includes('DRAFT')) return 'bg-slate-100 text-slate-700 border-slate-200';
    if (s.includes('CANCEL')) return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }

  getVehicleStatusClass(status: string): string {
    const s = (status || '').toUpperCase();
    if (s.includes('TRIP')) return 'bg-teal-50 text-teal-800 border-teal-200';
    if (s.includes('AVAIL')) return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    if (s.includes('MAINT')) return 'bg-amber-50 text-amber-800 border-amber-200';
    if (s.includes('BREAK')) return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  }

  getItemConsumptionPercent(item: TopItemUsed): number {
    const issued = Number(item.totalIssuedQty) || 0;
    const consumed = Number(item.totalConsumedQty) || 0;
    if (issued > 0) {
      return Math.min(100, Math.round((consumed / issued) * 100));
    }
    return Math.min(100, Math.round((consumed / this.topItemsMaxConsumed()) * 100));
  }

  getJobWorkCompletionPercent(item: TopJobWorkItem): number {
    const assigned = Number(item.assignedCount) || 0;
    const completed = Number(item.completedCount) || 0;
    if (assigned <= 0) return 0;
    return Math.min(100, Math.round((completed / assigned) * 100));
  }

  scrollToSection(elementId: string): void {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  initChartOptions(): void {
    const textColor = '#475569';
    const gridColor = '#f1f5f9';

    const buildBarOptions = (
      yAxisTitle: string,
      getDateTitle: (index: number) => string
    ) => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          align: 'end',
          labels: {
            color: textColor,
            font: { size: 11, weight: '600' },
            usePointStyle: true,
            boxWidth: 8,
            boxHeight: 8,
            padding: 10
          }
        },
        tooltip: {
          backgroundColor: '#0c3155',
          titleFont: { size: 12, weight: 'bold' },
          bodyFont: { size: 11, weight: '500' },
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            title: (tooltipItems: any[]) => {
              if (!tooltipItems?.length) return '';
              const index = tooltipItems[0].dataIndex;
              return getDateTitle(index) || tooltipItems[0].label || '';
            },
            label: (context: any) => {
              const label = context.dataset.label || '';
              const value = context.parsed.y !== undefined ? context.parsed.y : context.parsed;
              return ` ${label}: ${value}`;
            },
            footer: (tooltipItems: any[]) => {
              if (!tooltipItems || tooltipItems.length <= 1) return '';
              let sum = 0;
              for (const item of tooltipItems) {
                const val = item.parsed?.y !== undefined ? item.parsed.y : item.parsed;
                sum += Number(val) || 0;
              }
              return ` ${this.t('label.total', 'Total')}: ${sum}`;
            }
          }
        }
      },
      scales: {
        x: {
          stacked: true,
          categoryPercentage: 0.92,
          barPercentage: 0.9,
          title: {
            display: true,
            text: `${this.t('label.day', 'Day')} & ${this.t('label.month', 'Month')}`,
            color: '#64748b',
            font: { size: 11, weight: '600' },
            padding: { top: 6 }
          },
          ticks: {
            color: textColor,
            font: { size: 11, weight: '600' },
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 18
          },
          grid: { display: false }
        },
        y: {
          stacked: true,
          title: {
            display: true,
            text: yAxisTitle,
            color: '#64748b',
            font: { size: 11, weight: '600' },
            padding: { bottom: 6 }
          },
          ticks: { color: textColor, font: { size: 11 }, precision: 0 },
          grid: { color: gridColor },
          beginAtZero: true
        }
      }
    });

    this.jobSheetBarOptions = buildBarOptions(
      this.t('label.totalJobSheets', 'Total Job Sheets'),
      (index) => this.jobSheetFullDateLabels[index]
    );

    this.ormBarOptions = buildBarOptions(
      this.t('label.totalOrm', 'Total ORM'),
      (index) => this.ormFullDateLabels[index]
    );

    this.barChartOptions = this.jobSheetBarOptions;
    this.areaChartOptions = this.barChartOptions;

    this.donutChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: textColor,
            font: { size: 11, weight: '600' },
            usePointStyle: true,
            boxWidth: 8
          }
        },
        tooltip: {
          backgroundColor: '#0c3155',
          titleFont: { size: 12, weight: 'bold' },
          bodyFont: { size: 11, weight: '500' },
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (context: any) => {
              const label = context.label || '';
              const value = context.parsed;
              return ` ${label}: ${value}`;
            }
          }
        }
      }
    };

    this.vehicleDonutOptions = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '72%',
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#0c3155',
          titleFont: { size: 12, weight: 'bold' },
          bodyFont: { size: 11, weight: '500' },
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (context: any) => {
              const label = context.label || '';
              const value = context.parsed;
              return ` ${label}: ${value}`;
            }
          }
        }
      }
    };
  }
}
