import { Component, OnDestroy, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import type { ColDef } from 'ag-grid-community';

import { MasterListComponent } from '@/shared/master-list.component';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import {
  CycleCountDetailRecord,
  CycleCountListRecord,
  CycleCountListRequest,
  InventoryService
} from '../inventory.service';

@Component({
  selector: 'app-cycle-count',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './cycle-count.component.html',
  styleUrl: './cycle-count.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class CycleCountComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly inventoryService = inject(InventoryService);
  private readonly roleManagementService = inject(RoleManagementService);
  private readonly utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private readonly destroy$ = new Subject<void>();

  readonly tableKey = 'CYCLE-COUNT';
  rowData: CycleCountListRecord[] = [];
  totalItems = 0;
  lastPayload: CycleCountListRequest = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;

  moduleName = '';
  componentName = '';

  columnDefs: ColDef[] = [
    { field: 'countNumber', headerName: this.t('label.countNumber', 'Count No.') },
    { field: 'countDate', headerName: this.t('label.countDate', 'Count Date') },
    { field: 'locationName', headerName: this.t('label.location', 'Location') },
    { field: 'storeName', headerName: this.t('label.store', 'Store') },
    { field: 'countType', headerName: this.t('label.countType', 'Count Type') },
    { field: 'status', headerName: this.t('label.status', 'Status') },
    { field: 'totalItems', headerName: this.t('label.totalItems', 'Total Items') },
    { field: 'matchedItems', headerName: this.t('label.matchedItems', 'Matched Items') },
    { field: 'discrepantItems', headerName: this.t('label.discrepantItems', 'Discrepant Items') },
    { field: 'totalVarianceQty', headerName: this.t('label.totalVarianceQty', 'Total Variance Qty') },
    { field: 'remarks', headerName: this.t('label.remarks', 'Remarks') },
    { field: 'createdBy', headerName: this.t('label.createdBy', 'Created By') },
    { field: 'createdAt', headerName: this.t('label.createdAt', 'Created At') }
  ];

  defaultColDef = {
    resizable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150
  };

  gridOptions = {
    rowSelection: {
      mode: 'singleRow'
    }
  };

  exportFn = (payload: Partial<CycleCountListRequest>) => {
    const finalPayload = this.buildPayload(payload);
    return this.inventoryService.getCycleCountList(finalPayload);
  };

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
      this.setToolbarPermissions();
    });

    this.getData(this.lastPayload);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  buildPayload(extra: Partial<CycleCountListRequest> = {}): CycleCountListRequest {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra
    };
  }

  onTablePayload(payload: Partial<CycleCountListRequest>): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions(): void {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read') || permissions.length === 0;
    this.showAdd = permissions.includes('write') || permissions.length === 0;
    this.showEdit = permissions.includes('write') || permissions.length === 0;
    this.showDelete = false;
  }

  getData(payload: Partial<CycleCountListRequest> = {}): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.inventoryService
      .getCycleCountList(this.buildPayload())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const rows = response?.data?.value ?? response?.data?.data ?? [];
          this.rowData = Array.isArray(rows) ? rows : [];
          this.totalItems =
            response?.data?.totalRecords ??
            response?.data?.total ??
            response?.data?.count ??
            this.rowData.length;
        },
        error: () => {
          this.rowData = [];
          this.totalItems = 0;
        }
      });
  }

  addData(): void {
    this.router.navigate(['/masterData/inventory/cycle-count/cycle-count-form'], {
      info: {
        master: 'cycle-count',
        initialValue: {},
        returnUrl: this.router.url,
        viewOnly: false
      }
    });
  }

  editData(row: CycleCountListRecord | CycleCountListRecord[] | null | undefined): void {
    const selected = Array.isArray(row) ? row[0] : row;
    if (!selected?.id) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToEdit', 'Please select a row to edit.'));
      return;
    }

    if (this.isSubmittedRecord(selected)) {
      this.utilityService.showWarn(
        this.t(
          'errorMessages.cannotEditAlreadySubmitted',
          "You can't edit this form because it has already been submitted."
        )
      );
      return;
    }

    this.openDetailForm(selected, false);
  }

  viewData(row: CycleCountListRecord | CycleCountListRecord[] | null | undefined): void {
    if (!row) {
      this.getData(this.lastPayload);
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    if (!selected?.id) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToView', 'Please select a row to view.'));
      return;
    }

    this.openDetailForm(selected, true);
  }

  private isSubmittedRecord(record: CycleCountListRecord): boolean {
    if ((record as { submit?: boolean }).submit === true) {
      return true;
    }
    const status =
      typeof record.status === 'string'
        ? record.status
        : record.status?.codeValue || record.status?.nameCode || '';
    return status.trim().toLowerCase() === 'submitted';
  }

  private openDetailForm(selected: CycleCountListRecord, viewOnly: boolean): void {
    this.router.navigate(['/masterData/inventory/cycle-count/cycle-count-form'], {
      info: {
        master: 'cycle-count',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly
      }
    });
  }
}
