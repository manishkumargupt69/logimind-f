import { TranslationService } from '@/core/i18n/translation.service';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { VisibilityService } from '../cn-tracking.service';
import { ButtonModule } from 'primeng/button';
import { environment } from 'src/environment/environment';
import { BOOKING_ENDPOINTS, CUSTOMER_ENDPOINTS } from '@/apiEndPoint';
import { CreditControlService } from '@/pages/masterData/creditControl/credit-control.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { Observable, of } from 'rxjs';
import cnTrackingMockData from '../mock-data/cn-tracking.mock.json';
import { TrackingInlineMapComponent, TrackingInlineMapPoint } from '@/shared/components/tracking-inline-map/tracking-inline-map.component';

type MilestoneKey =
  | 'orderReceived'
  | 'orderConfirmed'
  | 'packingAndLoading'
  | 'tripStarted'
  | 'inTransit'
  | 'outForDelivery'
  | 'delivered';

interface BasicInfoCard {
  customerName: string;
  customerCode: string;
  consignorName: string;
  consigneeName: string;
  customerAddress: string;
  customerContact: string;
  cnNumber: string;
  bookingNumber: string;
  packageCount: string;
  totalWeight: string;
  bookingId: string;
  gcId: string;
}

interface MilestoneItem {
  key: MilestoneKey;
  label: string;
  completed: boolean;
  status: string;
  timeStamp: string | null;
}

interface TripSummary {
  tripNumber: string;
  driverName: string;
  vehicleNumber: string;
  startTime: string | null;
  endTime: string | null;
  startHub: string;
  endHub: string;
}

interface RouteSegment {
  sequence: number;
  fromHub: string;
  toHub: string;
  departureTime: string | null;
  arrivalTime: string | null;
  status: string;
}

interface RouteTrip extends TripSummary {
  segments: RouteSegment[];
}

interface TrackingEventItem {
  status: string;
  timeStamp: string | null;
  fromHub?: string;
  toHub?: string;
  lat?: number;
  lng?: number;
}

@Component({
  selector: 'app-cn-tracking',
  standalone: true,
  imports: [CommonModule, FormsModule, InputTextModule, ButtonModule, DropdownModule, TrackingInlineMapComponent],
  providers: [VisibilityService],
  templateUrl: './cn-tracking.component.html',
  styleUrls: ['./cn-tracking.component.scss']
})

export class CnTrackingComponent {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private readonly useDummyTrackingData = environment.useDummyTrackingData;
  gcNumber = '';
  trackingTimeline: any[] = [];
  loading = false;
  searched = false;
  showInfo = false;

  customerOptions: any[] = [];
  bookingOptions: any[] = [];
  selectedCustomerId: string | null = null;
  selectedBookingId: string | null = null;
  bookingLoading = false;

  basicInfo: BasicInfoCard = this.getEmptyBasicInfo();
  milestoneTimeline: MilestoneItem[] = [];
  selectedMilestoneKey: MilestoneKey | null = null;

  routeTrips: RouteTrip[] = [];
  activityEvents: TrackingEventItem[] = [];
  mapPoints: TrackingInlineMapPoint[] = [];

  constructor(
    private trackingService: VisibilityService,
    private creditControlService: CreditControlService,
    private commonFunctionService: CommonFunctionService
  ) { }

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.creditControlService
      .getCustomer({
        sortBy: 'nameCode',
        sortOrder: 'asc'
      })

