import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subject } from 'rxjs';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { DialogModule } from 'primeng/dialog';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';
import { MasterListComponent } from '@/shared/master-list.component';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { TripAdvanceRequestService } from '../trip-advance-request.service';
import { ApiClientService } from '@/core/api/api-client.service';
import { RoleManagementService } from '@/shared/services/role-management.service';

@Component({
  selector: 'app-disburse-advance-request-list',
  standalone: true,
  imports: [
    CommonModule,
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    FormsModule,
    ButtonModule,
    InputNumberModule,
    TextareaModule
  ],
  providers: [ConfirmationService],
  templateUrl: './disburse-advance-request-list.component.html'
})
export class DisburseAdvanceRequestListComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private utilityService = inject(UtilityService);
  private tripAdvanceRequestService = inject(TripAdvanceRequestService);
  private confirmationService = inject(ConfirmationService);
  private apiClient = inject(ApiClientService);
  private roleManagementService = inject(RoleManagementService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: 'createdAt', sortOrder: 'desc' };
  lastSelectedRows: any[] = [];
  showView = false;
  moduleName = '';
  componentName = '';
  showDisburse = false;
  showReject = false;
  showHappayDownload = false;
  showHappayUpload = false;
  showHsdDownload = false;
  showHsdUpload = false;

  showDisburseDialog = false;
  isSubmitting = false;
  selectedAdvanceForDisburse: any = null;
  disburseAmount: number | null = null;
  disburseRemarks: string = '';

  columnDefs: any[] = [];

  defaultColDef = {
    flex: 1,
    minWidth: 150,
    resizable: true,
    sortable: true
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    },
    rowStyle: { color: '#ffffff' }
  };

  ngOnInit(): void {
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });

    this.getData(this.lastPayload);
    this.setToolbarPermissions();
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showDisburse = permissions.includes('write');
    this.showReject = permissions.includes('write');
    this.showHappayDownload = permissions.includes('read');
    this.showHappayUpload = permissions.includes('write');
    this.showHsdDownload = permissions.includes('read');
    this.showHsdUpload = permissions.includes('write');
  }

  getData(payload: any) {
    this.tripAdvanceRequestService.getTripAdvanceRequests(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
      this.lastSelectedRows = []; // reset selections
    });
  }

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search
        ? { search: { name: this.lastPayload.search } }
        : {}),
      sortBy: this.lastPayload.sortBy,
      sortOrder: this.lastPayload.sortOrder,
      filters: {
        ...(this.lastPayload.filters || {}),
        OR: [
          { status: 'Pending' },
          { codeValue: 'Partially Disbursed' }
        ]
      },
      ...extra
    };
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  onSelectionChange(event: any) {
    this.lastSelectedRows = Array.isArray(event) ? event : [];
  }

  viewData(row: any) {
    if (!row || (Array.isArray(row) && row.length === 0)) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please select a record to view.'));
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    const advanceReqId = selected.tripAdvanceRequestId || selected.advanceRequestId || selected.advanceRequest?.id || selected.id;
    this.router.navigate(['/operations/fleet-operations/trip-advance-request/disburse-view'], {
      state: { row: { ...selected, id: advanceReqId }, viewMode: true }
    });
  }

  onDisburse(selectedRow: any) {
    if (!selectedRow || (Array.isArray(selectedRow) && selectedRow.length === 0)) return;

    const rows = Array.isArray(selectedRow) ? selectedRow : [selectedRow];
    if (rows.length > 1) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please select only one record to disburse.'));
      return;
    }

    // Extract the correct advance request ID since the row is a disbursement record
    const advanceRequestId = rows[0].tripAdvanceRequestId || rows[0].advanceRequestId || rows[0].advanceRequest?.id || rows[0].id;

    // Fetch the latest details to ensure accurate Balance Amt
    this.tripAdvanceRequestService.detailTripAdvance(advanceRequestId, { include: {} }).subscribe({
      next: (res: any) => {
        let latestData = res?.data?.data || res?.data || {};
        if (Array.isArray(latestData)) {
          latestData = latestData[0] || {};
        }

        if (latestData && Object.keys(latestData).length > 0) {
          this.selectedAdvanceForDisburse = latestData;
          const requestedAmt = this.selectedAdvanceForDisburse.advanceAmount || 0;
          const disbursedAmt = this.selectedAdvanceForDisburse.disburseAmount || 0;

          this.disburseAmount = requestedAmt - disbursedAmt;
          this.disburseRemarks = '';
          this.showDisburseDialog = true;
        } else {
          this.utilityService.showError(this.t('errorMessages.recordNotFound', 'Record not found.'));
        }
      },
      error: () => {
        this.utilityService.showError(this.t('errorMessages.failedToFetchDetails', 'Failed to fetch latest details.'));
      }
    });
  }

  confirmDisburse() {
    if (!this.disburseAmount || this.disburseAmount <= 0) {
      this.utilityService.showWarn(this.t('errorMessages.enterValidDisburseAmount', 'Please enter a valid disburse amount.'));
      return;
    }
    this.isSubmitting = true;

    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const formattedDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    const payload = {
      advanceRequestId: this.selectedAdvanceForDisburse.id,
      disburseAmount: this.disburseAmount,
      disburseDate: formattedDate,
      disburseSource: 'Cash',
      remarks: this.disburseRemarks
    };

    this.apiClient.post(`tripAdvanceDisburse/add-disburse`, payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.disbursementProcessed', 'Disbursement processed successfully.'));
        this.showDisburseDialog = false;
        this.isSubmitting = false;
        this.getData(this.lastPayload);
      },
      error: () => {
        this.utilityService.showError(this.t('errorMessages.failedToProcessDisbursement', 'Failed to process disbursement.'));
        this.isSubmitting = false;
      }
    });
  }

  onReject(selectedRow: any) {
    if (!selectedRow || (Array.isArray(selectedRow) && selectedRow.length === 0)) return;
    const rows = Array.isArray(selectedRow) ? selectedRow : [selectedRow];
    const ids = rows.map(r => r.tripAdvanceRequestId || r.advanceRequestId || r.advanceRequest?.id || r.id);
    this.tripAdvanceRequestService.updateAdvanceRequestStatus({ ids, status: 'Rejected' }).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.statusUpdated', 'Status updated successfully.'));
        this.getData(this.lastPayload);
      },
      error: () => this.utilityService.showError(this.t('errorMessages.failedToUpdateStatus', 'Failed to update status.'))
    });
  }

  onHappayDownload(selectedRow: any) {
    this.utilityService.showSuccess('Happay Download triggered.');
  }

  onHappayUpload(selectedRow: any) {
    this.utilityService.showSuccess('Happay Upload triggered.');
  }

  onHsdDownload(selectedRow: any) {
    this.utilityService.showSuccess('HSD Download triggered.');
  }

  onHsdUpload(selectedRow: any) {
    this.utilityService.showSuccess('HSD Upload triggered.');
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}