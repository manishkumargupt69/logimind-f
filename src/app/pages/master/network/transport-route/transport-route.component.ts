import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { ConfirmationService } from 'primeng/api';
import { NetworkService } from '../network.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject, takeUntil } from 'rxjs';
import { CommonModule } from '@angular/common';
import { TransportRouteFormComponent } from './transport-route-form/transport-route-form.component';
@Component({
  selector: 'app-transport-route',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule, CommonModule, TransportRouteFormComponent],
  templateUrl: './transport-route.component.html',
  styleUrl: './transport-route.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class TransportRouteComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private networkService = inject(NetworkService);
  private formEvents = inject(MasterFormEventsService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  columnDefs = [];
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

  exportFn = (payload: any) => this.networkService.getTransportRoute(payload);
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
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {})
    };

    this.networkService.getTransportRoute(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  showForm = false;
  selectedRow: any = null;
  formMode: 'add' | 'edit' = 'add';

  addData() {
    console.log('addData called: opening add form');
    this.formMode = 'add';
    this.selectedRow = null;
    this.showForm = true;
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.formMode = 'edit';
    this.selectedRow = selected;
    this.showForm = true;
  }

  onFormClose() {
    this.showForm = false;
    this.selectedRow = null;
    this.getData(this.lastPayload);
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
      this.utilityService.openSnackBar('Please select at least one transport route to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} transport route(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.networkService.deleteTransportRoute(idArray).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Transport route(s) deleted successfully.');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            this.utilityService.openSnackBar(err.error?.message || 'Error deleting transport route(s).');
          }
        });
      }
    });
  }


  transformPayload(value: any) {
    return {
      name: value.name || '',  // Route name
      from: value.fromGeoName || '',  // Starting point (e.g., Delhi)
      fromGeoType: value.fromGeoType || '', // Added fromGeoType
      fromGoogleLoc: {
        latitude: parseFloat(value.fromGoogleLocLatitude) || 0,  // Ensure latitude is a number
        longitude: parseFloat(value.fromGoogleLocLongitude) || 0  // Ensure longitude is a number
      },
      to: value.toGeoName || '',  // Destination (e.g., Mumbai)
      toGeoType: value.toGeoType || '', // Added toGeoType
      toGoogleLoc: {
        latitude: parseFloat(value.toGoogleLocLatitude) || 0,  // Ensure latitude is a number
        longitude: parseFloat(value.toGoogleLocLongitude) || 0  // Ensure longitude is a number
      },
      transportMode: value.transportModeId || '',  // Mode of transport (e.g., Road)
      googleKm: parseFloat(value.googleKm) || 0,  // Google distance, ensure it’s a number
      routeKm: parseFloat(value.routeKm) || 0,  // Ensure routeKm is a float, fix this!
      t_hrs: parseInt(value.t_hrs) || 0,  // Travel hours, ensure it’s an integer
      t_days: parseInt(value.t_days) || 0,  // Travel days, ensure it’s an integer
      status: value.status || 'active',  // Status (e.g., active)
      via: value.via ? value.via.map((via: any) => ({
        from: via.from || '',
        to: via.to || '',
        kilometers: parseFloat(via.kilometers) || 0  // Ensure kilometers is a number
      })) : []  // Array of via points (e.g., from Delhi to Vadodara)
    };
  }





  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
