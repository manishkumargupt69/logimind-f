import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { Subject } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { ProcessService } from '../process.service';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { QuickCodeService } from '../../quickCode/quick-code.service';
import { environment } from 'src/environment/environment';

@Component({
  selector: 'app-status-management',
  standalone: true,
  providers: [ConfirmationService],
  imports: [
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    ButtonModule,
    DropdownModule,
    FormsModule,
    CommonModule
  ],
  templateUrl: './status-management.component.html',
  styleUrl: './status-management.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class StatusManagementComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private processService = inject(ProcessService);
  private quickService = inject(QuickCodeService);
  private commonFunctionService = inject(CommonFunctionService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService)

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  columnDefs = [];
  documentStatus = true;
  endpoints = {
    status: 'codeType/search-codeType',
    docStatus: 'quick/search-generalCode'
  }

  // Document Status Dialog properties
  showDocumentStatusDialog = false;
  documentStatusData = {
    statusType: null,
    docTypeId: null
  };

  // Dropdown options
  statusOptions: any[] = [];
  documentOptions: any[] = [];

  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150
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
    return this.processService.getStatus(finalPayload);
  };

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra,
      include: {
        docType: { select: { codeValue: true } },
        currentStatus: { select: { codeValue: true } },
        nextStatusIds: {
          include: { nextStatus: { select: { codeValue: true, id: true } } }
        }
      }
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
    this.processService.getStatus(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/process/status-management/status-management-form'], {
      info: {
        master: 'status',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.openSnackBar('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/master/process/status-management/status-management-form'], {
      info: {
        master: 'status',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  viewData(row: any) {
    if (!row) {
      this.processService.getStatus(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/process/status-management/status-management-form'], {
      info: {
        master: 'status',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }

  confirmDelete(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one row to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} status(es)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.processService.deleteStatus(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('Status(es) deleted successfully.');
          },
          error: (err) => {
            console.error('Delete API error:', err);
            this.utilityService.openSnackBar('Error deleting status(es).');
          }
        });
      }
    });
  }

  // Load Status Options
  loadStatusOptions() {
    this.quickService.getCodeType({
      filters: { key: { contains: 'Status' } },
      sortBy: 'key',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.statusOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.key,
        value: item.key
      }));
    });
  }

  // Load Document Type Options
  loadDocumentOptions() {
    this.quickService.getQuickCode({
      filters: { codeType: 'DocumentType' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.documentOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  // Open Document Status Dialog
  openDoctypeStatus(event: any) {
    this.showDocumentStatusDialog = true;
    // Reset form data
    this.documentStatusData = {
      statusType: null,
      docTypeId: null
    };
    // Load dropdown options
    this.loadStatusOptions();
    this.loadDocumentOptions();
  }

  // Close Document Status Dialog
  closeDocumentStatusDialog() {
    this.showDocumentStatusDialog = false;
    this.documentStatusData = {
      statusType: null,
      docTypeId: null
    };
  }

  // Submit Document Status
  submitDocumentStatus() {
    // Validate inputs
    if (!this.documentStatusData.statusType || !this.documentStatusData.docTypeId) {
      this.utilityService.openSnackBar('Please fill in all fields.');
      return;
    }

    // Prepare payload
    const payload = {
      statusType: this.documentStatusData.statusType,
      docTypeId: this.documentStatusData.docTypeId
    };

    // Call addStatus API
    this.processService.addDocStatus(payload).subscribe({
      next: (response) => {
        this.utilityService.openSnackBar('Data Create Successfully');
        this.closeDocumentStatusDialog();
        // Optionally refresh the data
        this.getData(this.lastPayload);
      },
      error: (err) => {
        this.utilityService.openSnackBar(err?.error?.message);
      }
    });
  }

  onDocDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.docStatus}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'DocumentType' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.documentOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }

  onStatusDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.status}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'key',
      { filters: { key: { contains: 'Status' } }, sortBy: 'key', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.statusOptions = arr.map((s: any) => ({
        value: s.key,
        label: s.key,
      }));
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}