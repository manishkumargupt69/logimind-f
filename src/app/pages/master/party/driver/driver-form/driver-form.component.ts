import { TranslationService } from '@/core/i18n/translation.service';
import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DatePickerModule } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { DropdownOptionsConfig, FileUploadComponent, FileUploadConfig, UploadedFile } from '@/shared/components/file-upload';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { MobileCountryInputComponent } from '@/shared/components/mobile-country-input/mobile-country-input.component';
import { StepperComponent } from '@/shared/components/stepper/stepper.component';
import type { StepChangeEvent, StepItem } from '@/shared/components/stepper/stepper.interfaces';
import { PartyService } from '../../party.service';

type DriverFormMode = 'add' | 'edit' | 'view';

interface DriverField {
  control: string;
  labelKey: string;
  labelFallback: string;
  placeholderKey?: string;
  placeholderFallback?: string;
  type: 'text' | 'email' | 'date' | 'checkbox' | 'textarea' | 'lazy';
  required?: boolean;
  colClass?: string;
  endpoint?: string;
  optionLabel?: string;
  optionValue?: string;
  labelField?: string;
  payload?: Record<string, unknown>;
  dependsOn?: string;
  selectedKey?: string;
  uppercase?: boolean;
  numbersOnly?: boolean;
  maxLength?: number;
  visibleWhen?: () => boolean;
  responseTransform?: (res: any) => any[];
}

@Component({
  selector: 'app-driver-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    TextareaModule,
    CheckboxModule,
    DatePickerModule,
    ButtonModule,
    StepperComponent,
    LazyDropdownComponent,
    FileUploadComponent,
    MobileCountryInputComponent],
  templateUrl: './driver-form.component.html',
  styleUrl: './driver-form.component.scss',
  encapsulation: ViewEncapsulation.None
})

