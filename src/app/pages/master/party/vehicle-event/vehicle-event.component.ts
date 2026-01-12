import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { Subject, takeUntil } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { PartyService } from '../party.service';

@Component({
  selector: 'app-vehicle-event',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './vehicle-event.component.html',
  styleUrl: './vehicle-event.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class VehicleEventComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private partyService = inject(PartyService);
  private formEvents = inject(MasterFormEventsService);
  private fieldConfigService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 15, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showUpsert = false;
  buttonLabel = 'Upsert Sub-Service';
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
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      ...(this.lastPayload.sortBy ? { sortBy: this.lastPayload.sortBy } : { sortBy: 'createdAt' }),
      ...(this.lastPayload.sortOrder ? { sortOrder: this.lastPayload.sortOrder } : { sortOrder: 'desc' }),
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra,
      include: {
        eventName: { select: { codeValue: true } },
        subEvents: {
          include: {
            subEventName: { select: { codeValue: true } }
          }
        }
      }
    };
  }

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.partyService.getVehicleEvent(finalPayload);
  };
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
    this.showUpsert = permissions.includes('write');
  }

  getData(payload: any) {
    this.partyService.getVehicleEvent(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  addData() {
    this.router.navigate(['/master/party/vehicle-event/vehicle-event-form'], {
      queryParams: {
        mode: 'add',
        returnUrl: this.router.url
      }
    });
  }

  upsertSubService(row: any) {
    this.router.navigate(['/master/party/vehicle-event/vehicle-event-form'], {
      state: { row: row },
      queryParams: {
        mode: 'add',
        returnUrl: this.router.url
      }
    });
  }


  addService() {
    this.router.navigate(['/master/config/vehicle-event/vehicle-sub-event'], {
      state: {}
    });
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.openSnackBar('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/master/party/vehicle-event/vehicle-event-form'], {
      state: { row: selected }
    });
  }

  viewData(row: any) {
    if (!row) {
      this.partyService.getVehicleEvent(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/party/vehicle-event/vehicle-event-form'], {
      state: {
        ...selected,
        viewOnly: true,
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one service to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} service(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.partyService.deleteVehicleEvent(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('Service(s) deleted successfully.');
          },
          error: () => {
            this.utilityService.openSnackBar('Error deleting service(s).');
          }
        });
      },
    });
  }

  onSubEvent(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/party/vehicle-event/vehicle-sub-event-form'], {
      state: { row: selected }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

}
