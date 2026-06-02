import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

type TripMilestoneKey =
  | 'tripPlanned'
  | 'tripLoaded'
  | 'tripStarted'
  | 'inTransit'
  | 'unloaded'
  | 'tripEnded';

interface TripBasicInfoCard {
  tripNumber: string;
  vehicleNumber: string;
  driverName: string;
  totalWeight: string;
  packageCount: string;
  totalCns: string;
  fcaNumbers: string;
  bookingNumbers: string;
  cnNumbers: string;
  routeInfo: string;
}

interface TripMilestoneItem {
  key: TripMilestoneKey;
  label: string;
  completed: boolean;
  status: string;
  timeStamp: string | null;
}

interface TripVisibilityResponse {
  basicInfo: {
    tripNumber?: string;
    vehicleNumber?: string;
    driverName?: string;
    totalWeight?: string;
    packageCount?: string;
    totalCns?: string;
    fcaNumbers?: string[];
    bookingNumbers?: string[];
    cnNumbers?: string[];
    routeInfo?: string;
  };
  milestoneEvents: Array<{
    status: string;
    timeStamp: string | null;
  }>;
}

@Component({
  selector: 'app-trip-visibility',
  standalone: true,
  imports: [CommonModule, FormsModule, InputTextModule, ButtonModule, UiLabelPipe],
  templateUrl: './trip-visibility.component.html',
  styleUrl: './trip-visibility.component.scss'
})
export class TripVisibilityComponent {
  tripNumber = '';
  loading = false;
  searched = false;
  showInfo = false;
  selectedMilestoneKey: TripMilestoneKey | null = null;

  basicInfo: TripBasicInfoCard = this.getEmptyBasicInfo();
  milestoneTimeline: TripMilestoneItem[] = [];

  onTripInput(): void {
    this.resetTrackingView();
  }

  onMilestoneClick(milestone: TripMilestoneItem): void {
    this.selectedMilestoneKey = milestone.key;
  }

  onTripSearch(): void {
    if (!this.tripNumber) {
      return;
    }

    this.loading = true;
    this.resetTrackingView();

    const mockResponse = this.getMockTripVisibilityResponse(this.tripNumber);
    this.applyTripTrackingResponse(mockResponse);

    this.loading = false;
    this.searched = true;
    this.showInfo = true;
  }

  getDisplayValue(value: unknown, fallback = '-'): string {
    if (value === null || value === undefined) {
      return fallback;
    }
    const normalized = String(value).trim();
    if (!normalized || normalized.toLowerCase() === 'null' || normalized.toLowerCase() === 'undefined') {
      return fallback;
    }
    return normalized;
  }

  private resetTrackingView(): void {
    this.showInfo = false;
    this.searched = false;
    this.basicInfo = this.getEmptyBasicInfo();
    this.milestoneTimeline = [];
    this.selectedMilestoneKey = null;
  }

  private getEmptyBasicInfo(): TripBasicInfoCard {
    return {
      tripNumber: '-',
      vehicleNumber: '-',
      driverName: '-',
      totalWeight: '-',
      packageCount: '-',
      totalCns: '-',
      fcaNumbers: '-',
      bookingNumbers: '-',
      cnNumbers: '-',
      routeInfo: '-'
    };
  }

  private applyTripTrackingResponse(payload: TripVisibilityResponse): void {
    const basicInfo = payload?.basicInfo || {};
    const fcaNumbers = Array.isArray(basicInfo.fcaNumbers) ? basicInfo.fcaNumbers.join(', ') : '-';
    const bookingNumbers = Array.isArray(basicInfo.bookingNumbers) ? basicInfo.bookingNumbers.join(', ') : '-';
    const cnNumbers = Array.isArray(basicInfo.cnNumbers) ? basicInfo.cnNumbers.join(', ') : '-';

    this.basicInfo = {
      tripNumber: this.getDisplayValue(basicInfo.tripNumber),
      vehicleNumber: this.getDisplayValue(basicInfo.vehicleNumber),
      driverName: this.getDisplayValue(basicInfo.driverName),
      totalWeight: this.getDisplayValue(basicInfo.totalWeight),
      packageCount: this.getDisplayValue(basicInfo.packageCount),
      totalCns: this.getDisplayValue(basicInfo.totalCns),
      fcaNumbers: this.getDisplayValue(fcaNumbers),
      bookingNumbers: this.getDisplayValue(bookingNumbers),
      cnNumbers: this.getDisplayValue(cnNumbers),
      routeInfo: this.getDisplayValue(basicInfo.routeInfo)
    };

    this.milestoneTimeline = this.buildFixedMilestones(payload?.milestoneEvents || []);
  }

  private buildFixedMilestones(events: Array<{ status: string; timeStamp: string | null }>): TripMilestoneItem[] {
    const definitions: Array<{ key: TripMilestoneKey; label: string; aliases: string[] }> = [
      { key: 'tripPlanned', label: 'Trip Planned', aliases: ['trip planned', 'planned'] },
      { key: 'tripLoaded', label: 'Trip Loaded', aliases: ['trip loaded', 'loaded'] },
      { key: 'tripStarted', label: 'Trip Started', aliases: ['trip started', 'started'] },
      { key: 'inTransit', label: 'In Transit', aliases: ['in transit', 'transit'] },
      { key: 'unloaded', label: 'Unloaded', aliases: ['unloaded'] },
      { key: 'tripEnded', label: 'Trip Ended', aliases: ['trip ended', 'ended', 'completed'] }
    ];

    return definitions.map((definition) => {
      const match = (events || []).find((item) => {
        const status = String(item?.status || '').toLowerCase();
        return definition.aliases.some((alias) => status.includes(alias));
      });

      return {
        key: definition.key,
        label: definition.label,
        completed: !!match,
        status: this.getDisplayValue(match?.status, 'Pending'),
        timeStamp: match?.timeStamp || null
      };
    });
  }

  private getMockTripVisibilityResponse(tripNumber: string): TripVisibilityResponse {
    const tripNo = this.getDisplayValue(tripNumber, 'TRIP-2026-00112');
    return {
      basicInfo: {
        tripNumber: tripNo,
        vehicleNumber: 'RJ14-GC-9088',
        driverName: 'Ravi Sharma',
        totalWeight: '1520 KG',
        packageCount: '62',
        totalCns: '4',
        fcaNumbers: ['FCA-1001', 'FCA-1002', 'FCA-1003'],
        bookingNumbers: ['BK-7001', 'BK-7002', 'BK-7003', 'BK-7004'],
        cnNumbers: ['CN-3001', 'CN-3002', 'CN-3003', 'CN-3004'],
        routeInfo: 'Jaipur Hub -> Kota Hub'
      },
      milestoneEvents: [
        { status: 'Trip Planned', timeStamp: '2026-06-01T07:30:00.000Z' },
        { status: 'Trip Loaded', timeStamp: '2026-06-01T09:10:00.000Z' },
        { status: 'Trip Started', timeStamp: '2026-06-01T10:00:00.000Z' },
        { status: 'In Transit', timeStamp: '2026-06-01T13:45:00.000Z' },
        { status: 'Unloaded', timeStamp: '2026-06-01T18:20:00.000Z' },
        { status: 'Trip Ended', timeStamp: '2026-06-01T19:10:00.000Z' }
      ]
    };
  }

  getMockTripVisibilityJsonResponse(tripNumber = 'TRIP-2026-00112'): TripVisibilityResponse {
    return this.getMockTripVisibilityResponse(tripNumber);
  }
}
