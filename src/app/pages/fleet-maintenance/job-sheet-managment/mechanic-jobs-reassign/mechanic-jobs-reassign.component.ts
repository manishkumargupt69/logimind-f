import { CommonModule, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { TooltipModule } from 'primeng/tooltip';
import { MASTER_MECHANIC } from '@/apiEndPoint';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import {
  SortableFilterColumn,
  SortableFilterTableComponent
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import {
  BackendMechanicTask,
  BulkReassignMechanicPayload,
  GetMechanicTasksPayload,
  MechanicJobsReassignService
} from './mechanic-jobs-reassign.service';

export interface MechanicTaskRow {
  id: string; // assignmentId
  assignmentId: string;
  jobSheetId: string;
  jobSheetNumber: string;
  vehicleNumber: string;
  vehicleInDate?: string;
  jobSheetDate?: string;
  jobSheetStatus?: string;
  branchName: string;
  locationName: string;
  workItemId: string;
  workItemName: string;
  workItemCode: string;
  workSubGroupId?: string;
  workSubGroupName?: string | null;
  preventiveMaintenanceId?: string;
  workStatus: string;
  assignmentStatus: string;
  startDate?: string | null;
  holdDate?: string | null;
  assignedAt?: string | null;
  isReassignable: boolean;
  selected?: boolean;
  raw?: BackendMechanicTask;
}

@Component({
  selector: 'app-mechanic-jobs-reassign',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    CheckboxModule,
    TagModule,
    TooltipModule,
    ConfirmDialogModule,
    LazyDropdownComponent,
    SortableFilterTableComponent
  ],
  providers: [ConfirmationService, DatePipe],
  templateUrl: './mechanic-jobs-reassign.component.html',
  styleUrl: './mechanic-jobs-reassign.component.scss'
})
export class MechanicJobsReassignComponent implements OnInit {
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);
  private reassignService = inject(MechanicJobsReassignService);
  private utilityService = inject(UtilityService);
  private confirmationService = inject(ConfirmationService);
  private datePipe = inject(DatePipe);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  readonly MASTER_MECHANIC = MASTER_MECHANIC;

  reassignForm!: FormGroup;

  // Mechanic dropdown configuration
  readonly mechanicDropdownPayload = {
    sortOrder: 'asc',
    sortBy: 'name',
    limit: 10,
    filters: {
      isActive: true
    },
    select: {
      name: true,
      id: true
    },
    page: 1
  };

  selectedSourceMechanicData: any = null;
  selectedTargetMechanicData: any = null;

  // Tasks state
  availableTasks: MechanicTaskRow[] = [];
  selectedAvailableTasks: MechanicTaskRow[] = [];
  transferList: MechanicTaskRow[] = [];

  isLoadingTasks = false;
  isTransferring = false;
  hasSearched = false;
  layoutMode: 'side' | 'list' = 'side';

  // Table columns
  sourceColumns: SortableFilterColumn[] = [];
  transferColumns: SortableFilterColumn[] = [];

  ngOnInit(): void {
    this.initForm();
    this.initColumns();
  }

  private initForm(): void {
    this.reassignForm = this.fb.group({
      sourceMechanicId: ['', Validators.required],
      targetMechanicId: [''],
      remarks: [''],
      filterInput: ['']
    });
  }

  private initColumns(): void {
    this.sourceColumns = [
      {
        key: 'select',
        type: 'checkbox',
        showHeaderCheckbox: true,
        header: '',
        width: '38px',
        minWidth: '38px',
        maxWidth: '44px',
        align: 'center',
        sortable: false,
        filterable: false
      },
      {
        key: 'jobSheetNumber',
        header: this.t('label.jobSheetNumber', 'Job Sheet No'),
        width: '125px',
        minWidth: '105px',
        sortable: true,
        filterable: true,
        wrap: false
      },
      {
        key: 'vehicleNumber',
        header: this.t('label.vehicleNumber', 'Vehicle No'),
        width: '110px',
        minWidth: '95px',
        sortable: true,
        filterable: true,
        wrap: false
      },
      {
        key: 'workItemName',
        header: this.t('label.workItem', 'Work Item'),
        width: '180px',
        minWidth: '140px',
        sortable: true,
        filterable: true,
        wrap: true
      },
      {
        key: 'branchName',
        header: this.t('label.branch', 'Branch'),
        width: '105px',
        minWidth: '90px',
        sortable: true,
        filterable: true,
        wrap: false
      },
      {
        key: 'assignmentStatus',
        header: this.t('label.assignmentStatus', 'Status'),
        width: '95px',
        minWidth: '85px',
        align: 'center',
        sortable: true,
        filterable: true,
        wrap: false
      },
      {
        key: 'jobSheetStatus',
        header: this.t('label.jobSheetStatus', 'Job Sheet Status'),
        width: '115px',
        minWidth: '95px',
        align: 'center',
        sortable: true,
        filterable: true,
        wrap: false
      },
      {
        key: 'assignedAt',
        header: this.t('label.assignedAt', 'Assigned At'),
        width: '150px',
        minWidth: '130px',
        sortable: true,
        filterable: true,
        wrap: false,
        getValue: (r: any) => this.formatDate(r.assignedAt)
      },
      {
        key: 'action',
        header: this.t('label.action', 'Action'),
        width: '50px',
        minWidth: '45px',
        maxWidth: '55px',
        align: 'center',
        sortable: false,
        filterable: false
      }
    ];

    this.transferColumns = [
      {
        key: 'action',
        header: this.t('label.action', 'Action'),
        width: '50px',
        minWidth: '45px',
        maxWidth: '55px',
        align: 'center',
        sortable: false,
        filterable: false
      },
      {
        key: 'jobSheetNumber',
        header: this.t('label.jobSheetNumber', 'Job Sheet No'),
        width: '125px',
        minWidth: '105px',
        sortable: true,
        filterable: true,
        wrap: false
      },
      {
        key: 'vehicleNumber',
        header: this.t('label.vehicleNumber', 'Vehicle No'),
        width: '110px',
        minWidth: '95px',
        sortable: true,
        filterable: true,
        wrap: false
      },
      {
        key: 'workItemName',
        header: this.t('label.workItem', 'Work Item'),
        width: '180px',
        minWidth: '140px',
        sortable: true,
        filterable: true,
        wrap: true
      },
      {
        key: 'branchName',
        header: this.t('label.branch', 'Branch'),
        width: '105px',
        minWidth: '90px',
        sortable: true,
        filterable: true,
        wrap: false
      },
      {
        key: 'assignmentStatus',
        header: this.t('label.assignmentStatus', 'Status'),
        width: '95px',
        minWidth: '85px',
        align: 'center',
        sortable: true,
        filterable: true,
        wrap: false
      },
      {
        key: 'assignedAt',
        header: this.t('label.assignedAt', 'Assigned At'),
        width: '150px',
        minWidth: '130px',
        sortable: true,
        filterable: true,
        wrap: false,
        getValue: (r: any) => this.formatDate(r.assignedAt)
      }
    ];
  }

  // Response transform for mechanic options
  mechanicResponseTransform = (res: any): any[] => {
    const data = res?.data?.data || res?.data || [];
    return data.map((item: any) => ({
      ...item,
      name: item.name || item.nameCode || 'Unknown'
    }));
  };

  // Source mechanic selection handler
  onSourceMechanicSelect(mechanic: any): void {
    this.selectedSourceMechanicData = mechanic;
    this.transferList = [];
    this.selectedAvailableTasks = [];

    const sourceId = mechanic?.id || '';
    const currentTargetId = this.reassignForm.get('targetMechanicId')?.value;
    if (sourceId && currentTargetId && sourceId === currentTargetId) {
      this.reassignForm.patchValue({ targetMechanicId: '' });
      this.selectedTargetMechanicData = null;
      this.utilityService.showWarn(
        this.t('errorMessages.sameMechanicError', 'Source and destination mechanic cannot be the same')
      );
    }

    if (sourceId) {
      this.loadMechanicTasks(sourceId);
    } else {
      this.availableTasks = [];
      this.hasSearched = false;
      this.cdr.markForCheck();
    }
  }

  // Target mechanic selection handler
  onTargetMechanicSelect(mechanic: any): void {
    const targetId = mechanic?.id || '';
    const sourceId = this.reassignForm.get('sourceMechanicId')?.value;

    if (targetId && sourceId && targetId === sourceId) {
      this.reassignForm.patchValue({ targetMechanicId: '' });
      this.selectedTargetMechanicData = null;
      this.utilityService.showError(
        this.t('errorMessages.sameMechanicError', 'Source and destination mechanic cannot be the same')
      );
      this.cdr.markForCheck();
      return;
    }

    this.selectedTargetMechanicData = mechanic;
    this.cdr.markForCheck();
  }

  // Load tasks for source mechanic
  loadMechanicTasks(mechanicIdOverride?: string): void {
    const mechanicId = mechanicIdOverride || this.reassignForm.get('sourceMechanicId')?.value;
    if (!mechanicId) {
      this.utilityService.showWarn(
        this.t('errorMessages.sourceMechanicRequired', 'Please select a mechanic whose work needs to be transferred')
      );
      return;
    }

    this.isLoadingTasks = true;
    this.hasSearched = true;
    this.cdr.markForCheck();

    const payload: GetMechanicTasksPayload = {
      mechanicId,
      search: (this.reassignForm.get('filterInput')?.value || '').trim(),
      page: 1,
      limit: 100
    };

    this.reassignService.getMechanicTasks(payload).subscribe({
      next: (res: any) => {
        this.isLoadingTasks = false;
        // Extract array from res.data.tasks, res.data.data, or res.data
        const rawList: BackendMechanicTask[] =
          res?.data?.tasks ||
          res?.data?.data ||
          (Array.isArray(res?.data) ? res.data : []);

        const currentTransferIds = new Set(this.transferList.map((t) => t.id));

        const mappedRows: MechanicTaskRow[] = rawList
          .map((item: BackendMechanicTask) => {
            const assignmentId = item.assignmentId || (item as any).id;
            return {
              id: assignmentId,
              assignmentId: assignmentId,
              jobSheetId: item.jobSheetId,
              jobSheetNumber: item.jobSheetNumber || '—',
              vehicleNumber: item.vehicleNumber || '—',
              vehicleInDate: item.vehicleInDate,
              jobSheetDate: item.jobSheetDate,
              jobSheetStatus: item.jobSheetStatus || '—',
              branchName: item.branchName || item.locationName || '—',
              locationName: item.locationName || item.branchName || '—',
              workItemId: item.workItemId,
              workItemName: item.workItemName || '—',
              workItemCode: item.workItemCode || '—',
              workSubGroupId: item.workSubGroupId,
              workSubGroupName: item.workSubGroupName || '—',
              preventiveMaintenanceId: item.preventiveMaintenanceId,
              workStatus: item.workStatus || 'Pending',
              assignmentStatus: item.assignmentStatus || 'Pending',
              startDate: item.startDate,
              holdDate: item.holdDate,
              assignedAt: item.assignedAt,
              isReassignable: item.isReassignable !== false,
              selected: false,
              raw: item
            };
          })
          .filter((row: MechanicTaskRow) => !currentTransferIds.has(row.id));

        this.availableTasks = mappedRows;
        this.selectedAvailableTasks = [];

        if (this.availableTasks.length === 0 && this.transferList.length === 0) {
          this.utilityService.showInfo(
            this.t('info.noTasksFoundForMechanic', 'No active tasks found for the selected mechanic')
          );
        }

        this.cdr.markForCheck();
      },
      error: (err: any) => {
        this.isLoadingTasks = false;
        this.availableTasks = [];
        this.utilityService.showError(
          err?.error?.message || this.t('errorMessages.failedToLoadJobSheets', 'Failed to load mechanic tasks')
        );
        this.cdr.markForCheck();
      }
    });
  }

  // Filtered available tasks (in-memory quick search)
  get filteredAvailableTasks(): MechanicTaskRow[] {
    const query = (this.reassignForm.get('filterInput')?.value || '').trim().toLowerCase();
    if (!query) {
      return this.availableTasks;
    }
    return this.availableTasks.filter((item) => {
      return (
        item.jobSheetNumber?.toLowerCase().includes(query) ||
        item.vehicleNumber?.toLowerCase().includes(query) ||
        item.workItemName?.toLowerCase().includes(query) ||
        item.workItemCode?.toLowerCase().includes(query) ||
        item.branchName?.toLowerCase().includes(query) ||
        item.assignmentStatus?.toLowerCase().includes(query) ||
        item.jobSheetStatus?.toLowerCase().includes(query)
      );
    });
  }

  // Selection logic for source table
  get isAllSourceSelected(): boolean {
    const list = this.filteredAvailableTasks.filter((r) => r.isReassignable);
    return list.length > 0 && list.every((item) => item.selected);
  }

  onToggleAllSource(checked: boolean): void {
    const list = this.filteredAvailableTasks.filter((r) => r.isReassignable);
    if (checked) {
      this.selectedAvailableTasks = [...list];
      this.filteredAvailableTasks.forEach((item) => {
        if (item.isReassignable) item.selected = true;
      });
    } else {
      this.selectedAvailableTasks = [];
      this.filteredAvailableTasks.forEach((item) => (item.selected = false));
    }
    this.cdr.markForCheck();
  }

  onSourceRowClick(row: MechanicTaskRow): void {
    if (!row.isReassignable) return;
    row.selected = !row.selected;
    this.onRowSelect({ checked: row.selected }, row);
  }

  onRowSelect(event: any, row: MechanicTaskRow): void {
    if (!row.isReassignable) return;
    const checked = Boolean(event?.checked ?? row.selected);
    row.selected = checked;
    if (checked) {
      if (!this.selectedAvailableTasks.some((x) => x.id === row.id)) {
        this.selectedAvailableTasks.push(row);
      }
    } else {
      const index = this.selectedAvailableTasks.findIndex((x) => x.id === row.id);
      if (index >= 0) {
        this.selectedAvailableTasks.splice(index, 1);
      }
    }
    this.selectedAvailableTasks = [...this.selectedAvailableTasks];
    this.availableTasks = [...this.availableTasks];
    this.cdr.markForCheck();
  }

  // Transfer actions
  markSelectedForTransfer(): void {
    const targets = this.availableTasks.filter((item) => item.selected && item.isReassignable);
    if (targets.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.noTasksSelectedForTransfer', 'Please select at least one task to transfer')
      );
      return;
    }

    const targetIds = new Set(targets.map((t) => t.id));
    this.transferList = [...this.transferList, ...targets.map((t) => ({ ...t, selected: false }))];
    this.availableTasks = this.availableTasks.filter((t) => !targetIds.has(t.id));
    this.selectedAvailableTasks = [];
    this.cdr.markForCheck();
  }

  transferAllToStaging(): void {
    const reassignableTasks = this.availableTasks.filter((t) => t.isReassignable);
    if (reassignableTasks.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.noTasksSelectedForTransfer', 'No reassignable tasks available to transfer')
      );
      return;
    }

    const reassignableIds = new Set(reassignableTasks.map((t) => t.id));
    this.transferList = [
      ...this.transferList,
      ...reassignableTasks.map((t) => ({ ...t, selected: false }))
    ];
    this.availableTasks = this.availableTasks.filter((t) => !reassignableIds.has(t.id));
    this.selectedAvailableTasks = [];
    this.cdr.markForCheck();
  }

  transferSingleTask(task: MechanicTaskRow, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    if (!task.isReassignable) return;
    this.transferList = [...this.transferList, { ...task, selected: false }];
    this.availableTasks = this.availableTasks.filter((t) => t.id !== task.id);
    this.selectedAvailableTasks = this.selectedAvailableTasks.filter((t) => t.id !== task.id);
    this.cdr.markForCheck();
  }

  removeFromTransfer(task: MechanicTaskRow, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.transferList = this.transferList.filter((t) => t.id !== task.id);
    this.availableTasks = [...this.availableTasks, { ...task, selected: false }];
    this.cdr.markForCheck();
  }

  clearTransferList(): void {
    if (this.transferList.length === 0) {
      return;
    }
    this.availableTasks = [...this.availableTasks, ...this.transferList.map((t) => ({ ...t, selected: false }))];
    this.transferList = [];
    this.cdr.markForCheck();
  }

  // Reset entire form and task state
  resetComponentState(): void {
    this.reassignForm.reset({
      sourceMechanicId: '',
      targetMechanicId: '',
      remarks: '',
      filterInput: ''
    });
    this.selectedSourceMechanicData = null;
    this.selectedTargetMechanicData = null;
    this.availableTasks = [];
    this.selectedAvailableTasks = [];
    this.transferList = [];
    this.hasSearched = false;
    this.isTransferring = false;
    this.cdr.markForCheck();
  }

  // Clear / Reset filters
  clearFilters(): void {
    this.resetComponentState();
  }

  // Execute Work Transfer Submit
  onTransferWork(): void {
    if (this.transferList.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.noTasksSelectedForTransfer', 'Please select at least one task to transfer')
      );
      return;
    }

    const targetId = this.reassignForm.get('targetMechanicId')?.value;
    if (!targetId) {
      this.reassignForm.get('targetMechanicId')?.markAsTouched();
      this.utilityService.showError(
        this.t('errorMessages.targetMechanicRequired', 'Please select a destination mechanic to transfer the work to')
      );
      return;
    }

    const sourceId = this.reassignForm.get('sourceMechanicId')?.value;
    if (targetId === sourceId) {
      this.utilityService.showError(
        this.t('errorMessages.sameMechanicError', 'Source and destination mechanic cannot be the same')
      );
      return;
    }

    const targetName =
      this.selectedTargetMechanicData?.displayName ||
      this.selectedTargetMechanicData?.name ||
      this.selectedTargetMechanicData?.rawName ||
      'selected mechanic';
    const count = this.transferList.length;

    this.confirmationService.confirm({
      header: this.t('dialogs.confirmTransferWork', 'Confirm Work Transfer'),
      message: this.t(
        'dialogs.confirmTransferWorkMessage',
        `Are you sure you want to transfer ${count} task(s) to ${targetName}?`
      )
        .replace('{count}', String(count))
        .replace('{mechanic}', targetName),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.t('buttons.transferWork', 'Transfer Work'),
      rejectLabel: this.t('buttons.cancel', 'Cancel'),
      acceptButtonStyleClass: 'p-button-primary',
      rejectButtonStyleClass: 'p-button-secondary p-button-text',
      accept: () => {
        this.executeTransfer(targetId);
      }
    });
  }

  private executeTransfer(targetId: string): void {
    this.isTransferring = true;
    this.cdr.markForCheck();

    const assignmentIds = this.transferList.map((t) => t.assignmentId || t.id);
    const remarks =
      (this.reassignForm.get('remarks')?.value || '').trim() || 'Reassigned via Mechanic Jobs Reassign';

    const payload: BulkReassignMechanicPayload = {
      assignmentIds,
      newMechanicId: targetId,
      remarks
    };

    this.reassignService.bulkReassignMechanic(payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(
          this.t('info.tasksTransferredSuccess', 'Tasks transferred successfully to new mechanic')
        );
        this.resetComponentState();
      },
      error: (err: any) => {
        this.isTransferring = false;
        this.utilityService.showError(
          err?.error?.message || this.t('info.mechanicReassignedError', 'Failed to reassign Mechanic')
        );
        this.cdr.markForCheck();
      }
    });
  }

  // Helpers
  formatDate(dateVal?: string | Date | null): string {
    if (!dateVal) return '—';
    try {
      const str = typeof dateVal === 'string' ? dateVal.replace(' ', 'T') : dateVal;
      return this.datePipe.transform(str, 'dd-MMM-yyyy hh:mm a') || String(dateVal);
    } catch {
      return String(dateVal);
    }
  }

  getStatusSeverity(status: string): 'success' | 'info' | 'warning' | 'danger' | 'secondary' {
    const s = (status || '').toLowerCase();
    if (s.includes('progress') || s.includes('start') || s.includes('active')) return 'info';
    if (s.includes('assign') || s.includes('pending')) return 'warning';
    if (s.includes('complete') || s.includes('close') || s.includes('done')) return 'success';
    if (s.includes('hold') || s.includes('cancel') || s.includes('fail')) return 'danger';
    return 'secondary';
  }
}
