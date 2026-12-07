import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { TabViewModule } from 'primeng/tabview';
import { TooltipModule } from 'primeng/tooltip';

import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import {
  DropdownOptionsConfig,
  FileUploadComponent,
  FileUploadConfig,
  UploadedFile
} from '@/shared/components/file-upload';
import { MobileCountryInputComponent } from '@/shared/components/mobile-country-input/mobile-country-input.component';
import {
  SortableFilterColumn,
  SortableFilterTableComponent
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { InputTransformDirective } from '@/shared/directives/input-transform.directive';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import {
  CreditControlService,
  CustomerAddressItem,
  CustomerContactItem,
  CustomerGstDetailItem,
  CustomerRecord
} from '../../credit-control.service';

interface LookupOption {
  id?: string | null;
  nameCode?: string;
  name?: string;
  code?: string;
  codeValue?: string;
  customerGroup?: string;
  stateCode?: string;
  areaId?: string;
  label?: string;
}

interface ContactTableRowView {
  name: string;
  phone: string;
  email: string;
  role: string;
}

interface GstTableRowView {
  address1: string;
  address2: string;
  stateName: string;
  gstNo: string;
}

interface CustomerAddressTableRowView {
  addressTypeName: string;
  address1: string;
  address2: string;
  countryName: string;
  stateName: string;
  cityName: string;
  postalCodeValue: string;
}

const NAME_REGEX = /^[A-Za-z\s.]+$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const TAN_REGEX = /^[A-Z]{4}[0-9]{5}[A-Z]$/;
const CIN_REGEX = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/;
const URL_REGEX = /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/\S*)?$/i;
const API_KEY_REGEX = /^[A-Za-z0-9-]+$/;
const CREDIT_LIMIT_REGEX = /^[0-9,]*$/;
const CONTACT_PHONE_REGEX = /^[6-9]\d{9}$/;
const CONTACT_EMAIL_REGEX = /^(?![.])[a-zA-Z0-9._%+-]+(?<![.])@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/;

const MAX_CONTACT_ROWS = 10;
const MAX_GST_ROWS = 20;
const MAX_ADDRESS_ROWS = 20;

