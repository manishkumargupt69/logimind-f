import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { OrgService } from '../org.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';

@Component({
  selector: 'app-user-role',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './user-role.component.html',
  styleUrl: './user-role.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class UserRoleComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private orgService = inject(OrgService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService)

  users: any[] = [];
  roles: any[] = [];
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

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
exportFn = (payload: any) => this.orgService.getUserRole(payload);
  ngOnInit() {
    this.getData(this.lastPayload);
    
    this.formEvents.formSubmit$.subscribe(event => {
      if (event.master === 'userRole') {
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'userRole') {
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
        user: {
          select: { name: true }
        }, role: {
          select: { roleName: true }
        }
      }
    };
    this.orgService.getUserRole(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
    this.masterService.getOptions('role/search-role', {}).subscribe(response => {
      this.roles = response?.data?.data || [];
    });
    this.masterService.getOptions('user/search-user', {}).subscribe(response => {
      this.users = response?.data?.data || [];
    });
  }

  async addData() {
    this.router.navigate(['/master/org/user-role/user-role-form'], {
      info: {
        master: 'userRole',
        initialValue: {},
        options: { roles: this.roles, users: this.users },
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/org/user-role/user-role-form'], {
      info: {
        master: 'userRole',
        initialValue: selected,
        options: { roles: this.roles, users: this.users },
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(id: any) {
    if (!id) {
      this.utilityService.openSnackBar('Please select a row to delete.');
      return;
    }
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this user role?',
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.orgService.deleteUserRole(id).subscribe({
          next: (response) => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('User role deleted successfully');
          },
          error: (err) => {
            this.utilityService.openSnackBar(err.error.message);
          }
        });
      }
    });
  }

  handleFormSubmit(value: any, id: any) {
    const payload = {
      ...value
    };

    if (id) {
      this.orgService.updateUserRole(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully');
          this.router.navigate(['/master/org/user-role']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    } else {
      this.orgService.addUserRole(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully');
          this.router.navigate(['/master/org/user-role']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/org/user-role']);
  }
}
