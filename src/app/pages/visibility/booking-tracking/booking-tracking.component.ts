import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, OnDestroy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { DialogModule } from 'primeng/dialog';
import { ProgressBarModule } from 'primeng/progressbar';
import { of, Subject } from 'rxjs';
import { catchError, takeUntil } from 'rxjs/operators';
import { TranslationService } from '@/core/i18n/translation.service';
import { VisibilityService } from '@/pages/visibility/cn-tracking.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { BOOKING_ENDPOINTS, CUSTOMER_ENDPOINTS } from '@/apiEndPoint';
import { BOOKING_DETAILS_PAYLOAD } from './booking-tracking.payload';
import {
  BookingTrackingDetails,
  BookingCnCard,
  BookingJobLeg,
  OverallMilestone,
  ActiveTripInfo,
  JobExecutionSummary,
  BookingDetailsTab
} from './booking-tracking.model';

@Component({
  selector: 'app-booking-tracking',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    DropdownModule,
    ButtonModule,
    TooltipModule,
    DialogModule,
    ProgressBarModule,
    LazyDropdownComponent
  ],
  providers: [VisibilityService],
  templateUrl: './booking-tracking.component.html',
  styleUrl: './booking-tracking.component.scss'
})
export class BookingTrackingComponent implements OnInit, OnDestroy {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private readonly visibilityService = inject(VisibilityService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();

  // ── Endpoints ─────────────────────────────────────────────────────────────
  readonly customerEndpoint = CUSTOMER_ENDPOINTS.GET_ALL;
  readonly bookingEndpoint = BOOKING_ENDPOINTS.GET_ALL;

  // ── Customer ───────────────────────────────────────────────────────────────
  customerPayload: any = { sortBy: 'nameCode', sortOrder: 'asc' };
  selectedCustomerId: string | null = null;
  selectedCustomerData: any = null;

  // ── Booking Dropdown ───────────────────────────────────────────────────────
  bookingPayload: any = {
    sortBy: 'brDateTime',
    sortOrder: 'desc',
    include: {
      gcs: {
        select: {
          id: true,
          gcNumber: true
        }
      }
    }
  };
  selectedBookingId: string | null = null;
  selectedBookingData: any = null;

  // ── Booking Input ──────────────────────────────────────────────────────────
  bookingNumber = '';
  bookingInputDirty = false;

  // ── Search & State ─────────────────────────────────────────────────────────
  loading = false;
  searched = false;
  noDataFound = false;
  searchPanelCollapsed = false;

  // ── Collapsed Bar Snapshot ─────────────────────────────────────────────────
  searchedBooking = '';
  searchedCustomerLabel = '';

  // ── Results ────────────────────────────────────────────────────────────────
  bookingDetails: BookingTrackingDetails | null = null;
  cnFilterText = '';

  // ── Collapsible Card Details ───────────────────────────────────────────────
  detailsExpanded = false;
  activeDetailsTab: BookingDetailsTab = 'parties';
  copiedItem: string | null = null;
  showExecutionPlanModal = false;

  // ── Lifecycle ──────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const qId = params.get('id') || params.get('bookingId');
      const qNo = params.get('bookingNo') || params.get('bookingNumber') || params.get('number');
      const isUuid = !!(qId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(qId.trim()));

      if (qNo || qId) {
        if (qNo) {
          this.bookingNumber = qNo.trim();
          this.searchedBooking = this.bookingNumber;
        }
        if (isUuid && qId) {
          this.selectedBookingId = qId.trim();
          this.loading = true;
          this.noDataFound = false;
          this.bookingDetails = null;
          this.cdr.markForCheck();
          this.fetchBookingDetails(this.selectedBookingId);
        } else if (this.bookingNumber || qId) {
          if (!this.bookingNumber && qId) {
            this.bookingNumber = qId.trim();
          }
          this.onSearch();
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ── Date Formatter ─────────────────────────────────────────────────────────
  fmt(dateStr: string | null | undefined): string {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr.replace(' ', 'T'));
      if (isNaN(d.getTime())) return dateStr;
      const day = d.getDate();
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = monthNames[d.getMonth()];
      const year = d.getFullYear();
      const hours = String(d.getHours()).padStart(2, '0');
      const mins = String(d.getMinutes()).padStart(2, '0');
      return `${day} ${month} ${year}, ${hours}:${mins}`;
    } catch {
      return dateStr;
    }
  }

  // ── Dropdown Transforms ────────────────────────────────────────────────────
  customerTransform = (res: any): any[] => {
    const rows = res?.data?.data || [];
    return rows.map((item: any) => ({
      id: item.id,
      nameCode: item.nameCode || `${item.name} (${item.code})`,
      code: item.code,
      name: item.name
    }));
  };

  bookingTransform = (res: any): any[] => {
    const rows = res?.data?.data || [];
    return rows.map((item: any) => {
      const gcs: Array<{ id: string; gcNumber: string }> = [];
      if (Array.isArray(item.gcs)) {
        for (const g of item.gcs) {
          const num = (typeof g === 'string' ? g : (g?.gcNumber || g?.number || g?.cnNumber || ''))?.trim();
          const gId = typeof g === 'object' && g ? (g.id || '') : '';
          if (num && !gcs.some(x => x.gcNumber === num)) {
            gcs.push({ id: gId, gcNumber: num });
          }
        }
      }
      if (item.gcNumber) {
        const parts = String(item.gcNumber).split(',').map((s: string) => s.trim()).filter(Boolean);
        for (const p of parts) {
          if (!gcs.some(x => x.gcNumber === p)) {
            gcs.push({ id: '', gcNumber: p });
          }
        }
      }
      const cnSuffix = gcs.length === 1 ? ` — ${gcs[0].gcNumber}` : (gcs.length > 1 ? ` — ${gcs.length} CNs (${gcs[0].gcNumber}…)` : '');
      return {
        id: item.id,
        bookingNo: `${item.bookingNo}${cnSuffix}`,
        rawBookingNo: item.bookingNo,
        gcNumber: gcs[0]?.gcNumber || item.gcNumber || '',
        gcs,
        customerId: item.customerId
      };
    });
  };

  // ── Customer Handlers ──────────────────────────────────────────────────────
  onCustomerSelect(option: any): void {
    this.selectedCustomerId = option?.id ?? null;
    this.selectedCustomerData = option ?? null;
    this.selectedBookingId = null;
    this.selectedBookingData = null;

    if (!this.bookingInputDirty) {
      this.bookingNumber = '';
    }

    this.bookingPayload = {
      sortBy: 'brDateTime',
      sortOrder: 'desc',
      include: {
        gcs: {
          select: {
            id: true,
            gcNumber: true
          }
        }
      },
      ...(this.selectedCustomerId ? { filters: { customerId: { equals: this.selectedCustomerId } } } : {})
    };

    this.cdr.markForCheck();
  }

  onCustomerChange(value: string | null): void {
    if (!value) {
      this.onCustomerSelect(null);
    }
  }

  // ── Booking Handlers ───────────────────────────────────────────────────────
  onBookingSelect(option: any): void {
    this.selectedBookingId = option?.id ?? null;
    this.selectedBookingData = option ?? null;

    if (!option) {
      if (!this.bookingInputDirty) {
        this.bookingNumber = '';
      }
      this.cdr.markForCheck();
      return;
    }

    if (!this.selectedCustomerId && option.customerId) {
      this.selectedCustomerId = option.customerId;
    }

    this.bookingNumber = option.rawBookingNo || option.bookingNo || '';
    this.cdr.markForCheck();
  }

  onBookingChange(value: string | null): void {
    if (!value) {
      this.onBookingSelect(null);
    }
  }

  onBookingInput(): void {
    this.bookingInputDirty = !!this.bookingNumber.trim();
    this.selectedBookingId = null;
  }

  onBookingKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      this.onSearch();
    }
  }

  clearBooking(): void {
    this.bookingNumber = '';
    this.bookingInputDirty = false;
    this.selectedBookingId = null;
    this.cdr.markForCheck();
  }

  get canSearch(): boolean {
    return (!!this.bookingNumber.trim() || !!this.selectedBookingId) && !this.loading;
  }

  toggleSearchPanel(): void {
    this.searchPanelCollapsed = !this.searchPanelCollapsed;
    this.cdr.markForCheck();
  }

  resetSearch(): void {
    this.selectedCustomerId = null;
    this.selectedCustomerData = null;
    this.selectedBookingId = null;
    this.selectedBookingData = null;
    this.bookingNumber = '';
    this.bookingInputDirty = false;
    this.bookingPayload = {
      sortBy: 'brDateTime',
      sortOrder: 'desc',
      include: {
        gcs: {
          select: {
            id: true,
            gcNumber: true
          }
        }
      }
    };
    this.bookingDetails = null;
    this.searched = false;
    this.noDataFound = false;
    this.searchPanelCollapsed = false;
    this.searchedBooking = '';
    this.searchedCustomerLabel = '';
    this.cnFilterText = '';
    this.detailsExpanded = false;

    if (this.route.snapshot.queryParamMap.keys.length > 0) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: {},
        replaceUrl: true
      });
    }

    this.cdr.markForCheck();
  }

  quickTrackBooking(num: string): void {
    this.bookingNumber = num;
    this.bookingInputDirty = true;
    this.onSearch();
  }

  // ── Search Action ──────────────────────────────────────────────────────────
  onSearch(): void {
    const query = this.bookingNumber.trim();
    if (!query && !this.selectedBookingId) return;

    this.loading = true;
    this.noDataFound = false;
    this.bookingDetails = null;
    this.cdr.markForCheck();

    this.searchedBooking = query || this.selectedBookingData?.rawBookingNo || this.selectedBookingData?.bookingNo || '';
    this.searchedCustomerLabel = this.selectedCustomerData?.nameCode || this.selectedCustomerData?.name || '';

    // If we already have the UUID
    if (this.selectedBookingId) {
      this.fetchBookingDetails(this.selectedBookingId);
      return;
    }

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(query);
    if (isUuid) {
      this.fetchBookingDetails(query);
      return;
    }

    // Search booking by bookingNo
    this.visibilityService.searchBooking({
      filters: { bookingNo: { equals: query } },
      select: { id: true, bookingNo: true, customerId: true }
    }).pipe(
      catchError(() => of(null))
    ).subscribe({
      next: (res: any) => {
        const rows = res?.data?.data || res?.data || [];
        const found = rows.find((r: any) => (r.bookingNo || '').toLowerCase() === query.toLowerCase()) || rows[0];

        if (found?.id) {
          this.fetchBookingDetails(found.id);
        } else {
          this.visibilityService.searchBooking({
            searchKey: query,
            select: { id: true, bookingNo: true, customerId: true }
          }).pipe(
            catchError(() => of(null))
          ).subscribe({
            next: (searchRes: any) => {
              const searchRows = searchRes?.data?.data || searchRes?.data || [];
              const match = searchRows.find((r: any) => (r.bookingNo || '').toLowerCase() === query.toLowerCase()) || searchRows[0];
              if (match?.id) {
                this.fetchBookingDetails(match.id);
              } else {
                this.handleNoData();
              }
            },
            error: () => this.handleNoData()
          });
        }
      },
      error: () => this.handleNoData()
    });
  }

  private fetchBookingDetails(id: string): void {
    this.visibilityService.getBookingDetails(id, BOOKING_DETAILS_PAYLOAD).pipe(
      catchError(() => of(null))
    ).subscribe({
      next: (res: any) => {
        const raw = res?.data?.data || res?.data || null;
        if (raw) {
          this.processBookingData(raw);
          this.noDataFound = false;
        } else {
          this.handleNoData();
        }
        this.searched = true;
        this.loading = false;
        this.searchPanelCollapsed = !this.noDataFound;
        this.cdr.markForCheck();
      },
      error: () => {
        this.handleNoData();
        this.searched = true;
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private handleNoData(): void {
    this.noDataFound = true;
    this.bookingDetails = null;
    this.searched = true;
    this.loading = false;
    this.searchPanelCollapsed = false;
    this.cdr.markForCheck();
  }

  // ── Process Booking & CN Progress (REAL & DYNAMIC) ─────────────────────────
  private processBookingData(raw: any): void {
    if (raw.bookingNo) {
      this.bookingNumber = raw.bookingNo;
      this.searchedBooking = raw.bookingNo;
    }
    if (raw.id) {
      this.selectedBookingId = raw.id;
      this.selectedBookingData = {
        id: raw.id,
        bookingNo: raw.bookingNo,
        rawBookingNo: raw.bookingNo,
        customerId: raw.customerId
      };
    }
    if (raw.customerId) {
      this.selectedCustomerId = raw.customerId;
    }
    if (raw.customer) {
      this.selectedCustomerData = {
        id: raw.customer.id || raw.customerId,
        nameCode: raw.customer.nameCode || `${raw.customer.name} (${raw.customer.code})`,
        name: raw.customer.name,
        code: raw.customer.code
      };
      this.searchedCustomerLabel = this.selectedCustomerData.nameCode;
    }

    const rawJobs: any[] = Array.isArray(raw.bookingJobs) ? raw.bookingJobs : [];
    const rawShipments: any[] = Array.isArray(raw.shipmentDetails) ? raw.shipmentDetails : [];
    const rawArticles: any[] = Array.isArray(raw.articles) ? raw.articles : [];
    const rawInvoices: any[] = Array.isArray(raw.invoice) ? raw.invoice : [];
    const rawCharges: any[] = Array.isArray(raw.Charge) ? raw.Charge : [];
    const rawInstructions: any[] = Array.isArray(raw.instructions) ? raw.instructions : [];

    // 1. Gather all unique GCs / CNs
    const gcMap = new Map<string, string>();
    if (Array.isArray(raw.gcs)) {
      for (const g of raw.gcs) {
        if (g?.id && g?.gcNumber) {
          gcMap.set(g.id, g.gcNumber);
        }
      }
    }

    // Inspect bookingJobs for gc references
    for (const j of rawJobs) {
      if (j.gcId && !gcMap.has(j.gcId)) {
        const num = j.gc?.gcNumber || j.gcNumber || 'CN';
        gcMap.set(j.gcId, num);
      }
    }

    // Fallback if gcNumber is directly on booking
    if (gcMap.size === 0 && raw.gcNumber) {
      const parts = String(raw.gcNumber).split(',').map((s: string) => s.trim()).filter(Boolean);
      parts.forEach((p, idx) => {
        gcMap.set(raw.gcId || `gc-${idx}`, p);
      });
    }

    // Full Execution Plan: All booking jobs in sequence
    const allJobs: BookingJobLeg[] = rawJobs
      .slice()
      .sort((a, b) => (a.sequence || 0) - (b.sequence || 0))
      .map(j => ({
        id: j.id,
        gcId: j.gcId,
        gcNumber: gcMap.get(j.gcId) || j.gc?.gcNumber || j.gcNumber || '',
        jobName: j.jobName || j.descriptions || 'Job',
        descriptions: j.descriptions || '',
        legBehavior: j.legBehavior || '',
        from: j.from || '',
        to: j.to || '',
        status: j.status || 'Not_Due',
        sequence: j.sequence || 1,
        distance: j.distance,
        tripId: j.tripId || null,
        totalPackages: j.totalPackages,
        totalWeight: j.totalWeight,
        totalVolume: j.totalVolume,
        startDate: j.startDate,
        endDate: j.endDate,
        mode: j.mode || 'Road'
      }));

    // 2. Build individual CN Cards with actual job sequences
    const cnCards: BookingCnCard[] = [];
    gcMap.forEach((gcNumber, gcId) => {
      const jobsForCn: BookingJobLeg[] = rawJobs
        .filter(j => j.gcId === gcId)
        .sort((a, b) => (a.sequence || 0) - (b.sequence || 0))
        .map(j => ({
          id: j.id,
          gcId: j.gcId,
          jobName: j.jobName || j.descriptions || 'Job',
          descriptions: j.descriptions || '',
          legBehavior: j.legBehavior || '',
          from: j.from || '',
          to: j.to || '',
          status: j.status || 'Not_Due',
          sequence: j.sequence || 1,
          distance: j.distance,
          tripId: j.tripId || null,
          totalPackages: j.totalPackages,
          totalWeight: j.totalWeight,
          totalVolume: j.totalVolume,
          startDate: j.startDate,
          endDate: j.endDate,
          mode: j.mode || 'Road'
        }));

      // Calculate CN status and progress based on its actual jobs
      const totalJobs = jobsForCn.length;
      let completedScore = 0;
      let allCompleted = totalJobs > 0;
      let hasInProgress = false;
      let hasAssigned = false;
      let hasPickupDone = false;

      for (const j of jobsForCn) {
        const st = (j.status || '').toLowerCase().replace(/_/g, '');
        if (st === 'completed') {
          completedScore += 1;
          if ((j.legBehavior || '').toLowerCase() === 'pickup' || j.sequence === 1) {
            hasPickupDone = true;
          }
        } else {
          allCompleted = false;
          if (st === 'inprogress') {
            completedScore += 0.6;
            hasInProgress = true;
          } else if (st === 'assigned') {
            completedScore += 0.35;
            hasAssigned = true;
          } else if (st === 'due') {
            completedScore += 0.15;
          }
        }
      }

      let cnStatus = 'Booked';
      if (allCompleted && totalJobs > 0) {
        cnStatus = 'Delivered';
      } else if (hasInProgress) {
        cnStatus = 'In Transit';
      } else if (hasAssigned) {
        cnStatus = 'Trip Assigned';
      } else if (hasPickupDone) {
        cnStatus = 'In Transit';
      } else if (totalJobs > 0) {
        cnStatus = 'Scheduled';
      }

      const progressPercent = totalJobs === 0
        ? (raw.brStatus?.codeValue === 'Confirmed' ? 20 : 10)
        : Math.min(100, Math.round((completedScore / totalJobs) * 100));

      // Specific cargo items for this CN
      const cnShipments = rawShipments.filter(s => s.gcId === gcId);
      const cnArticles = rawArticles.filter(a => a.gcId === gcId);
      const cnInvoices = rawInvoices.filter(i => i.gcId === gcId);

      const cnPackages = cnShipments.reduce((acc, s) => acc + (Number(s.quantity) || 0), 0) ||
        jobsForCn[0]?.totalPackages || 0;
      const cnWeight = cnShipments.reduce((acc, s) => acc + (Number(s.totalWeight || s.weight) || 0), 0) ||
        jobsForCn[0]?.totalWeight || 0;
      const cnVolume = cnShipments.reduce((acc, s) => acc + (Number(s.totalVolume) || 0), 0) ||
        jobsForCn[0]?.totalVolume || 0;

      const origin = jobsForCn[0]?.from || raw.consignor?.city?.name || raw.bookingBranch?.nameCode || 'Origin';
      const destination = jobsForCn[jobsForCn.length - 1]?.to || raw.consignee?.city?.name || raw.deliveryBranch?.nameCode || 'Destination';

      cnCards.push({
        id: gcId,
        gcNumber,
        status: cnStatus,
        statusBadgeClass: this.getStatusBadgeClass(cnStatus),
        progressPercent,
        totalPackages: cnPackages,
        totalWeight: Number(cnWeight.toFixed(3)),
        weightUom: cnShipments[0]?.weightUom || 'KG',
        totalVolume: Math.round(cnVolume),
        volumeUom: cnShipments[0]?.volumeUom || 'CFT',
        originLocation: origin,
        destinationLocation: destination,
        jobs: jobsForCn,
        ghuItems: cnShipments,
        articles: cnArticles,
        invoices: cnInvoices,
        expanded: false
      });
    });

    // 3. Aggregate Job Execution Summary across entire Booking
    const totalJobs = rawJobs.length;
    let completedJobs = 0;
    let inProgressJobs = 0;
    let assignedJobs = 0;
    let dueJobs = 0;
    let notDueJobs = 0;

    for (const j of rawJobs) {
      const st = (j.status || '').toLowerCase().replace(/_/g, '');
      if (st === 'completed') completedJobs++;
      else if (st === 'inprogress') inProgressJobs++;
      else if (st === 'assigned') assignedJobs++;
      else if (st === 'due') dueJobs++;
      else notDueJobs++;
    }

    const jobSummary: JobExecutionSummary = {
      totalJobs,
      completedJobs,
      inProgressJobs,
      assignedJobs,
      dueJobs,
      notDueJobs
    };

    // Active Trips list
    const activeTrips: ActiveTripInfo[] = rawJobs
      .filter(j => !!j.tripId)
      .map(j => ({
        tripId: j.tripId,
        jobName: j.jobName || j.descriptions || 'Linehaul',
        status: j.status || 'Assigned',
        from: j.from,
        to: j.to,
        gcNumber: gcMap.get(j.gcId)
      }));

    // Accurate Mathematical Overall Progress
    const weightedJobScore = (completedJobs * 1.0) + (inProgressJobs * 0.6) + (assignedJobs * 0.35) + (dueJobs * 0.15);
    const overallProgress = totalJobs > 0
      ? Math.min(100, Math.round((weightedJobScore / totalJobs) * 100))
      : (raw.brStatus?.codeValue === 'Confirmed' ? 20 : 10);

    // 4. REAL DYNAMIC LIFECYCLE MILESTONES (Directly derived from bookingJobs data)
    const pickupJobs = rawJobs.filter(j =>
      (j.legBehavior || '').toLowerCase() === 'pickup' ||
      (j.jobName || '').toLowerCase().includes('pickup') ||
      (j.descriptions || '').toLowerCase().includes('pickup')
    );

    const linehaulJobs = rawJobs.filter(j =>
      (j.legBehavior || '').toLowerCase() === 'linehaul' ||
      (j.jobName || '').toLowerCase().includes('linehaul') ||
      (j.descriptions || '').toLowerCase().includes('linehaul')
    );

    const deliveryJobs = rawJobs.filter(j =>
      (j.legBehavior || '').toLowerCase() === 'delivery' ||
      (j.jobName || '').toLowerCase().includes('delivery') ||
      (j.descriptions || '').toLowerCase().includes('delivery')
    );

    // Dynamic Milestone 1: Booking Confirmation
    const isBookingConfirmed = (raw.brStatus?.codeValue || '').toLowerCase() === 'confirmed' || raw.submit || totalJobs > 0;
    const m1: OverallMilestone = {
      key: 'confirmed',
      title: this.t('label.bookingConfirmed', 'Booking Confirmed'),
      icon: 'pi pi-file-check',
      status: 'completed',
      statusBadge: raw.brStatus?.codeValue || 'Confirmed',
      dateText: this.fmt(raw.brDateTime || raw.createdAt),
      description: `${gcMap.size} ${gcMap.size === 1 ? 'Consignment' : 'Consignments'}`,
      metaBadge: raw.bookingNo
    };

    // Dynamic Milestone 2: Pickup & Origin Inward
    let m2: OverallMilestone;
    if (pickupJobs.length === 0) {
      const isDrop = raw.dropByConsignor;
      m2 = {
        key: 'pickup',
        title: this.t('label.pickupAndInward', 'Pickup & Inward'),
        icon: 'pi pi-box',
        status: 'completed',
        statusBadge: isDrop ? 'Consignor Drop' : 'Inward Staged',
        dateText: this.fmt(raw.pickupDateTime || raw.brDateTime),
        description: isDrop ? `Inward at ${raw.bookingBranch?.nameCode || 'Origin Hub'}` : 'Consignment staged at origin hub',
        metaBadge: 'Origin Inward'
      };
    } else {
      const pCompleted = pickupJobs.filter(j => (j.status || '').toLowerCase() === 'completed');
      const pInProgress = pickupJobs.filter(j => (j.status || '').toLowerCase() === 'in_progress');
      if (pCompleted.length === pickupJobs.length) {
        const lastEnded = pCompleted[pCompleted.length - 1]?.endDate || pCompleted[0]?.startDate;
        m2 = {
          key: 'pickup',
          title: this.t('label.pickupAndInward', 'Pickup & Inward'),
          icon: 'pi pi-box',
          status: 'completed',
          statusBadge: 'Completed',
          dateText: this.fmt(lastEnded),
          description: 'Pickup completed',
          metaBadge: '100% Inward'
        };
      } else if (pInProgress.length > 0) {
        m2 = {
          key: 'pickup',
          title: this.t('label.pickupAndInward', 'Pickup & Inward'),
          icon: 'pi pi-box',
          status: 'current',
          statusBadge: 'In Progress',
          dateText: this.fmt(pInProgress[0]?.startDate),
          description: 'Dispatched for pickup',
          metaBadge: 'Active Pickup'
        };
      } else {
        m2 = {
          key: 'pickup',
          title: this.t('label.pickupAndInward', 'Pickup & Inward'),
          icon: 'pi pi-box',
          status: 'upcoming',
          statusBadge: 'Due for Pickup',
          dateText: this.fmt(raw.pickupDateTime),
          description: 'Awaiting vehicle allocation',
          metaBadge: 'Scheduled'
        };
      }
    }

    // Dynamic Milestone 3: Linehaul Inter-Hub Movement
    let m3: OverallMilestone;
    if (linehaulJobs.length === 0) {
      m3 = {
        key: 'linehaul',
        title: this.t('label.linehaulTransit', 'Linehaul / Hub Transit'),
        icon: 'pi pi-truck',
        status: m2.status === 'completed' ? 'completed' : 'upcoming',
        statusBadge: 'Direct Route',
        dateText: 'Direct delivery corridor',
        description: 'No intermediate hub linehaul required',
        metaBadge: 'Direct Leg'
      };
    } else {
      const lhCompleted = linehaulJobs.filter(j => (j.status || '').toLowerCase() === 'completed');
      const lhInProgress = linehaulJobs.filter(j => (j.status || '').toLowerCase() === 'in_progress');
      const lhAssigned = linehaulJobs.filter(j => (j.status || '').toLowerCase() === 'assigned');
      const lhDue = linehaulJobs.filter(j => (j.status || '').toLowerCase() === 'due');

      if (lhCompleted.length === linehaulJobs.length) {
        m3 = {
          key: 'linehaul',
          title: this.t('label.linehaulTransit', 'Linehaul / Hub Transit'),
          icon: 'pi pi-truck',
          status: 'completed',
          statusBadge: 'Completed',
          dateText: this.fmt(lhCompleted[lhCompleted.length - 1]?.endDate),
          description: 'Arrived at delivery hub',
          metaBadge: 'Arrived at Hub'
        };
      } else if (lhInProgress.length > 0) {
        const activeJob = lhInProgress[0];
        m3 = {
          key: 'linehaul',
          title: this.t('label.linehaulTransit', 'Linehaul / Hub Transit'),
          icon: 'pi pi-truck',
          status: 'current',
          statusBadge: 'In Transit',
          dateText: activeJob?.startDate ? this.fmt(activeJob.startDate) : '',
          description: activeJob?.from && activeJob?.to ? `${activeJob.from} → ${activeJob.to}` : 'Consignments moving between hubs',
          metaBadge: 'Moving on Road'
        };
      } else if (lhAssigned.length > 0) {
        const activeJob = lhAssigned[0];
        m3 = {
          key: 'linehaul',
          title: this.t('label.linehaulTransit', 'Linehaul / Hub Transit'),
          icon: 'pi pi-truck',
          status: 'current',
          statusBadge: 'Trip Assigned',
          dateText: activeJob?.startDate ? this.fmt(activeJob.startDate) : '',
          description: activeJob?.from && activeJob?.to ? `${activeJob.from} → ${activeJob.to}` : 'Vehicle allocated for transit',
          metaBadge: 'Vehicle Assigned'
        };
      } else if (lhDue.length > 0) {
        m3 = {
          key: 'linehaul',
          title: this.t('label.linehaulTransit', 'Linehaul / Hub Transit'),
          icon: 'pi pi-truck',
          status: 'upcoming',
          statusBadge: 'Queued',
          dateText: 'At Dispatch Hub',
          description: 'Awaiting departure',
          metaBadge: 'Queued'
        };
      } else {
        m3 = {
          key: 'linehaul',
          title: this.t('label.linehaulTransit', 'Linehaul / Hub Transit'),
          icon: 'pi pi-truck',
          status: 'upcoming',
          statusBadge: 'Scheduled',
          dateText: 'Scheduled',
          description: 'Pending preceding leg',
          metaBadge: 'Scheduled'
        };
      }
    }

    // Dynamic Milestone 4: Out for Delivery
    let m4: OverallMilestone;
    if (deliveryJobs.length === 0) {
      m4 = {
        key: 'delivery',
        title: this.t('label.outForDelivery', 'Out for Delivery'),
        icon: 'pi pi-send',
        status: m3.status === 'completed' ? 'current' : 'upcoming',
        statusBadge: 'Direct Destination',
        dateText: 'Local delivery leg',
        description: 'Consignee delivery corridor',
        metaBadge: 'Final Leg'
      };
    } else {
      const delCompleted = deliveryJobs.filter(j => (j.status || '').toLowerCase() === 'completed');
      const delInProgress = deliveryJobs.filter(j => (j.status || '').toLowerCase() === 'in_progress');
      const delDue = deliveryJobs.filter(j => (j.status || '').toLowerCase() === 'due');

      if (delCompleted.length === deliveryJobs.length) {
        m4 = {
          key: 'delivery',
          title: this.t('label.outForDelivery', 'Out for Delivery'),
          icon: 'pi pi-send',
          status: 'completed',
          statusBadge: 'Delivered',
          dateText: this.fmt(delCompleted[delCompleted.length - 1]?.endDate),
          description: 'Delivered to consignee',
          metaBadge: 'Completed'
        };
      } else if (delInProgress.length > 0) {
        m4 = {
          key: 'delivery',
          title: this.t('label.outForDelivery', 'Out for Delivery'),
          icon: 'pi pi-send',
          status: 'current',
          statusBadge: 'Out for Delivery',
          dateText: this.fmt(delInProgress[0]?.startDate),
          description: 'Dispatched for final delivery',
          metaBadge: 'Last Mile'
        };
      } else if (delDue.length > 0) {
        m4 = {
          key: 'delivery',
          title: this.t('label.outForDelivery', 'Out for Delivery'),
          icon: 'pi pi-send',
          status: 'upcoming',
          statusBadge: 'At Delivery Hub',
          dateText: 'Ready for dispatch',
          description: 'Arrived at destination branch',
          metaBadge: 'Ready'
        };
      } else {
        m4 = {
          key: 'delivery',
          title: this.t('label.outForDelivery', 'Out for Delivery'),
          icon: 'pi pi-send',
          status: 'upcoming',
          statusBadge: 'Scheduled',
          dateText: 'Scheduled',
          description: 'Pending hub arrival',
          metaBadge: 'Pending'
        };
      }
    }

    // Dynamic Milestone 5: Delivered & Closure
    let m5: OverallMilestone;
    const isAllFullyDelivered = (deliveryJobs.length > 0 && deliveryJobs.every(j => (j.status || '').toLowerCase() === 'completed')) ||
      (raw.brStatus?.codeValue || '').toLowerCase() === 'completed';

    if (isAllFullyDelivered) {
      m5 = {
        key: 'completed',
        title: this.t('label.delivered', 'Delivered & Completed'),
        icon: 'pi pi-check-circle',
        status: 'completed',
        statusBadge: 'Closed',
        dateText: this.fmt(deliveryJobs[deliveryJobs.length - 1]?.endDate || raw.updateAt),
        description: 'Booking closed',
        metaBadge: 'Completed'
      };
    } else {
      m5 = {
        key: 'completed',
        title: this.t('label.delivered', 'Delivered & Completed'),
        icon: 'pi pi-check-circle',
        status: 'upcoming',
        statusBadge: 'Pending',
        dateText: (raw.edd || raw.rdd) ? `ETA: ${this.fmt(raw.edd || raw.rdd)}` : 'Scheduled',
        description: 'In pipeline',
        metaBadge: 'In Pipeline'
      };
    }

    const milestones: OverallMilestone[] = [m1, m2, m3, m4, m5];

    // Overall Status
    const overallStatus = isAllFullyDelivered
      ? 'Delivered'
      : (inProgressJobs > 0 || assignedJobs > 0 ? 'In Transit' : (raw.brStatus?.codeValue || 'Confirmed'));

    this.bookingDetails = {
      id: raw.id,
      bookingNo: raw.bookingNo || this.searchedBooking,
      brDateTime: raw.brDateTime || raw.createdAt || '',
      customerName: raw.customer?.name || raw.customerName || 'N/A',
      customerCode: raw.customer?.code || raw.customerCode || '',
      customerId: raw.customerId || '',
      billingPartyName: raw.billingParty?.name,
      billingPartyCode: raw.billingParty?.customerCode,
      status: overallStatus,
      statusBadgeClass: this.getStatusBadgeClass(overallStatus),
      serviceType: raw.transportServiceType?.nameCode || raw.transportServiceType?.description || 'Commercial Transportation',
      bookingBranchName: raw.bookingBranch?.nameCode || raw.bookingBranch?.id || '',
      servingBranchName: raw.servingBranch?.nameCode || '',
      deliveryBranchName: raw.deliveryBranch?.nameCode || '',
      originName: raw.consignor?.city?.name || raw.bookingBranch?.nameCode || 'Origin',
      destinationName: raw.consignee?.city?.name || raw.deliveryBranch?.nameCode || 'Destination',
      consignor: {
        name: raw.consignor?.name || raw.consignorName || 'Consignor',
        code: raw.consignor?.code || raw.consignorCode || '',
        address: raw.consignor?.address1 || raw.consignorAddress || '',
        city: raw.consignor?.city?.name || '',
        contactPerson: raw.consignor?.contactPerson || '',
        phone: raw.consignor?.contactPhone || '',
        email: raw.consignor?.contactEmail || ''
      },
      consignee: {
        name: raw.consignee?.name || raw.consigneeName || 'Consignee',
        code: raw.consignee?.code || raw.consigneeCode || '',
        address: raw.consignee?.address1 || raw.consigneeAddress || '',
        city: raw.consignee?.city?.name || '',
        contactPerson: raw.consignee?.contactPerson || '',
        phone: raw.consignee?.contactPhone || '',
        email: raw.consignee?.contactEmail || ''
      },
      totalPackages: raw.totalPackages || 0,
      totalWeight: Number((raw.totalWeight || 0).toFixed(3)),
      weightUom: rawShipments[0]?.weightUom || 'Ton',
      totalVolume: Math.round(raw.totalVolume || 0),
      volumeUom: rawShipments[0]?.volumeUom || 'CFT',
      totalDistance: raw.totalDistance ? `${raw.totalDistance} KM` : '—',
      rdd: raw.rdd,
      edd: raw.edd,
      pickupDateTime: raw.pickupDateTime,
      overallProgress,
      milestones,
      jobSummary,
      activeTrips,
      allJobs,
      cns: cnCards,
      totalCnsCount: cnCards.length,
      completedCnsCount: cnCards.filter(c => c.status === 'Delivered').length,
      inTransitCnsCount: cnCards.filter(c => c.status === 'In Transit' || c.status === 'Trip Assigned').length,
      dueCnsCount: cnCards.filter(c => c.status === 'Booked' || c.status === 'Scheduled').length,
      shipmentDetails: rawShipments,
      articles: rawArticles,
      invoices: rawInvoices,
      charges: rawCharges,
      instructions: rawInstructions
    };

    this.cdr.markForCheck();
  }

  // ── Execution Plan Modal ───────────────────────────────────────────────────
  openExecutionPlanModal(): void {
    this.showExecutionPlanModal = true;
    this.cdr.markForCheck();
  }

  closeExecutionPlanModal(): void {
    this.showExecutionPlanModal = false;
    this.cdr.markForCheck();
  }

  // ── Filtered CNs ───────────────────────────────────────────────────────────
  get filteredCns(): BookingCnCard[] {
    if (!this.bookingDetails) return [];
    const term = this.cnFilterText.trim().toLowerCase();
    if (!term) return this.bookingDetails.cns;
    return this.bookingDetails.cns.filter(c =>
      c.gcNumber.toLowerCase().includes(term) ||
      c.status.toLowerCase().includes(term) ||
      c.originLocation.toLowerCase().includes(term) ||
      c.destinationLocation.toLowerCase().includes(term)
    );
  }

  // ── CN Card Actions ────────────────────────────────────────────────────────
  toggleCnExpand(cn: BookingCnCard): void {
    cn.expanded = !cn.expanded;
    this.cdr.markForCheck();
  }

  trackCn(cnNumber: string): void {
    if (!cnNumber) return;
    this.router.navigate(['/visibility/cn-tracking'], {
      queryParams: { cnNumber }
    });
  }

  copyText(text: string, id: string): void {
    if (!text) return;
    navigator.clipboard.writeText(text);
    this.copiedItem = id;
    this.cdr.markForCheck();
    setTimeout(() => {
      this.copiedItem = null;
      this.cdr.markForCheck();
    }, 1800);
  }

  // ── Details Tabs ───────────────────────────────────────────────────────────
  toggleDetails(): void {
    this.detailsExpanded = !this.detailsExpanded;
    this.cdr.markForCheck();
  }

  setDetailsTab(tab: BookingDetailsTab): void {
    this.activeDetailsTab = tab;
    this.cdr.markForCheck();
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  getStatusBadgeClass(status: string): string {
    const s = (status || '').toLowerCase().replace(/_/g, ' ');
    if (s.includes('deliver') || s.includes('complete') || s.includes('closed')) return 'status-delivered';
    if (s.includes('transit') || s.includes('linehaul') || s.includes('moving') || s.includes('out for')) return 'status-transit';
    if (s.includes('confirm') || s.includes('booked') || s.includes('assign')) return 'status-confirmed';
    if (s.includes('due') || s.includes('schedule') || s.includes('ready')) return 'status-due';
    if (s.includes('cancel') || s.includes('fail') || s.includes('delay')) return 'status-exception';
    return 'status-default';
  }

  getJobStatusClass(status: string): string {
    const s = (status || '').toLowerCase().replace(/_/g, '');
    if (s === 'completed') return 'job-completed';
    if (s === 'inprogress') return 'job-in-progress';
    if (s === 'assigned') return 'job-assigned';
    if (s === 'due') return 'job-due';
    return 'job-not-due';
  }
}
