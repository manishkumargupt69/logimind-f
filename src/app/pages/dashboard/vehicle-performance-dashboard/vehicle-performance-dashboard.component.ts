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
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule } from 'primeng/tooltip';

// Services & Models
import { TranslationService } from '@/core/i18n/translation.service';
import { VehiclePerformanceDashboardService } from './vehicle-performance-dashboard.service';
import {
  VehiclePerformanceDashboardData,
  VehicleStatusBySegment,
  KmRunBySegment
} from './vehicle-performance-dashboard.model';

@Component({
  selector: 'app-vehicle-performance-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    DecimalPipe,
    ButtonModule,
    CardModule,
    ChartModule,
    SkeletonModule,
    TooltipModule
  ],
  templateUrl: './vehicle-performance-dashboard.component.html',
  styleUrls: ['./vehicle-performance-dashboard.component.scss']
})
export class VehiclePerformanceDashboardComponent implements OnInit, OnDestroy {
  private readonly dashboardService = inject(VehiclePerformanceDashboardService);
  private readonly translationService = inject(TranslationService);
  private readonly destroy$ = new Subject<void>();

  readonly t = this.translationService.translate.bind(this.translationService);

  // Reactive State Signals
  readonly isLoading = signal<boolean>(true);
  readonly isRefreshing = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly summaryData = signal<VehiclePerformanceDashboardData | null>(null);

  // Computed Values - Vehicle Status Overview
  readonly overview = computed(() => this.summaryData()?.vehicleStatusOverview);

  readonly totalVehicles = computed(() => this.overview()?.totalVehicles ?? 0);
  readonly tripLoaded = computed(() => this.overview()?.tripLoaded ?? 0);
  readonly tripEmpty = computed(() => this.overview()?.tripEmpty ?? 0);
  readonly dna = computed(() => this.overview()?.dna ?? 0);
  readonly maintenance = computed(() => this.overview()?.maintenance ?? 0);
  readonly available = computed(() => this.overview()?.available ?? 0);
  readonly other = computed(() => this.overview()?.other ?? 0);

  // Helper for percentage formatting
  private calcPercent(value: number, total: number): string {
    if (!total || total === 0) return '0.0';
    return ((value / total) * 100).toFixed(1);
  }

  readonly tripLoadedPercent = computed(() => this.calcPercent(this.tripLoaded(), this.totalVehicles()));
  readonly tripEmptyPercent = computed(() => this.calcPercent(this.tripEmpty(), this.totalVehicles()));
  readonly dnaPercent = computed(() => this.calcPercent(this.dna(), this.totalVehicles()));
  readonly maintenancePercent = computed(() => this.calcPercent(this.maintenance(), this.totalVehicles()));
  readonly availablePercent = computed(() => this.calcPercent(this.available(), this.totalVehicles()));
  readonly otherPercent = computed(() => this.calcPercent(this.other(), this.totalVehicles()));

  // Fleet Status Distribution Chart Data
  readonly distributionChartData = computed(() => {
    const dnaVal = this.dna();
    const maintVal = this.maintenance();
    const availVal = this.available();
    const otherVal = this.other();
    const total = dnaVal + maintVal + availVal + otherVal;

    const isEmpty = total === 0;

    return {
      labels: [
        this.t('label.dna', 'DNA'),
        this.t('label.maintenance', 'Maintenance'),
        this.t('label.available', 'Available'),
        this.t('label.other', 'Other')
      ],
      datasets: [
        {
          data: isEmpty ? [1, 0, 0, 0] : [dnaVal, maintVal, availVal, otherVal],
          backgroundColor: isEmpty
            ? ['#cbd5e1', '#e2e8f0', '#e2e8f0', '#e2e8f0']
            : ['#3b82f6', '#f59e0b', '#10b981', '#94a3b8'],
          hoverBackgroundColor: isEmpty
            ? ['#94a3b8', '#cbd5e1', '#cbd5e1', '#cbd5e1']
            : ['#2563eb', '#d97706', '#059669', '#64748b'],
          borderWidth: 0
        }
      ]
    };
  });

  readonly distributionChartOptions = {
    cutout: '72%',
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

  // Status by Segment Rows
  readonly statusBySegmentRows = computed<VehicleStatusBySegment[]>(() => {
    return this.overview()?.bySegment || [];
  });

  // KM Run Analytics
  readonly kmRunOverall = computed(() => this.summaryData()?.kmRunAnalytics?.overall);
  readonly loadedRunPercent = computed(() => this.kmRunOverall()?.loadedRunPercent ?? 0);
  readonly emptyRunPercent = computed(() => this.kmRunOverall()?.emptyRunPercent ?? 0);

  readonly kmRunBySegmentRows = computed<KmRunBySegment[]>(() => {
    return this.summaryData()?.kmRunAnalytics?.bySegment || [];
  });

  ngOnInit(): void {
    this.loadData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadData(isRefresh = false): void {
    if (isRefresh) {
      this.isRefreshing.set(true);
    } else {
      this.isLoading.set(true);
    }
    this.errorMessage.set(null);

    this.dashboardService.getVehiclePerformanceSummary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (response?.status === 'success' && response.data) {
            this.summaryData.set(response.data);
          } else {
            this.errorMessage.set(
              response?.message || this.t('errorMessages.failedToLoadVehiclePerformanceDashboard', 'Failed to load vehicle performance dashboard summary.')
            );
          }
          this.isLoading.set(false);
          this.isRefreshing.set(false);
        },
        error: (err) => {
          const msg =
            err?.error?.message ||
            err?.message ||
            this.t('errorMessages.failedToLoadVehiclePerformanceDashboard', 'Failed to load vehicle performance dashboard summary.');
          this.errorMessage.set(msg);
          this.isLoading.set(false);
          this.isRefreshing.set(false);
        }
      });
  }

  onRefresh(): void {
    this.loadData(true);
  }

  getSegmentColor(name: string): string {
    const n = (name || '').toLowerCase();
    if (n.includes('hcv')) return '#2563eb';
    if (n.includes('unassigned')) return '#8b5cf6';
    if (n.includes('lcv')) return '#10b981';
    if (n.includes('mcv')) return '#f59e0b';
    return '#64748b';
  }
}
