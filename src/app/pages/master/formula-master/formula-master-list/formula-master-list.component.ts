import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { Subject } from 'rxjs';
import { MasterListComponent } from '@/shared/master-list.component';
import { FormulaMasterService } from '../formula-master.service';
import { UtilityService } from '@/layout/service/utility.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';

@Component({
  selector: 'app-formula-master-list',
  standalone: true,
  providers: [ConfirmationService],
  imports: [CommonModule, MasterListComponent, ConfirmDialogModule],
  template: `
  <app-master-list
    [tableKey]="'FORMULA-MASTER'"
    [rowData]="rowData"
    [columnDefs]="columnDefs"
    [defaultColDef]="defaultColDef"
    [gridOptions]="gridOptions"
    [totalItems]="totalItems"
    [page]="lastPayload.page"
    [limit]="lastPayload.limit"
    (add)="addData()"
    (edit)="editData($event)"
    (delete)="confirmDelete($event)"
    (view)="viewData($event)"
    [showActionToolbar]="true"
    [showGlobalSearch]="true"
    [showExportButtons]="false"
    [showPagination]="true"
    (payloadChange)="onTablePayload($event)"
    [showAdd]="showAdd"
    [showEdit]="false && showEdit"
    [showDelete]="showDelete"
    [showView]="false && showView"
    [moduleName]="moduleName"
    [componentName]="componentName">
  </app-master-list>
  <p-confirmDialog></p-confirmDialog>
  `
})
export class FormulaMasterListComponent implements OnDestroy {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly formulaService = inject(FormulaMasterService);
  private readonly utilityService = inject(UtilityService);
  private readonly commonFunctionService = inject(CommonFunctionService);

  private readonly destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '', include:{documentType : { select: { codeValue:true }}} };

  showAdd = true;
  showEdit = true;
  showDelete = true;
  showView = true;
  moduleName = '';
  componentName = '';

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
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  ngOnInit(): void {
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }

      if (this.moduleName && this.componentName) {
        const perms = this.commonFunctionService.setToolbarPermissions(this.moduleName, this.componentName);
        this.showAdd = perms.showAdd;
        this.showEdit = perms.showEdit;
        this.showDelete = perms.showDelete;
        this.showView = perms.showView;
      }
    });

    this.getData(this.lastPayload);
  }

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { documentTypeLabel: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra
    };
  }

  getData(payload: any) {
    this.formulaService.list(this.buildPayload(payload)).subscribe({
      next: (res) => {
        this.rowData = res.rows || [];
        this.totalItems = res.total || 0;
      },
      error: () => {
        this.rowData = [];
        this.totalItems = 0;
      }
    });
  }

  onTablePayload(payload: any) {
    this.lastPayload = payload;
    this.getData(payload);
  }

  addData() {
    this.router.navigate(['/master/formula-master/new']);
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.showWarn('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/formula-master', selected.id]);
  }

  viewData(row: any) {
    if (!row) {
      this.utilityService.showWarn('Please select a row to view.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/formula-master', selected.id], { state: { viewOnly: true } });
  }

  confirmDelete(items: any[] | any | string) {
    const idArray = Array.isArray(items)
      ? items.map((item: any) => item?.id ?? item).filter(Boolean)
      : typeof items === 'string'
        ? [items]
        : items?.id
          ? [items.id]
          : [];

    if (!idArray.length) {
      this.utilityService.showWarn('Please select at least one record to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this record?',
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.formulaService.delete(idArray).subscribe({
          next: (res: any) => {
            this.utilityService.showSuccess(res?.message || 'Deleted successfully.');
            this.getData(this.lastPayload);
          },
          error: (err: any) => {
            this.utilityService.showError(err?.error?.message || 'Delete failed.');
          }
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
