import { Component, OnInit, inject, ViewEncapsulation, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';

import { MasterListComponent } from '@/shared/master-list.component';
import { MasterApiService } from '@/shared/services/master-api.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { ApiClientService } from '@/core/api/api-client.service';
import { TRIP_EXPENSES_ENDPOINTS } from '@/apiEndPoint';
import { ApprovalHistoryConfig } from '@/shared/services/approval-history.service';

@Component({
  selector: 'app-trip-expenses',
  standalone: true,
  providers: [ConfirmationService],
  imports: [CommonModule, MasterListComponent, ConfirmDialogModule],
  templateUrl: './trip-expenses.component.html',
  styleUrl: './trip-expenses.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class TripExpensesComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private masterApiService = inject(MasterApiService);
  private roleManagementService = inject(RoleManagementService);
  private apiClient = inject(ApiClientService);
  readonly translation = inject(TranslationService);
  readonly t = this.translation.translate.bind(this.translation);

  private destroy$ = new Subject<void>();

  /** Approval History config — calls the TRIP EXPENCE details endpoint and reads the nested approvals. */
  readonly approvalHistoryConfig: ApprovalHistoryConfig = {
    endpoint: `${TRIP_EXPENSES_ENDPOINTS.GET_DETAIL}/:id`,
    payload: { select: { approvals: true } },
    idResolver: (row: any) => row?.id,
  };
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

  masterKey = 'tripExpense';

  // Fallback Grid Columns
  columnDefs = [
    {
      field: 'expenseRequestNo',
      headerName: 'Expense Request No',
      flex: 1,
      minWidth: 180,
      checkboxSelection: true,
      headerCheckboxSelection: true
    },
    {
      field: 'requestDate',
      headerName: 'Request Date',
      flex: 1,
      minWidth: 150
    },
    {
      field: 'tripNumber',
      headerName: 'Trip Number',
      flex: 1,
      minWidth: 150
    },
    { field: 'rtNumber', headerName: 'RT Number', flex: 1, minWidth: 120 },
    {
      field: 'vehicleNumber',
      headerName: 'Vehicle Number',
      flex: 1,
      minWidth: 150
    },
    {
      field: 'driverCode',
      headerName: 'Driver Code',
      flex: 1,
      minWidth: 120
    },
    {
      field: 'driverName',
      headerName: 'Driver Name',
      flex: 1,
      minWidth: 150
    },
    {
      field: 'expenseType',
      headerName: 'Expense Type',
      flex: 1,
      minWidth: 150
    },
    { field: 'expenseAmount', headerName: 'Amount', flex: 1, minWidth: 120 },
    {
      field: 'status',
      headerName: 'Status',
      flex: 1,
      minWidth: 120
    },
    {
      field: 'fleet',
      headerName: 'Fleet',
      flex: 1,
      minWidth: 120
    },
    {
      field: 'segment',
      headerName: 'Segment',
      flex: 1,
      minWidth: 120
    },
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

  ngOnInit(): void {
    this.route.queryParams.subscribe((params: any) => {
      this.moduleName = params['moduleName'] || sessionStorage.getItem('currentModule') || '';
      this.componentName = params['componentName'] || sessionStorage.getItem('currentComponent') || '';
      if (this.moduleName) sessionStorage.setItem('currentModule', this.moduleName);
      if (this.componentName) sessionStorage.setItem('currentComponent', this.componentName);
    });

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
    this.apiClient
      .post<any>(TRIP_EXPENSES_ENDPOINTS.GET_ALL, finalPayload)
      .pipe(takeUntil(this.destroy$))
      .subscribe((response) => {
        const rawList = response?.data?.value || [];
        this.rowData = rawList.map((item: any) => ({
          ...item,
          tripNumber: item.tripNumber || item.trip?.tripNumber || item.trip?.tripNo || '',
          vehicleNumber: item.vehicleNumber || item.trip?.vehicleNumber || item.trip?.vehicle?.vehicleNumber || '',
          driverCode: item.driverCode || item.driverNameCode || item.trip?.driverName || item.trip?.driver?.nameCode || '',
          driverName: item.driverName || item.trip?.driverName || '',
          expenseType: item.expenseType?.codeValue || item.expenseType || '',
          status: item.status?.codeValue || item.approvalStatus || '',
          approvalStatus: item.status?.codeValue || item.approvalStatus || '',
          fleet: item.fleetTrafficName || item.fleet || item.trip?.fleetTraffic || item.trip?.fleetTrafficName || item.trip?.vehicle?.fleetTraffic?.fleetTrafficName || '',
          segment: item.segment || item.trip?.segment?.codeValue || item.trip?.segment || item.trip?.vehicle?.segment?.codeValue || ''
        }));
        this.totalItems = response?.data?.pagination?.total || response?.data?.totalRecords || 0;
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
      include: {
        expenseType: true,
        status: true,
        trip: {
          include: {
            driver: true,
            vehicle: {
              include: {
                fleetTraffic: true,
                segment: true
              }
            }
          }
        }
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

  exportFn = (payload: any) => {
    const selectedIds = this.lastSelectedRows.map((r: any) => r?.id).filter(Boolean);
    const extraFilters = selectedIds.length > 0 ? { filters: { id: { in: selectedIds } } } : {};
    const finalPayload = this.buildPayload({ ...payload, ...extraFilters });
    return this.apiClient.post<any>(TRIP_EXPENSES_ENDPOINTS.GET_ALL, finalPayload);
  };

  addData() {
    this.router.navigate(['/operations/fleet-operations/trip-expenses/trip-expenses-form'], {
      queryParams: { mode: 'add', returnUrl: this.router.url }
    });
  }

  editData(row: any) {
    const selected = Array.isArray(row) ? row[0] : row;
    if (!selected) return;

    this.router.navigate(['/operations/fleet-operations/trip-expenses/trip-expenses-form'], {
      state: { row: selected }
    });
  }

  viewData(row: any) {
    const selected = Array.isArray(row) ? row[0] : row;
    if (!selected) return;

    this.router.navigate(['/operations/fleet-operations/trip-expenses/trip-expenses-form'], {
      state: { row: selected, viewOnly: true }
    });
  }

  confirmDelete(item: any) {
    const idArray = Array.isArray(item) ? item.map((row: any) => row.id).filter(Boolean) : [item?.id].filter(Boolean);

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
