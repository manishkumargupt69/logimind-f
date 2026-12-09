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
  private readonly defaultFilters = {
    status: { codeValue: 'Approved' },
    balanceAmount: {
      gt: 0
    }
  };

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = {
    filters: { ...this.defaultFilters },
    page: 1,
    limit: 25,
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    include: {
      trip: true,
      status: true,
      charges: true,
      deductions: true
    }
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

  exportFn = (payload: Record<string, unknown> = {}) => {
    return this.service.getBalanceVehicleHireList(this.buildPayload(payload));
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

  private formatSearchPayload(search: unknown): { name: string } | undefined {
    if (!search) {
      return undefined;
    }
    const rawValue = typeof search === 'object' && search !== null && 'name' in search
      ? (search as { name?: unknown }).name
      : search;
    const text = typeof rawValue === 'string'
      ? rawValue.trim()
      : (rawValue !== undefined && rawValue !== null ? String(rawValue).trim() : '');
    return text ? { name: text } : undefined;
  }

  private buildPayload(extra: Record<string, unknown> = {}): Record<string, unknown> {
    const { search: extraSearch, filters: extraFilters, ...restExtra } = extra || {};
    const searchObj = this.formatSearchPayload(extraSearch !== undefined ? extraSearch : this.lastPayload.search);
    const mergedFilters = {
      ...this.defaultFilters,
      ...(this.lastPayload.filters || {}),
      ...(typeof extraFilters === 'object' && extraFilters !== null ? extraFilters : {})
    };

    return {
      filters: mergedFilters,
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(searchObj ? { search: searchObj } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      include: this.lastPayload.include,
      ...restExtra
    };
  }

  loadData(): void {
    this.service.getBalanceVehicleHireList(this.buildPayload())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const list = Array.isArray(res?.data?.data)
            ? res.data.data
            : (Array.isArray(res?.data) ? res.data : []);
          this.rowData = list;
          this.totalItems = res?.data?.totalRecords ?? res?.data?.total ?? list.length ?? 0;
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
        ...this.defaultFilters,
        ...(payload?.filters || {})
      }
    };
    this.loadData();
  }

  onSelectionChange(rows: unknown): void {
    this.selectedRows = Array.isArray(rows) ? rows : (rows ? [rows] : []);
  }

  addData(): void {
    if (this.selectedRows.length > 1) {
      this.utilityService.showWarn(this.t('errorMessages.selectOneRow', 'Please select one row.'));
      return;
    }

    const selected = this.selectedRows.length === 1 ? this.selectedRows[0] : null;
    if (selected) {
      const tripId = selected.tripId || selected.trip?.id || '';
      this.router.navigate(['form'], {
        relativeTo: this.route,
        queryParams: {
          mode: 'add',
          ...(selected.id ? { id: selected.id } : {}),
          ...(tripId ? { tripId } : {}),
          lockTrip: 'true',
          moduleName: this.moduleName,
          componentName: this.componentName,
          returnUrl: this.router.url
        },
        state: { row: selected, lockTrip: true }
      });
      return;
    }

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
        tripId: selected.tripId || selected.trip?.id || '',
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
        tripId: selected.tripId || selected.trip?.id || '',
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
          next: (res: any) => {
            if (res?.status === 'error') {
              const serverError =
                (Array.isArray(res?.message) ? res.message.join(', ') : res?.message) ||
                this.t('errorMessages.deleteFailed', 'Failed to delete record.');
              this.utilityService.showError(serverError);
              return;
            }
            this.selectedRows = [];
            const serverSuccess =
              (typeof res?.message === 'string' && res.message.trim())
                ? res.message.trim()
                : this.t('dialogs.deleteSuccess', 'Record deleted successfully.');
            this.utilityService.showSuccess(serverSuccess);
            this.loadData();
          },
          error: (err: any) => {
            const serverError =
              (Array.isArray(err?.error?.message) ? err.error.message.join(', ') : err?.error?.message) ||
              err?.message ||
              this.t('errorMessages.deleteFailed', 'Failed to delete record.');
            this.utilityService.showError(serverError);
          }
        });
      }
    });
  }
}
