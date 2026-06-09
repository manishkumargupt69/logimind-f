import { TranslationService } from '@/core/i18n/translation.service';
import {Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { VisibilityService } from '../cn-tracking.service';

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
  imports: [CommonModule, FormsModule, InputTextModule, ButtonModule],
  templateUrl: './trip-visibility.component.html',
  styleUrl: './trip-visibility.component.scss'
})

export class TripVisibilityComponent {
readonly translationService = inject(TranslationService);
readonly t = this.translationService.translate.bind(this.translationService);
  tripNumber = '';
  loading = false;
  searched = false;
  showInfo = false;
  selectedMilestoneKey: TripMilestoneKey | null = null;

  basicInfo: TripBasicInfoCard = this.getEmptyBasicInfo();
  milestoneTimeline: TripMilestoneItem[] = [];

  constructor(private trackingService: VisibilityService) {}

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

    const payload = {
      tripNumber: this.tripNumber
    };

    this.trackingService.getTripTrackingInfo(payload).subscribe({
      next: (res: any) => {
        const responseData = this.extractResponseData(res);

        if (responseData?.basicInfo || responseData?.milestoneEvents) {
          this.applyTripTrackingResponse(responseData);
          this.loading = false;
          this.searched = true;
          this.showInfo = true;
          return;
        }

        const filteredRows = Array.isArray(responseData) ? responseData : responseData ? [responseData] : [];

        if (!filteredRows.length) {
          this.loading = false;
          this.searched = true;
          this.showInfo = false;
          return;
        }

        const response = this.buildResponseFromApi(filteredRows);
        this.applyTripTrackingResponse(response);

        this.loading = false;
        this.searched = true;
        this.showInfo = true;
      },
      error: () => {
        this.loading = false;
        this.searched = true;
        this.showInfo = false;
      }
    });
  }

  private extractResponseData(res: any): any {
    return res?.data?.data ?? res?.data ?? res;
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
      { key: 'tripStarted', label: 'Trip Started', aliases: ['trip started', 'started', 'dispatched', 'departed'] },
      { key: 'inTransit', label: 'In Transit', aliases: ['in transit', 'transit', 'running', 'en route'] },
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

  private buildResponseFromApi(rows: any[]): TripVisibilityResponse {
    const sorted = [...rows].sort((a, b) => this.getDateValue(a?.timeStamp || a?.createdAt) - this.getDateValue(b?.timeStamp || b?.createdAt));
    const latest = sorted[sorted.length - 1] || {};

    const bookingNumbers = this.collectDistinctValues(sorted, [
      'bookingNo',
      'bookingNumber',
      'booking.bookingNo',
      'gc.bookingNo',
      'fca.bookingNo'
    ]);

    const cnNumbers = this.collectDistinctValues(sorted, [
      'cnNumber',
      'gcNumber',
      'gc.gcNumber',
      'gc.cnNumber'
    ]);

    const fcaNumbers = this.collectDistinctValues(sorted, [
      'fcaNo',
      'fcaNumber',
      'fca.fcaNo',
      'fca.fcaNumber'
    ]);

    const totalWeight = this.getDisplayValue(
      latest?.totalWeight || latest?.gc?.totalWeight || latest?.trip?.totalWeight,
      '-'
    );

    const packageCount = this.getDisplayValue(
      latest?.noOfPackages || latest?.packageCount || latest?.gc?.noOfPackages || latest?.gc?.packageCount,
      '-'
    );

    const startHub = this.getDisplayValue(
      sorted[0]?.source || sorted[0]?.fromBranch?.nameCode || sorted[0]?.fromBranch?.branchName,
      '-'
    );
    const endHub = this.getDisplayValue(
      latest?.destination || latest?.toLocation?.nameCode || latest?.toLocation?.branchName,
      '-'
    );

    return {
      basicInfo: {
        tripNumber: this.getDisplayValue(latest?.tripNumber || latest?.tripNo || latest?.trip?.tripNumber),
        vehicleNumber: this.getDisplayValue(latest?.vehicleNumber || latest?.trip?.vehicle?.vehicleNumber),
        driverName: this.getDisplayValue(latest?.driverName || latest?.trip?.driver?.nameCode || latest?.trip?.driver?.name),
        totalWeight,
        packageCount,
        totalCns: String(cnNumbers.length || latest?.totalCns || '-'),
        fcaNumbers,
        bookingNumbers,
        cnNumbers,
        routeInfo: `${startHub} -> ${endHub}`
      },
      milestoneEvents: sorted.map((item: any) => ({
        status: this.getDisplayValue(item?.status, ''),
        timeStamp: item?.timeStamp || item?.createdAt || null
      }))
    };
  }

  private collectDistinctValues(rows: any[], paths: string[]): string[] {
    const values = new Set<string>();

    rows.forEach((row) => {
      paths.forEach((path) => {
        const value = this.getPathValue(row, path);
        const normalized = this.getDisplayValue(value, '');
        if (normalized) {
          values.add(normalized);
        }
      });
    });

    return Array.from(values);
  }

  private getPathValue(source: any, path: string): unknown {
    return path.split('.').reduce((acc: any, key) => acc?.[key], source);
  }

  private getDateValue(value: unknown): number {
    if (!value) {
      return 0;
    }
    const parsed = new Date(String(value)).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
  }
}




