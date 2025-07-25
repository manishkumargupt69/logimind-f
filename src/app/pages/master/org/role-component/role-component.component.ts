import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { OrgService } from '../org.service';
import { MasterFormEventsService } from 'src/app/shared/master-form-events.service';
import { MasterFieldConfigService } from 'src/app/shared/master-field-config.service';
import { MasterService } from '../../master.service';
import { take } from 'rxjs';

@Component({
  selector: 'app-role-component',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './role-component.component.html',
  styleUrl: './role-component.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class RoleComponentComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private orgService = inject(OrgService);
  private masterService = inject(MasterService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);

  components: any[] = [];
  roles: any[] = [];
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

  columnDefs = [
    {
      field: 'componentId',
      headerName: 'Component Name',
      valueGetter: (params: any) => params.data?.component?.componentName,
      filter: true,
      sortable: true
    },
    {
      field: 'roleId',
      headerName: 'Role Name',
      valueGetter: (params: any) => params.data?.role?.roleName,
      filter: true,
      sortable: true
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

  // theme = themeQuartz.withParams({ accentColor: 'blue' });
  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  ngOnInit() {
    this.getData(this.lastPayload);
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
      if (event.master === 'roleComponent') {
        console.log(event, 'event')
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'roleComponent') {
        this.handleFormCancel();
      }
    });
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
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: {
        component: {
          select: { componentName: true }
        }, role: {
          select: { roleName: true }
        }
      }
    };
    this.orgService.getRoleComponent(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
    this.masterService.getOptions('role/search-role').subscribe(response => {
      this.roles = response?.data?.data || [];
    });
    this.masterService.getOptions('component/search-component').subscribe(response => {
      this.components = response?.data?.data || [];
      console.log('component', this.components)
    });
  }

  async addData() {
    this.router.navigate(['/master-form'], {
      info: {
        master: 'roleComponent',
        initialValue: {},
        options: { roles: this.roles, components: this.components },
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
    this.router.navigate(['/master-form'], {
      info: {
        master: 'roleComponent',
        initialValue: selected,
        options: { roles: this.roles, components: this.components },
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(ids: any[]) {
    if (!ids || !ids.length) {
      this.utilityService.openSnackBar('Please select at least one row to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${ids.length} role component(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        const idArray = ids.map((row: any) => row.id);
        this.orgService.deleteRoleComponent(idArray).subscribe({
          next: (response) => {
            this.getData(this.lastPayload);
          },
          error: (err) => {
            console.error('Delete API error:', err);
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
      this.orgService.updateRoleComponent(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully');
          this.router.navigate(['/master/org/role-component']);
        }
      });
    } else {
      // Add
      this.orgService.addRoleComponent(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully');
          this.router.navigate(['/master/org/role-component']);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/org/role-component']);
  }

}