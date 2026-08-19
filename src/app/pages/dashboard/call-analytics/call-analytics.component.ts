import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { of, Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { ButtonModule } from 'primeng/button';
import { ChartModule } from 'primeng/chart';
import { CloudData, CloudOptions } from 'angular-tag-cloud-module';
import { CallAnalyticsService } from './call-analytics.service';
import { CallAnalyticsResponse, MOCK_CALL_ANALYTICS_RESPONSE, WordItem } from './call-analytics.model';

type ChartViewType = 'bar' | 'pie';

@Component({
  selector: 'app-call-analytics',
  standalone: true,
  imports: [CommonModule, ButtonModule, ChartModule], // need to import tagCloudComponent for use cloud words
  templateUrl: './call-analytics.component.html',
  styleUrls: ['./call-analytics.component.scss']
})
export class CallAnalyticsComponent implements OnInit, OnDestroy {
  private readonly USE_MOCK_DATA = true;

  private readonly destroy$ = new Subject<void>();
  private readonly TOP_WORDS_LIMIT = 20;

  isLoading = false;
  errorMessage: string | null = null;
  analyticsData: CallAnalyticsResponse | null = null;

  // ----- Chart state -----
  chartView: ChartViewType = 'bar';
  chartData: any;
  chartOptions: any;

  // Top-word bar & pie charts (dashboard header charts)
  negativeChartView: ChartViewType = 'bar';
  positiveChartView: ChartViewType = 'bar';

  negativeBarData: any;
  positiveBarData: any;
  negativePieData: any;
  positivePieData: any;
  barOptions: any;
  pieOptions: any;

  private readonly TOP_BAR_WORDS = 10;
  private readonly HIGHLIGHT_COUNT = 2;
  private readonly BAR_BLUE = '#5fa8ea';
  private readonly BAR_ORANGE = '#f0973b';

  // ----- Word cloud state -----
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

  // Word-cloud color ramps (dark = highest frequency, light = lowest)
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

    // Same subscribe logic works for both mock and real API —
    // this is the ONLY line that changes when you move to production.
    const source$ = this.USE_MOCK_DATA
      ? of(MOCK_CALL_ANALYTICS_RESPONSE)
      : this.callAnalyticsService.getCallAnalytics();

    source$
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.isLoading = false))
      )
      .subscribe({
        next: (response) => this.handleResponse(response),
        error: (err) => {
          this.errorMessage = 'Failed to load call analytics. Please try again.';
          console.error('CallAnalytics API Error:', err);
        }
      });
  }

  onChartViewChange(view: ChartViewType): void {
    if (this.chartView === view) return;
    this.chartView = view;
    this.buildChartData();
  }

  private handleResponse(response: CallAnalyticsResponse): void {
    this.analyticsData = response;
    this.buildChartData();
    this.buildTopWordBarCharts(response.words);
    this.buildWordClouds(response.words);
  }

  private buildChartData(): void {
    if (!this.analyticsData) return;
    const { positiveFrequency, negativeFrequency } = this.analyticsData.summary;

    this.chartData = {
      labels: ['Positive', 'Negative'],
      datasets: [
        {
          label: 'Frequency',
          data: [positiveFrequency, negativeFrequency],
          backgroundColor: ['#22c55e', '#ef4444'],
          hoverBackgroundColor: ['#16a34a', '#dc2626'],
          borderWidth: 0
        }
      ]
    };

    this.chartOptions = {
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: this.chartView === 'pie',
          position: 'bottom'
        }
      },
      scales:
        this.chartView === 'bar'
          ? {
            x: { grid: { display: false } },
            y: { beginAtZero: true }
          }
          : undefined
    };
  }

  /** "Top Negative Words" / "Top Positive Words" bar & pie charts, top-2 by frequency lit orange in bar mode. */
  private buildTopWordBarCharts(words: WordItem[]): void {
    const negativeTop = this.topWordsBySentiment(words, 'negative');
    const positiveTop = this.topWordsBySentiment(words, 'positive');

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

  private topWordsBySentiment(words: WordItem[], sentiment: 'positive' | 'negative'): WordItem[] {
    return words
      .filter((w) => w.sentiment === sentiment)
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, this.TOP_BAR_WORDS);
  }

  private toBarChartData(words: WordItem[]) {
    // Highlight the N highest-frequency bars in orange, rest in blue.
    const highlightThreshold = [...words]
      .sort((a, b) => b.frequency - a.frequency)[this.HIGHLIGHT_COUNT - 1]?.frequency ?? Infinity;

    return {
      labels: words.map((w) => w.word),
      datasets: [
        {
          data: words.map((w) => w.frequency),
          backgroundColor: words.map((w) =>
            w.frequency >= highlightThreshold ? this.BAR_ORANGE : this.BAR_BLUE
          ),
          borderRadius: 3,
          barThickness: 26
        }
      ]
    };
  }

  private toPieChartData(words: WordItem[], colors: string[]) {
    return {
      labels: words.map((w) => w.word),
      datasets: [
        {
          data: words.map((w) => w.frequency),
          backgroundColor: colors.slice(0, words.length),
          borderWidth: 1,
          borderColor: '#ffffff'
        }
      ]
    };
  }

  private buildWordClouds(words: WordItem[]): void {
    const byFrequencyDesc = (a: WordItem, b: WordItem) => b.frequency - a.frequency;

    const positive = words
      .filter((w) => w.sentiment === 'positive')
      .sort(byFrequencyDesc)
      .slice(0, this.TOP_WORDS_LIMIT);

    const negative = words
      .filter((w) => w.sentiment === 'negative')
      .sort(byFrequencyDesc)
      .slice(0, this.TOP_WORDS_LIMIT);

    const combined = [...words].sort(byFrequencyDesc).slice(0, this.TOP_WORDS_LIMIT);

    this.negativeCloudData = this.toCloudData(negative, this.NEGATIVE_SHADES);
    this.positiveCloudData = this.toCloudData(positive, this.POSITIVE_SHADES);
    this.combinedCloudData = this.toCloudData(combined, this.COMBINED_SHADES);
  }


  private readonly MIN_WEIGHT = 1;
  private readonly MAX_WEIGHT = 3;

  private toCloudData(words: WordItem[], shades: string[]): CloudData[] {
    const sorted = [...words].sort((a, b) => b.frequency - a.frequency);
    const third = Math.ceil(sorted.length / 3);

    const frequencies = words.map((w) => w.frequency);
    const minFreq = Math.min(...frequencies);
    const maxFreq = Math.max(...frequencies);

    return words.map((w) => {
      const rank = sorted.findIndex((s) => s.word === w.word);
      const shadeIndex = rank < third ? 0 : rank < third * 2 ? 1 : 2;

      return {
        text: w.word,
        weight: this.normalizeWeight(w.frequency, minFreq, maxFreq),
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