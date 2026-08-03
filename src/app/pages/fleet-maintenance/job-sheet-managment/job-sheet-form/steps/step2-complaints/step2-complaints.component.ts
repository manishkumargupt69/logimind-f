import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, ChangeDetectorRef, OnInit, OnChanges, SimpleChanges,
  signal, TemplateRef, ViewChild, AfterViewInit, DestroyRef
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
import { JobSheetFacadeService } from '../../job-sheet-facade.service';
import type { DropdownOption } from '../../job-sheet.interfaces';
import { UtilityService } from '@/layout/service/utility.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { DomSanitizer, SafeUrl, SafeResourceUrl } from '@angular/platform-browser';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

@Component({
  selector: 'app-step2-complaints',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules, LazyDropdownComponent, SortableFilterTableComponent],
  templateUrl: './step2-complaints.component.html'
})
export class Step2ComplaintsComponent implements OnInit, OnChanges, AfterViewInit {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private facade = inject(JobSheetFacadeService);
  private cdr = inject(ChangeDetectorRef);
  private utilityService = inject(UtilityService);
  private fb = inject(FormBuilder);
  private sanitizer = inject(DomSanitizer);
  private destroyRef = inject(DestroyRef);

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
  workGroupEndpoint = 'itemWorkSubGroup/search-itemWorkSubGroup';
  workItemEndpoint = 'item/search-item';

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

  // --- Sortable Filter Table ---
  readonly complaintsTableData = signal<any[]>([]);

  @ViewChild('lineNoCol', { static: false }) lineNoCol!: TemplateRef<any>;
  @ViewChild('workGroupCol', { static: false }) workGroupCol!: TemplateRef<any>;
  @ViewChild('workItemCol', { static: false }) workItemCol!: TemplateRef<any>;
  @ViewChild('complaintCol', { static: false }) complaintCol!: TemplateRef<any>;
  @ViewChild('actionRemarksCol', { static: false }) actionRemarksCol!: TemplateRef<any>;
  @ViewChild('audioCol', { static: false }) audioCol!: TemplateRef<any>;
  @ViewChild('moveToWorkListCol', { static: false }) moveToWorkListCol!: TemplateRef<any>;

  complaintCellTemplates: { [key: string]: TemplateRef<any> } = {};

  readonly complaintTableColumns: SortableFilterColumn[] = [
    { key: 'lineNo', header: '#', sortable: false, filterable: false, minWidth: '3rem', align: 'center' },
    { key: 'complaint', header: this.t('label.complaint', 'Complaint') + ' *', minWidth: '16rem' },
    { key: 'workGroupName', header: this.t('label.workGroup', 'Work Group'), minWidth: '14rem' },
    { key: 'workItemName', header: this.t('label.workItem', 'Work Item'), minWidth: '14rem' },
    { key: 'actionRemarks', header: this.t('label.actionRemarks', 'Action / Remarks'), minWidth: '14rem' },
    { key: 'audio', header: this.t('label.audio', 'Audio'), minWidth: '14rem', align: 'center', sortable: false, filterable: false },
    { key: 'moveToWorkList', header: this.t('label.moveToWorkList', 'Move to Work List'), minWidth: '8rem', align: 'center', sortable: false, filterable: false }
  ];

  ngAfterViewInit(): void {
    this.complaintCellTemplates = {
      lineNo: this.lineNoCol,
      workGroupName: this.workGroupCol,
      workItemName: this.workItemCol,
      complaint: this.complaintCol,
      actionRemarks: this.actionRemarksCol,
      audio: this.audioCol,
      moveToWorkList: this.moveToWorkListCol
    };
    this.cdr.markForCheck();
  }

