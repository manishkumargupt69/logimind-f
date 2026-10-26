import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { DialogModule } from 'primeng/dialog';
import { ProgressBarModule } from 'primeng/progressbar';
import { forkJoin, of, Observable } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { TranslationService } from '@/core/i18n/translation.service';
import { VisibilityService } from '@/pages/visibility/cn-tracking.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { UtilityService } from '@/layout/service/utility.service';
import { BOOKING_ENDPOINTS, CUSTOMER_ENDPOINTS } from '@/apiEndPoint';
import { CnTrackingModel } from '@/pages/visibility/cn-tracking-ui/cn-tracking-ui.component';
import { GC_DETAILS_PAYLOAD } from './order-tracking.payload';
import {
  TelemetryData,
  TelemetryJobStep,
  TelemetryTrip,
  TelemetryStagedCn,
  TelemetryGhuManifestItem,
  TelemetryDeclaredArticle
} from '../order-tracking.model';

export interface TrackingRouteStop {
  id: string | number;
  sequence: number;
  title: string;
  location: string;
  dateTime?: string;
  status: 'completed' | 'current' | 'upcoming';
  description?: string;
  actionType?: string;
  distance?: string;
  isTruckHere?: boolean;
}

export interface CoExistingCn {
  cnNumber: string;
  status: string;
  packages: number;
  weight: string;
  isCurrent: boolean;
  pickupLocation: string;
  destinationLocation: string;
}

export type DetailsTab = 'ghu' | 'articles' | 'addresses' | 'docs';

@Component({
  selector: 'app-order-tracking',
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
    LazyDropdownComponent,
    SortableFilterTableComponent
  ],
  providers: [VisibilityService],
  templateUrl: './order-tracking.component.html',
  styleUrl: './order-tracking.component.scss'
})
export class OrderTrackingComponent implements OnInit {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private readonly visibilityService = inject(VisibilityService);
  private readonly utilityService = inject(UtilityService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  // ── Endpoints ─────────────────────────────────────────────────────────────
  readonly customerEndpoint = CUSTOMER_ENDPOINTS.GET_ALL;
  readonly bookingEndpoint = BOOKING_ENDPOINTS.GET_ALL;

  // ── Customer ───────────────────────────────────────────────────────────────
  customerPayload: any = { sortBy: 'nameCode', sortOrder: 'asc' };
  selectedCustomerId: string | null = null;
  selectedCustomerData: any = null;

  // ── Booking ────────────────────────────────────────────────────────────────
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
  bookingCnOptions: Array<{ label: string; value: string; id?: string }> = [];
  selectedCnId: string | null = null;

  // ── CN input ───────────────────────────────────────────────────────────────
  cnNumber = '';
  cnInputDirty = false;

  // ── Search & Panel State ───────────────────────────────────────────────────
  loading = false;
  searched = false;
  noDataFound = false;
  searchPanelCollapsed = false;

  // ── Collapsed bar snapshot ─────────────────────────────────────────────────
  searchedCn = '';
  searchedCustomerLabel = '';
  searchedBookingLabel = '';

  // ── Tracking Result Data ───────────────────────────────────────────────────
  trackingData: CnTrackingModel | null = null;
  telemetryData: TelemetryData | null = null;
  routeStops: TrackingRouteStop[] = [];
  activeJobIndex = 0;       // Stop currently selected for inspection
  truckStopIndex = 0;       // Stop where truck physically resides
  coExistingCns: CoExistingCn[] = [];

  // ── Collapsible Card State ─────────────────────────────────────────────────
  detailsExpanded = false;   // Collapsed by default for single-page no-scroll fit
  activeDetailsTab: DetailsTab = 'ghu';
  copiedCn = false;

  // ── Article Search in Details ──────────────────────────────────────────────
  articleSearch = '';

  // ── DEPS & GHU History State ───────────────────────────────────────────────
  showCnDepsPopup = false;
  loadingCnDeps = false;
  cnDepsHistoryList: any[] = [];
  cnGhuSerialList: Array<{ ghuName: string; serialNo: string; shipmentId?: string; ghuId?: string }> = [];
  selectedGhuFilter: string | null = null;
  activeHistoryImage: string | null = null;
  historyTableColumns: SortableFilterColumn[] = [];

  get filteredDepsHistoryList(): any[] {
    if (!this.selectedGhuFilter) {
      return this.cnDepsHistoryList;
    }
    const filter = this.selectedGhuFilter.toLowerCase().trim();
    return this.cnDepsHistoryList.filter(item => {
      const pkgs: string[] = Array.isArray(item.packageNumbers) ? item.packageNumbers : [item.packageNumbers || ''];
      return pkgs.some(p => String(p).toLowerCase().includes(filter));
    });
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.historyTableColumns = [
      { key: 'seq', header: this.t('label.seq', 'Seq'), width: '55px', align: 'center', sortable: false, filterable: false },
      { key: 'depsCaseNumber', header: this.t('label.caseNumber', 'Case No.'), minWidth: '110px', sortable: true, filterable: true },
      { key: 'depsIncidentNumber', header: this.t('label.incidentNumber', 'Incident No.'), minWidth: '110px', sortable: true, filterable: true },
      { key: 'packageNumbers', header: this.t('label.ghuNumber', 'GHU / Serial'), minWidth: '120px', sortable: true, filterable: true, getValue: (r: any) => (Array.isArray(r.packageNumbers) ? r.packageNumbers.join(', ') : (r.packageNumbers || r.ghuSerialNo || '-')) },
      { key: 'locationEvent', header: this.t('label.locationEvent', 'Location / Event'), minWidth: '140px', sortable: true, filterable: true, getValue: (r: any) => `${r.incidentEvent || ''} ${r.incidentLocation ? '@ ' + r.incidentLocation : ''}`.trim() || '-' },
      { key: 'incidentDateTime', header: this.t('label.incidentDate', 'Incident Date'), minWidth: '140px', sortable: true, filterable: true, getValue: (r: any) => r.incidentDateTime ? new Date(r.incidentDateTime).toLocaleDateString() : '-' },
      { key: 'incidentReportingDateTime', header: this.t('label.reportedDate', 'Reported Date'), minWidth: '140px', sortable: true, filterable: true, getValue: (r: any) => r.incidentReportingDateTime ? new Date(r.incidentReportingDateTime).toLocaleDateString() : '-' },
      { key: 'depsType', header: this.t('label.type', 'Type'), width: '90px', align: 'center', sortable: true, filterable: true },
      { key: 'damageType', header: this.t('label.damageType', 'Damage Type'), minWidth: '110px', sortable: true, filterable: true },
      { key: 'damageSeverity', header: this.t('label.severity', 'Severity'), width: '95px', align: 'center', sortable: true, filterable: true },
      { key: 'damageRemark', header: this.t('label.remarks', 'Remarks'), minWidth: '130px', sortable: true, filterable: true },
      { key: 'images', header: this.t('label.images', 'Images'), width: '90px', align: 'center', sortable: false, filterable: false }
    ];
    const handleQueryParams = (params: any) => {
      const queryCn =
        params?.get('cnNumber') ||
        params?.get('gcNumber') ||
        params?.get('cn') ||
        params?.get('number');

      if (queryCn) {
        this.cnNumber = queryCn.trim();
        this.cnInputDirty = true;
        this.searchedCn = this.cnNumber;
        const queryId = params?.get('id') || params?.get('gcId');
        if (queryId) {
          this.selectedCnId = queryId;
        }
        this.cdr.markForCheck();
        this.onSearch();
      } else if (!this.searched) {
        this.resetSearch();
      }
    };

    handleQueryParams(this.route.snapshot.queryParamMap);

    this.route.queryParamMap.subscribe(params => {
      const queryCn =
        params?.get('cnNumber') ||
        params?.get('gcNumber') ||
        params?.get('cn') ||
        params?.get('number');

      if (queryCn && queryCn.trim() !== this.searchedCn) {
        handleQueryParams(params);
      }
    });
  }

  // ── Response Transforms ────────────────────────────────────────────────────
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
    this.bookingCnOptions = [];
    this.selectedCnId = null;
    if (!this.cnInputDirty) {
      this.cnNumber = '';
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
    this.bookingCnOptions = [];
    this.selectedCnId = null;

    if (!option) {
      if (!this.cnInputDirty) {
        this.cnNumber = '';
      }
      this.cdr.markForCheck();
      return;
    }

    if (!this.selectedCustomerId && option.customerId) {
      this.selectedCustomerId = option.customerId;
    }

    const gcs: Array<{ id: string; gcNumber: string }> = Array.isArray(option.gcs) && option.gcs.length
      ? option.gcs
      : (option.gcNumber ? [{ id: '', gcNumber: option.gcNumber }] : []);

    this.bookingCnOptions = gcs.map(g => ({
      label: g.gcNumber,
      value: g.gcNumber,
      id: g.id
    }));

    if (gcs.length > 0) {
      this.cnNumber = gcs[0].gcNumber;
      this.selectedCnId = gcs[0].id || null;
    } else {
      this.cnNumber = '';
      this.selectedCnId = null;
    }

    this.cdr.markForCheck();
  }

  onBookingChange(value: string | null): void {
    if (!value) {
      this.onBookingSelect(null);
    }
  }

  onBookingCnSelect(val: any): void {
    const rawVal = typeof val === 'string' ? val : (val?.value || '');
    this.cnNumber = rawVal;
    const match = this.bookingCnOptions.find(o => o.value === rawVal || o.label === rawVal);
    this.selectedCnId = match?.id || null;
    this.cdr.markForCheck();
  }

  onCnInput(): void {
    this.cnInputDirty = !!this.cnNumber.trim();
    this.selectedCnId = null;
  }

  onCnKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') this.onSearch();
  }

