import { Component, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { ChartModule } from 'primeng/chart';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ProgressBarModule } from 'primeng/progressbar';
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule } from 'primeng/tooltip';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TranslationService } from '@/core/i18n/translation.service';
import {
  CallAnalyticsData,
  CallAnalyticsFilterPayload,
  CallAnalyticsService,
  PeakHourItem,
  SentimentItem,
  ServiceWiseItem
} from './call-analytics.service';

interface MetricCard {
  titleKey: string;
  defaultTitle: string;
  value: string | number;
  icon: string;
  accentClass: string;
}

@Component({
  selector: 'app-call-analytics',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    CardModule,
    ButtonModule,
    ChartModule,
    TableModule,
    TagModule,
    ProgressBarModule,
    SkeletonModule,
    TooltipModule,
    DatePickerModule,
    SelectButtonModule
  ],
  templateUrl: './call-analytics.component.html',
  styleUrl: './call-analytics.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class CallAnalyticsComponent implements OnInit {
  private readonly callAnalyticsService = inject(CallAnalyticsService);
  private readonly fb = inject(FormBuilder);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  isLoading = true;
  dashboardData: CallAnalyticsData | null = null;

  filterForm: FormGroup = this.fb.group({
    preset: ['last_week'],
    dateFrom: [null],
    dateTo: [null]
  });

  // Toggle for Service-wise Call Analytics ('calls' | 'duration' - Default 'calls')
  serviceMetricView: 'calls' | 'duration' = 'calls';

  // Toggle for Peak Hours ('calls' | 'duration' - Default 'calls')
  peakMetricView: 'calls' | 'duration' = 'calls';

  presetOptions = [
    { label: 'Yesterday', value: 'yesterday' },
    { label: 'Last Week', value: 'last_week' },
    { label: 'Last Month', value: 'last_month' },
    { label: 'Custom', value: 'custom' }
  ];

  summaryCards: MetricCard[] = [];
  peakHours: (PeakHourItem & { amPmRange: string; formattedDuration: string; estHours: number })[] = [];
  sentiments: SentimentItem[] = [];
  maxPeakCalls = 1;

  // Chart configurations & plugins
  serviceChartData: any;
  serviceChartOptions: any;

  callTypeChartData: any;
  callTypeChartOptions: any;

  peakChartData: any;
  peakChartOptions: any;

  sentimentChartData: any;
  sentimentChartOptions: any;

  // Inline Chart.js plugin to draw values on top of bars
  barTopLabelsPlugin = {
    id: 'barTopLabelsPlugin',
    afterDatasetsDraw: (chart: any) => {
      const { ctx } = chart;
      chart.data.datasets.forEach((dataset: any, i: number) => {
        const meta = chart.getDatasetMeta(i);
        if (!meta.hidden) {
          meta.data.forEach((bar: any, index: number) => {
            const val = dataset.data[index];
            if (val !== null && val !== undefined) {
              ctx.save();
              ctx.fillStyle = '#334155';
              ctx.font = '600 9px Inter, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'bottom';
              const textVal = dataset.label?.includes('Duration') ? `${val}h` : `${val}`;
              ctx.fillText(textVal, bar.x, bar.y - 2);
              ctx.restore();
            }
          });
        }
      });
    }
  };

  chartPlugins = [this.barTopLabelsPlugin];

  get inboundItem(): any {
    return this.dashboardData?.callType?.find((c) => c.type === 'INBOUND');
  }

  get outboundItem(): any {
    return this.dashboardData?.callType?.find((c) => c.type === 'OUTBOUND');
  }

  get manualItem(): any {
    return this.dashboardData?.callType?.find((c) => c.type === 'MANUAL');
  }

  ngOnInit(): void {
    this.initDefaultDatesForPreset('last_week');
    this.loadDashboardData();

    this.filterForm.get('preset')?.valueChanges.subscribe((val) => {
      this.initDefaultDatesForPreset(val);
      this.loadDashboardData();
    });
  }

  initDefaultDatesForPreset(preset: string): void {
    const today = new Date();
    let from: Date | null = null;
    let to: Date | null = null;

    if (preset === 'yesterday') {
      from = new Date(today);
      from.setDate(today.getDate() - 1);
      to = new Date(from);
    } else if (preset === 'last_week') {
      to = new Date(today);
      from = new Date(today);
      from.setDate(today.getDate() - 7);
    } else if (preset === 'last_month') {
      to = new Date(today);
      from = new Date(today);
      from.setMonth(today.getMonth() - 1);
    }

    if (preset !== 'custom') {
      this.filterForm.patchValue({ dateFrom: from, dateTo: to }, { emitEvent: false });
    }
  }

  loadDashboardData(): void {
    this.isLoading = true;
    const formVal = this.filterForm.value;

    let fromDate = formVal.dateFrom;
    let toDate = formVal.dateTo;

    // Guarantee non-null valid fallback dates (last 7 days if null)
    if (!fromDate || !toDate) {
      const today = new Date();
      toDate = toDate || today;
      fromDate = fromDate || new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    const payload: CallAnalyticsFilterPayload = {
      startDate: `${this.formatDate(fromDate)} 00:00:00`,
      endDate: `${this.formatDate(toDate)} 23:59:59`
    };

    this.callAnalyticsService.getCallAnalytics(payload).subscribe({
      next: (data) => {
        this.dashboardData = data;
        this.processDashboardData(data);
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  applyCustomFilter(): void {
    this.loadDashboardData();
  }

  onServiceViewChange(view: 'calls' | 'duration'): void {
    this.serviceMetricView = view;
    if (this.dashboardData) {
      this.setupServiceChart(this.dashboardData.serviceWise);
    }
  }

  onPeakViewChange(view: 'calls' | 'duration'): void {
    this.peakMetricView = view;
    if (this.peakHours && this.peakHours.length > 0) {
      this.setupPeakChart(this.peakHours);
    }
  }

  private processDashboardData(data: CallAnalyticsData): void {
    const inboundItem = data.callType?.find((c) => c.type === 'INBOUND');

    // 1. 4 Metric Cards ("Avg Duration")
    this.summaryCards = [
      {
        titleKey: 'callAnalytics.totalCalls',
        defaultTitle: 'Total Calls',
        value: data.summary.totalCalls.toLocaleString(),
        icon: 'pi pi-list',
        accentClass: 'accent-purple'
      },
      {
        titleKey: 'callAnalytics.totalDuration',
        defaultTitle: 'Total Call Duration',
        value: data.summary.totalDurationFormatted,
        icon: 'pi pi-chart-line',
        accentClass: 'accent-blue'
      },
      {
        titleKey: 'callAnalytics.inboundCalls',
        defaultTitle: 'Inbound Calls',
        value: inboundItem ? `${inboundItem.callCount}` : '0',
        icon: 'pi pi-exclamation-circle',
        accentClass: 'accent-red'
      },
      {
        titleKey: 'callAnalytics.avgDuration',
        defaultTitle: 'Avg Duration',
        value: data.summary.averageCallDurationFormatted,
        icon: 'pi pi-bolt',
        accentClass: 'accent-orange'
      }
    ];

    // 2. Peak Hours
    this.peakHours = (data.peakHours || []).map((p) => {
      const amPmRange = this.convert24HrRangeToAmPm(p.hourRange);
      const estSeconds = p.callCount * data.summary.averageCallDurationSeconds;
      const estHours = Number((estSeconds / 3600).toFixed(1));
      const formattedDuration = this.formatSeconds(estSeconds);
      return {
        ...p,
        amPmRange,
        formattedDuration,
        estHours
      };
    });

    this.maxPeakCalls = Math.max(...this.peakHours.map((h) => h.callCount), 1);
    this.setupPeakChart(this.peakHours);

    // 3. Service-wise Chart Setup
    this.setupServiceChart(data.serviceWise);

    // 4. Call Type Distribution Setup (INBOUND, OUTBOUND, MANUAL)
    this.setupCallTypeChart(data.callType);

    // 5. Sentiment Analysis Chart Setup (Top 3 Sentiments)
    this.sentiments = data.sentiments || [];
    this.setupSentimentChart(this.sentiments);
  }

  private setupServiceChart(services: ServiceWiseItem[]): void {
    const labels = services.map((s) => s.serviceName);
    const callCounts = services.map((s) => s.callCount);
    const durationHours = services.map((s) => Number((s.totalDurationSeconds / 3600).toFixed(2)));

    const datasets: any[] = [];

    if (this.serviceMetricView === 'calls') {
      datasets.push({
        label: 'Calls Count',
        data: callCounts,
        backgroundColor: '#2563eb',
        hoverBackgroundColor: '#1d4ed8',
        borderRadius: 4,
        barThickness: 26
      });
    } else {
      datasets.push({
        label: 'Duration (Hours)',
        data: durationHours,
        backgroundColor: '#10b981',
        hoverBackgroundColor: '#059669',
        borderRadius: 4,
        barThickness: 26
      });
    }

    this.serviceChartData = {
      labels: labels,
      datasets: datasets
    };

    this.serviceChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: { top: 18, bottom: 0 }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          titleFont: { size: 11, weight: '700' },
          bodyFont: { size: 10 },
          padding: 6,
          cornerRadius: 4,
          callbacks: {
            label: (ctx: any) => {
              const item = services[ctx.dataIndex];
              if (this.serviceMetricView === 'calls') {
                return ` Calls: ${item.callCount} (${item.percentageOfCalls}%)`;
              } else {
                return ` Total Duration: ${item.totalDurationFormatted}`;
              }
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 9, weight: '600' } }
        },
        y: {
          grid: { color: 'rgba(226, 232, 240, 0.7)' },
          ticks: { precision: 0, font: { size: 9 } }
        }
      }
    };
  }

  private setupCallTypeChart(callTypes: any[]): void {
    const labels = callTypes.map((c) => c.type);
    const dataCounts = callTypes.map((c) => c.callCount);

    this.callTypeChartData = {
      labels: labels,
      datasets: [
        {
          data: dataCounts,
          backgroundColor: ['#16a34a', '#ea580c', '#8b5cf6'],
          borderWidth: 2,
          borderColor: '#ffffff'
        }
      ]
    };

    this.callTypeChartOptions = {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 1,
      cutout: '70%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          titleFont: { size: 11, weight: '700' },
          bodyFont: { size: 10 },
          padding: 8,
          cornerRadius: 4,
          callbacks: {
            label: (ctx: any) => {
              const count = ctx.parsed;
              const total = dataCounts.reduce((a: number, b: number) => a + b, 0);
              const pct = total ? ((count / total) * 100).toFixed(1) : '0';
              return ` ${ctx.label}: ${count} (${pct}%)`;
            }
          }
        }
      }
    };
  }

  private setupPeakChart(peakHours: any[]): void {
    const labels = peakHours.map((p) => p.amPmRange);
    const counts = peakHours.map((p) => p.callCount);
    const durations = peakHours.map((p) => p.estHours);

    const datasets: any[] = [];

    if (this.peakMetricView === 'calls') {
      datasets.push({
        label: 'Calls Count',
        data: counts,
        backgroundColor: '#00897b',
        hoverBackgroundColor: '#00695c',
        borderRadius: 4,
        barThickness: 26
      });
    } else {
      datasets.push({
        label: 'Duration (Hours)',
        data: durations,
        backgroundColor: '#0284c7',
        hoverBackgroundColor: '#0369a1',
        borderRadius: 4,
        barThickness: 26
      });
    }

    this.peakChartData = {
      labels: labels,
      datasets: datasets
    };

    this.peakChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: { top: 18, bottom: 0 }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          padding: 6,
          callbacks: {
            label: (ctx: any) => {
              const item = peakHours[ctx.dataIndex];
              if (this.peakMetricView === 'calls') {
                return ` Calls: ${item.callCount} (${item.percentage}%)`;
              } else {
                return ` Est. Duration: ${item.formattedDuration} (${item.estHours}h)`;
              }
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 9, weight: '600' } }
        },
        y: {
          grid: { color: 'rgba(226, 232, 240, 0.7)' },
          ticks: { precision: 0, font: { size: 9 } }
        }
      }
    };
  }

  private setupSentimentChart(sentiments: SentimentItem[]): void {
    const labels = sentiments.map((s) => s.sentiment);
    const counts = sentiments.map((s) => s.callCount);
    const colors = sentiments.map((s) => s.color || '#3b82f6');

    this.sentimentChartData = {
      labels: labels,
      datasets: [
        {
          label: 'Calls',
          data: counts,
          backgroundColor: colors,
          borderRadius: 4,
          barThickness: 24
        }
      ]
    };

    this.sentimentChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: { top: 18, bottom: 0 }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          titleFont: { size: 11, weight: '700' },
          bodyFont: { size: 10 },
          padding: 6,
          callbacks: {
            label: (ctx: any) => {
              const item = sentiments[ctx.dataIndex];
              return ` ${item.sentiment}: ${item.callCount} calls (${item.percentage}%)`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 9, weight: '600' } }
        },
        y: {
          grid: { color: 'rgba(226, 232, 240, 0.7)' },
          ticks: { precision: 0, font: { size: 9 } }
        }
      }
    };
  }

  convert24HrRangeToAmPm(rangeStr: string): string {
    if (!rangeStr) return rangeStr;
    const parts = rangeStr.split('-');
    if (parts.length !== 2) return rangeStr;
    const start = parseInt(parts[0], 10);
    const end = parseInt(parts[1], 10);
    if (isNaN(start) || isNaN(end)) return rangeStr;

    const formatHour = (h: number): string => {
      const period = h >= 12 && h < 24 ? 'PM' : 'AM';
      let displayHour = h % 12;
      if (displayHour === 0) displayHour = 12;
      return `${displayHour} ${period}`;
    };

    return `${formatHour(start)}-${formatHour(end)}`;
  }

  formatSeconds(seconds: number): string {
    if (!seconds || isNaN(seconds)) return '0s';
    const totalSec = Math.round(seconds);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    if (m > 0) {
      return `${m}m ${s}s`;
    }
    return `${s}s`;
  }

  private formatDate(dateStr: any): string {
    const d = new Date(dateStr);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
