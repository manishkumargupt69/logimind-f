import { Component, OnInit, ViewChild, inject, ViewEncapsulation, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';

import { MasterListComponent } from '@/shared/master-list.component';
import { DynamicFormComponent } from '@/shared/dynamic-form/dynamic-form.component';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterApiService } from '@/shared/services/master-api.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { FleetOperationsService } from '../fleet-operations.service';
import { ApiClientService } from '@/core/api/api-client.service';
import { TRIP_EXPENSES_ENDPOINTS } from '@/apiEndPoint';

@Component({
  selector: 'app-trip-expenses',
  standalone: true,
  providers: [ConfirmationService],
  imports: [CommonModule, MasterListComponent, DynamicFormComponent, ConfirmDialogModule],
  templateUrl: './trip-expenses.component.html',
  styleUrl: './trip-expenses.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class TripExpensesComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private configService = inject(MasterFieldConfigService);
  private masterApiService = inject(MasterApiService);
  private roleManagementService = inject(RoleManagementService);
  private fleetOperationsService = inject(FleetOperationsService);
  private apiClient = inject(ApiClientService);
  readonly translation = inject(TranslationService);
  readonly t = this.translation.translate.bind(this.translation);

  private destroy$ = new Subject<void>();

  // List view properties
  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  lastSelectedRows: any[] = [];

  // Permissions & Roles
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';

  // Mode toggling
  isListView = true;
  isEditMode = false;
  isViewMode = false;

  // Dynamic Form properties
  masterKey = 'tripExpense';
  fields: any[] = [];
  initialValue: any = {};
  submitLabel = 'Save';
  activeTrip: any = null;

  // Fallback Grid Columns
  columnDefs = [
    { field: 'tripNumber', headerName: 'Trip Number', flex: 1, minWidth: 150, checkboxSelection: true, headerCheckboxSelection: true },
    { field: 'rtNumber', headerName: 'RT Number', flex: 1, minWidth: 120 },
    { field: 'vehicleNumber', headerName: 'Vehicle Number', flex: 1, minWidth: 150 },
    { field: 'driverCode', headerName: 'Driver Code', flex: 1, minWidth: 120 },
    { field: 'expenseType', headerName: 'Expense Type', flex: 1, minWidth: 150 },
    { field: 'expenseAmount', headerName: 'Amount', flex: 1, minWidth: 120 },
    { field: 'status', headerName: 'Status', flex: 1, minWidth: 120 },
    { field: 'fleet', headerName: 'Fleet', flex: 1, minWidth: 120 },
    { field: 'segment', headerName: 'Segment', flex: 1, minWidth: 120 },
    { field: 'remarks', headerName: 'Remarks', flex: 1, minWidth: 200 }
  ];

  defaultColDef = {
    resizable: true,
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

  // ViewChild setter to automatically bind listeners when the dynamic form mounts
  private _dynamicForm!: DynamicFormComponent;
  @ViewChild('dynamicForm') set dynamicForm(value: DynamicFormComponent) {
    if (value && value !== this._dynamicForm) {
      this._dynamicForm = value;
      this.setupFormListeners();
    }
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params: any) => {
      this.moduleName = params['moduleName'] || sessionStorage.getItem('currentModule') || '';
      this.componentName = params['componentName'] || sessionStorage.getItem('currentComponent') || '';
      if (this.moduleName) sessionStorage.setItem('currentModule', this.moduleName);
      if (this.componentName) sessionStorage.setItem('currentComponent', this.componentName);
    });

    this.fields = this.configService.getFields(this.masterKey) || [];
    this.setToolbarPermissions();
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
    const finalPayload = this.buildPayload();
    this.apiClient.post<any>(TRIP_EXPENSES_ENDPOINTS.GET_ALL, finalPayload)
      .pipe(takeUntil(this.destroy$))
      .subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
  }

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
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

  exportFn = (payload: any) => {
    const selectedIds = this.lastSelectedRows.map((r: any) => r?.id).filter(Boolean);
    const extraFilters = selectedIds.length > 0 ? { filters: { id: { in: selectedIds } } } : {};
    const finalPayload = this.buildPayload({ ...payload, ...extraFilters });
    return this.apiClient.post<any>(TRIP_EXPENSES_ENDPOINTS.GET_ALL, finalPayload);
  };

  // Switch to Dynamic Form View
  addData() {
    this.isListView = false;
    this.isEditMode = false;
    this.isViewMode = false;
    this.initialValue = {};
    this.submitLabel = this.t('buttons.save', 'Save');
  }

  editData(row: any) {
    const selected = Array.isArray(row) ? row[0] : row;
    if (!selected) return;

    this.isListView = false;
    this.isEditMode = true;
    this.isViewMode = false;
    this.activeTrip = {
      id: selected.tripId,
      tripId: selected.tripId,
      tripNumber: selected.tripNumber,
      vehicleNumber: selected.vehicleNumber
    };
    
    // Map database properties to match what dynamic form controls expect
    this.initialValue = {
      ...selected,
      tripNumber: selected.tripNumber || selected.trip?.tripNumber || '',
      driverNameCode: selected.driverNameCode || '',
      fleet: selected.fleet || '',
      segment: selected.segment || '',
      remarks: selected.remarks || '',
      expenseStatus: selected.expenseStatus || 'Suspense'
    };
    this.submitLabel = this.t('buttons.update', 'Update');
  }

  viewData(row: any) {
    const selected = Array.isArray(row) ? row[0] : row;
    if (!selected) return;

    this.isListView = false;
    this.isEditMode = false;
    this.isViewMode = true;
    this.activeTrip = {
      id: selected.tripId,
      tripId: selected.tripId,
      tripNumber: selected.tripNumber,
      vehicleNumber: selected.vehicleNumber
    };
    this.initialValue = {
      ...selected,
      tripNumber: selected.tripNumber || selected.trip?.tripNumber || '',
      driverNameCode: selected.driverNameCode || '',
      fleet: selected.fleet || '',
      segment: selected.segment || '',
      remarks: selected.remarks || '',
      expenseStatus: selected.expenseStatus || 'Suspense'
    };
  }

  // Subscribe to dynamic form control valueChanges
  setupFormListeners() {
    if (!this._dynamicForm || !this._dynamicForm.form) return;

    const form = this._dynamicForm.form;

    form.get('vehicleId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((vehicleId: string) => {
        if (vehicleId) {
          // Fetch active trip details for the selected vehicle
          this.fleetOperationsService.getTripDetailsByVehicle(vehicleId, {
            startDate: { not: null },
            endDate: { equals: null }
          })
            .subscribe({
              next: (res: any) => {
                const trip = res?.data?.data?.[0];
                if (trip) {
                  this.activeTrip = trip;
                  form.patchValue({
                    tripNumber: trip.tripNumber || trip.tripNo || '',
                    driverNameCode: (trip.driverName || trip.driver?.nameCode || '') + ' | ' + (trip.driverContact || trip.driver?.mobile || ''),
                    fleet: trip.fleetTraffic || trip.fleetTrafficName || '',
                    segment: trip.segment?.codeValue || trip.segment || ''
                  });
                } else {
                  this.utilityService.showWarn(this.t('dialogs.noTripAdvanceWarning', 'No active trip exists for this vehicle.'));
                  this.activeTrip = null;
                  this.resetAutofillFields(form);
                }
              },
              error: () => {
                this.utilityService.showError(this.t('errorMessages.failedToFetchTripDetails', 'Failed to fetch trip details.'));
                this.activeTrip = null;
                this.resetAutofillFields(form);
              }
            });
        } else {
          this.activeTrip = null;
          this.resetAutofillFields(form);
        }
      });
  }

  resetAutofillFields(form: any) {
    form.patchValue({
      tripNumber: '',
      driverNameCode: '',
      fleet: '',
      segment: ''
    });
  }

  onFormSubmit(value: any) {
    let rawPayload: any;
    const isFormData = value instanceof FormData;

    if (isFormData) {
      const dataStr = value.get('data') as string;
      rawPayload = JSON.parse(dataStr);
    } else {
      rawPayload = { ...value };
    }

    // Map fields to match database/API schema:
    const mappedPayload: any = {
      vehicleId: rawPayload.vehicleId,
      vehicleNumber: this.activeTrip?.vehicleNumber || this.activeTrip?.vehicle?.vehicleNumber || this.initialValue?.vehicleNumber || '',
      expenseTypeId: rawPayload.expenseTypeId,
      tripId: this.activeTrip?.id || this.activeTrip?.tripId || this.initialValue?.tripId || '',
      expenseAmount: Number(rawPayload.expenseAmount),
      remarks: rawPayload.remarks || '',
      expenseStatus: rawPayload.expenseStatus || 'Unsettled',
      approvalStatus: this.initialValue?.approvalStatus || 'Pending'
    };

    let submissionData: any;
    if (isFormData) {
      // For file upload, set the updated JSON payload string back into the FormData 'data' field
      value.set('data', JSON.stringify(mappedPayload));
      submissionData = value;
    } else {
      submissionData = mappedPayload;
    }

    const action$ = this.isEditMode && this.initialValue?.id
      ? this.masterApiService.updateMaster(this.masterKey, this.initialValue.id, submissionData)
      : this.masterApiService.addMaster(this.masterKey, submissionData);

    action$.subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || this.t('info.dataSavedSuccessfully', 'Data saved successfully.'));
        this.cancelForm();
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToSubmit', 'Submission failed.'));
      }
    });
  }

  cancelForm() {
    this.isListView = true;
    this.isEditMode = false;
    this.isViewMode = false;
    this.initialValue = {};
    this.getData(this.lastPayload);
  }

  confirmDelete(item: any) {
    const idArray = Array.isArray(item)
      ? item.map((row: any) => row.id).filter(Boolean)
      : [item?.id].filter(Boolean);

    if (idArray.length === 0) return;

    this.confirmationService.confirm({
      message: this.t('dialogs.confirmDeleteMessage', `Are you sure you want to delete ${idArray.length} record(s)?`),
      header: this.t('dialogs.deleteConfirmation', 'Delete Confirmation'),
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.masterApiService.deleteMaster(this.masterKey, idArray).subscribe({
          next: () => {
            this.utilityService.showSuccess(this.t('info.deleteSuccess', 'Records deleted successfully.'));
            this.getData(this.lastPayload);
          }
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
