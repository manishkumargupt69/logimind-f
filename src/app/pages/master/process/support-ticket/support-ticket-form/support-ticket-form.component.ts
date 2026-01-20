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
import { DatePicker } from 'primeng/datepicker';
import { FileUploadComponent, FileUploadConfig } from '@/shared/components/file-upload';

@Component({
  selector: 'app-support-ticket-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DatePicker,
    FileUploadComponent,
    InputTextModule,
    ButtonModule,
    DropdownModule,
    CheckboxModule
  ],
  templateUrl: './support-ticket-form.component.html',
  styleUrl: './support-ticket-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class SupportTicketFormComponent implements OnInit {
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  priorityOptions: any[] = [];
  severityOptions: any[] = [];
  statusOptions: any[] = [];
  envOptions: any[] = [];
  userOptions: any[] = [];
  applicationOptions: any[] = [];
  subProcessOptions: any[] = [];
  typeOptions: any[] = [
    { label: 'Bug', value: 'BUG' },
    { label: 'Enhancement', value: 'ENHANCEMENT' }
  ];
  addEditType: 'Save' | 'Update' = 'Save';
  tabularFieldData: { [key: string]: any[] } = {};
  isReadOnly = false;
  isEditMode = false;
  ticketId: string | null = null;
  displayDocumentArray: any[] = [];
  uploadedFiles: any[] = [];

  endpoints = {
    quickCode: 'quick/search-generalCode',
    user: 'user/search-user',
    application: 'applicationMaster/search-applicationMaster',
    subProcess: 'sub-process/search-subProcess'
  };

  fileUploadConfig: FileUploadConfig = {
    maxFileSize: 10,
    allowedFileTypes: ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.xlsx', '.xls'],
    multipleFiles: true,
    showPreview: true,
    showDownload: true,
    showDelete: true,
    viewMode: 'both',
    groupByDocumentType: true
  };

  documentTypeOptionsConfig: any = {
    apiUrl: environment.baseUrl + 'quick/search-generalCode',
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
    this.loadPriorityOptions();
    this.loadSeverityOptions();
    this.loadStatusOptions();
    this.loadEnvOptions();
    this.loadUserOptions();
    this.loadApplicationOptions();
    this.loadSubProcessOptions();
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
      appEnvironmentId: ['', Validators.required],
      appUrl: [''],
      applicationId: ['', Validators.required],
      type: ['', Validators.required],
      typeSummary: ['', Validators.required],
      typeDetails: ['', Validators.required],
      subProcessId: [''],
      priorityId: ['', Validators.required],
      severityId: ['', Validators.required],
      statusId: ['', Validators.required],
      assignedToId: [''],
      dueDate: ['', Validators.required],
      remarks: ['']
    });
  }

  getSupportTicketDetails(id: string): void {
    if (!id) return;

    const apiPayload = {
      page: 1,
      limit: 10,
      include: {
        attachments: true,
        priority: { select: { codeValue: true } },
        severity: { select: { codeValue: true } },
        statusQuick: { select: { codeValue: true } },
        assignedTo: { select: { nameCode: true } }
      }
    };

    // Use detailSupportTicket API from service
    this.processService.detailSupportTicket(id, apiPayload).subscribe((res: any) => {
      const ticketData = res?.data?.data || null;
      this.patchFormWithInitialValue(ticketData);
    });
  }

  patchFormWithInitialValue(initialValue: any): void {
    if (!initialValue) return;

    this.editForm.patchValue({
      appEnvironmentId: initialValue.appEnvironmentId || '',
      appUrl: initialValue.appUrl || '',
      applicationId: initialValue.applicationId || '',
      type: initialValue.type || '',
      typeSummary: initialValue.typeSummary || '',
      typeDetails: initialValue.typeDetails || '',
      subProcessId: initialValue.subProcessId || '',
      priorityId: initialValue.priorityId || null,
      severityId: initialValue.severityId || null,
      statusId: initialValue.statusId || null,
      assignedToId: initialValue.assignedToId || null,
      dueDate: initialValue.dueDate ? this.convertToDate(initialValue.dueDate) : '',
      remarks: initialValue.remarks || ''
    });

    if (initialValue.attachments && Array.isArray(initialValue.attachments)) {
      this.displayDocumentArray = initialValue.attachments;
    }

    this.editForm.updateValueAndValidity();
  }

  convertToDate(value: any): Date | null {
    if (value instanceof Date) {
      return value;
    } else if (typeof value === 'string' || typeof value === 'number') {
      const parsedDate = new Date(value);
      return isNaN(parsedDate.getTime()) ? null : parsedDate;
    }
    return null;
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

  convertDates(obj: any): any {
    if (obj instanceof File || obj instanceof Blob) return obj;
    if (obj && typeof obj === 'object' && obj.fileUpload) return obj;
    if (Array.isArray(obj)) return obj.map(item => this.convertDates(item));

    if (obj && typeof obj === 'object') {
      return Object.fromEntries(
        Object.entries(obj).map(([key, val]) => {
          if (val instanceof Date) return [key, val.toISOString()];
          if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
            return [key, new Date(val).toISOString()];
          }
          return [key, this.convertDates(val)];
        })
      );
    }
    return obj;
  }

  onSubmit(): void {
    if (!this.editForm.valid) return;

    const formValue = this.editForm.value;
    let payload = this.convertDates(this.cleanPayload(formValue));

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
      : this.processService.addSupportTicket(formData);

    request$.subscribe({
      next: () => {
        this.utilityService.openSnackBar(
          this.isEditMode ? 'Support ticket updated successfully' : 'Support ticket added successfully'
        );
        this.router.navigate(['/master/process/support-ticket']);
      },
      error: (err: any) => {
        const errorMessage = err?.error?.message ||
          `Failed to ${this.isEditMode ? 'update' : 'add'} support ticket.`;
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

  loadPriorityOptions(): void {
    this.quickService.getQuickCode({
      filters: { codeType: 'SupportTicketPriority' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.priorityOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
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

  loadStatusOptions(): void {
    this.quickService.getQuickCode({
      filters: { codeType: 'SupportTicketStatus' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.statusOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  loadEnvOptions(): void {
    this.quickService.getQuickCode({
      filters: { codeType: 'SupportTicketStatus' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.envOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  loadUserOptions(): void {
    this.orgService.getUser({}).subscribe((res: any) => {
      this.userOptions = (res?.data?.data || []).map((user: any) => ({
        label: user.nameCode,
        value: user.id
      }));
    });
  }

  loadApplicationOptions(): void {
    this.processService.getApplication({}).subscribe((res: any) => {
      this.applicationOptions = (res?.data?.data || []).map((application: any) => ({
        label: application.applicationName,
        value: application.id
      }));
    });
  }

  loadSubProcessOptions(): void {
    this.processService.getSubProcess({}).subscribe((res: any) => {
      this.subProcessOptions = (res?.data?.data || []).map((subProcess: any) => ({
        label: subProcess.process,
        value: subProcess.id
      }));
    });
  }
  onPriorityDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'SupportTicketPriority' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.priorityOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }

  onSeverityDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.quickCode}`;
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

  onStatusDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'SupportTicketStatus' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.statusOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }

  onEnvDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'SupportTicketStatus' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.envOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }

  onUserDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.user}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.userOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }

  onApplicationDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.application}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'applicationName',
      { sortBy: 'applicationName', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.applicationOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.applicationName,
      }));
    });
  }

  onSubProcessDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.subProcess}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'process',
      { sortBy: 'process', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.subProcessOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.process,
      }));
    });
  }

}