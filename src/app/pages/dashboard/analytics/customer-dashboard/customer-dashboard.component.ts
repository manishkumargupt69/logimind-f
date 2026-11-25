import { Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ChartModule } from 'primeng/chart';
import { TranslationService } from '@/core/i18n/translation.service';
import dashboardData from './customer-dashboard.json';

export interface SummaryCardItem {
  count: number;
  label: string;
  description: string;
  icon: string;
  color: 'blue' | 'orange' | 'purple' | 'green' | string;
  translationKey?: string;
  descriptionKey?: string;
}

export interface CustomerDashboardSummary {
  totalBookings: SummaryCardItem;
  activeShipments: SummaryCardItem;
  inTransit: SummaryCardItem;
  delivered: SummaryCardItem;
  [key: string]: SummaryCardItem;
}

export interface ShipmentPerformanceData {
  labels: string[];
  bookings: number[];
  deliveries: number[];
}

export interface ShipmentDistributionData {
  delivered: number;
  inTransit: number;
  pending: number;
  delayed: number;
}

export interface ShipmentOverviewData {
  totalPackages: number;
  totalWeight: number;
  weightUnit: string;
  totalDistance: number;
  distanceUnit: string;
}

export interface ShipmentAnalytics {
  shipmentPerformance: ShipmentPerformanceData;
  shipmentDistribution: ShipmentDistributionData;
  shipmentOverview: ShipmentOverviewData;
}

export interface UpcomingShipmentItem {
  bookingNo: string;
  cnNumber: string;
  origin: string;
  destination: string;
  pickupDate: string;
  status: string;
}

export interface LiveTrackingItem {
  cnNumber: string;
  origin: string;
  destination: string;
  currentLocation: string;
  status: string;
  expectedDeliveryDate: string;
}

export interface RecentActivityItem {
  cnNumber: string;
  activity: string;
  description: string;
  dateTime: string;
}

export interface OperationalDetails {
  upcomingShipments: UpcomingShipmentItem[];
  liveTracking: LiveTrackingItem[];
  recentActivities: RecentActivityItem[];
}

