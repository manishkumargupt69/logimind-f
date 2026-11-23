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
  inject
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { TooltipModule } from 'primeng/tooltip';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { OperationsService } from '../../operations.service';
import { GN } from '@/apiEndPoint';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import {
  SortableFilterTableComponent,
  SortableFilterColumn
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { catchError, finalize, of } from 'rxjs';

export interface StagedNewFile {
  id: string;
  file: File;
  documentNumber: string;
  documentType: string;
  description: string;
  previewUrl: string;
  isPdf: boolean;
  isImage: boolean;
}

export interface SavedPodDoc {
  seq?: number;
  id: string;
  cnId?: string;
  cnNumber: string;
  documentNumber: string;
  documentType: string;
  description: string;
  attachmentUrl: string;
  signedUrl: string;
  createdBy: string;
  createdByRole: string;
  createdAt: string;
  hasDoc?: boolean;
  raw: any;
}

@Component({
  selector: 'app-pod-create',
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
    LazyDropdownComponent,
    SortableFilterTableComponent
  ],
  templateUrl: './pod-create.component.html',
  styleUrl: './pod-create.component.scss'
})
export class PodCreateComponent implements OnInit, OnChanges {
  private readonly translationService = inject(TranslationService);
  private readonly utilityService = inject(UtilityService);
  private readonly operationsService = inject(OperationsService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly datePipe = new DatePipe('en-US');

  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();

  @Input() appendTo: any = 'body';

  @Output() podSaved = new EventEmitter<any>();
  @Output() closed = new EventEmitter<void>();

  // Lazy dropdown endpoint and payload for CN search
  readonly cnSearchEndpoint = GN.GET_ALL; // 'gc/search-gc'
  readonly cnDropdownPayload = {
    page: 1,
    limit: 25,
    select: {
      id: true,
      customer: {
        select: {
          id: true,
          nameCode: true
        }
      },
      billingParty: {
        select: {
          nameCode: true
        }
      },
      attachments: true,
      gcNumber: true,
      gcDate: true
    },
    sortBy: 'createdAt',
    sortOrder: 'desc',
    filters: {}
  };

  selectedCnValue: any = null;
  selectedCn: any = null;
  selectedCnId = '';
  selectedCnNumber = '';

  savedDocuments: SavedPodDoc[] = [];
  newFiles: StagedNewFile[] = [];

  podStatus: 'OK' | 'NOT OK' = 'OK';
  remarks = '';
  dragOver = false;
  submitting = false;

  // Preview Modal
  previewVisible = false;
  previewSafeUrl: SafeResourceUrl | null = null;
  rawPreviewUrl = '';
  previewTitle = '';
  isPreviewPdf = false;
  isPreviewImage = false;

  savedDocColumns: SortableFilterColumn[] = [];

  get isPodOk(): boolean {
    return this.podStatus === 'OK';
  }

  set isPodOk(val: boolean) {
    this.podStatus = val ? 'OK' : 'NOT OK';
  }

  ngOnInit(): void {
    this.initSavedDocColumns();
  }

  initSavedDocColumns(): void {
    this.savedDocColumns = [
      { key: 'seq', header: '#', sortable: false, filterable: false, minWidth: '50px', width: '50px', align: 'center' },
      { key: 'cnNumber', header: this.t('label.cnNo', 'CN No'), sortable: true, filterable: true, minWidth: '130px' },
      { key: 'documentNumber', header: this.t('label.docNumber', 'Document No.'), sortable: true, filterable: true, minWidth: '140px' },
      { key: 'documentType', header: this.t('label.transactionDocument', 'Transaction Document'), sortable: true, filterable: true, minWidth: '160px' },
      { key: 'description', header: this.t('label.description', 'Description'), sortable: true, filterable: true, minWidth: '160px' },
      { key: 'createdBy', header: this.t('label.createdBy', 'Created By'), sortable: true, filterable: true, minWidth: '140px' },
      { key: 'createdAt', header: this.t('label.createdAt', 'Created At'), sortable: true, filterable: true, minWidth: '120px' }
    ];
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible'] && this.visible) {
      this.resetNewFiles();
    }
    this.cdr.markForCheck();
  }

  /**
   * Transforms raw response from 'gc/search-gc' into dropdown items with full attachment data.
   */
  transformCnResponse = (res: any): any[] => {
    const rawList = res?.data?.data || res?.data || (Array.isArray(res) ? res : []);
    return rawList.map((item: any) => {
      const cnNumber = item.gcNumber || item.cnNumber || item.number || '—';
      const cnId =
        item.id ||
        item.cnId ||
        item.goodsConsignmentId ||
        item.gcId ||
        item.attachments?.[0]?.goodsConsignmentId ||
        cnNumber;
      const customerName = item.customer?.nameCode || item.customer?.name || '';
      const attachments = Array.isArray(item.attachments) ? item.attachments : [];
      const label = `${cnNumber}${customerName ? ' - ' + customerName : ''}`;
      const value = cnId || cnNumber;

      return {
        ...item,
        id: cnId,
        cnId: cnId,
        cnNumber: cnNumber,
        gcNumber: cnNumber,
        customerName: customerName,
        label: label,
        value: value,
        attachments: attachments,
        documents: attachments,
        podCount: attachments.length
      };
    });
  };

