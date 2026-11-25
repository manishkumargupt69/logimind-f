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
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import {
  SortableFilterTableComponent,
  SortableFilterColumn
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

export interface PodFlatRow {
  seq: number;
  id: string;
  cnId: string;
  cnNumber: string;
  documentNumber: string;
  documentType: string;
  description: string;
  attachmentUrl: string;
  signedUrl: string;
  createdBy: string;
  createdByRole: string;
  createdAt: string;
  hasDoc: boolean;
  raw: any;
}

@Component({
  selector: 'app-pod-list-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    DialogModule,
    ButtonModule,
    TooltipModule,
    SortableFilterTableComponent
  ],
  templateUrl: './pod-list-dialog.component.html',
  styleUrl: './pod-list-dialog.component.scss'
})
export class PodListDialogComponent implements OnInit, OnChanges {
  private readonly translationService = inject(TranslationService);
  private readonly utilityService = inject(UtilityService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly datePipe = new DatePipe('en-US');

  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();

  @Input() header = '';
  @Input() referenceNumber = '';
  @Input() data: any[] | null = null;
  @Input() row: any = null;
  @Input() documents: any[] | null = null;
  @Input() cnNumber = '';
  @Input() appendTo: any = 'body';

  processedList: PodFlatRow[] = [];
  podColumns: SortableFilterColumn[] = [];

  podPreviewDialogVisible = false;
  previewSafeUrl: SafeResourceUrl | null = null;
  rawPreviewUrl = '';
  previewDocTitle = '';
  isPreviewPdf = false;
  isPreviewImage = false;

  get dialogHeader(): string {
    if (this.header) {
      return this.header;
    }
    const ref =
      this.referenceNumber ||
      this.row?.cnNumber ||
      this.row?.gcNumber ||
      this.row?.bookingNo ||
      this.row?.bookingNumber ||
      this.cnNumber ||
      '';
    return this.t('label.podList', 'POD List') + (ref ? ' - ' + ref : '');
  }

  ngOnInit(): void {
    this.initColumns();
    this.updateProcessedList();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] || changes['row'] || changes['documents'] || changes['cnNumber'] || changes['referenceNumber']) {
      this.updateProcessedList();
    }
    if (changes['visible'] && this.visible) {
      this.updateProcessedList();
    }
    this.cdr.markForCheck();
  }

  initColumns(): void {
    this.podColumns = [
      { key: 'seq', header: '#', sortable: false, filterable: false, minWidth: '50px', width: '50px', align: 'center' },
      { key: 'cnNumber', header: this.t('label.cnNo', 'CN No.'), sortable: true, filterable: true, minWidth: '130px' },
      { key: 'documentNumber', header: this.t('label.docNumber', 'Document No.'), sortable: true, filterable: true, minWidth: '140px' },
      { key: 'documentType', header: this.t('label.documentType', 'Transaction Document'), sortable: true, filterable: true, minWidth: '160px' },
      { key: 'description', header: this.t('label.description', 'Description'), sortable: true, filterable: true, minWidth: '160px' },
      { key: 'createdBy', header: this.t('label.createdBy', 'Created By'), sortable: true, filterable: true, minWidth: '140px' },
      { key: 'createdAt', header: this.t('label.createdAt', 'Created At'), sortable: true, filterable: true, minWidth: '120px' }
    ];
  }

  open(options?: {
    data?: any[];
    row?: any;
    documents?: any[];
    referenceNumber?: string;
    header?: string;
    cnNumber?: string;
  }): void {
    if (options) {
      if (options.data !== undefined) this.data = options.data;
      if (options.row !== undefined) this.row = options.row;
      if (options.documents !== undefined) this.documents = options.documents;
      if (options.referenceNumber !== undefined) this.referenceNumber = options.referenceNumber;
      if (options.header !== undefined) this.header = options.header;
      if (options.cnNumber !== undefined) this.cnNumber = options.cnNumber;
    }
    this.visible = true;
    this.visibleChange.emit(true);
    this.updateProcessedList();
    this.cdr.markForCheck();
  }

  close(): void {
    this.visible = false;
    this.visibleChange.emit(false);
    this.cdr.markForCheck();
  }

  isDocPdf(doc: any): boolean {
    const target = `${doc?.signedUrl || ''} ${doc?.attachmentUrl || ''} ${doc?.url || ''}`.toLowerCase();
    const docType = (doc?.documentType || doc?.docType || '').toLowerCase();
    const docNumber = (doc?.documentNumber || doc?.docNumber || '').toLowerCase();
    return target.includes('.pdf') || docType === 'pdf' || docNumber.endsWith('.pdf');
  }

  isDocImage(doc: any): boolean {
    const target = `${doc?.signedUrl || ''} ${doc?.attachmentUrl || ''} ${doc?.url || ''}`.toLowerCase();
    const docType = (doc?.documentType || doc?.docType || '').toLowerCase();
    const docNumber = (doc?.documentNumber || doc?.docNumber || '').toLowerCase();
    return (
      target.includes('.jpg') ||
      target.includes('.jpeg') ||
      target.includes('.png') ||
      target.includes('.webp') ||
      target.includes('.gif') ||
      ['jpg', 'jpeg', 'png', 'webp', 'gif', 'image'].includes(docType) ||
      docNumber.endsWith('.jpg') ||
      docNumber.endsWith('.jpeg') ||
      docNumber.endsWith('.png') ||
      docNumber.endsWith('.webp')
    );
  }

  previewPodDoc(doc: any): void {
    const url = doc?.signedUrl || doc?.attachmentUrl || doc?.url || '';
    if (!url) {
      this.utilityService.showWarn(this.t('info.noPreviewAvailable', 'No preview available.'));
      return;
    }

    this.isPreviewPdf = this.isDocPdf(doc);
    this.isPreviewImage = this.isDocImage(doc);
    this.rawPreviewUrl = url;
    this.previewDocTitle = doc?.documentNumber || doc?.documentType || this.t('label.documentPreview', 'Document Preview');
    this.previewSafeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
    this.podPreviewDialogVisible = true;
    this.cdr.markForCheck();
  }

  closePodPreview(): void {
    this.podPreviewDialogVisible = false;
    this.previewSafeUrl = null;
    this.rawPreviewUrl = '';
    this.previewDocTitle = '';
    this.isPreviewPdf = false;
    this.isPreviewImage = false;
    this.cdr.markForCheck();
  }

  private isPodDocument(att: any): boolean {
    if (!att) return false;
    const docType = String(att?.documentType || att?.docType || '').trim().toUpperCase();
    return docType === 'POD';
  }

  private createFlatRow(seq: number, fallbackCn: string, fallbackId: string, att: any): PodFlatRow {
    const cnNumber = att?.cnNumber || att?.gcNumber || fallbackCn || '—';
    const cnId = att?.goodsConsignmentId || att?.gcId || fallbackId || '';
    const signedUrl = att?.signedUrl || att?.url || '';
    const attachmentUrl = att?.attachmentUrl || '';
    const primaryUrl = signedUrl || attachmentUrl;
    const hasDoc = !!(primaryUrl || att?.id);

    return {
      seq: seq,
      id: att?.id || `${cnId || 'doc'}-${seq}`,
      cnId: cnId,
      cnNumber: cnNumber,
      documentNumber: att?.documentNumber || att?.docNumber || att?.number || '—',
      documentType: att?.documentType || att?.docType || 'POD',
      description: att?.description || att?.remark || att?.remarks || '—',
      attachmentUrl: attachmentUrl || signedUrl,
      signedUrl: signedUrl || attachmentUrl,
      createdBy: att?.createdBy || '—',
      createdByRole: att?.createdByRole || '',
      createdAt: att?.createdAt
        ? (this.datePipe.transform(att.createdAt, 'dd-MMM-yyyy') || att.createdAt)
        : '—',
      hasDoc: hasDoc,
      raw: att
    };
  }

  private updateProcessedList(): void {
    const fallbackCn =
      this.cnNumber ||
      this.row?.cnNumber ||
      this.row?.gcNumber ||
      this.row?.number ||
      this.referenceNumber ||
      '';
    const fallbackId =
      this.row?.cnId ||
      this.row?.gcId ||
      this.row?.goodsConsignmentId ||
      this.row?.id ||
      '';

    if (this.data && this.data.length > 0) {
      this.processedList = this.data.map((item: any, index: number) => {
        if (item && item.hasDoc !== undefined && item.seq !== undefined) {
          const signedUrl = item.signedUrl || item.url || '';
          const attachmentUrl = item.attachmentUrl || '';
          return {
            ...item,
            seq: index + 1,
            signedUrl: signedUrl || attachmentUrl,
            attachmentUrl: attachmentUrl || signedUrl
          };
        }
        return this.createFlatRow(index + 1, fallbackCn, fallbackId, item);
      });
      return;
    }

    const docs = (this.documents && this.documents.length > 0)
      ? this.documents
      : (this.row
        ? (Array.isArray(this.row.documents)
          ? this.row.documents
          : (Array.isArray(this.row.podDocuments)
            ? this.row.podDocuments
            : (Array.isArray(this.row.attachments) ? this.row.attachments : [])))
        : []);

    if (docs.length > 0) {
      this.processedList = docs.map((item: any, index: number) =>
        this.createFlatRow(index + 1, fallbackCn, fallbackId, item)
      );
      return;
    }

    this.processedList = [];
  }
}
