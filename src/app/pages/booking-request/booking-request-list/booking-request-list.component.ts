import { TranslationService } from '@/core/i18n/translation.service';

import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil, Observable } from 'rxjs';
import { CommonModule, DatePipe } from '@angular/common';
import { MasterListComponent } from '@/shared/master-list.component';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import type { ColDef } from 'ag-grid-community';
import { UtilityService } from '@/layout/service/utility.service';
import { ConfigService } from '@/pages/master/config/config.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { HubManagementService } from '@/pages/operations/hub-management/hub.service';





import { BookingService } from '../services/booking.service';
import { ServiceJobsDialogComponent } from '@/shared/components/service-jobs-dialog/service-jobs-dialog.component';
import { ServiceJobsEmbeddedComponent } from '@/shared/components/service-jobs-embedded/service-jobs-embedded.component';
import { PodListDialogComponent } from '@/shared/components/pod-list-dialog/pod-list-dialog.component';
import { MasterDataService } from '../services/master-data.service';
import { BOOKING_ENDPOINTS } from '@/apiEndPoint';
import { BOOKING_DETAILS_POPUP_PAYLOAD } from '../services/booking-details.payload';


import { QuickFilterComponent, QuickFilterOption } from '@/shared/components/quick-filter/quick-filter.component';
import { ListStateService } from '@/shared/services/list-state.service';
import { AuthService } from '@/pages/auth/auth.service';

@Component({
  selector: 'app-booking-request-list',
  templateUrl: './booking-request-list.component.html',
  styleUrls: ['./booking-request-list.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    MasterListComponent,
    ButtonModule,
    TooltipModule,
    ConfirmDialogModule,
    DialogModule,
    TableModule,
    SortableFilterTableComponent,





    ServiceJobsDialogComponent,
    ServiceJobsEmbeddedComponent,
    QuickFilterComponent,
    PodListDialogComponent
  ],
  providers: [ConfirmationService],
})
export class BookingRequestListComponent implements OnInit, OnDestroy {
  selectedRow: any = null;
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private config_Service = inject(ConfigService);
  private bookingService = inject(BookingService);
  private hubService = inject(HubManagementService);
  private roleManagementService = inject(RoleManagementService);
  private translationService = inject(TranslationService);
  private authService = inject(AuthService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private destroy$ = new Subject<void>();
  printConfig = {
    endPoint: BOOKING_ENDPOINTS.GET_DETAIL,
    print: true
  }

  // ─── Quick Filter State ───────────────────────────────────────────────────────
  activeStatusFilter: string | null = null;
  statusFilterOptions: QuickFilterOption[] = [{ label: 'All', value: null }];
  private readonly FILTER_STATE_KEY = 'BOOKING_REQUEST::filter-state';
  private listStateService = inject(ListStateService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showConfirmBr = true;
  enableConfirmBr = false;
  showTrackButton = true;
  enableTrack = false;
  showCnListButton = true;
  showTripListButton = true;
  enableCnList = false;
  enableTripList = false;
  loadingCnList = false;
  loadingTripList = false;
  cnDialogVisible = false;
  tripDialogVisible = false;
  cnList: any[] = [];
  tripList: any[] = [];
  showPodListButton = true;
  enablePodList = false;
  loadingPodList = false;
  podDialogVisible = false;
  podFlatList: any[] = [];
  podColumns: SortableFilterColumn[] = [];
  podPreviewDialogVisible = false;
  previewSafeUrl: SafeResourceUrl | null = null;
  rawPreviewUrl = '';
  previewDocTitle = '';
  isPreviewPdf = false;
  isPreviewImage = false;
  private sanitizer = inject(DomSanitizer);
  showExecutionPlanButton = true;
  enableExecutionPlan = false;
  loadingExecutionPlan = false;
  executionPlanDialogVisible = false;
  executionPlanJobs: any[] = [];
  selectedBookingId = '';
  selectedBookingNumber = '';
  showGhuHistoryDialog = false;
  loadingGhuHistory = false;
  selectedGhuForDamage = '';
  ghuHistoryList: any[] = [];
  activeHistoryImage: string | null = null;
  get activeHistoryImageVisible(): boolean {
    return !!this.activeHistoryImage;
  }
  set activeHistoryImageVisible(val: boolean) {
    if (!val) this.activeHistoryImage = null;
  }
  private datePipe = new DatePipe('en-US');
  cnColumns: SortableFilterColumn[] = [];
  tripColumns: SortableFilterColumn[] = [];
  showView = false;
  showAddLabel = "Create BR";
  showEditLabel = "Edit BR";
  showDeleteLabel = "Delete BR";
  showViewLabel = "View BR";

  // Service Jobs Dialog
  serviceJobsDialogVisible = false;
  moduleName = '';
  componentName = '';
  columnDefs = []
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };
  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.bookingService.getAllBookings(finalPayload);
  };
  constructor(private route: ActivatedRoute, private masterDataService: MasterDataService,) { }