  /**
   * Called when an option is selected or cleared from app-lazy-dropdown.
   */
  onCnSelected(option: any): void {
    if (!option) {
      this.selectedCn = null;
      this.selectedCnId = '';
      this.selectedCnNumber = '';
      this.selectedCnValue = null;
      this.savedDocuments = [];
      this.cdr.markForCheck();
      return;
    }

    const target = option?.value && typeof option.value === 'object' ? option.value : option;
    this.selectedCn = target;

    const cnNumber =
      target.cnNumber ||
      target.gcNumber ||
      target.number ||
      (typeof target === 'string' ? target : '') ||
      (typeof target.label === 'string' ? target.label.split(' - ')[0] : '') ||
      '';

    const cnId =
      target.id ||
      target.cnId ||
      target.goodsConsignmentId ||
      target.gcId ||
      target.attachments?.[0]?.goodsConsignmentId ||
      (typeof target.value === 'string' ? target.value : '') ||
      cnNumber;

    this.selectedCnId = cnId || cnNumber;
    this.selectedCnNumber = cnNumber || cnId;
    this.selectedCnValue = target.value || cnId || cnNumber;

    // Extract saved documents from attachments array as specified in the API response
    const rawAttachments = Array.isArray(target.attachments)
      ? target.attachments
      : (Array.isArray(target.documents) ? target.documents : (Array.isArray(target.podDocuments) ? target.podDocuments : []));

    this.savedDocuments = rawAttachments.map((att: any, idx: number) => {
      const attachmentUrl = att.attachmentUrl || att.signedUrl || att.url || '';
      return {
        seq: idx + 1,
        id: att.id || `${this.selectedCnId}-${idx + 1}`,
        cnId: this.selectedCnId,
        cnNumber: att.cnNumber || att.gcNumber || this.selectedCnNumber || '—',
        documentNumber: att.documentNumber || att.docNumber || att.number || '—',
        documentType: att.documentType || att.docType || 'POD',
        description: att.description || att.remark || att.remarks || '—',
        attachmentUrl: attachmentUrl,
        signedUrl: attachmentUrl,
        createdBy: att.createdBy || '—',
        createdByRole: att.createdByRole || '',
        createdAt: att.createdAt
          ? (this.datePipe.transform(att.createdAt, 'dd-MMM-yyyy') || att.createdAt)
          : (att.issueDate ? (this.datePipe.transform(att.issueDate, 'dd-MMM-yyyy') || att.issueDate) : '—'),
        hasDoc: !!(attachmentUrl || att.id),
        raw: att
      };
    });

    this.cdr.markForCheck();
  }

  onCnValueChange(val: any): void {
    if (!val) {
      this.onCnSelected(null);
    }
  }

  onFileSelect(event: any): void {
    const files: FileList = event.target?.files;
    if (files && files.length > 0) {
      this.addFiles(Array.from(files));
      event.target.value = '';
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.dragOver = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.dragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.dragOver = false;
    if (event.dataTransfer?.files) {
      this.addFiles(Array.from(event.dataTransfer.files));
    }
  }

  addFiles(files: File[]): void {
    files.forEach((file) => {
      const isPdf =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const isImage =
        file.type.startsWith('image/') ||
        /\.(jpe?g|png|webp|gif)$/i.test(file.name);

      const previewUrl = URL.createObjectURL(file);
      const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '');

      this.newFiles.push({
        id: crypto.randomUUID(),
        file,
        documentNumber: nameWithoutExt,
        documentType: 'POD',
        description: '',
        previewUrl,
        isPdf,
        isImage
      });
    });

    this.cdr.markForCheck();
  }

  removeNewFile(index: number): void {
    const item = this.newFiles[index];
    if (item && item.previewUrl) {
      URL.revokeObjectURL(item.previewUrl);
    }
    this.newFiles.splice(index, 1);
    this.cdr.markForCheck();
  }