  ngOnInit(): void {
    this.initComplaintForm();
    this.initFormArraySubscriptions();
    this._refreshComplaintsTableData();

    // Subscribe to form array changes to keep signal in sync
    this.formArray.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.initFormArraySubscriptions();
        this._refreshComplaintsTableData();
        this.cdr.markForCheck();
      });
  }

  private _refreshComplaintsTableData(): void {
    this.complaintsTableData.set([...this.formArray.controls]);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['formArray']) {
      this.initFormArraySubscriptions();
      this._refreshComplaintsTableData();
      this.formArray.valueChanges
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          this.initFormArraySubscriptions();
          this._refreshComplaintsTableData();
          this.cdr.markForCheck();
        });
    }
  }

  private initFormArraySubscriptions(): void {
    this.formArray.controls.forEach(ctrl => {
      const group = ctrl as FormGroup;
      this.onRowMoveToWorkListChange(group);
    });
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
  }

  openAddComplaint(): void {
    // Left for backward compatibility / fallback
    this.addManualComplaint();
  }

  openEditComplaint(index: number): void {
    // Inline editing is used, but left as fallback
  }

  closeFormPanel(): void {
    this.showFormPanel = false;
    this.editingComplaintIndex = null;
    this.stopRecording(false);
    this.deleteRecording();
    this.cdr.markForCheck();
  }

  saveComplaint(): void {
    // Inline editing saves in-place, but left as fallback
  }

  // --- Inline Form Handlers ---

  addManualComplaint(): void {
    if (this.isReadOnly) return;
    const uniqueId = Date.now().toString(36) + Math.random().toString(36).substring(2);
    const group = this.fb.group({
      id: [null as string | null],
      lineNo: [this.formArray.length + 1],
      complaintDate: [new Date(), Validators.required],
      workGroupId: [null as string | null],
      workGroupName: [''],
      workItemId: [null as string | null],
      workItemName: [''],
      moveToWorkList: [false],
      complaint: ['', Validators.required],
      actionRemarks: [''],
      uniqueId: [uniqueId],
      audioUrl: [null as string | null],
      audioBlob: [null as Blob | null]
    });

    this.formArray.push(group);
    this._refreshComplaintsTableData();
    this.cdr.markForCheck();
  }

  getRowWorkItemPayload(workGroupId: string | null): any {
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
      filters: workGroupId ? { workSubGroupId: { equals: workGroupId } } : {}
    };
  }

  onRowWorkGroupChange(option: any, row: FormGroup): void {
    row.patchValue({
      workGroupName: option ? option.label : '',
      workItemId: null,
      workItemName: ''
    });
    this.cdr.markForCheck();
  }

  onRowWorkItemChange(option: any, row: FormGroup): void {
    const workItemId = option?.value;
    if (workItemId) {
      const isDuplicate = this.formArray.controls.some((ctrl) => {
        return ctrl !== row && ctrl.get('workItemId')?.value === workItemId;
      });
      if (isDuplicate) {
        this.utilityService.showWarn(this.t('errorMessages.duplicateWorkItem', 'This work item is already selected.'));
        row.get('workItemId')?.setValue(null);
        row.get('workItemName')?.setValue('');
        this.cdr.markForCheck();
        return;
      }
      row.get('workItemName')?.setValue(option ? option.label : '');
    } else {
      row.get('workItemName')?.setValue('');
    }
    this.cdr.markForCheck();
  }

  onRowMoveToWorkListChange(row: FormGroup): void {
    const checked = row.get('moveToWorkList')?.value || false;
    const wgCtrl = row.get('workGroupId');
    const wiCtrl = row.get('workItemId');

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
  }

  // --- Inline Row-level Audio Recording Logic ---
  recordingRowIndex: number | null = null;

  async startRecordingForRow(index: number): Promise<void> {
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
        if (this.recordingRowIndex !== null) {
          const row = this.formArray.at(this.recordingRowIndex);
          if (row) {
            const blob = new Blob(this.audioChunks, { type: 'audio/webm' });
            const objUrl = URL.createObjectURL(blob);
            row.patchValue({
              audioUrl: objUrl,
              audioBlob: blob
            });
          }
        }
        this.isRecording = false;
        this.recordingRowIndex = null;
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
        this.cdr.markForCheck();
      };

      this.mediaRecorder.start();
      this.isRecording = true;
      this.recordingRowIndex = index;
      this.cdr.markForCheck();
    } catch (err) {
      console.error('Error accessing microphone', err);
      this.utilityService.showError('Microphone access denied or unavailable.');
    }
  }

  stopRecordingForRow(row: FormGroup): void {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.stop();
    }
  }

  deleteRecordingForRow(row: FormGroup): void {
    row.patchValue({
      audioUrl: null,
      audioBlob: null
    });
    this.cdr.markForCheck();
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

  // --- Audio Recording Logic (Backup) ---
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
