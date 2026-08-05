import {
  Component,
  Input,
  Output,
  EventEmitter,
  ChangeDetectionStrategy,
  inject,
  signal,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { TranslationService } from '@/core/i18n/translation.service';

export interface RouteSegmentOperationEvent {
  id?: string;
  tripId?: string;
  routeSegmentId?: string;
  eventType?: string | null;
  cnNumber?: string | null;
  podStatus?: string | null;
  eventDateTime?: string | null;
  qty?: number | null;
  remarks?: string | null;
  clientId?: number | null;
  companyId?: string | null;
  createdBy?: string | null;
  createdById?: string | null;
  createdByRole?: string | null;
  createdAt?: string | null;
}

export interface RouteSegment {
  id?: string;
  tripId?: string;
  sequence?: number | null;
  location?: string | null;
  branchId?: string | null;
  lat?: number | null;
  lng?: number | null;
  pickupWeight?: number | null;
  deliveryWeight?: number | null;
  balanceWeight?: number | null;
  distance?: number | string | null;
  duration?: number | string | null;
  loadCns?: string[] | null;
  unloadCns?: string[] | null;
  loadStartAt?: string | null;
  loadEndAt?: string | null;
  unloadStartAt?: string | null;
  unloadEndAt?: string | null;
  vehicleArrivedAt?: string | null;
  vehicleDepartedAt?: string | null;
  lastEventType?: string | null;
  lastEventAt?: string | null;
  remarks?: string | null;
  operationEvents?: RouteSegmentOperationEvent[] | null;
}

@Component({
  selector: 'app-trip-execution-status-dialog',
  standalone: true,
  imports: [
    CommonModule,
    DialogModule,
    TableModule,
    ButtonModule,
    TagModule,
    TooltipModule,
  ],
  templateUrl: './trip-execution-status-dialog.component.html',
  styleUrl: './trip-execution-status-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TripExecutionStatusDialogComponent implements OnChanges {
  private translationService = inject(TranslationService);

  @Input() visible = false;
  @Input() routeSegments: RouteSegment[] = [];
  @Input() tripNumber?: string | null = '';

  @Output() visibleChange = new EventEmitter<boolean>();

  sortedRouteSegments = signal<RouteSegment[]>([]);
  selectedOperationEvents = signal<RouteSegmentOperationEvent[]>([]);
  showEventsDialog = signal<boolean>(false);
  selectedSegmentLocation = signal<string>('');

  get dialogHeader(): string {
    const title = this.t('label.tripExecutionStatus', 'Trip Execution Status');
    return this.tripNumber ? `${title} - ${this.tripNumber}` : title;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['routeSegments']) {
      const segments = this.routeSegments ? [...this.routeSegments] : [];
      segments.sort((a, b) => (Number(a.sequence) || 0) - (Number(b.sequence) || 0));
      this.sortedRouteSegments.set(segments);
    }
  }

  t(key: string, fallback?: string): string {
    return this.translationService.translate(key, fallback);
  }

  onDialogVisibleChange(isVisible: boolean): void {
    this.visible = isVisible;
    this.visibleChange.emit(isVisible);
  }

  onHide(): void {
    this.visible = false;
    this.visibleChange.emit(false);
  }

  viewOperationEvents(segment: RouteSegment): void {
    this.selectedOperationEvents.set(segment.operationEvents || []);
    this.selectedSegmentLocation.set(segment.location || '');
    this.showEventsDialog.set(true);
  }

  onEventsDialogVisibleChange(isVisible: boolean): void {
    this.showEventsDialog.set(isVisible);
  }

  closeEventsDialog(): void {
    this.showEventsDialog.set(false);
  }

  formatCns(cns: string[] | null | undefined): string {
    if (!cns || !cns.length) {
      return '-';
    }
    return cns.join(', ');
  }

  formatDateTimeDisplay(value: string | null | undefined): string {
    if (!value) return '-';
    const dateObj = new Date(value);
    if (isNaN(dateObj.getTime())) return value;

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = String(dateObj.getDate()).padStart(2, '0');
    const month = months[dateObj.getMonth()];
    const year = String(dateObj.getFullYear()).slice(-2);

    let hours = dateObj.getHours();
    const minutes = String(dateObj.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const hoursStr = String(hours).padStart(2, '0');

    return `${day}-${month}-${year} ${hoursStr}:${minutes} ${ampm}`;
  }

  getEventTypeSeverity(eventType: string | null | undefined): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    if (!eventType) return 'secondary';
    const upper = eventType.toUpperCase();
    if (upper.includes('ARRIVE') || upper.includes('DELIVERY') || upper.includes('COMPLETE')) return 'success';
    if (upper.includes('DEPART') || upper.includes('START') || upper.includes('LOAD')) return 'info';
    if (upper.includes('UNLOAD') || upper.includes('PENDING')) return 'warn';
    if (upper.includes('CANCEL') || upper.includes('FAIL')) return 'danger';
    return 'secondary';
  }
}
