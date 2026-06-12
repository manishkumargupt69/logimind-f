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
import { TripAdvanceRequestService } from './trip-advance-request.service';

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
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: 'createdAt', sortOrder: 'desc' };
  lastSelectedRows: any[] = [];
  
  showDisburseDialog = false;
  isSubmitting = false;
  selectedAdvanceForDisburse: any = null;
  disburseAmount: number | null = null;
  disburseRemarks: string = '';

  columnDefs = [
    { field: 'advanceRequestNo', headerName: this.t('label.advanceRequestNo', 'Trip Advance Request No'), flex: 1, minWidth: 200, checkboxSelection: true, headerCheckboxSelection: true },
    { field: 'vehicleNumber', headerName: this.t('label.vehicleNumber', 'Vehicle Number'), flex: 1, minWidth: 150 },
    { field: 'tripNumber', headerName: this.t('label.tripNumber', 'Trip Number'), flex: 1, minWidth: 150 },
    { field: 'driverName', headerName: this.t('label.driverName', 'Driver Name'), flex: 1, minWidth: 150 },
    { field: 'advanceAmount', headerName: this.t('label.tripAdvanceAmount', 'Amount'), flex: 1, minWidth: 120 },
    { field: 'status', headerName: this.t('label.status', 'Status'), flex: 1, minWidth: 120 }
  ];
  
  defaultColDef = {
    flex: 1,
    minWidth: 150,
    resizable: true,
    sortable: true,
    cellStyle: { color: '#ffffff' }
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    },
  };

  ngOnInit(): void {
    this.getData(this.lastPayload);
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
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy,
      sortOrder: this.lastPayload.sortOrder,
      filters: { submit: { equals: true } }, // Only showing submitted requests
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
    if (!row) return;
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/operations/fleet-operations/trip-advance-request/disburse-view'], { 
      state: { row: selected, viewMode: true } 
    });
  }

  onDisburse(selectedRow: any) {
    if (!selectedRow || (Array.isArray(selectedRow) && selectedRow.length === 0)) return;
    
    const rows = Array.isArray(selectedRow) ? selectedRow : [selectedRow];
    if (rows.length > 1) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please select only one record to disburse.'));
      return;
    }
    
    this.selectedAdvanceForDisburse = rows[0];
    const requestedAmt = this.selectedAdvanceForDisburse.advanceAmount || 0;
    const disbursedAmt = this.selectedAdvanceForDisburse.disbursedAmount || 0;
    
    this.disburseAmount = requestedAmt - disbursedAmt;
    this.disburseRemarks = '';
    this.showDisburseDialog = true;
  }

  confirmDisburse() {
    if (!this.disburseAmount || this.disburseAmount <= 0) {
      this.utilityService.showWarn(this.t('errorMessages.enterValidApprovedAmount', 'Please enter a valid approved amount.'));
      return;
    }
    this.isSubmitting = true;
    const payload = {
      id: this.selectedAdvanceForDisburse.id,
      type: 'Cash', // Fallback type, your backend might track cash/bank dynamically elsewhere
      amount: this.disburseAmount,
      remarks: this.disburseRemarks
    };
    
    this.tripAdvanceRequestService.processDisbursement(payload as any).subscribe({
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
    const ids = rows.map(r => r.id);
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