import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnChanges,
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject,
  signal,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { TooltipModule } from 'primeng/tooltip';
import {
  FileUploadComponent,
  FileUploadConfig,
  UploadedFile,
  DropdownOptionsConfig
} from '@/shared/components/file-upload';
import { OperationsService } from '../../operations.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { finalize } from 'rxjs';

export interface PodSavedEvent {
  cnId: string;
  cnNumber: string;
  podStatus: 'OK' | 'NOT_OK';
  remarks: string;
  files: UploadedFile[];
}

@Component({
  selector: 'app-cn-pod-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    DialogModule,
    ButtonModule,
    InputTextModule,
    ToggleSwitchModule,
    TooltipModule,
    FileUploadComponent
  ],
  templateUrl: './cn-pod-dialog.component.html',
  styleUrls: ['./cn-pod-dialog.component.scss']
})
export class CnPodDialogComponent implements OnInit, OnChanges {
  private operationsService = inject(OperationsService);
  private utilityService = inject(UtilityService);
  private translationService = inject(TranslationService);
  private cdr = inject(ChangeDetectorRef);

  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() visible = false;
  @Input() cnNumber = '';
  @Input() cnId = '';
  @Input() existingFiles: UploadedFile[] = [];
  @Input() loading = false;
  @Input() initialPodOk = true;
  @Input() appendTo: any = 'body';

  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() podSaved = new EventEmitter<PodSavedEvent>();
  @Output() closed = new EventEmitter<void>();

  @ViewChild('fileUploadComp') fileUploadComponent?: FileUploadComponent;

  podStatus: 'OK' | 'NOT_OK' = 'OK';
  remarks = '';
  currentFiles: UploadedFile[] = [];
  submitting = signal<boolean>(false);

  readonly podFileUploadConfig: FileUploadConfig = {
    maxFileSize: 10,
    allowedFileTypes: ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.xlsx', '.xls'],
    multipleFiles: true,
    showPreview: true,
    showDownload: true,
    showDelete: true,
    viewMode: 'both',
    groupByDocumentType: true
  };

  readonly documentTypeConfig: DropdownOptionsConfig = {
    staticOptions: [
      { label: 'POD', value: 'POD' },
      { label: 'Invoice', value: 'Invoice' },
      { label: 'Delivery Challan', value: 'Delivery Challan' },
      { label: 'E-Way Bill', value: 'E-Way Bill' },
      { label: 'Lorry Receipt', value: 'Lorry Receipt' }
    ]
  };

  get isPodOk(): boolean {
    return this.podStatus === 'OK';
  }

  set isPodOk(val: boolean) {
    this.podStatus = val ? 'OK' : 'NOT_OK';
  }

  get hasNewFiles(): boolean {
    return (this.currentFiles || []).some(
      (f) => !!f.originalFile && (f.originalFile instanceof File)
    );
  }

