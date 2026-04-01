import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject } from 'rxjs';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { AdminService } from '../admin.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

@Component({
  selector: 'app-vehicle-mapping',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './vehicle-mapping.component.html',
  styleUrl: './vehicle-mapping.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class VehicleMappingComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private adminService = inject(AdminService);
  private formEvents = inject(MasterFormEventsService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);
  private uiLabel = inject(UiLabelPipe);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  columnDefs = []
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


  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      search: this.lastPayload.search
        ? { name: this.lastPayload.search }
        : {},
      sortBy: this.lastPayload.sortBy || "createdAt",
      sortOrder: this.lastPayload.sortOrder || "desc",
      filters: this.lastPayload.filters || {},
      include: {
        customer: { select: { nameCode: true } },
        vendor: { select: { nameCode: true } },
        vehicleType: { select: { vehicleType: true } },
      },

      ...extra
    };
  }

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.adminService.getVehMap(finalPayload);
  };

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
    this.adminService.getVehMap(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/admin/vehicle-mapping/vehicle-mapping-form'], {
      info: {
        master: 'mapping',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.showWarn(this.uiLabel.transform('errorMessages.selectRowToEdit', 'Please select a row to edit.'));
      return;
    }
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.showWarn(this.uiLabel.transform('errorMessages.notAllowedToEdit', 'You are not allowed to edit this record.'));
      return;
    }
    this.router.navigate(['/master/admin/vehicle-mapping/vehicle-mapping-form'], {
      info: {
        master: 'mapping',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  viewData(row: any) {
    if (!row) {
      this.adminService.getVehMap(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      }); return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/admin/vehicle-mapping/vehicle-mapping-form'], {
      info: {
        master: 'mapping',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }
  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.showWarn(this.uiLabel.transform('errorMessages.selectAtLeastOneVehicleMapping', 'Please select at least one vehicle mapping to delete.'));
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} vehicle mapping(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.adminService.deleteVehMap(idArray).subscribe({
          next: (res: any) => {
            this.getData(this.lastPayload);
            this.utilityService.showSuccess( res?.message || 'Vehicle Mapping(s) deleted successfully.');
          },
          error: (err) => {
            this.utilityService.showError( err?.message || 'Error deleting vehicle mapping(s).');
          }
        });
      },
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

}
