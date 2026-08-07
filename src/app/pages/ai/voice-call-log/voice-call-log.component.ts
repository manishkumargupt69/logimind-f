import { Component, ViewEncapsulation, inject, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '@/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { DialogModule } from 'primeng/dialog';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject, takeUntil } from 'rxjs';
import { TranslationService } from '@/core/i18n/translation.service';
import { AiService } from '../ai.service';

@Component({
  selector: 'app-voice-call-log',
  standalone: true,
  providers: [ConfirmationService],
  imports: [
    CommonModule,
    FormsModule,
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    TextareaModule,
    ButtonModule
  ],
  templateUrl: './voice-call-log.component.html',
  styleUrl: './voice-call-log.component.scss'
})
export class VoiceCallLogComponent implements OnInit, OnDestroy {
  private aiService = inject(AiService);
  private roleManagementService = inject(RoleManagementService);
  private utilityService = inject(UtilityService);
  private translationService = inject(TranslationService);
  private destroy$ = new Subject<void>();

  showFeedbackDialog = false;
  feedbackText = '';
  selectedCallNumber = '';
  submittingFeedback = false;
  selectedRow: any = null;

  get isSingleRowSelected(): boolean {
    if (!this.selectedRow) return false;
    if (Array.isArray(this.selectedRow)) return this.selectedRow.length === 1;
    return true;
  }

  onSelectionChange(selected: any): void {
    this.selectedRow = selected;
  }

  rowData: any[] = [];
  totalItems: number = 0;
  showView = false;
  moduleName = '';
  componentName = '';
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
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
    return this.aiService.getVoiceLogs(finalPayload);
  };

  buildPayload(extra = {}) {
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

  t(key: string, fallback: string): string {
    return this.translationService.translate(key, fallback);
  }

  openFeedbackModal(selectedRow: any): void {
    const selected = Array.isArray(selectedRow) ? selectedRow[0] : selectedRow;
    if (!selected) {
      this.utilityService.showError(this.t('errorMessages.selectRow', 'Please select a row first.'));
      return;
    }
    this.selectedCallNumber = selected.callNumber || selected.call_number || selected.callNo || selected.id || '';
    this.feedbackText = selected.feedback || selected.feedbackText || selected.remarks || '';
    this.showFeedbackDialog = true;
  }

  closeFeedbackModal(): void {
    this.showFeedbackDialog = false;
    this.feedbackText = '';
    this.selectedCallNumber = '';
    this.submittingFeedback = false;
  }

  submitFeedback(): void {
    if (!this.selectedCallNumber) {
      this.utilityService.showError(this.t('errorMessages.callNumberMissing', 'Call number is missing.'));
      return;
    }

    if (!this.feedbackText || !this.feedbackText.trim()) {
      this.utilityService.showError(this.t('errorMessages.feedbackRequired', 'Please enter feedback.'));
      return;
    }

    this.submittingFeedback = true;
    const payload = {
      feedback: this.feedbackText.trim()
    };

    this.aiService.updateVoiceCallLogFeedback(this.selectedCallNumber, payload).subscribe({
      next: (res: any) => {
        this.submittingFeedback = false;
        this.utilityService.showSuccess(res?.message || this.t('info.feedbackUpdated', 'Feedback updated successfully'));
        this.closeFeedbackModal();
        this.getData(this.lastPayload);
      },
      error: (err: any) => {
        this.submittingFeedback = false;
        this.utilityService.showError(err?.error?.message || err?.message || this.t('errorMessages.feedbackFailed', 'Failed to update feedback'));
      }
    });
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
  }

  getData(payload: any) {
    this.aiService.getVoiceLogs(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
