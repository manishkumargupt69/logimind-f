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
  ViewChild,
  ViewEncapsulation,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { FileUploadComponent, FileUploadConfig, UploadedFile } from '@/shared/components/file-upload';
import { TripService } from '@/pages/masterData/fleet/trip/trip.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';

@Component({
  selector: 'app-trip-document-upload-dialog',
  standalone: true,
  imports: [
    CommonModule,
    DialogModule,
    ButtonModule,
    TooltipModule,
    FileUploadComponent
  ],
  templateUrl: './trip-document-upload-dialog.component.html',
  styleUrl: './trip-document-upload-dialog.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TripDocumentUploadDialogComponent implements OnInit, OnChanges {
  @Input() tripId: string = '';
  @Input() tripNumber?: string = '';
  @Input() visible: boolean = false;
  @Input() isReadOnly: boolean = false;

  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() closed = new EventEmitter<void>();
  @Output() documentsSaved = new EventEmitter<any>();

  @ViewChild(FileUploadComponent) fileUploadComponent?: FileUploadComponent;

  private tripService = inject(TripService);
  private utilityService = inject(UtilityService);
  private translationService = inject(TranslationService);
  private cdr = inject(ChangeDetectorRef);

  readonly t = this.translationService.translate.bind(this.translationService);

  readonly fileUploadConfig: FileUploadConfig = {
    maxFileSize: 25,
    allowedFileTypes: ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.xlsx', '.xls'],
    multipleFiles: true,
    showPreview: true,
    showDownload: true,
    showDelete: true,
    viewMode: 'both',
    groupByDocumentType: true,
    showDateFields: false,
    showIssueExpiryDate: false
  };

  loading = signal<boolean>(false);
  submitting = signal<boolean>(false);
  existingFiles = signal<UploadedFile[]>([]);
  displayTripNumber = signal<string>('');

  uploadedFiles: UploadedFile[] = [];

  ngOnInit(): void {
    if (this.tripNumber) {
      this.displayTripNumber.set(this.tripNumber);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible']?.currentValue === true && this.tripId) {
      if (this.tripNumber) {
        this.displayTripNumber.set(this.tripNumber);
      }
      this.loadDocuments();
    }
    if (changes['tripNumber'] && this.tripNumber) {
      this.displayTripNumber.set(this.tripNumber);
    }
    if (changes['visible']?.currentValue === false) {
      this.resetState();
    }
  }

  resetState(): void {
    this.uploadedFiles = [];
    this.existingFiles.set([]);
    this.submitting.set(false);
  }

  loadDocuments(): void {
    if (!this.tripId || this.loading()) return;

    this.loading.set(true);
    this.cdr.markForCheck();

    const payload = {
      select: {
        attachment: true,
        tripNumber: true
      }
    };

    this.tripService.detailTrip(this.tripId, payload).subscribe({
      next: (res: any) => {
        this.loading.set(false);
        const tripData = res?.data?.data || res?.data;
        const fetchedTripNo =
          tripData?.tripNumber ||
          tripData?.tripNo ||
          tripData?.number ||
          tripData?.code ||
          '';
        if (fetchedTripNo) {
          this.displayTripNumber.set(fetchedTripNo);
        }

        const attachments =
          tripData?.attachment ||
          tripData?.attachments ||
          res?.data?.attachment ||
          res?.data?.attachments ||
          [];

        const mappedFiles: UploadedFile[] = (attachments || []).map((doc: any) => ({
          id: doc.id || doc._id || crypto.randomUUID(),
          name: doc.name || doc.documentNumber || doc.documentName || doc.originalName || 'Document',
          size: doc.size && doc.size > 0 ? doc.size : 1,
          type: doc.type || doc.mimeType || '',
          lastModified: doc.lastModified || (doc.createdAt ? new Date(doc.createdAt).getTime() : 0),
          objectURL: doc.signedUrl || doc.attachmentUrl || doc.url || '',
          signedUrl: doc.signedUrl || doc.attachmentUrl || doc.url || '',
          attachmentUrl: doc.attachmentUrl || doc.signedUrl || doc.url || '',
          originalFile: null,
          documentType: doc.documentType || 'Trip',
          documentNumber: doc.documentNumber || doc.documentName || '',
          description: doc.description || '',
          issueDate: doc.issueDate || null,
          expiryDate: doc.expiryDate || null
        }));

        this.existingFiles.set(mappedFiles);
        this.uploadedFiles = [...mappedFiles];
        this.cdr.markForCheck();

        setTimeout(() => {
          if (this.fileUploadComponent && !this.isReadOnly) {
            this.fileUploadComponent.tabularVisibility['documentDetails'] = true;
            this.cdr.markForCheck();
          }
        });
      },
      error: (err: any) => {
        this.loading.set(false);
        console.error('Failed to load trip documents:', err);
        this.utilityService.showError(
          err?.error?.message || this.t('errorMessages.loadTripDocumentsFailed', 'Failed to load trip documents.')
        );
        this.cdr.markForCheck();
      }
    });
  }

  onFilesChange(files: UploadedFile[]): void {
    this.uploadedFiles = [...files];
    this.cdr.markForCheck();
  }

  hasNewFiles(): boolean {
    return (this.uploadedFiles || []).some((file) => !!file.originalFile);
  }

  submit(): void {
    if (!this.tripId) {
      this.utilityService.showError(
        this.t('errorMessages.noTripSelected', 'Please select a trip first.')
      );
      return;
    }

    const newFiles = (this.uploadedFiles || []).filter((file) => !!file.originalFile);

    if (newFiles.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.noNewFilesToUpload', 'Please select or add at least one document to upload.')
      );
      return;
    }

    const formData = new FormData();
    const filesToSend: { file: File | Blob; name: string; meta: any }[] = [];
    const documentsMeta: any[] = [];

    (this.uploadedFiles || []).forEach((file: UploadedFile, idx: number) => {
      const meta: any = {
        id: file.id,
        documentType: file.documentType || 'Trip',
        documentNumber: file.documentNumber || file.name,
        description: file.description || '',
        issueDate: file.issueDate || null,
        expiryDate: file.expiryDate || null
      };
      documentsMeta.push(meta);

      let realFile: File | Blob | null = null;
      if (file.originalFile) {
        realFile = file.originalFile;
      }
      if (realFile) {
        filesToSend.push({
          file: realFile,
          name: file.name || `document_${idx}`,
          meta
        });
      }
    });

    const dataPayload = {
      tripId: this.tripId,
      documentType: 'Trip',
      documents: documentsMeta
    };
    formData.append('data', JSON.stringify(dataPayload));

    filesToSend.forEach((item) => {
      const uniqueId = item.meta.id || item.meta.documentNumber || crypto.randomUUID();
      const fileName = item.file instanceof File ? item.file.name : 'unnamed_blob';
      formData.append('files', item.file, `${uniqueId}_${fileName}`);
      formData.append(
        'filesMeta',
        JSON.stringify({ ...item.meta, documentType: item.meta.documentType || 'Trip', uniqueId })
      );
    });

    this.submitting.set(true);
    this.tripService.uploadTripDocument(formData, this.tripId).subscribe({
      next: (res: any) => {
        this.submitting.set(false);
        this.utilityService.showSuccess(
          res?.message || this.t('info.documentsUploadedSuccess', 'Documents uploaded successfully.')
        );
        this.documentsSaved.emit(res);
        this.loadDocuments();
      },
      error: (err: any) => {
        this.submitting.set(false);
        console.warn('Trip document upload dummy API error:', err);
        this.utilityService.showError(
          err?.error?.message || err?.message || this.t('errorMessages.uploadFailed', 'Failed to upload documents.')
        );
        this.cdr.markForCheck();
      }
    });
  }

  onDialogVisibleChange(value: boolean): void {
    this.visible = value;
    this.visibleChange.emit(value);
    if (!value) {
      this.closed.emit();
    }
  }

  close(): void {
    this.visible = false;
    this.visibleChange.emit(false);
    this.closed.emit();
  }
}
