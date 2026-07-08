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
import { environment } from 'src/environment/environment';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { DomSanitizer, SafeUrl, SafeResourceUrl } from '@angular/platform-browser';
@Component({
  selector: 'app-step2-complaints',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules, LazyDropdownComponent],
  templateUrl: './step2-complaints.component.html'
})
export class Step2ComplaintsComponent implements OnInit, OnChanges {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private facade = inject(JobSheetFacadeService);
  private cdr = inject(ChangeDetectorRef);
  private utilityService = inject(UtilityService);
  private fb = inject(FormBuilder);
  private sanitizer = inject(DomSanitizer);

  private safeUrlCache = new Map<string, SafeResourceUrl>();

  @Input({ required: true }) formArray!: FormArray;
  @Input() workGroupOptions: DropdownOption[] = [];
  @Input() isReadOnly = false;

  @Output() removeComplaint = new EventEmitter<number>();

  complaintForm!: FormGroup;
  showFormPanel = false;
  editingComplaintIndex: number | null = null;
  selectedWorkGroupData: any = null;
  selectedWorkItemData: any = null;

  // Audio Recording State
  mediaRecorder: MediaRecorder | null = null;
  audioChunks: Blob[] = [];
  isRecording = false;
  audioBlob: Blob | null = null;
  audioUrl: SafeUrl | null = null;
  isUploadingAudio = false;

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

    const workGroupId = complaint?.workGroupId || null;
    const workGroupName = complaint?.workGroupName || complaint?.workGroup?.itemWorkSubGroup?.codeValue || complaint?.workGroup?.description || '';
    const workItemId = complaint?.workItemId || complaint?.workItem?.id || null;
    const workItemName = complaint?.workItemName || complaint?.workItem?.nameCode || complaint?.workItem?.itemName || '';

    this.selectedWorkGroupData = workGroupId ? { label: workGroupName, value: workGroupId } : null;
    this.selectedWorkItemData = workItemId ? { label: workItemName, value: workItemId } : null;

    const moveToWorkList = complaint?.moveToWorkList ?? false;

    this.complaintForm = this.fb.group({
      id: [complaint?.id || null],
      lineNo: [complaint?.lineNo || null],
      complaintDate: [parsedDate, Validators.required],
      workGroupId: [workGroupId, moveToWorkList ? Validators.required : null],
      workGroupName: [workGroupName],
      workItemId: [{ value: workItemId, disabled: !workGroupId }, moveToWorkList ? Validators.required : null],
      workItemName: [workItemName],
      moveToWorkList: [moveToWorkList],
      complaint: [complaint?.complaint || '', Validators.required],
      actionRemarks: [complaint?.actionRemarks || ''],
      uniqueId: [complaint?.uniqueId || null],
      audioUrl: [complaint?.audioUrl || null],
      audioBlob: [complaint?.audioBlob || null]
    });

    if (complaint?.audioUrl) {
      this.audioUrl = this.getSafeUrl(complaint.audioUrl);
    } else {
      this.audioUrl = null;
    }
    this.audioBlob = null;
    this.isRecording = false;

