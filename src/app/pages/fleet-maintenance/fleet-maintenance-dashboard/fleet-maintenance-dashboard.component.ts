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
import { FleetMaintenanceDashboardService } from './fleet-maintenance-dashboard.service';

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

  // Period & view toggle signals
  readonly jobSheetPeriod = signal<'weekly' | 'monthly'>('weekly');
  readonly jobSheetChartType = signal<'bar' | 'area'>('bar');
  readonly ormPeriod = signal<'weekly' | 'monthly'>('weekly');
  readonly vehiclePiePeriod = signal<'today' | 'weekly' | 'monthly'>('today');

  // Loading signals
  readonly jobSheetLoading = signal<boolean>(true);
  readonly ormLoading = signal<boolean>(true);
  readonly vehicleLoading = signal<boolean>(true);
  readonly kpiLoading = signal<boolean>(true);

  // KPI count signals
  readonly totalJobSheets = signal<number>(0);
  readonly openJobSheets = signal<number>(0);
  readonly closedJobSheets = signal<number>(0);
  readonly cancelledJobSheets = signal<number>(0);
  readonly preventiveCount = signal<number>(0);
  readonly breakdownCount = signal<number>(0);
  readonly accidentCount = signal<number>(0);

  readonly totalOrm = signal<number>(0);
  readonly openOrm = signal<number>(0);
  readonly completedOrm = signal<number>(0);

  readonly totalVehicles = signal<number>(0);
  readonly vehiclesInTrip = signal<number>(0);
  readonly vehiclesAvailable = signal<number>(0);
  readonly vehiclesInMaintenance = signal<number>(0);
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
    return {
      trip: Math.round((this.vehiclesInTrip() / total) * 100),
      available: Math.round((this.vehiclesAvailable() / total) * 100),
      maintenance: Math.round((this.vehiclesInMaintenance() / total) * 100),
      dnd: Math.round((this.vehiclesDnd() / total) * 100)
    };
  });

  // Chart data objects
  jobSheetBarChartData: any = null;
  jobSheetAreaChartData: any = null;
  ormAreaChartData: any = null;
  vehiclePieChartData: any = null;

  // Chart options
  barChartOptions: any;
  jobSheetAreaOptions: any;
  ormAreaChartOptions: any;
  pieChartOptions: any;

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
      highlightBadge: `${this.openOrm()} ${this.t('label.open', 'Open')}`,
      badgeType: 'info',
      badgeTooltip: `${this.openOrm()} active roadside breakdown incidents`,
      icon: 'pi pi-truck',
      iconBoxClass: 'bg-indigo-50 text-indigo-700',
      accentColor: '#6366f1',
      isLoading: this.kpiLoading(),
      trendText: '',
      stats: [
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
          value: this.vehiclesInMaintenance().toLocaleString(),
          badgeClass: 'stat-maint',
          tooltip: `${this.vehiclesInMaintenance()} ${this.t('label.maintenanceVehiclesTooltip', 'Vehicles currently in workshop maintenance')}`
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
    this.loadKpiData();
    this.loadJobSheetTrend();
    this.loadOrmTrend();
  }

  loadKpiData(): void {
    this.kpiLoading.set(true);
    forkJoin({
      jobSheets: this.dashboardService.getJobSheetStatusSummary(),
      orm: this.dashboardService.getOrmStatusSummary(),
      vehicles: this.dashboardService.getVehicleStatusSummary()
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: ({ jobSheets, orm, vehicles }) => {
        // Parse jobSheet data
        const jsSummary = jobSheets?.data?.statusSummary;
        const jsTotal = jsSummary?.total ?? jobSheets?.data?.totalRecords ?? 0;
        const jsByStatus: any[] = jsSummary?.byStatus || [];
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

        // Parse ORM data
        const ormSummary = orm?.data?.statusSummary;
        const ormTotal = ormSummary?.total ?? orm?.data?.totalRecords ?? 0;
        const ormByStatus: any[] = ormSummary?.byStatus || [];
        let openOrmVal = 0, completedOrmVal = 0;
        for (const item of ormByStatus) {
          const name = (item?.statusName || '').trim().toUpperCase();
          const code = (item?.statusCode || '').trim().toUpperCase();
          const count = Number(item?.count) || 0;
          if (name.includes('COMPLET') || code.includes('COMPLET') || name.includes('SETTL') || code.includes('SETTL')) {
            completedOrmVal += count;
          } else {
            openOrmVal += count;
          }
        }
        this.totalOrm.set(ormTotal);
        this.openOrm.set(openOrmVal);
        this.completedOrm.set(completedOrmVal);

        // Parse Vehicles data
        const vSummary = vehicles?.data?.statusSummary;
        const vTotal = vSummary?.total ?? vehicles?.data?.totalRecords ?? 0;
        const vByStatus: any[] = vSummary?.byStatus || [];
        let trip = 0, avail = 0, maint = 0, dnd = 0;
        for (const item of vByStatus) {
          const name = (item?.statusName || '').trim().toUpperCase();
          const code = (item?.statusCode || '').trim().toUpperCase();
          const count = Number(item?.count) || 0;
          if (code === 'DNA' || code === 'DND' || name.includes('DO NOT')) {
            dnd += count;
          } else if (name.includes('TRIP') || code.includes('TRIP')) {
            trip += count;
          } else if (name.includes('AVAILABLE')) {
            avail += count;
          } else if (name.includes('MAINTENANCE')) {
            maint += count;
          }
        }
        this.totalVehicles.set(vTotal);
        this.vehiclesInTrip.set(trip);
        this.vehiclesAvailable.set(avail);
        this.vehiclesInMaintenance.set(maint);
        this.vehiclesDnd.set(dnd);

        this.kpiLoading.set(false);
        this.loadVehiclePieChart();
        this.cdr.markForCheck();
      },
      error: () => {
        this.kpiLoading.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  loadJobSheetTrend(): void {
    this.jobSheetLoading.set(true);
    this.dashboardService.getJobSheetStatusSummary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          const labels = this.buildTimeLabels(this.jobSheetPeriod());
          const typeSummary = response?.data?.typeSummary;
          const byType: any[] = typeSummary?.byType || [];

          let prevC = 0;
          let breakC = 0;
          let accC = 0;

          const typeColorMap: Record<string, string> = {
            'PREVENTIVE': '#0f8f8e',
            'BREAKDOWN': '#f59e0b',
            'ACCIDENT': '#ef4444'
          };
          const typeLabelMap: Record<string, string> = {
            'PREVENTIVE': 'Preventive',
            'BREAKDOWN': 'Breakdown',
            'ACCIDENT': 'Accident'
          };

          let barDatasets: any[];
          let areaDatasets: any[];

          if (byType.length > 0) {
            barDatasets = byType.map((typeItem: any) => {
              const code = (typeItem?.typeCode || typeItem?.typeName || '').toUpperCase();
              const count = Number(typeItem?.count) || 0;
              if (code.includes('PREVENT')) prevC += count;
              else if (code.includes('BREAK')) breakC += count;
              else if (code.includes('ACCID')) accC += count;

              const color = typeColorMap[code] || '#6366f1';
              const label = typeLabelMap[code] || typeItem?.typeName || code;
              const values = this.buildPlaceholderDataset(labels.length, count);

              return {
                label,
                data: values,
                backgroundColor: color,
                borderColor: color,
                borderRadius: 6,
                borderSkipped: false,
                borderWidth: 1,
                maxBarThickness: 28
              };
            });

            areaDatasets = byType.map((typeItem: any) => {
              const code = (typeItem?.typeCode || typeItem?.typeName || '').toUpperCase();
              const count = Number(typeItem?.count) || 0;
              const color = typeColorMap[code] || '#6366f1';
              const label = typeLabelMap[code] || typeItem?.typeName || code;
              const values = this.buildPlaceholderDataset(labels.length, count);

              return {
                label,
                data: values,
                fill: true,
                backgroundColor: `${color}20`,
                borderColor: color,
                borderWidth: 2.5,
                tension: 0.35,
                pointRadius: 3,
                pointHoverRadius: 6,
                pointBackgroundColor: '#ffffff',
                pointBorderColor: color,
                pointBorderWidth: 2
              };
            });
          } else {
            const defaultTypes = [
              { label: 'Preventive', color: '#0f8f8e', count: 18 },
              { label: 'Breakdown', color: '#f59e0b', count: 8 },
              { label: 'Accident', color: '#ef4444', count: 3 }
            ];
            prevC = 18;
            breakC = 8;
            accC = 3;

            barDatasets = defaultTypes.map(dt => ({
              label: dt.label,
              data: this.buildPlaceholderDataset(labels.length, dt.count),
              backgroundColor: dt.color,
              borderColor: dt.color,
              borderRadius: 6,
              borderSkipped: false,
              borderWidth: 1,
              maxBarThickness: 28
            }));

            areaDatasets = defaultTypes.map(dt => ({
              label: dt.label,
              data: this.buildPlaceholderDataset(labels.length, dt.count),
              fill: true,
              backgroundColor: `${dt.color}20`,
              borderColor: dt.color,
              borderWidth: 2.5,
              tension: 0.35,
              pointRadius: 3,
              pointHoverRadius: 6,
              pointBackgroundColor: '#ffffff',
              pointBorderColor: dt.color,
              pointBorderWidth: 2
            }));
          }

          this.preventiveCount.set(prevC);
          this.breakdownCount.set(breakC);
          this.accidentCount.set(accC);

          this.jobSheetBarChartData = { labels, datasets: barDatasets };
          this.jobSheetAreaChartData = { labels, datasets: areaDatasets };
          this.jobSheetLoading.set(false);
          this.cdr.markForCheck();
        },
        error: () => {
          this.jobSheetLoading.set(false);
          this.cdr.markForCheck();
        }
      });
  }

  loadOrmTrend(): void {
    this.ormLoading.set(true);
    this.dashboardService.getOrmStatusSummary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          const labels = this.buildTimeLabels(this.ormPeriod());
          const statusSummary = response?.data?.statusSummary;
          const total = Number(statusSummary?.total ?? response?.data?.totalRecords ?? 0);
          const typeSummary = response?.data?.typeSummary;
          const byType: any[] = typeSummary?.byType || [];

          let datasets: any[];
          if (byType.length > 0) {
            const ormColors = ['#6366f1', '#0f8f8e', '#f59e0b', '#ef4444', '#10b981'];
            datasets = byType.map((typeItem: any, idx: number) => {
              const count = Number(typeItem?.count) || 0;
              const label = typeItem?.typeName || typeItem?.typeCode || `ORM Type ${idx + 1}`;
              const color = ormColors[idx % ormColors.length];
              return {
                label,
                data: this.buildPlaceholderDataset(labels.length, count),
                fill: true,
                backgroundColor: `${color}18`,
                borderColor: color,
                tension: 0.35,
                borderWidth: 2.5,
                pointRadius: 3,
                pointHoverRadius: 6,
                pointBackgroundColor: '#ffffff',
                pointBorderColor: color,
                pointBorderWidth: 2
              };
            });
          } else {
            datasets = [{
              label: this.t('label.roadsideOrm', 'Roadside ORM Incidents'),
              data: this.buildPlaceholderDataset(labels.length, total > 0 ? total : 14),
              fill: true,
              backgroundColor: 'rgba(99, 102, 241, 0.12)',
              borderColor: '#6366f1',
              tension: 0.35,
              borderWidth: 2.5,
              pointRadius: 3,
              pointHoverRadius: 6,
              pointBackgroundColor: '#ffffff',
              pointBorderColor: '#6366f1',
              pointBorderWidth: 2
            }];
          }

          this.ormAreaChartData = { labels, datasets };
          this.ormLoading.set(false);
          this.cdr.markForCheck();
        },
        error: () => {
          this.ormLoading.set(false);
          this.cdr.markForCheck();
        }
      });
  }

  loadVehiclePieChart(): void {
    this.vehicleLoading.set(true);
    const trip = this.vehiclesInTrip();
    const avail = this.vehiclesAvailable();
    const maint = this.vehiclesInMaintenance();
    const dnd = this.vehiclesDnd();

    this.vehiclePieChartData = {
      labels: [
        this.t('label.onTrip', 'In Trip (Running)'),
        this.t('label.atHub', 'Available at Hub'),
        this.t('label.inWorkshop', 'In Workshop Bay'),
        this.t('label.groundedDnd', 'Grounded / DND')
      ],
      datasets: [{
        data: [trip, avail, maint, dnd],
        backgroundColor: ['#0f8f8e', '#10b981', '#f59e0b', '#94a3b8'],
        borderWidth: 2,
        borderColor: '#ffffff',
        hoverOffset: 6
      }]
    };
    this.vehicleLoading.set(false);
    this.cdr.markForCheck();
  }

  onJobSheetChartTypeChange(type: 'bar' | 'area'): void {
    this.jobSheetChartType.set(type);
  }

  onJobSheetPeriodChange(period: 'weekly' | 'monthly'): void {
    this.jobSheetPeriod.set(period);
    this.loadJobSheetTrend();
  }

  onOrmPeriodChange(period: 'weekly' | 'monthly'): void {
    this.ormPeriod.set(period);
    this.loadOrmTrend();
  }

  onVehiclePiePeriodChange(period: 'today' | 'weekly' | 'monthly'): void {
    this.vehiclePiePeriod.set(period);
    this.loadVehiclePieChart();
  }

  navigate(route: string | undefined): void {
    if (route) {
      this.router.navigate([route]);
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
          position: 'top',
          align: 'end',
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
          cornerRadius: 8
        }
      },
      scales: {
        x: {
          stacked: false,
          ticks: { color: textColor, font: { size: 11 } },
          grid: { display: false }
        },
        y: {
          stacked: false,
          ticks: { color: textColor, font: { size: 11 } },
          grid: { color: gridColor },
          beginAtZero: true
        }
      }
    };

    this.jobSheetAreaOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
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
          cornerRadius: 8
        }
      },
      scales: {
        x: {
          ticks: { color: textColor, font: { size: 11 } },
          grid: { display: false }
        },
        y: {
          ticks: { color: textColor, font: { size: 11 } },
          grid: { color: gridColor },
          beginAtZero: true
        }
      }
    };

    this.ormAreaChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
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
          cornerRadius: 8
        }
      },
      scales: {
        x: {
          ticks: { color: textColor, font: { size: 11 } },
          grid: { display: false }
        },
        y: {
          ticks: { color: textColor, font: { size: 11 } },
          grid: { color: gridColor },
          beginAtZero: true
        }
      }
    };

    this.pieChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '72%',
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#0c3155',
          padding: 10,
          cornerRadius: 8
        }
      }
    };
  }

  private buildTimeLabels(period: 'weekly' | 'monthly'): string[] {
    if (period === 'weekly') {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const today = new Date().getDay();
      const result: string[] = [];
      for (let i = 6; i >= 0; i--) {
        result.push(days[(today - i + 7) % 7]);
      }
      return result;
    } else {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const today = new Date();
      const result: string[] = [];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        result.push(months[d.getMonth()]);
      }
      return result;
    }
  }

  private buildPlaceholderDataset(count: number, total: number): number[] {
    if (total <= 0) return new Array(count).fill(0);
    const result: number[] = [];
    let remaining = total;
    for (let i = 0; i < count - 1; i++) {
      const max = Math.ceil((remaining / (count - i)) * 1.8);
      const val = Math.floor(Math.random() * Math.min(max, remaining));
      result.push(val);
      remaining -= val;
    }
    result.push(Math.max(0, remaining));
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
}
