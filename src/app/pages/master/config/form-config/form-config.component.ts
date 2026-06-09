import { TranslationService } from '@/core/i18n/translation.service';
import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import type { ColDef } from 'ag-grid-community';
import { Subject, takeUntil } from 'rxjs';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { FormConfigService } from './form-config.service';
import { DynamicFormConfig, FormConfigSearchResponse } from './form-config.model';
import { FormConfigRenderComponent } from './form-config-render.component';

@Component({
  selector: 'app-form-config',
  standalone: true,
  providers: [ConfirmationService, UiLabelPipe],
  imports: [CommonModule, MasterListComponent, ConfirmDialogModule, DialogModule, FormConfigRenderComponent],
  templateUrl: './form-config.component.html',
  styleUrl: './form-config.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class FormConfigComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly formConfigService = inject(FormConfigService);
  private readonly roleManagementService = inject(RoleManagementService);
  private readonly utilityService = inject(UtilityService);
  private readonly translationService = inject(TranslationService);
  private readonly destroy$ = new Subject<void>();

  rowData: DynamicFormConfig[] = [];
  totalItems = 0;
  lastPayload = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '', filters: undefined as object | undefined };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showFormPreview = false;
  showPreviewDialog = false;
  previewConfig: DynamicFormConfig | null = null;
  moduleName = '';
  componentName = '';
  lastSelectedRows: DynamicFormConfig[] = [];

  columnDefs: ColDef[] = [];

  defaultColDef: ColDef = {
    resizable: true,
    editable: false,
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

  exportFn = (payload: object) => this.formConfigService.search(this.buildPayload(payload));

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || 'Master';
        this.componentName = sessionStorage.getItem('currentComponent') || 'Inspection';
      }
      this.setToolbarPermissions();
    });

    this.getData();
  }

  buildPayload(extra: object = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { title: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      include:{
        module:true,
        subModule:true,
        component:true,
      },
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra
    };
  }

  onTablePayload(payload: Partial<typeof this.lastPayload>): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData();
  }

  onSelectionChange(row: DynamicFormConfig | DynamicFormConfig[] | null): void {
    this.lastSelectedRows = Array.isArray(row) ? row : row ? [row] : [];
  }

  addData(): void {
    this.router.navigate(['/master/config/inspection/form'], {
      info: { initialValue: {}, returnUrl: this.router.url }
    });
  }

  editData(row: DynamicFormConfig | DynamicFormConfig[] | null): void {
    const selected = this.getSingleRow(row);
    if (!selected) {
      this.utilityService.showWarn(
        this.translationService.translate('errorMessages.selectRowToEdit', 'Please select a row to edit.')
      );
      return;
    }

    this.router.navigate(['/master/config/inspection/form'], {
      info: { initialValue: selected, returnUrl: this.router.url }
    });
  }

  viewData(row: DynamicFormConfig | DynamicFormConfig[] | null): void {
    const selected = this.getSingleRow(row);
    if (!selected) {
      this.getData();
      return;
    }

    this.router.navigate(['/master/config/inspection/form'], {
      info: { initialValue: selected, viewOnly: true, returnUrl: this.router.url }
    });
  }

  confirmDelete(items: string[] | string | DynamicFormConfig[] | DynamicFormConfig): void {
    const idArray = Array.isArray(items)
      ? items.map((item) => typeof item === 'string' ? item : item?.id).filter((id): id is string => !!id)
      : typeof items === 'string'
        ? [items]
        : items?.id
          ? [items.id]
          : [];

    if (!idArray.length) {
      this.utilityService.showWarn(
        this.translationService.translate('errorMessages.selectRowToDelete', 'Please select at least one row to delete.')
      );
      return;
    }

    this.confirmationService.confirm({
      message: this.translationService.translate('dialogs.deleteConfirmationMessage', 'Are you sure you want to delete this form configuration?'),
      header: this.translationService.translate('dialogs.deleteConfirmation', 'Delete Confirmation'),
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.formConfigService.delete(idArray).pipe(takeUntil(this.destroy$)).subscribe({
          next: () => {
            this.utilityService.showSuccess(
              this.translationService.translate('messages.deletedSuccessfully', 'Deleted successfully')
            );
            this.getData();
          },
          error: (error) => {
            this.utilityService.showError(error?.error?.message || error?.message);
          }
        });
      }
    });
  }

  openRenderLink(row?: DynamicFormConfig): void {
    const id = row?.id || row?.formId;
    if (!id) {
      return;
    }
    this.router.navigate(['/master/config/form-config/render', id]);
  }

  openFormPreview(row?: DynamicFormConfig | DynamicFormConfig[] | null | void): void {
    const selected = this.getSingleRow((row as DynamicFormConfig | DynamicFormConfig[] | null) ?? this.lastSelectedRows);
    const id = selected?.id || selected?.formId;
    if (!id) {
      this.utilityService.showWarn(
        this.translationService.translate('errorMessages.selectRowToView', 'Please select a row to view.')
      );
      return;
    }
    this.previewConfig = selected;
    this.showPreviewDialog = true;
  }

  closeFormPreview(): void {
    this.showPreviewDialog = false;
    this.previewConfig = null;
  }

  private setToolbarPermissions(): void {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read') || !permissions.length;
    this.showAdd = permissions.includes('write') || !permissions.length;
    this.showEdit = permissions.includes('write') || !permissions.length;
    this.showDelete = permissions.includes('delete') || !permissions.length;
    this.showFormPreview = permissions.includes('read') || !permissions.length;
  }

  private getData(): void {
    this.formConfigService.search(this.buildPayload()).pipe(takeUntil(this.destroy$)).subscribe({
      next: (response: FormConfigSearchResponse) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: (error) => {
        this.utilityService.showError(error?.error?.message || error?.message);
      }
    });
  }

  private getSingleRow(row: DynamicFormConfig | DynamicFormConfig[] | null): DynamicFormConfig | null {
    return Array.isArray(row) ? row[0] ?? null : row ?? null;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}


