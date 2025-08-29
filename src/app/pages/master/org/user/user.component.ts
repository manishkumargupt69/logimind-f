import { Component, ViewEncapsulation, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { OrgService } from '../org.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { take } from 'rxjs';

@Component({
  selector: 'app-user',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './user.component.html',
  styleUrl: './user.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class UserComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private orgService = inject(OrgService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);


  rowData: any[] = [];
  moduleName = '';
  componentName = '';
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  columnDefs = [];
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
  exportFn = (payload: any) => this.orgService.getUser(payload);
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
      if (event.master === 'user') {
        this.handleFormSubmit(event?.value, event?.id);
      }
    })
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'user') {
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
    const apiPayload: any = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: {
        postalCode: { select: { code: true } },
        state: { select: { name: true } },
        city: { select: { name: true } },
        userCompany: {
          "select": {
            "companyId": true,
            "company": {
              "select": {
                "name": true,
                "email": true,
                "legalName": true
              }
            }
          }
        }
      }
    };
    this.orgService.getUser(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/org/user/user-form'], {
      info: {
        master: 'user',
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
    this.router.navigate(['/master/org/user/user-form'], {
      info: {
        master: 'user',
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
      this.utilityService.openSnackBar('Please select at least one user to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} user(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        console.log('Deleting user IDs:', idArray);
        this.orgService.deleteUser(idArray).subscribe({
          next: () => {
            this.utilityService.openSnackBar('User(s) deleted successfully');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            console.error('Delete API error:', err);
            this.utilityService.openSnackBar('Error deleting user(s).');
          }
        });
      },
    });
  }


  handleFormSubmit(value: any, id: any) {
    const payload = { ...value };

    // ✅ Map postalCode → postalCodeId for backend
    if (payload.postalCode) {
      payload.postalCodeId = payload.postalCode;
      delete payload.postalCode;
    }

    // ✅ Convert mobile to string only for new entries
    if (!id && payload.mobile) {
      payload.mobile = String(payload.mobile);
    }

    if (id) {
      // Update
      this.orgService.updateUser(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully.');
          this.router.navigate(['/master/org/user']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        },
      });
    } else {
      // Add
      this.orgService.addUser(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully.');
          this.router.navigate(['/master/org/user']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        },
      });
    }
  }


  handleFormCancel() {
    this.router.navigate(['/master/org/user']);
  }


}