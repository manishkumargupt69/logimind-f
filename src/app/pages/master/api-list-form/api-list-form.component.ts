import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from 'src/app/shared/services/common-function.service';
import { CheckboxModule } from 'primeng/checkbox';
import { InputNumberModule } from 'primeng/inputnumber';
import { CalendarModule } from 'primeng/calendar';
import { InputTextarea } from 'primeng/inputtextarea';
import { ChipsModule } from 'primeng/chips';
import { TabViewModule } from 'primeng/tabview';
import { ApiListService } from './api-list-form.service';

// Enums
export enum ApiMethod {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  DELETE = 'DELETE',
  PATCH = 'PATCH',
  HEAD = 'HEAD',
  OPTIONS = 'OPTIONS'
}

export enum RequestType {
  JSON = 'JSON',
  FORM_DATA = 'FORM_DATA',
  URL_ENCODED = 'URL_ENCODED',
  XML = 'XML',
  TEXT = 'TEXT',
  BINARY = 'BINARY'
}

export enum ResponseType {
  JSON = 'JSON',
  XML = 'XML',
  TEXT = 'TEXT',
  HTML = 'HTML',
  BINARY = 'BINARY'
}

export enum AuthType {
  BEARER = 'BEARER',
  BASIC = 'BASIC',
  API_KEY = 'API_KEY',
  OAUTH2 = 'OAUTH2',
  JWT = 'JWT',
  NONE = 'NONE'
}

export enum TestStatus {
  PASSED = 'PASSED',
  FAILED = 'FAILED',
  PENDING = 'PENDING',
  SKIPPED = 'SKIPPED'
}

