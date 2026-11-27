import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject } from 'rxjs';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { AccountService } from '../account.service';
import { VENDOR_ENDPOINTS } from '@/apiEndPoint';
import { ApprovalHistoryConfig } from '@/shared/services/approval-history.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-vendor',
  standalone: true,
  imports: [CommonModule, MasterListComponent, DialogModule, ButtonModule, InputTextModule, ReactiveFormsModule],
  templateUrl: './vendor.component.html',
  styleUrl: './vendor.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class VendorComponent implements OnDestroy {
  private router = inject(Router);
  private utilityService = inject(UtilityService);
  private accountService = inject(AccountService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  readonly approvalHistoryConfig: ApprovalHistoryConfig = {
    endpoint: `${VENDOR_ENDPOINTS.GET_DETAIL}/:id`,
    payload: { select: { approvals: true } },
    idResolver: (row: any) => row?.id,
  };


  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showView = false;
  showToggleStatus = false;
  hasDeletePermission = false;
  isDeletedFilterActive = false;
  showVendorStatusDialog = false;
  isUpdatingVendorStatus = false;
  selectedRowForStatus: any = null;
  pendingStatusVendor: any = null;
  pendingIsActive: boolean | null = null;
  statusForm = new FormGroup({
    reason: new FormControl('', { nonNullable: true }),
    remark: new FormControl('', { nonNullable: true })
  });
  showAddLabel = this.t('buttons.add', 'Add');
  showEditLabel = this.t('buttons.edit', 'Edit');
  showViewLabel = this.t('buttons.view', 'View');
  moduleName = '';
  componentName = '';
  vendorTeam = false;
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
  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.accountService.getVendor(finalPayload);
  };
  buildPayload(extra: any = {}) {
    const filters: any = {
      ...(this.lastPayload.filters ? this.lastPayload.filters : {}),
      ...(extra?.filters ? extra.filters : {}),
      ...(this.isDeletedFilterActive ? { deleted: true } : {})
    };
    if (!this.isDeletedFilterActive && filters.deleted !== undefined) {
      delete filters.deleted;
    }

    const payload: any = {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...extra,
      include: {
        paymentTerm: { select: { name: true } },
        account: { select: { accountLedgerName: true } },
        company: { select: { nameCode: true } },
        postalCode: { select: { code: true } },
        state: { select: { nameCode: true, stateCode: true } },
        city: { select: { name: true } },
        country: { select: { nameCode: true } },
        associatedBranches: {
          include: { branch: { select: { nameCode: true } } }
        },
        vendorTypes: {
          include: {
            type: { select: { codeValue: true } }
          }
        },
        status: { select: { codeValue: true } },
        vendorRating: { select: { codeValue: true } },
        vendorBranches: {
          include: {
            state: { select: { nameCode: true, stateCode: true } }
          }
        },
        bankDetails: {
          include: {
            bankName: { select: { codeValue: true } }
          }
        },
        vendorTeams: {
          include: {
            attachments: true
          }
        },
        vendorEquipments: { select: { serials: true, equipment: { select: { nameCode: true, id: true } } } },
      }
    };

    if (Object.keys(filters).length > 0) {
      payload.filters = filters;
    } else {
      delete payload.filters;
    }

    return payload;
  }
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
    this.vendorTeam = permissions.includes('write');
    this.hasDeletePermission = permissions.includes('delete');
    this.showToggleStatus = this.hasDeletePermission || permissions.includes('write');
  }

  get canToggleActiveStatus(): boolean {
    if (!this.selectedRowForStatus?.id) {
      return false;
    }
    const isBlocked = this.isVendorDeletedOrInactive(this.selectedRowForStatus);
    if (isBlocked) {
      return true;
    }
    return this.isApprovedVendor(this.selectedRowForStatus);
  }

  get canEditVendor(): boolean {
    if (!this.selectedRowForStatus?.id) {
      return false;
    }
    if (this.isVendorDeletedOrInactive(this.selectedRowForStatus)) {
      return false;
    }
    return true;
  }

  get deletedFilterButtonLabel(): string {
    return this.isDeletedFilterActive
      ? this.t('buttons.activeVendors', 'Active Vendors')
      : this.t('buttons.blockedVendors', 'Blocked Vendors');
  }

  get deletedFilterButtonIcon(): string {
    return this.isDeletedFilterActive ? 'pi pi-users' : 'pi pi-ban';
  }

  get deletedFilterButtonTooltip(): string {
    return this.isDeletedFilterActive
      ? this.t('tooltips.showActiveVendors', 'Show Active Vendors')
      : this.t('tooltips.showBlockedVendors', 'Show Blocked Vendors');
  }

  toggleDeletedFilter(): void {
    this.isDeletedFilterActive = !this.isDeletedFilterActive;
    this.selectedRowForStatus = null;
    this.lastPayload.page = 1;
    this.getData(this.lastPayload);
  }

  get toggleButtonLabel(): string {
    return this.isVendorDeletedOrInactive(this.selectedRowForStatus)
      ? this.t('buttons.unblock', 'Unblock')
      : this.t('buttons.block', 'Block');
  }

  get toggleButtonIcon(): string {
    return this.isVendorDeletedOrInactive(this.selectedRowForStatus)
      ? 'pi pi-check-circle'
      : 'pi pi-ban';
  }

  get dialogTitle(): string {
    return this.pendingIsActive
      ? this.t('dialogs.unblockVendor', 'Unblock Vendor')
      : this.t('dialogs.blockVendor', 'Block Vendor');
  }

  get dialogSubmitLabel(): string {
    return this.pendingIsActive
      ? this.t('buttons.unblock', 'Unblock')
      : this.t('buttons.block', 'Block');
  }

  private isApprovedVendor(vendor: any): boolean {
    return vendor?.status?.codeValue === 'Approved';
  }

  isVendorDeletedOrInactive(vendor: any): boolean {
    if (!vendor) return this.isDeletedFilterActive;
    if (vendor.deleted === true || vendor.deleted === 'true') {
      return true;
    }
    if (vendor.isActive === false || vendor.isActive === 'false') {
      return true;
    }
    return this.isDeletedFilterActive;
  }

  private isVendorActive(vendor: any): boolean {
    return vendor?.isActive === true || vendor?.isActive === 'true';
  }

  onSelectionChange(row: any): void {
    this.selectedRowForStatus = Array.isArray(row) ? row[0] : row;
  }

  toggleVendorStatus(row?: any, isDeleteAction?: boolean): void {
    let selected = Array.isArray(row) ? row[0] : (row || this.selectedRowForStatus);
    if (typeof selected === 'string') {
      selected = this.rowData.find((r: any) => r.id === selected) || this.selectedRowForStatus;
    }
    if (!selected?.id && this.selectedRowForStatus?.id) {
      selected = this.selectedRowForStatus;
    }
    if (!selected?.id) {
      this.utilityService.showWarn(this.t('errorMessages.selectRow', 'Please select a vendor.'));
      return;
    }
    const isDeletedOrInactive = this.isVendorDeletedOrInactive(selected);
    if (!isDeletedOrInactive && !this.isApprovedVendor(selected)) {
      this.utilityService.showWarn(this.t('errorMessages.vendorStatusToggleRequiresApproval', 'Only approved vendors can be blocked.'));
      return;
    }

    this.pendingStatusVendor = selected;
    this.pendingIsActive = isDeletedOrInactive ? true : false;
    this.statusForm.reset({ reason: '', remark: '' });
    this.showVendorStatusDialog = true;
  }

  submitVendorStatus(): void {
    if (!this.pendingStatusVendor?.id || this.pendingIsActive === null || this.isUpdatingVendorStatus) {
      return;
    }

    const payload: { isActive: boolean; reason?: string; remark?: string } = {
      isActive: this.pendingIsActive
    };
    const reason = this.statusForm.controls.reason.value?.trim();
    const remark = this.statusForm.controls.remark.value?.trim();
    if (reason) payload.reason = reason;
    if (remark) payload.remark = remark;

    this.isUpdatingVendorStatus = true;
    this.accountService.activeInactiveVendor(this.pendingStatusVendor.id, payload).subscribe({
      next: (res: any) => {
        this.isUpdatingVendorStatus = false;
        this.closeVendorStatusDialog();
        this.selectedRowForStatus = null;
        this.getData(this.lastPayload);
        this.utilityService.showSuccess(res?.message || this.t('info.vendorStatusUpdatedSuccessfully', 'Vendor status updated successfully.'));
      },
      error: (err: any) => {
        this.isUpdatingVendorStatus = false;
        this.utilityService.showError(err?.error?.message || err?.message || this.t('errorMessages.failedToUpdateVendorStatus', 'Failed to update vendor status.'));
      }
    });
  }

  closeVendorStatusDialog(): void {
    this.showVendorStatusDialog = false;
    this.pendingStatusVendor = null;
    this.pendingIsActive = null;
    this.statusForm.reset({ reason: '', remark: '' });
  }

  async addData() {
    this.router.navigate(['/masterData/account/vendor/vendor-form'], {
      info: {
        master: 'vendor',
        initialValue: {},
        returnUrl: '/masterData/account/vendor',
        options: { showSubmitButton: true }
      }
    });
  }

  // async openVendorTeamDialog(event: any) {
  //   if (!event) {
  //     this.utilityService.showSuccess('Please select a vendor to manage its team.');
  //     return;
  //   }
  //   this.router.navigate(['/master/party/vendor-team-form'], {
  //     state: {
  //       row: event,
  //       returnUrl: this.router.url,
  //       options: { showSubmitButton: false }
  //     }
  //   });
  // }

  viewData(row: any) {
    if (!row) {
      this.accountService.getVendor(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/masterData/account/vendor/vendor-form'], {
      info: {
        master: 'vendor',
        initialValue: selected,
        returnUrl: '/masterData/account/vendor',
        viewOnly: true
      }
    });
  }
  getData(payload: any) {
    this.accountService.getVendor(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToEdit', 'Please select a row to edit.'));
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (this.isVendorDeletedOrInactive(selected)) {
      this.utilityService.showWarn(this.t('errorMessages.blockedVendorCannotBeEdited', 'Blocked vendor cannot be edited.'));
      return;
    }
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.showWarn(this.t('errorMessages.notAllowedToEdit', 'You are not allowed to edit this record.'));
      return;
    }
    this.router.navigate(['/masterData/account/vendor/vendor-form'], {
      info: {
        master: 'vendor',
        initialValue: selected,
        returnUrl: '/masterData/account/vendor',
        options: { showSubmitButton: true }
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

}
