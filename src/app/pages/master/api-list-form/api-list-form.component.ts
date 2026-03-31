import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '@/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { CheckboxModule } from 'primeng/checkbox';
import { ButtonModule } from 'primeng/button';
import { InputTextarea } from 'primeng/inputtextarea';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { Subject } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { ApiListService } from './api-list-form.service';

@Component({
  selector: 'app-api-list-form',
  standalone: true,
  providers: [ConfirmationService],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    DropdownModule,
    CheckboxModule,
    ButtonModule,
    InputTextarea
  ],
  templateUrl: './api-list-form.component.html',
  styleUrl: './api-list-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ApiListFormComponent implements OnDestroy {

  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private api_service = inject(ApiListService);
  private fb = inject(FormBuilder);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService)

  rowData: any[] = [];
  totalItems: number = 0;
  selectedRow: any = null;
  selectedAssignmentRow: any = null;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showAssignDialog = false;
  assignSubmitting = false;
  moduleName = '';
  componentName = '';
  columnDefs = [];
  clientOptions: Array<{ label: string; value: number }> = [];
  apiOptions: Array<{ label: string; value: string; allowClientOverride: boolean }> = [];
  assignForm = this.fb.group({
    clientId: [null as number | null, Validators.required],
    apiId: [null as string | null, Validators.required],
    status: ['ACTIVE', Validators.required],
    isCustomConfigAllowed: [false],
    remarks: ['']
  });
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true,
  };
  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.api_service.getApi(finalPayload);
  };

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...extra,
      include: {
        apis: true
      }
    };
  }
  constructor(private route: ActivatedRoute) { }
  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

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
    this.assignForm.get('apiId')?.valueChanges.subscribe((apiId) => {
      const selectedApi = this.apiOptions.find((option) => option.value === apiId);
      if (selectedApi) {
        this.assignForm.patchValue(
          { isCustomConfigAllowed: false },
          { emitEvent: false }
        );
      }
    });

  }

  addScheduler(event: any) {
    const selectedRows = Array.isArray(event) ? event : event ? [event] : [];
  }


  addConfig(event: any) {
    const selectedRows = Array.isArray(event) ? event : event ? [event] : [];
  }

  assignApi(event: any) {
    const selectedRows = Array.isArray(event) ? event : event ? [event] : [];

    if (!(this.commonfunctionservice.getCurrentUserClientId() === 1000)) {
      this.utilityService.showWarn('You are not allowed to Assign API.');
      return;
    }

    if (selectedRows.length !== 1 || !selectedRows[0]?.id) {
      this.utilityService.showWarn('Please select row to assign.');
      return;
    }
    const selected = selectedRows[0];
    const apis = Array.isArray(selected?.apis) ? selected.apis : [];
    if (apis.length === 0) {
      this.utilityService.showWarn('No APIs found in the selected row.');
      return;
    }

    this.selectedAssignmentRow = selected;
    this.apiOptions = apis.map((api: any) => ({
      label: api?.apiName || api?.apiCode || api?.id,
      value: api?.id,
      allowClientOverride: api?.allowClientOverride ?? true
    }));

    this.loadClientOptions();
    this.assignForm.reset({
      clientId: null,
      apiId: null,
      status: null,
      isCustomConfigAllowed: false,
      remarks: ''
    });
    this.showAssignDialog = true;
  }

  onSelectionChange(event: any) {
    this.selectedRow = event || null;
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
    this.api_service.getApi(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  loadClientOptions() {
    const payload = {
      page: 1,
      limit: 1000,
      sortBy: 'createdAt',
      sortOrder: 'desc'
    };

    this.api_service.getClients(payload).subscribe({
      next: (response) => {
        const rows = response?.data?.data || response?.data || [];
        this.clientOptions = (Array.isArray(rows) ? rows : []).map((client: any) => ({
          label: `${client?.displayName || client?.nameCode || client?.name || 'Client'} (${client?.clientId})`,
          value: Number(client?.clientId)
        }));
      },
      error: () => {
        this.clientOptions = [];
      }
    });
  }

  closeAssignDialog() {
    this.showAssignDialog = false;
    this.assignSubmitting = false;
    this.selectedAssignmentRow = null;
    this.apiOptions = [];
    this.assignForm.reset({
      clientId: null,
      apiId: null,
      status: null,
      isCustomConfigAllowed: false,
      remarks: ''
    });
  }

  submitAssignment() {
    if (this.assignForm.invalid) {
      this.assignForm.markAllAsTouched();
      return;
    }

    const formValue = this.assignForm.getRawValue();
    const payload = {
      clientId: Number(formValue.clientId),
      apiId: formValue.apiId,
      status: formValue.status,
      isCustomConfigAllowed: !!formValue.isCustomConfigAllowed,
      remarks: formValue.remarks || ''
    };

    this.assignSubmitting = true;
    this.api_service.addClientApiAssignment(payload).subscribe({
      next: () => {
        this.utilityService.showSuccess('API assigned successfully.');
        this.closeAssignDialog();
      },
      error: (err) => {
        this.assignSubmitting = false;
        this.utilityService.showError(err?.error?.message || 'Error assigning API.');
      }
    });
  }

  async addData() {
    this.router.navigate(['/master/api/api-module/form'], {
      info: {
        master: 'api',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.showWarn('Please select a row to edit.');
      return;
    }
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    if (!(this.commonfunctionservice.getCurrentUserClientId() === 1000) && selected?.ownerType === 'CLIENT') {
      this.utilityService.showWarn('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/master/api/api-module/form'], {
      info: {
        master: 'api',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }
  viewData(row: any) {
    if (!row) {
      this.api_service.getApi(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/api/api-module/form'], {
      info: {
        master: 'api',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }
  confirmDelete(item: string | any | any[]) {
    const idArray = Array.isArray(item)
      ? item.map((row: any) => row.id || row).filter((id: any) => !!id)
      : typeof item === 'string'
        ? [item]
        : item && typeof item === 'object' && item.id
          ? [item.id]
          : [];

    if (idArray.length === 0) {
      this.utilityService.showWarn('Please select at least one API to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} API(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.api_service.deleteApi(idArray).subscribe({
          next: () => {
            this.utilityService.showSuccess('API(s) deleted successfully.');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            console.error('Delete API error:', err);
            this.utilityService.showError(err?.error?.message || 'Error deleting API(s).');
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
