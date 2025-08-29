import { Component, ViewEncapsulation, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '@/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { GeoServiceService } from '@/pages/master/geo-location/geo-service.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { take } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';

interface TableEntry {
  id: string;
  tableName: string;
  createdBy: string;
  // other fields omitted because you don't need them now
}

@Component({
  selector: 'app-access-management',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './access-management-table.component.html',
  styleUrls: ['./access-management-table.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class AccessManagementTableComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private geoService = inject(GeoServiceService);
  private formEvents = inject(MasterFormEventsService);
  private roleManagementService = inject(RoleManagementService)

  rowData: TableEntry[] = [];
  totalItems = 0;
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

  // Fixed column definitions for only 'User Name' and 'Table Name'
  columnDefs = [
    { field: 'createdBy', headerName: 'User Name', sortable: true, filter: true, width: 200 },
    { field: 'tableName', headerName: 'Table Name', sortable: true, filter: true, width: 200 }
  ];

  defaultColDef = {
    resizable: true,
    editable: false,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true,
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };
exportFn = (payload: any) => this.geoService.getAllUsers(payload);
constructor(private route: ActivatedRoute) {}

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
  this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
    if (event.master === 'accessManagement') {
      this.handleFormSubmit(event?.value, event?.id);
    }
  })
  this.formEvents.formCancel$.subscribe(event => {
    if (event.master === 'accessManagement') {
      this.handleFormCancel();
    }
  });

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

  this.geoService.getAllUserTableSettings(apiPayload).subscribe(response => {
    const data = response?.data?.data || [];
    this.rowData = data.map((entry: any) => ({
      id: entry.id,
      createdBy: entry.createdBy,
      tableName: entry.tableName,
    }));
    this.totalItems = response?.data?.totalRecords || data.length;
  });
}


  addData() {
    this.router.navigate(['/master/config/access-management-table/access-management-table-form'], {
      info: {
        master: 'accessManagement',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/config/access-management-table/access-management-table-form'], {
      info: {
        master: 'accessManagement',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }


  handleFormSubmit(value: any, id: any) {
    if (id) {
      this.geoService.updateState(id, value).subscribe(() => {
        this.utilityService.openSnackBar('Data updated successfully');
        this.router.navigate(['/master/access-management']);
      });
    } else {
      this.geoService.addState(value).subscribe(() => {
        this.utilityService.openSnackBar('Data created successfully');
        this.router.navigate(['/master/access-management']);
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/access-management']);
  }
}
