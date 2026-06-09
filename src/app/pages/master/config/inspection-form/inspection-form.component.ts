import { TranslationService } from '@/core/i18n/translation.service';
import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import type { ColDef } from 'ag-grid-community';
import { Subject, takeUntil } from 'rxjs';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { InspectionFormResponseItem, InspectionFormSearchResponse } from './inspection-form.model';
import { InspectionFormService } from './inspection-form.service';
import { DynamicFormConfig } from '../form-config/form-config.model';
import { FormConfigRenderComponent } from '../form-config/form-config-render.component';

@Component({
  selector: 'app-inspection-form',
  standalone: true,
  providers: [ConfirmationService, UiLabelPipe],
  imports: [CommonModule, MasterListComponent, ConfirmDialogModule, DialogModule, FormConfigRenderComponent],
  templateUrl: './inspection-form.component.html',
  styleUrl: './inspection-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class InspectionFormComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly inspectionFormService = inject(InspectionFormService);
  private readonly roleManagementService = inject(RoleManagementService);
  private readonly utilityService = inject(UtilityService);
  private readonly translationService = inject(TranslationService);
  private readonly destroy$ = new Subject<void>();

  rowData: InspectionFormResponseItem[] = [];
  totalItems = 0;
  lastPayload = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '', filters: undefined as object | undefined };
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  showViewDialog = false;
  selectedInspection: InspectionFormResponseItem | null = null;
  selectedFormConfig: DynamicFormConfig | null = null;
  selectedInitialAnswers: Record<string, string | string[] | Date | null> | null = null;
  lastSelectedRows: InspectionFormResponseItem[] = [];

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

  exportFn = (payload: object) => this.inspectionFormService.search(this.buildPayload(payload));

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || 'Master';
        this.componentName = sessionStorage.getItem('currentComponent') || 'Inspection Form';
      }
      this.setToolbarPermissions();
    });

    this.getData();
  }

  buildPayload(extra: object = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { documentId: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      include:{inspectionFormConfig:{select:{heading:true,title:true, module:{select:{componentName:true}},subModule:{select:{componentName:true}},component:{select:{componentName:true}}}}},
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra
    };
  }

  onTablePayload(payload: Partial<typeof this.lastPayload>): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData();
  }

  onSelectionChange(row: InspectionFormResponseItem | InspectionFormResponseItem[] | null): void {
    this.lastSelectedRows = Array.isArray(row) ? row : row ? [row] : [];
  }

  viewData(row: InspectionFormResponseItem | InspectionFormResponseItem[] | null): void {
    const selected = this.getSingleRow(row);
    if (!selected) {
      this.getData();
      return;
    }

    this.selectedInspection = selected;
    this.selectedFormConfig = this.mapRenderConfig(selected);
    this.selectedInitialAnswers = this.mapInitialAnswers(selected);

    if (!this.selectedFormConfig) {
      this.utilityService.showWarn('Inspection response data is not available for view.');
      return;
    }

    this.showViewDialog = true;
  }

  closeViewDialog(): void {
    this.showViewDialog = false;
    this.selectedInspection = null;
    this.selectedFormConfig = null;
    this.selectedInitialAnswers = null;
  }

  confirmDelete(items: string[] | string | InspectionFormResponseItem[] | InspectionFormResponseItem): void {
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
      message: this.translationService.translate('dialogs.deleteConfirmationMessage', 'Are you sure you want to delete this inspection form response?'),
      header: this.translationService.translate('dialogs.deleteConfirmation', 'Delete Confirmation'),
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.inspectionFormService.delete(idArray).pipe(takeUntil(this.destroy$)).subscribe({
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

  private setToolbarPermissions(): void {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read') || !permissions.length;
    this.showDelete = permissions.includes('delete') || !permissions.length;
  }

  private getData(): void {
    this.inspectionFormService.search(this.buildPayload()).pipe(takeUntil(this.destroy$)).subscribe({
      next: (response: InspectionFormSearchResponse) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: (error) => {
        this.utilityService.showError(error?.error?.message || error?.message);
      }
    });
  }

  private getSingleRow(row: InspectionFormResponseItem | InspectionFormResponseItem[] | null): InspectionFormResponseItem | null {
    return Array.isArray(row) ? row[0] ?? null : row ?? null;
  }

  private mapInitialAnswers(detail: InspectionFormResponseItem): Record<string, string | string[] | Date | null> {
    const answers: Record<string, string | string[] | Date | null> = {};

    if (detail?.inspectionDate) {
      answers['inspectionDate'] = detail.inspectionDate;
    }

    (detail.responses || []).forEach((section) => {
      (section.questions || []).forEach((question) => {
        const controlName = `question_${question.questionId}`;
        const answer = question.answer;
        if (Array.isArray(answer)) {
          answers[controlName] = answer;
        } else {
          answers[controlName] = answer as string | null;
        }
      });
    });

    return answers;
  }

  private mapRenderConfig(detail: InspectionFormResponseItem): DynamicFormConfig | null {
    if (!detail?.responses?.length) {
      return null;
    }

    return {
      id: detail.inspectionFormConfigId,
      formId: detail.inspectionFormConfigId,
      heading: detail.inspectionFormConfig.heading || '',
      title: detail.inspectionFormConfig.title || '',
      moduleId: '',
      subModuleId: '',
      componentId: '',
      inspectionDate: !!detail.inspectionDate,
      sections: detail.responses.map((section, sectionIndex) => ({
        id: section.sectionId || sectionIndex + 1,
        title: section.sectionTitle,
        questions: (section.questions || []).map((question, questionIndex) => ({
          id: question.questionId || questionIndex + 1,
          question: question.question,
          fieldType: (question.fieldType as 'text' | 'textarea' | 'radio' | 'checkbox') || 'text',
          mandatory: !!question.mandatory,
          photoRequired: !!question.photoRequired,
          options: Array.isArray(question.answer)
            ? question.answer.map((option) => String(option))
            : typeof question.answer === 'string' && question.answer
              ? [question.answer]
              : []
        }))
      }))
    };
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}


