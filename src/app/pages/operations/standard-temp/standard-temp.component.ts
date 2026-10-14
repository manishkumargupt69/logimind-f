import { Component, ChangeDetectionStrategy, ChangeDetectorRef, inject, OnInit, OnDestroy, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import type { ColDef } from 'ag-grid-community';
import { MasterListComponent } from '@/shared/master-list.component';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { StandardTempService } from './standard-temp.service';

@Component({
  selector: 'app-standard-temp',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ConfirmationService],
  imports: [CommonModule, MasterListComponent, ConfirmDialogModule],
  templateUrl: './standard-temp.component.html',
  styleUrl: './standard-temp.component.scss'
})
export class StandardTempComponent implements OnInit, OnDestroy {
  private readonly standardTempService = inject(StandardTempService);
  private readonly roleManagementService = inject(RoleManagementService);
  private readonly translationService = inject(TranslationService);
  private readonly utilityService = inject(UtilityService);
  private readonly commonFunctionService = inject(CommonFunctionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly destroy$ = new Subject<void>();
  readonly t = this.translationService.translate.bind(this.translationService);

  @Output() edit = new EventEmitter<any>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };

  // Explicit configuration: only allow edit, no add/delete/view
  showAdd = false;
  showEdit = true;
  showDelete = false;
  showView = false;

  moduleName = '';
  componentName = '';

  columnDefs: ColDef[] = [];
  defaultColDef: ColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow' as const,
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.standardTempService.getStandardTempList(finalPayload);
  };

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params: any) => {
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

  setToolbarPermissions(): void {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    // Explicit constraint: Only allow edit, never add or delete
    this.showAdd = false;
    this.showDelete = false;
    this.showView = false;
    this.showEdit = permissions.length === 0 || permissions.includes('write') || permissions.includes('update');
    this.cdr.markForCheck();
  }

  buildPayload(extra: Record<string, any> = {}): Record<string, any> {
    const searchParam = this.lastPayload.search
      ? typeof this.lastPayload.search === 'string'
        ? { name: this.lastPayload.search }
        : this.lastPayload.search
      : undefined;

    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(searchParam ? { search: searchParam } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra
    };
  }

  getData(payload: any): void {
    const finalPayload = this.buildPayload(payload);
    this.standardTempService
      .getStandardTempList(finalPayload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.rowData = response?.data?.data || response?.data || [];
          this.totalItems = response?.data?.totalRecords || response?.data?.count || (Array.isArray(response?.data) ? response.data.length : 0);
          this.cdr.markForCheck();
        },
        error: () => {
          this.rowData = [];
          this.totalItems = 0;
          this.cdr.markForCheck();
        }
      });
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  async editData(row: any): Promise<void> {
    if (!row) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectRowToEdit', 'Please select a row to edit.')
      );
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    if (selected?.clientId && !this.commonFunctionService.canEditByClientId(selected.clientId)) {
      this.utilityService.showWarn(
        this.t('errorMessages.notAllowedToEdit', 'You are not allowed to edit this record.')
      );
      return;
    }

    this.edit.emit(selected);

    this.router.navigate(['/operations/standard-temp', selected?.id], {
      info: {
        master: 'standardTemp',
        id: selected?.id,
        initialValue: selected,
        returnUrl: this.router.url
      },
      state: {
        recordData: selected
      }
    }).catch(() => {
      // Safe fallback if route is not registered yet
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
