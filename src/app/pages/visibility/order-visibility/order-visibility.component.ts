import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

type BookingMilestoneKey =
  | 'orderReceived'
  | 'orderConfirmed'
  | 'loadingAndPacking'
  | 'inTransit'
  | 'outForDelivery'
  | 'deliveredOrCompleted';

type CnMilestoneKey =
  | 'orderReceived'
  | 'orderConfirmed'
  | 'packingAndLoading'
  | 'tripStarted'
  | 'inTransit'
  | 'outForDelivery'
  | 'delivered';

interface BookingBasicInfoCard {
  bookingNumber: string;
  customerName: string;
  consignorName: string;
  consigneeName: string;
  totalWeight: string;
  totalPackages: string;
  totalCns: string;
}

interface BookingMilestoneItem {
  key: BookingMilestoneKey;
  label: string;
  completed: boolean;
  status: string;
  timeStamp: string | null;
}

interface CnMilestoneItem {
  key: CnMilestoneKey;
  label: string;
  completed: boolean;
  status: string;
  timeStamp: string | null;
}

interface RouteSegment {
  sequence: number;
  fromHub: string;
  toHub: string;
  departureTime: string | null;
  arrivalTime: string | null;
  status: string;
}

interface RouteTrip {
  tripNumber: string;
  driverName: string;
  vehicleNumber: string;
  startTime: string | null;
  endTime: string | null;
  startHub: string;
  endHub: string;
  segments: RouteSegment[];
}

interface CnBasicInfoCard {
  cnNumber: string;
  customerName: string;
  consignorName: string;
  consigneeName: string;
  packageCount: string;
  totalWeight: string;
}

interface CnDetailPayload {
  heading: string;
  basicInfo: {
    cnNumber?: string;
    customerName?: string;
    consignorName?: string;
    consigneeName?: string;
    packageCount?: string;
    totalWeight?: string;
  };
  milestoneEvents: Array<{ status: string; timeStamp: string | null }>;
  routeTrips: RouteTrip[];
}

interface CnDetailView {
  heading: string;
  basicInfo: CnBasicInfoCard;
  milestoneTimeline: CnMilestoneItem[];
  selectedMilestoneKey: CnMilestoneKey | null;
  routeTrips: RouteTrip[];
}

interface OrderVisibilityResponse {
  bookingBasicInfo: {
    bookingNumber?: string;
    customerName?: string;
    consignorName?: string;
    consigneeName?: string;
    totalWeight?: string;
    totalPackages?: string;
    totalCns?: string | number;
  };
  bookingMilestoneEvents: Array<{ status: string; timeStamp: string | null }>;
  cnCards: CnDetailPayload[];
}

@Component({
  selector: 'app-order-visibility',
  standalone: true,
  imports: [CommonModule, FormsModule, InputTextModule, ButtonModule, UiLabelPipe],
  templateUrl: './order-visibility.component.html',
  styleUrl: './order-visibility.component.scss'
})
export class OrderVisibilityComponent {
  bookingNumber = '';
  loading = false;
  searched = false;
  showInfo = false;

  bookingInfo: BookingBasicInfoCard = this.getEmptyBookingInfo();
  bookingMilestoneTimeline: BookingMilestoneItem[] = [];
  selectedBookingMilestoneKey: BookingMilestoneKey | null = null;

  cnCards: CnDetailView[] = [];
  activeCnIndex = 0;

  get activeCnCard(): CnDetailView | null {
    return this.cnCards[this.activeCnIndex] || null;
  }

  onBookingInput(): void {
    this.resetTrackingView();
  }

  onBookingSearch(): void {
    if (!this.bookingNumber) {
      return;
    }

    this.loading = true;
    this.resetTrackingView();

    const mockResponse = this.getMockOrderTrackingResponse(this.bookingNumber);
    this.applyOrderTrackingResponse(mockResponse);

    this.loading = false;
    this.searched = true;
    this.showInfo = true;
  }

  onSelectCnTab(index: number): void {
    this.activeCnIndex = index;
  }

  onBookingMilestoneClick(milestone: BookingMilestoneItem): void {
    this.selectedBookingMilestoneKey = milestone.key;
  }

