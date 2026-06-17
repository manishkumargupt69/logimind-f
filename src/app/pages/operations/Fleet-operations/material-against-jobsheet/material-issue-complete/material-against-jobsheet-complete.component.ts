import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';

import { MasterListComponent } from '@/shared/master-list.component';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { MaterialAgainstJobsheetService } from '../material-against-jobsheet.service';

@Component({
  selector: 'app-material-against-jobsheet',
  standalone: true,
  imports: [
    CommonModule,
    MasterListComponent
  ],
  templateUrl: './material-against-jobsheet-complete.component.html',
  styleUrl: './material-against-jobsheet-complete.component.scss'
})
export class MaterialAgainstJobsheetComponent implements OnInit {
  private router = inject(Router);
  private utilityService = inject(UtilityService);
  private materialAgainstJobsheetService = inject(MaterialAgainstJobsheetService);
  private roleManagementService = inject(RoleManagementService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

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

  columnDefs: any[] = [
    { field: 'jobSheetNumber', headerName: this.t('label.jobSheetNumber', 'Job Sheet Number'), flex: 1, minWidth: 150, checkboxSelection: true, headerCheckboxSelection: true, valueGetter: (params: any) => params.data?.jobSheet?.jobSheetNumber || params.data?.jobSheetNumber || '' },
    { field: 'itemCode', headerName: this.t('label.itemCode', 'Item Code'), flex: 1, minWidth: 120, valueGetter: (params: any) => params.data?.item?.itemCode || params.data?.itemCode || '' },
    { field: 'itemName', headerName: this.t('label.itemName', 'Item Name'), flex: 1, minWidth: 150, valueGetter: (params: any) => params.data?.item?.itemName || params.data?.itemName || '' },
    { field: 'requiredQty', headerName: this.t('label.requiredQty', 'Required Qty'), flex: 1, minWidth: 100 },
    { field: 'approvedQty', headerName: this.t('label.approvedQty', 'Approved Qty'), flex: 1, minWidth: 100 },
    { field: 'issuedQty', headerName: this.t('label.issuedQty', 'Issued Qty'), flex: 1, minWidth: 100 },
    { field: 'pendingQty', headerName: this.t('label.pendingQty', 'Pending Qty'), flex: 1, minWidth: 100 },
    { field: 'availableQty', headerName: this.t('label.availableQty', 'Available Qty'), flex: 1, minWidth: 100 },
    { field: 'remarks', headerName: this.t('label.remarks', 'Remarks'), flex: 1, minWidth: 150 },
    { field: 'status', headerName: this.t('label.status', 'Status'), flex: 1, minWidth: 120, valueGetter: (params: any) => params.data?.status || params.data?.approvalStatus || '' }
  ];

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
        balanceQty: 0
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
}