      .subscribe((res: any) => {
        const rows = res?.data?.data || [];
        this.customerOptions = rows.map((item: any) => ({
          label: item.nameCode || `${item.name} (${item.code})`,
          value: item.id
        }));
      });
  }

  onCustomerSelect(customerId: string): void {
    this.selectedCustomerId = customerId;
    this.selectedBookingId = null;
    this.bookingOptions = [];
    this.gcNumber = '';
    this.resetTrackingView();

    if (!customerId) {
      return;
    }

    this.bookingLoading = true;
    this.trackingService
      .searchBooking({
        filters: { customerId: { equals: customerId } },
        sortBy: 'brDateTime',
        sortOrder: 'desc'
      })

      .subscribe({
        next: (res: any) => {
          const rows = res?.data?.data || [];
          this.bookingOptions = rows.map((item: any) => ({
            label: `${item.bookingNo} ${item.gcNumber ? '- ' + item.gcNumber : ''}`,
            value: item.id,
            gcNumber: item.gcNumber
          }));
          this.bookingLoading = false;
        },
        error: () => {
          this.bookingLoading = false;
          this.bookingOptions = [];
        }
      });
  }

  onBookingSelect(bookingId: string): void {
    this.selectedBookingId = bookingId;
    const selected = this.bookingOptions.find((b) => b.value === bookingId);
    this.gcNumber = selected?.gcNumber || '';
    this.resetTrackingView();
  }

  onGcInput(): void {
    this.selectedCustomerId = null;
    this.selectedBookingId = null;
    this.bookingOptions = [];
    this.resetTrackingView();
  }

  onGcSearch(): void {
    if (!this.gcNumber) {
      return;
    }

    this.loading = true;
    this.resetTrackingView();

    const gcPayload = {
      cnNumber: this.gcNumber
    };

    this.getCnTrackingResponse(gcPayload).subscribe({
      next: (res: any) => {
        const responseData = this.extractResponseData(res);

        if (responseData?.basicInfo || responseData?.milestoneEvents || responseData?.routeTrips) {
          this.applyTrackingResponse({
            ...responseData,
            trackingTimeline: responseData?.trackingTimeline || responseData?.milestoneEvents || []
          });
          this.loading = false;
          this.searched = true;
          this.showInfo = true;
          return;
        }

        const rows = Array.isArray(responseData) ? responseData : responseData ? [responseData] : [];
        if (!rows.length) {
          this.loading = false;
          this.searched = true;
          this.showInfo = false;
          return;
        }

        const mergedResponse = this.buildResponseFromApi(rows);
        this.applyTrackingResponse(mergedResponse);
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

  private getCnTrackingResponse(payload: { cnNumber: string }): Observable<any> {
    if (this.useDummyTrackingData) {
      const requestedCn = String(payload.cnNumber || '').trim().toLowerCase();
      const mockCn = String((cnTrackingMockData as any)?.cnNumber || '').trim().toLowerCase();
      const data = requestedCn && requestedCn === mockCn ? cnTrackingMockData : null;
      return of({ data: { data } });
    }

    return this.trackingService.getCnTrackingInfo(payload);
  }

  private extractResponseData(res: any): any {
    return res?.data?.data ?? res?.data ?? res;
  }

  onMilestoneClick(milestone: MilestoneItem): void {
    this.selectedMilestoneKey = milestone.key;
  }

  onCustomerDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${CUSTOMER_ENDPOINTS.GET_ALL}`;

    this.commonFunctionService
      .typeaheadDropdown(endpoint, searchTerm, 'nameCode', {
        sortBy: 'nameCode',
        sortOrder: 'asc'
      })

      .subscribe((res: any) => {
        const rows = res?.data?.data || [];
        this.customerOptions = rows.map((item: any) => ({
          value: item.id,
          label: item.nameCode
        }));
      });
  }

  onCNDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${BOOKING_ENDPOINTS.GET_ALL}`;
    const payload: any = { sortBy: 'brDateTime', sortOrder: 'desc' };

    if (this.selectedCustomerId) {
      payload.filters = { customerId: { equals: this.selectedCustomerId } };
    }

    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'bookingNo', payload).subscribe((res: any) => {
      const rows = res?.data?.data || [];
      this.bookingOptions = rows.map((item: any) => ({
        value: item.id,
        label: `${item.bookingNo}${item.gcNumber ? ' - ' + item.gcNumber : ''}`,
        gcNumber: item.gcNumber
      }));
    });
  }

  get cnProgressPercent(): number {
    if (!this.milestoneTimeline.length) {
      return 0;
    }
    const completed = this.milestoneTimeline.filter((item) => item.completed).length;
    return Math.round((completed / this.milestoneTimeline.length) * 100);
  }

  get cnLatestStatus(): string {
    const completed = this.milestoneTimeline.filter((item) => item.completed);
    if (!completed.length) {
      return this.t('label.pending', 'Pending');
    }
    const latest = completed[completed.length - 1];
    return this.getDisplayValue(latest.status || latest.label, this.t('label.pending', 'Pending'));
  }

  get routeSummary(): string {
    if (!this.routeTrips.length) {
      return `${this.basicInfo.consignorName} -> ${this.basicInfo.consigneeName}`;
    }
    const firstTrip = this.routeTrips[0];
    return `${firstTrip.startHub} -> ${firstTrip.endHub}`;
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
    this.trackingTimeline = [];
    this.basicInfo = this.getEmptyBasicInfo();
    this.milestoneTimeline = [];
    this.selectedMilestoneKey = null;
    this.routeTrips = [];
    this.activityEvents = [];
    this.mapPoints = [];
  }

  private getEmptyBasicInfo(): BasicInfoCard {
    return {
      customerName: '-',
      customerCode: '-',
      consignorName: '-',
      consigneeName: '-',
      customerAddress: '-',
      customerContact: '-',
      cnNumber: '-',
      bookingNumber: '-',
      packageCount: '-',
      totalWeight: '-',
      bookingId: '',
      gcId: ''
    };
  }

  private applyTrackingResponse(payload: any): void {
    this.trackingTimeline = payload?.trackingTimeline || payload?.eventLog || payload?.milestoneEvents || [];

    const basicInfo = payload?.basicInfo || payload?.consignment || payload?.cnDetails || {};

    this.basicInfo = {
      customerName: this.getDisplayValue(basicInfo?.customerName || basicInfo?.customer),
      customerCode: this.getDisplayValue(basicInfo?.customerCode),
      consignorName: this.getDisplayValue(basicInfo?.consignorName || basicInfo?.fromName),
      consigneeName: this.getDisplayValue(basicInfo?.consigneeName || basicInfo?.toName),
      customerAddress: this.getDisplayValue(basicInfo?.customerAddress),
      customerContact: this.getDisplayValue(basicInfo?.customerContact || basicInfo?.customerPhone),
      cnNumber: this.getDisplayValue(basicInfo?.cnNumber || basicInfo?.cnNo),
      bookingNumber: this.getDisplayValue(basicInfo?.bookingNumber || basicInfo?.bookingNo),
      packageCount: this.getDisplayValue(basicInfo?.packageCount || basicInfo?.totalPackages),
      totalWeight: this.getDisplayValue(basicInfo?.totalWeight || basicInfo?.weight),
      bookingId: this.getDisplayValue(basicInfo?.bookingId, ''),
      gcId: this.getDisplayValue(basicInfo?.gcId, '')
    };

    const eventSource = payload?.milestoneEvents || payload?.eventLog || payload?.activityTimeline || this.trackingTimeline;
    this.milestoneTimeline = this.buildFixedMilestones(eventSource);

    this.activityEvents = (eventSource || [])
      .map((item: any) => ({
        status: this.getDisplayValue(item?.status, '-'),
        timeStamp: item?.timeStamp || item?.createdAt || null,
        fromHub: this.getDisplayValue(item?.fromBranch?.nameCode || item?.fromBranch?.branchName, ''),
        toHub: this.getDisplayValue(item?.toLocation?.nameCode || item?.toLocation?.branchName, ''),
        lat: Number(item?.lat ?? item?.toLocation?.lat ?? item?.fromBranch?.lat),
        lng: Number(item?.lng ?? item?.toLocation?.lng ?? item?.fromBranch?.lng)
      }))
      .reverse();

    this.routeTrips = Array.isArray(payload?.routeTrips)
      ? payload.routeTrips
      : payload?.loadedTrip
        ? [payload.loadedTrip]
        : [];

    this.mapPoints = this.extractMapPoints(payload);
  }

  private extractMapPoints(payload: any): TrackingInlineMapPoint[] {
    if (Array.isArray(payload?.mapPoints)) {
      return payload.mapPoints
        .filter((point: any) => Number.isFinite(Number(point?.lat)) && Number.isFinite(Number(point?.lng)))
        .map((point: any) => ({
          lat: Number(point.lat),
          lng: Number(point.lng),
          label: this.getDisplayValue(point.label, '')
        }));
    }

    const pointsFromEvents = (this.activityEvents || [])
      .map((event: any) => ({
        lat: Number(event?.lat),
        lng: Number(event?.lng),
        label: this.getDisplayValue(event?.status, '')
      }))
      .filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng));

    if (pointsFromEvents.length) {
      return pointsFromEvents;
    }

    const pointsFromSegments: TrackingInlineMapPoint[] = [];
    (this.routeTrips || []).forEach((trip) => {
      (trip?.segments || []).forEach((segment: any, index: number) => {
        const fromLat = Number(segment?.fromLat);
        const fromLng = Number(segment?.fromLng);
        const toLat = Number(segment?.toLat);
        const toLng = Number(segment?.toLng);

        if (Number.isFinite(fromLat) && Number.isFinite(fromLng)) {
          pointsFromSegments.push({
            lat: fromLat,
            lng: fromLng,
            label: this.getDisplayValue(segment?.fromHub, `Stop ${index + 1}`)
          });
        }
        if (Number.isFinite(toLat) && Number.isFinite(toLng)) {
          pointsFromSegments.push({
            lat: toLat,
            lng: toLng,
            label: this.getDisplayValue(segment?.toHub, `Stop ${index + 2}`)
          });
        }
      });
    });

    return pointsFromSegments;
  }

  private buildFixedMilestones(events: any[]): MilestoneItem[] {
    const definitions: Array<{ key: MilestoneKey; label: string; aliases: string[] }> = [
      { key: 'orderReceived', label: 'Order Received', aliases: ['draft', 'order received', 'created'] },
      { key: 'orderConfirmed', label: 'Order Confirmed', aliases: ['order confirmed', 'confirmed'] },
      { key: 'packingAndLoading', label: 'Packing and Loading', aliases: ['packing', 'loading', 'packed', 'loaded'] },
      { key: 'tripStarted', label: 'Trip Started', aliases: ['trip started', 'dispatched', 'departed'] },
      { key: 'inTransit', label: 'In Transit', aliases: ['in transit', 'running', 'en route'] },
      { key: 'outForDelivery', label: 'Out For Delivery', aliases: ['out for delivery'] },
      { key: 'delivered', label: 'Delivered', aliases: ['delivered', 'completed'] }
    ];

    return definitions.map((definition) => {
      const matchingEvents = (events || []).filter((item: any) => {
        const status = String(item?.status || '').toLowerCase();
        return definition.aliases.some((alias) => status.includes(alias));
      });
      const match = definition.key === 'orderReceived'
        ? matchingEvents.find((item: any) => String(item?.status || '').toLowerCase().includes('order received')) || matchingEvents[0]
        : matchingEvents[0];

      return {
        key: definition.key,
        label: definition.label,
        completed: !!match,
        status: definition.key === 'orderReceived' && match ? definition.label : this.getDisplayValue(match?.status, 'Pending'),
        timeStamp: match?.timeStamp || match?.createdAt || null
      };
    });
  }

  private buildResponseFromApi(rows: any[]): any {
    const sorted = [...rows].sort((a, b) => this.getDateValue(a?.timeStamp || a?.createdAt) - this.getDateValue(b?.timeStamp || b?.createdAt));
    const latest = sorted[sorted.length - 1] || {};
    const gc = latest?.gc || sorted[0]?.gc || {};

    const packageCount = gc?.noOfPackages ?? gc?.packageCount ?? gc?.totalPackages ?? latest?.noOfPackages;
    const totalWeightRaw = gc?.totalWeight ?? latest?.totalWeight;
    const weightUom = gc?.loadWeightUom ?? gc?.weightUom ?? latest?.loadWeightUom ?? latest?.weightUom ?? 'KG';

    const basicInfo = {
      customerName: gc?.customerName,
      customerCode: gc?.customerCode,
      consignorName: gc?.consignorName,
      consigneeName: gc?.consigneeName,
      customerAddress: gc?.customerAddress,
      customerContact: gc?.customerMobile,
      cnNumber: latest?.cnNumber || latest?.gcNumber || gc?.gcNumber,
      bookingNumber: gc?.bookingNo || latest?.bookingNo,
      packageCount,
      totalWeight:
        totalWeightRaw !== null && totalWeightRaw !== undefined && totalWeightRaw !== ''
          ? `${totalWeightRaw} ${weightUom}`
          : '-',
      bookingId: gc?.id || latest?.bookingId || '',
      gcId: latest?.gcId || latest?.id || ''
    };

    const routeTrips = this.buildRouteTripsFromTimeline(sorted);

    return {
      trackingTimeline: sorted,
      basicInfo,
      milestoneEvents: sorted,
      routeTrips
    };
  }

  private mapTripSummary(item: any): TripSummary {
    return {
      tripNumber: this.getDisplayValue(item?.tripNumber || item?.tripNo || item?.trip?.tripNumber),
      driverName: this.getDisplayValue(item?.driverName || item?.trip?.driver?.nameCode || item?.trip?.driver?.name),
      vehicleNumber: this.getDisplayValue(item?.vehicleNumber || item?.trip?.vehicle?.vehicleNumber),
      startTime: item?.departureTime || item?.timeStamp || item?.createdAt || null,
      endTime: item?.arrivalTime || item?.timeStamp || item?.createdAt || null,
      startHub: this.getDisplayValue(item?.fromBranch?.nameCode || item?.fromBranch?.branchName),
      endHub: this.getDisplayValue(item?.toLocation?.nameCode || item?.toLocation?.branchName)
    };
  }

  private buildRouteTripsFromTimeline(rows: any[]): RouteTrip[] {
    const map = new Map<string, RouteTrip>();

    rows.forEach((item: any, index: number) => {
      const tripNumber = this.getDisplayValue(item?.tripNumber || item?.tripNo || item?.trip?.tripNumber, '');
      if (!tripNumber) {
        return;
      }

      const base: RouteTrip = map.get(tripNumber) || {
        ...this.mapTripSummary(item),
        segments: []
      };

      base.segments.push({
        sequence: base.segments.length + 1,
        fromHub: this.getDisplayValue(item?.fromBranch?.nameCode || item?.fromBranch?.branchName),
        toHub: this.getDisplayValue(item?.toLocation?.nameCode || item?.toLocation?.branchName),
        departureTime: item?.departureTime || item?.timeStamp || item?.createdAt || null,
        arrivalTime: item?.arrivalTime || item?.timeStamp || item?.createdAt || null,
        status: this.getDisplayValue(item?.status, `Segment ${index + 1}`)
      });

      base.startTime = base.segments[0]?.departureTime || base.startTime;
      base.endTime = base.segments[base.segments.length - 1]?.arrivalTime || base.endTime;
      base.startHub = base.segments[0]?.fromHub || base.startHub;
      base.endHub = base.segments[base.segments.length - 1]?.toHub || base.endHub;

      map.set(tripNumber, base);
    });

    return Array.from(map.values());
  }

  private getDateValue(value: unknown): number {
    if (!value) {
      return 0;
    }
    const parsed = new Date(String(value)).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
  }

}