    this.complaintForm.get('moveToWorkList')?.valueChanges.subscribe((checked: boolean) => {
      const wgCtrl = this.complaintForm.get('workGroupId');
      const wiCtrl = this.complaintForm.get('workItemId');

      if (checked) {
        wgCtrl?.setValidators([Validators.required]);
        wiCtrl?.setValidators([Validators.required]);
      } else {
        wgCtrl?.clearValidators();
        wiCtrl?.clearValidators();
      }

      wgCtrl?.updateValueAndValidity({ emitEvent: false });
      wiCtrl?.updateValueAndValidity({ emitEvent: false });
      this.cdr.markForCheck();
    });
  }

  openAddComplaint(): void {
    if (this.isReadOnly) return;
    this.initComplaintForm();
    this.editingComplaintIndex = null;
    this.showFormPanel = true;
    this.stopRecording(false);
    this.deleteRecording();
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
    this.stopRecording(false);
    this.deleteRecording();
    this.cdr.markForCheck();
  }

  saveComplaint(): void {
    if (this.complaintForm.invalid) {
      this.complaintForm.markAllAsTouched();
      return;
    }

    const val = this.complaintForm.getRawValue();
    const moveToWorkList = val.moveToWorkList ?? false;

    const processSave = (finalUniqueId: string, finalAudioUrl: string | null, finalBlob: Blob | null) => {
      if (this.editingComplaintIndex !== null) {
        const row = this.formArray.at(this.editingComplaintIndex);
        if (row) {
          const wgCtrl = row.get('workGroupId');
          const wiCtrl = row.get('workItemId');

          if (moveToWorkList) {
            wgCtrl?.setValidators([Validators.required]);
            wiCtrl?.setValidators([Validators.required]);
          } else {
            wgCtrl?.clearValidators();
            wiCtrl?.clearValidators();
          }

          wgCtrl?.updateValueAndValidity({ emitEvent: false });
          wiCtrl?.updateValueAndValidity({ emitEvent: false });

          row.patchValue({
            ...val,
            uniqueId: finalUniqueId,
            audioUrl: finalAudioUrl || val.audioUrl,
            audioBlob: finalBlob || val.audioBlob
          });
        }
        this.showFormPanel = false;
        this.editingComplaintIndex = null;
      } else {
        const newIndex = this.formArray.length;
        const group = this.fb.group({
          id: [val.id || null],
          lineNo: [newIndex + 1],
          complaintDate: [val.complaintDate, Validators.required],
          workGroupId: [val.workGroupId, moveToWorkList ? Validators.required : null],
          workGroupName: [val.workGroupName || ''],
          workItemId: [val.workItemId, moveToWorkList ? Validators.required : null],
          workItemName: [val.workItemName || ''],
          moveToWorkList: [moveToWorkList],
          complaint: [val.complaint, Validators.required],
          actionRemarks: [val.actionRemarks || ''],
          uniqueId: [finalUniqueId],
          audioUrl: [finalAudioUrl],
          audioBlob: [finalBlob]
        });
        this.formArray.push(group);
        
        // Reset the form for the next complaint entry
        this.initComplaintForm();
      }

      this.deleteRecording();
      this.isUploadingAudio = false;
      this.formArray.markAsDirty();
      this.formArray.markAsTouched();
      this.formArray.updateValueAndValidity();
      this.cdr.markForCheck();
    };

    let uniqueId = val.uniqueId;
    if (!uniqueId) {
      uniqueId = Date.now().toString(36) + Math.random().toString(36).substring(2);
    }

    if (this.audioBlob) {
      processSave(uniqueId, this.audioUrl ? (this.audioUrl as any).changingThisBreaksApplicationSecurity || this.audioUrl : null, this.audioBlob);
    } else {
      processSave(uniqueId, val.audioUrl, val.audioBlob);
    }
  }

  onLocalWorkGroupChange(option: any): void {
    const workItemIdControl = this.complaintForm.get('workItemId');
    workItemIdControl?.setValue(null);
    this.complaintForm.get('workItemName')?.setValue('');
    this.complaintForm.get('workGroupName')?.setValue(option ? option.label : '');

    this.selectedWorkGroupData = option ? { label: option.label, value: option.value } : null;
    this.selectedWorkItemData = null;

    if (option && option.value) {
      workItemIdControl?.enable();
    } else {
      workItemIdControl?.disable();
    }

    this.cdr.markForCheck();
  }

  onLocalWorkItemChange(option: any): void {
    const workItemId = this.complaintForm.get('workItemId')?.value;
    if (!workItemId) {
      this.selectedWorkItemData = null;
      return;
    }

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
      this.selectedWorkItemData = null;
      this.cdr.markForCheck();
    } else {
      const label = option ? option.label : '';
      this.complaintForm.get('workItemName')?.setValue(label);
      this.selectedWorkItemData = option ? { label, value: workItemId } : null;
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

  // --- Audio Recording Logic ---
  async startRecording(): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaRecorder = new MediaRecorder(stream);
      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        this.audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        const objUrl = URL.createObjectURL(this.audioBlob);
        this.audioUrl = this.sanitizer.bypassSecurityTrustResourceUrl(objUrl);
        this.isRecording = false;
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
        this.cdr.markForCheck();
      };

      this.mediaRecorder.start();
      this.isRecording = true;
      this.cdr.markForCheck();
    } catch (err) {
      console.error('Error accessing microphone', err);
      this.utilityService.showError('Microphone access denied or unavailable.');
    }
  }

  stopRecording(save: boolean = true): void {
    if (this.mediaRecorder && this.isRecording) {
      if (!save) {
        // If we don't want to save, just clear chunks so onstop creates empty blob
        this.audioChunks = [];
      }
      this.mediaRecorder.stop();
    }
  }

  deleteRecording(): void {
    this.audioBlob = null;
    this.audioUrl = null;
    this.audioChunks = [];
    if (this.complaintForm) {
      this.complaintForm.get('audioUrl')?.setValue(null);
    }
    this.cdr.markForCheck();
  }

  getSafeUrl(url: string): SafeResourceUrl {
    if (!url) {
      return this.sanitizer.bypassSecurityTrustResourceUrl('');
    }
    if (!this.safeUrlCache.has(url)) {
      this.safeUrlCache.set(url, this.sanitizer.bypassSecurityTrustResourceUrl(url));
    }
    return this.safeUrlCache.get(url)!;
  }

  getAudioUrl(url: string): SafeResourceUrl | null {
    return url ? this.getSafeUrl(url) : null;
  }
}

