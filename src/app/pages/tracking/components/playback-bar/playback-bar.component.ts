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
import { DropdownModule } from 'primeng/dropdown';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { PlaybackSession, TrackPoint, PlaybackSpeed } from '@/pages/tracking/tracking.model';

@Component({
  selector: 'app-playback-bar',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, SliderModule, CalendarModule,
    DropdownModule, TooltipModule, TagModule
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './playback-bar.component.html',
  styleUrls: ['./playback-bar.component.scss']
})
export class PlaybackBarComponent implements OnChanges {
  @Input() session: PlaybackSession | null = null;
  @Input() isPlaying = false;
  @Input() progress = 0;
  @Input() speed: PlaybackSpeed = 1;
  @Input() currentPoint: TrackPoint | null = null;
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

  readonly speedOptions: { label: string; value: PlaybackSpeed }[] = [
    { label: '1×', value: 1 },
    { label: '2×', value: 2 },
    { label: '5×', value: 5 },
    { label: '10×', value: 10 }
  ];

  ngOnChanges(): void {
    if (this.dateRange?.length) {
      this.localDateRange = [...this.dateRange];
    }
    this.sliderValue = this.progress;
  }

  onPlayPause(): void {
    if (!this.session) {
      this.playClicked.emit();
      return;
    }
    if (this.isPlaying) {
      this.pauseClicked.emit();
    } else {
      this.progress > 0 ? this.resumeClicked.emit() : this.playClicked.emit();
    }
  }

  onStop(): void { this.stopClicked.emit(); }

  onSliderChange(value: number): void { this.seeked.emit(value); }

  onSpeedChange(speed: PlaybackSpeed): void { this.speedChanged.emit(speed); }

  onLoad(): void {
    if (this.localDateRange?.[0] && this.localDateRange?.[1]) {
      this.dateRangeChanged.emit(this.localDateRange);
      this.loadClicked.emit();
    }
  }

  onClose(): void { this.closed.emit(); }

  getCurrentTimestamp(): string {
    if (!this.currentPoint) return '--:--';
    return new Date(this.currentPoint.timestamp).toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }

  getCurrentSpeed(): string {
    return this.currentPoint ? `${this.currentPoint.speed} km/h` : '-- km/h';
  }

  getEventSeverity(): 'success' | 'warn' | 'danger' | 'secondary' {
    switch (this.currentPoint?.eventType) {
      case 'running': return 'success';
      case 'idle': return 'warn';
      case 'stopped': return 'danger';
      default: return 'secondary';
    }
  }

  formatDateRange(): string {
    if (!this.dateRange?.length) return '';
    const fmt = (d: Date) => d?.toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
    return `${fmt(this.dateRange[0])} – ${fmt(this.dateRange[1] ?? this.dateRange[0])}`;
  }
}
