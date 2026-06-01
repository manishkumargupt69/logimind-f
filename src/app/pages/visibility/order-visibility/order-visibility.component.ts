import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { VisibilityService } from '../cn-tracking.service';
import { ButtonModule } from 'primeng/button';
import { QuickCodeService } from '@/pages/master/quickCode/quick-code.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

@Component({
  selector: 'app-order-visibility',
  standalone: true,
  imports: [CommonModule, FormsModule, InputTextModule, ButtonModule, UiLabelPipe],
  templateUrl: './order-visibility.component.html',
  styleUrl: './order-visibility.component.scss'
})
export class OrderVisibilityComponent {

  showAllDetails: boolean = false;
  gcNumber: string = '';
  trackingTimeline: any[] = [];
  loading = false;
  searched = false;
  selectedStep: number | null = null;
  allStatuses: any[] = [];
  showInfo = false;

  constructor(private trackingService: VisibilityService, private quickService: QuickCodeService) { }

  onViewDetail() {
    this.showAllDetails = !this.showAllDetails;
  }

  onGcInput() {
    if (this.gcNumber) {
      this.trackingTimeline = [];
      this.searched = false;
    } else {
      this.trackingTimeline = [];
      this.searched = false;
    }
  }

  onStepHover(index: number) {
    this.selectedStep = index;
  }

  onStepLeave() {
    this.selectedStep = null;
  }

  onGcSearch() {
    this.searched = false;
    this.trackingTimeline = [];
    this.loading = true;
    this.selectedStep = null;
    const statusPayload = { filters: { codeType: 'BookingStatus' }, sortBy: 'moduleName', sortOrder: 'asc' };
    this.quickService.getQuickCode(statusPayload).subscribe({
      next: (statusRes: any) => {
        this.allStatuses = Array.isArray(statusRes?.data?.data)
          ? statusRes.data.data.sort((a: any, b: any) => Number(a.moduleName) - Number(b.moduleName))
          : [];
        const gcPayload = {
          page: 1, limit: 25, include: { booking : 
            { select: {deliveryBranch: true}}
          }
        };
        this.trackingService.getOrderTrackingInfo(gcPayload).subscribe({
          next: (res: any) => {
            this.trackingTimeline = Array.isArray(res?.data?.data)
              ? [...res.data.data].sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              : [];
            this.loading = false;
            this.searched = true;
            this.showInfo = !!(this.trackingTimeline?.length);
          },
          error: () => {
            this.trackingTimeline = [];
            this.loading = false;
            this.searched = true;
            this.showInfo = false;
          }
        });
      },
      error: () => {
        this.allStatuses = [];
        this.loading = false;
        this.searched = true;
        this.showInfo = false;
      }
    });
  }

  getTrackingForStatus(statusValue: string) {
    return (this.trackingTimeline || []).find((t: any) => t.status?.toLowerCase() === statusValue?.toLowerCase());
  }

  get visibleStatuses(): any[] {
    return (this.allStatuses || []).filter((status: any) => {
      const codeValue = String(status?.codeValue || '').toLowerCase();
      return codeValue !== 'draft';
    });
  }

  getLatestTracking() {
    return this.trackingTimeline?.[0] ?? null;
  }

  getFirstTracking() {
    return this.trackingTimeline?.length ? this.trackingTimeline[this.trackingTimeline.length - 1] : null;
  }

  // getStatusTime(statusValue: string) {
  //   return this.getTrackingForStatus(statusValue)?.createdAt ?? null;
  // }

  getDisplayValue(value: unknown, fallback: string = 'N/A'): string {
    if (value === null || value === undefined) {
      return fallback;
    }

    const normalizedValue = String(value).trim();
    if (!normalizedValue || normalizedValue.toLowerCase() === 'null') {
      return fallback;
    }

    return normalizedValue;
  }

  getLastCompletedStatusIndex(): number {
    if (!this.trackingTimeline || !this.trackingTimeline.length || !this.visibleStatuses || !this.visibleStatuses.length) return -1;
    let lastIndex = -1;
    for (let i = 0; i < this.visibleStatuses.length; i++) {
      const codeValue = this.visibleStatuses[i].codeValue?.toLowerCase();
      if ((this.trackingTimeline as any[]).some((t: any) => t.status?.toLowerCase() === codeValue)) {
        lastIndex = i;
      }
    }
    return lastIndex;
  }
}
