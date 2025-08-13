import { Component, ViewEncapsulation, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { OrgService } from '../org.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { take } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';

@Component({
  selector: 'app-component',
  providers: [ConfirmationService],
  standalone: true,
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './component.component.html',
  styleUrl: './component.component.scss',
  encapsulation: ViewEncapsulation.None
})

export class ComponentComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private orgService = inject(OrgService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

  columnDefs = [
    { field: 'moduleName', headerName: 'Module Name', filter: true, sortable: true },
    { field: 'componentName', headerName: 'Component Name', filter: true, sortable: true },
    { field: 'componentType', headerName: 'Component Type', filter: true, sortable: true },
    { field: 'description', headerName: 'Description', filter: true, sortable: true }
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

  // theme = themeQuartz.withParams({ accentColor: 'blue' });
  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };
    exportFn = (payload: any) => {
  return this.orgService.getComponent({ ...payload,});
};
  fields = [
    { field: 'moduleName', headerName: 'Module Name', filter: true, sortable: true },
    { field: 'componentName', headerName: 'Component Name', filter: true, sortable: true },
    { field: 'componentType', headerName: 'Component Type', filter: true, sortable: true },
    { field: 'description', headerName: 'Description', filter: true, sortable: true }
  ];

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;

  moduleName = '';
  componentName = '';
  constructor(private route: ActivatedRoute) {}

  ngOnInit() {
    // First try to get from query params
    this.route.queryParams.subscribe(params => {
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
    console.log(this.moduleName, this.componentName, 'moduleName, componentName');
    this.getData(this.lastPayload);
    this.setToolbarPermissions();
    
    // Subscribe to form submit events - allow retries after failures
    this.formEvents.formSubmit$.subscribe(event => {
      if (event.master === 'component') {
        console.log('Form submit event received:', event);
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    
    // Subscribe to form cancel events
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'component') {
        this.handleFormCancel();
      }
    });
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    console.log(this.moduleName, this.componentName, 'moduleName, componentName',permissions);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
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
    this.orgService.getComponent(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/org/component/component-form'], {
      info: {
        master: 'component',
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
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    console.log(selected, 'row');
    this.router.navigate(['/master/org/component/component-form'], {
      info: {
        master: 'component',
        initialValue: selected,
        returnUrl: this.router.url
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
    this.utilityService.openSnackBar('Please select at least one component to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${idArray.length} component(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      console.log('Deleting component IDs:', idArray);
      this.orgService.deleteComponent(idArray).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Component(s) deleted successfully');
          this.getData(this.lastPayload);
        },
        error: (err) => {
          console.error('Delete API error:', err);
          this.utilityService.openSnackBar('Error deleting component(s).');
        }
      });
    },
  });
}


  handleFormSubmit(value: any, id?: any) {
    const payload = {
      ...value
    };

    if (id) {
      // Update
      this.orgService.updateComponent(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully');
          this.router.navigate(['/master/org/component']);
        },
        error: (err) => {
          console.error('Update API error:', err);
          this.utilityService.openSnackBar('Error updating component(s).');
          // Don't navigate on error - allow user to retry
        }
      });
    } else {
      // Add
      this.orgService.addComponent(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully');
          this.router.navigate(['/master/org/component']);
        },
        error: (err) => {
          console.error('Add API error:', err);
          this.utilityService.openSnackBar('Error creating component(s).');
          // Don't navigate on error - allow user to retry
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/org/component']);
  }

}
