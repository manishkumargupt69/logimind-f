import { CommonModule } from '@angular/common';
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
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { environment } from 'src/environment/environment';

@Component({
  selector: 'app-user',
  standalone: true,
  providers: [ConfirmationService],
  imports: [
    CommonModule,
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    UiLabelPipe
  ],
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
  private fb = inject(FormBuilder);
  uiLabel = inject(UiLabelPipe);

  rowData: any[] = [];
  moduleName = '';
  componentName = '';
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showResetPassword = false;
  selectedRowForStatus: any = null;
  showToggleStatus = false;

  resetPasswordDialogVisible = false;
  resetPasswordSubmitting = false;
  resetPasswordTarget: any | null = null;
  showResetPasswordValue = false;
  resetPasswordForm = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required]]
  });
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
  exportFn = (payload: any) => this.orgService.getUser(this.buildPayload(payload));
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
    this.showResetPassword = permissions.includes('write') && this.commonFunctionService.isCurrentUserClientAdmin();
    this.showToggleStatus = permissions.includes('write');
  }

  getData(payload: any) {
    this.orgService.getUser(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...extra,
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      include: {
        company: { select: { nameCode: true } },
        postalCode: { select: { code: true } },
        state: { select: { nameCode: true } },
        city: { select: { name: true } },
        department: { select: { nameCode: true } },
        userVendor: { select: { vendorId: true, vendor: { select: { nameCode: true, id: true } } } },
        userCustomer: { select: { customerId: true, customer: { select: { nameCode: true, id: true } } } },
        userCompany: {
          select: {
            companyId: true,
            company: {
              select: {
                name: true,
                email: true,
                legalName: true,
                nameCode: true
              }
            },
            userBranch: {
              select: {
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
              },
            },
            userRole: {
              select: {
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
                            routeLink: true,
                            icon: true,
                            orderNo: true,
                          },
                        },
                      },
                    },
                  },
                },
              }
            },
          },
        }
      }
    };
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
  //     this.utilityService.showSuccess('Please select a row to edit.');
  //     return;
  //   }
  //   // Before navigating, resolve your options:
  //   const selected = Array.isArray(row) ? row[0] : row;
  //   const userClientId = this.commonFunctionService.getCurrentUserClientId();
  //   if (!this.commonFunctionService.canEditByClientId(selected?.clientId)) {
  //     this.utilityService.showWarn('You are not allowed to edit this record.');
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
      this.utilityService.showWarn('Please select a row to edit.');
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
      this.orgService.getUser(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      }); return;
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
      this.utilityService.showWarn('Please select at least one user to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} user(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.orgService.deleteUser(idArray).subscribe({
          next: () => {
            this.utilityService.showSuccess('User(s) deleted successfully');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            console.error('Delete API error:', err);
            this.utilityService.showError('Error deleting user(s).');
          }
        });
      },
    });
  }


  openResetPasswordDialog(row: any) {
    const rows = Array.isArray(row) ? row : row ? [row] : [];
    if (rows.length !== 1) {
      this.utilityService.showWarn(
        this.uiLabel.transform('errorMessages.selectExactlyOneUser', 'Please select exactly one user to reset password.')
      );
      return;
    }

    this.resetPasswordTarget = rows[0];
    this.resetPasswordForm.reset({ newPassword: '' });
    this.resetPasswordForm.markAsPristine();
    this.resetPasswordForm.markAsUntouched();
    this.showResetPasswordValue = false;
    this.resetPasswordDialogVisible = true;
  }

  onResetPasswordDialogHide() {
    if (this.resetPasswordSubmitting) return;
    this.resetPasswordDialogVisible = false;
    this.resetPasswordTarget = null;
    this.resetPasswordForm.reset({ newPassword: '' });
    this.resetPasswordForm.markAsPristine();
    this.resetPasswordForm.markAsUntouched();
    this.showResetPasswordValue = false;
  }

  submitResetPassword() {
    if (this.resetPasswordSubmitting) return;

    if (!this.resetPasswordTarget?.id) {
      this.utilityService.showWarn(
        this.uiLabel.transform('errorMessages.selectUserToResetPassword', 'Please select a user to reset password.')
      );
      return;
    }

    if (this.resetPasswordForm.invalid) {
      this.resetPasswordForm.markAllAsTouched();
      return;
    }

    const rawNewPassword = this.resetPasswordForm.controls.newPassword.value;
    const ciphertext = this.commonFunctionService.getSecretKey(environment?.secretKey, rawNewPassword);
    const payload = {
      id: String(this.resetPasswordTarget.id),
      newPassword: ciphertext.password,
      iv: ciphertext.ivBase64
    };

    this.resetPasswordSubmitting = true;
    this.orgService.adminResetUserPassword(payload).subscribe({
      next: () => {
        this.resetPasswordSubmitting = false;
        this.utilityService.showSuccess(
          this.uiLabel.transform('successMessages.passwordResetSuccess', 'Password reset successfully.')
        );
        this.onResetPasswordDialogHide();
      },
      error: (err) => {
        this.resetPasswordSubmitting = false;
        this.utilityService.showError(err?.error?.message || err?.message || 'Failed to reset password.');
      }
    });
  }

  get toggleButtonLabel(): string {
    return this.selectedRowForStatus?.deleted
      ? 'Activate'
      : 'Deactivate';
  }

  get toggleButtonIcon(): string {
    return this.selectedRowForStatus?.deleted
      ? 'pi pi-ban'
      : 'pi pi-check-circle';
  }

  // Selection change handler
  onSelectionChange(row: any) {
    this.selectedRowForStatus = Array.isArray(row) ? row[0] : row;
  }

  // Toggle status
  toggleActiveStatus(row: any): void {
    const selected = Array.isArray(row) ? row[0] : row;
    if (!selected?.id) {
      this.utilityService.showWarn('Please select a row.');
      return;
    }
    const newStatus = !selected.deleted;
    this.orgService.updateUserStatus(selected.id, { deleted: newStatus }).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(
          res?.message
        );
        this.getData(this.lastPayload);
        this.selectedRowForStatus = null;
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

}