  onCnMilestoneClick(milestone: CnMilestoneItem): void {
    const active = this.activeCnCard;
    if (!active) {
      return;
    }
    active.selectedMilestoneKey = milestone.key;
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
    this.bookingInfo = this.getEmptyBookingInfo();
    this.bookingMilestoneTimeline = [];
    this.selectedBookingMilestoneKey = null;
    this.cnCards = [];
    this.activeCnIndex = 0;
  }

  private getEmptyBookingInfo(): BookingBasicInfoCard {
    return {
      bookingNumber: '-',
      customerName: '-',
      consignorName: '-',
      consigneeName: '-',
      totalWeight: '-',
      totalPackages: '-',
      totalCns: '-'
    };
  }

  private getEmptyCnInfo(): CnBasicInfoCard {
    return {
      cnNumber: '-',
      customerName: '-',
      consignorName: '-',
      consigneeName: '-',
      packageCount: '-',
      totalWeight: '-'
    };
  }

  private applyOrderTrackingResponse(payload: OrderVisibilityResponse): void {
    const bookingBasicInfo = payload?.bookingBasicInfo || {};
    this.bookingInfo = {
      bookingNumber: this.getDisplayValue(bookingBasicInfo.bookingNumber),
      customerName: this.getDisplayValue(bookingBasicInfo.customerName),
      consignorName: this.getDisplayValue(bookingBasicInfo.consignorName),
      consigneeName: this.getDisplayValue(bookingBasicInfo.consigneeName),
      totalWeight: this.getDisplayValue(bookingBasicInfo.totalWeight),
      totalPackages: this.getDisplayValue(bookingBasicInfo.totalPackages),
      totalCns: this.getDisplayValue(bookingBasicInfo.totalCns)
    };

    this.bookingMilestoneTimeline = this.buildBookingMilestones(payload?.bookingMilestoneEvents || []);

    const cards = Array.isArray(payload?.cnCards) ? payload.cnCards : [];
    this.cnCards = cards.map((card) => ({
      heading: this.getDisplayValue(card?.heading),
      basicInfo: {
        ...this.getEmptyCnInfo(),
        cnNumber: this.getDisplayValue(card?.basicInfo?.cnNumber),
        customerName: this.getDisplayValue(card?.basicInfo?.customerName, this.bookingInfo.customerName),
        consignorName: this.getDisplayValue(card?.basicInfo?.consignorName, this.bookingInfo.consignorName),
        consigneeName: this.getDisplayValue(card?.basicInfo?.consigneeName, this.bookingInfo.consigneeName),
        packageCount: this.getDisplayValue(card?.basicInfo?.packageCount),
        totalWeight: this.getDisplayValue(card?.basicInfo?.totalWeight)
      },
      milestoneTimeline: this.buildCnMilestones(card?.milestoneEvents || []),
      selectedMilestoneKey: null,
      routeTrips: Array.isArray(card?.routeTrips) ? card.routeTrips : []
    }));

    this.activeCnIndex = 0;
  }

