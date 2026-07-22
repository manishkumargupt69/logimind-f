import { Component, ViewEncapsulation, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';
import { TabViewModule } from 'primeng/tabview';

import { MasterListComponent } from '@/shared/master-list.component';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { MaterialAgainstJobsheetService } from './material-against-jobsheet.service';

@Component({
  selector: 'app-material-against-jobsheet',
  standalone: true,
  providers: [ConfirmationService],
  imports: [
    CommonModule,
    FormsModule,
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    ButtonModule,
    InputNumberModule,
    TextareaModule,
    TabViewModule
  ],
  templateUrl: './material-against-jobsheet.component.html',
  styleUrl: './material-against-jobsheet.component.scss'
})
export class MaterialAgainstJobsheetComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private materialAgainstJobsheetService = inject(MaterialAgainstJobsheetService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private commonfunctionservice = inject(CommonFunctionService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();

  activeTabIndex = 0;
  moduleName = '';
  componentName = '';

  // Common Grid Settings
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

  gridOptions: any = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    },
    onCellValueChanged: (event: any) => this.onCellValueChanged(event),
    stopEditingWhenCellsLoseFocus: true,
  };

  // --- Material Pending Tab State ---
  pendingRowData: any[] = [];
  pendingTotalItems: number = 0;
  pendingLastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  pendingLastSelectedRows: any[] = [];

  // --- Material Complete Tab State ---
  completeRowData: any[] = [];
  completeTotalItems: number = 0;
  completeLastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  completeLastSelectedRows: any[] = [];


  // --- Material Return Tab State ---
  returnRowData: any[] = [];
  returnTotalItems: number = 0;
  returnLastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  returnLastSelectedRows: any[] = [];


  // Issue Material Dialog State
  showIssueDialog = false;
  isSubmitting = false;
  selectedMaterialForIssue: any = null;
  issueQty: number | null = null;
  issueRemarks: string = '';
  inventoryStockQty: number = 0;

  // Return Material Dialog State
  showReturnDialog = false;
  isSubmittingReturn = false;
  selectedMaterialForReturn: any = null;
  returnedQty: number | null = null;
  returnRemarks: string = '';

  // Inline Edit Remarks State
  showInlineRemarksDialog = false;
  inlineRemarks = '';
  inlinePendingPayload: any = null;

  // Toolbar permissions (shared layout)
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;

  ngOnInit(): void {
    // Get module and component from query params or session storage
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

    this.getPendingData(this.pendingLastPayload);
    this.setToolbarPermissions();
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
  }

  buildPendingPayload(extra: any = {}) {
    const lastFilters = this.pendingLastPayload.filters || {};
    const extraFilters = extra?.filters || {};
    const mergedFilters = {
      ...lastFilters,
      ...extraFilters,
      status: {
        codeValue: { in: ['Pending', 'Partially Issued'] }
      }
    };

    const searchValue = extra?.search !== undefined ? extra.search : (this.pendingLastPayload.search || '');

    return {
      page: extra?.page || this.pendingLastPayload.page || 1,
      limit: extra?.limit || this.pendingLastPayload.limit || 25,
      ...(searchValue ? { search: { name: searchValue } } : {}),
      sortBy: extra?.sortBy || this.pendingLastPayload.sortBy || 'createdAt',
      sortOrder: extra?.sortOrder || this.pendingLastPayload.sortOrder || 'desc',
      include: {
        status: {
          select: {
            codeValue: true
          }
        },
        jobSheet: {
          select: {
            jobSheetNumber: true,
            locationId: true,
            vehicleNumber: true
          }
        },
        item: {
          select: {
            itemCode: true,
            itemName: true,
            id: true
          }
        },
        store: {
          select: {
            id: true,
            storeName: true
          }
        },
        itemSubGroup: {
          select: {
            id: true,
            itemSubGroupName: true
          }
        }
      },
      ...extra,
      filters: mergedFilters
    };
  }

  buildCompletePayload(extra: any = {}) {
    const lastFilters = this.completeLastPayload.filters || {};
    const extraFilters = extra?.filters || {};
    const mergedFilters = {
      ...lastFilters,
      ...extraFilters,
      status: {
        codeValue: 'Completed'
      }
    };

    const searchValue = extra?.search !== undefined ? extra.search : (this.completeLastPayload.search || '');

    return {
      page: extra?.page || this.completeLastPayload.page || 1,
      limit: extra?.limit || this.completeLastPayload.limit || 25,
      ...(searchValue ? { search: { name: searchValue } } : {}),
      sortBy: extra?.sortBy || this.completeLastPayload.sortBy || 'createdAt',
      sortOrder: extra?.sortOrder || this.completeLastPayload.sortOrder || 'desc',
      include: {
        status: {
          select: {
            codeValue: true
          }
        },
        jobSheet: { select: { jobSheetNumber: true, locationId: true } },
        item: { select: { itemCode: true, itemName: true, id: true } },
        store: { select: { id: true, storeName: true } },
        itemSubGroup: {
          select: {
            id: true,
            itemSubGroupName: true

          }
        }
      },
      ...extra,
      filters: mergedFilters
    };
  }

  buildReturnPayload(extra: any = {}) {
    const lastFilters = this.returnLastPayload.filters || {};
    const extraFilters = extra?.filters || {};
    const mergedFilters = {
      ...lastFilters,
      ...extraFilters,
      status: {
        codeValue: 'Returned'
      }
    };

    const searchValue = extra?.search !== undefined ? extra.search : (this.returnLastPayload.search || '');

    return {
      page: extra?.page || this.returnLastPayload.page || 1,
      limit: extra?.limit || this.returnLastPayload.limit || 25,
      ...(searchValue ? { search: { name: searchValue } } : {}),
      sortBy: extra?.sortBy || this.returnLastPayload.sortBy || 'createdAt',
      sortOrder: extra?.sortOrder || this.returnLastPayload.sortOrder || 'desc',
      include: {
        status: {
          select: {
            codeValue: true
          }
        },
        jobSheet: { select: { jobSheetNumber: true, locationId: true } },
        item: { select: { itemCode: true, itemName: true, id: true } },
        store: { select: { id: true, storeName: true } },
        itemSubGroup: {
          select: {
            id: true,
            itemSubGroupName: true

          }
        }
      },
      ...extra,
      filters: mergedFilters
    };
  }

  getPendingData(payload?: any) {
    if (payload) {
      this.pendingLastPayload = { ...this.pendingLastPayload, ...payload };
    }
    this.materialAgainstJobsheetService.getMaterialAgainstJobsheetList(this.buildPendingPayload()).subscribe({
      next: (response) => {
        this.pendingRowData = response?.data?.data || response?.data || [];
        this.pendingTotalItems = response?.data?.totalRecords ?? response?.data?.totalCount ?? response?.data?.total ?? 0;
        this.pendingLastSelectedRows = [];
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToFetchData', 'Failed to fetch pending material list.'));
      }
    });
  }

  getCompleteData(payload?: any) {
    if (payload) {
      this.completeLastPayload = { ...this.completeLastPayload, ...payload };
    }
    this.materialAgainstJobsheetService.getMaterialAgainstJobsheetList(this.buildCompletePayload()).subscribe({
      next: (response) => {
        this.completeRowData = response?.data?.data || response?.data || [];
        this.completeTotalItems = response?.data?.totalRecords ?? response?.data?.totalCount ?? response?.data?.total ?? 0;
        this.completeLastSelectedRows = [];
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToFetchData', 'Failed to fetch complete material list.'));
      }
    });
  }

  getReturnData(payload?: any) {
    if (payload) {
      this.returnLastPayload = { ...this.returnLastPayload, ...payload };
    }
    this.materialAgainstJobsheetService.getMaterialAgainstJobsheetList(this.buildReturnPayload()).subscribe({
      next: (response) => {
        this.returnRowData = response?.data?.data || response?.data || [];
        this.returnTotalItems = response?.data?.totalRecords ?? response?.data?.totalCount ?? response?.data?.total ?? 0;
        this.returnLastSelectedRows = [];
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToFetchData', 'Failed to fetch return material list.'));
      }
    });
  }

  // --- Table Payload Handlers ---
  onPendingTablePayload(payload: any) {
    this.getPendingData(payload);
  }

  onCompleteTablePayload(payload: any) {
    this.getCompleteData(payload);
  }

  onReturnTablePayload(payload: any) {
    this.getReturnData(payload);
  }

  // --- Export Functions ---
  pendingExportFn = (payload: any) => {
    const finalPayload = this.buildPendingPayload(payload);
    return this.materialAgainstJobsheetService.getMaterialAgainstJobsheetList(finalPayload);
  };

  completeExportFn = (payload: any) => {
    const finalPayload = this.buildCompletePayload(payload);
    return this.materialAgainstJobsheetService.getMaterialAgainstJobsheetList(finalPayload);
  };

  returnExportFn = (payload: any) => {
    const finalPayload = this.buildReturnPayload(payload);
    return this.materialAgainstJobsheetService.getMaterialAgainstJobsheetList(finalPayload);
  };

  // --- Selection Changes ---
  onPendingSelectionChange(event: any) {
    if (Array.isArray(event)) {
      this.pendingLastSelectedRows = event;
    } else if (event) {
      this.pendingLastSelectedRows = [event];
    } else {
      this.pendingLastSelectedRows = [];
    }
  }

  onCompleteSelectionChange(event: any) {
    if (Array.isArray(event)) {
      this.completeLastSelectedRows = event;
    } else if (event) {
      this.completeLastSelectedRows = [event];
    } else {
      this.completeLastSelectedRows = [];
    }
  }

  onReturnSelectionChange(event: any) {
    if (Array.isArray(event)) {
      this.returnLastSelectedRows = event;
    } else if (event) {
      this.returnLastSelectedRows = [event];
    } else {
      this.returnLastSelectedRows = [];
    }
  }

  // --- Tab Changed ---
  onTabChange(event: any) {
    this.activeTabIndex = event.index;
    if (this.activeTabIndex === 0) {
      this.getPendingData(this.pendingLastPayload);
    } else if (this.activeTabIndex === 1) {
      this.getCompleteData(this.completeLastPayload);
    } else {
      this.getReturnData(this.returnLastPayload);
    }
  }

  // --- Actions ---
  async addData() {
    this.router.navigate(['/operations/fleet-operations/material-against-jobsheet/form'], {
      queryParams: { mode: 'add', returnUrl: this.router.url }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.showWarn('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.showWarn('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/operations/fleet-operations/material-against-jobsheet/form'], {
      queryParams: { id: selected.id, returnUrl: this.router.url }
    });
  }

  viewData(row: any) {
    if (!row) {
      if (this.activeTabIndex === 0) {
        this.getPendingData(this.pendingLastPayload);
      } else if (this.activeTabIndex === 1) {
        this.getCompleteData(this.completeLastPayload);
      } else {
        this.getReturnData(this.returnLastPayload);
      }
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/operations/fleet-operations/material-against-jobsheet/form'], {
      queryParams: { id: selected.id, viewOnly: true, returnUrl: this.router.url }
    });
  }

  confirmDelete(ids: string | string[]) {
    this.utilityService.showWarn('Delete operation is not supported for material against jobsheet.');
  }

  // --- Issue Material Logic ---
  onIssueMaterial(selectedRow: any) {
    const rows = Array.isArray(selectedRow) ? selectedRow : (selectedRow ? [selectedRow] : []);
    if (rows.length === 0) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please select a record.'));
      return;
    }
    if (rows.length > 1) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecordOnly', 'Please select only one record.'));
      return;
    }

    this.selectedMaterialForIssue = rows[0];
    const pending = this.selectedMaterialForIssue.pendingQty ??
      ((this.selectedMaterialForIssue.approvedQty ?? 0) - (this.selectedMaterialForIssue.issuedQty ?? 0));
    this.issueQty = pending > 0 ? pending : 0;
    this.issueRemarks = '';
    this.inventoryStockQty = 0;

    const locationId = this.selectedMaterialForIssue.locationId || this.selectedMaterialForIssue.jobSheet?.locationId;
    const storeId = this.selectedMaterialForIssue.storeId || this.selectedMaterialForIssue.store?.id;
    const itemId = this.selectedMaterialForIssue.itemId || this.selectedMaterialForIssue.item?.id || this.selectedMaterialForIssue.itemCode;
    const itemSubGroupId = this.selectedMaterialForIssue.itemSubGroupId || this.selectedMaterialForIssue.itemSubGroup?.id;

    if (itemId) {
      this.materialAgainstJobsheetService.getOnHandQty(locationId, storeId, itemId, itemSubGroupId).subscribe({
        next: (res) => {
          const dataArray = res?.data?.data || res?.data || res || [];
          this.inventoryStockQty = dataArray[0]?.stockQty ?? dataArray[0]?.availableQty ?? 0;
        },
        error: () => {
          this.inventoryStockQty = 0;
        }
      });
    }

    this.showIssueDialog = true;
  }

  confirmIssue() {
    if (this.issueQty === null || this.issueQty <= 0) {
      this.utilityService.showWarn(this.t('errorMessages.enterValidIssueQty', 'Please enter a valid issue quantity.'));
      return;
    }

    const pending = this.selectedMaterialForIssue.pendingQty ??
      ((this.selectedMaterialForIssue.approvedQty ?? 0) - (this.selectedMaterialForIssue.issuedQty ?? 0));
    if (this.issueQty > pending) {
      this.utilityService.showWarn(this.t('errorMessages.issueQtyExceedsPending', 'Issue quantity cannot exceed pending quantity.'));
      return;
    }

    if (this.issueQty > this.inventoryStockQty) {
      this.utilityService.showWarn(this.t('errorMessages.issueQtyExceedsStock', 'Issue quantity cannot exceed available stock quantity.'));
      return;
    }

    this.isSubmitting = true;
    const payload = {
      materialAgainstJsId: this.selectedMaterialForIssue.id,
      issueQty: this.issueQty,
      remarks: this.issueRemarks
    };

    this.materialAgainstJobsheetService.issueMaterial(payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('successMessages.materialIssued', 'Material issued successfully.'));
        this.showIssueDialog = false;
        this.isSubmitting = false;
        this.getPendingData(this.pendingLastPayload);
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToIssueMaterial', 'Failed to issue material.'));
        this.isSubmitting = false;
      }
    });
  }

  // --- Inline Edit Handler ---
  onCellValueChanged(event: any) {
    if (event.oldValue === event.newValue) return;

    const field = event.colDef.field;
    const newValue = parseFloat(event.newValue);

    if (isNaN(newValue) || newValue < 0) {
      event.data[field] = event.oldValue;
      if (event.api) event.api.applyTransaction({ update: [event.data] });
      this.utilityService.showWarn(this.t('errorMessages.enterValidQty', 'Please enter a valid positive number.'));
      return;
    }

    if (field === 'issuedQty') {
      this.handleIssueQtyChange(event, newValue);
    } else if (field === 'returnedQty') {
      this.handleReturnedQtyChange(event, newValue);
    } else {
      // Revert edits on unsupported fields
      event.data[field] = event.oldValue;
      if (event.api) event.api.applyTransaction({ update: [event.data] });
      this.utilityService.showWarn(this.t('warnMessages.unsupportedInlineEdit', 'Inline editing is currently only supported for Issue Quantity and Return Quantity.'));
    }
  }

  handleIssueQtyChange(event: any, newValue: number) {
    const field = event.colDef.field;
    const row = event.data;
    const approvedQty = row.approvedQty ?? 0;
    const oldIssuedQty = parseFloat(event.oldValue) || 0;
    const deltaQty = newValue - oldIssuedQty;

    // 0. newValue >= issuedQty check
    if (newValue < oldIssuedQty) {
      event.data[field] = event.oldValue;
      if (event.api) event.api.applyTransaction({ update: [event.data] });
      this.utilityService.showError(this.t('errorMessages.issueCannotBeLessThanAlreadyIssued', 'New issued quantity cannot be less than the already issued quantity.'));
      return;
    }

    // 1. newValue > approvedQty => error toast & revert
    if (newValue > approvedQty) {
      event.data[field] = event.oldValue;
      if (event.api) {
        event.api.applyTransaction({ update: [event.data] });
      }
      this.utilityService.showError(this.t('errorMessages.issueExceedsApproved', 'Issue quantity cannot be greater than approved quantity.'));
      return;
    }

    // 2. newValue < approvedQty => open remarks modal
    if (newValue < approvedQty) {
      this.inlinePendingPayload = {
        type: 'issue',
        node: event.node,
        api: event.api,
        field: field,
        oldValue: event.oldValue,
        row: row,
        newValue: newValue,
        deltaQty: deltaQty
      };
      this.inlineRemarks = '';
      this.showInlineRemarksDialog = true;
      return;
    }

    // 3. newValue == approvedQty => call API with blank remarks
    if (newValue === approvedQty) {
      this.executeInlineIssue(row.id, deltaQty, '', event.node, field, event.oldValue, event.api);
    }
  }

  handleReturnedQtyChange(event: any, newValue: number) {
    const field = event.colDef.field;
    const row = event.data;
    const oldVal = parseFloat(event.oldValue) || 0;

    const maxToBeReturned = row.toBeReturnedQty ?? ((row.issuedQty ?? 0) - (row.consumedQty ?? 0));
    const maxAllowed = maxToBeReturned > 0 ? maxToBeReturned : (oldVal > 0 ? oldVal : (row.issuedQty ?? 0));

    if (newValue <= 0) {
      event.data[field] = event.oldValue;
      if (event.api) event.api.applyTransaction({ update: [event.data] });
      this.utilityService.showWarn(this.t('errorMessages.enterValidReturnedQty', 'Please enter a valid returned quantity.'));
      return;
    }

    if (maxAllowed > 0 && newValue > maxAllowed) {
      event.data[field] = event.oldValue;
      if (event.api) event.api.applyTransaction({ update: [event.data] });
      this.utilityService.showError(this.t('errorMessages.returnedQtyExceedsToBeReturned', 'Returned quantity cannot exceed to-be-returned quantity.'));
      return;
    }

    this.executeInlineReturn(row.id, newValue, '', event.node, field, event.oldValue, event.api);
  }

  confirmInlineRemarks() {
    if (!this.inlineRemarks || this.inlineRemarks.trim() === '') {
      this.utilityService.showWarn(this.t('errorMessages.remarksRequired', 'Remarks are required when issuing less than approved quantity.'));
      return;
    }
    const payload = this.inlinePendingPayload;
    this.showInlineRemarksDialog = false;
    if (payload?.type === 'return') {
      this.executeInlineReturn(payload.row.id, payload.newValue, this.inlineRemarks, payload.node, payload.field, payload.oldValue, payload.api);
    } else {
      this.executeInlineIssue(payload.row.id, payload.deltaQty, this.inlineRemarks, payload.node, payload.field, payload.oldValue, payload.api);
    }
    this.inlinePendingPayload = null;
  }

  cancelInlineRemarks() {
    const payload = this.inlinePendingPayload;
    if (payload) {
      payload.row[payload.field] = payload.oldValue;
      const api = payload.api || payload.node?.api || payload.node?.gridApi;
      if (api) api.applyTransaction({ update: [payload.row] });
    }
    this.showInlineRemarksDialog = false;
    this.inlinePendingPayload = null;
  }

  executeInlineIssue(id: string, issueQty: number, remarks: string, node: any, field: string, oldValue: any, gridApi?: any) {
    const apiPayload = {
      materialAgainstJsId: id,
      issueQty: issueQty,
      remarks: remarks
    };

    this.materialAgainstJobsheetService.issueMaterial(apiPayload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('successMessages.materialIssued', 'Material issued successfully.'));
        if (this.activeTabIndex === 0) this.getPendingData(this.pendingLastPayload);
      },
      error: (err) => {
        const rowData = node?.data || node;
        if (rowData && field) {
          rowData[field] = oldValue;
        }
        const api = gridApi || node?.api || node?.gridApi;
        if (api && rowData) {
          api.applyTransaction({ update: [rowData] });
        }
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToIssueMaterial', 'Failed to issue material.'));
      }
    });
  }

  executeInlineReturn(id: string, returnedQty: number, remarks: string, node: any, field: string, oldValue: any, gridApi?: any) {
    const apiPayload = {
      materialAgainstJsId: id,
      returnedQty: returnedQty,
      remarks: remarks
    };

    this.materialAgainstJobsheetService.returnMaterial(apiPayload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('successMessages.materialReturned', 'Material returned successfully.'));
        if (this.activeTabIndex === 2) {
          this.getReturnData(this.returnLastPayload);
        } else if (this.activeTabIndex === 1) {
          this.getCompleteData(this.completeLastPayload);
        } else {
          this.getPendingData(this.pendingLastPayload);
        }
      },
      error: (err) => {
        const rowData = node?.data || node;
        if (rowData && field) {
          rowData[field] = oldValue;
        }
        const api = gridApi || node?.api || node?.gridApi;
        if (api && rowData) {
          api.applyTransaction({ update: [rowData] });
        }
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToReturnMaterial', 'Failed to return material.'));
      }
    });
  }

  // --- Return Material Logic ---
  onReturnMaterial(selectedRow: any) {
    console.log("selected ", selectedRow)
    const rows = Array.isArray(selectedRow) ? selectedRow : (selectedRow ? [selectedRow] : []);
    if (rows.length === 0) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please select a record.'));
      return;
    }
    if (rows.length > 1) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecordOnly', 'Please select only one record.'));
      return;
    }

    this.selectedMaterialForReturn = rows[0];
    const toBeReturned = this.selectedMaterialForReturn.toBeReturnedQty ?? 0;
    this.returnedQty = toBeReturned > 0 ? toBeReturned : 0;
    this.returnRemarks = '';

    this.showReturnDialog = true;
  }

  confirmReturn() {
    if (this.returnedQty === null || this.returnedQty <= 0) {
      this.utilityService.showWarn(this.t('errorMessages.enterValidReturnedQty', 'Please enter a valid returned quantity.'));
      return;
    }

    const toBeReturned = this.selectedMaterialForReturn.toBeReturnedQty ?? 0;
    if (this.returnedQty > toBeReturned) {
      this.utilityService.showWarn(this.t('errorMessages.returnedQtyExceedsToBeReturned', 'Returned quantity cannot exceed to-be-returned quantity.'));
      return;
    }

    this.isSubmittingReturn = true;
    const payload = {
      materialAgainstJsId: this.selectedMaterialForReturn.id,
      returnedQty: this.returnedQty,
      remarks: this.returnRemarks
    };

    this.materialAgainstJobsheetService.returnMaterial(payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('successMessages.materialReturned', 'Material returned successfully.'));
        this.showReturnDialog = false;
        this.isSubmittingReturn = false;
        this.getReturnData(this.returnLastPayload);
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToReturnMaterial', 'Failed to return material.'));
        this.isSubmittingReturn = false;
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