@Component({
  selector: 'app-customer-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    CheckboxModule,
    InputTextModule,
    TabViewModule,
    TooltipModule,
    LazyDropdownComponent,
    SortableFilterTableComponent,
    MobileCountryInputComponent,
    FileUploadComponent,
    InputTransformDirective
  ],
  templateUrl: './customer-form.component.html',
  styleUrl: './customer-form.component.scss'
})
export class CustomerFormComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly creditControlService = inject(CreditControlService);
  private readonly utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private readonly destroy$ = new Subject<void>();
  private readonly navigationInfo: Record<string, unknown>;

  readonly endpoints = this.creditControlService.customerDropdownEndpoints;

  // Static LazyDropdown Payloads
  readonly companyTypePayload = {
    filters: { codeType: 'CompanyIncorporationType' },
    sortBy: 'codeValue',
    sortOrder: 'asc'
  };
  readonly customerGroupPayload = { sortBy: 'customerGroup', sortOrder: 'asc' };
  readonly categoryPayload = {
    filters: { codeType: 'CustPayCategory' },
    sortBy: 'codeValue',
    sortOrder: 'asc'
  };
  readonly lobPayload = {
    filters: { codeType: 'CustomerLOB' },
    sortBy: 'codeValue',
    sortOrder: 'asc'
  };
  readonly userPayload = { sortBy: 'nameCode', sortOrder: 'asc' };
  readonly countryPayload = { sortBy: 'nameCode', sortOrder: 'asc' };
  readonly addressTypePayload = {
    filters: { codeType: 'AddressType' },
    sortBy: 'codeValue',
    sortOrder: 'asc'
  };
  readonly gstStatePayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true, stateCode: true }
  };

  // Dynamic Cascading Payloads (Main Address)
  statePayload: Record<string, unknown> = this.buildStatePayload(null);
  cityPayload: Record<string, unknown> = this.buildCityPayload(null);
  postalCodePayload: Record<string, unknown> = this.buildPostalCodePayload(null);

  // Dynamic Cascading Payloads (Customer Address Sub-Form)
  addressStatePayload: Record<string, unknown> = this.buildStatePayload(null);
  addressCityPayload: Record<string, unknown> = this.buildCityPayload(null);
  addressPostalCodePayload: Record<string, unknown> = this.buildPostalCodePayload(null);

  readonly postalCodeResponseTransform = (response: {
    data?: { data?: Array<{ area?: LookupOption[] }> };
  }): LookupOption[] => {
    const areas = response?.data?.data?.flatMap((postalCode) => postalCode?.area || []) || [];
    return [...areas].sort((a, b) => String(a.code || '').localeCompare(String(b.code || '')));
  };

  customerForm!: FormGroup;
  contactRowForm!: FormGroup;
  gstRowForm!: FormGroup;
  addressRowForm!: FormGroup;

  // Selected Option Data for Main LazyDropdowns (prefill in Edit/View)
  selectedCompanyTypeOption: LookupOption | null = null;
  selectedCustomerGroupOption: LookupOption | null = null;
  selectedCategoryOption: LookupOption | null = null;
  selectedLobOption: LookupOption | null = null;
  selectedSalesPersonOption: LookupOption | null = null;
  selectedAccountManagerOption: LookupOption | null = null;
  selectedCountryOption: LookupOption | null = null;
  selectedStateOption: LookupOption | null = null;
  selectedCityOption: LookupOption | null = null;
  selectedPostalCodeOption: LookupOption | null = null;

  // Selected Option Data for Sub-Forms
  gstFormStateOption: LookupOption | null = null;
  gstRowStateOptions: Record<number, LookupOption> = {};

  addressFormTypeOption: LookupOption | null = null;
  addressFormCountryOption: LookupOption | null = null;
  addressFormStateOption: LookupOption | null = null;
  addressFormCityOption: LookupOption | null = null;
  addressFormPostalCodeOption: LookupOption | null = null;
  addressRowOptions: Record<
    number,
    {
      addressType?: LookupOption | null;
      country?: LookupOption | null;
      state?: LookupOption | null;
      city?: LookupOption | null;
      postalCode?: LookupOption | null;
    }
  > = {};

  // Document upload state
  readonly fileUploadConfig: FileUploadConfig = {
    maxFileSize: 10,
    allowedFileTypes: ['.pdf', '.jpg', '.png'],
    multipleFiles: true,
    showPreview: true,
    showDownload: true,
    showDelete: true,
    viewMode: 'both',
    groupByDocumentType: true
  };
  documentTypeOptionsConfig: DropdownOptionsConfig = {
    staticOptions: []
  };
  displayDocumentArray: UploadedFile[] = [];
  uploadedFiles: UploadedFile[] = [];

  customerId: string | null = null;
  returnUrl = '/masterData/creditControl/customer';
  addEditType: 'Save' | 'Update' = 'Save';
  private initialDetailData: CustomerRecord | null = null;
  private isHydrating = false;
  private loadedCountryId: string | null = null;
  private hasHandledInitialMobileCountry = false;

  readonly isReadOnly = signal(false);
  readonly isSubmitting = signal(false);
  readonly documentTypesLoaded = signal(false);
  readonly tabularViewMode = signal<'tabs' | 'list'>('tabs');
  activeTabularTabIndex = 0;

  // Tabular section UI state signals
  readonly showContactsForm = signal(true);
  readonly editingContactIndex = signal<number | null>(null);
  readonly contactsTableRows = signal<ContactTableRowView[]>([]);

  readonly showGstForm = signal(true);
  readonly editingGstIndex = signal<number | null>(null);
  readonly gstTableRows = signal<GstTableRowView[]>([]);

  readonly showAddressForm = signal(true);
  readonly editingAddressIndex = signal<number | null>(null);
  readonly customerAddressTableRows = signal<CustomerAddressTableRowView[]>([]);

  readonly contactColumns = computed<SortableFilterColumn[]>(() => {
    this.translationService.languageAppliedVersion();
    return [
      { key: 'name', header: this.t('label.name', 'Name'), minWidth: '11rem', sortable: true, filterable: true },
      { key: 'phone', header: this.t('label.phone', 'Phone'), minWidth: '9rem', sortable: true, filterable: true },
      { key: 'email', header: this.t('label.email', 'Email'), minWidth: '13rem', sortable: true, filterable: true },
      { key: 'role', header: this.t('label.designation', 'Designation'), minWidth: '10rem', sortable: true, filterable: true }
    ];
  });

  readonly gstColumns = computed<SortableFilterColumn[]>(() => {
    this.translationService.languageAppliedVersion();
    return [
      { key: 'address1', header: this.t('label.address1', 'Address 1'), minWidth: '12rem', sortable: true, filterable: true },
      { key: 'address2', header: this.t('label.address2', 'Address 2'), minWidth: '10rem', sortable: true, filterable: true },
      { key: 'stateName', header: this.t('label.stateName', 'State Name'), minWidth: '11rem', sortable: true, filterable: true },
      { key: 'gstNo', header: this.t('label.gstNo', 'GST No'), minWidth: '12rem', sortable: true, filterable: true }
    ];
  });

  readonly customerAddressColumns = computed<SortableFilterColumn[]>(() => {
    this.translationService.languageAppliedVersion();
    return [
      { key: 'addressTypeName', header: this.t('label.addressType', 'Address Type'), minWidth: '10rem', sortable: true, filterable: true },
      { key: 'address1', header: this.t('label.address1', 'Address 1'), minWidth: '12rem', sortable: true, filterable: true },
      { key: 'address2', header: this.t('label.address2', 'Address 2'), minWidth: '10rem', sortable: true, filterable: true },
      { key: 'countryName', header: this.t('label.countryCode', 'Country'), minWidth: '10rem', sortable: true, filterable: true },
      { key: 'stateName', header: this.t('label.stateName', 'State Name'), minWidth: '10rem', sortable: true, filterable: true },
      { key: 'cityName', header: this.t('label.cityName', 'City Name'), minWidth: '9rem', sortable: true, filterable: true },
      { key: 'postalCodeValue', header: this.t('label.postalCode', 'Postal Code'), minWidth: '8rem', sortable: true, filterable: true }
    ];
  });

  readonly configCheckboxFields = [
    { name: 'grRequired', labelKey: 'label.grRequired', fallback: 'CN Required' },
    { name: 'rateOnFirstGr', labelKey: 'label.rateOnFirstGr', fallback: 'Rate On First CN' },
    { name: 'billingDateManual', labelKey: 'label.billingDateManual', fallback: 'Billing Date Manual' },
    { name: 'blacklisted', labelKey: 'label.blacklisted', fallback: 'Blacklisted' },
    {
      name: 'supplementaryBillWithoutMainBill',
      labelKey: 'label.supplementaryBillWithoutMainBill',
      fallback: 'Supplementary Bill Without Main Bill'
    },
    { name: 'contractRequired', labelKey: 'label.contractRequired', fallback: 'Contract Required' },
    { name: 'isCNSAddAllowed', labelKey: 'label.showCNSAddInBR', fallback: 'Show Consignor-Consignee Add in BR' },
    { name: 'orderBreakAllowed', labelKey: 'label.orderBreakAllowed', fallback: 'Order Break Allowed' },
    { name: 'multiCNAllowed', labelKey: 'label.multiCNAllowed', fallback: 'Multi CN Allowed' },
    { name: 'CNBreakAllowed', labelKey: 'label.CNBreakAllowed', fallback: 'CN Break Allowed' }
  ] as const;

  get contactsArray(): FormArray<FormGroup> {
    return this.customerForm.get('contacts') as FormArray<FormGroup>;
  }

  get gstDetailArray(): FormArray<FormGroup> {
    return this.customerForm.get('gstDetail') as FormArray<FormGroup>;
  }

  get customerAddressArray(): FormArray<FormGroup> {
    return this.customerForm.get('customerAddress') as FormArray<FormGroup>;
  }

  constructor() {
    const currentNav = this.router.getCurrentNavigation();
    this.navigationInfo =
      (currentNav?.extras?.info as Record<string, unknown>) ||
      (window.history.state?.info as Record<string, unknown>) ||
      (window.history.state as Record<string, unknown>) ||
      {};
  }

  ngOnInit(): void {
    this.buildForms();
    this.setupListeners();
    this.loadCustomerDocumentTypes();
    this.hydrateFromNavigation();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private buildForms(): void {
    this.customerForm = this.fb.group({
      autoCodeGenerated: [true],
      code: [''],
      name: ['', [Validators.required, Validators.pattern(NAME_REGEX)]],
      mobile: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      companyTypeId: [null as string | null, [Validators.required]],
      customerGroupId: [null as string | null, [Validators.required]],
      categoryId: [null as string | null, [Validators.required]],
      panNo: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(10), Validators.pattern(PAN_REGEX)]],
      tanNo: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(10), Validators.pattern(TAN_REGEX)]],
      LOBId: [null as string | null, [Validators.required]],
      salesPersonId: [null as string | null, [Validators.required]],
      accountManagerId: [null as string | null, [Validators.required]],
      website: ['', [Validators.required, Validators.pattern(URL_REGEX)]],
      clientVendorCode: [''],
      clientVendorRating: [null as number | null, [Validators.min(0), Validators.max(10)]],
      customerApiKey: ['', [Validators.pattern(API_KEY_REGEX)]],
      creditLimit: ['', [Validators.pattern(CREDIT_LIMIT_REGEX)]],
      contacts: this.fb.array<FormGroup>([]),

      // Address Information
      address1: ['', [Validators.required]],
      address2: [''],
      countryId: [null as string | null, [Validators.required]],
      stateId: [null as string | null, [Validators.required]],
      cityId: [null as string | null, [Validators.required]],
      postalCodeId: [null as string | null, [Validators.required]],

      // Tax Information
      cin: ['', [Validators.required, Validators.pattern(CIN_REGEX)]],
      gstDetail: this.fb.array<FormGroup>([]),
      customerAddress: this.fb.array<FormGroup>([]),

      // Configuration Parameters
      grRequired: [false],
      rateOnFirstGr: [false],
      billingDateManual: [false],
      blacklisted: [false],
      supplementaryBillWithoutMainBill: [false],
      contractRequired: [false],
      isCNSAddAllowed: [false],
      orderBreakAllowed: [false],
      multiCNAllowed: [false],
      CNBreakAllowed: [false]
    });

    this.contactRowForm = this.createContactRowGroup();
    this.gstRowForm = this.createGstRowGroup();
    this.addressRowForm = this.createCustomerAddressRowGroup();
  }

  private createContactRowGroup(row: Partial<CustomerContactItem> = {}): FormGroup {
    return this.fb.group({
      id: [row.id ?? null],
      name: [row.name ?? '', [Validators.required]],
      phone: [row.phone ?? '', [Validators.required, Validators.minLength(10), Validators.maxLength(10), Validators.pattern(CONTACT_PHONE_REGEX)]],
      email: [row.email ?? '', [Validators.required, Validators.pattern(CONTACT_EMAIL_REGEX)]],
      role: [row.role ?? '', [Validators.required]]
    });
  }

  private createGstRowGroup(row: Partial<CustomerGstDetailItem> & { stateName?: string } = {}): FormGroup {
    return this.fb.group({
      id: [row.id ?? null],
      address1: [row.address1 ?? '', [Validators.required]],
      address2: [row.address2 ?? ''],
      stateId: [row.stateId || row.state?.id || null, [Validators.required]],
      stateName: [row.state?.nameCode || row.stateName || ''],
      gstNo: [row.gstNo ?? '', [Validators.pattern(GST_REGEX)]]
    });
  }

  private createCustomerAddressRowGroup(
    row: Partial<CustomerAddressItem> & {
      addressTypeName?: string;
      countryName?: string;
      stateName?: string;
      cityName?: string;
      postalCodeValue?: string;
    } = {}
  ): FormGroup {
    return this.fb.group({
      id: [row.id ?? null],
      addressTypeId: [row.addressTypeId || row.addressType?.id || null, [Validators.required]],
      addressTypeLabel: [row.addressType?.codeValue || row.addressTypeName || ''],
      address1: [row.address1 ?? '', [Validators.required]],
      address2: [row.address2 ?? ''],
      countryId: [row.countryId || row.country?.id || null, [Validators.required]],
      countryLabel: [row.country?.nameCode || row.countryName || ''],
      stateId: [row.stateId || row.state?.id || null, [Validators.required]],
      stateLabel: [row.state?.nameCode || row.stateName || ''],
      cityId: [row.cityId || row.city?.id || null, [Validators.required]],
      cityLabel: [row.city?.name || row.cityName || ''],
      postalCodeId: [row.postalCodeId || row.postalCode?.id || null, [Validators.required]],
      postalCodeLabel: [row.postalCode?.code || row.postalCodeValue || '']
    });
  }

  private setupListeners(): void {
    // Toggle code validator when autoCodeGenerated changes
    this.customerForm
      .get('autoCodeGenerated')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((isAuto: boolean) => {
        const codeCtrl = this.customerForm.get('code');
        if (!codeCtrl) return;
        if (isAuto) {
          codeCtrl.clearValidators();
          codeCtrl.setValue('', { emitEvent: false });
        } else {
          codeCtrl.setValidators([Validators.required]);
        }
        codeCtrl.updateValueAndValidity({ emitEvent: false });
        this.cdr.markForCheck();
      });

    // Update GST prefix in row form and existing GST rows when PAN changes
    this.customerForm
      .get('panNo')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.applyGstPrefix();
        this.syncGstRowsPanPrefix();
      });
  }

  private hydrateFromNavigation(): void {
    const info = this.navigationInfo;
    const isView = !!info['viewOnly'] || this.route.snapshot.queryParamMap.get('viewOnly') === 'true';
    this.isReadOnly.set(isView);

    if (typeof info['returnUrl'] === 'string' && info['returnUrl']) {
      this.returnUrl = info['returnUrl'];
    }

    const initialValue =
      (info['initialValue'] as CustomerRecord | undefined) ||
      (info['row'] as CustomerRecord | undefined) ||
      null;
    const paramId = this.route.snapshot.paramMap.get('id') || this.route.snapshot.queryParamMap.get('id');

    this.customerId = initialValue?.id || paramId || null;
    this.addEditType = this.customerId ? 'Update' : 'Save';

    if (this.customerId) {
      if (initialValue && Object.keys(initialValue).length > 1) {
        this.initialDetailData = initialValue;
        this.patchForm(initialValue);
      }
      this.loadCustomerDetail(this.customerId, initialValue);
      return;
    }

    if (isView) {
      this.customerForm.disable({ emitEvent: false });
    }
  }

  private loadCustomerDetail(id: string, fallback: CustomerRecord | null): void {
    this.creditControlService
      .getCustomerDetail(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const raw = res?.data;
          const record =
            raw && typeof raw === 'object' && 'data' in raw && raw.data && !Array.isArray(raw.data)
              ? raw.data
              : (raw as CustomerRecord | undefined);
          const resolved = record && Object.keys(record).length > 0 ? record : fallback;
          if (resolved) {
            this.initialDetailData = resolved;
            this.patchForm(resolved);
          }
          this.cdr.markForCheck();
        },
        error: () => {
          if (fallback) {
            this.initialDetailData = fallback;
            this.patchForm(fallback);
          } else {
            this.utilityService.showError(this.t('errorMessages.failedToLoadCustomer', 'Failed to load customer details.'));
          }
          this.cdr.markForCheck();
        }
      });
  }

  private patchForm(data: CustomerRecord): void {
    this.isHydrating = true;

    const countryId = data.countryId || data.country?.id || null;
    const stateId = data.stateId || data.state?.id || null;
    const cityId = data.cityId || data.city?.id || null;
    const postalCodeId = data.postalCodeId || data.postalCode?.id || null;

    this.loadedCountryId = countryId;
    this.hasHandledInitialMobileCountry = false;

    this.selectedCompanyTypeOption = data.companyTypeId
      ? { id: data.companyTypeId, codeValue: data.companyType?.codeValue || '' }
      : null;
    this.selectedCustomerGroupOption = data.customerGroupId
      ? { id: data.customerGroupId, customerGroup: data.customerGroup?.customerGroup || '' }
      : null;
    this.selectedCategoryOption = data.categoryId
      ? { id: data.categoryId, codeValue: data.category?.codeValue || '' }
      : null;
    this.selectedLobOption = data.LOBId
      ? { id: data.LOBId, codeValue: data.LOB?.codeValue || '' }
      : null;
    this.selectedSalesPersonOption = data.salesPersonId
      ? { id: data.salesPersonId, nameCode: data.salesPerson?.nameCode || '' }
      : null;
    this.selectedAccountManagerOption = data.accountManagerId
      ? { id: data.accountManagerId, nameCode: data.accountManager?.nameCode || '' }
      : null;

    this.selectedCountryOption = countryId
      ? { id: countryId, nameCode: data.country?.nameCode || '' }
      : null;
    this.selectedStateOption = stateId
      ? { id: stateId, nameCode: data.state?.nameCode || '', stateCode: data.state?.stateCode }
      : null;
    this.selectedCityOption = cityId
      ? { id: cityId, name: data.city?.name || '' }
      : null;
    this.selectedPostalCodeOption = postalCodeId
      ? { id: postalCodeId, areaId: postalCodeId, code: data.postalCode?.code || '' }
      : null;

    this.statePayload = this.buildStatePayload(countryId);
    this.cityPayload = this.buildCityPayload(stateId);
    this.postalCodePayload = this.buildPostalCodePayload(cityId);

    const autoCodeGenerated = data.autoCodeGenerated ?? !data.code;
    const codeCtrl = this.customerForm.get('code');
    if (autoCodeGenerated) {
      codeCtrl?.clearValidators();
    } else {
      codeCtrl?.setValidators([Validators.required]);
    }
    codeCtrl?.updateValueAndValidity({ emitEvent: false });

    this.customerForm.patchValue(
      {
        autoCodeGenerated,
        code: data.code || '',
        name: data.name || '',
        mobile: data.mobile || '',
        email: data.email || '',
        companyTypeId: data.companyTypeId || data.companyType?.id || null,
        customerGroupId: data.customerGroupId || data.customerGroup?.id || null,
        categoryId: data.categoryId || data.category?.id || null,
        panNo: data.panNo || '',
        tanNo: data.tanNo || '',
        LOBId: data.LOBId || data.LOB?.id || null,
        salesPersonId: data.salesPersonId || data.salesPerson?.id || null,
        accountManagerId: data.accountManagerId || data.accountManager?.id || null,
        website: data.website || '',
        clientVendorCode: data.clientVendorCode || '',
        clientVendorRating: data.clientVendorRating ?? null,
        customerApiKey: data.customerApiKey || '',
        creditLimit: this.formatCreditLimit(data.creditLimit),
        address1: data.address1 || '',
        address2: data.address2 || '',
        countryId,
        stateId,
        cityId,
        postalCodeId,
        cin: data.cin || '',
        grRequired: !!data.grRequired,
        rateOnFirstGr: !!data.rateOnFirstGr,
        billingDateManual: !!data.billingDateManual,
        blacklisted: !!data.blacklisted,
        supplementaryBillWithoutMainBill: !!data.supplementaryBillWithoutMainBill,
        contractRequired: !!data.contractRequired,
        isCNSAddAllowed: !!data.isCNSAddAllowed,
        orderBreakAllowed: !!data.orderBreakAllowed,
        multiCNAllowed: !!data.multiCNAllowed,
        CNBreakAllowed: !!data.CNBreakAllowed
      },
      { emitEvent: false }
    );

    // Populate contacts FormArray
    this.contactsArray.clear();
    if (Array.isArray(data.contacts)) {
      data.contacts.forEach((row) => {
        this.contactsArray.push(this.createContactRowGroup(row));
      });
    }
    this.resetContactRowForm();
    this.syncContactsTableRows();

    // Populate gstDetail FormArray
    this.gstDetailArray.clear();
    this.gstRowStateOptions = {};
    if (Array.isArray(data.gstDetail)) {
      data.gstDetail.forEach((row, index) => {
        const rowStateId = row.stateId || row.state?.id || '';
        const rowStateName = row.state?.nameCode || '';
        if (rowStateId) {
          this.gstRowStateOptions[index] = {
            id: rowStateId,
            nameCode: rowStateName,
            stateCode: row.state?.stateCode
          };
        }
        this.gstDetailArray.push(
          this.createGstRowGroup({ ...row, stateId: rowStateId, stateName: rowStateName })
        );
      });
    }
    this.resetGstRowForm();
    this.syncGstTableRows();

    // Populate customerAddress FormArray
    this.customerAddressArray.clear();
    this.addressRowOptions = {};
    if (Array.isArray(data.customerAddress)) {
      data.customerAddress.forEach((row, index) => {
        const rowTypeId = row.addressTypeId || row.addressType?.id || '';
        const rowCountryId = row.countryId || row.country?.id || '';
        const rowStateId = row.stateId || row.state?.id || '';
        const rowCityId = row.cityId || row.city?.id || '';
        const rowPostalId = row.postalCodeId || row.postalCode?.id || '';

        const rowTypeLabel = row.addressType?.codeValue || '';
        const rowCountryLabel = row.country?.nameCode || '';
        const rowStateLabel = row.state?.nameCode || '';
        const rowCityLabel = row.city?.name || '';
        const rowPostalLabel = row.postalCode?.code || '';

        this.addressRowOptions[index] = {
          addressType: rowTypeId ? { id: rowTypeId, codeValue: rowTypeLabel } : null,
          country: rowCountryId ? { id: rowCountryId, nameCode: rowCountryLabel } : null,
          state: rowStateId ? { id: rowStateId, nameCode: rowStateLabel } : null,
          city: rowCityId ? { id: rowCityId, name: rowCityLabel } : null,
          postalCode: rowPostalId ? { id: rowPostalId, code: rowPostalLabel } : null
        };

        this.customerAddressArray.push(
          this.createCustomerAddressRowGroup({
            ...row,
            addressTypeId: rowTypeId,
            countryId: rowCountryId,
            stateId: rowStateId,
            cityId: rowCityId,
            postalCodeId: rowPostalId,
            addressTypeName: rowTypeLabel,
            countryName: rowCountryLabel,
            stateName: rowStateLabel,
            cityName: rowCityLabel,
            postalCodeValue: rowPostalLabel
          })
        );
      });
    }
    this.resetAddressRowForm();
    this.syncCustomerAddressTableRows();

    // Populate existing documents
    const existingDocs = (data.attachments || data.documents || []) as unknown as UploadedFile[];
    this.displayDocumentArray = Array.isArray(existingDocs) ? [...existingDocs] : [];
    this.uploadedFiles = [];

    if (this.isReadOnly()) {
      this.customerForm.disable({ emitEvent: false });
    }

    this.isHydrating = false;
    this.cdr.markForCheck();
  }

  // ── Cascading Payload Builders ──────────────────────────────────────────────

  private buildStatePayload(countryId: string | null): Record<string, unknown> {
    return {
      filters: countryId ? { countryId: { equals: countryId } } : {},
      sortBy: 'nameCode',
      sortOrder: 'asc',
      select: { id: true, nameCode: true, stateCode: true }
    };
  }

  private buildCityPayload(stateId: string | null): Record<string, unknown> {
    return {
      filters: stateId ? { stateId: { equals: stateId } } : {},
      sortBy: 'name',
      sortOrder: 'asc'
    };
  }

  private buildPostalCodePayload(cityId: string | null): Record<string, unknown> {
    return {
      filters: cityId ? { cityId: { equals: cityId } } : {},
      include: { area: { orderBy: { code: 'asc' } } },
      sortBy: ''
    };
  }

  // ── Main Dropdown Selection Handlers ────────────────────────────────────────

  onCompanyTypeSelect(option: LookupOption | null): void {
    this.selectedCompanyTypeOption = option;
  }

  onCustomerGroupSelect(option: LookupOption | null): void {
    this.selectedCustomerGroupOption = option;
  }

  onCategorySelect(option: LookupOption | null): void {
    this.selectedCategoryOption = option;
  }

  onLobSelect(option: LookupOption | null): void {
    this.selectedLobOption = option;
  }

  onSalesPersonSelect(option: LookupOption | null): void {
    this.selectedSalesPersonOption = option;
  }

  onAccountManagerSelect(option: LookupOption | null): void {
    this.selectedAccountManagerOption = option;
  }

  onMobileCountrySelect(country: LookupOption | null): void {
    if (this.isHydrating || this.isReadOnly() || !country) return;

    // Prevent MobileCountryInput's initial company-default country from overwriting a saved edit-mode countryId
    if (
      this.customerId &&
      this.loadedCountryId &&
      !this.hasHandledInitialMobileCountry &&
      country.id !== this.loadedCountryId
    ) {
      this.hasHandledInitialMobileCountry = true;
      this.customerForm.get('countryId')?.setValue(this.loadedCountryId, { emitEvent: false });
      this.cdr.markForCheck();
      return;
    }
    this.hasHandledInitialMobileCountry = true;

    const prevCountryId = this.selectedCountryOption?.id || null;
    const nextCountryId = country.id || null;
    const nameCode =
      country.nameCode ||
      country.label ||
      (country.name && country.code ? `${country.name} (${country.code})` : country.name) ||
      '';

    this.selectedCountryOption = nextCountryId ? { ...country, id: nextCountryId, nameCode } : null;
    this.statePayload = this.buildStatePayload(nextCountryId);

    if (prevCountryId && prevCountryId !== nextCountryId) {
      this.selectedStateOption = null;
      this.selectedCityOption = null;
      this.selectedPostalCodeOption = null;
      this.customerForm.patchValue({ stateId: null, cityId: null, postalCodeId: null }, { emitEvent: false });
      this.cityPayload = this.buildCityPayload(null);
      this.postalCodePayload = this.buildPostalCodePayload(null);
    }

    this.cdr.markForCheck();
  }

  onCountrySelect(option: LookupOption | null): void {
    this.selectedCountryOption = option;
    const countryId = option?.id || null;
    this.selectedStateOption = null;
    this.selectedCityOption = null;
    this.selectedPostalCodeOption = null;
    this.customerForm.patchValue(
      { countryId, stateId: null, cityId: null, postalCodeId: null },
      { emitEvent: false }
    );
    this.statePayload = this.buildStatePayload(countryId);
    this.cityPayload = this.buildCityPayload(null);
    this.postalCodePayload = this.buildPostalCodePayload(null);
    this.cdr.markForCheck();
  }

  onStateSelect(option: LookupOption | null): void {
    this.selectedStateOption = option;
    const stateId = option?.id || null;
    this.selectedCityOption = null;
    this.selectedPostalCodeOption = null;
    this.customerForm.patchValue({ stateId, cityId: null, postalCodeId: null }, { emitEvent: false });
    this.cityPayload = this.buildCityPayload(stateId);
    this.postalCodePayload = this.buildPostalCodePayload(null);
    this.cdr.markForCheck();
  }

  onCitySelect(option: LookupOption | null): void {
    this.selectedCityOption = option;
    const cityId = option?.id || null;
    this.selectedPostalCodeOption = null;
    this.customerForm.patchValue({ cityId, postalCodeId: null }, { emitEvent: false });
    this.postalCodePayload = this.buildPostalCodePayload(cityId);
    this.cdr.markForCheck();
  }

  onPostalCodeSelect(option: LookupOption | null): void {
    this.selectedPostalCodeOption = option;
    this.customerForm.get('postalCodeId')?.setValue(option?.id || null, { emitEvent: false });
  }

  // ── Input Formatting Helpers ────────────────────────────────────────────────

  onCreditLimitInput(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    if (!input) return;
    const digits = input.value.replace(/\D/g, '');
    const formatted = digits ? Number(digits).toLocaleString('en-IN') : '';
    if (input.value !== formatted) {
      input.value = formatted;
    }
    this.customerForm.get('creditLimit')?.setValue(formatted);
  }

  private formatCreditLimit(value: number | string | null | undefined): string {
    if (value === null || value === undefined || value === '') return '';
    const numeric = Number(String(value).replace(/,/g, ''));
    if (isNaN(numeric)) return '';
    return numeric.toLocaleString('en-IN');
  }

  private applyGstPrefix(): void {
    const pan = String(this.customerForm.get('panNo')?.value || '').trim().toUpperCase();
    const stateCode = String(this.gstFormStateOption?.stateCode || '').trim();
    const gstCtrl = this.gstRowForm.get('gstNo');
    if (!gstCtrl || pan.length < 10 || !stateCode) return;

    const prefix = `${stateCode}${pan}`;
    const current = String(gstCtrl.value || '').trim().toUpperCase();
    if (current.length === 15) return;
    if (!current || current.length <= prefix.length) {
      gstCtrl.setValue(prefix, { emitEvent: false });
    }
  }

  private syncGstRowsPanPrefix(): void {
    const pan = String(this.customerForm.get('panNo')?.value || '').trim().toUpperCase();
    if (pan.length < 10 || this.gstDetailArray.length === 0) return;

    let changed = false;
    this.gstDetailArray.controls.forEach((ctrl, idx) => {
      const stateCode = String(this.gstRowStateOptions[idx]?.stateCode || '').trim();
      if (!stateCode) return;
      const prefix = `${stateCode}${pan}`;
      const current = String(ctrl.get('gstNo')?.value || '').trim().toUpperCase();
      if (current.length === 15) return;
      if (!current || current.length <= prefix.length) {
        ctrl.get('gstNo')?.setValue(prefix, { emitEvent: false });
        changed = true;
      }
    });
    if (changed) {
      this.syncGstTableRows();
    }
  }

  toggleTabularViewMode(): void {
    this.tabularViewMode.update((mode) => (mode === 'tabs' ? 'list' : 'tabs'));
  }

  onTabularTabChange(event: { index: number }): void {
    this.activeTabularTabIndex = event.index;
  }

  // ── Contacts Tabular Actions ────────────────────────────────────────────────

  saveContactRow(): void {
    if (this.isReadOnly()) return;
    this.contactRowForm.markAllAsTouched();
    if (this.contactRowForm.invalid) {
      this.cdr.markForCheck();
      return;
    }

    const editIdx = this.editingContactIndex();
    if (editIdx === null && this.contactsArray.length >= MAX_CONTACT_ROWS) {
      this.utilityService.showWarn(
        this.t('common.contactsMaxRowsReached', 'Maximum {max} contact rows allowed.', { max: MAX_CONTACT_ROWS })
      );
      return;
    }

    const raw = this.contactRowForm.getRawValue();
    const name = String(raw.name || '').trim();
    const phone = String(raw.phone || '').trim();
    const email = String(raw.email || '').trim().toLowerCase();
    const role = String(raw.role || '').trim();

    const duplicate = this.contactsArray.controls.some((ctrl, idx) => {
      if (idx === editIdx) return false;
      const val = ctrl.getRawValue();
      return (
        String(val.name || '').trim().toLowerCase() === name.toLowerCase() ||
        String(val.phone || '').trim() === phone ||
        String(val.email || '').trim().toLowerCase() === email
      );
    });
    if (duplicate) {
      this.utilityService.showWarn(
        this.t('errorMessages.duplicateContact', 'Duplicate contact (name, phone, or email) is not allowed.')
      );
      return;
    }

    const rowPayload: CustomerContactItem = { name, phone, email: String(raw.email || '').trim(), role };

    if (editIdx !== null && editIdx >= 0 && editIdx < this.contactsArray.length) {
      this.contactsArray.at(editIdx).patchValue(rowPayload, { emitEvent: false });
    } else {
      this.contactsArray.push(this.createContactRowGroup(rowPayload));
    }

    this.resetContactRowForm();
    this.syncContactsTableRows();
  }

  editContactRow(origIdx: number): void {
    if (this.isReadOnly()) return;
    const val = this.contactsArray.at(origIdx).getRawValue();
    this.contactRowForm.reset(val, { emitEvent: false });
    this.editingContactIndex.set(origIdx);
    this.showContactsForm.set(true);
    this.activeTabularTabIndex = 0;
    this.cdr.markForCheck();
  }

  deleteContactRow(origIdx: number): void {
    if (this.isReadOnly()) return;
    if (this.editingContactIndex() === origIdx) {
      this.resetContactRowForm();
    } else if (this.editingContactIndex() !== null && this.editingContactIndex()! > origIdx) {
      this.editingContactIndex.update((idx) => (idx !== null ? idx - 1 : null));
    }
    this.contactsArray.removeAt(origIdx);
    this.syncContactsTableRows();
  }

  resetContactRowForm(): void {
    this.editingContactIndex.set(null);
    this.contactRowForm.reset({ id: null, name: '', phone: '', email: '', role: '' });
  }

  private syncContactsTableRows(): void {
    this.contactsTableRows.set(
      this.contactsArray.controls.map((ctrl) => {
        const val = ctrl.getRawValue();
        return {
          name: val.name || '',
          phone: val.phone || '',
          email: val.email || '',
          role: val.role || ''
        };
      })
    );
    this.cdr.markForCheck();
  }

  // ── GST Details Tabular Actions ─────────────────────────────────────────────

  onGstStateSelect(option: LookupOption | null): void {
    this.gstFormStateOption = option;
    this.gstRowForm.patchValue(
      {
        stateId: option?.id || null,
        stateName: option?.nameCode || ''
      },
      { emitEvent: false }
    );
    this.applyGstPrefix();
  }

  saveGstRow(): void {
    if (this.isReadOnly()) return;
    this.gstRowForm.markAllAsTouched();
    if (this.gstRowForm.invalid) {
      this.cdr.markForCheck();
      return;
    }

    const editIdx = this.editingGstIndex();
    if (editIdx === null && this.gstDetailArray.length >= MAX_GST_ROWS) {
      this.utilityService.showWarn(
        this.t('common.gstDetailsMaxRowsReached', 'Maximum {max} GST detail rows allowed.', { max: MAX_GST_ROWS })
      );
      return;
    }

    const raw = this.gstRowForm.getRawValue();
    const gstNo = String(raw.gstNo || '').trim().toUpperCase();

    if (gstNo) {
      const duplicate = this.gstDetailArray.controls.some((ctrl, idx) => {
        if (idx === editIdx) return false;
        return String(ctrl.get('gstNo')?.value || '').trim().toUpperCase() === gstNo;
      });
      if (duplicate) {
        this.utilityService.showWarn(this.t('errorMessages.duplicateGstNo', 'Duplicate GST No is not allowed.'));
        return;
      }
    }

    const rowPayload = {
      ...raw,
      address1: String(raw.address1 || '').trim(),
      address2: String(raw.address2 || '').trim(),
      gstNo,
      stateName: this.gstFormStateOption?.nameCode || raw.stateName || ''
    };

    if (editIdx !== null && editIdx >= 0 && editIdx < this.gstDetailArray.length) {
      this.gstDetailArray.at(editIdx).patchValue(rowPayload, { emitEvent: false });
      if (this.gstFormStateOption) {
        this.gstRowStateOptions[editIdx] = this.gstFormStateOption;
      }
    } else {
      const nextIdx = this.gstDetailArray.length;
      this.gstDetailArray.push(this.createGstRowGroup(rowPayload));
      if (this.gstFormStateOption) {
        this.gstRowStateOptions[nextIdx] = this.gstFormStateOption;
      }
    }

    this.resetGstRowForm();
    this.syncGstTableRows();
  }

  editGstRow(origIdx: number): void {
    if (this.isReadOnly()) return;
    const val = this.gstDetailArray.at(origIdx).getRawValue();
    this.gstFormStateOption =
      this.gstRowStateOptions[origIdx] || (val.stateId ? { id: val.stateId, nameCode: val.stateName } : null);
    this.gstRowForm.reset(val, { emitEvent: false });
    this.editingGstIndex.set(origIdx);
    this.showGstForm.set(true);
    this.activeTabularTabIndex = 1;
    this.cdr.markForCheck();
  }

  deleteGstRow(origIdx: number): void {
    if (this.isReadOnly()) return;
    if (this.editingGstIndex() === origIdx) {
      this.resetGstRowForm();
    } else if (this.editingGstIndex() !== null && this.editingGstIndex()! > origIdx) {
      this.editingGstIndex.update((idx) => (idx !== null ? idx - 1 : null));
    }

    const reindexed: Record<number, LookupOption> = {};
    this.gstDetailArray.controls.forEach((_, i) => {
      if (i < origIdx && this.gstRowStateOptions[i]) reindexed[i] = this.gstRowStateOptions[i];
      else if (i > origIdx && this.gstRowStateOptions[i]) reindexed[i - 1] = this.gstRowStateOptions[i];
    });
    this.gstRowStateOptions = reindexed;
    this.gstDetailArray.removeAt(origIdx);
    this.syncGstTableRows();
  }

  resetGstRowForm(): void {
    this.editingGstIndex.set(null);
    this.gstFormStateOption = null;
    this.gstRowForm.reset({ id: null, address1: '', address2: '', stateId: null, stateName: '', gstNo: '' });
  }

  private syncGstTableRows(): void {
    this.gstTableRows.set(
      this.gstDetailArray.controls.map((ctrl, i) => {
        const val = ctrl.getRawValue();
        return {
          address1: val.address1 || '',
          address2: val.address2 || '',
          stateName: this.gstRowStateOptions[i]?.nameCode || val.stateName || '',
          gstNo: val.gstNo || ''
        };
      })
    );
    this.cdr.markForCheck();
  }

  // ── Customer Address Tabular Actions ────────────────────────────────────────

  onAddressTypeSelect(option: LookupOption | null): void {
    this.addressFormTypeOption = option;
    this.addressRowForm.patchValue(
      {
        addressTypeId: option?.id || null,
        addressTypeLabel: option?.codeValue || ''
      },
      { emitEvent: false }
    );
  }

  onAddressCountrySelect(option: LookupOption | null): void {
    this.addressFormCountryOption = option;
    const countryId = option?.id || null;
    this.addressFormStateOption = null;
    this.addressFormCityOption = null;
    this.addressFormPostalCodeOption = null;
    this.addressRowForm.patchValue(
      {
        countryId,
        countryLabel: option?.nameCode || '',
        stateId: null,
        stateLabel: '',
        cityId: null,
        cityLabel: '',
        postalCodeId: null,
        postalCodeLabel: ''
      },
      { emitEvent: false }
    );
    this.addressStatePayload = this.buildStatePayload(countryId);
    this.addressCityPayload = this.buildCityPayload(null);
    this.addressPostalCodePayload = this.buildPostalCodePayload(null);
    this.cdr.markForCheck();
  }

  onAddressStateSelect(option: LookupOption | null): void {
    this.addressFormStateOption = option;
    const stateId = option?.id || null;
    this.addressFormCityOption = null;
    this.addressFormPostalCodeOption = null;
    this.addressRowForm.patchValue(
      {
        stateId,
        stateLabel: option?.nameCode || '',
        cityId: null,
        cityLabel: '',
        postalCodeId: null,
        postalCodeLabel: ''
      },
      { emitEvent: false }
    );
    this.addressCityPayload = this.buildCityPayload(stateId);
    this.addressPostalCodePayload = this.buildPostalCodePayload(null);
    this.cdr.markForCheck();
  }

  onAddressCitySelect(option: LookupOption | null): void {
    this.addressFormCityOption = option;
    const cityId = option?.id || null;
    this.addressFormPostalCodeOption = null;
    this.addressRowForm.patchValue(
      {
        cityId,
        cityLabel: option?.name || '',
        postalCodeId: null,
        postalCodeLabel: ''
      },
      { emitEvent: false }
    );
    this.addressPostalCodePayload = this.buildPostalCodePayload(cityId);
    this.cdr.markForCheck();
  }

  onAddressPostalCodeSelect(option: LookupOption | null): void {
    this.addressFormPostalCodeOption = option;
    this.addressRowForm.patchValue(
      {
        postalCodeId: option?.id || null,
        postalCodeLabel: option?.code || ''
      },
      { emitEvent: false }
    );
  }

  saveAddressRow(): void {
    if (this.isReadOnly()) return;
    this.addressRowForm.markAllAsTouched();
    if (this.addressRowForm.invalid) {
      this.cdr.markForCheck();
      return;
    }

    const editIdx = this.editingAddressIndex();
    if (editIdx === null && this.customerAddressArray.length >= MAX_ADDRESS_ROWS) {
      this.utilityService.showWarn(
        this.t('common.customerAddressesMaxRowsReached', 'Maximum {max} customer address rows allowed.', {
          max: MAX_ADDRESS_ROWS
        })
      );
      return;
    }

    const raw = this.addressRowForm.getRawValue();
    const normalizedRow = {
      addressTypeId: raw.addressTypeId,
      address1: String(raw.address1 || '').trim(),
      address2: String(raw.address2 || '').trim(),
      countryId: raw.countryId,
      stateId: raw.stateId,
      cityId: raw.cityId,
      postalCodeId: raw.postalCodeId
    };

    const duplicate = this.customerAddressArray.controls.some((ctrl, idx) => {
      if (idx === editIdx) return false;
      const v = ctrl.getRawValue();
      return (
        v.addressTypeId === normalizedRow.addressTypeId &&
        String(v.address1 || '').trim().toLowerCase() === normalizedRow.address1.toLowerCase() &&
        String(v.address2 || '').trim().toLowerCase() === normalizedRow.address2.toLowerCase() &&
        v.countryId === normalizedRow.countryId &&
        v.stateId === normalizedRow.stateId &&
        v.cityId === normalizedRow.cityId &&
        v.postalCodeId === normalizedRow.postalCodeId
      );
    });
    if (duplicate) {
      this.utilityService.showWarn(
        this.t('errorMessages.duplicateCustomerAddress', 'Duplicate customer address is not allowed.')
      );
      return;
    }

    const rowPayload = {
      ...raw,
      ...normalizedRow,
      addressTypeLabel: this.addressFormTypeOption?.codeValue || raw.addressTypeLabel || '',
      countryLabel: this.addressFormCountryOption?.nameCode || raw.countryLabel || '',
      stateLabel: this.addressFormStateOption?.nameCode || raw.stateLabel || '',
      cityLabel: this.addressFormCityOption?.name || raw.cityLabel || '',
      postalCodeLabel: this.addressFormPostalCodeOption?.code || raw.postalCodeLabel || ''
    };

    const optSnapshot = {
      addressType: this.addressFormTypeOption,
      country: this.addressFormCountryOption,
      state: this.addressFormStateOption,
      city: this.addressFormCityOption,
      postalCode: this.addressFormPostalCodeOption
    };

    if (editIdx !== null && editIdx >= 0 && editIdx < this.customerAddressArray.length) {
      this.customerAddressArray.at(editIdx).patchValue(rowPayload, { emitEvent: false });
      this.addressRowOptions[editIdx] = optSnapshot;
    } else {
      const nextIdx = this.customerAddressArray.length;
      this.customerAddressArray.push(this.createCustomerAddressRowGroup(rowPayload));
      this.addressRowOptions[nextIdx] = optSnapshot;
    }

    this.resetAddressRowForm();
    this.syncCustomerAddressTableRows();
  }

  editAddressRow(origIdx: number): void {
    if (this.isReadOnly()) return;
    const val = this.customerAddressArray.at(origIdx).getRawValue();
    const stored = this.addressRowOptions[origIdx] || {};

    this.addressFormTypeOption =
      stored.addressType || (val.addressTypeId ? { id: val.addressTypeId, codeValue: val.addressTypeLabel } : null);
    this.addressFormCountryOption =
      stored.country || (val.countryId ? { id: val.countryId, nameCode: val.countryLabel } : null);
    this.addressFormStateOption =
      stored.state || (val.stateId ? { id: val.stateId, nameCode: val.stateLabel } : null);
    this.addressFormCityOption =
      stored.city || (val.cityId ? { id: val.cityId, name: val.cityLabel } : null);
    this.addressFormPostalCodeOption =
      stored.postalCode || (val.postalCodeId ? { id: val.postalCodeId, code: val.postalCodeLabel } : null);

    this.addressStatePayload = this.buildStatePayload(val.countryId || null);
    this.addressCityPayload = this.buildCityPayload(val.stateId || null);
    this.addressPostalCodePayload = this.buildPostalCodePayload(val.cityId || null);

    this.addressRowForm.reset(val, { emitEvent: false });
    this.editingAddressIndex.set(origIdx);
    this.showAddressForm.set(true);
    this.activeTabularTabIndex = 2;
    this.cdr.markForCheck();
  }

  deleteAddressRow(origIdx: number): void {
    if (this.isReadOnly()) return;
    if (this.editingAddressIndex() === origIdx) {
      this.resetAddressRowForm();
    } else if (this.editingAddressIndex() !== null && this.editingAddressIndex()! > origIdx) {
      this.editingAddressIndex.update((idx) => (idx !== null ? idx - 1 : null));
    }

    const reindexed: typeof this.addressRowOptions = {};
    this.customerAddressArray.controls.forEach((_, i) => {
      if (i < origIdx && this.addressRowOptions[i]) reindexed[i] = this.addressRowOptions[i];
      else if (i > origIdx && this.addressRowOptions[i]) reindexed[i - 1] = this.addressRowOptions[i];
    });
    this.addressRowOptions = reindexed;
    this.customerAddressArray.removeAt(origIdx);
    this.syncCustomerAddressTableRows();
  }

  resetAddressRowForm(): void {
    this.editingAddressIndex.set(null);
    this.addressFormTypeOption = null;
    this.addressFormCountryOption = null;
    this.addressFormStateOption = null;
    this.addressFormCityOption = null;
    this.addressFormPostalCodeOption = null;
    this.addressStatePayload = this.buildStatePayload(null);
    this.addressCityPayload = this.buildCityPayload(null);
    this.addressPostalCodePayload = this.buildPostalCodePayload(null);
    this.addressRowForm.reset({
      id: null,
      addressTypeId: null,
      addressTypeLabel: '',
      address1: '',
      address2: '',
      countryId: null,
      countryLabel: '',
      stateId: null,
      stateLabel: '',
      cityId: null,
      cityLabel: '',
      postalCodeId: null,
      postalCodeLabel: ''
    });
  }

  private syncCustomerAddressTableRows(): void {
    this.customerAddressTableRows.set(
      this.customerAddressArray.controls.map((ctrl, i) => {
        const val = ctrl.getRawValue();
        const opts = this.addressRowOptions[i] || {};
        return {
          addressTypeName: opts.addressType?.codeValue || val.addressTypeLabel || '',
          address1: val.address1 || '',
          address2: val.address2 || '',
          countryName: opts.country?.nameCode || val.countryLabel || '',
          stateName: opts.state?.nameCode || val.stateLabel || '',
          cityName: opts.city?.name || val.cityLabel || '',
          postalCodeValue: opts.postalCode?.code || val.postalCodeLabel || ''
        };
      })
    );
    this.cdr.markForCheck();
  }

  // ── Document Upload Handlers ────────────────────────────────────────────────

  private loadCustomerDocumentTypes(): void {
    this.creditControlService
      .getCustomerDocumentTypes()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const rows = res?.data?.data || [];
          const seen = new Set<string>();
          const options: Array<{ label: string; value: string }> = [];
          rows.forEach((row) => {
            const categories = Array.isArray(row?.category) ? row.category : [];
            categories.forEach((cat) => {
              const value = String(cat || '').trim();
              if (value && !seen.has(value)) {
                seen.add(value);
                options.push({ label: value, value });
              }
            });
          });
          this.documentTypeOptionsConfig = {
            staticOptions: options,
            mapFn: (item: { label: string; value: string }) => ({
              label: String(item?.label ?? item),
              value: String(item?.value ?? item)
            })
          };
          this.documentTypesLoaded.set(true);
          this.cdr.markForCheck();
        },
        error: () => {
          this.documentTypeOptionsConfig = { staticOptions: [] };
          this.documentTypesLoaded.set(true);
          this.cdr.markForCheck();
        }
      });
  }

  onFilesChange(files: UploadedFile[]): void {
    this.uploadedFiles = (files || []).filter((file) => file && file.originalFile instanceof File);
    this.cdr.markForCheck();
  }

  onFileDelete(fileId: string): void {
    this.uploadedFiles = this.uploadedFiles.filter((file) => file.id !== fileId);
    this.cdr.markForCheck();
  }

  // ── Validation & Submit / Reset / Cancel ────────────────────────────────────

  hasError(form: AbstractControl | null, controlName: string, errorKey?: string): boolean {
    const ctrl = form?.get(controlName);
    if (!ctrl) return false;
    return errorKey
      ? ctrl.hasError(errorKey) && (ctrl.touched || ctrl.dirty)
      : ctrl.invalid && (ctrl.touched || ctrl.dirty);
  }

  onSubmit(): void {
    if (this.isReadOnly() || this.isSubmitting()) return;

    this.customerForm.markAllAsTouched();
    if (this.customerForm.invalid) {
      this.utilityService.showWarn(this.t('errorMessages.fillRequiredFields', 'Please fill all required fields'));
      this.cdr.markForCheck();
      return;
    }

    if (
      this.editingContactIndex() !== null ||
      this.editingGstIndex() !== null ||
      this.editingAddressIndex() !== null
    ) {
      this.utilityService.showWarn(
        this.t('errorMessages.confirmOrCancelRowEdit', 'Please confirm or cancel the current row edit before continuing.')
      );
      return;
    }

    const formData = this.buildSubmitFormData();
    this.isSubmitting.set(true);

    const request$ = this.customerId
      ? this.creditControlService.updateCustomer(this.customerId, formData)
      : this.creditControlService.addCustomer(formData);

    request$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        const msg =
          res?.message ||
          (this.customerId
            ? this.t('common.customerUpdatedSuccess', 'Customer updated successfully.')
            : this.t('common.customerSavedSuccess', 'Customer created successfully.'));
        this.utilityService.showSuccess(msg);
        this.onCancel();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        const fallback = this.customerId
          ? this.t('errorMessages.failedToUpdateCustomer', 'Failed to update customer.')
          : this.t('errorMessages.failedToAddCustomer', 'Failed to add customer.');
        const apiMessage = Array.isArray(err?.error?.message)
          ? err.error.message.join(', ')
          : err?.error?.message || fallback;
        this.utilityService.showError(apiMessage);
        this.cdr.markForCheck();
      }
    });
  }

  private buildSubmitFormData(): FormData {
    const raw = this.customerForm.getRawValue();
    const isEdit = !!this.customerId;

    const contacts: CustomerContactItem[] = this.contactsArray.controls.map((ctrl) => {
      const row = ctrl.getRawValue();
      return {
        name: String(row.name || '').trim(),
        phone: String(row.phone || '').trim(),
        email: String(row.email || '').trim(),
        role: String(row.role || '').trim()
      };
    });

    const gstDetail: CustomerGstDetailItem[] = this.gstDetailArray.controls.map((ctrl) => {
      const row = ctrl.getRawValue();
      return {
        address1: String(row.address1 || '').trim(),
        address2: String(row.address2 || '').trim() || undefined,
        stateId: row.stateId,
        gstNo: String(row.gstNo || '').trim().toUpperCase() || undefined
      };
    });

    const customerAddress: CustomerAddressItem[] = this.customerAddressArray.controls.map((ctrl) => {
      const row = ctrl.getRawValue();
      return {
        addressTypeId: row.addressTypeId,
        address1: String(row.address1 || '').trim(),
        address2: String(row.address2 || '').trim() || undefined,
        countryId: row.countryId,
        stateId: row.stateId,
        cityId: row.cityId,
        postalCodeId: row.postalCodeId
      };
    });

    const parsedCreditLimit =
      raw.creditLimit !== null && raw.creditLimit !== undefined && String(raw.creditLimit).trim() !== ''
        ? Number(String(raw.creditLimit).replace(/,/g, ''))
        : undefined;

    const parsedRating =
      raw.clientVendorRating !== null && raw.clientVendorRating !== undefined && raw.clientVendorRating !== ''
        ? Number(raw.clientVendorRating)
        : undefined;

    const trimmedCode = !raw.autoCodeGenerated && raw.code ? String(raw.code).trim() : '';

    const payload: Record<string, unknown> = {
      autoCodeGenerated: !!raw.autoCodeGenerated,
      ...(trimmedCode ? { code: trimmedCode } : {}),
      name: String(raw.name || '').trim(),
      mobile: String(raw.mobile || '').trim(),
      email: String(raw.email || '').trim(),
      companyTypeId: raw.companyTypeId,
      customerGroupId: raw.customerGroupId,
      categoryId: raw.categoryId,
      panNo: String(raw.panNo || '').trim().toUpperCase(),
      tanNo: String(raw.tanNo || '').trim().toUpperCase(),
      LOBId: raw.LOBId,
      salesPersonId: raw.salesPersonId,
      accountManagerId: raw.accountManagerId,
      website: String(raw.website || '').trim(),
      clientVendorCode: String(raw.clientVendorCode || '').trim() || undefined,
      clientVendorRating: parsedRating !== undefined && !isNaN(parsedRating) ? parsedRating : undefined,
      customerApiKey: String(raw.customerApiKey || '').trim() || undefined,
      creditLimit: parsedCreditLimit !== undefined && !isNaN(parsedCreditLimit) ? parsedCreditLimit : undefined,
      address1: String(raw.address1 || '').trim(),
      address2: String(raw.address2 || '').trim() || undefined,
      countryId: raw.countryId,
      stateId: raw.stateId,
      cityId: raw.cityId,
      postalCodeId: raw.postalCodeId,
      cin: String(raw.cin || '').trim().toUpperCase(),
      grRequired: !!raw.grRequired,
      rateOnFirstGr: !!raw.rateOnFirstGr,
      billingDateManual: !!raw.billingDateManual,
      blacklisted: !!raw.blacklisted,
      supplementaryBillWithoutMainBill: !!raw.supplementaryBillWithoutMainBill,
      contractRequired: !!raw.contractRequired,
      isCNSAddAllowed: !!raw.isCNSAddAllowed,
      orderBreakAllowed: !!raw.orderBreakAllowed,
      multiCNAllowed: !!raw.multiCNAllowed,
      CNBreakAllowed: !!raw.CNBreakAllowed,
      contacts,
      gstDetail,
      customerAddress
    };

    const finalPayload = Object.entries(payload).reduce<Record<string, unknown>>((acc, [key, value]) => {
      if (value === null || value === undefined || value === '') {
        return acc;
      }
      if (!isEdit && Array.isArray(value) && value.length === 0) {
        return acc;
      }
      acc[key] = value;
      return acc;
    }, {});

    const formData = new FormData();
    formData.append('data', JSON.stringify(finalPayload));

    (this.uploadedFiles || []).forEach((doc) => {
      if (!(doc.originalFile instanceof File)) return;
      const uniqueId = doc.id || `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
      const fileName = doc.originalFile.name ? `${uniqueId}_${doc.originalFile.name}` : `${uniqueId}_file`;
      formData.append('files', doc.originalFile, fileName);

      const meta: Record<string, unknown> = {
        ...doc,
        uniqueId,
        id: doc.id || null,
        name: doc.name || doc.originalFile.name,
        size: doc.originalFile.size,
        type: doc.originalFile.type,
        lastModified: doc.originalFile.lastModified,
        documentType: doc.documentType || '',
        documentNumber: doc.documentNumber || '',
        description: doc.description || '',
        objectURL: doc.objectURL,
        objectUrl: doc.objectURL
      };
      formData.append('filesMeta', JSON.stringify(meta));
    });

    return formData;
  }

  onReset(): void {
    if (this.isReadOnly()) return;
    if (this.customerId && this.initialDetailData) {
      this.patchForm(this.initialDetailData);
      this.utilityService.showInfo(this.t('common.formReset', 'Form reset to loaded data.'));
      return;
    }

    this.customerForm.reset({
      autoCodeGenerated: true,
      code: '',
      name: '',
      mobile: '',
      email: '',
      companyTypeId: null,
      customerGroupId: null,
      categoryId: null,
      panNo: '',
      tanNo: '',
      LOBId: null,
      salesPersonId: null,
      accountManagerId: null,
      website: '',
      clientVendorCode: '',
      clientVendorRating: null,
      customerApiKey: '',
      creditLimit: '',
      address1: '',
      address2: '',
      countryId: null,
      stateId: null,
      cityId: null,
      postalCodeId: null,
      cin: '',
      grRequired: false,
      rateOnFirstGr: false,
      billingDateManual: false,
      blacklisted: false,
      supplementaryBillWithoutMainBill: false,
      contractRequired: false,
      isCNSAddAllowed: false,
      orderBreakAllowed: false,
      multiCNAllowed: false,
      CNBreakAllowed: false
    });

    this.selectedCompanyTypeOption = null;
    this.selectedCustomerGroupOption = null;
    this.selectedCategoryOption = null;
    this.selectedLobOption = null;
    this.selectedSalesPersonOption = null;
    this.selectedAccountManagerOption = null;
    this.selectedCountryOption = null;
    this.selectedStateOption = null;
    this.selectedCityOption = null;
    this.selectedPostalCodeOption = null;
    this.statePayload = this.buildStatePayload(null);
    this.cityPayload = this.buildCityPayload(null);
    this.postalCodePayload = this.buildPostalCodePayload(null);

    this.contactsArray.clear();
    this.resetContactRowForm();
    this.syncContactsTableRows();

    this.gstDetailArray.clear();
    this.gstRowStateOptions = {};
    this.resetGstRowForm();
    this.syncGstTableRows();

    this.customerAddressArray.clear();
    this.addressRowOptions = {};
    this.resetAddressRowForm();
    this.syncCustomerAddressTableRows();

    this.uploadedFiles = [];
    this.displayDocumentArray = [];

    this.utilityService.showInfo(this.t('common.formCleared', 'Form cleared.'));
  }

  onCancel(): void {
    this.router.navigateByUrl(this.returnUrl);
  }
}
