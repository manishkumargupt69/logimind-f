import { Component, OnInit, OnDestroy, inject, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';

import { MasterListComponent } from '@/shared/master-list.component';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { AdvanceVehicleHireService } from '../advance-vehicle-hire.service';

@Component({
  selector: 'app-advance-vehicle-hire-list',
  standalone: true,
  imports: [CommonModule, MasterListComponent, ConfirmDialogModule, ButtonModule, TooltipModule],
  providers: [ConfirmationService],
  templateUrl: './advance-vehicle-hire-list.component.html',
  styleUrl: './advance-vehicle-hire-list.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class AdvanceVehicleHireListComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private service = inject(AdvanceVehicleHireService);
  private utilityService = inject(UtilityService);
  private confirmationService = inject(ConfirmationService);
  private roleManagementService = inject(RoleManagementService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private destroy$ = new Subject<void>();

  readonly tableKey = 'ADVANCE-VEHICLE-HIRE';

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = {
    filters: {},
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
  canShowDeleteFallback = true;

  moduleName = 'FleetOperations';
  componentName = 'AdvanceVehicleHire';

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
    return this.service.getAdvanceVehicleHireList(this.buildPayload(payload));
  };

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(params => {
      if (params['moduleName']) this.moduleName = params['moduleName'];
      if (params['componentName']) this.componentName = params['componentName'];
      this.checkPermissions();
    });
    this.roleManagementService.accessControl$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.checkPermissions());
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
      this.canShowDeleteFallback = perms.includes('delete') || perms.includes('write');
    } else {
      this.showView = true;
      this.showAdd = true;
      this.showEdit = true;
      this.showDelete = true;
      this.canShowDeleteFallback = true;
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

    return {
      filters: extraFilters !== undefined ? extraFilters : (this.lastPayload.filters || {}),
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
    this.service.getAdvanceVehicleHireList(this.buildPayload())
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
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.loadData();
  }

  onSelectionChange(rows: unknown): void {
    this.selectedRows = Array.isArray(rows) ? rows : (rows ? [rows] : []);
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

  confirmDelete(row: unknown): void {
    const selectedList = Array.isArray(row) ? row : (row ? [row] : this.selectedRows);
    const ids = Array.from(
      new Set(
        selectedList
          .map((entry: unknown) => {
            if (typeof entry === 'string') return entry;
            if (entry && typeof entry === 'object' && 'id' in entry) {
              return String((entry as { id?: unknown }).id || '');
            }
            return '';
          })
          .filter((id) => id.trim().length > 0)
      )
    );

    if (ids.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectAtLeastOneRecordToDelete', 'Please select at least one record to delete.')
      );
      return;
    }

    this.confirmationService.confirm({
      header: this.t('dialogs.deleteConfirmation', 'Delete Confirmation'),
      icon: 'pi pi-exclamation-triangle',
      message: this.t('dialogs.confirmDeleteAdvanceVehicleHire', 'Are you sure you want to delete this record?'),
      accept: () => {
        this.service.deleteAdvanceVehicleHire(ids).pipe(takeUntil(this.destroy$)).subscribe({
          next: (res: any) => {
            if (res?.status === 'error') {
              const serverError =
                (Array.isArray(res?.message) ? res.message.join(', ') : res?.message) ||
                this.t('errorMessages.failedToDeleteRecord', 'Failed to delete record.');
              this.utilityService.showError(serverError);
              return;
            }
            this.selectedRows = [];
            const serverSuccess =
              (typeof res?.message === 'string' && res.message.trim())
                ? res.message.trim()
                : this.t('common.deletedSuccessfully', 'Deleted successfully');
            this.utilityService.showSuccess(serverSuccess);
            this.loadData();
          },
          error: (err: any) => {
            const serverError =
              (Array.isArray(err?.error?.message) ? err.error.message.join(', ') : err?.error?.message) ||
              err?.message ||
              this.t('errorMessages.failedToDeleteRecord', 'Failed to delete record.');
            this.utilityService.showError(serverError);
          }
        });
      }
    });
  }
}
