import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { VisibilityService } from '../cn-tracking.service';
import { ButtonModule } from 'primeng/button';
import { QuickCodeService } from '@/pages/master/quickCode/quick-code.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { PartyService } from '@/pages/master/party/party.service';
import { environment } from 'src/environment/environment';
import { BOOKING_ENDPOINTS, CUSTOMER_ENDPOINTS } from '@/apiEndPoint';
import { CommonFunctionService } from '@/shared/services/common-function.service';

@Component({
  selector: 'app-cn-tracking',
  standalone: true,
  imports: [CommonModule, FormsModule, InputTextModule, ButtonModule, DropdownModule, UiLabelPipe],
  providers: [VisibilityService],
  templateUrl: './cn-tracking.component.html',
  styleUrls: ['./cn-tracking.component.scss']
})
export class CnTrackingComponent implements OnInit {
  showAllDetails: boolean = false;
  gcNumber: string = '';
  trackingTimeline: any[] = [];
  loading = false;
  searched = false;
  selectedStep: number | null = null;
  allStatuses: any[] = [];
  showInfo = false;

  // ✅ Filter fields
  customerOptions: any[] = [];
  bookingOptions: any[] = [];
  selectedCustomerId: string | null = null;
  selectedBookingId: string | null = null;
  bookingLoading = false;

  constructor(
    private trackingService: VisibilityService,
    private quickService: QuickCodeService,
    private partyService: PartyService,
    private commonFunctionService: CommonFunctionService
  ) { }

  ngOnInit() {
    this.loadCustomers();
  }

  // ✅ Load customers via PartyService
  loadCustomers() {
    this.partyService.getCustomer({
      sortBy: 'nameCode',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.customerOptions = arr.map((item: any) => ({
        label: item.nameCode || `${item.name} (${item.code})`,
        value: item.id
      }));
    });
  }

  // ✅ Customer select → fetch that customer's bookings
  onCustomerSelect(customerId: string) {
    this.selectedCustomerId = customerId;
    this.selectedBookingId = null;
    this.bookingOptions = [];
    this.gcNumber = '';
    this.trackingTimeline = [];
    this.showInfo = false;
    this.searched = false;

    if (!customerId) return;

    this.bookingLoading = true;
    this.trackingService.searchBooking({
      filters: { customerId: { equals: customerId } },
      sortBy: 'brDateTime',
      sortOrder: 'desc'
    }).subscribe({
      next: (res: any) => {
        const arr = res?.data?.data || [];
        this.bookingOptions = arr.map((item: any) => ({
          label: `${item.bookingNo} ${item.gcNumber ? '- ' + item.gcNumber : ''}`,
          value: item.id,
          gcNumber: item.gcNumber
        }));
        this.bookingLoading = false;
      },
      error: () => {
        this.bookingOptions = [];
        this.bookingLoading = false;
      }
    });
  }

  // ✅ Booking select → auto-fill gcNumber
  onBookingSelect(bookingId: string) {
    this.selectedBookingId = bookingId;
    const selected = this.bookingOptions.find(b => b.value === bookingId);
    if (selected?.gcNumber) {
      this.gcNumber = selected.gcNumber;
    } else {
      this.gcNumber = '';
    }
    this.trackingTimeline = [];
    this.showInfo = false;
    this.searched = false;
  }

  onViewDetail() {
    this.showAllDetails = !this.showAllDetails;
  }

  onGcInput() {
    // Manual input → clear filter selections
    this.selectedCustomerId = null;
    this.selectedBookingId = null;
    this.bookingOptions = [];
    this.trackingTimeline = [];
    this.searched = false;
  }

  onStepHover(index: number) { this.selectedStep = index; }
  onStepLeave() { this.selectedStep = null; }

  onGcSearch() {
    if (!this.gcNumber) return;
    this.searched = false;
    this.trackingTimeline = [];
    this.loading = true;
    this.selectedStep = null;

    const statusPayload = {
      filters: { codeType: 'CNStatus' },
      sortBy: 'moduleName',
      sortOrder: 'asc'
    };

    this.quickService.getQuickCode(statusPayload).subscribe({
      next: (statusRes: any) => {
        this.allStatuses = Array.isArray(statusRes?.data?.data)
          ? statusRes.data.data.sort((a: any, b: any) => Number(a.moduleName) - Number(b.moduleName))
          : [];

        const gcPayload = {
          page: 1,
          limit: 25,
          filters: { cnNumber: this.gcNumber },
          include: {
            fromBranch: true,
            toLocation: true,
            gc: {
              include: {
                bookingBranch: true,
                deliveryBranch: true
              }
            }
          }
        };

        this.trackingService.getCnTrackingInfo(gcPayload).subscribe({
          next: (res: any) => {
            this.trackingTimeline = Array.isArray(res?.data?.data) ? res.data.data : [];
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
    return (this.trackingTimeline || []).find(
      (t: any) => t.status?.toLowerCase() === statusValue?.toLowerCase()
    );
  }

  getLastCompletedStatusIndex(): number {
    if (!this.trackingTimeline?.length || !this.allStatuses?.length) return -1;
    let lastIndex = -1;
    for (let i = 0; i < this.allStatuses.length; i++) {
      const codeValue = this.allStatuses[i].codeValue?.toLowerCase();
      if (this.trackingTimeline.some((t: any) => t.status?.toLowerCase() === codeValue)) {
        lastIndex = i;
      }
    }
    return lastIndex;
  }

  onCustomerDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${CUSTOMER_ENDPOINTS['GET_ALL']}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.customerOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }

  onCNDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${BOOKING_ENDPOINTS['GET_ALL']}`;

    const payload: any = { sortBy: 'brDateTime', sortOrder: 'desc' };
    if (this.selectedCustomerId) {
      payload.filters = { customerId: { equals: this.selectedCustomerId } };
    }

    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'bookingNo',
      payload
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.bookingOptions = arr.map((s: any) => ({
        value: s.id,
        label: `${s.bookingNo}${s.gcNumber ? ' - ' + s.gcNumber : ''}`,
        gcNumber: s.gcNumber
      }));
    });
  }
}