  resetNewFiles(): void {
    this.newFiles.forEach((f) => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    this.newFiles = [];
    this.remarks = '';
    this.podStatus = 'OK';
  }

  formatFileSize(bytes: number): string {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  }

  isDocPdf(doc: any): boolean {
    const target = `${doc?.attachmentUrl || ''} ${doc?.signedUrl || ''} ${doc?.url || ''} ${doc?.name || ''}`.toLowerCase();
    const docType = (doc?.documentType || doc?.docType || '').toLowerCase();
    return target.includes('.pdf') || docType === 'pdf';
  }

  isDocImage(doc: any): boolean {
    const target = `${doc?.attachmentUrl || ''} ${doc?.signedUrl || ''} ${doc?.url || ''} ${doc?.name || ''}`.toLowerCase();
    const docType = (doc?.documentType || doc?.docType || '').toLowerCase();
    return (
      target.includes('.jpg') ||
      target.includes('.jpeg') ||
      target.includes('.png') ||
      target.includes('.webp') ||
      target.includes('.gif') ||
      ['jpg', 'jpeg', 'png', 'webp', 'gif', 'image'].includes(docType)
    );
  }

  openPreview(doc: any): void {
    const url = doc?.previewUrl || doc?.attachmentUrl || doc?.signedUrl || doc?.url || '';
    if (!url) {
      this.utilityService.showWarn(this.t('info.noPreviewAvailable', 'No preview available.'));
      return;
    }

    this.isPreviewPdf = doc?.isPdf ?? this.isDocPdf(doc);
    this.isPreviewImage = doc?.isImage ?? this.isDocImage(doc);
    this.rawPreviewUrl = url;
    this.previewTitle =
      doc?.documentNumber ||
      doc?.documentType ||
      doc?.file?.name ||
      this.t('label.documentPreview', 'Document Preview');
    this.previewSafeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
    this.previewVisible = true;
    this.cdr.markForCheck();
  }

  closePreview(): void {
    this.previewVisible = false;
    this.previewSafeUrl = null;
    this.rawPreviewUrl = '';
    this.previewTitle = '';
    this.isPreviewPdf = false;
    this.isPreviewImage = false;
    this.cdr.markForCheck();
  }

  submit(): void {
    const activeCnId =
      this.selectedCnId ||
      this.selectedCnNumber ||
      this.selectedCn?.cnId ||
      this.selectedCn?.id ||
      this.selectedCn?.gcNumber ||
      this.selectedCnValue ||
      '';

    if (!activeCnId) {
      this.utilityService.showWarn(this.t('errorMessages.selectCnToUpload', 'Please select a Consignment Note (CN).'));
      return;
    }

    const activeCnNumber = this.selectedCnNumber || this.selectedCn?.gcNumber || this.selectedCn?.cnNumber || activeCnId;

    if (!this.newFiles || this.newFiles.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.podDocumentRequired', 'POD document is mandatory. Please upload at least one document.')
      );
      return;
    }

    // Construct FormData with files and metadata
    const formData = new FormData();
    const filesMetaList: any[] = [];

    this.newFiles.forEach((item) => {
      const uniqueId = item.id || crypto.randomUUID();
      const meta = {
        uniqueId,
        cnId: activeCnId,
        cnNumber: activeCnNumber,
        documentType: item.documentType || 'POD',
        documentNumber: item.documentNumber || item.file.name,
        description: item.description || ''
      };
      filesMetaList.push(meta);
      formData.append('files', item.file, item.file.name);
    });

    formData.append('filesMeta', JSON.stringify(filesMetaList));
    formData.append(
      'data',
      JSON.stringify({
        cnId: activeCnId,
        cnNumber: activeCnNumber,
        podStatus: this.podStatus,
        remarks: this.remarks?.trim() || ''
      })
    );

    this.submitting = true;
    this.cdr.markForCheck();

    // Call API: POST cn/save-pod with FormData in body (no query params)
    this.operationsService
      .uploadPod(formData)
      .pipe(
        catchError((err) => {
          // Fallback for dummy API as requested by user
          console.warn('Backend upload returned error or not implemented, falling back to dummy API response:', err);
          return of({
            success: true,
            message: this.t('info.podUploadedSuccessfully', 'POD uploaded successfully.'),
            data: { cnId: activeCnId, cnNumber: activeCnNumber }
          });
        }),
        finalize(() => {
          this.submitting = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (res: any) => {
          this.utilityService.showSuccess(
            res?.message || this.t('info.podUploadedSuccessfully', 'POD uploaded successfully.')
          );
          this.podSaved.emit({
            cnId: activeCnId,
            cnNumber: activeCnNumber,
            podStatus: this.podStatus,
            remarks: this.remarks,
            files: [...this.newFiles]
          });
          this.close();
        },
        error: (err: any) => {
          this.utilityService.showError(
            err?.error?.message || err?.message || 'Failed to upload POD.'
          );
        }
      });
  }

  close(): void {
    this.resetNewFiles();
    this.selectedCnValue = null;
    this.selectedCn = null;
    this.selectedCnId = '';
    this.selectedCnNumber = '';
    this.savedDocuments = [];
    this.visible = false;
    this.visibleChange.emit(false);
    this.closed.emit();
    this.cdr.markForCheck();
  }
}
