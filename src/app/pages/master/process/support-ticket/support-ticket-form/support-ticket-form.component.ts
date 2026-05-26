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
import { FileUploadConfig, SimpleDocumentUploadComponent } from '@/shared/components/simple-document-upload/simple-document-upload.component';
import { combineLatest } from 'rxjs';
import { distinctUntilChanged, debounceTime } from 'rxjs/operators';
import { TextareaModule } from 'primeng/textarea';
import { EditorModule } from 'primeng/editor';

@Component({
  selector: 'app-support-ticket-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, SimpleDocumentUploadComponent, InputTextModule, ButtonModule, DropdownModule, CheckboxModule, TextareaModule, EditorModule],
  templateUrl: './support-ticket-form.component.html',
  styleUrl: './support-ticket-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class SupportTicketFormComponent implements OnInit {
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  private readonly currentUserId: string = this.resolveCurrentUserId();
  priorityOptions: any[] = [];
  severityOptions: any[] = [];
  envOptions: any[] = [];
  userOptions: any[] = [];
  applicationOptions: any[] = [];
  departmentOptions: any[] = [];
  subProcessOptions: any[] = [];
  processOptions: any[] = [];
  problemOptions: any[] = [];
  typeOptions: any[] = [
    { label: 'Bug', value: 'BUG' },
    { label: 'Enhancement', value: 'ENHANCEMENT' },
    { label: 'Data Request', value: 'DATA_REQUEST' },
    { label: 'Other', value: 'OTHER' }
  ];
  addEditType: 'Save' | 'Update' = 'Save';
  tabularFieldData: { [key: string]: any[] } = {};
  isReadOnly = false;
  isEditMode = false;
  ticketId: string | null = null;
  displayDocumentArray: any[] = [];
  uploadedFiles: any[] = [];
  selectedApplicationData: any = null;

  // New properties for view mode
  ticketDetails: any = null;
  assignedToName: string = '';
  statusName: string = '';
  ticketHistory: any[] = [];
  ticketNumber: string = '';
  showHistoryDialog: boolean = false;
  selectedHistoryChanges: any[] = [];

  endpoints = {
    quickCode: 'quick/search-generalCode',
    user: 'user/search-user',
    application: 'applicationMaster/search-applicationMaster',
    subProcess: 'sub-process/search-sub-Process',
    process: 'process/search-process',
    department: 'department/search-department',
    problemType: 'problem-type/search-problem-type',
    employee: 'employee/search-employee'
  };

  fileUploadConfig: FileUploadConfig = {
    maxFileSize: 25, // in MB
    allowedFileTypes: ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.xlsx', '.xls'],
    multipleFiles: true,
    showPreview: true,
    showDownload: true,
    showDelete: true,
    viewMode: 'both',
    groupByDocumentType: true
  };

  // documentTypeOptionsConfig: any = {
  //   apiUrl: environment.baseUrls.api + 'quick/search-generalCode',
  //   payload: {
  //     filters: { codeType: 'ContractDocument' },
  //     sortBy: 'codeValue',
  //     sortOrder: 'asc'
  //   },
  //   labelField: 'codeValue',
  //   valueField: 'id'
  // };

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
    this.loadDepartmentOptions();
    this.loadEnvOptions();
    this.initializeReportedByField();
    this.loadApplicationOptions();
    this.setupConditionalValidations();

    this.editForm.get('departmentId')?.valueChanges.subscribe((departmentId) => {
      if (departmentId) {
        this.loadProcessOptions(departmentId);
        this.editForm.get('processId')?.setValue(null);
      } else {
        this.processOptions = [];
        this.editForm.get('processId')?.setValue(null);
      }
    });
    // Listen to processId changes
    this.editForm.get('processId')?.valueChanges.subscribe((processId) => {
      if (processId) {
        this.loadSubProcessOptions(processId);
        this.editForm.get('subProcessId')?.setValue(null);
      } else {
        this.subProcessOptions = [];
        this.editForm.get('subProcessId')?.setValue(null);
      }
    });
    combineLatest([this.editForm.get('departmentId')!.valueChanges, this.editForm.get('processId')!.valueChanges]).subscribe(([departmentId, processId]) => {
      if (departmentId && processId) {
        this.loadProblemTypeOptions();
      }
    });

    this.setupAppUrlAutoPopulation();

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
      referenceNumber: [''],
      reportedById: [this.currentUserId || null, Validators.required],
      appEnvironmentId: [''],
      appUrl: [''],
      applicationId: [''],
      type: ['', Validators.required],
      typeSummary: ['', Validators.required],
      typeDetails: ['', Validators.required],
      processId: ['', Validators.required],
      subProcessId: [''],
      departmentId: ['', Validators.required],
      priorityId: ['', Validators.required],
      severityId: ['', Validators.required],
      remarks: [''],
      problemTypeId: ['', Validators.required]
    });
  }

  setupAppUrlAutoPopulation(): void {
    this.editForm.get('applicationId')?.valueChanges.subscribe((appId) => {
      const envId = this.editForm.get('appEnvironmentId')?.value;
      if (appId && envId) {
        this.populateAppUrl(envId, appId);
      } else if (!appId) {
        this.editForm.patchValue({ appUrl: '' }, { emitEvent: false });
      }
    });

    // Listen to appEnvironmentId changes
    this.editForm.get('appEnvironmentId')?.valueChanges.subscribe((envId) => {
      const appId = this.editForm.get('applicationId')?.value;
      if (envId && appId) {
        this.populateAppUrl(envId, appId);
      } else if (!envId) {
        this.editForm.patchValue({ appUrl: '' }, { emitEvent: false });
      }
    });
  }

  setupConditionalValidations(): void {
    // Listen to applicationId changes to make appEnvironmentId and appUrl mandatory
    this.editForm.get('applicationId')?.valueChanges.subscribe((applicationId) => {
      const appEnvControl = this.editForm.get('appEnvironmentId');
      const appUrlControl = this.editForm.get('appUrl');

      if (applicationId) {
        appEnvControl?.setValidators([Validators.required]);
        appUrlControl?.setValidators([Validators.required]);
      } else {
        appEnvControl?.clearValidators();
        appUrlControl?.clearValidators();
      }
      appEnvControl?.updateValueAndValidity({ emitEvent: false });
      appUrlControl?.updateValueAndValidity({ emitEvent: false });
    });
  }

  populateAppUrl(envId: string, appId: string): void {
    // First, get the environment codeValue
    const selectedEnv = this.envOptions.find((env) => env.value === envId);

    if (!selectedEnv) {
      console.warn('Environment not found in options');
      return;
    }

    // Fetch application details to get URLs
    this.processService
      .getApplication({
        filters: { id: { equals: appId } },
        page: 1,
        limit: 1
      })
      .subscribe({
        next: (res: any) => {
          const appData = res?.data?.data?.[0];

          if (!appData) {
            console.warn('Application data not found');
            return;
          }

          this.selectedApplicationData = appData;

          let urlToSet = '';

          // Map environment codeValue to corresponding URL field
          const envCodeValue = selectedEnv.label?.toLowerCase().trim();

          if (envCodeValue === 'dev' || envCodeValue === 'development') {
            urlToSet = appData.applicationDevURL || '';
          } else if (envCodeValue === 'prod' || envCodeValue === 'production') {
            urlToSet = appData.applicationProdURL || '';
          } else if (envCodeValue === 'test' || envCodeValue === 'staging' || envCodeValue === 'uat') {
            urlToSet = appData.applicationStagingURL || '';
          }

          this.editForm.patchValue({ appUrl: urlToSet }, { emitEvent: false });
        },
        error: (err) => {
          console.error('Error fetching application:', err);
        }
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
        // statusQuick: { select: { codeValue: true } },
        assignedTo: { select: { nameCode: true } },
        process: { select: { nameCode: true } },
        subProcess: { select: { nameCode: true } },
        department: { select: { nameCode: true } },
        problemType: { select: { name: true } },
        resolvedBy: { select: { id: true, nameCode: true, email: true} },
        reportedBy: { select: { id: true, nameCode: true } },
        history: {
          include: {
            changedByUser: { select: { nameCode: true } }
          }
        }
      }
    };

    // Use detailSupportTicket API from service
    this.processService.detailSupportTicket(id, apiPayload).subscribe((res: any) => {
      const ticketData = res?.data;
      this.ticketDetails = ticketData;

      // Extract view-only information
      this.ticketNumber = ticketData?.ticketNumber || '';
      this.assignedToName = ticketData?.assignedTo?.nameCode || '';
      this.statusName = ticketData?.status?.codeValue || '';
      this.ticketHistory = ticketData?.history?.sort((a: any, b: any) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()) || [];

      this.patchFormWithInitialValue(ticketData);
    });
  }

  patchFormWithInitialValue(initialValue: any): void {
    if (!initialValue) return;

    if (initialValue.reportedBy) {
      this.userOptions = [
        {
          label: initialValue.reportedBy.nameCode,
          value: initialValue.reportedBy.id
        }
      ];
    } else if (initialValue.reportedById) {
      this.configService
        .getEmployee({
          filters: { id: { equals: initialValue.reportedById } },
          limit: 1,
          page: 1
        })
        .subscribe((res: any) => {
          const user = res?.data?.data?.[0];
          if (user) {
            this.userOptions = [
              {
                label: user.nameCode,
                value: user.id
              }
            ];
          }
        });
    }

    // Patch non-dependent fields first
    this.editForm.patchValue(
      {
        referenceNumber: initialValue.referenceNumber || '',
        reportedById: initialValue.reportedById || this.currentUserId || null,
        appEnvironmentId: initialValue.appEnvironmentId || '',
        appUrl: initialValue.appUrl || '',
        applicationId: initialValue.applicationId || '',
        type: initialValue.type || '',
        typeSummary: initialValue.typeSummary || '',
        typeDetails: initialValue.typeDetails || '',
        priorityId: initialValue.priorityId || null,
        severityId: initialValue.severityId || null,
        remarks: initialValue.remarks || ''
      },
      { emitEvent: false }
    );

    // Handle cascading dropdowns
    if (initialValue.departmentId) {
      this.processService
        .getProcess({
          filters: { departmentId: { equals: initialValue.departmentId } },
          sortBy: 'nameCode',
          sortOrder: 'asc'
        })
        .subscribe((res: any) => {
          this.processOptions = (res?.data?.data || []).map((process: any) => ({
            label: process.nameCode,
            value: process.id
          }));

          // Now patch department and process
          this.editForm.patchValue(
            {
              departmentId: initialValue.departmentId,
              processId: initialValue.processId
            },
            { emitEvent: false }
          );

          // Load sub-processes if processId exists
          if (initialValue.processId) {
            this.processService
              .getSubProcessForm({
                filters: { processId: { equals: initialValue.processId } },
                sortBy: 'nameCode',
                sortOrder: 'asc'
              })
              .subscribe((subRes: any) => {
                this.subProcessOptions = (subRes?.data?.data || []).map((item: any) => ({
                  label: item.nameCode,
                  value: item.id
                }));

                // Patch sub-process
                this.editForm.patchValue(
                  {
                    subProcessId: initialValue.subProcessId,
                    problemTypeId: initialValue.problemTypeId
                  },
                  { emitEvent: false }
                );

                // Load problem types
                this.loadProblemTypeOptions();
              });
          }
        });
    }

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

  // In your support-ticket-form.component.ts
  onFilesChange(files: any[]): void {
    const newFiles = files.filter((f) => f && f.originalFile);
    if (newFiles && newFiles.length) {
      // Add metadata from parent form if needed
      this.uploadedFiles = newFiles.map((file) => ({
        ...file,
        documentType: 'SUPPORT_TICKET',
        documentNumber: 'TKT101',
        description: 'Support ticket attachment'
      }));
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
    // Remove problemTypeId from payload as it's only for UI
    // const cleanedPayload = payload;

    return Object.fromEntries(Object.entries(payload).filter(([key, value]) => value !== null && value !== '' && value !== undefined));
  }

  onSubmit(): void {
    if (!this.editForm.valid) return;

    const formValue = this.editForm.value;
    let payload = this.cleanPayload(formValue);

    // Prepare FormData
    const formData = new FormData();
    formData.append('data', JSON.stringify(payload));

    // Append files
    this.uploadedFiles.length &&
      (this.uploadedFiles || []).forEach((item, idx) => {
        const uniqueId = item.id;
        const meta = { ...item, uniqueId };
        const fileName = item.originalFile instanceof File ? item.originalFile.name : 'unnamed_blob';
        formData.append('files', item.originalFile, `${uniqueId}_${fileName}`);
        formData.append(`filesMeta`, JSON.stringify(meta));
      });

    // Submit
    const request$ = this.isEditMode && this.ticketId ? this.processService.updateSupportTicket(this.ticketId, formData) : this.processService.addSupportTicket(formData);

    request$.subscribe({
      next: () => {
        this.utilityService.showSuccess(this.isEditMode ? 'Data updated successfully' : 'Data added successfully');
        this.router.navigate(['/master/process/support-ticket']);
      },
      error: (err: any) => {
        const errorMessage = err?.error?.message || `Failed to ${this.isEditMode ? 'update' : 'add'} support ticket.`;
        this.utilityService.showError(errorMessage);
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/master/process/support-ticket']);
  }

  onReset(): void {
    this.editForm.reset();
    if (!this.isEditMode && this.currentUserId) {
      this.editForm.patchValue({ reportedById: this.currentUserId }, { emitEvent: false });
    }
    this.uploadedFiles = [];
    this.displayDocumentArray = [];
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  parseHistoryChanges(changes: any): any {
    try {
      if (typeof changes === 'string') {
        return JSON.parse(changes);
      }
      return changes || {};
    } catch (e) {
      return { action: changes };
    }
  }

  openHistoryDialog(changes: any): void {
    const parsedChanges = this.parseHistoryChanges(changes);
    this.selectedHistoryChanges = [];

    Object.keys(parsedChanges).forEach((key) => {
      if (key === 'action' || key === 'ticketNumber') return;

      const change = parsedChanges[key];

      if (typeof change === 'object' && change !== null) {
        if (change.from !== undefined || change.to !== undefined) {
          this.selectedHistoryChanges.push({
            field: this.formatFieldName(key),
            from: change.from ?? 'N/A',
            to: change.to ?? 'N/A'
          });
        }
      } else {
        this.selectedHistoryChanges.push({
          field: this.formatFieldName(key),
          from: 'N/A',
          to: change ?? 'N/A'
        });
      }
    });

    this.showHistoryDialog = true;
  }

  formatFieldName(fieldName: string): string {
    // Convert camelCase to Title Case with spaces
    return fieldName
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  }

  closeHistoryDialog(): void {
    this.showHistoryDialog = false;
    this.selectedHistoryChanges = [];
  }

  loadProblemTypeOptions(): void {
    const processId = this.editForm.get('processId')?.value;
    const departmentId = this.editForm.get('departmentId')?.value;

    if (!processId || !departmentId) {
      this.problemOptions = [];
      return;
    }

    this.processService
      .getProblemType({
        filters: { processId, departmentId }
      })
      .subscribe((res: any) => {
        const data = res?.data?.data || [];

        this.problemOptions = data.map((item: any) => ({
          label: item.name,
          value: item.id
        }));
      });
  }

  loadPriorityOptions(): void {
    this.quickService
      .getQuickCode({
        filters: { codeType: 'Priority' },
        sortBy: 'codeValue',
        sortOrder: 'asc'
      })
      .subscribe((res: any) => {
        this.priorityOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.codeValue,
          value: item.id
        }));
      });
  }

  loadSeverityOptions(): void {
    this.quickService
      .getQuickCode({
        filters: { codeType: 'SupportTicketSeverity' },
        sortBy: 'codeValue',
        sortOrder: 'asc'
      })
      .subscribe((res: any) => {
        this.severityOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.codeValue,
          value: item.id
        }));
      });
  }

  loadEnvOptions(): void {
    this.quickService
      .getQuickCode({
        filters: { codeType: 'AppEnv' },
        sortBy: 'codeValue',
        sortOrder: 'asc'
      })
      .subscribe((res: any) => {
        this.envOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.codeValue,
          value: item.id
        }));
      });
  }

  initializeReportedByField(): void {
    const state = window.history.state;
    const isEdit = !!(state && state.row && state.row.id);

    if (!isEdit && this.currentUserId) {
      this.configService
        .getEmployee({
          page: 1,
          limit: 10,
          sortBy: 'nameCode',
          sortOrder: 'asc'
        })
        .subscribe((res: any) => {
          this.userOptions = (res?.data?.data || []).map((user: any) => ({
            label: user.nameCode,
            value: user.id
          }));
          this.editForm.patchValue({ reportedById: this.currentUserId }, { emitEvent: false });
        });
    }
  }

  private resolveCurrentUserId(): string {
    try {
      const loginInfoRaw = localStorage.getItem('loginInfo');
      const loginInfo = loginInfoRaw ? JSON.parse(loginInfoRaw) : {};
      return loginInfo?.userData?.id || loginInfo?.userData?.userId || loginInfo?.userData?.username || '';
    } catch {
      return '';
    }
  }

  loadApplicationOptions(): void {
    this.processService.getApplication({}).subscribe((res: any) => {
      this.applicationOptions = (res?.data?.data || []).map((application: any) => ({
        label: application.applicationName,
        value: application.id
      }));
    });
  }

  loadDepartmentOptions(): void {
    this.orgService.getDepartment({}).subscribe((res: any) => {
      this.departmentOptions = (res?.data?.data || []).map((department: any) => ({
        label: department.nameCode,
        value: department.id
      }));
    });
  }

  loadProcessOptions(departmentId?: string) {
    const payload: any = {
      sortBy: 'nameCode',
      sortOrder: 'asc'
    };
    if (departmentId) {
      payload.filters = { departmentId: { equals: departmentId } };
    }
    this.processService.getProcess(payload).subscribe((res: any) => {
      this.processOptions = (res?.data?.data || []).map((process: any) => ({
        label: process.nameCode,
        value: process.id
      }));
    });
  }

  loadSubProcessOptions(processId?: string) {
    const params: any = {
      sortBy: 'nameCode',
      sortOrder: 'asc'
    };
    if (processId) {
      params.filters = { processId: { equals: processId } };
    }
    this.processService.getSubProcessForm(params).subscribe((res: any) => {
      this.subProcessOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  onProblemTypeDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.problemType}`;
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'name', { sortBy: 'name', sortOrder: 'asc' }).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.subProcessOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.name
      }));
    });
  }

  onPriorityDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'codeValue', { filters: { codeType: 'Priority' }, sortBy: 'codeValue', sortOrder: 'asc' }).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.priorityOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue
      }));
    });
  }

  onSeverityDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'codeValue', { filters: { codeType: 'SupportTicketSeverity' }, sortBy: 'codeValue', sortOrder: 'asc' }).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.severityOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue
      }));
    });
  }

  onEnvDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'codeValue', { filters: { codeType: 'AppEnv' }, sortBy: 'codeValue', sortOrder: 'asc' }).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.envOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue
      }));
    });
  }

  onUserDropdownShow(): void {
    this.configService
      .getEmployee({
        page: 1,
        limit: 10,
        sortBy: 'nameCode',
        sortOrder: 'asc'
      })
      .subscribe((res: any) => {
        const arr = res?.data?.data || [];
        const loadedOptions = arr.map((user: any) => ({
          label: user.nameCode,
          value: user.id
        }));

        const selectedId = this.editForm.get('reportedById')?.value;
        if (selectedId) {
          const exists = loadedOptions.some((opt: any) => opt.value === selectedId);
          if (!exists) {
            const prefilledOpt = this.userOptions.find((opt: any) => opt.value === selectedId);
            if (prefilledOpt) {
              this.userOptions = [prefilledOpt, ...loadedOptions];
              return;
            }
          }
        }
        this.userOptions = loadedOptions;
      });
  }

  onUserDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.employee}`;
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'nameCode', { sortBy: 'nameCode', sortOrder: 'asc' }).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      const newOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode
      }));

      const selectedId = this.editForm.get('reportedById')?.value;
      if (selectedId) {
        const exists = newOptions.some((opt: any) => opt.value === selectedId);
        if (!exists) {
          const prefilledOpt = this.userOptions.find((opt: any) => opt.value === selectedId);
          if (prefilledOpt) {
            this.userOptions = [prefilledOpt, ...newOptions];
            return;
          }
        }
      }
      this.userOptions = newOptions;
    });
  }

  onApplicationDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.application}`;
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'applicationName', { sortBy: 'applicationName', sortOrder: 'asc' }).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.applicationOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.applicationName
      }));
    });
  }

  onDepartmentDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.department}`;
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'nameCode', { sortBy: 'nameCode', sortOrder: 'asc' }).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.departmentOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode
      }));
    });
  }

  onSubProcessDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.subProcess}`;
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'nameCode', { sortBy: 'nameCode', sortOrder: 'asc' }).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.subProcessOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode
      }));
    });
  }

  onProcessDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.process}`;
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'nameCode', { sortBy: 'nameCode', sortOrder: 'asc' }).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.processOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode
      }));
    });
  }
}
