import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { ButtonModule } from 'primeng/button';
import { ChartModule } from 'primeng/chart';
import { CloudData, CloudOptions } from 'angular-tag-cloud-module';
import { CallAnalyticsService } from './call-analytics.service';
import { CallAnalyticsResponse } from './call-analytics.model';

type ChartViewType = 'bar' | 'pie';
type Entry = [string, number]; // [word, frequency]

@Component({
  selector: 'app-call-analytics',
  standalone: true,
  imports: [CommonModule, ButtonModule, ChartModule], // need to import TagCloudModule to re-enable word clouds
  templateUrl: './call-analytics.component.html',
  styleUrls: ['./call-analytics.component.scss']
})
export class CallAnalyticsComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();
  private readonly TOP_WORDS_LIMIT = 20;
  private readonly TOP_BAR_WORDS = 10;
  private readonly HIGHLIGHT_COUNT = 2;
  private readonly BAR_BLUE = '#5fa8ea';
  private readonly BAR_ORANGE = '#f0973b';
  private readonly MIN_WEIGHT = 1;
  private readonly MAX_WEIGHT = 3;

  isLoading = false;
  errorMessage: string | null = null;
  analyticsData: CallAnalyticsResponse | null = null;

  // Per-panel bar/pie toggle
  negativeChartView: ChartViewType = 'bar';
  positiveChartView: ChartViewType = 'bar';

  negativeBarData: any;
  positiveBarData: any;
  negativePieData: any;
  positivePieData: any;
  barOptions: any;
  pieOptions: any;

  // ----- Word cloud state (kept for when the cloud-row markup is re-enabled) -----
  positiveCloudData: CloudData[] = [];
  negativeCloudData: CloudData[] = [];
  combinedCloudData: CloudData[] = [];

  cloudOptions: CloudOptions = {
    width: 1,
    height: 230,
    overflow: false,
    zoomOnHover: { scale: 1.12, transitionTime: 0.2, delay: 0 },
    randomizeAngle: true
  };

  private readonly NEGATIVE_SHADES = ['#7a1e1a', '#b91c1c', '#dc6b63'];
  private readonly POSITIVE_SHADES = ['#14532d', '#15803d', '#4ade80'];
  private readonly COMBINED_SHADES = ['#0f2f5c', '#1d4ed8', '#60a5fa'];

  constructor(private readonly callAnalyticsService: CallAnalyticsService) { }

  ngOnInit(): void {
    this.loadCallAnalytics();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCallAnalytics(): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.callAnalyticsService.getCallAnalytics()
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.isLoading = false))
      )
      .subscribe({
        next: (response: any) => {
          const data: CallAnalyticsResponse = response?.data || response || { positive: {}, negative: {} };
          this.handleResponse({
            positive: data?.positive || {},
            negative: data?.negative || {}
          });
        },
        error: (err) => {
          this.errorMessage = 'Failed to load call analytics. Please try again.';
          console.error('CallAnalytics API Error:', err);
        }
      });
  }

  private handleResponse(response: CallAnalyticsResponse): void {
    this.analyticsData = response;
    this.buildTopWordCharts(response);
    this.buildWordClouds(response);
  }

  /** Builds bar + pie datasets for both panels, top-2 highest-frequency bars lit orange. */
  private buildTopWordCharts(response: CallAnalyticsResponse): void {
    const negativeTop = this.topEntries(response.negative, this.TOP_BAR_WORDS);
    const positiveTop = this.topEntries(response.positive, this.TOP_BAR_WORDS);

    this.negativeBarData = this.toBarChartData(negativeTop);
    this.positiveBarData = this.toBarChartData(positiveTop);

    const negativePieColors = ['#ef4444', '#f97316', '#f59e0b', '#ec4899', '#dc2626', '#ea580c', '#d97706', '#db2777', '#b91c1c', '#c2410c'];
    const positivePieColors = ['#22c55e', '#10b981', '#06b6d4', '#3b82f6', '#16a34a', '#059669', '#0891b2', '#2563eb', '#15803d', '#047857'];

    this.negativePieData = this.toPieChartData(negativeTop, negativePieColors);
    this.positivePieData = this.toPieChartData(positiveTop, positivePieColors);

    this.barOptions = {
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: {
          ticks: { color: '#475569', maxRotation: 45, minRotation: 45 },
          grid: { display: false }
        },
        y: {
          beginAtZero: true,
          ticks: { color: '#475569' },
          grid: { color: 'rgba(0, 0, 0, 0.06)' }
        }
      }
    };

    this.pieOptions = {
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'right',
          labels: {
            color: '#334155',
            boxWidth: 12,
            font: { size: 10 }
          }
        }
      }
    };
  }

  /** Top N [word, frequency] entries from a sentiment dictionary, sorted descending. */
  private topEntries(dict: Record<string, number>, limit: number): Entry[] {
    if (!dict || typeof dict !== 'object') return [];
    return Object.entries(dict)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);
  }

  private toBarChartData(entries: Entry[]) {
    const highlightThreshold = [...entries]
      .sort((a, b) => b[1] - a[1])[this.HIGHLIGHT_COUNT - 1]?.[1] ?? Infinity;

    return {
      labels: entries.map(([word]) => word),
      datasets: [
        {
          data: entries.map(([, freq]) => freq),
          backgroundColor: entries.map(([, freq]) =>
            freq >= highlightThreshold ? this.BAR_ORANGE : this.BAR_BLUE
          ),
          borderRadius: 3,
          barThickness: 26
        }
      ]
    };
  }

  private toPieChartData(entries: Entry[], colors: string[]) {
    return {
      labels: entries.map(([word]) => word),
      datasets: [
        {
          data: entries.map(([, freq]) => freq),
          backgroundColor: colors.slice(0, entries.length),
          borderWidth: 1,
          borderColor: '#ffffff'
        }
      ]
    };
  }

  private buildWordClouds(response: CallAnalyticsResponse): void {
    const negative = this.topEntries(response.negative, this.TOP_WORDS_LIMIT);
    const positive = this.topEntries(response.positive, this.TOP_WORDS_LIMIT);

    const combined = [...negative, ...positive]
      .sort((a, b) => b[1] - a[1])
      .slice(0, this.TOP_WORDS_LIMIT);

    this.negativeCloudData = this.toCloudData(negative, this.NEGATIVE_SHADES);
    this.positiveCloudData = this.toCloudData(positive, this.POSITIVE_SHADES);
    this.combinedCloudData = this.toCloudData(combined, this.COMBINED_SHADES);
  }

  private toCloudData(entries: Entry[], shades: string[]): CloudData[] {
    const sorted = [...entries].sort((a, b) => b[1] - a[1]);
    const third = Math.ceil(sorted.length / 3);

    const frequencies = entries.map(([, freq]) => freq);
    const minFreq = Math.min(...frequencies);
    const maxFreq = Math.max(...frequencies);

    return entries.map(([word, freq]) => {
      const rank = sorted.findIndex(([w]) => w === word);
      const shadeIndex = rank < third ? 0 : rank < third * 2 ? 1 : 2;

      return {
        text: word,
        weight: this.normalizeWeight(freq, minFreq, maxFreq),
        color: shades[shadeIndex]
      };
    });
  }

  private normalizeWeight(frequency: number, min: number, max: number): number {
    if (max === min) return (this.MIN_WEIGHT + this.MAX_WEIGHT) / 2;
    const ratio = (frequency - min) / (max - min);
    return this.MIN_WEIGHT + ratio * (this.MAX_WEIGHT - this.MIN_WEIGHT);
  }
}