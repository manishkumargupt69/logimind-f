import { Component, OnInit, OnDestroy, inject, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

import { MasterListComponent } from '@/shared/master-list.component';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { BalanceVehicleHireService } from '../balance-vehicle-hire.service';

@Component({
  selector: 'app-balance-vehicle-hire-list',
  standalone: true,
  imports: [CommonModule, MasterListComponent, ConfirmDialogModule],
  providers: [ConfirmationService],
  templateUrl: './balance-vehicle-hire-list.component.html',
  styleUrl: './balance-vehicle-hire-list.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class BalanceVehicleHireListComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private service = inject(BalanceVehicleHireService);
  private utilityService = inject(UtilityService);
  private confirmationService = inject(ConfirmationService);
  private roleManagementService = inject(RoleManagementService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private destroy$ = new Subject<void>();

  readonly tableKey = 'BALANCE-VEHICLE-HIRE';
  private readonly balanceDefaultFilter = { type: { equals: 'BALANCE' } };

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = {
    page: 1,
    limit: 25,
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    filters: { ...this.balanceDefaultFilter }
  };
  selectedRows: any[] = [];

  showAdd = true;
  showEdit = true;
  showDelete = true;
  showView = true;

  moduleName = 'FleetOperations';
  componentName = 'BalanceVehicleHire';

  // Table heading and its settings come dynamically from API via tableKey
  columnDefs: any[] = [];

  defaultColDef = {
    resizable: true,
    editable: false,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow' as const,
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: any) => {
    const mergedPayload = {
      ...payload,
      filters: {
        ...this.balanceDefaultFilter,
        ...(payload?.filters || {})
      }
    };
    return this.service.getBalanceVehicleHireList(mergedPayload);
  };

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(params => {
      if (params['moduleName']) this.moduleName = params['moduleName'];
      if (params['componentName']) this.componentName = params['componentName'];
      this.checkPermissions();
    });
    this.loadData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private checkPermissions(): void {
    const perms = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    if (perms && perms.length > 0) {
      this.showView = perms.includes('read');
      this.showAdd = perms.includes('write');
      this.showEdit = perms.includes('write');
      this.showDelete = perms.includes('delete');
    }
  }

  loadData(): void {
    const requestPayload = {
      ...this.lastPayload,
      filters: {
        ...this.balanceDefaultFilter,
        ...(this.lastPayload?.filters || {})
      }
    };
    this.service.getBalanceVehicleHireList(requestPayload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.rowData = res?.data?.data || [];
          this.totalItems = res?.data?.totalRecords || 0;
        },
        error: () => {
          this.rowData = [];
          this.totalItems = 0;
        }
      });
  }

  onTablePayload(payload: any): void {
    this.lastPayload = {
      ...this.lastPayload,
      ...payload,
      filters: {
        ...this.balanceDefaultFilter,
        ...(payload?.filters || {})
      }
    };
    this.loadData();
  }

  onSelectionChange(rows: any[]): void {
    this.selectedRows = rows || [];
  }

  addData(): void {
    this.router.navigate(['form'], {
      relativeTo: this.route,
      queryParams: {
        mode: 'add',
        moduleName: this.moduleName,
        componentName: this.componentName,
        returnUrl: this.router.url
      }
    });
  }

  editData(row: any): void {
    const selected = Array.isArray(row) ? row[0] : row;
    if (!selected) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToEdit', 'Please select a row to edit.'));
      return;
    }
    this.router.navigate(['form'], {
      relativeTo: this.route,
      queryParams: {
        mode: 'edit',
        id: selected.id,
        moduleName: this.moduleName,
        componentName: this.componentName,
        returnUrl: this.router.url
      },
      state: { row: selected }
    });
  }

  viewData(row: any): void {
    const selected = Array.isArray(row) ? row[0] : row;
    if (!selected) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToView', 'Please select a row to view.'));
      return;
    }
    this.router.navigate(['form'], {
      relativeTo: this.route,
      queryParams: {
        mode: 'view',
        id: selected.id,
        moduleName: this.moduleName,
        componentName: this.componentName,
        returnUrl: this.router.url
      },
      state: { row: selected, viewOnly: true }
    });
  }

  confirmDelete(row: any): void {
    const selectedList = Array.isArray(row) ? row : (row ? [row] : this.selectedRows);
    if (!selectedList || selectedList.length === 0) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToDelete', 'Please select a row to delete.'));
      return;
    }

    const ids = selectedList.map(r => r.id).filter(Boolean);
    this.confirmationService.confirm({
      message: this.t('dialogs.confirmDeleteBalanceVehicleHire', 'Are you sure you want to delete this record?'),
      accept: () => {
        this.service.deleteBalanceVehicleHire(ids).pipe(takeUntil(this.destroy$)).subscribe({
          next: () => {
            this.utilityService.showSuccess(this.t('dialogs.deleteSuccess', 'Record deleted successfully.'));
            this.loadData();
          },
          error: () => {
            this.utilityService.showError(this.t('errorMessages.deleteFailed', 'Failed to delete record.'));
          }
        });
      }
    });
  }
}
