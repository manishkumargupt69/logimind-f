import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  ChangeDetectionStrategy,
  signal,
  computed,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

// PrimeNG 19 Modules
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ChartModule } from 'primeng/chart';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { DividerModule } from 'primeng/divider';
import { Popover, PopoverModule } from 'primeng/popover';
import { DatePickerModule } from 'primeng/datepicker';

import { TranslationService } from '@/core/i18n/translation.service';
import {
  DashboardAnalyticsService,
  DashboardFilterState,
  DashboardAnalyticsState,
  MetricCardData,
  ExceptionRow,
  ProcurementFlowPayload
} from './dashboardanalytics.service';
import { DashboardKpiCardComponent } from './components/dashboard-kpi-card.component';

interface DropdownOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-dashboard-analytics',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    CardModule,
    ChartModule,
    TableModule,
    TagModule,
    TooltipModule,
    SelectModule,
    SkeletonModule,
    DividerModule,
    PopoverModule,
    DatePickerModule,
    DashboardKpiCardComponent
  ],
  templateUrl: './dashboardanalytics.component.html',
  styleUrl: './dashboardanalytics.component.scss'
})
export class DashboardAnalytics implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly dashboardService = inject(DashboardAnalyticsService);
  private readonly translationService = inject(TranslationService);
  private readonly destroy$ = new Subject<void>();

  // Translation helper
  readonly t = this.translationService.translate.bind(this.translationService);

  // Reactive State Signals
  readonly isLoading = signal<boolean>(true);
  readonly activeTab = signal<'delayed' | 'challan' | 'jobsheet' | 'procurement' | 'unsettled'>('delayed');
  readonly selectedHub = signal<string>('ALL');
  readonly selectedFleetType = signal<string>('ALL');
  readonly selectedTimeRange = signal<'today' | '7days' | 'month' | 'year'>('today');
  readonly dashboardData = signal<DashboardAnalyticsState | null>(null);
  readonly activeMaintenanceView = signal<'all' | 'jobsheet' | 'orm'>('all');

  // Procurement Date Range Filter Signals
  readonly todayDate = new Date();
  readonly procurementFromDate = signal<Date | null>(null);
  readonly procurementToDate = signal<Date | null>(null);
  readonly isProcurementLoading = signal<boolean>(false);

  readonly hasProcurementDateFilter = computed<boolean>(() => {
    return !!(this.procurementFromDate() || this.procurementToDate());
  });

  readonly procurementDateRangeLabel = computed<string>(() => {
    const from = this.procurementFromDate();
    const to = this.procurementToDate();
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

  // Today formatted date
  readonly todayDisplay = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  // Filter Dropdown Options
  readonly hubOptions: DropdownOption[] = [
    { label: 'All Hubs & Branches', value: 'ALL' },
    { label: 'Delhi Central Hub', value: 'DELHI' },
    { label: 'Mumbai Logistics Park', value: 'MUMBAI' },
    { label: 'Bengaluru Distribution Yard', value: 'BLR' },
    { label: 'Kolkata Regional Bay', value: 'KOLKATA' },
    { label: 'Ahmedabad Transshipment Hub', value: 'AHMEDABAD' }
  ];

  readonly fleetTypeOptions: DropdownOption[] = [
    { label: 'All Fleet Types', value: 'ALL' },
    { label: 'Company Owned Fleet', value: 'OWNED' },
    { label: 'Dedicated Attached', value: 'ATTACHED' },
    { label: 'Market / 3PL Hired', value: 'MARKET' }
  ];

  readonly timeRangeOptions = [
    { label: 'Today', value: 'today' as const },
    { label: 'Last 7 Days', value: '7days' as const },
    { label: 'This Month', value: 'month' as const }
  ];

  // Chart Configurations
  barChartOptions: any;
  lineBarChartOptions: any;
  doughnutOptions: any;

  // KPI Cards List Computed for template rendering
  readonly kpiCardList = computed<MetricCardData[]>(() => {
    const data = this.dashboardData();
    if (!data?.kpiCards) return [];
    return [
      data.kpiCards.operations,
      data.kpiCards.bookings,
      data.kpiCards.jobSheets,
      data.kpiCards.procurement
    ].filter(Boolean);
  });

  // Active Exception List Computed
  readonly activeExceptions = computed<ExceptionRow[]>(() => {
    const data = this.dashboardData();
    if (!data) return [];
    switch (this.activeTab()) {
      case 'delayed':
        return data.exceptions.delayedTrips;
      case 'challan':
        return data.exceptions.vehiclesWithoutChallan;
      case 'jobsheet':
        return data.exceptions.breakdownJobSheets;
      case 'procurement':
        return data.exceptions.pendingProcurement;
      case 'unsettled':
        return data.exceptions.unsettledTrips;
      default:
        return [];
    }
  });

  // Maintenance Severity Dynamic Chart Computed
  readonly currentMaintenanceChart = computed(() => {
    const data = this.dashboardData();
    if (!data?.workshopMaintenance) {
      return data?.charts?.workshopSeverity || null;
    }
    const view = this.activeMaintenanceView();
    if (view === 'jobsheet') {
      return data.workshopMaintenance.charts.jobSheets;
    }
    if (view === 'orm') {
      return data.workshopMaintenance.charts.orm;
    }
    return data.workshopMaintenance.charts.combined;
  });

  setMaintenanceView(view: 'all' | 'jobsheet' | 'orm'): void {
    this.activeMaintenanceView.set(view);
  }

  getTagSeverity(type?: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' | undefined {
    if (!type) return 'info';
    if (type === 'warning') return 'warn';
    if (type === 'primary') return 'info';
    return type as any;
  }

  ngOnInit(): void {
    this.initChartTheme();
    this.loadData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onFilterChange(): void {
    this.loadData();
  }

  setTimeRange(range: 'today' | '7days' | 'month' | 'year'): void {
    this.selectedTimeRange.set(range);
    this.loadData();
  }

  setActiveTab(tab: 'delayed' | 'challan' | 'jobsheet' | 'procurement' | 'unsettled'): void {
    this.activeTab.set(tab);
  }

  loadData(): void {
    this.isLoading.set(true);

    const filter: DashboardFilterState = {
      hub: this.selectedHub(),
      fleetType: this.selectedFleetType(),
      timeRange: this.selectedTimeRange()
    };

    this.dashboardService
      .getDashboardData(filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.dashboardData.set(res);
          this.isLoading.set(false);
          this.cdr.markForCheck();
        },
        error: () => {
          this.isLoading.set(false);
          this.cdr.markForCheck();
        }
      });
  }

  /**
   * Separate API caller for vehicle status summary
   */
  loadVehicleStatusSummary(): void {
    this.dashboardService
      .getVehicleStatusSummary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const current = this.dashboardData();
          if (current) {
            const vSummary = res?.data?.statusSummary;
            const vTotal = vSummary?.total ?? res?.data?.totalRecords ?? 3838;
            const vStatusList = vSummary?.byStatus || [];
            let dnd = 0;
            let trip = 0;
            let avail = 0;
            let maint = 0;

            for (const item of vStatusList) {
              const code = (item?.statusCode || '').trim().toUpperCase();
              const name = (item?.statusName || '').trim().toUpperCase();
              const count = Number(item?.count) || 0;
              if (code === 'DNA' || code === 'DND' || name === 'DNA' || name === 'DND' || name.includes('DO NOT')) {
                dnd += count;
              } else if (code === 'IN TRIP' || code === 'IN_TRIP' || name.includes('TRIP')) {
                trip += count;
              } else if (code === 'AVAILABLE' || name.includes('AVAILABLE')) {
                avail += count;
              } else if (code === 'MAINTENANCE' || name.includes('MAINTENANCE')) {
                maint += count;
              }
            }

            this.dashboardData.set({
              ...current,
              kpiCards: {
                ...current.kpiCards,
                operations: {
                  ...current.kpiCards.operations,
                  titleKey: 'label.operationsFleet',
                  mainValue: vTotal.toLocaleString(),
                  mainLabel: this.t('label.totalVehicles', 'Total Vehicles'),
                  mainTooltip: `${this.t('label.totalVehiclesTooltip', 'Total registered fleet vehicles across all branches')}: ${vTotal.toLocaleString()}`,
                  highlightBadge: `${trip.toLocaleString()} ${this.t('label.inTrip', 'In Trip')}`,
                  badgeType: 'info',
                  badgeTooltip: `${trip.toLocaleString()} ${this.t('label.inTripVehiclesTooltip', 'Vehicles currently on road in trip')}`,
                  iconBoxClass: 'bg-teal-50 text-teal-700',
                  trendText: '+4.2% Fleet utilization vs last week',
                  trendIcon: 'pi pi-arrow-up-right text-emerald-600',
                  trendTooltip: 'Weekly active fleet utilization and dispatch momentum',
                  stats: [
                    {
                      label: this.t('label.availableVehicles', 'Available'),
                      value: avail.toLocaleString(),
                      badgeClass: 'stat-available',
                      tooltip: `${avail.toLocaleString()} ${this.t('label.availableVehiclesTooltip', 'Vehicles ready and available for trip assignment')}`
                    },
                    {
                      label: this.t('label.dnd', 'DND'),
                      value: dnd.toLocaleString(),
                      badgeClass: 'stat-dnd',
                      tooltip: `${dnd.toLocaleString()} ${this.t('label.dndVehiclesTooltip', 'Vehicles marked as Do Not Assign / DNA')}`
                    }
                  ]
                }
              }
            });
            this.cdr.markForCheck();
          }
        }
      });
  }

  /**
   * Separate API caller for job sheet status summary
   */
  loadJobSheetStatusSummary(): void {
    this.dashboardService
      .getJobSheetStatusSummary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const current = this.dashboardData();
          if (current) {
            const jsSummary = res?.data?.statusSummary;
            const jsTotal = jsSummary?.total ?? res?.data?.totalRecords ?? 34;
            const jsStatusList = jsSummary?.byStatus || [];
            let closed = 0;
            let progress = 0;
            let draft = 0;
            let cancel = 0;

            for (const item of jsStatusList) {
              const name = (item?.statusName || '').trim().toUpperCase();
              const code = (item?.statusCode || '').trim().toUpperCase();
              const count = Number(item?.count) || 0;
              if (name.includes('OPERATIONALLY CLOSED') || name.includes('CLOSED') || code.includes('CLOSED')) {
                closed += count;
              } else if (name.includes('SUBMITTED') || name.includes('WORKING') || name.includes('PROGRESS') || code.includes('SUBMITTED')) {
                progress += count;
              } else if (name.includes('DRAFT') || code.includes('DRAFT')) {
                draft += count;
              } else if (name.includes('CANCEL') || code.includes('CANCEL')) {
                cancel += count;
              }
            }

            const jsTypeSummary = res?.data?.typeSummary;
            const updatedWorkshop = jsTypeSummary
              ? this.dashboardService.createWorkshopOrmData(
                  jsTypeSummary,
                  current.workshopMaintenance ? { total: current.workshopMaintenance.ormTotal } : undefined
                )
              : current.workshopMaintenance;

            this.dashboardData.set({
              ...current,
              workshopMaintenance: updatedWorkshop,
              charts: {
                ...current.charts,
                workshopSeverity: updatedWorkshop?.charts.combined || current.charts.workshopSeverity
              },
              kpiCards: {
                ...current.kpiCards,
                jobSheets: {
                  ...current.kpiCards.jobSheets,
                  titleKey: 'label.fleetMaintenanceJobSheets',
                  mainValue: jsTotal.toLocaleString(),
                  mainLabel: this.t('label.totalJobSheets', 'Total Job Sheets'),
                  mainTooltip: `${this.t('label.totalJobSheetsTooltip', 'Total maintenance job sheets generated in workshop')}: ${jsTotal.toLocaleString()}`,
                  highlightBadge: `${progress.toLocaleString()} ${this.t('label.inProgress', 'In Progress')}`,
                  badgeType: 'warning',
                  badgeTooltip: `${progress.toLocaleString()} ${this.t('label.inProgressJobSheetTooltip', 'Active job sheets currently undergoing repair')}`,
                  iconBoxClass: 'bg-amber-50 text-amber-700',
                  trendText: 'Avg Bay TAT: 18.4 hrs • 18 active bays',
                  trendIcon: 'pi pi-clock text-amber-600',
                  trendTooltip: 'Average turnaround time per repair bay in workshop',
                  stats: [
                    {
                      label: this.t('label.operationallyClosed', 'Op. Closed'),
                      value: closed.toLocaleString(),
                      badgeClass: 'stat-closed',
                      tooltip: `${closed.toLocaleString()} ${this.t('label.opClosedJobSheetTooltip', 'Job sheets completed and operationally closed')}`
                    }
                  ]
                }
              }
            });
            this.cdr.markForCheck();
          }
        }
      });
  }

  /**
   * Separate API caller for On-Road Maintenance (ORM) status summary
   */
  loadOrmStatusSummary(): void {
    this.dashboardService
      .getOrmStatusSummary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const current = this.dashboardData();
          if (current) {
            const ormTypeSummary = res?.data?.typeSummary;
            const updatedWorkshop = this.dashboardService.createWorkshopOrmData(
              current.workshopMaintenance ? { total: current.workshopMaintenance.jobSheetTotal } : undefined,
              ormTypeSummary
            );
            this.dashboardData.set({
              ...current,
              workshopMaintenance: updatedWorkshop,
              charts: {
                ...current.charts,
                workshopSeverity: updatedWorkshop.charts.combined
              }
            });
            this.cdr.markForCheck();
          }
        }
      });
  }

  /**
   * Separate API caller for booking status summary
   */
  loadBookingStatusSummary(): void {
    this.dashboardService
      .getBookingStatusSummary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const current = this.dashboardData();
          if (current) {
            const bSummary = res?.data?.statusSummary;
            const bTotal = bSummary?.total ?? res?.data?.totalRecords ?? 94;
            const bStatusList = bSummary?.byStatus || [];
            let confirmed = 0;
            let submitted = 0;
            let draft = 0;

            for (const item of bStatusList) {
              const name = (item?.statusName || '').trim().toUpperCase();
              const code = (item?.statusCode || '').trim().toUpperCase();
              const count = Number(item?.count) || 0;
              if (code === 'CONFIRMED' || name === 'CONFIRMED' || name.includes('CONFIRM')) {
                confirmed += count;
              } else if (code === 'SUBMITTED' || name === 'SUBMITTED' || name.includes('SUBMIT')) {
                submitted += count;
              } else if (code === 'DRAFT' || name === 'DRAFT' || name.includes('DRAFT')) {
                draft += count;
              }
            }

            this.dashboardData.set({
              ...current,
              kpiCards: {
                ...current.kpiCards,
                bookings: {
                  ...current.kpiCards.bookings,
                  titleKey: 'label.bookingConsignments',
                  mainValue: bTotal.toLocaleString(),
                  mainLabel: this.t('label.totalBookings', 'Total Bookings'),
                  mainTooltip: `${this.t('label.totalBookingsTooltip', 'Total bookings recorded in system')}: ${bTotal.toLocaleString()}`,
                  highlightBadge: `${confirmed.toLocaleString()} ${this.t('label.confirmed', 'Confirmed')}`,
                  badgeType: 'success',
                  badgeTooltip: `${confirmed.toLocaleString()} ${this.t('label.confirmedBookingsTooltip', 'Confirmed bookings ready for trip execution')}`,
                  iconBoxClass: 'bg-blue-50 text-blue-900',
                  trendText: `${confirmed} Confirmed • ${submitted} Submitted`,
                  trendIcon: 'pi pi-chart-bar text-blue-700',
                  trendTooltip: 'Active booking lifecycle status breakdown',
                  stats: [
                    {
                      label: this.t('label.submitted', 'Submitted'),
                      value: submitted.toLocaleString(),
                      badgeClass: 'stat-trip',
                      tooltip: `${submitted.toLocaleString()} ${this.t('label.submittedBookingsTooltip', 'Submitted bookings awaiting confirmation')}`
                    },
                    {
                      label: this.t('label.draft', 'Draft'),
                      value: draft.toLocaleString(),
                      badgeClass: 'stat-draft',
                      tooltip: `${draft.toLocaleString()} ${this.t('label.draftBookingsTooltip', 'Draft bookings in progress')}`
                    }
                  ]
                }
              }
            });
            this.cdr.markForCheck();
          }
        }
      });
  }

  /**
   * Separate API caller for procurement GSRN status summary
   */
  loadGsrnStatusSummary(): void {
    this.dashboardService
      .getGsrnStatusSummary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const current = this.dashboardData();
          if (current) {
            const gSummary = res?.data?.statusSummary;
            const gTotal = gSummary?.total ?? res?.data?.totalRecords ?? 56;
            const gStatusList = gSummary?.byStatus || [];
            let approved = 0;
            let submitted = 0;
            let draft = 0;
            let rejected = 0;

            for (const item of gStatusList) {
              const name = (item?.statusName || '').trim().toUpperCase();
              const code = (item?.statusCode || '').trim().toUpperCase();
              const count = Number(item?.count) || 0;
              if (code === 'APPROVED' || name === 'APPROVED' || name.includes('APPROV')) {
                approved += count;
              } else if (code === 'SUBMITTED' || name === 'SUBMITTED' || name.includes('SUBMIT')) {
                submitted += count;
              } else if (code === 'DRAFT' || name === 'DRAFT' || name.includes('DRAFT')) {
                draft += count;
              } else if (code === 'REJECTED' || name === 'REJECTED' || name.includes('REJECT')) {
                rejected += count;
              }
            }

            this.dashboardData.set({
              ...current,
              kpiCards: {
                ...current.kpiCards,
                procurement: {
                  ...current.kpiCards.procurement,
                  titleKey: 'label.procurementInwardFlow',
                  mainValue: gTotal.toLocaleString(),
                  mainLabel: this.t('label.totalGsrn', 'Total GSRN'),
                  mainTooltip: `${this.t('label.totalGsrnTooltip', 'Total Goods Store Receipt Notes recorded in store')}: ${gTotal.toLocaleString()}`,
                  highlightBadge: `${approved.toLocaleString()} ${this.t('label.approved', 'Approved')}`,
                  badgeType: 'success',
                  badgeTooltip: `${approved.toLocaleString()} ${this.t('label.approvedGsrnTooltip', 'Approved GSRN received in store')}`,
                  iconBoxClass: 'bg-indigo-50 text-indigo-700',
                  trendText: rejected > 0
                    ? `${approved} Approved • ${submitted} Submitted • ${rejected} Rejected`
                    : `${approved} Approved • ${submitted} Submitted`,
                  trendIcon: 'pi pi-check-circle text-indigo-600',
                  trendTooltip: 'Inward goods store receipt verification progress',
                  stats: [
                    {
                      label: this.t('label.submitted', 'Submitted'),
                      value: submitted.toLocaleString(),
                      badgeClass: 'stat-progress',
                      tooltip: `${submitted.toLocaleString()} ${this.t('label.submittedGsrnTooltip', 'Submitted GSRN awaiting inspection and approval')}`
                    },
                    {
                      label: this.t('label.draft', 'Draft'),
                      value: draft.toLocaleString(),
                      badgeClass: 'stat-draft',
                      tooltip: `${draft.toLocaleString()} ${this.t('label.draftGsrnTooltip', 'Draft GSRN in progress')}`
                    }
                  ]
                }
              }
            });
            this.cdr.markForCheck();
          }
        }
      });
  }

  /**
   * Separate API caller for procurement flow count (PR, RFQ, PO, GSRN)
   */
  loadProcurementFlowCount(popover?: Popover): void {
    this.isProcurementLoading.set(true);

    const fromDateStr = this.formatDateToYMD(this.procurementFromDate());
    const toDateStr = this.formatDateToYMD(this.procurementToDate());

    const payload: Partial<ProcurementFlowPayload> = {
      page: 1,
      limit: 1
    };
    if (fromDateStr) payload.fromDate = fromDateStr;
    if (toDateStr) payload.toDate = toDateStr;

    this.dashboardService
      .getProcurementFlowCount(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.isProcurementLoading.set(false);
          const current = this.dashboardData();
          if (current) {
            const pData = res?.data;
            const pr = Number(pData?.prCount ?? 0);
            const rfq = Number(pData?.rfqCount ?? 0);
            const po = Number(pData?.poCount ?? 0);
            const gsrn = Number(pData?.gsrnCount ?? 0);
            const total = pr + rfq + po + gsrn;

            const updatedChart = this.dashboardService.buildProcurementVelocityChart(pr, rfq, po, gsrn);

            this.dashboardData.set({
              ...current,
              procurementFlow: {
                prCount: pr,
                rfqCount: rfq,
                poCount: po,
                gsrnCount: gsrn,
                total
              },
              charts: {
                ...current.charts,
                procurementVelocity: updatedChart
              }
            });
            this.cdr.markForCheck();
          }
          if (popover) {
            popover.hide();
          }
        },
        error: () => {
          this.isProcurementLoading.set(false);
          this.cdr.markForCheck();
        }
      });
  }

  clearProcurementDateFilter(popover?: Popover): void {
    this.procurementFromDate.set(null);
    this.procurementToDate.set(null);
    this.loadProcurementFlowCount(popover);
  }

  private formatDateToYMD(d: Date | null): string | undefined {
    if (!d) return undefined;
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  navigate(route: string | undefined, queryParams?: Record<string, any>): void {
    if (route) {
      this.router.navigate([route], { queryParams: queryParams || {} });
    }
  }

  private initChartTheme(): void {
    const textColor = '#475569';
    const gridColor = '#f1f5f9';

    this.barChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#0c3155',
          titleFont: { size: 13, weight: 'bold' },
          bodyFont: { size: 12 },
          padding: 10,
          cornerRadius: 6
        }
      },
      scales: {
        x: {
          ticks: { color: textColor, font: { size: 11 } },
          grid: { display: false }
        },
        y: {
          ticks: { color: textColor, font: { size: 11 } },
          grid: { color: gridColor }
        }
      }
    };

    this.lineBarChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          labels: { color: textColor, font: { size: 12 } }
        },
        tooltip: {
          backgroundColor: '#0c3155',
          padding: 10,
          cornerRadius: 6
        }
      },
      scales: {
        x: {
          ticks: { color: textColor, font: { size: 11 } },
          grid: { display: false }
        },
        y: {
          ticks: { color: textColor, font: { size: 11 } },
          grid: { color: gridColor }
        }
      }
    };

    this.doughnutOptions = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#0c3155',
          padding: 10,
          cornerRadius: 6
        }
      }
    };
  }
}
