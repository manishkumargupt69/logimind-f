import { TripAdvanceRequestService } from './trip-advance-request.service';
import { Component, ViewEncapsulation, inject, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '@/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { Subject, takeUntil, map } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';

@Component({
  selector: 'app-trip-advance-request-list',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './trip-advance-request-list.component.html'
})
export class TripAdvanceRequestListComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private utilityService = inject(UtilityService);
  private tripAdvanceRequestService = inject(TripAdvanceRequestService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);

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

  columnDefs = [
    { field: 'advanceRequestNo', headerName: 'Trip Advance Request No', flex: 1, minWidth: 200, checkboxSelection: true, headerCheckboxSelection: true },
    { field: 'vehicleNumber', headerName: 'Vehicle Number', flex: 1, minWidth: 150 },
    { field: 'tripNumber', headerName: 'Trip Number', flex: 1, minWidth: 150 },
    {
      field: 'trip.loadStatus',
      headerName: 'Trip Category',
      flex: 1,
      minWidth: 150,
      valueGetter: (params: any) => params.data?.trip?.loadStatus?.codeValue || params.data?.trip?.loadStatus || ''
    },
    { field: 'driverName', headerName: 'Driver Name', flex: 1, minWidth: 150 },
    { field: 'advanceAmount', headerName: 'Amount', flex: 1, minWidth: 120 },
    {
      field: 'fuelCity.name',
      headerName: 'Fuel City',
      flex: 1,
      minWidth: 150,
      valueGetter: (params: any) => params.data?.fuelCity?.name || params.data?.fuelCity?.nameCode || ''
    },
    {
      field: 'vehicle.gpsLastLocation',
      headerName: 'GPS Location',
      flex: 1,
      minWidth: 180
    },
    { field: 'advanceGivenCash', headerName: 'Advance Given (Cash)', flex: 1, minWidth: 150 },
    { field: 'status', headerName: 'Status', flex: 1, minWidth: 120 }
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

  private mapTripAdvanceRequests(list: any[]): any[] {
    return list.map((item: any) => {
      const isFuelTypeDiesel = item.fuelType?.codeValue?.toLowerCase() === 'diesel';
      let hsdSourceVal = item.hsdSource;
      let fuelTypeVal = item.fuelType;

      if (item.fuelType && !isFuelTypeDiesel) {
        hsdSourceVal = item.fuelType;
        fuelTypeVal = { ...item.fuelType, codeValue: 'Diesel' };
      }

      return {
        ...item,
        hsdSource: hsdSourceVal,
        fuelType: fuelTypeVal,
        status: item.status?.codeValue || item.status || ''
      };
    });
  }

  exportFn = (payload: any) => {
    const selectedIds = this.lastSelectedRows.map((r: any) => r?.id).filter(Boolean);
    const extraFilters = selectedIds.length > 0 ? { filters: { id: { in: selectedIds } } } : {};
    const finalPayload = this.buildPayload({ ...payload, ...extraFilters });
    return this.tripAdvanceRequestService.getTripAdvanceRequests(finalPayload).pipe(
      map((response: any) => {
        if (response?.data) {
          response.data.data = this.mapTripAdvanceRequests(response.data.data || []);
        }
        return response;
      })
    );
  };

  onSelectionChange(event: any) {
    this.lastSelectedRows = Array.isArray(event) ? event : [];
  }

  constructor(private route: ActivatedRoute) { }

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
    this.tripAdvanceRequestService.getTripAdvanceRequests(this.buildPayload()).subscribe((response) => {
      console.log('--- getTripAdvanceRequests Response ---', response);
      this.rowData = this.mapTripAdvanceRequests(response?.data?.data || []);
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
      include: {
        attachments: true,
        advanceType: { include: { advanceType: true, subAdvTypes: true } },
        advancePurpose: true,
        hsdSource: true,
        fuelType: true,
        fuelVendor: true,
        fuelCity: true,
        status: true,
        vehicle: { select: { gpsLastLocation: true } },
        trip: {
          include: {
            loadStatus: true,
            status: true,
            hsdSource: true
          }
        }
      },
      ...extra
    };
  }

  async addData() {
    this.router.navigate(['/operations/fleet-operations/trip-advance-request/form'], {
      queryParams: { mode: 'add', returnUrl: this.router.url }
    });
  }
  viewData(row: any) {
    if (!row) {
      this.tripAdvanceRequestService.getTripAdvanceRequests(this.buildPayload()).subscribe((response) => {
        this.rowData = this.mapTripAdvanceRequests(response?.data?.data || []);
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/operations/fleet-operations/trip-advance-request/form'], {
      state: { row: selected, viewMode: true }
    });
  }

  async editData(row: any) {
    if (!row || (Array.isArray(row) && row.length === 0)) {
      this.utilityService.showWarn('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.showWarn('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/operations/fleet-operations/trip-advance-request/form'], {
      state: { row: selected }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
