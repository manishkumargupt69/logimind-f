import { Component, ViewEncapsulation, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { filter, Subject } from 'rxjs';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';

import { MasterListComponent } from '@/shared/master-list.component';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { MaterialAgainstJobsheetService } from '../material-against-jobsheet.service';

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
    TextareaModule
  ],
  templateUrl: './material-against-jobsheet-pending.component.html',
  styleUrl: './material-against-jobsheet-pending.component.scss'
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
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  lastSelectedRows: any[] = [];
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';

  // Issue Material Dialog State
  showIssueDialog = false;
  isSubmitting = false;
  selectedMaterialForIssue: any = null;
  issueQty: number | null = null;
  issueRemarks: string = '';
  inventoryStockQty: number = 0;

  columnDefs: any[] = [];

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
    return this.materialAgainstJobsheetService.getMaterialAgainstJobsheetList(finalPayload);
  };

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      include: {
        jobSheet: { select: { jobSheetNumber: true, locationId: true } },
        item: { select: { itemCode: true, itemName: true, id: true } },
        store: { select: { id: true, storeName: true } },
        itemSubGroup: { select: { id: true } }
      },
      filters: {
        balanceQty: {
          "gt": 0
        }
      },
      ...extra,
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {})
    };
  }

  constructor(private route: ActivatedRoute) { }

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
    this.getData(this.lastPayload);
    this.setToolbarPermissions();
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
  }

  getData(payload: any) {
    this.materialAgainstJobsheetService.getMaterialAgainstJobsheetList(this.buildPayload()).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
        this.lastSelectedRows = [];
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToFetchData', 'Failed to fetch material list.'));
      }
    });
  }

  onSelectionChange(event: any) {
    if (Array.isArray(event)) {
      this.lastSelectedRows = event;
    } else if (event) {
      this.lastSelectedRows = [event];
    } else {
      this.lastSelectedRows = [];
    }
  }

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
      this.materialAgainstJobsheetService.getMaterialAgainstJobsheetList(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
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

  // Issue Material Logic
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

    // Validation: available issue Qty should be less than or equal to stockQty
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
        this.getData(this.lastPayload);
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToIssueMaterial', 'Failed to issue material.'));
        this.isSubmitting = false;
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
