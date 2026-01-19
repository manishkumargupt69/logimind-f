import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { OrgService } from '../org.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject, takeUntil } from 'rxjs';
import { CommonFunctionService } from '@/shared/services/common-function.service';

@Component({
  selector: 'app-user',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './user.component.html',
  styleUrl: './user.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class UserComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private orgService = inject(OrgService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonFunctionService = inject(CommonFunctionService)

  rowData: any[] = [];
  moduleName = '';
  componentName = '';
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };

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
      ...(payload.sortBy ? { sortBy: payload.sortBy } : { sortBy: 'createdAt' }),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : { sortOrder: 'desc' }),
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: {
        company: { select: { nameCode: true } },
        postalCode: { select: { code: true } },
        state: { select: { nameCode: true } },
        city: { select: { name: true } },
        department: { select: { nameCode: true } },
        userVendor: { select: {vendorId: true, vendor: { select: { nameCode: true,id:true } } } },
        userCustomer: { select: {customerId: true, customer: { select: { nameCode: true,id:true } } } },
        userCompany: {
                select: {
                    companyId: true,
                    company:{
                        select:{
                            name: true,
                            email: true,
                            legalName: true,
                            nameCode: true
                        }
                    },
                    userBranch: {select: {
                            id: true,
                            branchId: true,
                            branch: {
                                select: {
                                    id: true,
                                    branchName: true,
                                    branchCode: true,
                                    nameCode: true
                                },
                            },
                        },},
                    userRole: {select: {
                            roleId: true,
                            role: {
                                select: {
                                    id: true,
                                    roleName: true,
                                    nameCode: true,
                                    roleComponent: {
                                        select: {
                                            componentId: true,
                                            action: true,
                                            hasAccess: true,
                                            component: {
                                                select: {
                                                    id: true,
                                                    moduleName: true,
                                                    componentName: true,
                                                    componentType: true,
                                                    description: true,
                                                    parentId: true,
                                                    routeLink:true,
                                                    icon:true,
                                                    orderNo: true,
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        }},
                },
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

  // async editData(row: any) {
  //   if (!row) {
  //     this.utilityService.openSnackBar('Please select a row to edit.');
  //     return;
  //   }
  //   // Before navigating, resolve your options:
  //   const selected = Array.isArray(row) ? row[0] : row;
  //   const userClientId = this.commonFunctionService.getCurrentUserClientId();
  //   if (!this.commonFunctionService.canEditByClientId(selected?.clientId)) {
  //     this.utilityService.openSnackBar('You are not allowed to edit this record.');
  //     return;
  //   }
  //   // Map userCompany to companyIds for dynamic form multi-select
  //   const processed = {
  //     ...selected,
  //     companyIds: Array.isArray(selected.userCompany)
  //       ? selected.userCompany.map((c: any) => c.companyId)
  //       : []
  //   };

  //   this.router.navigate(['/master/org/user/user-form'], {
  //     info: {
  //       master: 'user',
  //       initialValue: processed,
  //       returnUrl: this.router.url
  //     }
  //   });
  // }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/org/user/user-form'], {
      info: {
        master: 'user',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }
  viewData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;

    // Map userCompany to companyIds for dynamic form multi-select
    const processed = {
      ...selected,
      companyIds: Array.isArray(selected.userCompany)
        ? selected.userCompany.map((c: any) => c.companyId)
        : []
    };

    this.router.navigate(['/master/org/user/user-form'], {
      info: {
        master: 'user',
        initialValue: processed,
        returnUrl: this.router.url,
        viewOnly: true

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




  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

}