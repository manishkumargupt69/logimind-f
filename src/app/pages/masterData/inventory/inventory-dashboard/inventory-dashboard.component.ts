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
import { ChartModule } from 'primeng/chart';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { ProgressBarModule } from 'primeng/progressbar';
import { BadgeModule } from 'primeng/badge';
import { RippleModule } from 'primeng/ripple';

import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import {
  InventoryDashboardService,
  InventoryDashboardData,
  InventoryDashboardFilter
} from './inventory-dashboard.service';

@Component({
  selector: 'app-inventory-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    ChartModule,
    TagModule,
    TooltipModule,
    SkeletonModule,
    TableModule,
    DialogModule,
    InputTextModule,
    ProgressBarModule,
    BadgeModule,
    RippleModule
  ],
  templateUrl: './inventory-dashboard.component.html',
  styleUrl: './inventory-dashboard.component.scss'
})
export class InventoryDashboardComponent implements OnInit, OnDestroy {
  private readonly dashboardService = inject(InventoryDashboardService);
  private readonly translationService = inject(TranslationService);
  private readonly utilityService = inject(UtilityService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();

  // Translation helper
  readonly t = this.translationService.translate.bind(this.translationService);

  // Reactive State Signals
  readonly isLoading = signal<boolean>(true);
  readonly isExporting = signal<boolean>(false);
  readonly activeTab = signal<'movements' | 'alerts' | 'transfers' | 'fsn'>('movements');
  readonly trendGranularity = signal<'day' | 'week' | 'month'>('day');
  readonly searchFilter = signal<string>('');

  // Dashboard state
  readonly dashboardData = signal<InventoryDashboardData | null>(null);

  // Quick View Dialog
  readonly showItemDialog = signal<boolean>(false);
  readonly selectedItemDetail = signal<any>(null);

  // Computed Chart.js Data: Inbound vs Outbound Throughput Trend
  readonly throughputChartData = computed(() => {
    const data = this.dashboardData();
    if (!data?.trend) return null;

    const labels = data.trend.map(p => p.period);
    const inboundData = data.trend.map(p => p.inbound);
    const outboundData = data.trend.map(p => p.outbound);
    const netData = data.trend.map(p => p.net);

    return {
      labels,
      datasets: [
        {
          type: 'bar',
          label: this.t('label.inboundUnits', 'Inbound Units'),
          backgroundColor: '#10b981',
          hoverBackgroundColor: '#059669',
          borderRadius: 6,
          barPercentage: 0.6,
          categoryPercentage: 0.7,
          data: inboundData
        },
        {
          type: 'bar',
          label: this.t('label.outboundUnits', 'Outbound Units'),
          backgroundColor: '#0c3155',
          hoverBackgroundColor: '#1e40af',
          borderRadius: 6,
          barPercentage: 0.6,
          categoryPercentage: 0.7,
          data: outboundData
        },
        {
          type: 'line',
          label: this.t('label.netFlow', 'Net Flow'),
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          pointBackgroundColor: '#f59e0b',
          pointBorderColor: '#ffffff',
          pointHoverRadius: 6,
          borderWidth: 2.5,
          tension: 0.35,
          fill: false,
          data: netData
        }
      ]
    };
  });

  readonly throughputChartOptions = {
    maintainAspectRatio: false,
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#475569',
          font: { weight: '600', size: 12 },
          usePointStyle: true,
          pointStyle: 'circle',
          padding: 16
        }
      },
      tooltip: {
        backgroundColor: '#0f172a',
        padding: 10,
        titleFont: { size: 13, weight: 'bold' },
        bodyFont: { size: 12 },
        cornerRadius: 6,
        boxPadding: 4
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#64748b', font: { size: 11, weight: '500' } }
      },
      y: {
        grid: { color: '#f1f5f9' },
        ticks: { color: '#64748b', font: { size: 11, weight: '500' } }
      }
    }
  };

  // Computed Chart.js Data: Category Distribution & Valuation Doughnut
  readonly categoryDoughnutData = computed(() => {
    const data = this.dashboardData();
    if (!data?.categories) return null;

    return {
      labels: data.categories.map(c => c.categoryName),
      datasets: [
        {
          data: data.categories.map(c => c.units),
          backgroundColor: data.categories.map(c => c.color),
          hoverOffset: 6,
          borderWidth: 2,
          borderColor: '#ffffff'
        }
      ]
    };
  });

  readonly categoryDoughnutOptions = {
    maintainAspectRatio: false,
    responsive: true,
    cutout: '72%',
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: '#0f172a',
        padding: 10,
        cornerRadius: 6,
        callbacks: {
          label: (context: any) => {
            const label = context.label || '';
            const value = context.raw || 0;
            return ` ${label}: ${value.toLocaleString()} Units`;
          }
        }
      }
    }
  };

  // Filtered movements based on search keyword
  readonly filteredMovements = computed(() => {
    const list = this.dashboardData()?.movements || [];
    const search = this.searchFilter().trim().toLowerCase();
    if (!search) return list;
    return list.filter(
      m =>
        m.itemName.toLowerCase().includes(search) ||
        m.sku.toLowerCase().includes(search) ||
        m.txNumber.toLowerCase().includes(search) ||
        m.sourceStore.toLowerCase().includes(search) ||
        m.destStore.toLowerCase().includes(search)
    );
  });

  ngOnInit(): void {
    this.loadDashboard();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    const filter: InventoryDashboardFilter = {
      timeRange: '7days'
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
        error: (err) => {
          this.utilityService.showError(err?.message || this.t('errorMessages.failedToLoadData', 'Failed to load inventory dashboard metrics.'));
          this.isLoading.set(false);
          this.cdr.markForCheck();
        }
      });
  }

  setTab(tab: 'movements' | 'alerts' | 'transfers' | 'fsn'): void {
    this.activeTab.set(tab);
  }

  setTrendGranularity(granularity: 'day' | 'week' | 'month'): void {
    this.trendGranularity.set(granularity);
    this.loadDashboard();
  }

  exportReport(): void {
    this.isExporting.set(true);
    this.dashboardService
      .downloadReport()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.isExporting.set(false);
          const url = response?.fileUrl;
          if (url) {
            const link = document.createElement('a');
            link.href = url;
            link.download = `inventory-report-${Date.now()}.xlsx`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            this.utilityService.showSuccess(this.t('info.downloadStarted', 'Inventory report downloaded successfully.'));
          } else {
            this.utilityService.showSuccess(this.t('info.downloadStarted', 'Inventory report generation initiated.'));
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.isExporting.set(false);
          this.utilityService.showError(err?.message || this.t('errorMessages.failedToDownload', 'Failed to export inventory report.'));
          this.cdr.markForCheck();
        }
      });
  }

  openItemQuickView(item: any): void {
    this.selectedItemDetail.set(item);
    this.showItemDialog.set(true);
  }

  closeItemQuickView(): void {
    this.showItemDialog.set(false);
    this.selectedItemDetail.set(null);
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
  }

  // Visual helper tags
  getMovementSeverity(type: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    switch (type) {
      case 'INBOUND':
        return 'success';
      case 'OUTBOUND':
        return 'info';
      case 'TRANSFER':
        return 'warn';
      default:
        return 'secondary';
    }
  }

  getStatusSeverity(status: string): 'success' | 'warn' | 'info' | 'danger' | 'secondary' {
    switch (status) {
      case 'COMPLETED':
        return 'success';
      case 'PENDING':
        return 'warn';
      case 'IN_TRANSIT':
        return 'info';
      case 'DELAYED':
        return 'danger';
      default:
        return 'secondary';
    }
  }

  getUrgencySeverity(urgency: string): 'danger' | 'warn' | 'info' {
    switch (urgency) {
      case 'CRITICAL':
        return 'danger';
      case 'WARNING':
        return 'warn';
      default:
        return 'info';
    }
  }

  getFsnSeverity(classification: string): 'success' | 'info' | 'warn' | 'danger' {
    switch (classification) {
      case 'FAST':
        return 'success';
      case 'MEDIUM':
        return 'info';
      case 'SLOW':
        return 'warn';
      case 'DEAD':
        return 'danger';
      default:
        return 'info';
    }
  }

  formatCurrency(value: number): string {
    if (value >= 10000000) {
      return `₹ ${(value / 10000000).toFixed(2)} Cr`;
    }
    if (value >= 100000) {
      return `₹ ${(value / 100000).toFixed(2)} Lakh`;
    }
    return `₹ ${value.toLocaleString()}`;
  }
}
