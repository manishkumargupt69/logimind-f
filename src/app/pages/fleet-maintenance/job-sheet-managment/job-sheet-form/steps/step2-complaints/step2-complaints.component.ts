import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, ChangeDetectorRef, OnInit, OnDestroy, OnChanges, SimpleChanges
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { JobSheetFacadeService } from '../../job-sheet-facade.service';
import type { DropdownOption } from '../../job-sheet.interfaces';
import { UtilityService } from '@/layout/service/utility.service';

@Component({
  selector: 'app-step2-complaints',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules],
  templateUrl: './step2-complaints.component.html'
})
export class Step2ComplaintsComponent implements OnInit, OnDestroy, OnChanges {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private facade = inject(JobSheetFacadeService);
  private cdr = inject(ChangeDetectorRef);
  private utilityService = inject(UtilityService);
  private fb = inject(FormBuilder);

  @Input({ required: true }) formArray!: FormArray;
  @Input() workGroupOptions: DropdownOption[] = [];
  @Input() isReadOnly = false;

  @Output() removeComplaint = new EventEmitter<number>();

  complaintForm!: FormGroup;
  showFormPanel = false;
  editingComplaintIndex: number | null = null;
  localWorkItemOptions: DropdownOption[] = [];

  rowWorkItemOptions: { [index: number]: DropdownOption[] } = {};
  private formArraySubscription?: Subscription;

