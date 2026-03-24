// src/app/pages/tracking/components/playback-bar/playback-bar.component.ts

import {
  Component, Input, Output, EventEmitter,
  ChangeDetectionStrategy, OnChanges
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { SliderModule } from 'primeng/slider';
import { CalendarModule } from 'primeng/calendar';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { PlaybackSession, PlaybackProgress, PlaybackSpeed } from '@/pages/tracking/tracking.model';

@Component({
  selector: 'app-playback-bar',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, SliderModule, CalendarModule,
    TooltipModule, TagModule
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './playback-bar.component.html',
  styleUrls: ['./playback-bar.component.scss']
})
export class PlaybackBarComponent implements OnChanges {
  @Input() session: PlaybackSession | null = null;
  @Input() isPlaying = false;
  @Input() progressData: PlaybackProgress | null = null;
  @Input() speed: PlaybackSpeed = 1;
  @Input() dateRange: Date[] = [];

  @Output() playClicked = new EventEmitter<void>();
  @Output() pauseClicked = new EventEmitter<void>();
  @Output() resumeClicked = new EventEmitter<void>();
  @Output() stopClicked = new EventEmitter<void>();
  @Output() seeked = new EventEmitter<number>();
  @Output() speedChanged = new EventEmitter<PlaybackSpeed>();
  @Output() dateRangeChanged = new EventEmitter<Date[]>();
  @Output() loadClicked = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  localDateRange: Date[] = [];
  sliderValue = 0;
  today = new Date();

  // Time pickers (hours for start/end within date range)
  startTime = '00:00';
  endTime = '23:59';

  readonly speedOptions: { label: string; value: PlaybackSpeed }[] = [
    { label: '1×', value: 1 },
    { label: '2×', value: 2 },
    { label: '5×', value: 5 },
    { label: '10×', value: 10 }
  ];

  ngOnChanges(): void {
    if (this.dateRange?.length) {
      this.localDateRange = [...this.dateRange];
      // Extract time if dates have time component
      if (this.dateRange[0]) {
        const s = this.dateRange[0];
        this.startTime = `${this.pad(s.getHours())}:${this.pad(s.getMinutes())}`;
      }
      if (this.dateRange[1]) {
        const e = this.dateRange[1];
        this.endTime = `${this.pad(e.getHours())}:${this.pad(e.getMinutes())}`;
      }
    }
    this.sliderValue = this.progressData?.progress ?? 0;
  }

  private pad(n: number): string { return n.toString().padStart(2, '0'); }

  onPlayPause(): void {
    if (!this.session) { this.playClicked.emit(); return; }
    if (this.isPlaying) {
      this.pauseClicked.emit();
    } else {
      (this.progressData?.progress ?? 0) > 0 ? this.resumeClicked.emit() : this.playClicked.emit();
    }
  }

  onStop(): void { this.stopClicked.emit(); }

  onSliderChange(value: number): void { this.seeked.emit(value); }

  onSpeedChange(speed: PlaybackSpeed): void { this.speedChanged.emit(speed); }

  onLoad(): void {
    const [s, e] = this.localDateRange;
    if (!s) return;

    // Apply time to dates
    const startDate = new Date(s);
    const [sh, sm] = this.startTime.split(':').map(Number);
    startDate.setHours(sh ?? 0, sm ?? 0, 0, 0);

    const endDate = e ? new Date(e) : new Date(s);
    const [eh, em] = this.endTime.split(':').map(Number);
    endDate.setHours(eh ?? 23, em ?? 59, 59, 999);

    this.dateRangeChanged.emit([startDate, endDate]);
    this.loadClicked.emit();
  }

  onClose(): void { this.closed.emit(); }

  // ── Display helpers ────────────────────────────────────────────────────────

  get progress(): number { return this.progressData?.progress ?? 0; }
  get coveredKm(): number { return this.progressData?.coveredKm ?? 0; }
  get remainingKm(): number { return this.progressData?.remainingKm ?? 0; }
  get totalKm(): number { return this.progressData?.totalKm ?? this.session?.totalDistance ?? 0; }

  getCurrentTimestamp(): string {
    if (!this.progressData?.point) return '--:--';
    return new Date(this.progressData.point.timestamp).toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }

  getCurrentSpeed(): string {
    return this.progressData?.point ? `${this.progressData.point.speed} km/h` : '-- km/h';
  }

  getEventSeverity(): 'success' | 'warn' | 'danger' | 'secondary' {
    switch (this.progressData?.point?.eventType) {
      case 'running': return 'success';
      case 'idle':    return 'warn';
      case 'stopped': return 'danger';
      default:        return 'secondary';
    }
  }

  formatDateRange(): string {
    const [s, e] = this.localDateRange;
    if (!s) return '';
    const fmt = (d: Date) => d?.toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
    const startStr = `${fmt(s)} ${this.startTime}`;
    const endStr = e ? `${fmt(e)} ${this.endTime}` : '';
    return endStr ? `${startStr} – ${endStr}` : startStr;
  }

  getStartLabel(): string {
    return this.localDateRange[0]
      ? `${this.localDateRange[0].toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} ${this.startTime}`
      : '00:00';
  }

  getEndLabel(): string {
    const e = this.localDateRange[1] ?? this.localDateRange[0];
    return e
      ? `${e.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} ${this.endTime}`
      : '23:59';
  }
}