  ngOnInit(): void {
    this.resetState();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible'] && this.visible) {
      this.resetState();
    }
    if (changes['existingFiles']) {
      this.currentFiles = [...(this.existingFiles || [])];
      this.cdr.markForCheck();
    }
  }

  resetState(): void {
    this.podStatus = this.initialPodOk ? 'OK' : 'NOT_OK';
    this.remarks = '';
    this.currentFiles = [...(this.existingFiles || [])];
    this.cdr.markForCheck();
  }

  onFilesChange(files: UploadedFile[]): void {
    this.currentFiles = [...files];
    this.cdr.markForCheck();
  }

  close(): void {
    this.visible = false;
    this.visibleChange.emit(false);
    this.closed.emit();
  }

  submit(): void {
    if (!this.cnId) {
      this.utilityService.showError(this.t('errorMessages.selectCnToUpload', 'Please select a Consignment Note (CN).'));
      return;
    }

    const newFiles = (this.currentFiles || []).filter(
      (f) => !!f.originalFile && (f.originalFile instanceof File)
    );

    if (newFiles.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.podDocumentRequired', 'POD document is mandatory. Please upload at least one document.')
      );
      return;
    }

    const formData = new FormData();
    const filesMetaList: any[] = [];

    newFiles.forEach((fileItem) => {
      const file = fileItem.originalFile as File;
      const uniqueId = fileItem.id || crypto.randomUUID();
      const fileName = file.name || fileItem.name || 'document';
      formData.append('files', file, fileName);

      filesMetaList.push({
        uniqueId: uniqueId,
        cnId: this.cnId,
        cnNumber: this.cnNumber,
        documentType: fileItem.documentType || 'POD',
        documentNumber: fileItem.documentNumber || fileItem.name || fileName.replace(/\.[^/.]+$/, ''),
        description: fileItem.description || ''
      });
    });

    formData.append('filesMeta', JSON.stringify(filesMetaList));
    formData.append(
      'data',
      JSON.stringify({
        cnId: this.cnId,
        cnNumber: this.cnNumber,
        podStatus: this.podStatus,
        remarks: this.remarks?.trim() || ''
      })
    );

    this.submitting.set(true);
    this.operationsService
      .uploadPod(formData)
      .pipe(
        finalize(() => {
          this.submitting.set(false);
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (res: any) => {
          this.utilityService.showSuccess(
            res?.message || this.t('info.podUploadedSuccessfully', 'POD uploaded successfully.')
          );
          this.podSaved.emit({
            cnId: this.cnId,
            cnNumber: this.cnNumber,
            podStatus: this.podStatus,
            remarks: this.remarks?.trim() || '',
            files: newFiles
          });
          this.close();
        },
        error: (err: any) => {
          console.error('Error uploading POD:', err);
          this.utilityService.showError(
            err?.error?.message || err?.message || this.t('errorMessages.failedToUploadPod', 'Failed to upload POD.')
          );
        }
      });
  }

  refreshCnDocuments(): void {
    if (!this.cnId) return;
    const payload = {
      select: {
        attachments: true,
        gcNumber: true,
        gcDate: true
      }
    };
    this.operationsService.getGcDetails(this.cnId, payload).subscribe({
      next: (res: any) => {
        const gcData = res?.data?.data || res?.data || {};
        this.existingFiles = this.extractUploadedFiles(gcData, res);
        this.currentFiles = [...this.existingFiles];
        this.cdr.markForCheck();
      },
      error: () => {
        this.close();
      }
    });
  }

  private isPodDocument(att: any): boolean {
    if (!att) return false;
    if (typeof att === 'string') return true;
    const docType = String(att?.documentType || att?.docType || att?.type || '').trim().toUpperCase();
    return docType === 'POD';
  }

  private extractUploadedFiles(gcData: any, response: any): UploadedFile[] {
    const rawAttachments: any[] = [
      ...(Array.isArray(gcData?.attachments) ? gcData.attachments : []),
      ...(Array.isArray(gcData?.podDocuments) ? gcData.podDocuments : []),
      ...(Array.isArray(gcData?.documents) ? gcData.documents : []),
      ...(Array.isArray(response?.attachments) ? response.attachments : []),
      ...(Array.isArray(response?.data?.attachments) ? response.data.attachments : []),
      ...(Array.isArray(response?.data?.data?.attachments) ? response.data.data.attachments : [])
    ];

    let podAttachments = rawAttachments.filter((att: any) => this.isPodDocument(att));

    if (podAttachments.length === 0 && rawAttachments.length > 0) {
      const possiblePods = rawAttachments.filter((att: any) => {
        const dt = String(att?.documentType || att?.docType || '').trim().toUpperCase();
        const dn = String(att?.documentNumber || att?.docNumber || att?.name || '').trim().toUpperCase();
        return !dt || dt === 'POD' || dn.includes('POD');
      });
      if (possiblePods.length > 0) {
        podAttachments = possiblePods;
      }
    }

    const uploadedList: UploadedFile[] = [];
    const usedKeys = new Set<string>();

    podAttachments.forEach((att: any, idx: number) => {
      if (!att) return;
      const key = att.id || att.signedUrl || att.attachmentUrl || att.url || JSON.stringify(att);
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        const isStr = typeof att === 'string';
        const url = isStr ? att : (att.signedUrl || att.attachmentUrl || att.url || '');
        const docNumber = isStr ? '—' : (att.documentNumber || att.docNumber || att.number || att.name || '—');
        const docType = isStr ? 'POD' : (att.documentType || att.docType || 'POD');
        const desc = isStr ? '—' : (att.description || att.remark || att.remarks || '—');
        const name = isStr ? 'POD Document' : (att.name || att.documentName || docNumber || 'POD Document');

        let inferredType = !isStr ? (att.type || att.mimeType || '') : '';
        if (!inferredType && url) {
          const clean = url.split('?')[0].toLowerCase();
          if (clean.endsWith('.pdf')) inferredType = 'application/pdf';
          else if (clean.endsWith('.png')) inferredType = 'image/png';
          else if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) inferredType = 'image/jpeg';
          else if (clean.endsWith('.webp')) inferredType = 'image/webp';
        }

        uploadedList.push({
          id: (!isStr && att.id) ? att.id : `${this.cnId}-${idx + 1}`,
          name: name,
          size: (!isStr && att.size) ? att.size : 1,
          type: inferredType,
          lastModified: (!isStr && att.createdAt) ? new Date(att.createdAt).getTime() : 0,
          objectURL: url,
          signedUrl: url,
          attachmentUrl: url,
          originalFile: null,
          documentType: docType,
          documentNumber: docNumber,
          description: desc,
          issueDate: (!isStr ? att.issueDate : null) || null,
          expiryDate: (!isStr ? att.expiryDate : null) || null
        });
      }
    });

    return uploadedList;
  }
}