  private buildBookingMilestones(events: Array<{ status: string; timeStamp: string | null }>): BookingMilestoneItem[] {
    const definitions: Array<{ key: BookingMilestoneKey; label: string; aliases: string[] }> = [
      { key: 'orderReceived', label: 'Order Received', aliases: ['order received', 'received'] },
      { key: 'orderConfirmed', label: 'Order Confirmed', aliases: ['order confirmed', 'confirmed'] },
      { key: 'loadingAndPacking', label: 'Loading and Packing', aliases: ['loading and packing', 'loading', 'packing'] },
      { key: 'inTransit', label: 'In Transit', aliases: ['in transit', 'transit'] },
      { key: 'outForDelivery', label: 'Out For Delivery', aliases: ['out for delivery'] },
      { key: 'deliveredOrCompleted', label: 'Delivered / Order Completed', aliases: ['delivered', 'order completed', 'completed'] }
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

  private buildCnMilestones(events: Array<{ status: string; timeStamp: string | null }>): CnMilestoneItem[] {
    const definitions: Array<{ key: CnMilestoneKey; label: string; aliases: string[] }> = [
      { key: 'orderReceived', label: 'Order Received', aliases: ['draft', 'order received', 'received', 'created'] },
      { key: 'orderConfirmed', label: 'Order Confirmed', aliases: ['order confirmed', 'confirmed'] },
      { key: 'packingAndLoading', label: 'Packing and Loading', aliases: ['packing', 'loading', 'packed', 'loaded'] },
      { key: 'tripStarted', label: 'Trip Started', aliases: ['trip started', 'started', 'dispatched', 'departed'] },
      { key: 'inTransit', label: 'In Transit', aliases: ['in transit', 'transit'] },
      { key: 'outForDelivery', label: 'Out For Delivery', aliases: ['out for delivery'] },
      { key: 'delivered', label: 'Delivered', aliases: ['delivered', 'completed'] }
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

  private getMockOrderTrackingResponse(bookingNumber: string): OrderVisibilityResponse {
    const bookingNo = this.getDisplayValue(bookingNumber, 'BK-2026-00423');
    return {
      bookingBasicInfo: {
        bookingNumber: bookingNo,
        customerName: 'Apex Retail Distribution Pvt. Ltd. - East Zone Priority Account',
        consignorName: 'Apex Jaipur Warehouse',
        consigneeName: 'Metro Retail Indore DC',
        totalWeight: '4120 KG',
        totalPackages: '164',
        totalCns: '3'
      },
      bookingMilestoneEvents: [
        { status: 'Order Received', timeStamp: '2026-06-01T08:00:00.000Z' },
        { status: 'Order Confirmed', timeStamp: '2026-06-01T09:00:00.000Z' },
        { status: 'Loading and Packing', timeStamp: '2026-06-01T11:10:00.000Z' },
        { status: 'In Transit', timeStamp: '2026-06-01T15:30:00.000Z' },
        { status: 'Out For Delivery', timeStamp: '2026-06-02T07:45:00.000Z' }
      ],
      cnCards: [
        {
          heading: 'CN-3001',
          basicInfo: {
            cnNumber: 'CN-3001',
            customerName: 'Apex Retail Distribution Pvt. Ltd. - East Zone Priority Account',
            consignorName: 'Apex Jaipur Warehouse',
            consigneeName: 'Metro Retail Indore DC',
            packageCount: '58',
            totalWeight: '1480 KG'
          },
          milestoneEvents: [
            { status: 'Order Received', timeStamp: '2026-06-01T08:05:00.000Z' },
            { status: 'Order Confirmed', timeStamp: '2026-06-01T09:05:00.000Z' },
            { status: 'Packing and Loading', timeStamp: '2026-06-01T11:20:00.000Z' },
            { status: 'Trip Started', timeStamp: '2026-06-01T12:25:00.000Z' },
            { status: 'In Transit', timeStamp: '2026-06-01T15:10:00.000Z' }
          ],
          routeTrips: [
            {
              tripNumber: 'TRIP-1001',
              driverName: 'Ravi Sharma',
              vehicleNumber: 'RJ14-GC-9088',
              startTime: '2026-06-01T12:25:00.000Z',
              endTime: '2026-06-01T16:30:00.000Z',
              startHub: 'Jaipur Hub',
              endHub: 'Kota Hub',
              segments: [
                {
                  sequence: 1,
                  fromHub: 'Jaipur Hub',
                  toHub: 'Tonk Checkpoint',
                  departureTime: '2026-06-01T12:25:00.000Z',
                  arrivalTime: '2026-06-01T13:40:00.000Z',
                  status: 'Completed'
                },
                {
                  sequence: 2,
                  fromHub: 'Tonk Checkpoint',
                  toHub: 'Kota Hub',
                  departureTime: '2026-06-01T13:55:00.000Z',
                  arrivalTime: '2026-06-01T16:30:00.000Z',
                  status: 'In Transit'
                }
              ]
            }
          ]
        },
        {
          heading: 'CN-3002',
          basicInfo: {
            cnNumber: 'CN-3002',
            customerName: 'Apex Retail Distribution Pvt. Ltd. - East Zone Priority Account',
            consignorName: 'Apex Jaipur Warehouse',
            consigneeName: 'Metro Retail Indore DC',
            packageCount: '54',
            totalWeight: '1320 KG'
          },
          milestoneEvents: [
            { status: 'Order Received', timeStamp: '2026-06-01T08:10:00.000Z' },
            { status: 'Order Confirmed', timeStamp: '2026-06-01T09:08:00.000Z' },
            { status: 'Packing and Loading', timeStamp: '2026-06-01T11:30:00.000Z' },
            { status: 'Trip Started', timeStamp: '2026-06-01T12:25:00.000Z' },
            { status: 'In Transit', timeStamp: '2026-06-01T17:05:00.000Z' },
            { status: 'Out For Delivery', timeStamp: '2026-06-02T07:10:00.000Z' }
          ],
          routeTrips: [
            {
              tripNumber: 'TRIP-1001',
              driverName: 'Ravi Sharma',
              vehicleNumber: 'RJ14-GC-9088',
              startTime: '2026-06-01T12:25:00.000Z',
              endTime: '2026-06-01T16:30:00.000Z',
              startHub: 'Jaipur Hub',
              endHub: 'Kota Hub',
              segments: [
                {
                  sequence: 1,
                  fromHub: 'Jaipur Hub',
                  toHub: 'Kota Hub',
                  departureTime: '2026-06-01T12:25:00.000Z',
                  arrivalTime: '2026-06-01T16:30:00.000Z',
                  status: 'Completed'
                }
              ]
            },
            {
              tripNumber: 'TRIP-1002',
              driverName: 'Mukesh Patel',
              vehicleNumber: 'MP09-TR-1122',
              startTime: '2026-06-01T17:15:00.000Z',
              endTime: null,
              startHub: 'Kota Hub',
              endHub: 'Indore Hub',
              segments: [
                {
                  sequence: 1,
                  fromHub: 'Kota Hub',
                  toHub: 'Ratlam Transit',
                  departureTime: '2026-06-01T17:15:00.000Z',
                  arrivalTime: '2026-06-01T20:00:00.000Z',
                  status: 'Completed'
                },
                {
                  sequence: 2,
                  fromHub: 'Ratlam Transit',
                  toHub: 'Indore Hub',
                  departureTime: '2026-06-01T20:20:00.000Z',
                  arrivalTime: null,
                  status: 'In Transit'
                }
              ]
            }
          ]
        },
        {
          heading: 'CN-3003',
          basicInfo: {
            cnNumber: 'CN-3003',
            customerName: 'Apex Retail Distribution Pvt. Ltd. - East Zone Priority Account',
            consignorName: 'Apex Jaipur Warehouse',
            consigneeName: 'Metro Retail Indore DC',
            packageCount: '52',
            totalWeight: '1320 KG'
          },
          milestoneEvents: [
            { status: 'Order Received', timeStamp: '2026-06-01T08:12:00.000Z' },
            { status: 'Order Confirmed', timeStamp: '2026-06-01T09:12:00.000Z' },
            { status: 'Packing and Loading', timeStamp: '2026-06-01T11:45:00.000Z' },
            { status: 'Trip Started', timeStamp: '2026-06-01T12:25:00.000Z' },
            { status: 'In Transit', timeStamp: '2026-06-01T18:15:00.000Z' }
          ],
          routeTrips: [
            {
              tripNumber: 'TRIP-1001',
              driverName: 'Ravi Sharma',
              vehicleNumber: 'RJ14-GC-9088',
              startTime: '2026-06-01T12:25:00.000Z',
              endTime: '2026-06-01T16:30:00.000Z',
              startHub: 'Jaipur Hub',
              endHub: 'Kota Hub',
              segments: [
                {
                  sequence: 1,
                  fromHub: 'Jaipur Hub',
                  toHub: 'Kota Hub',
                  departureTime: '2026-06-01T12:25:00.000Z',
                  arrivalTime: '2026-06-01T16:30:00.000Z',
                  status: 'Completed'
                }
              ]
            }
          ]
        }
      ]
    };
  }

  getMockOrderTrackingJsonResponse(bookingNumber = 'BK-2026-00423'): OrderVisibilityResponse {
    return this.getMockOrderTrackingResponse(bookingNumber);
  }
}