  ngOnInit(): void {
    this.initComplaintForm();
    this.loadInitialWorkItems();
    this.formArraySubscription = this.formArray.valueChanges.subscribe(() => {
      this.formArray.controls.forEach((ctrl, index) => {
        const workGroupId = ctrl.get('workGroupId')?.value;
        if (workGroupId && !this.rowWorkItemOptions[index]) {
          this.loadWorkItemsForRow(index, workGroupId);
        }
      });
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['formArray']) {
      this.loadInitialWorkItems();
    }
  }

  ngOnDestroy(): void {
    this.formArraySubscription?.unsubscribe();
  }

  initComplaintForm(complaint?: any): void {
    let parsedDate = new Date();
    if (complaint?.complaintDate) {
      const dateStr = typeof complaint.complaintDate === 'string'
        ? complaint.complaintDate.replace(' ', 'T')
        : complaint.complaintDate;
      parsedDate = new Date(dateStr);
    }

    this.complaintForm = this.fb.group({
      id: [complaint?.id || null],
      lineNo: [complaint?.lineNo || null],
      complaintDate: [parsedDate, Validators.required],
      workGroupId: [complaint?.workGroupId || null, Validators.required],
      workItemId: [complaint?.workItemId || null],
      moveToWorkList: [complaint?.moveToWorkList ?? false],
      complaint: [complaint?.complaint || '', Validators.required],
      actionRemarks: [complaint?.actionRemarks || '']
    });
  }

  openAddComplaint(): void {
    if (this.isReadOnly) return;
    this.initComplaintForm();
    this.localWorkItemOptions = [];
    this.editingComplaintIndex = null;
    this.showFormPanel = true;
    this.cdr.markForCheck();
  }

  openEditComplaint(index: number): void {
    if (this.isReadOnly) return;
    const row = this.formArray.at(index);
    if (!row) return;

    this.editingComplaintIndex = index;
    const val = row.value;
    this.initComplaintForm(val);

    const workGroupId = val.workGroupId;
    if (workGroupId) {
      this.facade.getItemsByWorkGroup(workGroupId).subscribe({
        next: (options) => {
          this.localWorkItemOptions = options;
          this.showFormPanel = true;
          this.cdr.markForCheck();
        },
        error: () => {
          this.localWorkItemOptions = [];
          this.showFormPanel = true;
          this.cdr.markForCheck();
        }
      });
    } else {
      this.localWorkItemOptions = [];
      this.showFormPanel = true;
      this.cdr.markForCheck();
    }
  }

  closeFormPanel(): void {
    this.showFormPanel = false;
    this.editingComplaintIndex = null;
    this.cdr.markForCheck();
  }

  saveComplaint(): void {
    if (this.complaintForm.invalid) {
      this.complaintForm.markAllAsTouched();
      return;
    }

    const val = this.complaintForm.getRawValue();

    if (this.editingComplaintIndex !== null) {
      const row = this.formArray.at(this.editingComplaintIndex);
      if (row) {
        row.patchValue(val);
        this.rowWorkItemOptions[this.editingComplaintIndex] = [...this.localWorkItemOptions];
      }
    } else {
      const newIndex = this.formArray.length;
      const group = this.fb.group({
        id: [val.id || null],
        lineNo: [newIndex + 1],
        complaintDate: [val.complaintDate, Validators.required],
        workGroupId: [val.workGroupId, Validators.required],
        workItemId: [val.workItemId],
        moveToWorkList: [val.moveToWorkList ?? false],
        complaint: [val.complaint, Validators.required],
        actionRemarks: [val.actionRemarks || '']
      });
      this.formArray.push(group);
      this.rowWorkItemOptions[newIndex] = [...this.localWorkItemOptions];
    }

    this.formArray.markAsDirty();
    this.formArray.markAsTouched();
    this.formArray.updateValueAndValidity();

    this.showFormPanel = false;
    this.editingComplaintIndex = null;
    this.cdr.markForCheck();
  }

  onLocalWorkGroupChange(): void {
    const workGroupId = this.complaintForm.get('workGroupId')?.value;
    this.complaintForm.get('workItemId')?.setValue(null);
    this.localWorkItemOptions = [];

    if (!workGroupId) {
      this.cdr.markForCheck();
      return;
    }

    this.facade.getItemsByWorkGroup(workGroupId).subscribe({
      next: (options) => {
        this.localWorkItemOptions = options;
        this.cdr.markForCheck();
      },
      error: () => {
        this.localWorkItemOptions = [];
        this.cdr.markForCheck();
      }
    });
  }

  onLocalWorkItemFilter(event: any): void {
    const search = event?.filter || '';
    const workGroupId = this.complaintForm.get('workGroupId')?.value;
    if (!workGroupId) return;

    this.facade.getItemsByWorkGroup(workGroupId, search).subscribe({
      next: (options) => {
        this.localWorkItemOptions = options;
        this.cdr.markForCheck();
      }
    });
  }

  onLocalWorkItemChange(): void {
    const workItemId = this.complaintForm.get('workItemId')?.value;
    if (!workItemId) return;

    const isDuplicate = this.formArray.controls.some((ctrl, idx) => {
      if (this.editingComplaintIndex !== null && idx === this.editingComplaintIndex) {
        return false;
      }
      return ctrl.get('workItemId')?.value === workItemId;
    });

    if (isDuplicate) {
      this.utilityService.showWarn(this.t('errorMessages.duplicateWorkItem', 'This work item is already selected.'));
      this.complaintForm.get('workItemId')?.setValue(null);
      this.cdr.markForCheck();
    }
  }

  loadInitialWorkItems(): void {
    if (this.formArray && this.formArray.controls) {
      this.formArray.controls.forEach((ctrl, index) => {
        const workGroupId = ctrl.get('workGroupId')?.value;
        if (workGroupId) {
          this.loadWorkItemsForRow(index, workGroupId);
        }
      });
    }
  }

  loadWorkItemsForRow(index: number, workGroupId: string, search: string = ''): void {
    if (!workGroupId) {
      this.rowWorkItemOptions[index] = [];
      this.cdr.markForCheck();
      return;
    }
    this.facade.getItemsByWorkGroup(workGroupId, search).subscribe({
      next: (options) => {
        this.rowWorkItemOptions[index] = options;
        this.cdr.markForCheck();
      },
      error: () => {
        this.rowWorkItemOptions[index] = [];
        this.cdr.markForCheck();
      }
    });
  }

  getWorkGroupName(workGroupId: string): string {
    if (!workGroupId) return '—';
    const opt = this.workGroupOptions.find(o => String(o.value) === String(workGroupId));
    return opt ? opt.label : workGroupId;
  }

  getWorkItemName(index: number, workItemId: string): string {
    if (!workItemId) return '—';
    const options = this.rowWorkItemOptions[index] || [];
    const opt = options.find(o => String(o.value) === String(workItemId));
    return opt ? opt.label : workItemId;
  }
}

