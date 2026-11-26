import { Component, OnInit, OnDestroy, inject, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '@/pages/auth/auth.service';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { ChartModule, UIChart } from 'primeng/chart';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { DividerModule } from 'primeng/divider';
import { TooltipModule } from 'primeng/tooltip';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { TranslationService } from '@/core/i18n/translation.service';

export interface BidTypeMetrics {
  total: number;
  pending: number;
  completed: number;
}

export interface BidStatusItem {
  statusId: string;
  statusName: string;
  count: number;
}

export interface BidStatusData {
  total: number;
  pending: number;
  completed: number;
  interested: number;
  responded: number;
  selected: number;
  notInterested: number;
  byType: {
    VEHICLE?: BidTypeMetrics;
    HANDLER?: BidTypeMetrics;
    EQUIPMENT?: BidTypeMetrics;
    GOODS_AND_SERVICES?: BidTypeMetrics;
  };
  byStatus?: BidStatusItem[];
}

export interface BidTypeCard {
  key: 'VEHICLE' | 'HANDLER' | 'EQUIPMENT' | 'GOODS_AND_SERVICES';
  label: string;
  icon: string;
  theme: 'orange' | 'blue' | 'cyan' | 'red';
  metrics: BidTypeMetrics;
  completionPct: number;
}

export interface BidStatusDisplayItem extends BidStatusItem {
  percentage: number;
  color: string;
}

@Component({
  selector: 'app-vendor-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    CardModule,
    ButtonModule,
    ChartModule,
    TableModule,
    TagModule,
    DividerModule,
    TooltipModule
  ],
  templateUrl: './vendor-dashboard.component.html',
  styleUrl: './vendor-dashboard.component.scss'
})
export class VendorDashboardComponent implements OnInit, OnDestroy {
  @ViewChild('bidTypeChart') bidTypeChart!: UIChart;

  private authService = inject(AuthService);
  private router = inject(Router);
  private destroy$ = new Subject<void>();
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  bidData: BidStatusData | null = null;
  vendorId: string | null = null;
  vendorName: string = 'Vendor';
  vendorEmail: string = '';
  vendorPhone: string = '';
  isLoading = false;
  error: string | null = null;
  todayDate: string = new Date().toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  chartData: any;
  chartOptions: any;
  isChartFullView = true;

  typeCards: BidTypeCard[] = [];
  statusBreakdown: BidStatusDisplayItem[] = [];

  private readonly statusColorMap: Record<string, string> = {
    selected: '#10b981',
    'quotation received': '#3b82f6',
    interested: '#6366f1',
    recreated: '#f59e0b',
    created: '#06b6d4',
    cancelled: '#ef4444',
    'not interested': '#dc2626',
    completed: '#16a34a',
    pending: '#eab308'
  };

  private readonly fallbackStatusColors = [
    '#3b82f6',
    '#10b981',
    '#f59e0b',
    '#6366f1',
    '#06b6d4',
    '#ec4899',
    '#8b5cf6',
    '#ef4444'
  ];

  ngOnInit() {
    this.vendorId = this.authService.getVendorId();
    this.loadVendorProfileFromStorage();

    if (!this.vendorId) {
      this.error = 'Vendor ID not found. Please login again.';
      return;
    }

    this.loadBidStatus();
  }

  private loadVendorProfileFromStorage(): void {
    const userData = this.authService.getUserData() || {};
    const vendorRecord = Array.isArray(userData?.userVendor) ? userData.userVendor[0] : null;

    this.vendorName =
      vendorRecord?.vendorName ||
      vendorRecord?.vendor?.vendorName ||
      userData?.vendorName ||
      userData?.name ||
      userData?.fullName ||
      'Vendor';

    this.vendorEmail = userData?.emailId || userData?.email || vendorRecord?.email || '';
    this.vendorPhone = userData?.mobileNo || userData?.mobile || userData?.phone || '';
  }

