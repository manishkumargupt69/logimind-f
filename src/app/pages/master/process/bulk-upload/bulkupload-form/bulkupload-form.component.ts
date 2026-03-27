import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { ConfigService } from '@/pages/master/config/config.service';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from 'src/app/shared/services/common-function.service';
import { CheckboxModule } from 'primeng/checkbox';
import { QuickCodeService } from '@/pages/master/quickCode/quick-code.service';
import { NetworkService } from '@/pages/master/network/network.service';
import { OrgService } from '@/pages/master/org/org.service';
import { ProcessService } from '../../process.service';
import { FileUploadComponent, FileUploadConfig } from '@/shared/components/file-upload';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';

@Component({
  selector: 'app-bulkupload-form',
  standalone: true,
  imports: [
    CommonModule, 
    ReactiveFormsModule, 
    FileUploadComponent, 
    InputTextModule, 
    ButtonModule, 
    DropdownModule, 
    CheckboxModule,
    UiLabelPipe
  ],
  templateUrl: './bulkupload-form.component.html',
  styleUrl: './bulkupload-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class BulkuploadFormComponent implements OnInit {
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  severityOptions: any[] = [];
  addEditType: 'Save' | 'Update' = 'Save';
  isReadOnly = false;
  isEditMode = false;
  ticketId: string | null = null;
  displayDocumentArray: any[] = [];
  uploadedFiles: any[] = [];
  
  endpoints = {
    quickCode: 'quick/search-generalCode',
  };

  fileUploadConfig: FileUploadConfig = {
    maxFileSize: 10,
    allowedFileTypes: ['.xlsx', '.xls'],
    multipleFiles: false,
    showPreview: true,
    showDownload: true,
    showDelete: true,
    viewMode: 'both',
    groupByDocumentType: true
  };

  documentTypeOptionsConfig: any = {
    apiUrl: environment.baseUrls.api + QUICK_CODE_ENDPOINTS.GET_ALL,
    payload: { 
      filters: { codeType: 'ContractDocument' }, 
      sortBy: 'codeValue', 
      sortOrder: 'asc' 
    },
    labelField: 'codeValue',
    valueField: 'id'
  };

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private configService: ConfigService,
    private http: HttpClient,
    private commonFunctionService: CommonFunctionService,
    private processService: ProcessService,
    private quickService: QuickCodeService,
    private networkService: NetworkService,
    private orgService: OrgService
  ) { }

  ngOnInit(): void {
    this.initForm();
    this.loadSeverityOptions();    
    const state = window.history.state;
    if (state && state.row && state.row.id) {
      this.isEditMode = true;
      this.ticketId = state.row.id;
      this.addEditType = 'Update';
      this.getSupportTicketDetails(state.row.id);
    } else {
      this.addEditType = 'Save';
    }

    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
  }

  initForm(): void {
    this.editForm = this.fb.group({
      processType: ['', Validators.required]
    });
  }

  getSupportTicketDetails(id: string): void {
    if (!id) return;

    const apiPayload = {
      page: 1,
      limit: 10,
      include: {
        attachments: true,
        severity: { select: { codeValue: true } }
      }
    };

    this.processService.detailSupportTicket(id, apiPayload).subscribe((res: any) => {
      const ticketData = res?.data?.data || null;
      this.patchFormWithInitialValue(ticketData);
    });
  }

  patchFormWithInitialValue(initialValue: any): void {
    if (!initialValue) return;

    this.editForm.patchValue({
      processType: initialValue.processType || ''
    });

    if (initialValue.attachments && Array.isArray(initialValue.attachments)) {
      this.displayDocumentArray = initialValue.attachments;
    }

    this.editForm.updateValueAndValidity();
  }

  onFilesChange(files: any[]): void {
    const newFiles = files.filter(f => f && f.originalFile);
    if (newFiles && newFiles.length) {
      this.uploadedFiles = newFiles;
    }
  }

  onFilePreview(file: any): void {
    // Implement preview logic if needed
  }

  onFileDownload(file: any): void {
    // Implement download logic if needed
  }

  onFileDelete(fileId: string): void {
    // File deletion is handled in the file-upload component
  }

  cleanPayload(payload: any): any {
    return Object.fromEntries(
      Object.entries(payload).filter(([key, value]) => 
        value !== null && value !== '' && value !== undefined
      )
    );
  }

  onSubmit(): void {
    if (!this.editForm.valid) return;

    const formValue = this.editForm.value;
    let payload = this.cleanPayload(formValue);

    // Prepare FormData
    const formData = new FormData();
    formData.append('data', JSON.stringify(payload));

    // Append files
    this.uploadedFiles.length && (this.uploadedFiles || []).forEach((item, idx) => {
      const uniqueId = item.id;
      const meta = { ...item, uniqueId };
      const fileName = item.originalFile instanceof File ? item.originalFile.name : 'unnamed_blob';
      formData.append('files', item.originalFile, `${uniqueId}_${fileName}`);
      formData.append(`filesMeta`, JSON.stringify(meta));
    });

    // Submit
    const request$ = this.isEditMode && this.ticketId
      ? this.processService.updateSupportTicket(this.ticketId, formData)
      : this.processService.uploadExcel(formData);

    request$.subscribe({
      next: (res: any) => {
        this.utilityService.openSnackBar(
          this.isEditMode ? res?.message : res?.message
        );
        this.router.navigate(['/master/process/support-ticket']);
      },
      error: (err: any) => {
        const errorMessage = err?.error?.message;
        this.utilityService.openSnackBar(errorMessage);
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/master/process/support-ticket']);
  }

  onReset(): void {
    this.editForm.reset();
    this.uploadedFiles = [];
    this.displayDocumentArray = [];
  }

  loadSeverityOptions(): void {
    this.quickService.getQuickCode({
      filters: { codeType: 'SupportTicketSeverity' },
      sortBy: 'codeValue', 
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.severityOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  onSeverityDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'SupportTicketSeverity' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.severityOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }

}