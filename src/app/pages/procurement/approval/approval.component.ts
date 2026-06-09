import { TranslationService } from '@/core/i18n/translation.service';
import { Component, ViewEncapsulation, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UtilityService } from '../../../layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { Subject } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { ProcurementService } from '../procurement.service';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CommonModule } from '@angular/common';
import { ContractFormComponent } from '../../master/party/customer-contract/contract-form/contract-form.component';
import { MasterFormComponent } from '@/shared/master-form.component';
import { GsrnFormComponent } from '../gsrn/gsrn-form/gsrn-form.component';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

@Component({
  selector: 'app-approval',
  standalone: true,
  providers: [ConfirmationService, UiLabelPipe],
  imports: [
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    ButtonModule,
    CommonModule,
    ContractFormComponent,
    MasterFormComponent,
    FormsModule,
    InputTextModule,
    InputNumberModule,
    GsrnFormComponent,
    UiLabelPipe
  ],
  templateUrl: './approval.component.html',
  styleUrl: './approval.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ApprovalComponent implements OnInit, OnDestroy {

  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private process_Service = inject(ProcurementService);
  private translationService = inject(TranslationService);
  private formEvents = inject(MasterFormEventsService);
  private roleManagementService = inject(RoleManagementService);
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();

  showAddApproval = true;
  showRejectApproval = true;
  selectedRow: any = null;
  selectedHyperlinkRow: any = null;
  openHyperlinkDialog = false;
  fromPage = '';
  masterType = '';
  returnUrl = this.router.url;
  showRemarksDialog = false;
  remarks = '';
  approvalAmount: number | null = null;
  maxApprovalAmount: number = 0;
  dialogType: 'approve' | 'reject' = 'approve';
  private selectedId = '';

  // Table & Data Properties
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };

  // Permission & UI Controls
  showView = false;
  showAdd = false;
  showEdit = false;
  showDelete = false;
  role: any;
  moduleName = '';
  componentName = '';
  columnDefs: any[] = [];

  defaultColDef = {
    resizable: true,
    editable: false,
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
    const finalPayload = { ...this.buildPayload(payload), tableName: 'APPROVAL' };
    return this.process_Service.getApprovalList(finalPayload);
  };

  // ── Computed permission ────────────────────────────────────────────
  get enableApproval() {
    const selected = this.selectedRow;
    if (Array.isArray(selected)) {
      return (
        selected.length === 1 &&
        selected[0]?.status?.toUpperCase() !== 'REJECTED' &&
        selected[0]?.status?.toUpperCase() !== 'APPROVED'
      );
    } else if (selected) {
      return (
        selected.status?.toUpperCase() !== 'APPROVED' &&
        selected.status?.toUpperCase() !== 'REJECTED'
      );
    }
    return false;
  }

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
    this.role = JSON.parse(localStorage.getItem('selectedRole') || '{}');
    this.getData(this.lastPayload);
    this.setToolbarPermissions();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ── Selection ──────────────────────────────────────────────────────
  onSelectionChange(selected: any) {
    this.selectedRow = selected;
  }

  onHyperLinkClicked(row: any) {
    this.selectedHyperlinkRow = structuredClone(row);
    if (this.selectedHyperlinkRow.id) {
    this.fromPage = row.documentType?.codeValue || '';
    if (this.fromPage === 'Contract' && this.selectedHyperlinkRow.contractId) {
      this.masterType = 'Contract';
      this.selectedHyperlinkRow = { ...this.selectedHyperlinkRow, id: this.selectedHyperlinkRow.contractId };
    } else if (this.fromPage === 'PO' && this.selectedHyperlinkRow.poId) {
      this.selectedHyperlinkRow = { ...this.selectedHyperlinkRow, id: this.selectedHyperlinkRow.poId };
      this.masterType = 'po';
    } else if (this.fromPage === 'PR' && this.selectedHyperlinkRow.prId) {
      this.selectedHyperlinkRow = { ...this.selectedHyperlinkRow, id: this.selectedHyperlinkRow.prId };
      this.masterType = 'PR';
    } else if (this.fromPage === 'RFQ' && this.selectedHyperlinkRow.rfqId) {
      this.selectedHyperlinkRow = { ...this.selectedHyperlinkRow, id: this.selectedHyperlinkRow.rfqId };
      this.masterType = 'rfq';
    } else if (this.fromPage === 'Vendor' && this.selectedHyperlinkRow.vendorId) {
      this.selectedHyperlinkRow = { ...this.selectedHyperlinkRow, id: this.selectedHyperlinkRow.vendorId };
      this.masterType = 'vendor';
    } else if (this.fromPage === 'GSRN' && this.selectedHyperlinkRow.gsrnId) {
      this.masterType = 'GSRN';
      this.selectedHyperlinkRow = { ...this.selectedHyperlinkRow, id: this.selectedHyperlinkRow.gsrnId };
    } else if (this.fromPage === 'ORM' && this.selectedHyperlinkRow.ormId) {
      this.selectedHyperlinkRow = { ...this.selectedHyperlinkRow, id: this.selectedHyperlinkRow.ormId };
      this.masterType = 'orm';
    } else {
      this.masterType = '';
      this.selectedHyperlinkRow.id = '';
    }

    if (!this.selectedHyperlinkRow.id) {
      return this.utilityService.showInfo(`No valid Document Id found for ${this.fromPage}.`);
      } else {
        this.openHyperlinkDialog = true;
      }
    }

  }

  closeDialog(): void {
    this.openHyperlinkDialog = false;
    this.masterType = '';
    this.selectedHyperlinkRow = null;
  }

  onAddApproval() {
    let id = '';
    let row: any = null;

    if (Array.isArray(this.selectedRow)) {
      if (this.selectedRow.length !== 1) {
        this.utilityService.showWarn(
          this.translationService.translate('errorMessages.selectRowToApprove', 'Please select exactly one row to approve.')
        );
        return;
      }
      row = this.selectedRow[0];
      id = row?.id;
    } else {
      row = this.selectedRow;
      id = row?.id;
    }

    if (!id) {
      this.utilityService.showWarn(
        this.translationService.translate('errorMessages.noRowSelection', 'No row selected for approval.')
      );
      return;
    }

    this.selectedId = id;
    this.maxApprovalAmount = Number(row?.amount) || 0;
    this.approvalAmount = this.maxApprovalAmount;
    this.dialogType = 'approve';
    this.showRemarksDialog = true;
  }

  onRejectApproval() {
    let id = '';
    let row: any = null;

    if (Array.isArray(this.selectedRow)) {
      if (this.selectedRow.length !== 1) {
        this.utilityService.showWarn(
          this.translationService.translate('errorMessages.rejectApproval', 'Please select exactly one row to reject.')
        );
        return;
      }
      row = this.selectedRow[0];
      id = row?.id;
    } else {
      row = this.selectedRow;
      id = row?.id;
    }

    if (!id) {
      this.utilityService.showWarn(
        this.translationService.translate('errorMessages.selectRowToReject', 'No row selected for reject.')
      );
      return;
    }

    this.selectedId = id;
    this.approvalAmount = null;
    this.maxApprovalAmount = 0;
    this.dialogType = 'reject';
    this.showRemarksDialog = true;
  }

  submitRemarks() {
    if (!this.remarks || this.remarks.trim() === '') {
      this.utilityService.showWarn(
        this.translationService.translate('errorMessages.remarksRequired', 'Remarks are mandatory.')
      );
      return;
    }

    if (this.dialogType === 'approve') {
      if (this.isApprovalAmountInvalid()) {
        this.utilityService.showWarn(
          this.translationService.translate('errorMessages.approvalAmountRequired', 'Approval amount is mandatory.')
        );
        return;
      }
      if (this.isApprovalAmountExceeded()) {
        this.utilityService.showWarn(
          this.translationService.translate('errorMessages.approvalAmountExceeded', 'Approval amount cannot exceed original amount.')
        );
        return;
      }
    }

    const payload = {
      remarks: this.remarks,
      approvedAmount: this.dialogType === 'approve' ? this.approvalAmount : 0
    };

    if (this.dialogType === 'approve') {
      this.process_Service.approveById(this.selectedId, payload).subscribe({
        next: (response) => {
          if (response?.status === 'error') {
            this.utilityService.showError(response?.message || 'Approval failed.');
          } else {
            this.utilityService.showSuccess(response?.message || 'Approved successfully.');
            this.getData(this.lastPayload);
          }
          this.closeRemarksDialog();
        },
        error: (err) => {
          this.closeRemarksDialog();
        }
      });
    } else {
      this.process_Service.rejectById(this.selectedId, payload).subscribe({
        next: (response) => {
          if (response?.status === 'error') {
            this.utilityService.showError(response?.message);
          } else {
            this.utilityService.showSuccess(response?.message || 'Rejected successfully.');
            this.getData(this.lastPayload);
          }
          this.closeRemarksDialog();
        },
        error: (err) => {
          this.utilityService.showError(err?.error?.message);
          this.closeRemarksDialog();
        }
      });
    }
  }

  closeRemarksDialog() {
    this.showRemarksDialog = false;
    this.remarks = '';
    this.approvalAmount = null;
    this.maxApprovalAmount = 0;
    this.selectedId = '';
  }

  getDialogHeader(): string {
    return this.dialogType === 'approve' ? 'Approval Remarks' : 'Rejection Remarks';
  }

  isApprovalAmountInvalid(): boolean {
    if (this.dialogType === 'reject') return false;
    return (
      this.approvalAmount === null ||
      this.approvalAmount === undefined ||
      Number.isNaN(Number(this.approvalAmount))
    );
  }

  isApprovalAmountExceeded(): boolean {
    if (this.dialogType === 'reject') return false;
    if (this.approvalAmount === null || this.approvalAmount === undefined) return false;
    return Number(this.approvalAmount) > this.maxApprovalAmount;
  }

  isSubmitDisabled(): boolean {
    if (!this.remarks || this.remarks.trim() === '') return true;
    if (this.dialogType === 'approve') {
      if (this.isApprovalAmountInvalid()) return true;
      if (this.isApprovalAmountExceeded()) return true;
    }
    return false;
  }

  // ── Data & permissions ─────────────────────────────────────────────
  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(
      this.moduleName,
      this.componentName
    );
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
  }

  getData(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    const apiPayload = this.buildPayload();

    this.process_Service.getApprovalList(apiPayload).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: () => {
        this.utilityService.showError('Error fetching approval data.');
      }
    });
  }

  private buildPayload(extra: any = {}): any {
    const baseFilters = {
      ...(this.lastPayload.filters || {}),
      status: 'Pending',
      'role.roleId': { in: [this.role?.roleId] }
    };
    const extraFilters = extra.filters || {};

    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      ...(this.lastPayload.sortBy ? { sortBy: this.lastPayload.sortBy } : {}),
      ...(this.lastPayload.sortOrder ? { sortOrder: this.lastPayload.sortOrder } : {}),
      filters: {
        ...baseFilters,
        ...extraFilters
      },
      include: {
        department: { select: { nameCode: true } },
        documentType: { select: { codeValue: true } },
        role: {
          include: {
            role: { select: { nameCode: true } }
          }
        }
      },
      ...extra
    };
  }
}

