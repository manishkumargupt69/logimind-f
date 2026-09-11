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
import { InputTextModule } from 'primeng/inputtext';

import { MasterListComponent } from '@/shared/master-list.component';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { MaterialAgainstJobsheetService } from './material-against-jobsheet.service';
import { SerialNoDialogComponent } from '@/shared/components/serial-no-dialog/serialNo-dialog.component';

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
    InputTextModule,
    TextareaModule,
    TabViewModule,
    SerialNoDialogComponent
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
  issueSerialNos: string[] = [];
  issueItemsList: any[] = [];
  currentIssueIndex: number = 0;

  // Serial No Dialog State (Shared app-serial-no-dialog component)
  serialDialogVisible = false;
  serialQty = 0;
  initialSerials: string[] = [];
  serialDialogMode: 'issue' | 'inlineIssue' | 'return' | 'inlineReturn' = 'issue';

  // Return Material Dialog State
  showReturnDialog = false;
  isSubmittingReturn = false;
  selectedMaterialForReturn: any = null;
  returnedQty: number | null = null;
  returnRemarks: string = '';
  returnSerialNos: string[] = [];
  returnItemsList: any[] = [];
  currentReturnIndex: number = 0;

  // Consume Material Dialog State
  showConsumeDialog = false;
  isSubmittingConsume = false;
  selectedMaterialForConsume: any = null;
  consumedQty: number | null = null;
  consumeItemsList: any[] = [];
  currentConsumeIndex: number = 0;

  // Inline Edit Remarks / Issue State
  showInlineRemarksDialog = false;
  inlineRemarks = '';
  inlinePendingPayload: any = null;
  inlineSerialNos: string[] = [];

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
            id: true,
            jobSheetNumber: true,
            locationId: true,
            vehicleNumber: true,
            status: {
              select: {
                codeValue: true
              }
            }
          }
        },
        item: {
          select: {
            itemCode: true,
            itemName: true,
            id: true,
            serialNumber: true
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
        },
        stockStatus: {
          select: {
            id: true,
            nameCode: true
          }
        },
        inventoryStatus: {
          select: {
            id: true,
            nameCode: true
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
        jobSheet: {
          select: {
            id: true,
            jobSheetNumber: true,
            locationId: true,
            vehicleNumber: true,
            status: {
              select: {
                codeValue: true
              }
            }
          }
        },
        item: { select: { itemCode: true, itemName: true, id: true, serialNumber: true, uom: true } },
        store: { select: { id: true, storeName: true } },
        itemSubGroup: {
          select: {
            id: true,
            itemSubGroupName: true

          }
        },
        stockStatus: {
          select: {
            id: true,
            nameCode: true
          }
        },
        inventoryStatus: {
          select: {
            id: true,
            nameCode: true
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
        codeValue: { in: ['Returned', 'Issued', 'Partially Issued', 'Return Pending'] }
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
        jobSheet: {
          select: {
            id: true,
            jobSheetNumber: true,
            locationId: true,
            vehicleNumber: true,
            status: {
              select: {
                codeValue: true
              }
            }
          }
        },
        item: { select: { itemCode: true, itemName: true, id: true, serialNumber: true, uom: true } },
        store: { select: { id: true, storeName: true } },
        itemSubGroup: {
          select: {
            id: true,
            itemSubGroupName: true

          }
        },
        stockStatus: {
          select: {
            id: true,
            nameCode: true
          }
        },
        inventoryStatus: {
          select: {
            id: true,
            nameCode: true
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

  requiresSerialNumber(materialOrRow: any): boolean {
    if (!materialOrRow) return false;
    return !!(materialOrRow.item?.serialNumber === true || materialOrRow.serialNumber === true);
  }

  getUomDisplay(material: any): string {
    if (!material) return '—';
    if (material.uomName) return material.uomName;
    if (material.uom) {
      if (typeof material.uom === 'object') {
        return material.uom.codeValue || material.uom.name || material.uom.id || '—';
      }
      return String(material.uom);
    }
    if (material.item?.uom) {
      if (typeof material.item.uom === 'object') {
        return material.item.uom.codeValue || material.item.uom.name || material.item.uom.id || '—';
      }
      return String(material.item.uom);
    }
    if (material.item?.uomName) return material.item.uomName;
    return '—';
  }

  getInventoryStatusDisplay(material: any): string {
    if (!material) return '—';
    if (material.inventoryStatus) {
      if (typeof material.inventoryStatus === 'object') {
        return material.inventoryStatus.nameCode || material.inventoryStatus.status || material.inventoryStatus.code || '—';
      }
      return String(material.inventoryStatus);
    }
    if (material.inventoryStatusName) return material.inventoryStatusName;
    return '—';
  }

  getStockStatusDisplay(material: any): string {
    if (!material) return '—';
    if (material.stockStatus) {
      if (typeof material.stockStatus === 'object') {
        return material.stockStatus.nameCode || material.stockStatus.status || material.stockStatus.code || '—';
      }
      return String(material.stockStatus);
    }
    if (material.stockStatusName) return material.stockStatusName;
    return '—';
  }

  getStatusValue(row: any): string {
    if (!row) return '';
    if (typeof row.status === 'string') return row.status;
    if (row.status?.codeValue) return row.status.codeValue;
    if (row.status?.name) return row.status.name;
    if (row.statusCodeValue) return row.statusCodeValue;
    if (row.statusName) return row.statusName;
    if (row['status.codeValue']) return row['status.codeValue'];
    if (row.materialStatus?.codeValue) return row.materialStatus.codeValue;
    if (row.materialStatus?.name) return row.materialStatus.name;
    if (typeof row.materialStatus === 'string') return row.materialStatus;
    return '';
  }

  isJobSheetOperationallyClosed(row: any): boolean {
    if (!row) return false;
    const js = row.jobSheet || row;
    const statusVal =
      js?.status?.codeValue ||
      js?.status?.name ||
      (typeof js?.status === 'string' ? js?.status : '') ||
      js?.statusCodeValue ||
      js?.statusName ||
      row?.jobSheetStatus ||
      row?.jobSheetStatusCodeValue ||
      '';
    const normalized = String(statusVal).toLowerCase().replace(/[\s_-]+/g, '');
    return normalized === 'operationallyclosed' || normalized === 'closed';
  }

  isConsumeButtonEnabled(): boolean {
    if (!this.returnLastSelectedRows || this.returnLastSelectedRows.length === 0) {
      return false;
    }
    return !this.returnLastSelectedRows.some((row) => this.isJobSheetOperationallyClosed(row));
  }

  isReturnButtonEnabled(): boolean {
    if (!this.returnLastSelectedRows || this.returnLastSelectedRows.length === 0) {
      return false;
    }
    return this.returnLastSelectedRows.every((row) => {
      const statusVal = this.getStatusValue(row);
      const normalized = String(statusVal).toLowerCase().replace(/[\s_-]+/g, '');
      return normalized === 'returnpending';
    });
  }

  trackByIndex(index: number): number {
    return index;
  }

  onIssueQtyChange() {
    // Keep existing serial numbers intact regardless of quantity changes
  }

  onReturnedQtyChange() {
    if (this.returnedQty !== null && this.returnedQty !== undefined && this.returnedQty >= 0) {
      const floorQty = Math.floor(this.returnedQty);
      if (this.returnSerialNos.length > floorQty) {
        this.returnSerialNos = this.returnSerialNos.slice(0, floorQty);
      }
    }
  }

  openIssueSerialDialog() {
    if (!this.issueQty || this.issueQty <= 0) {
      this.utilityService.showWarn(this.t('errorMessages.enterValidIssueQty', 'Please enter a valid issue quantity.'));
      return;
    }
    this.serialQty = Math.floor(this.issueQty);
    this.initialSerials = [...this.issueSerialNos];
    this.serialDialogMode = 'issue';
    this.serialDialogVisible = true;
  }

  openReturnSerialDialog() {
    if (!this.returnedQty || this.returnedQty <= 0) {
      this.utilityService.showWarn(this.t('errorMessages.enterValidReturnedQty', 'Please enter a valid returned quantity.'));
      return;
    }
    this.serialQty = Math.floor(this.returnedQty);
    this.initialSerials = [...this.returnSerialNos];
    this.serialDialogMode = 'return';
    this.serialDialogVisible = true;
  }

  closeSerialDialog() {
    this.serialDialogVisible = false;
    if ((this.serialDialogMode === 'inlineIssue' || this.serialDialogMode === 'inlineReturn') && this.inlinePendingPayload) {
      const payload = this.inlinePendingPayload;
      payload.row[payload.field] = payload.oldValue;
      const api = payload.api || payload.node?.api || payload.node?.gridApi;
      if (api) api.applyTransaction({ update: [payload.row] });
      this.inlinePendingPayload = null;
    }
  }

  saveSerials(serials: string[]) {
    this.serialDialogVisible = false;
    if (this.serialDialogMode === 'issue') {
      this.issueSerialNos = serials;
    } else if (this.serialDialogMode === 'return') {
      this.returnSerialNos = serials;
    } else if (this.serialDialogMode === 'inlineIssue' && this.inlinePendingPayload) {
      this.inlineSerialNos = serials;
      const payload = this.inlinePendingPayload;
      if (payload.requiresRemarks) {
        this.inlineRemarks = '';
        this.showInlineRemarksDialog = true;
      } else {
        this.executeInlineIssue(
          payload.row.id,
          payload.deltaQty,
          '',
          serials,
          payload.node,
          payload.field,
          payload.oldValue,
          payload.api
        );
        this.inlinePendingPayload = null;
      }
    } else if (this.serialDialogMode === 'inlineReturn' && this.inlinePendingPayload) {
      const payload = this.inlinePendingPayload;
      this.executeInlineReturn(
        payload.row.id,
        payload.returnedQty,
        '',
        serials,
        payload.node,
        payload.field,
        payload.oldValue,
        payload.api
      );
      this.inlinePendingPayload = null;
    }
  }

  confirmDelete(ids: string | string[]) {
    this.utilityService.showWarn('Delete operation is not supported for material against jobsheet.');
  }

  // --- Issue Material Logic ---
  onIssueMaterial(selectedRow: any) {
    const rows = Array.isArray(selectedRow) ? selectedRow : (selectedRow ? [selectedRow] : []);
    if (rows.length === 0 && this.pendingLastSelectedRows.length > 0) {
      rows.push(...this.pendingLastSelectedRows);
    }
    if (rows.length === 0) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please select a record.'));
      return;
    }

    if (this.pendingLastSelectedRows.length > 1) {
      this.issueItemsList = [...this.pendingLastSelectedRows];
      this.currentIssueIndex = 0;
    } else {
      const targetRow = rows[0];
      if (this.pendingRowData && this.pendingRowData.length > 0) {
        this.issueItemsList = [...this.pendingRowData];
        const foundIndex = this.pendingRowData.findIndex(r => r.id === targetRow.id);
        this.currentIssueIndex = foundIndex >= 0 ? foundIndex : 0;
      } else {
        this.issueItemsList = [targetRow];
        this.currentIssueIndex = 0;
      }
    }

    this.loadIssueItemByIndex(this.currentIssueIndex);
    this.showIssueDialog = true;
  }

  loadIssueItemByIndex(index: number): void {
    if (!this.issueItemsList || index < 0 || index >= this.issueItemsList.length) {
      return;
    }
    this.currentIssueIndex = index;
    this.selectedMaterialForIssue = this.issueItemsList[index];

    const pending = this.selectedMaterialForIssue.pendingQty ??
      ((this.selectedMaterialForIssue.approvedQty ?? 0) - (this.selectedMaterialForIssue.issuedQty ?? 0));
    this.issueQty = pending > 0 ? pending : 0;
    this.issueRemarks = '';
    this.inventoryStockQty = 0;
    this.issueSerialNos = [];

    const locationId = this.selectedMaterialForIssue.locationId || this.selectedMaterialForIssue.jobSheet?.locationId;
    const storeId = this.selectedMaterialForIssue.storeId || this.selectedMaterialForIssue.store?.id;
    const itemId = this.selectedMaterialForIssue.itemId || this.selectedMaterialForIssue.item?.id || this.selectedMaterialForIssue.itemCode;
    const itemSubGroupId = this.selectedMaterialForIssue.itemSubGroupId || this.selectedMaterialForIssue.itemSubGroup?.id;

    const stockStatus = this.selectedMaterialForIssue.stockStatus?.nameCode
      ? { nameCode: this.selectedMaterialForIssue.stockStatus.nameCode }
      : (typeof this.selectedMaterialForIssue.stockStatus === 'string' && this.selectedMaterialForIssue.stockStatus
        ? { nameCode: this.selectedMaterialForIssue.stockStatus }
        : { nameCode: 'Available (AVL)' });

    const inventoryStatus = this.selectedMaterialForIssue.inventoryStatus?.nameCode
      ? { nameCode: this.selectedMaterialForIssue.inventoryStatus.nameCode }
      : (typeof this.selectedMaterialForIssue.inventoryStatus === 'string' && this.selectedMaterialForIssue.inventoryStatus
        ? { nameCode: this.selectedMaterialForIssue.inventoryStatus }
        : { nameCode: 'New (NEW)' });

    if (itemId) {
      this.materialAgainstJobsheetService.getOnHandQty(locationId, storeId, itemId, itemSubGroupId, inventoryStatus, stockStatus).subscribe({
        next: (res) => {
          const dataArray = res?.data?.data || res?.data || res || [];
          this.inventoryStockQty = dataArray[0]?.stockQty ?? dataArray[0]?.availableQty ?? 0;
        },
        error: () => {
          this.inventoryStockQty = 0;
        }
      });
    }
  }

  onPreviousIssueItem(): void {
    if (this.currentIssueIndex > 0) {
      this.loadIssueItemByIndex(this.currentIssueIndex - 1);
    }
  }

  onNextIssueItem(): void {
    if (this.currentIssueIndex < this.issueItemsList.length - 1) {
      this.loadIssueItemByIndex(this.currentIssueIndex + 1);
    }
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

    if (this.requiresSerialNumber(this.selectedMaterialForIssue)) {
      const requiredQty = Math.floor(this.issueQty);
      if (this.issueSerialNos.length !== requiredQty) {
        this.openIssueSerialDialog();
        return;
      }
    }

    this.isSubmitting = true;
    const serialNos = this.requiresSerialNumber(this.selectedMaterialForIssue)
      ? this.issueSerialNos
      : [];

    const payload = {
      materialAgainstJsId: this.selectedMaterialForIssue.id,
      issueQty: this.issueQty,
      remarks: this.issueRemarks,
      serialNos: serialNos
    };

    this.materialAgainstJobsheetService.issueMaterial(payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('common.materialIssued', 'Material issued successfully.'));
        this.isSubmitting = false;
        this.issueSerialNos = [];
        this.getPendingData(this.pendingLastPayload);

        // Advance to next item or close dialog if all processed
        if (this.currentIssueIndex < this.issueItemsList.length - 1) {
          this.loadIssueItemByIndex(this.currentIssueIndex + 1);
        } else {
          this.showIssueDialog = false;
        }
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

    if (field === 'consumedQty') {
      this.handleConsumedQtyChange(event, newValue);
    } else if (field === 'issuedQty') {
      this.handleIssueQtyChange(event, newValue);
    } else if (field === 'returnedQty') {
      this.handleReturnedQtyChange(event, newValue);
    } else {
      // Revert edits on unsupported fields
      event.data[field] = event.oldValue;
      if (event.api) event.api.applyTransaction({ update: [event.data] });
      this.utilityService.showWarn(this.t('warnMessages.unsupportedInlineEdit', 'Inline editing is currently supported for Consumed Qty, Issued Qty, and Returned Qty.'));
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

    const isSerialReq = this.requiresSerialNumber(row);
    const isRemarksReq = newValue < approvedQty;

    if (isSerialReq) {
      this.inlinePendingPayload = {
        type: 'issue',
        node: event.node,
        api: event.api,
        field: field,
        oldValue: event.oldValue,
        row: row,
        newValue: newValue,
        deltaQty: deltaQty,
        requiresSerial: true,
        requiresRemarks: isRemarksReq
      };
      this.serialQty = Math.floor(deltaQty);
      this.initialSerials = [];
      this.serialDialogMode = 'inlineIssue';
      this.serialDialogVisible = true;
      return;
    }

    if (isRemarksReq) {
      this.inlinePendingPayload = {
        type: 'issue',
        node: event.node,
        api: event.api,
        field: field,
        oldValue: event.oldValue,
        row: row,
        newValue: newValue,
        deltaQty: deltaQty,
        requiresSerial: false,
        requiresRemarks: true
      };
      this.inlineRemarks = '';
      this.showInlineRemarksDialog = true;
      return;
    }

    // 3. newValue == approvedQty and no serial number required => call API with blank remarks & empty serialNos
    if (newValue === approvedQty && !isSerialReq) {
      this.executeInlineIssue(row.id, deltaQty, '', [], event.node, field, event.oldValue, event.api);
    }
  }

  handleConsumedQtyChange(event: any, newValue: number) {
    const field = event.colDef.field;
    const row = event.data;

    if (this.isJobSheetOperationallyClosed(row)) {
      event.data[field] = event.oldValue;
      if (event.api) event.api.applyTransaction({ update: [event.data] });
      this.utilityService.showWarn(
        this.t('errorMessages.cannotConsumeOperationallyClosedJobSheet', 'Cannot consume material for operationally closed job sheet.')
      );
      return;
    }

    const issuedQty = row.issuedQty ?? 0;

    if (newValue > issuedQty) {
      event.data[field] = event.oldValue;
      if (event.api) event.api.applyTransaction({ update: [event.data] });
      this.utilityService.showError(this.t('errorMessages.consumedQtyExceedsIssued', 'Consumed quantity cannot be greater than issued quantity.'));
      return;
    }

    const jobSheetId = row.jobSheetId || row.jobSheet?.id;
    if (!jobSheetId) {
      event.data[field] = event.oldValue;
      if (event.api) event.api.applyTransaction({ update: [event.data] });
      this.utilityService.showError(this.t('errorMessages.jobSheetNotFound', 'Job Sheet ID not found.'));
      return;
    }

    const materialRequestId = row.materialRequestId || row.id;
    this.executeInlineConsume(jobSheetId, materialRequestId, newValue, event.node, field, event.oldValue, event.api);
  }

  handleReturnedQtyChange(event: any, newValue: number) {
    const field = event.colDef.field;
    const row = event.data;
    const oldVal = parseFloat(event.oldValue) || 0;

    const maxToBeReturned = row.toBeReturnedQty ?? ((row.issuedQty ?? 0) - (row.consumedQty ?? 0));
    const maxAllowed = maxToBeReturned > 0 ? maxToBeReturned : (oldVal > 0 ? oldVal : (row.issuedQty ?? 0));

    const statusVal = this.getStatusValue(row);
    const normalized = String(statusVal).toLowerCase().replace(/[\s_-]+/g, '');
    if (normalized !== 'returnpending') {
      event.data[field] = event.oldValue;
      if (event.api) event.api.applyTransaction({ update: [event.data] });
      this.utilityService.showWarn(
        this.t('errorMessages.onlyReturnPendingAllowed', 'Return is only allowed for materials with "Return Pending" status.')
      );
      return;
    }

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

    const isSerialReq = this.requiresSerialNumber(row);
    if (isSerialReq) {
      this.inlinePendingPayload = {
        type: 'return',
        node: event.node,
        api: event.api,
        field: field,
        oldValue: event.oldValue,
        row: row,
        newValue: newValue,
        returnedQty: newValue,
        requiresSerial: true
      };
      this.serialQty = Math.floor(newValue);
      this.initialSerials = [];
      this.serialDialogMode = 'inlineReturn';
      this.serialDialogVisible = true;
      return;
    }

    this.executeInlineReturn(row.id, newValue, '', [], event.node, field, event.oldValue, event.api);
  }

  confirmInlineRemarks() {
    const payload = this.inlinePendingPayload;
    if (!payload) return;

    if (payload.type === 'return') {
      if (!this.inlineRemarks || this.inlineRemarks.trim() === '') {
        this.utilityService.showWarn(this.t('errorMessages.remarksRequired', 'Remarks are required.'));
        return;
      }
      this.showInlineRemarksDialog = false;
      this.executeInlineReturn(payload.row.id, payload.newValue, this.inlineRemarks, [], payload.node, payload.field, payload.oldValue, payload.api);
      this.inlinePendingPayload = null;
      return;
    }

    // Issue flow
    if (payload.requiresSerial) {
      const qty = Math.floor(payload.deltaQty);
      const filledSerials = this.inlineSerialNos.map((s) => (s || '').trim()).filter((s) => s.length > 0);
      if (filledSerials.length < qty) {
        this.utilityService.showWarn(this.t('errorMessages.enterAllSerialNumbers', 'Please enter serial number(s) for all issued items.'));
        return;
      }
      if (new Set(filledSerials).size !== filledSerials.length) {
        this.utilityService.showWarn(this.t('errorMessages.duplicateSerialNumbers', 'Duplicate serial numbers are not allowed.'));
        return;
      }
    }

    if (payload.requiresRemarks && (!this.inlineRemarks || this.inlineRemarks.trim() === '')) {
      this.utilityService.showWarn(this.t('errorMessages.remarksRequired', 'Remarks are required when issuing less than approved quantity.'));
      return;
    }

    const serialNos = payload.requiresSerial ? this.inlineSerialNos.map((s) => (s || '').trim()) : [];
    this.showInlineRemarksDialog = false;
    this.executeInlineIssue(payload.row.id, payload.deltaQty, this.inlineRemarks, serialNos, payload.node, payload.field, payload.oldValue, payload.api);
    this.inlinePendingPayload = null;
    this.inlineSerialNos = [];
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
    this.inlineSerialNos = [];
  }

  executeInlineIssue(id: string, issueQty: number, remarks: string, serialNos: string[], node: any, field: string, oldValue: any, gridApi?: any) {
    const apiPayload = {
      materialAgainstJsId: id,
      issueQty: issueQty,
      remarks: remarks,
      serialNos: serialNos
    };

    this.materialAgainstJobsheetService.issueMaterial(apiPayload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('common.materialIssued', 'Material issued successfully.'));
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

  executeInlineConsume(jobSheetId: string, materialRequestId: string, consumedQty: number, node: any, field: string, oldValue: any, gridApi?: any) {
    const apiPayload = {
      jobSheetId: jobSheetId,
      materials: [
        {
          materialRequestId: materialRequestId,
          consumedQty: consumedQty
        }
      ]
    };

    this.materialAgainstJobsheetService.consumeMaterial(apiPayload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('common.materialConsumed', 'Material consumed successfully.'));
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
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToConsumeMaterial', 'Failed to consume material.'));
      }
    });
  }

  executeInlineReturn(id: string, returnedQty: number, remarks: string, serialNos: string[], node: any, field: string, oldValue: any, gridApi?: any) {
    const apiPayload = {
      materialAgainstJsId: id,
      returnedQty: returnedQty,
      remarks: remarks,
      serialNos: serialNos
    };

    this.materialAgainstJobsheetService.returnMaterial(apiPayload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('common.materialReturned', 'Material returned successfully.'));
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
    const rows = Array.isArray(selectedRow) ? selectedRow : (selectedRow ? [selectedRow] : []);
    if (rows.length === 0 && this.returnLastSelectedRows.length > 0) {
      rows.push(...this.returnLastSelectedRows);
    }
    if (rows.length === 0) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please select a record.'));
      return;
    }

    const hasInvalidStatus = rows.some((row) => {
      const statusVal = this.getStatusValue(row);
      const normalized = String(statusVal).toLowerCase().replace(/[\s_-]+/g, '');
      return normalized !== 'returnpending';
    });
    if (hasInvalidStatus) {
      this.utilityService.showWarn(
        this.t('errorMessages.onlyReturnPendingAllowed', 'Return is only allowed for materials with "Return Pending" status.')
      );
      return;
    }

    if (this.returnLastSelectedRows.length > 1) {
      this.returnItemsList = [...this.returnLastSelectedRows];
      this.currentReturnIndex = 0;
    } else {
      const targetRow = rows[0];
      const returnPendingRows = (this.returnRowData || []).filter((r) => {
        const statusVal = this.getStatusValue(r);
        return String(statusVal).toLowerCase().replace(/[\s_-]+/g, '') === 'returnpending';
      });
      if (returnPendingRows.length > 0) {
        this.returnItemsList = returnPendingRows;
        const foundIndex = this.returnItemsList.findIndex(r => r.id === targetRow.id);
        this.currentReturnIndex = foundIndex >= 0 ? foundIndex : 0;
      } else {
        this.returnItemsList = [targetRow];
        this.currentReturnIndex = 0;
      }
    }

    this.loadReturnItemByIndex(this.currentReturnIndex);
    this.showReturnDialog = true;
  }

  getReturnMaxQty(material: any): number {
    if (!material) return 0;
    const toBeReturned = Number(material.toBeReturnedQty);
    if (!isNaN(toBeReturned) && toBeReturned > 0) {
      return toBeReturned;
    }
    // If toBeReturnQty is zero, take issue Qty check
    const issuedQty = Number(material.issuedQty ?? material.issueQty) || 0;
    return Math.max(0, issuedQty);
  }

  getConsumeMaxQty(material: any): number {
    if (!material) return 0;
    const toBeReturned = Number(material.toBeReturnedQty);
    if (!isNaN(toBeReturned) && toBeReturned > 0) {
      return toBeReturned;
    }
    // If toBeReturnQty is zero, consider issueQty - consumeQty
    const issuedQty = Number(material.issuedQty ?? material.issueQty) || 0;
    const consumedQty = Number(material.consumedQty) || 0;
    return Math.max(0, Number((issuedQty - consumedQty).toFixed(4)));
  }

  getToBeReturnedQty(material: any): number {
    return this.getConsumeMaxQty(material);
  }

  getConsumeToBeReturnedDisplay(material: any): number {
    return this.getConsumeMaxQty(material);
  }

  getReturnQtyError(): string {
    if (!this.selectedMaterialForReturn) return '';
    if (this.returnedQty === null || this.returnedQty === undefined) {
      return this.t('errorMessages.returnedQtyRequired', 'Returned quantity is required and must be greater than 0');
    }
    if (this.returnedQty <= 0) {
      return this.t('errorMessages.enterValidReturnedQty', 'Please enter a valid returned quantity.');
    }
    const toBeReturned = Number(this.selectedMaterialForReturn.toBeReturnedQty);
    const hasPositiveToBeReturned = !isNaN(toBeReturned) && toBeReturned > 0;
    const maxAllowed = this.getReturnMaxQty(this.selectedMaterialForReturn);
    if (this.returnedQty > maxAllowed) {
      if (hasPositiveToBeReturned) {
        return this.t('errorMessages.returnedQtyExceedsToBeReturned', 'Returned quantity cannot exceed to-be-returned quantity.');
      }
      return this.t('errorMessages.returnedQtyExceedsIssued', 'Returned quantity cannot be greater than issued quantity.');
    }
    return '';
  }

  isReturnSubmitDisabled(): boolean {
    return this.isSubmittingReturn || !!this.getReturnQtyError();
  }

  loadReturnItemByIndex(index: number): void {
    if (!this.returnItemsList || index < 0 || index >= this.returnItemsList.length) {
      return;
    }
    this.currentReturnIndex = index;
    this.selectedMaterialForReturn = this.returnItemsList[index];

    const toBeReturned = this.getReturnMaxQty(this.selectedMaterialForReturn);
    this.returnedQty = toBeReturned > 0 ? toBeReturned : 0;
    this.returnRemarks = '';
    this.returnSerialNos = [];
    this.inventoryStockQty = 0;

    const locationId = this.selectedMaterialForReturn.locationId || this.selectedMaterialForReturn.jobSheet?.locationId;
    const storeId = this.selectedMaterialForReturn.storeId || this.selectedMaterialForReturn.store?.id;
    const itemId = this.selectedMaterialForReturn.itemId || this.selectedMaterialForReturn.item?.id || this.selectedMaterialForReturn.itemCode;
    const itemSubGroupId = this.selectedMaterialForReturn.itemSubGroupId || this.selectedMaterialForReturn.itemSubGroup?.id;

    const stockStatus = this.selectedMaterialForReturn.stockStatus?.nameCode
      ? { nameCode: this.selectedMaterialForReturn.stockStatus.nameCode }
      : (typeof this.selectedMaterialForReturn.stockStatus === 'string' && this.selectedMaterialForReturn.stockStatus
        ? { nameCode: this.selectedMaterialForReturn.stockStatus }
        : { nameCode: 'Available (AVL)' });

    const inventoryStatus = this.selectedMaterialForReturn.inventoryStatus?.nameCode
      ? { nameCode: this.selectedMaterialForReturn.inventoryStatus.nameCode }
      : (typeof this.selectedMaterialForReturn.inventoryStatus === 'string' && this.selectedMaterialForReturn.inventoryStatus
        ? { nameCode: this.selectedMaterialForReturn.inventoryStatus }
        : { nameCode: 'New (NEW)' });

    if (itemId) {
      this.materialAgainstJobsheetService.getOnHandQty(locationId, storeId, itemId, itemSubGroupId, inventoryStatus, stockStatus).subscribe({
        next: (res) => {
          const dataArray = res?.data?.data || res?.data || res || [];
          this.inventoryStockQty = dataArray[0]?.stockQty ?? dataArray[0]?.availableQty ?? 0;
        },
        error: () => {
          this.inventoryStockQty = 0;
        }
      });
    }
  }

  onPreviousReturnItem(): void {
    if (this.currentReturnIndex > 0) {
      this.loadReturnItemByIndex(this.currentReturnIndex - 1);
    }
  }

  onNextReturnItem(): void {
    if (this.currentReturnIndex < this.returnItemsList.length - 1) {
      this.loadReturnItemByIndex(this.currentReturnIndex + 1);
    }
  }

  confirmReturn() {
    const validationError = this.getReturnQtyError();
    if (validationError) {
      this.utilityService.showWarn(validationError);
      return;
    }

    if (this.requiresSerialNumber(this.selectedMaterialForReturn)) {
      const requiredQty = Math.floor(this.returnedQty!);
      if (this.returnSerialNos.length !== requiredQty) {
        this.openReturnSerialDialog();
        return;
      }
    }

    this.isSubmittingReturn = true;
    const serialNos = this.requiresSerialNumber(this.selectedMaterialForReturn)
      ? this.returnSerialNos
      : [];

    const payload = {
      materialAgainstJsId: this.selectedMaterialForReturn.id,
      returnedQty: Number(this.returnedQty),
      remarks: this.returnRemarks,
      serialNos: serialNos
    };

    this.materialAgainstJobsheetService.returnMaterial(payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('common.materialReturned', 'Material returned successfully.'));
        this.isSubmittingReturn = false;
        this.returnSerialNos = [];
        this.getReturnData(this.returnLastPayload);

        // Advance to next item or close dialog if all processed
        if (this.currentReturnIndex < this.returnItemsList.length - 1) {
          this.loadReturnItemByIndex(this.currentReturnIndex + 1);
        } else {
          this.showReturnDialog = false;
        }
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToReturnMaterial', 'Failed to return material.'));
        this.isSubmittingReturn = false;
      }
    });
  }

  onConsumeMaterial(selectedRow: any) {
    const rows = Array.isArray(selectedRow) ? selectedRow : (selectedRow ? [selectedRow] : []);
    if (rows.length === 0 && this.returnLastSelectedRows.length > 0) {
      rows.push(...this.returnLastSelectedRows);
    }
    if (rows.length === 0) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecord', 'Please select a record.'));
      return;
    }

    if (rows.some((r) => this.isJobSheetOperationallyClosed(r))) {
      this.utilityService.showWarn(
        this.t('errorMessages.cannotConsumeOperationallyClosedJobSheet', 'Cannot consume material for operationally closed job sheet.')
      );
      return;
    }

    if (this.returnLastSelectedRows.length > 1) {
      this.consumeItemsList = [...this.returnLastSelectedRows];
      this.currentConsumeIndex = 0;
    } else {
      const targetRow = rows[0];
      if (this.returnRowData && this.returnRowData.length > 0) {
        this.consumeItemsList = [...this.returnRowData];
        const foundIndex = this.returnRowData.findIndex(r => r.id === targetRow.id);
        this.currentConsumeIndex = foundIndex >= 0 ? foundIndex : 0;
      } else {
        this.consumeItemsList = [targetRow];
        this.currentConsumeIndex = 0;
      }
    }

    this.loadConsumeItemByIndex(this.currentConsumeIndex);
    this.showConsumeDialog = true;
  }

  getRemainingConsumeQty(material: any): number {
    return this.getToBeReturnedQty(material);
  }

  getConsumeQtyError(): string {
    if (!this.selectedMaterialForConsume) return '';
    if (this.consumedQty === null || this.consumedQty === undefined || (this.consumedQty as any) === '') {
      return this.t('errorMessages.consumedQtyRequired', 'Consumed quantity is required and must be greater than or equal to 0');
    }
    const val = Number(this.consumedQty);
    if (isNaN(val) || val < 0) {
      return this.t('errorMessages.consumedQtyNonNegative', 'Consumed quantity must be greater than or equal to 0');
    }
    const maxAllowed = this.getToBeReturnedQty(this.selectedMaterialForConsume);
    if (val > maxAllowed) {
      return this.t(
        'errorMessages.consumedQtyExceedsToBeReturned',
        'Consumed quantity cannot exceed to-be-returned quantity.'
      );
    }
    return '';
  }

  isConsumeSubmitDisabled(): boolean {
    return this.isSubmittingConsume || !!this.getConsumeQtyError();
  }

  loadConsumeItemByIndex(index: number): void {
    if (!this.consumeItemsList || index < 0 || index >= this.consumeItemsList.length) {
      return;
    }
    this.currentConsumeIndex = index;
    this.selectedMaterialForConsume = this.consumeItemsList[index];
    this.consumedQty = this.getToBeReturnedQty(this.selectedMaterialForConsume);
  }

  onPreviousConsumeItem(): void {
    if (this.currentConsumeIndex > 0) {
      this.loadConsumeItemByIndex(this.currentConsumeIndex - 1);
    }
  }

  onNextConsumeItem(): void {
    if (this.currentConsumeIndex < this.consumeItemsList.length - 1) {
      this.loadConsumeItemByIndex(this.currentConsumeIndex + 1);
    }
  }

  confirmConsume() {
    if (this.isJobSheetOperationallyClosed(this.selectedMaterialForConsume)) {
      this.utilityService.showWarn(
        this.t('errorMessages.cannotConsumeOperationallyClosedJobSheet', 'Cannot consume material for operationally closed job sheet.')
      );
      return;
    }

    const validationError = this.getConsumeQtyError();
    if (validationError) {
      this.utilityService.showWarn(validationError);
      return;
    }

    const issuedQty = Number(this.selectedMaterialForConsume.issuedQty ?? 0);
    const currentConsumedQty = Number(this.selectedMaterialForConsume.consumedQty ?? 0);
    const userEnteredConsumedQty = Number(this.consumedQty);
    const totalConsumedQty = Number((currentConsumedQty + userEnteredConsumedQty).toFixed(4));

    if (totalConsumedQty > issuedQty) {
      this.utilityService.showWarn(this.t('errorMessages.consumedQtyExceedsIssued', 'Consumed quantity cannot be greater than issued quantity.'));
      return;
    }

    const jobSheetId = this.selectedMaterialForConsume.jobSheetId || this.selectedMaterialForConsume.jobSheet?.id;
    if (!jobSheetId) {
      this.utilityService.showError(this.t('errorMessages.jobSheetNotFound', 'Job Sheet ID not found.'));
      return;
    }

    this.isSubmittingConsume = true;
    const payload = {
      jobSheetId: jobSheetId,
      materials: [
        {
          materialRequestId: this.selectedMaterialForConsume.materialRequestId || this.selectedMaterialForConsume.id,
          consumedQty: totalConsumedQty
        }
      ]
    };

    this.materialAgainstJobsheetService.consumeMaterial(payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('common.materialConsumed', 'Material consumed successfully.'));
        this.isSubmittingConsume = false;
        this.selectedMaterialForConsume.consumedQty = totalConsumedQty;
        this.getReturnData(this.returnLastPayload);

        if (this.currentConsumeIndex < this.consumeItemsList.length - 1) {
          this.loadConsumeItemByIndex(this.currentConsumeIndex + 1);
        } else {
          this.showConsumeDialog = false;
        }
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToConsumeMaterial', 'Failed to consume material.'));
        this.isSubmittingConsume = false;
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
