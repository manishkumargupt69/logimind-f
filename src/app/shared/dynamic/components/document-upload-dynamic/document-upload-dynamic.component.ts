import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { environment } from 'src/environment/environment';
import { FileUploadComponent, UploadedFile } from '@/shared/components/file-upload';
import { DynamicField } from '../../models/dynamic-form.model';

@Component({
  selector: 'app-document-upload-dynamic',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FileUploadComponent],
  templateUrl: './document-upload-dynamic.component.html',
  styleUrls: ['./document-upload-dynamic.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocumentUploadDynamicComponent implements OnInit, OnChanges, OnDestroy {
  @Input() field!: DynamicField;
  @Input() form!: FormGroup;
  @Input() initialValue: Record<string, any> = {};
  @Input() readonly: boolean = false;
  @Input() disabled: boolean = false;

  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();
  private lastFetchedKey = '';

  ngOnInit(): void {
    this.fetchExistingDocumentsIfConfigured();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['field'] || changes['initialValue'] || changes['form']) {
      this.fetchExistingDocumentsIfConfigured();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get control(): FormControl | null {
    return (this.form?.get(this.field?.name) as FormControl) || null;
  }

  get existingFiles(): UploadedFile[] {
    const val = this.control?.value;
    return Array.isArray(val) ? val : [];
  }

  get isReadonly(): boolean {
    return this.readonly || this.field?.config?.editable === false || this.field?.readonly === true;
  }

  get isDisabled(): boolean {
    return this.disabled || this.field?.disabled === true;
  }

  get uploadConfig(): Record<string, any> {
    return this.field?.config || {};
  }

  get documentTypeOptionsConfig(): any {
    return this.field?.config?.['documentTypeOptionsConfig'];
  }

  get docType(): string | null {
    return this.field?.config?.['docType'] ?? null;
  }

  get isDocumentNumberRequired(): boolean {
    return this.field?.config?.['isDocumentNumberRequired'] ?? true;
  }

  get showDateFields(): boolean {
    return Boolean(this.field?.config?.['showDateFields']);
  }

  get showIssueExpiryDate(): boolean {
    return Boolean(this.field?.config?.['showIssueExpiryDate']);
  }

  onFilesChange(files: UploadedFile[]): void {
    if (!this.control) return;

    const normalized = Array.isArray(files)
      ? files.map((file: any) => {
          const originalFile = file instanceof File
            ? file
            : file?.originalFile instanceof File
              ? file.originalFile
              : file?.file instanceof File
                ? file.file
                : file?.fileUpload instanceof File
                  ? file.fileUpload
                  : null;

          const id = file?.id || file?.uniqueId || file?.documentNumber || file?.name || this.generateFileId();

          return {
            ...file,
            id,
            name: file?.name || originalFile?.name || file?.documentName || file?.documentNumber || 'Document',
            size: originalFile?.size ?? file?.size ?? 0,
            type: originalFile?.type ?? file?.type ?? '',
            lastModified: originalFile?.lastModified ?? file?.lastModified ?? Date.now(),
            originalFile,
            documentType: file?.documentType || '',
            documentNumber: file?.documentNumber || file?.documentName || file?.name || '',
            description: file?.description || '',
            attachmentUrl: file?.attachmentUrl || file?.signedUrl || file?.url || '',
            signedUrl: file?.signedUrl || ''
          };
        })
      : [];

    const currentValue = this.existingFiles;
    const isDifferent =
      normalized.length !== currentValue.length ||
      normalized.some((v, i) => {
        const c = currentValue[i] as any;
        return !c ||
          v.documentNumber !== c.documentNumber ||
          v.documentType !== c.documentType ||
          v.description !== c.description ||
          v.id !== c.id ||
          v.size !== c.size;
      });

    if (isDifferent) {
      this.control.setValue(normalized);
      this.control.markAsDirty();
      this.control.markAsTouched();
      this.cdr.markForCheck();
    }
  }

  private fetchExistingDocumentsIfConfigured(): void {
    const fetchEndpoint = this.field?.config?.['fetchEndpoint'];
    const recordId = this.initialValue?.['id'];
    if (!fetchEndpoint || !recordId || !this.control) return;

    const fetchKey = `${this.field.name}:${fetchEndpoint}:${recordId}`;
    if (this.lastFetchedKey === fetchKey) return;
    this.lastFetchedKey = fetchKey;

    const url = `${environment.baseUrls.api}${fetchEndpoint}/${recordId}`;
    const payload = this.field?.config?.['fetchPayload'] || {};

    this.http.post(url, payload).pipe(takeUntil(this.destroy$)).subscribe({
      next: (response: any) => {
        const filesArr = response?.data?.data?.attachments || response?.data?.data?.documents || [];
        this.control?.setValue(Array.isArray(filesArr) ? filesArr : [], { emitEvent: false });
        this.cdr.markForCheck();
      },
      error: () => {
        this.cdr.markForCheck();
      }
    });
  }

  private generateFileId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 11);
  }
}
