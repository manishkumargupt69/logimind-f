import { TranslationService } from '@/core/i18n/translation.service';

import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil, Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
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
import { BookingService } from '../services/booking.service';
import { ServiceJobsDialogComponent } from '@/shared/components/service-jobs-dialog/service-jobs-dialog.component';
import { MasterDataService } from '../services/master-data.service';
import { BOOKING_ENDPOINTS } from '@/apiEndPoint';


import { QuickFilterComponent, QuickFilterOption } from '@/shared/components/quick-filter/quick-filter.component';
import { ListStateService } from '@/shared/services/list-state.service';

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
    ServiceJobsDialogComponent,
    QuickFilterComponent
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
  private roleManagementService = inject(RoleManagementService);
  private translationService = inject(TranslationService);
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
      this.enableConfirmBr = false;
      return this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please Select Single record only.'));
    }
    this.enableTrack = isSingle;
    this.enableConfirmBr = singleRow && singleRow.brStatus && singleRow.brStatus.codeValue === 'Submitted';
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
  }

  getData(payload: any = {}) {
    if (payload) {
      this.lastPayload = { ...this.lastPayload, ...payload };
    }
    const apiPayload = this.buildPayload();
    if (payload?.filters) {
      apiPayload.filters = { ...apiPayload.filters, ...payload.filters };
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

  async confirmBr(row: any) {
    if (!row) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToConfirm', 'Please select a row to confirm.'));
      return;
    }
    // Before calling api, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    this.bookingService.confirmBooking(selected?.id).subscribe(response => {
      if (response && response['status'] === 'success') {
        this.utilityService.showSuccess(response?.message || 'Booking confirmed successfully.');
        this.getData(this.lastPayload);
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


  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}