  ngOnInit(): void {
    // First try to get from query params
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        // Store in session storage for persistence
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        // If no query params, try to get from session storage
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });
    const savedFilter = this.listStateService.getExtra(this.FILTER_STATE_KEY);
    if (savedFilter) {
      this.activeStatusFilter = savedFilter.activeStatusFilter ?? null;
      if (savedFilter.statusFilterOptions?.length > 1) {
        this.statusFilterOptions = savedFilter.statusFilterOptions;
      } else {
        this.statusFilterOptions = [{ label: this.t('label.all', 'All'), value: null }];
      }
    } else {
      this.statusFilterOptions = [{ label: this.t('label.all', 'All'), value: null }];
    }

    this.getData(this.lastPayload);
    // this.loadBookingStatus()
    this.setToolbarPermissions();
    this.initDialogColumns();
  }

  private buildFilterOptionsFromStatusSummary(byStatus: any[], totalCount: number): void {
    const allLabel = this.t('label.all', 'All');
    this.statusFilterOptions = [
      { label: `${allLabel} (${totalCount})`, value: null },
      ...byStatus.map((s: any) => {
        const label = s.statusName || s.status?.codeValue || s.brStatus?.codeValue || s.codeValue || s.name || s.status || s.statusId;
        const val = s.brStatusId ?? s.statusId ?? s.status?.id ?? s.brStatus?.id ?? s.id ?? s.codeValue ?? s.statusCode ?? s.statusName ?? s.status;
        const count = s.count ?? s.total ?? s.totalCount ?? 0;
        return {
          label: `${label} (${count})`,
          value: val
        };
      })
    ];
  }

  onStatusFilterChange(statusId: string | null): void {
    this.activeStatusFilter = statusId;
    this.lastPayload = { ...this.lastPayload, page: 1 };
    this.listStateService.saveExtra(this.FILTER_STATE_KEY, {
      activeStatusFilter: statusId,
      statusFilterOptions: this.statusFilterOptions
    });
    this.getData(this.lastPayload);
  }

  private isUuid(val: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
  }

  onSelectionChange(selected: any) {
    this.selectedRow = selected;
    const isSingle = Array.isArray(selected) ? selected.length === 1 : !!selected;
    const singleRow = Array.isArray(selected) ? selected[0] : selected;
    if (Array.isArray(selected) && selected.length > 1) {
      this.enableTrack = false;
      // this.enableConfirmBr = false;
      this.enableCnList = false;
      this.enableTripList = false;
      this.enableExecutionPlan = false;
      this.enablePodList = false;
    }
    this.enableTrack = isSingle;
    this.enableCnList = isSingle;
    this.enableTripList = isSingle;
    this.enableExecutionPlan = isSingle;
    this.enablePodList = isSingle;
    this.enableConfirmBr = Array.isArray(selected) ? selected.length > 0 : !!selected;
  }

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      include: {
        "customer": {
          "select": {
            "nameCode": true
          }
        },
        "billingParty": {
          "select": {
            "nameCode": true
          }
        },
        serviceNetwork: { select: { name: true } },
        vehicleType: { select: { vehicleType: true } },
        "shipmentDetails": {
          "select": {
            "ghuName": true, "ghuDescription": true, "quantity": true, "goodsValue": true, "weight": true
          }
        },
        "invoice": {
          "select": {
            "invoiceNumber": true, "invoiceDate": true, "value": true, "eWaybill": true
          }
        },
        "Charge": {
          "select": {
            "chargeName": true, "isAutoPopulated": true, "chargeRate": true, "chargeValue": true, "taxRate": true, "taxValue": true, "totalAmount": true
          }
        },
        "instructions": {
          "select": {
            "instructionName": true, "isAutoPopulated": true, "instructionType": true, "description": true
          }
        },
        "articles": {
          "select": {
            "articleName": true, "quantity": true, "unitPrice": true, "totalPrice": true
          }
        },
        "brStatus": {
          "select": { "codeValue": true }
        },
        "riskCover": {
          "select": { "codeValue": true }
        },
        "bookingBranch": {
          "select": { "branchName": true }
        },
        "servingBranch": {
          "select": { "branchName": true }
        },
        "deliveryBranch": {
          "select": { "branchName": true }
        },
        "customerContract": {
          "select": { "contractName": true }
        },

        "transportServiceType": {
          "select": {
            "serviceName": {
              "select": {
                "nameCode": true
              }
            }
          }
        },
        "transportSubService": { select: { subService: { select: { name: true, id: true } } } }
      },
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      ...(this.lastPayload.sortBy ? { sortBy: this.lastPayload.sortBy } : {}),
      ...(this.lastPayload.sortOrder ? { sortOrder: this.lastPayload.sortOrder } : {}),
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra,
      filters: (() => {
        const f: any = {
          ...(this.lastPayload.filters || {}),
          ...((extra as any)?.filters || {}),
        };
        if (this.authService.isCustomer()) {
          const customerId = this.authService.getCustomerId();
          if (customerId) {
            f.customerId = customerId;
          }
        }
        if (this.activeStatusFilter) {
          if (this.isUuid(this.activeStatusFilter)) {
            f.brStatusId = this.activeStatusFilter;
            delete f.brStatus;
          } else {
            f.brStatus = { codeValue: this.activeStatusFilter };
            delete f.brStatusId;
          }
        } else {
          delete f.brStatusId;
        }
        return f;
      })(),
    };
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }
  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
    this.showTrackButton = permissions.includes('read') || permissions.includes('write');
    this.showCnListButton = permissions.includes('read') || permissions.includes('write');
    this.showTripListButton = permissions.includes('read') || permissions.includes('write');
    this.showExecutionPlanButton = permissions.includes('read') || permissions.includes('write');
    this.showPodListButton = permissions.includes('read') || permissions.includes('write');
  }

  getData(payload: any = {}) {
    if (payload) {
      this.lastPayload = { ...this.lastPayload, ...payload };
    }
    const apiPayload = this.buildPayload();
    if (payload?.filters) {
      apiPayload.filters = { ...apiPayload.filters, ...payload.filters };
    }
    if (this.authService.isCustomer()) {
      const customerId = this.authService.getCustomerId();
      if (customerId) {
        apiPayload.filters = { ...(apiPayload.filters || {}), customerId };
      }
    }
    this.bookingService.getAllBookings(apiPayload).subscribe({
      next: (response: any) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;

        const dataObj = response?.data;
        const statusSummary = dataObj?.statusSummary || dataObj?.summary || response?.statusSummary || response?.summary;
        const byStatus = statusSummary?.byStatus || dataObj?.byStatus || response?.byStatus || (Array.isArray(statusSummary) ? statusSummary : []);
        const totalCount = statusSummary?.summary?.totalCount ?? statusSummary?.totalCount ?? statusSummary?.total ?? dataObj?.totalRecords ?? 0;

        if (byStatus.length > 0 && (this.activeStatusFilter === null || this.statusFilterOptions.length <= 1)) {
          this.buildFilterOptionsFromStatusSummary(byStatus, totalCount);
          this.listStateService.saveExtra(this.FILTER_STATE_KEY, {
            activeStatusFilter: this.activeStatusFilter,
            statusFilterOptions: this.statusFilterOptions
          });
        }
      },
      error: (err: any) => {
        console.error('Error fetching booking data:', err);
        this.utilityService.showError(this.t('errorMessages.somethingWentWrong', 'Something went wrong.'));
      }
    });
  }

  async addData() {
    this.router.navigate(['operations/booking_request/create'], {
      info: {
        master: 'BR',
        initialValue: {},
        returnUrl: this.router.url
      },
      queryParams: { fromPage: 'BR' }
    });
  }

  loadBookingStatus() {
    const bookingRequestPayload = { filters: { codeType: 'BookingStatus' } };
    this.masterDataService.getQuickCode(bookingRequestPayload).subscribe({
      next: (response: any) => {
        this.bookingStatusOptions = response?.data?.data
      },
      error: (error: any) => {
        this.bookingStatusOptions = [];
      }
    });
  }

  bookingStatusOptions: any[] = [];

  async viewData(row: any) {
    if (!row) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToView', 'Please select a row to view.'));
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (true) {
      this.router.navigate(['operations/booking_request/create'], {
        info: {
          master: 'BR',
          initialValue: selected,
          returnUrl: this.router.url
        },
        queryParams: {
          mode: 'view',
          id: selected.id,
          fromPage: 'BR'
        }
      });
    }
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToEdit', 'Please select a row to edit.'));
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (true) {
      this.router.navigate(['operations/booking_request/create'], {
        info: {
          master: 'BR',
          initialValue: selected,
          returnUrl: this.router.url
        },
        queryParams: {
          mode: 'edit',
          id: selected.id,
          fromPage: 'BR'
        }
      });
    }
  }

  async confirmBr(row?: any) {
    const isEvent = row && (row instanceof Event || 'target' in row || 'stopPropagation' in row);
    const target = (!isEvent && row !== undefined && row !== null) ? row : this.selectedRow;

    if (!target || (Array.isArray(target) && target.length === 0)) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToConfirm', 'Please select a row to confirm.'));
      return;
    }

    const rawRows: any[] = Array.isArray(target) ? target : [target];
    const selectedRows: any[] = rawRows.map(r => (r?.data ? r.data : r)).filter(Boolean);

    if (selectedRows.length === 0) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToConfirm', 'Please select a row to confirm.'));
      return;
    }

    const getRowStatus = (r: any): string => {
      return (
        r?.brStatus?.codeValue ||
        (typeof r?.brStatus === 'string' ? r.brStatus : '') ||
        r?.status?.codeValue ||
        (typeof r?.status === 'string' ? r.status : '') ||
        r?.statusCode ||
        r?.statusName ||
        ''
      );
    };

    const getBrNumber = (r: any): string => {
      return r?.bookingNo || r?.bookingNumber || r?.docNumber || r?.number || r?.id || '-';
    };

    const isSubmitted = (r: any): boolean => {
      const code = getRowStatus(r);
      return code?.trim() === 'Submitted' || code?.trim().toLowerCase() === 'submitted';
    };

    const nonSubmittedRows = selectedRows.filter(r => !isSubmitted(r));
    if (nonSubmittedRows.length > 0) {
      const nonSubmittedList = nonSubmittedRows
        .map(r => `${getBrNumber(r)} (${getRowStatus(r) || this.t('label.unknown', 'Unknown')})`)
        .join(', ');
      this.utilityService.showWarn(
        this.t(
          'errorMessages.brNotSubmittedWarning',
          'Only booking requests with "Submitted" status can be confirmed. The following BR(s) are not submitted: {list}',
          { list: nonSubmittedList }
        )
      );
      return;
    }

    const brNos = selectedRows.map(r => getBrNumber(r)).join(', ');
    const count = selectedRows.length;
    const confirmMessage = count === 1
      ? this.t(
          'dialogs.confirmSingleBr',
          'Are you sure you want to confirm Booking Request {brNo}?',
          { brNo: brNos }
        )
      : this.t(
          'dialogs.confirmMultipleBr',
          'Are you sure you want to confirm the selected {count} Booking Request(s)?\n\nBR No(s): {brNos}',
          { count, brNos }
        );

    this.confirmationService.confirm({
      header: this.t('dialogs.confirmBr', 'Confirm BR'),
      message: confirmMessage,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.t('buttons.yes', 'Yes'),
      rejectLabel: this.t('buttons.no', 'No'),
      accept: () => {
        const ids = selectedRows.map(r => r?.id).filter(Boolean);
        if (ids.length === 0) {
          this.utilityService.showWarn(this.t('errorMessages.invalidRecord', 'Selected record is invalid or missing ID.'));
          return;
        }

        this.bookingService.confirmBooking(ids).subscribe({
          next: (response: any) => {
            if (response && (response.status === 'success' || response.success !== false)) {
              this.utilityService.showSuccess(
                response?.message || this.t('info.brConfirmedSuccess', 'Booking Request(s) confirmed successfully.')
              );
              this.selectedRow = null;
              this.enableConfirmBr = false;
              this.getData(this.lastPayload);
            } else {
              this.utilityService.showError(
                response?.message || this.t('errorMessages.failedToConfirmBr', 'Failed to confirm Booking Request(s).')
              );
            }
          },
          error: (err: any) => {
            this.utilityService.showError(
              err?.error?.message || err?.message || this.t('errorMessages.failedToConfirmBr', 'Failed to confirm Booking Request(s).')
            );
          }
        });
      }
    });
  }

  trackBooking(row?: any): void {
    const isEvent = row && (row instanceof Event || 'target' in row || 'stopPropagation' in row);
    const target = (!isEvent && row !== undefined && row !== null) ? row : this.selectedRow;
    if (!target || (Array.isArray(target) && target.length === 0)) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToTrack', 'Please select a row to track.'));
      return;
    }
    if (Array.isArray(target) && target.length > 1) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please Select Single record only.'));
      return;
    }
    const selected = Array.isArray(target) ? target[0] : (target?.data ? target.data : target);
    const bookingNo =
      selected?.bookingNo ||
      selected?.bookingNumber ||
      selected?.docNumber ||
      selected?.number ||
      '';
    const bookingId = selected?.id || '';

    if (!bookingNo && !bookingId) {
      this.utilityService.showWarn(this.t('errorMessages.noBookingNumberFound', 'No Booking Number found for selected record.'));
      return;
    }

    this.router.navigate(['/visibility/order'], {
      queryParams: {
        bookingNo: bookingNo || bookingId,
        id: bookingId,
        ...(bookingNo ? { bookingNumber: bookingNo } : {})
      }
    });
  }

  navigateToServiceJobs(): void {
    this.serviceJobsDialogVisible = true;
  }

  closeServiceJobsDialog(): void {
    this.serviceJobsDialogVisible = false;
  }
  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.showWarn(this.t('errorMessages.selectAtLeastOneRecordToDelete', 'Please select at least one record to delete.'));
      return;
    }

    this.confirmationService.confirm({
      message: this.t('dialogs.confirmDeleteRecords', 'Are you sure you want to delete {count} record(s)?', { count: idArray.length }),
      header: this.t('dialogs.deleteConfirmation', 'Delete Confirmation'),
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.bookingService.deleteBooking(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
          },
        });
      },
    });
  }


  openCnList(row?: any): void {
    const isEvent = row && (row instanceof Event || 'target' in row || 'stopPropagation' in row);
    const target = (!isEvent && row !== undefined && row !== null) ? row : this.selectedRow;
    if (!target || (Array.isArray(target) && target.length === 0)) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToView', 'Please select a row to view.'));
      return;
    }
    if (Array.isArray(target) && target.length > 1) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please Select Single record only.'));
      return;
    }
    const selected = Array.isArray(target) ? target[0] : (target?.data ? target.data : target);
    if (!selected?.id) {
      this.utilityService.showWarn(this.t('errorMessages.invalidRecord', 'Invalid record selected.'));
      return;
    }
    if (this.loadingCnList) return;

    this.selectedBookingNumber = selected.bookingNo || selected.bookingNumber || selected.id;
    this.loadingCnList = true;
    this.bookingService.getBookingDetailsWithPayload(selected.id, BOOKING_DETAILS_POPUP_PAYLOAD).subscribe({
      next: (res: any) => {
        this.loadingCnList = false;
        const bookingData = res?.data?.data || res?.data || {};
        this.cnList = this.extractGcs(bookingData, res);
        this.cnDialogVisible = true;
      },
      error: (err: any) => {
        this.loadingCnList = false;
        console.error('Error fetching booking details for CN List:', err);
        this.utilityService.showError(this.t('errorMessages.failedToFetchBookingDetails', 'Failed to fetch booking details.'));
      }
    });
  }

  openTripList(row?: any): void {
    const isEvent = row && (row instanceof Event || 'target' in row || 'stopPropagation' in row);
    const target = (!isEvent && row !== undefined && row !== null) ? row : this.selectedRow;
    if (!target || (Array.isArray(target) && target.length === 0)) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToView', 'Please select a row to view.'));
      return;
    }
    if (Array.isArray(target) && target.length > 1) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please Select Single record only.'));
      return;
    }
    const selected = Array.isArray(target) ? target[0] : (target?.data ? target.data : target);
    if (!selected?.id) {
      this.utilityService.showWarn(this.t('errorMessages.invalidRecord', 'Invalid record selected.'));
      return;
    }
    if (this.loadingTripList) return;

    this.selectedBookingNumber = selected.bookingNo || selected.bookingNumber || selected.id;
    this.loadingTripList = true;
    this.bookingService.getBookingDetailsWithPayload(selected.id, BOOKING_DETAILS_POPUP_PAYLOAD).subscribe({
      next: (res: any) => {
        this.loadingTripList = false;
        const bookingData = res?.data?.data || res?.data || {};
        this.tripList = this.extractTrips(bookingData, res);
        this.tripDialogVisible = true;
      },
      error: (err: any) => {
        this.loadingTripList = false;
        console.error('Error fetching booking details for Trip List:', err);
        this.utilityService.showError(this.t('errorMessages.failedToFetchBookingDetails', 'Failed to fetch booking details.'));
      }
    });
  }

  openExecutionPlan(row?: any): void {
    const isEvent = row && (row instanceof Event || 'target' in row || 'stopPropagation' in row);
    const target = (!isEvent && row !== undefined && row !== null) ? row : this.selectedRow;
    if (!target || (Array.isArray(target) && target.length === 0)) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToView', 'Please select a row to view.'));
      return;
    }
    if (Array.isArray(target) && target.length > 1) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please Select Single record only.'));
      return;
    }
    const selected = Array.isArray(target) ? target[0] : (target?.data ? target.data : target);
    if (!selected?.id) {
      this.utilityService.showWarn(this.t('errorMessages.invalidRecord', 'Invalid record selected.'));
      return;
    }
    if (this.loadingExecutionPlan) return;

    this.selectedBookingNumber = selected.bookingNo || selected.bookingNumber || selected.id;
    this.selectedBookingId = selected.id;
    this.loadingExecutionPlan = true;
    this.bookingService.getBookingDetailsWithPayload(selected.id, BOOKING_DETAILS_POPUP_PAYLOAD).subscribe({
      next: (res: any) => {
        this.loadingExecutionPlan = false;
        const bookingData = res?.data?.data || res?.data || {};
        const rawJobs = Array.isArray(bookingData?.bookingJobs) ? bookingData.bookingJobs : [];
        this.executionPlanJobs = [...rawJobs];
        this.executionPlanDialogVisible = true;
      },
      error: (err: any) => {
        this.loadingExecutionPlan = false;
        console.error('Error fetching booking details for Execution Plan:', err);
        this.utilityService.showError(this.t('errorMessages.failedToFetchBookingDetails', 'Failed to fetch booking details.'));
      }
    });
  }

  openPodList(row?: any): void {
    const isEvent = row && (row instanceof Event || 'target' in row || 'stopPropagation' in row);
    const target = (!isEvent && row !== undefined && row !== null) ? row : this.selectedRow;
    if (!target || (Array.isArray(target) && target.length === 0)) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToView', 'Please select a row to view.'));
      return;
    }
    if (Array.isArray(target) && target.length > 1) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please Select Single record only.'));
      return;
    }
    const selected = Array.isArray(target) ? target[0] : (target?.data ? target.data : target);
    if (!selected?.id) {
      this.utilityService.showWarn(this.t('errorMessages.invalidRecord', 'Invalid record selected.'));
      return;
    }
    if (this.loadingPodList) return;

    this.selectedBookingNumber = selected.bookingNo || selected.bookingNumber || selected.id;
    this.loadingPodList = true;
    this.bookingService.getBookingDetailsWithPayload(selected.id, BOOKING_DETAILS_POPUP_PAYLOAD).subscribe({
      next: (res: any) => {
        this.loadingPodList = false;
        const bookingData = res?.data?.data || res?.data || {};
        this.podFlatList = this.extractPodFlatList(bookingData, res);
        this.podDialogVisible = true;
      },
      error: (err: any) => {
        this.loadingPodList = false;
        console.error('Error fetching booking details for POD:', err);
        this.utilityService.showError(this.t('errorMessages.failedToFetchBookingDetails', 'Failed to fetch booking details.'));
      }
    });
  }

  isDocPdf(doc: any): boolean {
    const url = (doc?.signedUrl || doc?.attachmentUrl || '').toLowerCase();
    const docType = (doc?.documentType || '').toLowerCase();
    const docNumber = (doc?.documentNumber || '').toLowerCase();
    return url.includes('.pdf') || docType === 'pdf' || docNumber.endsWith('.pdf');
  }

  isDocImage(doc: any): boolean {
    const url = (doc?.signedUrl || doc?.attachmentUrl || '').toLowerCase();
    const docType = (doc?.documentType || '').toLowerCase();
    const docNumber = (doc?.documentNumber || '').toLowerCase();
    return (
      url.includes('.jpg') ||
      url.includes('.jpeg') ||
      url.includes('.png') ||
      url.includes('.webp') ||
      url.includes('.gif') ||
      ['jpg', 'jpeg', 'png', 'webp', 'gif', 'image'].includes(docType) ||
      docNumber.endsWith('.jpg') ||
      docNumber.endsWith('.jpeg') ||
      docNumber.endsWith('.png')
    );
  }

  private isPodDocument(att: any): boolean {
    if (!att) return false;
    const docType = String(att?.documentType || att?.docType || '').trim().toUpperCase();
    return docType === 'POD';
  }

  previewPodDoc(doc: any): void {
    const url = doc?.signedUrl || doc?.attachmentUrl || '';
    if (!url) {
      this.utilityService.showWarn(this.t('info.noPreviewAvailable', 'No preview available.'));
      return;
    }

    this.isPreviewPdf = this.isDocPdf(doc);
    this.isPreviewImage = this.isDocImage(doc);
    this.rawPreviewUrl = url;
    this.previewDocTitle = doc?.documentNumber || doc?.documentType || this.t('label.documentPreview', 'Document Preview');
    this.previewSafeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
    this.podPreviewDialogVisible = true;
  }

  closePodPreview(): void {
    this.podPreviewDialogVisible = false;
    this.previewSafeUrl = null;
    this.rawPreviewUrl = '';
    this.previewDocTitle = '';
    this.isPreviewPdf = false;
    this.isPreviewImage = false;
  }

  private extractPodFlatList(bookingData: any, response: any): any[] {
    const rawGcs = Array.isArray(bookingData?.gcs)
      ? bookingData.gcs
      : (Array.isArray(response?.gcs) ? response.gcs : []);

    const rawRootAttachments: any[] = [
      ...(Array.isArray(bookingData?.attachments) ? bookingData.attachments : []),
      ...(Array.isArray(response?.attachments) ? response.attachments : []),
      ...(Array.isArray(response?.data?.attachments) ? response.data.attachments : []),
      ...(Array.isArray(response?.data?.data?.attachments) ? response.data.data.attachments : []),
      ...(Array.isArray(bookingData?.podDocuments) ? bookingData.podDocuments : []),
      ...(Array.isArray(bookingData?.documents) ? bookingData.documents : [])
    ];

    // Filter to strictly show and include only documentType === "POD"
    const rootAttachments = rawRootAttachments.filter((att: any) => this.isPodDocument(att));

    const flatList: any[] = [];
    const usedAttachmentKeys = new Set<string>();

    rawGcs.forEach((gc: any) => {
      const cnNumber = gc.gcNumber || gc.cnNumber || gc.number || gc.id || '—';
      const cnId = gc.id;

      const rawGcAttachments: any[] = [
        ...(Array.isArray(gc?.attachments) ? gc.attachments : []),
        ...(Array.isArray(gc?.podDocuments) ? gc.podDocuments : []),
        ...(Array.isArray(gc?.documents) ? gc.documents : [])
      ];

      // Filter to strictly show and include only documentType === "POD"
      const gcAttachments = rawGcAttachments.filter((att: any) => this.isPodDocument(att));

      const matchedRoot = rootAttachments.filter((att: any) => {
        if (!att) return false;
        const attGcId = att.goodsConsignmentId || att.gcId;
        if (attGcId && (
          String(attGcId).toLowerCase() === String(cnId).toLowerCase() ||
          String(attGcId).toLowerCase() === String(cnNumber).toLowerCase()
        )) {
          return true;
        }
        if (rawGcs.length === 1) {
          return true;
        }
        return false;
      });

      const uniqueAttMap = new Map<string, any>();
      [...gcAttachments, ...matchedRoot].forEach((att: any) => {
        if (!att) return;
        const key = att.id || att.signedUrl || att.attachmentUrl || JSON.stringify(att);
        if (!uniqueAttMap.has(key)) {
          uniqueAttMap.set(key, att);
          usedAttachmentKeys.add(key);
        }
      });

      const cnDocs = Array.from(uniqueAttMap.values());
      // Only include rows where POD documents exist; other non-POD types are not shown
      if (cnDocs.length > 0) {
        cnDocs.forEach((att: any) => {
          flatList.push(this.createFlatRow(flatList.length + 1, cnNumber, cnId, att, true));
        });
      }
    });

    const remainingRoot = rootAttachments.filter((att: any) => {
      if (!att) return false;
      const key = att.id || att.signedUrl || att.attachmentUrl || JSON.stringify(att);
      return !usedAttachmentKeys.has(key);
    });

    remainingRoot.forEach((att: any) => {
      const key = att.id || att.signedUrl || att.attachmentUrl || JSON.stringify(att);
      if (!usedAttachmentKeys.has(key)) {
        usedAttachmentKeys.add(key);
        let matchedGc = rawGcs.find((gc: any) => {
          const attGcId = att.goodsConsignmentId || att.gcId;
          return attGcId && (
            String(attGcId).toLowerCase() === String(gc.id).toLowerCase() ||
            String(attGcId).toLowerCase() === String(gc.gcNumber || gc.cnNumber).toLowerCase()
          );
        });
        const fallbackCn = matchedGc
          ? (matchedGc.gcNumber || matchedGc.cnNumber || matchedGc.number || matchedGc.id)
          : (att.gcNumber || att.goodsConsignmentId || this.selectedBookingNumber || '—');
        flatList.push(this.createFlatRow(flatList.length + 1, fallbackCn, att.goodsConsignmentId || '', att, true));
      }
    });

    return flatList;
  }

  private createFlatRow(seq: number, cnNumber: string, cnId: string, att: any, hasDoc: boolean): any {
    return {
      seq: seq,
      id: att.id || `${cnId}-${seq}`,
      cnId: cnId,
      cnNumber: cnNumber,
      documentNumber: att.documentNumber || att.docNumber || att.number || '—',
      documentType: att.documentType || att.docType || 'POD',
      description: att.description || att.remark || att.remarks || '—',
      attachmentUrl: att.attachmentUrl || '',
      signedUrl: att.signedUrl || att.url || att.attachmentUrl || '',
      createdBy: att.createdBy || '—',
      createdByRole: att.createdByRole || '',
      createdAt: att.createdAt ? (this.datePipe.transform(att.createdAt, 'dd-MMM-yyyy') || att.createdAt) : '—',
      hasDoc: hasDoc,
      raw: att
    };
  }

  private initDialogColumns(): void {
    this.cnColumns = [
      { key: 'gcNumber', header: this.t('label.cnNumber', 'CN Number'), sortable: true, filterable: false, minWidth: '150px' },
      { key: 'gcDate', header: this.t('label.cnDate', 'CN Date'), sortable: true, filterable: false, minWidth: '130px' },
      { key: 'totalPackages', header: this.t('label.totalPackages', 'Total Packages'), sortable: true, filterable: false, minWidth: '130px', align: 'right' },
      { key: 'totalWeight', header: this.t('label.totalWeight', 'Total Weight'), sortable: true, filterable: false, minWidth: '130px', align: 'right' },
      { key: 'status', header: this.t('label.status', 'Status'), sortable: true, filterable: false, minWidth: '120px', align: 'center' }
    ];

    this.tripColumns = [
      { key: 'tripNumber', header: this.t('label.tripNumber', 'Trip Number'), sortable: true, filterable: false, minWidth: '150px' },
      { key: 'from', header: this.t('label.origin', 'Origin'), sortable: true, filterable: false, minWidth: '140px' },
      { key: 'to', header: this.t('label.destination', 'Destination'), sortable: true, filterable: false, minWidth: '140px' },
      { key: 'vehicleNumber', header: this.t('label.vehicleNumber', 'Vehicle Number'), sortable: true, filterable: false, minWidth: '130px' },
      { key: 'driverName', header: this.t('label.driverName', 'Driver Name'), sortable: true, filterable: false, minWidth: '130px' },
      { key: 'status', header: this.t('label.status', 'Status'), sortable: true, filterable: false, minWidth: '120px', align: 'center' },
      { key: 'startDate', header: this.t('label.startDate', 'Start Date'), sortable: true, filterable: false, minWidth: '130px' }
    ];

    this.podColumns = [
      { key: 'seq', header: '#', sortable: false, filterable: false, minWidth: '50px', width: '50px', align: 'center' },
      { key: 'cnNumber', header: this.t('label.cnNo', 'CN No.'), sortable: true, filterable: true, minWidth: '130px' },
      { key: 'documentNumber', header: this.t('label.docNumber', 'Document No.'), sortable: true, filterable: true, minWidth: '140px' },
      { key: 'documentType', header: this.t('label.documentType', 'Transaction Document'), sortable: true, filterable: true, minWidth: '160px' },
      { key: 'description', header: this.t('label.description', 'Description'), sortable: true, filterable: true, minWidth: '160px' },
      { key: 'createdBy', header: this.t('label.createdBy', 'Created By'), sortable: true, filterable: true, minWidth: '140px' },
      { key: 'createdAt', header: this.t('label.createdAt', 'Created At'), sortable: true, filterable: true, minWidth: '120px' }
    ];
  }

  openGhuHistory(ghu: string | null, cnNumber?: string, cnId?: string): void {
    this.selectedGhuForDamage = ghu || cnNumber || 'Unknown';
    this.showGhuHistoryDialog = true;
    this.fetchGhuDepsHistory(ghu, cnNumber, cnId);
  }

  fetchGhuDepsHistory(ghu: string | null, cnNumber?: string, cnIdParam?: string): void {
    let cnId = cnIdParam || '';
    if (!cnId && cnNumber) {
      const found = this.cnList.find(c => c.gcNumber === cnNumber);
      cnId = found?.id || '';
    }
    this.loadingGhuHistory = true;
    this.ghuHistoryList = [];

    const payload = ghu ? { ghuSerialNo: ghu } : {};

    this.hubService.getGhuDepsHistory(cnId, payload).subscribe({
      next: (res: any) => {
        this.loadingGhuHistory = false;
        const data = res?.data?.data || res?.data || res || [];
        const rawList = Array.isArray(data) ? data : (data && typeof data === 'object' ? [data] : []);
        const flattenedList: any[] = [];
        rawList.forEach((item: any) => {
          if (!item) return;
          const incidents = Array.isArray(item.incidents) ? item.incidents : [];
          incidents.forEach((inc: any) => {
            if (!inc) return;
            flattenedList.push({
              caseId: item.id,
              depsCaseNumber: item.depsCaseNumber,
              createdAt: item.createdAt || inc.createdAt || inc.incidentDateTime,
              totalClaimAmount: item.totalClaimAmount,
              incidentId: inc.id,
              depsIncidentNumber: inc.depsIncidentNumber,
              incidentLocation: inc.incidentLocation,
              incidentEvent: inc.incidentEvent,
              incidentDateTime: inc.incidentDateTime,
              incidentReportingDateTime: inc.incidentReportingDateTime,
              damageType: inc.damageType,
              damageSeverity: inc.damageSeverity,
              damageRemark: inc.damageRemark,
              depsType: inc.depsType,
              images: Array.isArray(inc.photosVideos)
                ? inc.photosVideos.map((img: any) => img.signedUrl || img.url)
                : (Array.isArray(inc.images) ? inc.images : [])
            });
          });
        });
        this.ghuHistoryList = flattenedList;
      },
      error: (err: any) => {
        this.loadingGhuHistory = false;
        console.error('Fetch GHU history error:', err);
        this.utilityService.showError(this.t('errorMessages.failedToFetchDepsHistory', 'Failed to fetch DEPS history.'));
      }
    });
  }

  private extractGcs(bookingData: any, response: any): any[] {
    const rawGcs = Array.isArray(bookingData?.gcs)
      ? bookingData.gcs
      : (Array.isArray(response?.gcs) ? response.gcs : []);

    const list = rawGcs.map((gc: any) => ({
      id: gc.id,
      gcNumber: gc.gcNumber || gc.cnNumber || gc.number || gc.id || '—',
      gcDate: gc.gcDate ? (this.datePipe.transform(gc.gcDate, 'dd-MMM-yyyy') || gc.gcDate) : (gc.createdAt ? (this.datePipe.transform(gc.createdAt, 'dd-MMM-yyyy') || gc.createdAt) : '—'),
      totalPackages: gc.totalPackages != null ? String(gc.totalPackages) : '—',
      totalWeight: gc.totalWeight != null ? `${gc.totalWeight} ${gc.raw?.loadWeightUom || gc.loadWeightUom || 'KG'}` : '—',
      status: gc.gcStatus?.codeValue || gc.status?.codeValue || gc.status || '—',
      depsCount: gc.depsCount ?? gc.deps_count ?? 0,
      raw: gc
    }));

    list.forEach((cnItem: any) => {
      if (cnItem.id) {
        this.hubService.getGhuDepsHistory(cnItem.id, {}).subscribe({
          next: (res: any) => {
            const data = res?.data?.data || res?.data || res || [];
            const rawList = Array.isArray(data) ? data : (data && typeof data === 'object' ? [data] : []);
            let count = 0;
            rawList.forEach((item: any) => {
              if (item?.incidents && Array.isArray(item.incidents)) {
                count += item.incidents.length;
              } else if (item) {
                count;
              }
            });
            cnItem.depsCount = count;
          },
          error: () => {}
        });
      }
    });

    return list;
  }

  private extractTrips(bookingData: any, response: any): any[] {
    const rawTrips = Array.isArray(bookingData?.trips)
      ? bookingData.trips
      : (Array.isArray(response?.trips) ? response.trips : []);

    if (rawTrips.length > 0) {
      return rawTrips.map((t: any) => ({
        id: t.id,
        tripNumber: t.tripNumber || t.tripNo ||  '',
        from: t.from || t.source || t.fromBranch?.branchName || t.fromBranch?.nameCode || t.fromBranch || '—',
        to: t.to || t.destination || t.toBranch?.branchName || t.toBranch?.nameCode || t.toBranch || '—',
        vehicleNumber: t.vehicleNumber || t.vehicle?.vehicleNumber || t.vehicle?.vehicleType || t.vehicleType?.vehicleType || '—',
        driverName: t.driverName || t.driver?.name || t.driver || '—',
        status: t.status?.codeValue || t.status || t.tripStatus || '—',
        startDate: t.startDate ? (this.datePipe.transform(t.startDate, 'mediumDate') || t.startDate) : (t.createdAt ? (this.datePipe.transform(t.createdAt, 'mediumDate') || t.createdAt) : '—'),
        raw: t
      }));
    }

    const rawJobs = Array.isArray(bookingData?.bookingJobs) ? bookingData.bookingJobs : [];
    const tripsMap = new Map<string, any>();
    rawJobs.forEach((job: any) => {
      if (job.trip) {
        const t = job.trip;
        const tripId = t.id || job.tripId;
        if (tripId && !tripsMap.has(tripId)) {
          tripsMap.set(tripId, {
            id: tripId,
            tripNumber: t.tripNumber || t.tripNo || t.number || '',
            from: t.from || t.source || job.from || '—',
            to: t.to || t.destination || job.to || '—',
            vehicleNumber: t.vehicleNumber || t.vehicle?.vehicleNumber || '—',
            driverName: t.driverName || t.driver?.name || '—',
            status: t.status?.codeValue || t.status || job.status || '—',
            startDate: t.startDate ? (this.datePipe.transform(t.startDate, 'mediumDate') || t.startDate) : (job.startDate ? (this.datePipe.transform(job.startDate, 'mediumDate') || job.startDate) : '—'),
            raw: t
          });
        }
      } else if (job.tripId) {
        if (!tripsMap.has(job.tripId)) {
          tripsMap.set(job.tripId, {
            id: job.tripId,
            tripNumber: job.tripNumber || job.tripNo || '',
            from: job.from || '—',
            to: job.to || '—',
            vehicleNumber: job.vehicleNumber || '—',
            driverName: job.driverName || '—',
            status: job.status?.codeValue || job.status || '—',
            startDate: job.startDate ? (this.datePipe.transform(job.startDate, 'mediumDate') || job.startDate) : (job.createdAt ? (this.datePipe.transform(job.createdAt, 'mediumDate') || job.createdAt) : '—'),
            raw: job
          });
        }
      }
    });

    return Array.from(tripsMap.values());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}