  clearCn(): void {
    this.cnNumber = '';
    this.cnInputDirty = false;
    this.selectedCnId = null;
    this.cdr.markForCheck();
  }

  get canSearch(): boolean {
    return !!this.cnNumber.trim() && !this.loading;
  }

  toggleSearchPanel(): void {
    this.searchPanelCollapsed = !this.searchPanelCollapsed;
    this.cdr.markForCheck();
  }

  quickTrack(cn: string): void {
    this.cnNumber = cn;
    this.cnInputDirty = true;
    this.onSearch();
  }

  resetSearch(): void {
    this.selectedCustomerId = null;
    this.selectedCustomerData = null;
    this.selectedBookingId = null;
    this.selectedBookingData = null;
    this.bookingCnOptions = [];
    this.selectedCnId = null;
    this.cnNumber = '';
    this.cnInputDirty = false;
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
    this.trackingData = null;
    this.telemetryData = null;
    this.routeStops = [];
    this.coExistingCns = [];
    this.searched = false;
    this.noDataFound = false;
    this.searchPanelCollapsed = false;
    this.searchedCn = '';
    this.searchedCustomerLabel = '';
    this.searchedBookingLabel = '';
    this.articleSearch = '';
    this.activeJobIndex = 0;
    this.truckStopIndex = 0;
    this.detailsExpanded = false;
    this.cnDepsHistoryList = [];
    this.cnGhuSerialList = [];
    this.selectedGhuFilter = null;
    this.activeHistoryImage = null;
    this.showCnDepsPopup = false;

    // Clear any route query params to avoid re-triggering search on reload
    if (this.route.snapshot.queryParamMap.keys.length > 0) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: {},
        replaceUrl: true
      });
    }

    this.cdr.markForCheck();
  }

  // ── Combined Search: Linking CN Tracking & GC Details APIs ─────────────────
  onSearch(): void {
    const cn = this.cnNumber.trim();
    if (!cn) return;

    this.loading = true;
    this.noDataFound = false;
    this.trackingData = null;
    this.telemetryData = null;
    this.routeStops = [];
    this.coExistingCns = [];
    this.cdr.markForCheck();

    this.searchedCn = cn;
    this.searchedCustomerLabel = this.selectedCustomerData?.nameCode || this.selectedCustomerData?.name || '';
    this.searchedBookingLabel = this.selectedBookingData?.bookingNo || '';

    // API 1: CN Tracking API (cnTracking/search-cnTracking)
    const tracking$ = this.visibilityService.getCnTrackingInfo({ cnNumber: cn }).pipe(
      catchError(() => of(null))
    );

    // API 2: GC Details API (gc/details-gc/{id})
    const gcDetails$ = this.fetchGcDetailsObservable(cn).pipe(
      catchError(() => of(null))
    );

    forkJoin([tracking$, gcDetails$]).subscribe({
      next: ([trackingRes, gcRes]) => {
        const trackingRaw = trackingRes?.data?.cn ? trackingRes.data : (trackingRes?.data?.data ?? trackingRes?.data ?? null);
        const gcRaw = gcRes?.data?.data ?? gcRes?.data ?? null;

        if (trackingRaw || gcRaw) {
          this.processCombinedData(trackingRaw, gcRaw, cn);
          this.noDataFound = false;
        } else {
          this.noDataFound = true;
          this.trackingData = null;
          this.telemetryData = null;
          this.routeStops = [];
          this.coExistingCns = [];
        }

        this.searched = true;
        this.loading = false;
        this.searchPanelCollapsed = !this.noDataFound;
        this.cdr.markForCheck();
      },
      error: () => {
        this.noDataFound = true;
        this.searched = true;
        this.loading = false;
        this.trackingData = null;
        this.telemetryData = null;
        this.routeStops = [];
        this.coExistingCns = [];
        this.cdr.markForCheck();
      }
    });
  }

  private fetchGcDetailsObservable(cn: string): Observable<any> {
    if (this.selectedCnId) {
      return this.visibilityService.getGcDetails(this.selectedCnId, GC_DETAILS_PAYLOAD);
    }
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cn);
    if (isUuid) {
      return this.visibilityService.getGcDetails(cn, GC_DETAILS_PAYLOAD);
    }
    const match = this.bookingCnOptions.find(o => o.value === cn || o.label === cn);
    if (match?.id) {
      return this.visibilityService.getGcDetails(match.id, GC_DETAILS_PAYLOAD);
    }
    // Search GC by gcNumber to resolve ID
    return new Observable(observer => {
      this.visibilityService.searchGc({
        filters: { gcNumber: { equals: cn } },
        select: { id: true, gcNumber: true }
      }).subscribe({
        next: (res: any) => {
          const rows = res?.data?.data || res?.data || [];
          const found = rows.find((r: any) => (r.gcNumber || '').toLowerCase() === cn.toLowerCase()) || rows[0];
          if (found?.id) {
            this.visibilityService.getGcDetails(found.id, GC_DETAILS_PAYLOAD).subscribe({
              next: d => { observer.next(d); observer.complete(); },
              error: err => { observer.next(null); observer.complete(); }
            });
          } else {
            observer.next(null);
            observer.complete();
          }
        },
        error: () => {
          observer.next(null);
          observer.complete();
        }
      });
    });
  }

  // ── Combine and Process Data from Both APIs ────────────────────────────────
  processCombinedData(trackingRaw: any, gcRaw: any, searchCn: string): void {
    const rawCombined = {
      ...(gcRaw || {}),
      ...(trackingRaw || {}),
      shipmentDetails: gcRaw?.shipmentDetails || [],
      bookingJobs: gcRaw?.bookingJobs || [],
      articles: (Array.isArray(gcRaw?.articles) && gcRaw.articles.length) ? gcRaw.articles : (trackingRaw?.articles || []),
      consignor: gcRaw?.consignor || trackingRaw?.consignor || {},
      consignee: gcRaw?.consignee || trackingRaw?.consignee || {},
      booking: gcRaw?.booking || trackingRaw?.booking || {},
      currentMovement: trackingRaw?.currentMovement || {},
      route: trackingRaw?.route || {}
    };

    this.trackingData = this.mapToTrackingModel(rawCombined, searchCn);
    this.telemetryData = this.mapRawToTelemetry(rawCombined, searchCn);

    // Build the visual route stops combining journey and booking jobs
    this.routeStops = this.buildCombinedRouteStops(trackingRaw, gcRaw);

    // Determine current truck position
    const currentIdx = this.routeStops.findIndex(s => s.status === 'current');
    this.truckStopIndex = currentIdx !== -1 ? currentIdx : Math.max(0, this.routeStops.findIndex(s => s.status === 'upcoming') - 1);
    if (this.truckStopIndex < 0) this.truckStopIndex = 0;
    this.activeJobIndex = this.truckStopIndex;

    // Build list of co-existing customer CNs on this vehicle/booking
    this.coExistingCns = this.buildCoExistingCns(trackingRaw, gcRaw, searchCn);

    const custId = this.telemetryData?.booking?.customer?.id || rawCombined?.customer?.id || rawCombined?.customerId;
    const custName = this.telemetryData?.booking?.customer?.name || rawCombined?.customer?.name;
    const custCode = this.telemetryData?.booking?.customer?.code || rawCombined?.customer?.code;
    if (custId || custName) {
      this.selectedCustomerId = custId || null;
      this.selectedCustomerData = {
        id: custId || '',
        nameCode: custCode ? `${custName} (${custCode})` : (custName || ''),
        name: custName,
        code: custCode
      };
      this.searchedCustomerLabel = this.selectedCustomerData.nameCode;
    }

    const bkgId = this.telemetryData?.booking?.bookingId || rawCombined?.booking?.id || rawCombined?.bookingId;
    const bkgNo = this.telemetryData?.booking?.bookingNo || rawCombined?.booking?.bookingNo;
    if (bkgId || bkgNo) {
      this.selectedBookingId = bkgId || null;
      this.selectedBookingData = {
        id: bkgId || '',
        bookingNo: bkgNo,
        customerId: custId
      };
      this.searchedBookingLabel = bkgNo;
    }

    this.cnNumber = searchCn;
    this.cnInputDirty = true;
    this.searchedCn = searchCn;

    // Populate tracked GHU serials from shipmentDetails
    const shipments = gcRaw?.shipmentDetails || trackingRaw?.shipmentDetails || [];
    this.cnGhuSerialList = [];
    shipments.forEach((shipment: any) => {
      const serials = shipment.labelSerials || shipment.serials || [];
      const ghuName = shipment.ghuName || shipment.ghuDescription || shipment.ghuCode || '-';
      if (Array.isArray(serials) && serials.length > 0) {
        serials.forEach((s: any) => {
          const serialNo = s.serialNo || s.serial || (typeof s === 'string' ? s : '');
          if (serialNo) {
            this.cnGhuSerialList.push({
              ghuName,
              serialNo,
              shipmentId: shipment.id,
              ghuId: shipment.ghuid || shipment.id
            });
          }
        });
      }
    });

    // Proactively fetch DEPS incident history for this CN
    const targetCnId = gcRaw?.id || trackingRaw?.id || rawCombined?.id;
    if (targetCnId) {
      this.selectedCnId = targetCnId;
      this.fetchCnDepsHistory(targetCnId);
    }
    this.cdr.markForCheck();
  }

  // ── Stepper Route Stops Builder ────────────────────────────────────────────
  private buildCombinedRouteStops(trackingRaw: any, gcRaw: any): TrackingRouteStop[] {
    const stops: TrackingRouteStop[] = [];

    // If trackingRaw has a journey array, use real journey steps
    if (Array.isArray(trackingRaw?.journey) && trackingRaw.journey.length > 0) {
      trackingRaw.journey.forEach((step: any, idx: number) => {
        stops.push({
          id: `step-${idx + 1}`,
          sequence: idx + 1,
          title: step.title || `Milestone ${idx + 1}`,
          location: step.location || '',
          dateTime: this.fmt(step.timestamp || step.dateTime),
          status: step.status || 'upcoming',
          actionType: step.actionType || 'TRANSIT',
          description: step.description || '',
          isTruckHere: step.status === 'current'
        });
      });
      return stops;
    }

    // Default route progression from actual GC / Tracking data
    const consignorCity = gcRaw?.consignor?.city?.name || '';
    const consignorLocation = gcRaw?.pickupAddress || gcRaw?.consignor?.address1 || trackingRaw?.route?.bookingBranch?.name || 'Origin';
    stops.push({
      id: 'stop-pickup',
      sequence: 1,
      title: 'Booking & Pickup',
      location: consignorCity ? `${consignorLocation}, ${consignorCity}` : consignorLocation,
      dateTime: this.fmt(gcRaw?.gcDate || gcRaw?.booking?.brDateTime || trackingRaw?.cn?.bookingDate),
      status: 'completed',
      actionType: 'PICKUP',
      description: `Consignment booked and scheduled for dispatch.`
    });

    const servingBranch = gcRaw?.servingBranch?.nameCode || trackingRaw?.route?.bookingBranch?.name || '';
    if (servingBranch) {
      stops.push({
        id: 'stop-hub-stage',
        sequence: 2,
        title: 'Confirmed & Staged',
        location: servingBranch,
        dateTime: this.fmt(gcRaw?.gcDate || trackingRaw?.cn?.bookingDate),
        status: 'completed',
        actionType: 'LOAD',
        description: `Consignment confirmed and loaded for transit.`
      });
    }

    const transitLoc = trackingRaw?.currentMovement?.currentLocation || servingBranch || 'In Transit';
    const moveStatus = trackingRaw?.currentMovement?.status || trackingRaw?.cn?.status || 'In Transit';
    stops.push({
      id: 'stop-transit',
      sequence: stops.length + 1,
      title: 'Transit Movement',
      location: transitLoc,
      dateTime: this.fmt(trackingRaw?.currentMovement?.lastUpdated),
      status: 'current',
      actionType: 'LINEHAUL',
      description: `Vehicle status: ${moveStatus}`,
      isTruckHere: true
    });

    const deliveryBranch = gcRaw?.deliveryBranch?.nameCode || trackingRaw?.route?.destinationBranch?.name || '';
    if (deliveryBranch) {
      stops.push({
        id: 'stop-dest-hub',
        sequence: stops.length + 1,
        title: 'Delivery Hub Arrival',
        location: deliveryBranch,
        dateTime: this.fmt(trackingRaw?.currentMovement?.eta || gcRaw?.edd),
        status: 'upcoming',
        actionType: 'UNLOAD',
        description: `Scheduled arrival at delivery branch.`
      });
    }

    const consigneeCity = gcRaw?.consignee?.city?.name || '';
    const consigneeAddr = gcRaw?.deliveryAddress || gcRaw?.consignee?.address1 || trackingRaw?.route?.destinationBranch?.name || 'Destination';
    stops.push({
      id: 'stop-final-delivery',
      sequence: stops.length + 1,
      title: 'Final Delivery',
      location: consigneeCity ? `${consigneeAddr}, ${consigneeCity}` : consigneeAddr,
      dateTime: this.fmt(gcRaw?.rdd || trackingRaw?.delivery?.rdd),
      status: 'upcoming',
      actionType: 'DELIVERY',
      description: `Final destination delivery to receiver.`
    });

    return stops;
  }

  // ── Co-Existing CNs Builder ────────────────────────────────────────────────
  private buildCoExistingCns(trackingRaw: any, gcRaw: any, searchCn: string): CoExistingCn[] {
    const list: CoExistingCn[] = [];
    const currentUpper = searchCn.toUpperCase();

    // Primary searched CN locations
    const primOrigin = trackingRaw?.route?.bookingBranch?.name || gcRaw?.servingBranch?.nameCode || gcRaw?.pickupAddress || 'Origin';
    const primDest = trackingRaw?.route?.destinationBranch?.name || gcRaw?.deliveryBranch?.nameCode || gcRaw?.consignee?.city?.name || 'Destination';

    // Primary searched CN
    const primCn = trackingRaw?.cn?.cnNumber || searchCn;
    const primPkgs = Number(trackingRaw?.shipment?.totalPackages ?? gcRaw?.totalPackages ?? 1);
    const primWt = `${trackingRaw?.shipment?.totalWeight ?? gcRaw?.totalWeight ?? 0} ${trackingRaw?.shipment?.weightUom || gcRaw?.loadWeightUom || 'KG'}`;
    const primStatus = trackingRaw?.currentMovement?.status || trackingRaw?.cn?.status || gcRaw?.gcStatus?.codeValue || 'Confirmed';

    list.push({
      cnNumber: primCn,
      status: primStatus,
      packages: primPkgs,
      weight: primWt,
      isCurrent: primCn.toUpperCase() === currentUpper,
      pickupLocation: primOrigin,
      destinationLocation: primDest
    });

    // Identify co-existing CNs from actual booking data
    const bookingGcs: string[] = [];
    if (gcRaw?.booking?.gcNumber) {
      String(gcRaw.booking.gcNumber).split(',').map(s => s.trim()).filter(Boolean).forEach(p => {
        if (!bookingGcs.includes(p)) bookingGcs.push(p);
      });
    }
    if (gcRaw?.gcNumber && !bookingGcs.includes(gcRaw.gcNumber)) {
      bookingGcs.push(gcRaw.gcNumber);
    }
    if (Array.isArray(this.bookingCnOptions)) {
      this.bookingCnOptions.forEach(opt => {
        if (opt.value && !bookingGcs.includes(opt.value)) bookingGcs.push(opt.value);
      });
    }

    bookingGcs.forEach(cnNo => {
      if (!list.some(item => item.cnNumber.toUpperCase() === cnNo.toUpperCase())) {
        list.push({
          cnNumber: cnNo,
          status: 'In Transit',
          packages: 1,
          weight: 'N/A',
          isCurrent: cnNo.toUpperCase() === currentUpper,
          pickupLocation: primOrigin,
          destinationLocation: primDest
        });
      }
    });

    list.forEach(item => {
      item.isCurrent = item.cnNumber.toUpperCase() === currentUpper;
    });

    return list;
  }

  // ── Stepper UI Helpers ─────────────────────────────────────────────────────
  getStopPositionPercent(index: number): number {
    if (this.routeStops.length <= 1) return 0;
    return (index / (this.routeStops.length - 1)) * 100;
  }

  get truckProgressPercent(): number {
    if (!this.routeStops.length) return 20;
    if (this.routeStops.length === 1) return 50;
    const targetIndex = this.truckStopIndex >= 0 ? this.truckStopIndex : 0;
    const pct = (targetIndex / (this.routeStops.length - 1)) * 100;
    return Math.min(94, Math.max(6, pct));
  }

  selectStop(index: number): void {
    this.activeJobIndex = index;
    this.cdr.markForCheck();
  }

  switchCn(cnNumber: string): void {
    if (!cnNumber || cnNumber.toUpperCase() === this.searchedCn.toUpperCase()) return;
    this.cnNumber = cnNumber;
    this.onSearch();
  }

  // ── Vehicle Details & Capacity Modal ──────────────────────────────────────
  vehicleDetailsDialogVisible = false;

  openVehicleDetails(): void {
    this.vehicleDetailsDialogVisible = true;
    this.cdr.markForCheck();
  }

  closeVehicleDetails(): void {
    this.vehicleDetailsDialogVisible = false;
    this.cdr.markForCheck();
  }

  // ── Trip Sheet & Co-Existing Consignments Modal ───────────────────────────
  tripManifestDialogVisible = false;

  openTripManifest(): void {
    this.tripManifestDialogVisible = true;
    this.cdr.markForCheck();
  }

  closeTripManifest(): void {
    this.tripManifestDialogVisible = false;
    this.cdr.markForCheck();
  }

  switchCnFromTripManifest(cnNumber: string): void {
    this.tripManifestDialogVisible = false;
    this.switchCn(cnNumber);
  }

  // Legacy helper for any shared trigger
  openTruckTripManifest(): void {
    this.openTripManifest();
  }

  closeTruckTripManifest(): void {
    this.closeTripManifest();
  }

  switchCnFromManifest(cnNumber: string): void {
    this.switchCnFromTripManifest(cnNumber);
  }

  // ── Vehicle Capacity & Utilization Getters ─────────────────────────────────
  // ── Vehicle Capacity & Utilization Getters ─────────────────────────────────
  get vehicleCapacityWeightKg(): number {
    return this.telemetryData?.jobPlanAndTrips?.[0]?.trip?.vehicle?.capacityWeightKg || 0;
  }

  get vehicleUtilizedWeightKg(): number {
    return this.telemetryData?.jobPlanAndTrips?.[0]?.trip?.vehicle?.utilizedWeightKg || 0;
  }

  get vehicleCapacityVolumeCft(): number {
    return this.telemetryData?.jobPlanAndTrips?.[0]?.trip?.vehicle?.capacityVolumeCft || 0;
  }

  get vehicleUtilizedVolumeCft(): number {
    return this.telemetryData?.jobPlanAndTrips?.[0]?.trip?.vehicle?.utilizedVolumeCft || 0;
  }

  get vehicleWeightUtilizationPct(): number {
    if (!this.vehicleCapacityWeightKg) return 0;
    return Math.round((this.vehicleUtilizedWeightKg / this.vehicleCapacityWeightKg) * 100);
  }

  get vehicleVolumeUtilizationPct(): number {
    if (!this.vehicleCapacityVolumeCft) return 0;
    return Math.round((this.vehicleUtilizedVolumeCft / this.vehicleCapacityVolumeCft) * 100);
  }

  get vehicleDriverLicense(): string {
    return this.telemetryData?.jobPlanAndTrips?.[0]?.trip?.driver?.licenseNumber || 'N/A';
  }

  toggleDetails(): void {
    this.detailsExpanded = !this.detailsExpanded;
    this.cdr.markForCheck();
  }

  setDetailsTab(tab: DetailsTab): void {
    this.activeDetailsTab = tab;
    this.cdr.markForCheck();
  }

  copyCn(cnNumber: string): void {
    if (!cnNumber) return;
    navigator.clipboard?.writeText(cnNumber).then(() => {
      this.copiedCn = true;
      this.cdr.markForCheck();
      setTimeout(() => {
        this.copiedCn = false;
        this.cdr.markForCheck();
      }, 2000);
    }).catch(() => { });
  }

  getStatusBadgeClass(status?: string | null): string {
    if (!status) return 'status-default';
    const s = status.toLowerCase();
    if (s.includes('delivered')) return 'status-delivered';
    if (s.includes('exception') || s.includes('skipped')) return 'status-exception';
    if (s.includes('transit') || s.includes('progress') || s.includes('linehaul')) return 'status-transit';
    if (s.includes('confirmed') || s.includes('staged') || s.includes('created')) return 'status-confirmed';
    return 'status-default';
  }

  isDelivered(status?: string | null): boolean {
    return !!status && status.toLowerCase().includes('delivered');
  }

  // ── Template Getters ───────────────────────────────────────────────────────
  get currentStop(): TrackingRouteStop | null {
    return this.routeStops[this.activeJobIndex] || this.routeStops[0] || null;
  }

  get customerName(): string {
    return this.telemetryData?.booking?.customer?.name || this.trackingData?.cn?.customer || '';
  }

  get customerCode(): string {
    return this.telemetryData?.booking?.customer?.code || this.trackingData?.cn?.customerCode || '';
  }

  get bookingNo(): string {
    return this.telemetryData?.booking?.bookingNo || this.selectedBookingData?.rawBookingNo || '';
  }

  get commercialType(): string {
    return this.trackingData?.cn?.cnType || 'Commercial';
  }

  get totalPackages(): number {
    return Number(this.trackingData?.shipment?.totalPackages ?? this.telemetryData?.cn?.totalPackages ?? 1);
  }

  get totalWeight(): number {
    const wt = this.trackingData?.shipment?.totalWeight ?? this.telemetryData?.cn?.totalWeightKg ?? 0;
    return typeof wt === 'number' ? wt : parseFloat(String(wt)) || 0;
  }

  get weightUom(): string {
    return this.trackingData?.shipment?.weightUom || 'KG';
  }

  get totalVolume(): number {
    return Number(this.trackingData?.shipment?.totalVolume ?? this.telemetryData?.cn?.totalVolumeCft ?? 0);
  }

  get totalDistance(): string {
    const d = this.trackingData?.route?.totalDistance || this.telemetryData?.cn?.totalDistanceKm || '';
    if (!d) return 'N/A';
    return String(d).includes('KM') ? String(d) : `${d} KM`;
  }

  get overallStatus(): string {
    return this.trackingData?.currentMovement?.status || this.trackingData?.cn?.status || 'Confirmed';
  }

  get movementStatus(): string {
    return this.trackingData?.currentMovement?.status || 'In Transit';
  }

  get vehicleNumber(): string {
    return this.trackingData?.currentMovement?.vehicle?.number || 'N/A';
  }

  get vehicleType(): string {
    return this.trackingData?.currentMovement?.vehicle?.type || 'N/A';
  }

  get driverName(): string {
    return this.trackingData?.currentMovement?.deliveryExecutive?.name || 'N/A';
  }

  get driverPhone(): string {
    return this.trackingData?.currentMovement?.deliveryExecutive?.contact || '';
  }

  get tripNumber(): string {
    return this.trackingData?.currentMovement?.tripNumber || 'N/A';
  }

  get nextDestination(): string {
    return this.trackingData?.currentMovement?.nextDestination || 'N/A';
  }

  get deliveryEta(): string {
    return this.trackingData?.currentMovement?.eta || this.trackingData?.delivery?.edd || 'N/A';
  }

  get originName(): string {
    return this.trackingData?.route?.bookingBranch?.name || 'N/A';
  }

  get currentLocationName(): string {
    return this.trackingData?.route?.currentLocation?.name || 'N/A';
  }

  get destinationName(): string {
    return this.trackingData?.route?.destinationBranch?.name || 'N/A';
  }

  get currentGhuList(): TelemetryGhuManifestItem[] {
    const ghus = this.telemetryData?.jobPlanAndTrips?.[0]?.trip?.targetCnGhuCargoManifest;
    if (ghus && ghus.length) return ghus;
    return [];
  }

  get declaredArticlesList(): TelemetryDeclaredArticle[] {
    const list = this.telemetryData?.declaredArticles || [];
    if (!list.length) return [];
    const q = this.articleSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(a =>
      (a.name || '').toLowerCase().includes(q) ||
      (a.articleCode || '').toLowerCase().includes(q) ||
      (a.category || '').toLowerCase().includes(q)
    );
  }

  get consignorInfo(): any {
    return this.telemetryData?.cn?.routing?.origin || null;
  }

  get consigneeInfo(): any {
    return this.telemetryData?.cn?.routing?.destination || null;
  }

  get documentsList(): any[] {
    return this.trackingData?.documents || [];
  }

  get supportInfo(): any {
    return this.trackingData?.support || null;
  }

  // ── Mapping Helpers ────────────────────────────────────────────────────────
  private mapToTrackingModel(raw: any, fallbackCn: string): CnTrackingModel {
    const cnObj = raw?.cn || {};
    const routeObj = raw?.route || {};
    const shipmentObj = raw?.shipment || {};
    const deliveryObj = raw?.delivery || {};
    const movementObj = raw?.currentMovement || {};

    const cnNumber = raw?.gcNumber || cnObj.cnNumber || fallbackCn || '';
    const customer = raw?.customer?.name || raw?.customerName || cnObj.customer || '';
    const customerCode = raw?.customer?.code || raw?.customerCode || cnObj.customerCode || '';
    const cnType = raw?.gcType?.codeValue || cnObj.cnType || 'Commercial';
    const bookingDate = this.fmt(raw?.gcDate || raw?.booking?.brDateTime || cnObj.bookingDate);
    const service = raw?.transportServiceType?.nameCode || raw?.transportServiceType?.description || cnObj.service || '';

    const status = movementObj?.status || raw?.gcStatus?.codeValue || cnObj.status || 'Confirmed';

    const bookingBranchName = raw?.bookingBranch?.nameCode || raw?.bookingBranch?.city?.name || routeObj?.bookingBranch?.name || 'N/A';
    const destinationBranchName = raw?.deliveryBranch?.nameCode || raw?.deliveryBranch?.name || routeObj?.destinationBranch?.name || 'N/A';
    const currentLocationName = movementObj?.currentLocation || raw?.servingBranch?.nameCode || routeObj?.currentLocation?.name || bookingBranchName;
    const totalDistance = routeObj?.totalDistance || (raw?.totalDistance ? `${raw.totalDistance} KM` : 'N/A');

    const totalPackages = shipmentObj?.totalPackages ?? raw?.totalPackages ?? 1;
    const totalWeight = shipmentObj?.totalWeight ?? raw?.totalWeight ?? 0;
    const weightUom = shipmentObj?.weightUom || raw?.loadWeightUom || 'KG';
    const totalVolume = shipmentObj?.totalVolume ?? raw?.totalVolume ?? 0;
    const articleCount = (Array.isArray(raw?.articles) && raw.articles.length) ? raw.articles.length : (shipmentObj?.articleCount || 0);

    const rdd = this.fmt(raw?.rdd || deliveryObj?.rdd);
    const edd = this.fmt(raw?.edd || deliveryObj?.edd);

    const tripNumber = movementObj?.tripNumber || raw?.tripNumber || 'N/A';
    const vehicleNumber = movementObj?.vehicle?.number || raw?.vehicle?.number || raw?.vehicleNumber || 'N/A';
    const vehicleType = movementObj?.vehicle?.type || raw?.vehicleType?.vehicleType || 'N/A';
    const executiveName = movementObj?.deliveryExecutive?.name || raw?.driver?.name || 'N/A';
    const executiveContact = movementObj?.deliveryExecutive?.contact || raw?.driver?.mobile || '';

    return {
      cn: { cnNumber, cnType, status, customer, customerCode, bookingDate, service },
      route: {
        bookingBranch: { name: bookingBranchName, type: 'Booking Branch' },
        currentLocation: { name: currentLocationName, type: 'Current Location' },
        destinationBranch: { name: destinationBranchName, type: 'Delivery Branch' },
        totalDistance,
        journeyProgress: routeObj?.journeyProgress || 50,
        progressLabel: 'Route in progress'
      },
      shipment: { totalPackages, totalWeight, weightUom, totalVolume, articleCount },
      delivery: { rdd, edd, podStatus: deliveryObj?.podStatus || null },
      currentMovement: {
        tripNumber,
        status: movementObj?.status || 'In Transit',
        vehicle: { number: vehicleNumber, type: vehicleType },
        deliveryExecutive: { name: executiveName, contact: executiveContact },
        currentLocation: currentLocationName,
        nextDestination: destinationBranchName,
        eta: edd,
        lastUpdated: movementObj?.lastUpdated || this.fmt(raw?.lastUpdated)
      },
      journey: Array.isArray(raw?.journey) ? raw.journey : [],
      articles: Array.isArray(raw?.articles) ? raw.articles.map((a: any, i: number) => ({
        articleNumber: a.articleNumber || a.articleName || a.articleCode || `ART-${i + 1}`,
        description: a.description || a.articleName || '',
        articleCategory: a.articleCategory?.codeValue || a.articleCategory || '',
        quantity: a.quantity || 1,
        unitPrice: parseFloat(String(a.unitPrice).replace(/[^0-9.]/g, '')) || 0,
        totalPrice: parseFloat(String(a.totalPrice).replace(/[^0-9.]/g, '')) || 0
      })) : [],
      documents: Array.isArray(raw?.documents) ? raw.documents : [],
      support: raw?.support || null,
      lastUpdated: this.fmt(raw?.lastUpdated)
    };
  }

  private mapRawToTelemetry(raw: any, fallbackCn: string): TelemetryData {
    if (raw?.jobPlanAndTrips && raw?.cn) {
      return raw as TelemetryData;
    }
    const tracking = this.mapToTrackingModel(raw, fallbackCn);
    return {
      booking: {
        bookingId: raw?.booking?.id || raw?.bookingId || '',
        bookingNo: raw?.booking?.bookingNo || tracking.cn.cnNumber || '',
        bookingDate: raw?.booking?.bookingDate || tracking.cn.bookingDate,
        source: raw?.booking?.source || '',
        customer: {
          id: raw?.customer?.id || '',
          code: tracking.cn.customerCode || '',
          name: tracking.cn.customer || '',
          billingParty: {
            id: raw?.billingParty?.id || '',
            code: raw?.billingParty?.customerCode || '',
            name: raw?.billingParty?.name || ''
          }
        },
        serviceDetails: {
          serviceType: tracking.cn.service,
          serviceCode: raw?.transportServiceType?.serviceCode || '',
          deliveryMode: 'Door to Door',
          dropByConsignor: true,
          pickupByConsignee: false
        }
      },
      cn: {
        id: raw?.id || raw?.gcId || '',
        cnNumber: tracking.cn.cnNumber,
        cnDate: tracking.cn.bookingDate,
        cnType: tracking.cn.cnType,
        status: tracking.cn.status,
        statusDescription: raw?.statusDescription || '',
        rdd: tracking.delivery.rdd,
        edd: tracking.delivery.edd,
        totalPackages: Number(tracking.shipment.totalPackages) || 1,
        totalWeightKg: typeof tracking.shipment.totalWeight === 'number' ? tracking.shipment.totalWeight : (parseFloat(String(tracking.shipment.totalWeight)) || 0),
        totalVolumeCft: Number(tracking.shipment.totalVolume) || 0,
        totalDistanceKm: typeof tracking.route.totalDistance === 'number' ? tracking.route.totalDistance : (parseFloat(String(tracking.route.totalDistance)) || 0),
        routing: {
          origin: {
            code: raw?.consignor?.code || raw?.consignorCode || '',
            name: raw?.consignor?.name || raw?.consignorName || '',
            hubName: raw?.servingBranch?.nameCode || tracking.route.bookingBranch.name,
            address: raw?.consignor?.address1 || raw?.consignorAddress || '',
            contactPerson: raw?.consignor?.contactPerson || '',
            contactPhone: raw?.consignor?.contactPhone || raw?.consignorMobile || '',
            contactEmail: raw?.consignor?.contactEmail || raw?.consignorEmail || ''
          },
          destination: {
            code: raw?.consignee?.code || raw?.consigneeCode || '',
            name: raw?.consignee?.name || raw?.consigneeName || '',
            hubName: raw?.deliveryBranch?.nameCode || tracking.route.destinationBranch.name,
            address: raw?.consignee?.address1 || raw?.consigneeAddress || '',
            contactPerson: raw?.consignee?.contactPerson || '',
            contactPhone: raw?.consignee?.contactPhone || raw?.consigneeMobile || '',
            contactEmail: raw?.consignee?.contactEmail || raw?.consigneeEmail || ''
          }
        }
      },
      currentPosition: {
        activeJobSequence: 1,
        activeJobId: 'job-1',
        activeJobName: 'Transit',
        currentLocation: tracking.route.currentLocation.name,
        subLocation: tracking.currentMovement.currentLocation,
        progressPercentage: 50
      },
      jobPlanAndTrips: [
        {
          sequence: 1,
          jobId: 'job-transit',
          jobName: 'Transit Movement',
          jobType: 'LINEHAUL',
          legBehavior: 'Linehaul',
          status: 'In_Progress',
          fromLocation: tracking.route.bookingBranch.name,
          toLocation: tracking.route.destinationBranch.name,
          distanceKm: parseFloat(String(tracking.route.totalDistance)) || 0,
          startScheduled: tracking.cn.bookingDate,
          endScheduled: tracking.delivery.edd,
          actualStart: tracking.cn.bookingDate,
          actualEnd: null,
          trip: {
            tripNumber: tracking.currentMovement.tripNumber,
            status: tracking.currentMovement.status,
            driver: {
              name: tracking.currentMovement.deliveryExecutive.name,
              contact: tracking.currentMovement.deliveryExecutive.contact,
              licenseNumber: raw?.driver?.licenseNumber || 'N/A'
            },
            vehicle: {
              number: tracking.currentMovement.vehicle.number,
              type: tracking.currentMovement.vehicle.type,
              capacityWeightKg: raw?.vehicle?.capacityWeight || raw?.vehicleType?.capacityWeight || 0,
              utilizedWeightKg: typeof tracking.shipment.totalWeight === 'number' ? tracking.shipment.totalWeight : (parseFloat(String(tracking.shipment.totalWeight)) || 0),
              capacityVolumeCft: raw?.vehicle?.capacityVolume || raw?.vehicleType?.capacityVolume || 0,
              utilizedVolumeCft: typeof tracking.shipment.totalVolume === 'number' ? tracking.shipment.totalVolume : (parseFloat(String(tracking.shipment.totalVolume)) || 0)
            },
            targetCnGhuCargoManifest: (raw?.shipmentDetails || []).map((sd: any, idx: number) => ({
              ghuCode: sd.ghuCode || `GHU00${idx + 1}`,
              ghuName: sd.ghuName || sd.ghuDescription || 'Package',
              packagesCount: sd.quantity || 1,
              weightKg: sd.weight || sd.totalWeight || 0,
              volumeCft: sd.totalVolume || 0,
              dimensions: sd.dimensions || '',
              plannedLoadPoint: raw?.servingBranch?.nameCode || '',
              plannedUnloadPoint: raw?.deliveryBranch?.nameCode || '',
              currentStatus: sd.status || 'Active',
              loadedAt: null,
              unloadedAt: null,
              serials: (sd.serials || []).map((s: any) => (typeof s === 'string' ? s : s?.serialNo || '')).filter(Boolean),
              remarks: sd.material?.nameCode || sd.materialGroup || ''
            }))
          }
        }
      ],
      declaredArticles: (raw?.articles || []).map((a: any) => ({
        articleCode: a.articleNumber || a.articleCode || '',
        name: a.articleName || a.description || '',
        category: a.articleCategory?.codeValue || a.articleCategory || '',
        assignedRoom: a.articleLocation?.codeValue || '',
        packingRequired: true,
        quantity: a.quantity || 1,
        unitPrice: parseFloat(String(a.unitPrice).replace(/[^0-9.]/g, '')) || 0,
        totalPrice: parseFloat(String(a.totalPrice).replace(/[^0-9.]/g, '')) || 0
      }))
    };
  }

  fmt(val: any): string {
    if (!val) return '-';
    const str = String(val).trim();
    if (!str || str === '-' || str.toLowerCase() === 'null' || str.toLowerCase() === 'undefined') return '-';
    if (/^\d{1,2}\s+[A-Za-z]{3}\s+\d{4}/.test(str)) return str;
    try {
      const d = new Date(val);
      if (isNaN(d.getTime())) return str;
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      let h = d.getHours();
      const ampm = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      return `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]} ${d.getFullYear()}, ${String(h).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${ampm}`;
    } catch { return str; }
  }

  // ── DEPS & GHU Incident History ───────────────────────────────────────────
  openCnDepsModal(ghuFilter: string | null = null): void {
    this.selectedGhuFilter = ghuFilter;
    const cnId = this.selectedCnId || this.telemetryData?.cn?.id || '';
    this.showCnDepsPopup = true;
    if (cnId) {
      this.fetchCnDepsHistory(cnId);
    }
  }

  fetchCnDepsHistory(cnId: string, serialNo: string = ''): void {
    if (!cnId) return;
    this.loadingCnDeps = true;
    this.cdr.markForCheck();
    const payload = serialNo ? { ghuSerialNo: serialNo } : {};
    this.visibilityService.getGhuDepsHistory(cnId, payload).pipe(
      catchError(() => of(null)),
      finalize(() => {
        this.loadingCnDeps = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (res: any) => {
        const data = res?.data?.data || res?.data || res || [];
        this.cnDepsHistoryList = this.flattenDepsHistory(data);
        this.cdr.markForCheck();
      },
      error: () => {
        this.cnDepsHistoryList = [];
        this.cdr.markForCheck();
      }
    });
  }

  flattenDepsHistory(data: any): any[] {
    const rawList = Array.isArray(data) ? data : (data && typeof data === 'object' ? [data] : []);
    const flattenedList: any[] = [];
    rawList.forEach((item: any) => {
      if (!item) return;
      const incidents = Array.isArray(item.incidents) ? item.incidents : (item.depsType ? [item] : []);
      incidents.forEach((inc: any) => {
        if (!inc) return;
        flattenedList.push({
          caseId: item.id || inc.depsCaseId,
          depsCaseNumber: item.depsCaseNumber || inc.depsCaseNumber || '-',
          createdAt: item.createdAt || inc.createdAt || inc.incidentDateTime,
          totalClaimAmount: item.totalClaimAmount,
          incidentId: inc.id,
          depsIncidentNumber: inc.depsIncidentNumber || '-',
          incidentLocation: inc.incidentLocation || '',
          incidentEvent: inc.incidentEvent || '',
          incidentDateTime: inc.incidentDateTime,
          incidentReportingDateTime: inc.incidentReportingDateTime,
          damageType: inc.damageType || '-',
          damageSeverity: inc.damageSeverity || '-',
          damageRemark: inc.damageRemark || '',
          depsType: inc.depsType || item.depsType || 'Damage',
          packageNumbers: inc.packageNumbers || (item.packageNumber ? [item.packageNumber] : []),
          images: Array.isArray(inc.photosVideos)
            ? inc.photosVideos.map((img: any) => img.signedUrl || img.url || img.attachmentUrl)
            : (Array.isArray(inc.images) ? inc.images : [])
        });
      });
    });
    return flattenedList;
  }

  filterByGhu(serialNo: string | null): void {
    this.selectedGhuFilter = serialNo;
    this.cdr.markForCheck();
  }
}