export class DriverFormComponent {
readonly translationService = inject(TranslationService);
readonly t = this.translationService.translate.bind(this.translationService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly partyService = inject(PartyService);
  private readonly utilityService = inject(UtilityService);

  readonly apiBaseUrl = environment.baseUrls.api;
  readonly quickCodeEndpoint = `${this.apiBaseUrl}quick/search-generalCode`;
  readonly countryEndpoint = `${this.apiBaseUrl}country/search-country`;
  readonly stateEndpoint = `${this.apiBaseUrl}state/search-state`;
  readonly cityEndpoint = `${this.apiBaseUrl}city/search-city`;
  readonly postalCodeEndpoint = `${this.apiBaseUrl}postalCode/search-postalCode`;
  readonly vehicleEndpoint = `${this.apiBaseUrl}vehicle/search-vehicle`;

  driverForm!: FormGroup;
  currentStep = 1;
  mode: DriverFormMode = 'add';
  driverId: string | null = null;
  // returnUrl = '/master/party/driver';
  uploadedFiles: any[] = [];
  displayDocumentArray: any[] = [];

  steps: StepItem[] = [
    { label: 'Driver Information' },
    { label: 'Documents' }
  ];

  fileUploadConfig: FileUploadConfig = {
    maxFileSize: 10,
    allowedFileTypes: ['.pdf', '.doc', '.jpg', '.jpeg', '.png', '.docx'],
    multipleFiles: true,
    showPreview: true,
    showDownload: true,
    showDelete: true,
    viewMode: 'both',
    groupByDocumentType: true
  };

  documentTypeOptionsConfig: DropdownOptionsConfig = {
    apiUrl: environment.baseUrls.api + 'quick/search-generalCode',
    payload: {
      filters: { codeType: 'DocumentType' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    },
    labelField: 'codeValue',
    valueField: 'id'
  };

  selectedOptions: Record<string, Record<string, unknown> | null> = {};

  ngOnInit(): void {
    this.initForm();
    this.bindConditionalValidators();
    this.bindDependentDropdowns();
    this.resolveNavigationState();
  }

  get isReadOnly(): boolean {
    return this.mode === 'view';
  }

  get actionLabelKey(): string {
    return this.mode === 'edit' ? 'buttons.update' : 'buttons.save';
  }

  get actionLabelFallback(): string {
    return this.mode === 'edit' ? 'Update' : 'Save';
  }

  get isEditMode(): boolean {
    return this.mode === 'edit';
  }

  get licenseVerified(): boolean {
    return !!this.driverForm?.get('licenseVerified')?.value;
  }

  get autoCodeGenerated(): boolean {
    return !!this.driverForm?.get('autoCodeGenerated')?.value;
  }

  postalResponseTransform = (res: any) => {
    const areas = res?.data?.data?.flatMap((p: any) => p.area || []) || [];
    return areas.sort((a: any, b: any) => a.code.localeCompare(b.code));
  };

  readonly sections: { titleKey: string; titleFallback: string; fields: DriverField[] }[] = [
    {
      titleKey: 'group.basicInformation',
      titleFallback: 'Basic Information',
      fields: [
        { control: 'autoCodeGenerated', labelKey: 'label.autoCodeGenerated', labelFallback: 'Auto Code Generated', type: 'checkbox', colClass: 'col-span-12 md:col-span-3' },
        { control: 'code', labelKey: 'label.code', labelFallback: 'Code', placeholderKey: 'placeholder.code', placeholderFallback: 'e.g. CODE-101', type: 'text', required: true, uppercase: true, visibleWhen: () => !this.autoCodeGenerated },
        { control: 'name', labelKey: 'label.name', labelFallback: 'Name', placeholderKey: 'placeholder.name', placeholderFallback: 'Enter Name', type: 'text', required: true },
        { control: 'dateOfBirth', labelKey: 'label.dob', labelFallback: 'DOB', placeholderKey: 'placeholder.selectDob', placeholderFallback: 'Select DOB', type: 'date' },
        { control: 'mobile', labelKey: 'label.mobile', labelFallback: 'Mobile', type: 'text', required: true },
        { control: 'email', labelKey: 'label.email', labelFallback: 'Email', placeholderKey: 'placeholder.email', placeholderFallback: 'e.g. example@email.com', type: 'email' },
        { control: 'alternateContact1', labelKey: 'label.alternateContact1', labelFallback: 'Alternate Contact 1', placeholderKey: 'placeholder.alternateContact', placeholderFallback: 'Enter alternate contact', type: 'text', numbersOnly: true, maxLength: 10 },
        { control: 'alternateContact2', labelKey: 'label.alternateContact2', labelFallback: 'Alternate Contact 2', placeholderKey: 'placeholder.alternateContact', placeholderFallback: 'Enter alternate contact', type: 'text', numbersOnly: true, maxLength: 10 }
      ]
    },
    {
      titleKey: 'group.licenseDetails',
      titleFallback: 'License Details',
      fields: [
        { control: 'licenseNumber', labelKey: 'label.licenseNumber', labelFallback: 'License Number', placeholderKey: 'placeholder.licenseNumber', placeholderFallback: 'Enter License Number', type: 'text', required: true, uppercase: true },
        { control: 'licenseVerified', labelKey: 'label.licenseVerified', labelFallback: 'License Verified', type: 'checkbox', colClass: 'col-span-12 md:col-span-3' },
        { control: 'licenseTypeId', labelKey: 'label.licenseType', labelFallback: 'License Type', placeholderKey: 'placeholder.licenseType', placeholderFallback: 'Select License Type', type: 'lazy', endpoint: this.quickCodeEndpoint, payload: this.quickPayload('VehicleType'), optionLabel: 'codeValue', optionValue: 'id', labelField: 'codeValue', selectedKey: 'licenseType', visibleWhen: () => this.licenseVerified },
        { control: 'licenseIssueDate', labelKey: 'label.licenseIssueDate', labelFallback: 'License Issue Date', placeholderKey: 'placeholder.licenseIssueDate', placeholderFallback: 'Select Issue Date', type: 'date', visibleWhen: () => this.licenseVerified },
        { control: 'licenseValidTill', labelKey: 'label.licenseValidTill', labelFallback: 'License Valid Till', placeholderKey: 'placeholder.licenseValidTill', placeholderFallback: 'Select Expiry Date', type: 'date', visibleWhen: () => this.licenseVerified },
        { control: 'licenseAuthority', labelKey: 'label.licenseAuthority', labelFallback: 'License Authority', placeholderKey: 'placeholder.licenseAuthority', placeholderFallback: 'Enter License Authority', type: 'text', uppercase: true, visibleWhen: () => this.licenseVerified },
        { control: 'licenseAddress', labelKey: 'label.address', labelFallback: 'Address', placeholderKey: 'placeholder.address', placeholderFallback: 'Enter Address', type: 'text', visibleWhen: () => this.licenseVerified }
      ]
    },
    {
      titleKey: 'group.permanentAddressDetails',
      titleFallback: 'Permanent Address Details',
      fields: [
        { control: 'permAddressLine1', labelKey: 'label.address1', labelFallback: 'Address 1', placeholderKey: 'placeholder.address1', placeholderFallback: 'Enter Address 1', type: 'text' },
        { control: 'permAddressLine2', labelKey: 'label.address2', labelFallback: 'Address 2', placeholderKey: 'placeholder.address2', placeholderFallback: 'Enter Address 2', type: 'text' },
        { control: 'permCountryId', labelKey: 'label.countryCode', labelFallback: 'Country', placeholderKey: 'placeholder.country', placeholderFallback: 'Select Country', type: 'lazy', endpoint: this.countryEndpoint, payload: this.nameCodePayload(), optionLabel: 'nameCode', optionValue: 'id', labelField: 'nameCode', selectedKey: 'permCountry', visibleWhen: () => false },
        { control: 'permStateId', labelKey: 'label.stateName', labelFallback: 'State', placeholderKey: 'placeholder.state', placeholderFallback: 'Select State', type: 'lazy', endpoint: this.stateEndpoint, payload: {}, optionLabel: 'nameCode', optionValue: 'id', labelField: 'nameCode', selectedKey: 'permState', dependsOn: 'permCountryId' },
        { control: 'permCityId', labelKey: 'label.cityName', labelFallback: 'City', placeholderKey: 'placeholder.city', placeholderFallback: 'Select City', type: 'lazy', endpoint: this.cityEndpoint, payload: {}, optionLabel: 'name', optionValue: 'id', labelField: 'name', selectedKey: 'permCity', dependsOn: 'permStateId' },
        { control: 'permPincodeId', labelKey: 'label.postalCode', labelFallback: 'Postal Code', placeholderKey: 'placeholder.postalCode', placeholderFallback: 'Select Postal Code', type: 'lazy', endpoint: this.postalCodeEndpoint, payload: {}, optionLabel: 'code', optionValue: 'id', labelField: 'code', selectedKey: 'permPincode', dependsOn: 'permCityId', responseTransform: this.postalResponseTransform, }
      ]
    },
    {
      titleKey: 'group.temporaryAddressDetails',
      titleFallback: 'Temporary Address Details',
      fields: [
        { control: 'tempAddressLine1', labelKey: 'label.address1', labelFallback: 'Address 1', placeholderKey: 'placeholder.address1', placeholderFallback: 'Enter Address 1', type: 'text' },
        { control: 'tempAddressLine2', labelKey: 'label.address2', labelFallback: 'Address 2', placeholderKey: 'placeholder.address2', placeholderFallback: 'Enter Address 2', type: 'text' },
        { control: 'tempCountryId', labelKey: 'label.countryCode', labelFallback: 'Country', placeholderKey: 'placeholder.country', placeholderFallback: 'Select Country', type: 'lazy', endpoint: this.countryEndpoint, payload: this.nameCodePayload(), optionLabel: 'nameCode', optionValue: 'id', labelField: 'nameCode', selectedKey: 'tempCountry' },
        { control: 'tempStateId', labelKey: 'label.stateName', labelFallback: 'State', placeholderKey: 'placeholder.state', placeholderFallback: 'Select State', type: 'lazy', endpoint: this.stateEndpoint, payload: {}, optionLabel: 'nameCode', optionValue: 'id', labelField: 'nameCode', selectedKey: 'tempState', dependsOn: 'tempCountryId' },
        { control: 'tempCityId', labelKey: 'label.cityName', labelFallback: 'City', placeholderKey: 'placeholder.city', placeholderFallback: 'Select City', type: 'lazy', endpoint: this.cityEndpoint, payload: {}, optionLabel: 'name', optionValue: 'id', labelField: 'name', selectedKey: 'tempCity', dependsOn: 'tempStateId' },
        { control: 'tempPincodeId', labelKey: 'label.postalCode', labelFallback: 'Postal Code', placeholderKey: 'placeholder.postalCode', placeholderFallback: 'Select Postal Code', type: 'lazy', endpoint: this.postalCodeEndpoint, payload: {}, optionLabel: 'code', optionValue: 'id', labelField: 'code', selectedKey: 'tempPincode', dependsOn: 'tempCityId', responseTransform: this.postalResponseTransform, }
      ]
    },
    {
      titleKey: 'group.referenceDetails',
      titleFallback: 'Reference Details',
      fields: [
        { control: 'reference1Name', labelKey: 'label.name', labelFallback: 'Name', placeholderKey: 'placeholder.reference1Name', placeholderFallback: 'Enter Reference 1 Name', type: 'text' },
        { control: 'reference1Contact', labelKey: 'label.mobile', labelFallback: 'Mobile', placeholderKey: 'placeholder.mobile', placeholderFallback: 'Enter Mobile Number', type: 'text', numbersOnly: true, maxLength: 10 },
        { control: 'reference1Address', labelKey: 'label.address1', labelFallback: 'Address 1', placeholderKey: 'placeholder.address', placeholderFallback: 'Enter Address', type: 'text' },
        { control: 'reference1EmpCode', labelKey: 'label.employeeCode', labelFallback: 'Employee Code', placeholderKey: 'placeholder.employeeCode', placeholderFallback: 'e.g. EMP-12345', type: 'text', uppercase: true },
        { control: 'reference1Relation', labelKey: 'label.relation', labelFallback: 'Relation', placeholderKey: 'placeholder.relation', placeholderFallback: 'Enter Relation', type: 'text' },
        { control: 'reference2Name', labelKey: 'label.name2', labelFallback: 'Name 2', placeholderKey: 'placeholder.reference2Name', placeholderFallback: 'Enter Reference 2 Name', type: 'text' },
        { control: 'reference2Contact', labelKey: 'label.mobile2', labelFallback: 'Mobile 2', placeholderKey: 'placeholder.mobile', placeholderFallback: 'Enter Mobile Number', type: 'text', numbersOnly: true, maxLength: 10 },
        { control: 'reference2Address', labelKey: 'label.address2', labelFallback: 'Address 2', placeholderKey: 'placeholder.address', placeholderFallback: 'Enter Address', type: 'text' },
        { control: 'reference2EmpCode', labelKey: 'label.employeeCode2', labelFallback: 'Employee Code 2', placeholderKey: 'placeholder.employeeCode', placeholderFallback: 'e.g. EMP-67890', type: 'text', uppercase: true },
        { control: 'reference2Relation', labelKey: 'label.relation2', labelFallback: 'Relation 2', placeholderKey: 'placeholder.relation', placeholderFallback: 'Enter Relation', type: 'text' },
        { control: 'addressProofNo', labelKey: 'label.addressProof', labelFallback: 'Address Proof', placeholderKey: 'placeholder.addressProof', placeholderFallback: 'Enter Address Proof', type: 'text' }
      ]
    },
    {
      titleKey: 'group.employmentDetails',
      titleFallback: 'Employment Details',
      fields: [
        { control: 'prevCompanyName', labelKey: 'label.previousCompanyName', labelFallback: 'Previous Company Name', placeholderKey: 'placeholder.name', placeholderFallback: 'Enter Name', type: 'text' },
        { control: 'prevCompanyContactName', labelKey: 'label.previousCompanyContactName', labelFallback: 'Previous Company Contact Name', placeholderKey: 'placeholder.name', placeholderFallback: 'Enter Name', type: 'text' },
        { control: 'prevCompanyContactNumber', labelKey: 'label.previousCompanyContactNumber', labelFallback: 'Previous Company Contact Number', placeholderKey: 'placeholder.mobile', placeholderFallback: 'Enter Mobile Number', type: 'text', numbersOnly: true, maxLength: 10 },
        { control: 'prevCompanyAddress', labelKey: 'label.previousCompanyAddress', labelFallback: 'Previous Company Address', placeholderKey: 'placeholder.address', placeholderFallback: 'Enter Address', type: 'text' },
        { control: 'employmentTypeId', labelKey: 'label.employmentType', labelFallback: 'Employment Type', placeholderKey: 'placeholder.employmentType', placeholderFallback: 'Select Employment Type', type: 'lazy', endpoint: this.quickCodeEndpoint, payload: this.quickPayload('EmploymentType'), optionLabel: 'codeValue', optionValue: 'id', labelField: 'codeValue', selectedKey: 'employmentType' }
      ]
    },
    {
      titleKey: 'group.guarantorDetails',
      titleFallback: 'Guarantor Details',
      fields: [
        { control: 'guarantorName', labelKey: 'label.name', labelFallback: 'Name', placeholderKey: 'placeholder.guarantorName', placeholderFallback: 'Enter Guarantor Name', type: 'text' },
        { control: 'guarantorContact', labelKey: 'label.mobile', labelFallback: 'Mobile', placeholderKey: 'placeholder.mobile', placeholderFallback: 'Enter Mobile Number', type: 'text', numbersOnly: true, maxLength: 10 },
        { control: 'guarantorAddress', labelKey: 'label.address', labelFallback: 'Address', placeholderKey: 'placeholder.address', placeholderFallback: 'Enter Address', type: 'text' }
      ]
    },
    {
      titleKey: 'group.assignment',
      titleFallback: 'Assignment',
      fields: [
        { control: 'assignedVehicleId', labelKey: 'label.assignedVehicle', labelFallback: 'Assigned Vehicle', placeholderKey: 'placeholder.assignedVehicle', placeholderFallback: 'Select Vehicle', type: 'lazy', required: true, endpoint: this.vehicleEndpoint, payload: { sortBy: 'vehicleNumber', sortOrder: 'asc', select: { vehicleNumber: true, id: true } }, optionLabel: 'vehicleNumber', optionValue: 'id', labelField: 'vehicleNumber', selectedKey: 'vehicleMaster' }
      ]
    }
  ];

  initForm(): void {
    this.driverForm = this.fb.group({
      autoCodeGenerated: [true],
      code: [''],
      name: ['', Validators.required],
      dateOfBirth: [null],
      permCountryId: [null],
      mobile: ['', Validators.required],
      email: ['', Validators.email],
      alternateContact1: ['', Validators.pattern(/^[6-9][0-9]{9}$/)],
      alternateContact2: ['', Validators.pattern(/^[6-9][0-9]{9}$/)],
      licenseNumber: ['', [Validators.required, Validators.pattern(/^[A-Z]{2}[0-9]{2}[0-9]{4}[0-9]{7,8}$/)]],
      licenseVerified: [false],
      licenseTypeId: [null],
      licenseIssueDate: [null],
      licenseValidTill: [null],
      licenseAuthority: [''],
      licenseAddress: [''],
      permAddressLine1: [''],
      permAddressLine2: [''],
      permStateId: [null],
      permCityId: [null],
      permPincodeId: [null],
      tempAddressLine1: [''],
      tempAddressLine2: [''],
      tempCountryId: [null],
      tempStateId: [null],
      tempCityId: [null],
      tempPincodeId: [null],
      reference1Name: [''],
      reference1Contact: ['', Validators.pattern(/^[6-9]\d{9}$/)],
      reference1Address: [''],
      reference1EmpCode: [''],
      reference1Relation: [''],
      reference2Name: [''],
      reference2Contact: ['', Validators.pattern(/^[6-9]\d{9}$/)],
      reference2Address: [''],
      reference2EmpCode: [''],
      reference2Relation: [''],
      addressProofNo: [''],
      prevCompanyName: [''],
      prevCompanyContactName: [''],
      prevCompanyContactNumber: ['', Validators.pattern(/^[6-9]\d{9}$/)],
      prevCompanyAddress: [''],
      employmentTypeId: [null],
      guarantorName: [''],
      guarantorContact: ['', Validators.pattern(/^[6-9]\d{9}$/)],
      guarantorAddress: [''],
      assignedVehicleId: [null, Validators.required]
    });
  }

  resolveNavigationState(): void {
    const historyState = window.history.state as any;
    const info = historyState?.info || undefined;
    const initialValue = info?.initialValue || {};
    this.driverId = typeof initialValue['id'] === 'string' ? initialValue['id'] : null;
    this.mode = info?.viewOnly ? 'view' : this.driverId ? 'edit' : 'add';

    if (this.driverId) {
      this.loadDriverDetails(this.driverId);
    } else {
      this.patchForm(initialValue);
    }

    if (this.isReadOnly) {
      this.driverForm.disable({ emitEvent: false });
    }
  }

  loadDriverDetails(id: string): void {
    this.partyService.detailDriver(id, this.detailPayload()).subscribe({
      next: (response) => {
        const data = response?.data?.data || response?.data || {};
        this.patchForm(data);
        if (this.isReadOnly) {
          this.driverForm.disable({ emitEvent: false });
        }
      },
      error: (error) => {
      }
    });
  }

  patchForm(data: Record<string, unknown>): void {
    if (!data) return;

    this.setSelectedOptions(data);
    this.driverForm.patchValue({
      ...data,
      dateOfBirth: this.toDate(data['dateOfBirth']),
      licenseIssueDate: this.toDate(data['licenseIssueDate']),
      licenseValidTill: this.toDate(data['licenseValidTill'])
    }, { emitEvent: false });

    const attachments = data['attachments'] || data['documents'];
    if (Array.isArray(attachments)) {
      this.displayDocumentArray = attachments;
    }
  }

  setSelectedOptions(data: Record<string, unknown>): void {
    this.selectedOptions = {
      licenseType: this.optionWithId(data, 'licenseType', 'licenseTypeId'),
      employmentType: this.optionWithId(data, 'employmentType', 'employmentTypeId'),
      vehicleMaster: this.optionWithId(data, 'vehicleMaster', 'assignedVehicleId'),
      permCountry: this.optionWithId(data, 'permCountry', 'permCountryId'),
      permState: this.optionWithId(data, 'permState', 'permStateId'),
      permCity: this.optionWithId(data, 'permCity', 'permCityId'),
      permPincode: this.optionWithId(data, 'permPincode', 'permPincodeId'),
      tempCountry: this.optionWithId(data, 'tempCountry', 'tempCountryId'),
      tempState: this.optionWithId(data, 'tempState', 'tempStateId'),
      tempCity: this.optionWithId(data, 'tempCity', 'tempCityId'),
      tempPincode: this.optionWithId(data, 'tempPincode', 'tempPincodeId')
    };
  }

  onStepChange(event: StepChangeEvent): void {
    if (event.to > event.from && event.from === 1 && !this.validateDriverInfo()) {
      event.proceed(false);
      return;
    }

    this.currentStep = event.to;
    event.proceed(true);
  }

  nextStep(): void {
    if (!this.validateDriverInfo()) return;
    this.currentStep = 2;
  }

  previousStep(): void {
    this.currentStep = 1;
  }

  onSubmit(): void {
    if (!this.validateDriverInfo()) return;

    const formData = new FormData();
    formData.append('data', JSON.stringify(this.cleanPayload(this.driverForm.getRawValue())));

    if (this.uploadedFiles.length) {
      this.uploadedFiles.forEach((item) => {
        const uniqueId = item.id;
        console.log(uniqueId, 'unique id')
        const meta = { ...item, uniqueId };
        console.log('meta', meta);
        const fileName = item.originalFile instanceof File ? item.originalFile.name : 'unnamed_blob';
        formData.append('files', item.originalFile, `${uniqueId}_${fileName}`);
        formData.append('filesMeta', JSON.stringify(meta));
      });

    }

    const request$ = this.mode === 'edit' && this.driverId
      ? this.partyService.updateDriver(this.driverId, formData)
      : this.partyService.addDriver(formData);

    request$.subscribe({
      next: () => this.router.navigate(['/master/party/driver']),
    });
  }

  onCancel(): void {
    this.router.navigate(['/master/party/driver']);
  }

  onReset(): void {
    this.driverForm.reset({ autoCodeGenerated: true, licenseVerified: false });
    this.selectedOptions = {};
    this.uploadedFiles = [];
    this.displayDocumentArray = [];
  }

  onFilesChange(files: any[]): void {
    this.uploadedFiles = files.filter(f => f && f.originalFile);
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

  onLazyValueChange(field: DriverField, value: unknown): void {
    this.driverForm.get(field.control)?.setValue(value);
    if (!field.selectedKey) return;
    if (!value) {
      this.selectedOptions[field.selectedKey] = null;
    }
  }

  onLazySelect(field: DriverField, option: Record<string, unknown> | null): void {
    if (field.selectedKey) {
      this.selectedOptions[field.selectedKey] = option;
    }
  }

  onTextInput(field: DriverField, event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    if (field.numbersOnly) {
      value = value.replace(/\D/g, '');
    }

    if (field.uppercase) {
      value = value.toUpperCase();
    }

    if (field.maxLength) {
      value = value.slice(0, field.maxLength);
    }

    if (input.value !== value) {
      input.value = value;
    }

    this.driverForm.get(field.control)?.setValue(value, { emitEvent: false });
  }

  isFieldVisible(field: DriverField): boolean {
    return field.visibleWhen ? field.visibleWhen() : true;
  }

  isFieldInvalid(controlName: string): boolean {
    const control = this.driverForm.get(controlName);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  private validateDriverInfo(): boolean {
    this.driverForm.markAllAsTouched();
    if (this.driverForm.invalid) {
      this.utilityService.showWarn('Please fill all required fields');
      return false;
    }
    return true;
  }

  private bindConditionalValidators(): void {
    this.driverForm.get('autoCodeGenerated')?.valueChanges.subscribe((autoGenerated) => {
      const code = this.driverForm.get('code');
      if (autoGenerated) {
        code?.clearValidators();
        code?.setValue('', { emitEvent: false });
      } else {
        code?.setValidators([Validators.required]);
      }
      code?.updateValueAndValidity({ emitEvent: false });
    });
  }

  private bindDependentDropdowns(): void {
    this.resetChildrenOnChange('permCountryId', ['permStateId', 'permCityId', 'permPincodeId'], ['permState', 'permCity', 'permPincode']);
    this.resetChildrenOnChange('permStateId', ['permCityId', 'permPincodeId'], ['permCity', 'permPincode']);
    this.resetChildrenOnChange('permCityId', ['permPincodeId'], ['permPincode']);
    this.resetChildrenOnChange('tempCountryId', ['tempStateId', 'tempCityId', 'tempPincodeId'], ['tempState', 'tempCity', 'tempPincode']);
    this.resetChildrenOnChange('tempStateId', ['tempCityId', 'tempPincodeId'], ['tempCity', 'tempPincode']);
    this.resetChildrenOnChange('tempCityId', ['tempPincodeId'], ['tempPincode']);
  }

  private resetChildrenOnChange(parent: string, children: string[], selectedKeys: string[]): void {
    this.driverForm.get(parent)?.valueChanges.subscribe(() => {
      children.forEach((child) => this.driverForm.get(child)?.setValue(null, { emitEvent: false }));
      selectedKeys.forEach((key) => this.selectedOptions[key] = null);
    });
  }

  private cleanPayload(payload: Record<string, unknown>): Record<string, unknown> {
    const cleaned = Object.fromEntries(
      Object.entries(payload).filter(([, value]) => value !== null && value !== '' && value !== undefined)
    );

    if (cleaned['autoCodeGenerated']) {
      delete cleaned['code'];
    }

    if (!cleaned['licenseVerified']) {
      delete cleaned['licenseTypeId'];
      delete cleaned['licenseIssueDate'];
      delete cleaned['licenseValidTill'];
      delete cleaned['licenseAuthority'];
      delete cleaned['licenseAddress'];
    }

    return cleaned;
  }

  private detailPayload(): Record<string, unknown> {
    return {
      include: {
        tempCity: { select: { name: true, id: true } },
        tempCountry: { select: { nameCode: true, id: true } },
        tempState: { select: { nameCode: true, id: true } },
        tempPincode: { select: { code: true, id: true } },
        permCity: { select: { name: true, id: true } },
        permCountry: { select: { nameCode: true, id: true } },
        permState: { select: { nameCode: true, id: true } },
        permPincode: { select: { code: true, id: true } },
        vehicleMaster: { select: { vehicleNumber: true, id: true } },
        licenseType: { select: { codeValue: true, id: true } },
        employmentType: { select: { codeValue: true, id: true } },
        documents: true
      }
    };
  }

  private optionWithId(data: Record<string, unknown>, relationKey: string, idKey: string): Record<string, unknown> | null {
    const relation = data[relationKey];
    const id = data[idKey];
    if (relation && typeof relation === 'object') {
      return { ...(relation as Record<string, unknown>), id };
    }
    return id ? { id } : null;
  }

  private toDate(value: unknown): Date | null {
    if (!value) return null;
    const date = new Date(value as string);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  private quickPayload(codeType: string): Record<string, unknown> {
    return {
      filters: { codeType },
      sortBy: 'codeValue',
      sortOrder: 'asc',
      select: { codeValue: true, id: true }
    };
  }

  private nameCodePayload(): Record<string, unknown> {
    return { sortBy: 'nameCode', sortOrder: 'asc', select: { nameCode: true, id: true } };
  }

  get permStatePayload() {
    const countryId = this.driverForm?.get('permCountryId')?.value;
    return {
      sortBy: 'nameCode', sortOrder: 'asc',
      select: { nameCode: true, id: true },
      ...(countryId ? { filters: { countryId: { equals: countryId } } } : {})

};
  }

  get permCityPayload() {
    const stateId = this.driverForm?.get('permStateId')?.value;
    return {
      sortBy: 'name', sortOrder: 'asc',
      select: { name: true, id: true },
      ...(stateId ? { filters: { stateId: { equals: stateId } } } : {})

};
  }

  get permPostalPayload() {
    const cityId = this.driverForm?.get('permCityId')?.value;
    return {
      select: { id: true, cityId: true, area: { orderBy: { code: 'asc' } } },
      ...(cityId ? { filters: { cityId: { equals: cityId } } } : {})

};
  }

  get tempStatePayload() {
    const countryId = this.driverForm?.get('tempCountryId')?.value;
    return {
      sortBy: 'nameCode', sortOrder: 'asc',
      select: { nameCode: true, id: true },
      ...(countryId ? { filters: { countryId: { equals: countryId } } } : {})

};
  }

  get tempCityPayload() {
    const stateId = this.driverForm?.get('tempStateId')?.value;
    return {
      sortBy: 'name', sortOrder: 'asc',
      select: { name: true, id: true },
      ...(stateId ? { filters: { stateId: { equals: stateId } } } : {})

};
  }

  get tempPostalPayload() {
    const cityId = this.driverForm?.get('tempCityId')?.value;
    return {
      select: { id: true, cityId: true, area: { orderBy: { code: 'asc' } } },
      ...(cityId ? { filters: { cityId: { equals: cityId } } } : {})

};
  }

  getFieldPayload(field: DriverField): Record<string, unknown> {
    switch (field.control) {
      case 'permStateId': return this.permStatePayload;
      case 'permCityId': return this.permCityPayload;
      case 'permPincodeId': return this.permPostalPayload;
      case 'tempStateId': return this.tempStatePayload;
      case 'tempCityId': return this.tempCityPayload;
      case 'tempPincodeId': return this.tempPostalPayload;
      default: return field.payload || {};
    }
  }

}




