import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  OnDestroy,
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
import { ChartModule } from 'primeng/chart';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';
import { SelectModule } from 'primeng/select';
import { ProgressBarModule } from 'primeng/progressbar';

import { TranslationService } from '@/core/i18n/translation.service';
import { DashboardKpiCardComponent } from '@/pages/dashboard/analytics/components/dashboard-kpi-card.component';
import { MetricCardData } from '@/pages/dashboard/analytics/dashboardanalytics.service';
import {
  FleetMaintenanceDashboardService,
  JobSheetDashboardResponse,
  OrmDashboardResponse,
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
    DashboardKpiCardComponent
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

  // View toggles: 100% real dimension switching (no placeholder time series)
  readonly jobSheetDimension = signal<'type' | 'status'>('type');
  readonly jobSheetChartType = signal<'bar' | 'donut'>('bar');
  readonly ormChartType = signal<'bar' | 'donut'>('bar');

  // Loading signals
  readonly jobSheetLoading = signal<boolean>(true);
  readonly ormLoading = signal<boolean>(true);
  readonly vehicleLoading = signal<boolean>(true);
  readonly kpiLoading = signal<boolean>(true);

  // JobSheet real count signals
  readonly totalJobSheets = signal<number>(0);
  readonly openJobSheets = signal<number>(0);
  readonly closedJobSheets = signal<number>(0);
  readonly cancelledJobSheets = signal<number>(0);
  readonly preventiveCount = signal<number>(0);
  readonly breakdownCount = signal<number>(0);
  readonly accidentCount = signal<number>(0);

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
  jobSheetDonutChartData: any = null;
  ormBarChartData: any = null;
  ormDonutChartData: any = null;
  vehiclePieChartData: any = null;

  // Chart options
  barChartOptions: any;
  donutChartOptions: any;
  vehicleDonutOptions: any;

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

  loadKpiData(): void {
    this.kpiLoading.set(true);
    this.jobSheetLoading.set(true);
    this.ormLoading.set(true);
    this.vehicleLoading.set(true);

    forkJoin({
      jobSheets: this.dashboardService.getJobSheetStatusSummary(),
      orm: this.dashboardService.getOrmStatusSummary(),
      vehicles: this.dashboardService.getVehicleStatusSummary()
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: ({ jobSheets, orm, vehicles }) => {
        this.cachedJobSheetResponse = jobSheets;
        this.cachedOrmResponse = orm;

        // 1. Parse real JobSheet data
        const jsSummary = jobSheets?.data?.statusSummary;
        const jsTotal = jsSummary?.total ?? jobSheets?.data?.totalRecords ?? 0;
        const jsByStatus = jsSummary?.byStatus || [];
        let openJs = 0, closedJs = 0, cancelledJs = 0;
        for (const item of jsByStatus) {
          const name = (item?.statusName || '').trim().toUpperCase();
          const code = (item?.statusCode || item?.status?.codeValue || '').trim().toUpperCase();
          const count = Number(item?.count) || 0;
          if (name.includes('CANCEL') || code.includes('CANCEL')) {
            cancelledJs += count;
          } else if (name.includes('CLOSE') || code.includes('CLOSE')) {
            closedJs += count;
          } else {
            openJs += count;
          }
        }
        this.totalJobSheets.set(jsTotal);
        this.openJobSheets.set(openJs);
        this.closedJobSheets.set(closedJs);
        this.cancelledJobSheets.set(cancelledJs);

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

        // 2. Parse real ORM data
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

        // Parse real ORM type breakdown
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

        // Render charts using 100% real API data
        this.renderJobSheetChart(jobSheets);
        this.renderOrmChart(orm);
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

  onJobSheetDimensionChange(dimension: 'type' | 'status'): void {
    this.jobSheetDimension.set(dimension);
    if (this.cachedJobSheetResponse) {
      this.renderJobSheetChart(this.cachedJobSheetResponse);
      this.cdr.markForCheck();
    }
  }

  onJobSheetChartTypeChange(type: 'bar' | 'donut'): void {
    this.jobSheetChartType.set(type);
  }

  onOrmChartTypeChange(type: 'bar' | 'donut'): void {
    this.ormChartType.set(type);
  }

  private renderJobSheetChart(response: JobSheetDashboardResponse): void {
    const dimension = this.jobSheetDimension();
    let labels: string[] = [];
    let values: number[] = [];
    let colors: string[] = [];

    if (dimension === 'type') {
      const typeSummary = response?.data?.typeSummary;
      const byType = typeSummary?.byType || [];
      const typeColorMap: Record<string, string> = {
        'ACCIDENT': '#ef4444',
        'BREAKDOWN': '#f59e0b',
        'PREVENTIVE': '#0f8f8e'
      };
      const typeLabelMap: Record<string, string> = {
        'ACCIDENT': this.t('label.accidentRepairs', 'Accident'),
        'BREAKDOWN': this.t('label.breakdowns', 'Breakdown'),
        'PREVENTIVE': this.t('label.preventiveMaintenanceType', 'Preventive')
      };

      // Sort by count descending for clean visualization
      const sorted = [...byType].sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0));
      for (const item of sorted) {
        const code = (item?.typeCode || item?.typeName || '').toUpperCase();
        const count = Number(item?.count) || 0;
        const label = typeLabelMap[code] || item?.typeName || code;
        const color = typeColorMap[code] || '#6366f1';
        labels.push(label);
        values.push(count);
        colors.push(color);
      }
    } else {
      const statusSummary = response?.data?.statusSummary;
      const byStatus = statusSummary?.byStatus || [];
      const statusColorMap: Record<string, string> = {
        'SUBMITTED': '#3b82f6',
        'OPERATIONALLY CLOSED': '#10b981',
        'CANCELLED': '#ef4444',
        'DRAFT': '#94a3b8'
      };

      const sorted = [...byStatus].sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0));
      for (const item of sorted) {
        const name = (item?.statusName || item?.statusCode || '').trim();
        const key = name.toUpperCase();
        const count = Number(item?.count) || 0;
        labels.push(name);
        values.push(count);
        colors.push(statusColorMap[key] || '#6366f1');
      }
    }

    this.jobSheetBarChartData = {
      labels,
      datasets: [{
        label: dimension === 'type' ? 'Job Sheets by Type' : 'Job Sheets by Status',
        data: values,
        backgroundColor: colors,
        borderColor: colors,
        borderRadius: 6,
        borderSkipped: false,
        borderWidth: 1,
        maxBarThickness: 42
      }]
    };

    this.jobSheetDonutChartData = {
      labels,
      datasets: [{
        data: values,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: '#ffffff',
        hoverOffset: 6
      }]
    };

    this.jobSheetLoading.set(false);
  }

  private renderOrmChart(response: OrmDashboardResponse): void {
    const typeSummary = response?.data?.typeSummary;
    const byType = typeSummary?.byType || [];

    const ormColors: Record<string, string> = {
      'ACCIDENT REPAIR': '#ef4444',
      'BREAKDOWN': '#f59e0b',
      'EMERGENCY REPAIR': '#dc2626'
    };
    const fallbackPalette = ['#6366f1', '#0f8f8e', '#f59e0b', '#ef4444', '#10b981'];

    const labels: string[] = [];
    const values: number[] = [];
    const colors: string[] = [];

    // Sort by count descending
    const sorted = [...byType].sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0));
    for (let idx = 0; idx < sorted.length; idx++) {
      const item = sorted[idx];
      const count = Number(item?.count) || 0;
      const code = (item?.typeCode || item?.typeName || '').toUpperCase();
      const label = item?.typeName || item?.typeCode || `ORM Type ${idx + 1}`;
      const color = ormColors[code] || fallbackPalette[idx % fallbackPalette.length];
      labels.push(label);
      values.push(count);
      colors.push(color);
    }

    this.ormBarChartData = {
      labels,
      datasets: [{
        label: 'ORM Incidents',
        data: values,
        backgroundColor: colors,
        borderColor: colors,
        borderRadius: 6,
        borderSkipped: false,
        borderWidth: 1,
        maxBarThickness: 42
      }]
    };

    this.ormDonutChartData = {
      labels,
      datasets: [{
        data: values,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: '#ffffff',
        hoverOffset: 6
      }]
    };

    this.ormLoading.set(false);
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

  initChartOptions(): void {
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
          titleFont: { size: 12, weight: 'bold' },
          bodyFont: { size: 11, weight: '500' },
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (context: any) => {
              const label = context.dataset.label || context.label || '';
              const value = context.parsed.y !== undefined ? context.parsed.y : context.parsed;
              return ` ${label}: ${value}`;
            }
          }
        }
      },
      scales: {
        x: {
          ticks: { color: textColor, font: { size: 11, weight: '600' } },
          grid: { display: false }
        },
        y: {
          ticks: { color: textColor, font: { size: 11 }, precision: 0 },
          grid: { color: gridColor },
          beginAtZero: true
        }
      }
    };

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