export interface CustomerDashboardResponse {
  summary: CustomerDashboardSummary;
  shipmentAnalytics: ShipmentAnalytics;
  operationalDetails: OperationalDetails;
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
  icon: string;
  theme: string;
  description: string;
}

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [CommonModule, ChartModule],
  templateUrl: './customer-dashboard.component.html',
  styleUrl: './customer-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomerDashboardComponent implements OnInit {
  private router = inject(Router);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  readonly dashboardData: CustomerDashboardResponse = dashboardData as CustomerDashboardResponse;
  readonly summaryCards: SummaryCardItem[] = Object.values(this.dashboardData.summary);

  performanceChartData: any;
  performanceChartOptions: any;

  distributionChartData: any;
  distributionChartOptions: any;
  distributionTotal = 0;
  distributionBreakdown: DistributionItem[] = [];

  overviewMetrics: OverviewMetricItem[] = [];

  get upcomingShipments(): UpcomingShipmentItem[] {
    return this.dashboardData.operationalDetails?.upcomingShipments || [];
  }

  get liveTracking(): LiveTrackingItem[] {
    return this.dashboardData.operationalDetails?.liveTracking || [];
  }

  get recentActivities(): RecentActivityItem[] {
    return this.dashboardData.operationalDetails?.recentActivities || [];
  }

  ngOnInit(): void {
    this.initPerformanceChart();
    this.initDistributionChart();
    this.initOverviewMetrics();
  }

  private initPerformanceChart(): void {
    const perf = this.dashboardData.shipmentAnalytics.shipmentPerformance;
    this.performanceChartData = {
      labels: perf.labels,
      datasets: [
        {
          label: this.t('label.bookings', 'Bookings'),
          backgroundColor: '#2563eb',
          hoverBackgroundColor: '#1d4ed8',
          borderRadius: 4,
          maxBarThickness: 16,
          data: perf.bookings
        },
        {
          label: this.t('label.deliveries', 'Deliveries'),
          backgroundColor: '#16a34a',
          hoverBackgroundColor: '#15803d',
          borderRadius: 4,
          maxBarThickness: 16,
          data: perf.deliveries
        }
      ]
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
    const dist = this.dashboardData.shipmentAnalytics.shipmentDistribution;
    this.distributionTotal = dist.delivered + dist.inTransit + dist.pending + dist.delayed;

    const calcPct = (val: number): string =>
      this.distributionTotal > 0 ? ((val / this.distributionTotal) * 100).toFixed(0) : '0';

    this.distributionBreakdown = [
      {
        label: this.t('label.delivered', 'Delivered'),
        count: dist.delivered,
        percentage: calcPct(dist.delivered),
        color: '#16a34a'
      },
      {
        label: this.t('label.inTransit', 'In Transit'),
        count: dist.inTransit,
        percentage: calcPct(dist.inTransit),
        color: '#9333ea'
      },
      {
        label: this.t('label.pending', 'Pending'),
        count: dist.pending,
        percentage: calcPct(dist.pending),
        color: '#f59e0b'
      },
      {
        label: this.t('label.delayed', 'Delayed'),
        count: dist.delayed,
        percentage: calcPct(dist.delayed),
        color: '#ef4444'
      }
    ];

    this.distributionChartData = {
      labels: this.distributionBreakdown.map((item) => item.label),
      datasets: [
        {
          data: this.distributionBreakdown.map((item) => item.count),
          backgroundColor: this.distributionBreakdown.map((item) => item.color),
          hoverBackgroundColor: ['#15803d', '#7e22ce', '#d97706', '#dc2626'],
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
    const ov = this.dashboardData.shipmentAnalytics.shipmentOverview;
    this.overviewMetrics = [
      {
        label: this.t('label.totalPackages', 'Total Packages'),
        value: ov.totalPackages,
        unit: 'PKGS',
        icon: 'pi pi-box',
        theme: 'blue',
        description: this.t('label.allHandledPackages', 'All-time packages handled')
      },
      {
        label: this.t('label.totalShipmentWeight', 'Total Shipment Weight'),
        value: ov.totalWeight,
        unit: ov.weightUnit,
        icon: 'pi pi-database',
        theme: 'teal',
        description: this.t('label.cumulativeWeight', 'Cumulative cargo weight carried')
      },
      {
        label: this.t('label.totalDistanceTravelled', 'Total Distance Travelled'),
        value: ov.totalDistance,
        unit: ov.distanceUnit,
        icon: 'pi pi-compass',
        theme: 'orange',
        description: this.t('label.cumulativeTransitDistance', 'Total transit route covered')
      }
    ];
  }

  getLabel(card: SummaryCardItem): string {
    const keyMap: Record<string, string> = {
      'Total Bookings': 'label.totalBookings',
      'Active Shipments': 'label.activeShipments',
      'In Transit': 'label.inTransit',
      'Delivered': 'label.delivered'
    };
    const key = card.translationKey || keyMap[card.label] || `label.${card.label}`;
    return this.t(key, card.label);
  }

  getDescription(card: SummaryCardItem): string {
    const keyMap: Record<string, string> = {
      'All-time bookings': 'label.allTimeBookings',
      'Currently active shipments': 'label.currentlyActiveShipments',
      'Currently in transit': 'label.currentlyInTransit',
      'Successfully delivered shipments': 'label.successfullyDeliveredShipments'
    };
    const key = card.descriptionKey || keyMap[card.description] || card.description;
    return this.t(key, card.description);
  }

  goToBookings(): void {
    this.router.navigate(['/booking-request']);
  }

  goToTracking(cnNumber?: string): void {
    if (cnNumber) {
      this.router.navigate(['/visibility/booking-tracking'], { queryParams: { cnNumber } });
    } else {
      this.router.navigate(['/visibility/booking-tracking']);
    }
  }

  goToActivities(): void {
    this.router.navigate(['/visibility/booking-tracking']);
  }

  getActivityIcon(activity: string): string {
    const act = (activity || '').toLowerCase();
    if (act.includes('created')) return 'pi pi-plus-circle text-blue-500';
    if (act.includes('picked')) return 'pi pi-box text-amber-500';
    if (act.includes('transit')) return 'pi pi-send text-purple-500';
    if (act.includes('out') || act.includes('delivery')) return 'pi pi-truck text-indigo-500';
    if (act.includes('delivered')) return 'pi pi-check-circle text-green-500';
    return 'pi pi-info-circle text-slate-500';
  }
}
