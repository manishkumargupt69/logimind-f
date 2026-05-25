import { UtilityService } from '@/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { FleetMaintenanceService } from '../fleet-maintenance.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { forkJoin, Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-maintenace-work-item',
  imports: [MasterListComponent, ConfirmDialogModule],
  providers: [ConfirmationService],

  templateUrl: './maintenace-work-item.component.html',
  styleUrl: './maintenace-work-item.component.scss'
})
export class MaintenaceWorkItemComponent {

  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private config_Service = inject(FleetMaintenanceService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);
  private route = inject(ActivatedRoute);


  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: 'createdAt', sortOrder: 'desc' };

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';

  generalCodeMap = new Map<string, string>();

  columnDefs: any[] = [
    {
      field: 'workItem',
      headerName: 'Work Item',
      checkboxSelection: true,
      headerCheckboxSelection: true
    },
    {
      field: 'workItemDescription',
      headerName: 'Description'
    },
    {
      field: 'workGroup.codeValue',
      headerName: 'Work Group'
    },
    {
      field: 'skills',
      headerName: 'Skills',
      valueGetter: (params: any) => {
        const skills = params.data?.skills || [];
        return skills.map((s: any) => s.skill?.skillDescription || '').filter((desc: string) => !!desc).join(', ');
      }
    },
    {
      field: 'isActive',
      headerName: 'Active',
      editable: false,
      valueFormatter: (params: any) => params.value ? 'Yes' : 'No'
    }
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
    return this.config_Service.getAllMaintenanceWorkItem(this.buildPayload(payload));
  };

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { workItem: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      include: {
        workGroup: { select: { id: true, codeValue: true } },
        skills: {
          select: {
            id: true,
            skill: { select: { id: true, skillDescription: true } }
          }
        }
      },
      ...extra,
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {})
    };
  }

  ngOnInit() {
    console.log('Initializing MaintenaceWorkItemComponent with moduleName:', this.moduleName, 'and componentName:', this.componentName);
    // 1. Parse route params for permission check
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
      this.setToolbarPermissions();
    });

    this.roleManagementService.accessControl$.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.setToolbarPermissions();
    });

    // 4. Initial API Load
    console.log('Fetching maintenance work item data with payload:', this.lastPayload);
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
    this.config_Service.getAllMaintenanceWorkItem(this.buildPayload(payload)).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  async addData() {

    this.router.navigate(['/master/maintenance-work-item/maintenance-work-item-form'], {
      info: {
        master: 'maintenance-work-item',
        initialValue: {},
        returnUrl: this.router.url
      }
    } as any);
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.showWarn('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.showWarn('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/master/maintenance-work-item/maintenance-work-item-form'], {
      info: {
        master: 'maintenance-work-item',
        initialValue: selected,
        returnUrl: this.router.url
      }
    } as any);
  }

  viewData(row: any) {
    if (!row) {
      this.utilityService.showWarn('Please select a row to view.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/maintenance-work-item/maintenance-work-item-form'], {
      info: {
        master: 'maintenance-work-item',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    } as any);
  }

  confirmDelete(item: string | any | any[]) {
    const idArray = Array.isArray(item) ? item.map((row: any) => row.id || row).filter((id: any) => !!id) : typeof item === 'string' ? [item] : item && typeof item === 'object' && item.id ? [item.id] : [];

    if (idArray.length === 0) {
      this.utilityService.showWarn('Please select at least one maintenance work item to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} maintenance work item(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        const deleteCalls = idArray.map((id) => this.config_Service.deleteMaintenanceWorkItem(id));
        forkJoin(deleteCalls).subscribe({
          next: () => {
            this.utilityService.showSuccess('Maintenance work item(s) deleted successfully.');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            console.error('Delete API error:', err);
            this.utilityService.showError(err?.error?.message || 'Error deleting maintenance work item(s).');
          }
        });
      }
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}