  loadBidStatus() {
    if (!this.vendorId) return;

    this.isLoading = true;
    this.error = null;

    this.authService.getVendorBidStatus({})
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.isLoading = false;
          if (response?.data) {
            this.bidData = response.data;
            this.buildTypeCards();
            this.buildStatusBreakdown();
            this.initializeChart();
          } else {
            this.error = 'No bid data available';
          }
        },
        error: (err) => {
          this.isLoading = false;
          this.error = err?.error?.message || 'Failed to load bid status';
          console.error('Bid Status Error:', err);
        }
      });
  }

  private buildTypeCards(): void {
    const byType = this.bidData?.byType || {};
    const definitions: Array<{
      key: BidTypeCard['key'];
      label: string;
      icon: string;
      theme: BidTypeCard['theme'];
    }> = [
        { key: 'VEHICLE', label: this.t('label.vehicle', 'Vehicle'), icon: 'pi pi-car', theme: 'orange' },
        { key: 'HANDLER', label: this.t('label.handler', 'Handler'), icon: 'pi pi-user', theme: 'blue' },
        { key: 'EQUIPMENT', label: this.t('label.equipment', 'Equipment'), icon: 'pi pi-cog', theme: 'cyan' },
        {
          key: 'GOODS_AND_SERVICES',
          label: this.t('label.goodsAndServices', 'Goods & Services'),
          icon: 'pi pi-shopping-cart',
          theme: 'red'
        }
      ];

    this.typeCards = definitions
      .filter((def) => Boolean(byType[def.key]))
      .map((def) => {
        const metrics = byType[def.key] || { total: 0, pending: 0, completed: 0 };
        const completionPct = metrics.total > 0 ? Math.round((metrics.completed / metrics.total) * 100) : 0;
        return {
          ...def,
          metrics,
          completionPct
        };
      });
  }

  private buildStatusBreakdown(): void {
    const list = Array.isArray(this.bidData?.byStatus) ? this.bidData!.byStatus : [];
    const totalCount = this.bidData?.total || list.reduce((sum, item) => sum + (item.count || 0), 0);

    this.statusBreakdown = [...list]
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .map((item, idx) => {
        const normalized = (item.statusName || '').trim().toLowerCase();
        const color =
          this.statusColorMap[normalized] ||
          this.fallbackStatusColors[idx % this.fallbackStatusColors.length];
        const percentage = totalCount > 0 ? Math.round(((item.count || 0) / totalCount) * 100) : 0;
        return {
          ...item,
          percentage,
          color
        };
      });
  }

  initializeChart() {
    if (!this.bidData) return;

    const documentStyle = getComputedStyle(document.documentElement);
    const textColor = documentStyle.getPropertyValue('--text-color') || '#334155';
    const byType = this.bidData.byType || {};

    this.chartData = {
      labels: [
        this.t('label.vehicle', 'Vehicle'),
        this.t('label.handler', 'Handler'),
        this.t('label.equipment', 'Equipment'),
        this.t('label.goodsAndServices', 'Goods & Services')
      ],
      datasets: [
        {
          data: [
            byType.VEHICLE?.total ?? 0,
            byType.HANDLER?.total ?? 0,
            byType.EQUIPMENT?.total ?? 0,
            byType.GOODS_AND_SERVICES?.total ?? 0
          ],
          backgroundColor: ['#60a5fa', '#34d399', '#a78bfa', '#fbbf24'],
          hoverBackgroundColor: ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b'],
          borderColor: '#ffffff',
          borderWidth: 2
        }
      ]
    };

    this.chartOptions = {
      cutout: '64%',
      responsive: true,
      maintainAspectRatio: false,
      circumference: this.isChartFullView ? 360 : 180,
      rotation: this.isChartFullView ? 0 : -90,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: textColor,
            padding: 12,
            usePointStyle: true,
            pointStyle: 'circle',
            font: {
              size: 12,
              weight: '500'
            }
          }
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          titleColor: '#fff',
          bodyColor: '#fff',
          padding: 10,
          cornerRadius: 6,
          displayColors: true,
          callbacks: {
            label: (context: any) => {
              const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
              const percentage = total > 0 ? ((context.parsed / total) * 100).toFixed(1) : '0.0';
              return ` ${context.label}: ${context.parsed} (${percentage}%)`;
            }
          }
        }
      }
    };
  }

  toggleChartView() {
    if (!this.bidTypeChart?.chart) return;

    if (this.bidTypeChart.chart.options.circumference === 360) {
      this.bidTypeChart.chart.options.circumference = 180;
      this.bidTypeChart.chart.options.rotation = -90;
      this.isChartFullView = false;
    } else {
      this.bidTypeChart.chart.options.circumference = 360;
      this.bidTypeChart.chart.options.rotation = 0;
      this.isChartFullView = true;
    }

    this.bidTypeChart.chart.update();
  }

  goToBidPending() {
    this.router.navigate(['/procurement/bidPending']);
  }

  goToBidCompleted() {
    this.router.navigate(['/procurement/bidCompleted']);
  }

  goToVendorTeam() {
    this.router.navigate(['/procurement/vendorTeam']);
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
