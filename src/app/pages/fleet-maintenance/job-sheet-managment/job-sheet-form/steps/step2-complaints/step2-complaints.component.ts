import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, ChangeDetectorRef, OnInit, OnDestroy, OnChanges, SimpleChanges
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
import { JobSheetFacadeService } from '../../job-sheet-facade.service';
import type { DropdownOption } from '../../job-sheet.interfaces';
import { UtilityService } from '@/layout/service/utility.service';
import { SimpleLazyDropdownComponent } from '@/pages/fleet-maintenance/job-sheet-managment/job-sheet-form/simple-lazy-dropdown/simple-lazy-dropdown.component';
import { environment } from 'src/environment/environment';

@Component({
  selector: 'app-step2-complaints',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules, SimpleLazyDropdownComponent],
  templateUrl: './step2-complaints.component.html'
})
export class Step2ComplaintsComponent implements OnInit, OnChanges {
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
  
  // Endpoints
  workGroupEndpoint = environment.baseUrls.api + 'itemWorkSubGroup/search-itemWorkSubGroup';
  workItemEndpoint = environment.baseUrls.api + 'item/search-item';

  // Payloads
  workGroupPayload = {
    page: 1,
    limit: 25,
    select: {
      id: true,
      itemWorkGroupMasterId: true,
      itemWorkSubGroup: {
        select: {
          id: true,
          codeType: true,
          codeValue: true
        }
      }
    },
    filters: {
      itemWorkGroupMaster: {
        itemWorkGroup: {
          codeValue: 'Fleet Maintenance'
        }
      }
    }
  };

  get workItemPayload(): any {
    const wgId = this.complaintForm?.get('workGroupId')?.value;
    return {
      page: 1,
      limit: 100,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      select: {
        id: true,
        nameCode: true,
        itemName: true,
        itemCode: true
      },
      filters: wgId ? { workSubGroupId: { equals: wgId } } : {}
    };
  }

  // Response transforms
  workGroupResponseTransform = (res: any) => {
    const data = res?.data?.data || [];
    return data.map((item: any) => ({
      label: item.itemWorkSubGroup?.codeValue || item.codeValue || 'Unknown Group',
      value: item.id
    }));
  };

  workItemResponseTransform = (res: any) => {
    const data = res?.data?.data || [];
    return data.map((item: any) => ({
      label: item.nameCode || item.itemName || item.itemCode || 'Unknown Item',
      value: item.id
    }));
  };

  ngOnInit(): void {
    this.initComplaintForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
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
      workGroupName: [complaint?.workGroupName || ''],
      workItemId: [{ value: complaint?.workItemId || null, disabled: !complaint?.workGroupId }],
      workItemName: [complaint?.workItemName || ''],
      moveToWorkList: [complaint?.moveToWorkList ?? false],
      complaint: [complaint?.complaint || '', Validators.required],
      actionRemarks: [complaint?.actionRemarks || '']
    });
  }

  openAddComplaint(): void {
    if (this.isReadOnly) return;
    this.initComplaintForm();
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

    this.showFormPanel = true;
    this.cdr.markForCheck();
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
      }
    } else {
      const newIndex = this.formArray.length;
      const group = this.fb.group({
        id: [val.id || null],
        lineNo: [newIndex + 1],
        complaintDate: [val.complaintDate, Validators.required],
        workGroupId: [val.workGroupId, Validators.required],
        workGroupName: [val.workGroupName || ''],
        workItemId: [val.workItemId],
        workItemName: [val.workItemName || ''],
        moveToWorkList: [val.moveToWorkList ?? false],
        complaint: [val.complaint, Validators.required],
        actionRemarks: [val.actionRemarks || '']
      });
      this.formArray.push(group);
    }

    this.formArray.markAsDirty();
    this.formArray.markAsTouched();
    this.formArray.updateValueAndValidity();

    this.showFormPanel = false;
    this.editingComplaintIndex = null;
    this.cdr.markForCheck();
  }

  onLocalWorkGroupChange(option: any): void {
    const workItemIdControl = this.complaintForm.get('workItemId');
    workItemIdControl?.setValue(null);
    this.complaintForm.get('workItemName')?.setValue('');
    this.complaintForm.get('workGroupName')?.setValue(option ? option.label : '');
    
    if (option && option.value) {
      workItemIdControl?.enable();
    } else {
      workItemIdControl?.disable();
    }
    
    this.cdr.markForCheck();
  }

  onLocalWorkItemChange(option: any): void {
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
      this.complaintForm.get('workItemName')?.setValue('');
      this.cdr.markForCheck();
    } else {
      this.complaintForm.get('workItemName')?.setValue(option ? option.label : '');
    }
  }

  getWorkGroupName(workGroupId: string, workGroupName: string): string {
    if (workGroupName) return workGroupName;
    if (!workGroupId) return '—';
    const opt = this.workGroupOptions.find(o => String(o.value) === String(workGroupId));
    return opt ? opt.label : workGroupId;
  }

  getWorkItemName(workItemId: string, workItemName: string): string {
    if (workItemName) return workItemName;
    if (!workItemId) return '—';
    return workItemId;
  }
}

