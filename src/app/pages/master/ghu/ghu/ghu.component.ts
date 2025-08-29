import { Component, ViewEncapsulation, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { take } from 'rxjs';
import { MasterService } from '../../master.service';
import { GhuService } from '../ghu.service';
import { RoleManagementService } from '@/shared/services/role-management.service';


@Component({
  selector: 'app-ghu',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './ghu.component.html',
  styleUrl: './ghu.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class GhuComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private ghuService = inject(GhuService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  private roleManagementService = inject(RoleManagementService)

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
exportFn = (payload: any) => this.ghuService.getCusGHUMap(payload);
constructor(private route: ActivatedRoute){}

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
    if (event.master === 'ghu') {
      this.handleFormSubmit(event?.value, event?.id);
    }
  })
  this.formEvents.formCancel$.subscribe(event => {
    if (event.master === 'ghu') {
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
      ...(payload.filters ? { filters: payload.filters } : {}),
      include:{
        uom: {select: {codeValue: true}},
        internalUom: {select: {codeValue: true}},
        externalUom: {select: {codeValue: true}},
        size: {select: {codeValue: true}}
      }
    };
    this.ghuService.getGHU(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

 async addData() {
    this.router.navigate(['/master/ghu/ghu/ghu-form'], {
      info: {
        master: 'ghu',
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
    this.router.navigate(['/master/ghu/ghu/ghu-form'], {
      info: {
        master: 'ghu',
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
      this.utilityService.openSnackBar('Please select at least one customer to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} ghu(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        console.log('Deleting ghu IDs:', idArray);
        this.ghuService.deleteGHU(idArray).subscribe({
          next: () => {
            this.utilityService.openSnackBar('GHU(s) deleted successfully');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            console.error('Delete API error:', err);
            this.utilityService.openSnackBar('Error deleting ghu(s).');
          }
        });
      },
    });
  }

  handleFormSubmit(value: any, id: any) {
    const payload = {
      ...value
    };

    if (id) {
      // Update
      this.ghuService.updateGHU(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully');
          this.router.navigate(['/master/ghu/ghu']);
        }
      });
    } else {
      // Add
      this.ghuService.addGHU(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully');
          this.router.navigate(['/master/ghu/ghu']);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/ghu/ghu']);
  }

}