@Component({
  selector: 'app-api-list-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    ButtonModule,
    DropdownModule,
    CheckboxModule,
    InputNumberModule,
    CalendarModule,
    InputTextarea,
    ChipsModule,
    TabViewModule
  ],
  templateUrl: './api-list-form.component.html',
  styleUrl: './api-list-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ApiListFormComponent implements OnInit {
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  
  // Dropdown Options
  moduleOptions: any[] = [];
  methodOptions: any[] = [];
  requestTypeOptions: any[] = [];
  responseTypeOptions: any[] = [];
  authTypeOptions: any[] = [];
  testStatusOptions: any[] = [];
  categoryOptions: any[] = [
    { label: 'CRUD', value: 'CRUD' },
    { label: 'Report', value: 'Report' },
    { label: 'Integration', value: 'Integration' },
    { label: 'Authentication', value: 'Authentication' },
    { label: 'Utility', value: 'Utility' }
  ];

  addEditType: 'Save' | 'Update' = 'Save';
  isReadOnly = false;
  isEditMode = false;
  apiId: string | null = null;
  apiDetails: any = null;

  endpoints = {
    module: 'api-module/search-api-module'
  };

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private commonFunctionService: CommonFunctionService,
    private apiListService: ApiListService
  ) { }

  ngOnInit(): void {
    this.initializeEnumOptions();
    this.initForm();
    this.loadModuleOptions();
    this.setupDynamicFieldVisibility();

    const state = window.history.state;
    if (state && state.row && state.row.id) {
      this.isEditMode = true;
      this.apiId = state.row.id;
      this.addEditType = 'Update';
      this.getApiDetails(state.row.id);
    } else {
      this.addEditType = 'Save';
    }

    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
  }

  initializeEnumOptions(): void {
    this.methodOptions = Object.values(ApiMethod).map(val => ({
      label: val,
      value: val
    }));

    this.requestTypeOptions = Object.values(RequestType).map(val => ({
      label: val.replace(/_/g, ' '),
      value: val
    }));

    this.responseTypeOptions = Object.values(ResponseType).map(val => ({
      label: val,
      value: val
    }));

    this.authTypeOptions = Object.values(AuthType).map(val => ({
      label: val.replace(/_/g, ' '),
      value: val
    }));

    this.testStatusOptions = Object.values(TestStatus).map(val => ({
      label: val,
      value: val
    }));
  }

  initForm(): void {
    this.editForm = this.fb.group({
      // Basic Info
      moduleId: ['', Validators.required],
      apiName: ['', Validators.required],
      apiCode: ['', Validators.required],
      apiUrl: ['', Validators.required],
      fullUrl: [''],
      method: ['POST', Validators.required],
      description: [''],
      category: [''],
      version: ['v1'],
      displayOrder: [null],

      // Request/Response
      requestType: ['JSON'],
      responseType: ['JSON'],
      requestSchema: [''],
      responseSchema: [''],
      requestExample: [''],
      responseExample: [''],

      // Authentication
      requiresAuth: [true],
      authType: ['BEARER'],
      tokenRequired: [true],

      // Headers
      requiredHeaders: [''],
      optionalHeaders: [''],

      // Parameters
      pathParams: [''],
      queryParams: [''],

      // Documentation
      swaggerPath: [''],
      documentationUrl: [''],
      tags: [[]],

      // Rate Limiting
      rateLimit: [null],
      rateLimitWindow: [null],

      // Performance
      avgResponseTime: [null],
      maxResponseTime: [null],

      // Testing
      testUrl: [''],
      testToken: [''],
      lastTestedAt: [null],
      testStatus: [null],

      // Status & Versioning
      isActive: [true],
      isDeprecated: [false],
      deprecatedAt: [null],
      replacedBy: [''],

      // Access Control
      allowedRoles: [''],
      isPublic: [false],

      // Metadata
      remarks: ['']
    });
  }

  setupDynamicFieldVisibility(): void {
    // Listen to requiresAuth changes
    this.editForm.get('requiresAuth')?.valueChanges.subscribe((requiresAuth) => {
      const authTypeControl = this.editForm.get('authType');
      const tokenRequiredControl = this.editForm.get('tokenRequired');

      if (requiresAuth) {
        authTypeControl?.enable({ emitEvent: false });
        tokenRequiredControl?.enable({ emitEvent: false });
      } else {
        authTypeControl?.disable({ emitEvent: false });
        tokenRequiredControl?.disable({ emitEvent: false });
        authTypeControl?.setValue('NONE', { emitEvent: false });
      }
    });

    // Listen to isDeprecated changes
    this.editForm.get('isDeprecated')?.valueChanges.subscribe((isDeprecated) => {
      const deprecatedAtControl = this.editForm.get('deprecatedAt');
      const replacedByControl = this.editForm.get('replacedBy');

      if (isDeprecated) {
        deprecatedAtControl?.enable({ emitEvent: false });
        replacedByControl?.enable({ emitEvent: false });
      } else {
        deprecatedAtControl?.disable({ emitEvent: false });
        replacedByControl?.disable({ emitEvent: false });
        deprecatedAtControl?.setValue(null, { emitEvent: false });
        replacedByControl?.setValue('', { emitEvent: false });
      }
    });
  }

  getApiDetails(id: string): void {
    if (!id) return;

    const apiPayload = {
      page: 1,
      limit: 10,
      include: {
        module: true
      }
    };

    this.apiListService.detailApi(id, apiPayload).subscribe((res: any) => {
      const apiData = res?.data;
      this.apiDetails = apiData;
      this.patchFormWithInitialValue(apiData);
    });
  }

  patchFormWithInitialValue(initialValue: any): void {
    if (!initialValue) return;

    // Parse JSON fields
    const parseJSON = (field: any) => {
      if (!field) return '';
      if (typeof field === 'string') return field;
      return JSON.stringify(field, null, 2);
    };

    this.editForm.patchValue({
      moduleId: initialValue.moduleId || '',
      apiName: initialValue.apiName || '',
      apiCode: initialValue.apiCode || '',
      apiUrl: initialValue.apiUrl || '',
      fullUrl: initialValue.fullUrl || '',
      method: initialValue.method || 'POST',
      description: initialValue.description || '',
      category: initialValue.category || '',
      version: initialValue.version || 'v1',
      displayOrder: initialValue.displayOrder || null,

      requestType: initialValue.requestType || 'JSON',
      responseType: initialValue.responseType || 'JSON',
      requestSchema: parseJSON(initialValue.requestSchema),
      responseSchema: parseJSON(initialValue.responseSchema),
      requestExample: parseJSON(initialValue.requestExample),
      responseExample: parseJSON(initialValue.responseExample),

      requiresAuth: initialValue.requiresAuth ?? true,
      authType: initialValue.authType || 'BEARER',
      tokenRequired: initialValue.tokenRequired ?? true,

      requiredHeaders: parseJSON(initialValue.requiredHeaders),
      optionalHeaders: parseJSON(initialValue.optionalHeaders),

      pathParams: parseJSON(initialValue.pathParams),
      queryParams: parseJSON(initialValue.queryParams),

      swaggerPath: initialValue.swaggerPath || '',
      documentationUrl: initialValue.documentationUrl || '',
      tags: this.parseTags(initialValue.tags),

      rateLimit: initialValue.rateLimit || null,
      rateLimitWindow: initialValue.rateLimitWindow || null,

      avgResponseTime: initialValue.avgResponseTime || null,
      maxResponseTime: initialValue.maxResponseTime || null,

      testUrl: initialValue.testUrl || '',
      testToken: initialValue.testToken || '',
      lastTestedAt: this.convertToDate(initialValue.lastTestedAt),
      testStatus: initialValue.testStatus || null,

      isActive: initialValue.isActive ?? true,
      isDeprecated: initialValue.isDeprecated ?? false,
      deprecatedAt: this.convertToDate(initialValue.deprecatedAt),
      replacedBy: initialValue.replacedBy || '',

      allowedRoles: parseJSON(initialValue.allowedRoles),
      isPublic: initialValue.isPublic ?? false,

      remarks: initialValue.remarks || ''
    });

    this.editForm.updateValueAndValidity();
  }

  parseTags(tags: any): string[] {
    if (!tags) return [];
    if (Array.isArray(tags)) return tags;
    if (typeof tags === 'string') {
      try {
        const parsed = JSON.parse(tags);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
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

  cleanPayload(payload: any): any {
    const cleaned = Object.fromEntries(
      Object.entries(payload).filter(([key, value]) =>
        value !== null && value !== '' && value !== undefined
      )
    );

    // Convert JSON strings back to objects
    const jsonFields = [
      'requestSchema', 'responseSchema', 'requestExample', 'responseExample',
      'requiredHeaders', 'optionalHeaders', 'pathParams', 'queryParams', 'allowedRoles'
    ];

    jsonFields.forEach(field => {
      if (cleaned[field] && typeof cleaned[field] === 'string') {
        try {
          cleaned[field] = JSON.parse(cleaned[field]);
        } catch {
          // Keep as string if not valid JSON
        }
      }
    });

    // Convert tags array to JSON string
    if (cleaned['tags'] && Array.isArray(cleaned['tags'])) {
      cleaned['tags'] = JSON.stringify(cleaned['tags']);
    }

    return cleaned;
  }

  onSubmit(): void {
    if (!this.editForm.valid) {
      this.utilityService.openSnackBar('Please fill all required fields');
      return;
    }

    const formValue = this.editForm.getRawValue();
    let payload = this.cleanPayload(formValue);

    const request$ = this.isEditMode && this.apiId
      ? this.apiListService.updateApi(this.apiId, payload)
      : this.apiListService.addApi(payload);

    request$.subscribe({
      next: () => {
        this.utilityService.openSnackBar(
          this.isEditMode ? 'API updated successfully' : 'API added successfully'
        );
        this.router.navigate(['/master/api-list']);
      },
      error: (err: any) => {
        const errorMessage = err?.error?.message ||
          `Failed to ${this.isEditMode ? 'update' : 'add'} API.`;
        this.utilityService.openSnackBar(errorMessage);
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/master/api-list']);
  }

  onReset(): void {
    this.editForm.reset({
      method: 'POST',
      requestType: 'JSON',
      responseType: 'JSON',
      requiresAuth: true,
      authType: 'BEARER',
      tokenRequired: true,
      isActive: true,
      isDeprecated: false,
      isPublic: false,
      version: 'v1',
      tags: []
    });
  }

  loadModuleOptions(): void {
    this.apiListService.getModules({}).subscribe((res: any) => {
      this.moduleOptions = (res?.data?.data || []).map((module: any) => ({
        label: module.moduleName,
        value: module.id
      }));
    });
  }

  onModuleDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.module}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'moduleName',
      { sortBy: 'moduleName', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.moduleOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.moduleName,
      }));
    });
  }

  validateJSON(controlName: string): void {
    const control = this.editForm.get(controlName);
    if (control && control.value) {
      try {
        JSON.parse(control.value);
        control.setErrors(null);
      } catch (e) {
        control.setErrors({ invalidJSON: true });
      }
    }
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
}