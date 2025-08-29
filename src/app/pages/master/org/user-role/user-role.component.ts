import { Component, ViewEncapsulation, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { OrgService } from '../org.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';
import { take } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';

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
  exportFn = (payload: any) => this.orgService.getUserRole(payload);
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
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
      if (event.master === 'userRole') {
        this.handleFormSubmit(event?.value, event?.id);
      }
    })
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
  }

  async addData() {
    this.router.navigate(['/master/org/user-role/user-role-form'], {
      info: {
        master: 'userRole',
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
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/org/user-role/user-role-form'], {
      info: {
        master: 'userRole',
        initialValue: selected,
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
