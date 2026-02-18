import { Component, inject, OnInit, ChangeDetectorRef, Input } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { QuickCodeService } from '@/pages/master/quickCode/quick-code.service';
import { FileUploadComponent, FileUploadConfig, DropdownOptionsConfig } from '@/shared/components/file-upload';
import { PartyService } from '../../party.service';
import { ConfigService } from '@/pages/master/config/config.service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Router } from '@angular/router';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { UtilityService } from 'src/app/layout/service/utility.service';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { CheckboxModule } from 'primeng/checkbox';
import { MultiSelectModule } from 'primeng/multiselect';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { ProgressBarModule } from 'primeng/progressbar';
import { DropdownModule } from 'primeng/dropdown';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { primeNgModules } from '@/importPrimeNg';
import { TabViewModule } from 'primeng/tabview';
import { GlobalService } from '@/pages/master/global/global.service';
import { ItemService } from '@/pages/master/item/item.service';
import { ThemeProvider } from 'primeng/config';
import { GeoServiceService } from '@/pages/master/geo-location/geo-service.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

@Component({
  selector: 'app-contract-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DropdownModule,
    FileUploadComponent,
    CardModule,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    InputNumberModule,
    SelectModule,
    DatePickerModule,
    CheckboxModule,
    MultiSelectModule,
    ConfirmDialogModule,
    ToastModule,
    TooltipModule,
    ProgressBarModule,
    MultiSelectModule,
    TableModule,
    DialogModule,
    primeNgModules,
    TabViewModule,
    UiLabelPipe
  ],
  templateUrl: './contract-form.component.html',
  styleUrls: ['./contract-form.component.scss']
})
export class ContractFormComponent implements OnInit {
  contractId: string | null = null;
  isSubmitted: boolean = false;
  mainClauseCodeOptions: any[] = [];
  subClauseCodeOptions: any[] = [];
  dieselUomOptions: any[] = [];
  liabilitiesInputForm: FormGroup;
  dieselInputForm: FormGroup;
  exceptionInputForm: FormGroup;
  rateBasisCodeOptions: any[] = [];
  chargeTypeOptions: any[] = [];
  serviceIdOptions: any[] = [];
  subServiceIdOptions: any[] = [];
  ntSubServiceIdOptions: any[] = [];
  allSubServices: any[] = []; // Master list for all subservices
  allGeoNames: any[] = []; // Master list for all geo names
  exceptionGeoNameOptions: { label: string; value: string }[] = [];
  contractForm: FormGroup;
  rateChartInputForm: FormGroup;
  ntRateChartInputForm: FormGroup;
  ntRateCharts!: FormArray;
  rateCharts!: FormArray;
  liabilities!: FormArray;
  diesels!: FormArray;
  exception!: FormArray;
  documents!: FormArray;
  documentTypeOptions: any[] = [];
  isEditMode: boolean = false;
  displayDocumentArray: any[] = [];
  uploadedFiles: any[] = [];
  geoTypeOptions: { label: string; value: string }[] = [];
  fromGeoNameOptions: { label: string; value: string }[] = [];
  toGeoNameOptions: { label: string; value: string }[] = [];
  geoNameOptions: { label: string; value: string }[] = [];
  categories: any[] = [];
  minimumChargeUomOptions: any[] = [];
  customers: any[] = [];
  zoneTypeOptions: any[] = [];
  chargeBasisOption: { label: string; value: string }[] = [
    { label: 'Invoice Value', value: 'INVOICE_VALUE' },
    { label: 'Freight Value', value: 'FREIGHT_VALUE' },
    { label: 'Other', value: 'OTHER' }
  ];
  chargeTypeOption: { label: string; value: string }[] = [
    { label: 'Fixed', value: 'FIXED' },
    { label: 'Percentage', value: 'PERCENTAGE' }
  ];
  transitUom: any[] = [];
  materialTypes: any[] = [];
  dieselCityOptions: any[] = [];
  vehicleTypes: any[] = [];
  fromDeliveryZoneOptions=[];
  toDeliveryZoneOptions=[];
  deliveryZoneOptions=[];
  areaNameOptions=[];

  geoTypeT:string='';
  fromGeoName:string='';
  toGeoName:string='';

  geoType:string='';
  geoName:string='';

  zoneType:string='';
  geoTypeE:string='';


  rateChartEditIndex: number | null = null;
  ntRateChartEditIndex: number | null = null;
  liabilityEditIndex: number | null = null;
  dieselEditIndex: number | null = null;
  exceptionTimeEditIndex: number | null = null;
  isReadOnly: boolean = false;
  contractVersions: any[] = [];
  vendors: any[] = []; // Vendor options for dropdown
  contractTypeOptions: { label: string; value: string }[] = [
    { label: 'BUY', value: 'BUY' },
    { label: 'SELL', value: 'SELL' }
  ];
  typeOptions: { label: string; value: string }[] = [
    { label: 'SLA', value: 'SLA' },
    { label: 'Terms & Conditions', value: 'TERMS_AND_CONDITIONS' }
  ]
  tabularVisibility: { [key: string]: boolean } = {
    rateCharts: false,
    ntRateCharts: false,
    liabilities: false,
    diesels: false,
    exception: false
  };
  @Input() selectedData: any = null;
  private commonFunctionService = inject(CommonFunctionService);
  private utilityService = inject(UtilityService);

  private router = inject(Router);
  geoTypeEndpoints: { [key: string]: { endpoint: string; optionLabel: (item: any) => string; optionValue: string; payload: any } } = {
    'State': {
      endpoint: 'state/search-state',
      optionLabel: (item: any) => `${item.code} - ${item.name}`,
      optionValue: 'name',
      payload: {}
    },
    'City': {
      endpoint: 'city/search-city',
      optionLabel: (item: any) => item.name,
      optionValue: 'name',
      payload: {}
    },
    'Country': {
      endpoint: 'country/search-country',
      optionLabel: (item: any) => `${item.code} - ${item.name}`,
      optionValue: 'name',
      payload: {}
    },
    'ShipPoint': {
      endpoint: 'shipPoint/search-shipPoint',
      optionLabel: (item: any) => item.name,
      optionValue: 'name',
      payload: {}
    }
  };
  endpoints = {
    ADD: `contract/add-contract`,
    GET_ALL: `contract/search-contract`,
    UPDATE: `contract/update-contract`,
    DELETE: `contract/delete-contract`,
    GET_DETAIL: `contract/details-contract`,
    DELETE_IMAGE: `document/delete`,
    GET_ODA: `oda/search-oda`
  }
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
    payload: { filters: { codeType: 'ContractDocument' }, sortBy: 'codeValue', sortOrder: 'asc' },
    labelField: 'codeValue',
    valueField: 'id'
  };

  onFilesChange(files: any[]) {
    const newFiles = files.filter(f => f && f.originalFile);
    if (newFiles && newFiles.length) {
      this.uploadedFiles = newFiles;
    }
  }

  onFilePreview(file: any) {
    // Implement preview logic or emit event as needed
    // Example: open modal or set previewed file state
    // (No-op for now)
  }

  onFileDownload(file: any) {
    // Implement download logic or emit event as needed
    // (No-op for now)
  }

  onFileDelete(fileId: string) {

  }

  conditionalRequiredValidator(dependentField: string, controlNames: string[]): ValidatorFn {
    return (formGroup: AbstractControl): ValidationErrors | null => {
      const dependentControl = formGroup.get(dependentField);
      const dependentValue = dependentControl?.value;

      // Check if incrementRate has a valid value (not null, not zero, not empty)
      const hasValue = dependentValue !== null &&
        dependentValue !== '' &&
        dependentValue !== 0 &&
        dependentValue !== '0';

      const errors: ValidationErrors = {};

      controlNames.forEach(controlName => {
        const control = formGroup.get(controlName);

        if (control) {
          if (hasValue) {
            // incrementRate has value, so these fields are required
            if (!control.value || (Array.isArray(control.value) && control.value.length === 0)) {
              errors[controlName] = { conditionalRequired: true };
            }
          } else {
            // incrementRate is empty/null/zero, so clear any errors
            if (control.errors?.['conditionalRequired']) {
              delete control.errors['conditionalRequired'];
              control.updateValueAndValidity({ emitEvent: false });
            }
          }
        }
      });

      return Object.keys(errors).length > 0 ? errors : null;
    };
  }

  constructor(
    private fb: FormBuilder,
    private quickCodeService: QuickCodeService,
    private partyService: PartyService,
    private globalService: GlobalService,
    private cdr: ChangeDetectorRef,
    private configService: ConfigService,
    private itemService: ItemService,
    private http: HttpClient,
    private geoService: GeoServiceService,
  ) {
    this.contractForm = this.fb.group({});
    this.rateChartInputForm = this.fb.group({
      materialTypeId: [null,],
      vehicleTypeId: [null, Validators.required],
      geoType: [null, Validators.required],
      fromGeoName: [null, Validators.required],
      fromDeliveryZone: [null, Validators.required],
      toDeliveryZone: [null, Validators.required],
      toGeoName: [null, Validators.required],
      km: [0, [Validators.required, Validators.pattern(/^\d*\.?\d+$/)]],
      transitTime: [0, [Validators.required, Validators.pattern(/^\d+$/)]],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      freightRate: [0, [Validators.required, Validators.pattern(/^\d*\.?\d+$/)]],
      rateBasisCode: [null, Validators.required],
      chargeTypeId: [null, Validators.required],
      transitUom: [null, Validators.required],
      serviceId: [null, Validators.required],
      subServiceId: [null, Validators.required],
      baseValue: [0, [Validators.required, Validators.pattern(/^\d*\.?\d+$/)]],
      incrementRate: [0, [Validators.required, Validators.pattern(/^\d*\.?\d+$/)]],
      baseUom: [null],
      includingChargeType: [[]]
    }, {
      validators: this.conditionalRequiredValidator('incrementRate', ['baseUom', 'includingChargeType'])
    });
    this.ntRateChartInputForm = this.fb.group({
      materialTypeId: [null,],
      geoType: [null, Validators.required],
      GeoName: [null, Validators.required],
      deliveryZone: [null, Validators.required],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      freightRate: [0, [Validators.required, Validators.pattern(/^\d*\.?\d+$/)]],
      rateBasisCode: [null, Validators.required],
      chargeTypeId: [null, Validators.required],
      serviceId: [null, Validators.required],
      subServiceId: [null, Validators.required],
      baseValue: [0, [Validators.required, Validators.pattern(/^\d*\.?\d+$/)]],
      incrementRate: [0, [Validators.required, Validators.pattern(/^\d*\.?\d+$/)]],
      baseUom: [null],
      includingChargeType: [[]]
    },
      {
        validators: this.conditionalRequiredValidator('incrementRate', ['baseUom', 'includingChargeType'])
      });
    this.liabilitiesInputForm = this.fb.group({
      type: [null, Validators.required],
      mainClauseCodeId: [null, Validators.required],
      subClauseCodeId: [null, Validators.required],
      applicable: [false],
      chargeType: [null],
      chargeRate: [0],
      chargeBasis: [null],
      clauseDetails: ['', Validators.required]
    });
    this.dieselInputForm = this.fb.group({
      baseValue: [0, Validators.required],
      baseDate: ['', Validators.required],
      fuelPercentageOfFreight: ['', Validators.required],
      fuelChangePercentage: [0],
      fuelCity: [[], [Validators.required, Validators.minLength(1)]]
    })
    this.exceptionInputForm = this.fb.group({
      zoneTypeId: [null, Validators.required],
      geoType: [null, Validators.required],
      areaName: [null, Validators.required],
      additionDays: [0],
      chargeType: [null],
      chargeRate: [0],
      chargeBasis: [null]
    })
  }

  onChangeNtService(event: any) {
    const startDate = this.contractForm.get('contractStartDate')?.value;
    const endDate = this.contractForm.get('contractEndDate')?.value;
    if (startDate && endDate) {
      !this.ntRateChartInputForm.get('startDate')?.value && this.ntRateChartInputForm.get('startDate')?.setValue(startDate);
      !this.ntRateChartInputForm.get('endDate')?.value && this.ntRateChartInputForm.get('endDate')?.setValue(endDate);
    }
  }

  onChangeService(event: any) {
    const startDate = this.contractForm.get('contractStartDate')?.value;
    const endDate = this.contractForm.get('contractEndDate')?.value;
    if (startDate && endDate) {
      !this.rateChartInputForm.get('startDate')?.value && this.rateChartInputForm.get('startDate')?.setValue(startDate);
      !this.rateChartInputForm.get('endDate')?.setValue(endDate) && this.rateChartInputForm.get('endDate')?.setValue(endDate);
    }
  }

  ngOnInit(): void {
    this.loadMainClauseCode();
    this.loadSubClauseCode();
    this.loadDieselUom();
    this.loadRateBasisCode();
    this.loadChargeTypes();
    this.loadServiceOptions();
    this.loadAllSubServices();
    this.serviceChangeListener();
    this.initContractForm();
    this.loadCategories();
    this.loadCustomers();
    this.loadCityOptions();
    this.loadVendors();
    this.loadMaterialType();
    this.loadVehicleType();
    this.geoTypeChangeListener();
    this.ntGeoTypeChangeListener();
    this.ntServiceChangeListener();
    // this.exceptionGeoTypeChangeListener();
    this.loadMinimumChargeUom();
    this.loadTransitUom();
    this.loadZoneTypes();
    this.setupChargeTypeValidation();


    // Fetch geoType options
    this.http.post<any>(
      environment.baseUrl + 'quick/search-generalCode',
      { filters: { codeType: 'Geo' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe(res => {
      this.geoTypeOptions = res?.data?.data?.map((item: any) => ({ label: item.codeValue, value: item.codeValue }));
    });

    // Autofill logic for edit mode
    let initialValue: any = null;
    try {
      const nav = (window && window.history && window.history.state && window.history.state.info) ? window.history.state.info : null;
      if (nav && nav.initialValue) {
        initialValue = nav.initialValue;
        this.contractVersions = nav.contractVersions || initialValue.versions || [];
        this.isEditMode = true;
        this.contractId = initialValue.id || null;
        this.isSubmitted = (initialValue.status?.codeValue === 'Submitted' || initialValue.status?.codeValue === 'Resubmitted') ? true : false;
      }
      if (nav.viewOnly) {
        this.isReadOnly = nav.viewOnly || false;
      }
    } catch (e) { this.isEditMode = false; }
    // Patch immediately after form and arrays are initialized
    if (this.isEditMode && initialValue?.id) {
      this.getContractDetails(initialValue.id);
    }
    if (this.selectedData?.id) {
      this.isReadOnly = true;
      this.getContractDetails(this.selectedData.contractId);
    }
  }


  private getContractDetails(id: string): void {
    if (!id) return;
    let apiPayload: any = {
      page: 1,
      limit: 10,
      include: {
        attachments: true,
        customer: { select: { nameCode: true } },
        liabilities: {
          include: {
            mainClauseCode: { select: { codeValue: true } },
            subClauseCode: { select: { codeValue: true } },
          }
        },
        fuelSurcharge: {
          include: {
            fuelCity: {
              include: { city: { select: { name: true } } }
            }
          }
        },
        category: { select: { codeValue: true } },
        rateCharts: {
          include: {
            service: { select: { nameCode: true } },
            subService: { select: { name: true } },
            materialType: { select: { nameCode: true } },
            vehicleType: { select: { vehicleType: true } },
            includingChargeType: { select: { chargeType: { select: { id: true, nameCode: true } } } }
          }
        },
        ntRateCharts: {
          include: {
            service: { select: { nameCode: true } },
            subService: { select: { name: true } },
            materialType: { select: { nameCode: true } },
            includingChargeType: { select: { chargeType: { select: { id: true, nameCode: true } } } }
          }
        },
        exception: true,
        status: { select: { codeValue: true } }
      }
    };
    let versions = structuredClone(apiPayload.include);
    delete versions.status;
    apiPayload.include = { ...apiPayload.include, versions: { include: versions } };
    const apiEndpoint = environment.baseUrl + this.endpoints.GET_DETAIL;
    this.commonFunctionService.postApi(apiEndpoint, { id, ...apiPayload }).subscribe((res: any) => {
      const contractData = res?.data?.data || null;
      this.patchFormWithInitialValue(contractData);
    });
  }

  patchFormWithInitialValue(initialValue: any) {
    if (!initialValue) return;
    this.contractForm.patchValue({
      contractName: initialValue.contractName || '',
      contractDescription: initialValue.contractDescription || '',
      customerProjectName: initialValue.customerProjectName || '',
      rfpNumber: initialValue.rfpNumber || '',
      rfpDate: initialValue.rfpDate ? this.convertToDate(initialValue.rfpDate) : '',
      categoryId: initialValue.categoryId || null,
      minimumChargeUom: initialValue.minimumChargeUom || null,
      contractStartDate: initialValue.contractStartDate ? this.convertToDate(initialValue.contractStartDate) : '',
      contractEndDate: initialValue.contractEndDate ? this.convertToDate(initialValue.contractEndDate) : '',
      loadingCutOffTime: initialValue.loadingCutOffTime || '',
      arrivalForUnloadingCutOffTime: initialValue.arrivalForUnloadingCutOffTime || '',
      standardContract: initialValue.standardContract || false,
      customerId: initialValue.customerId || null,
      vendorId: initialValue.vendorId || null,
      type: initialValue.type || null
    });
    if (Array.isArray(initialValue.rateCharts)) {
      this.rateCharts.clear();
      initialValue.rateCharts.forEach((rc: any) => {
        const includingChargeTypeIds = Array.isArray(rc.includingChargeType)
          ? rc.includingChargeType.map((item: any) => item.chargeType?.id).filter(Boolean)
          : [];
        this.rateCharts.push(this.fb.group({
          materialTypeId: [rc.materialTypeId || null],
          vehicleTypeId: [rc.vehicleTypeId || null],
          geoType: [rc.geoType || null],
          fromGeoName: [rc.fromGeoName || null],
          fromDeliveryZone: [rc.fromDeliveryZone || null],
          toDeliveryZone: [rc.toDeliveryZone || null],
          toGeoName: [rc.toGeoName || null],
          transitTime: [rc.transitTime || 0],
          transitUom: [rc.transitUom || null],
          km: [rc.km || 0],
          startDate: [rc.startDate ? this.convertToDate(rc.startDate) : ''],
          endDate: [rc.endDate ? this.convertToDate(rc.endDate) : ''],
          freightRate: [rc.freightRate || 0],
          rateBasisCode: [rc.rateBasisCode || null],
          chargeTypeId: [rc.chargeTypeId || null],
          serviceId: [rc.serviceId || null],
          subServiceId: [rc.subServiceId || null],
          baseValue: [rc.baseValue || 0],
          incrementRate: [rc.incrementRate || 0],
          baseUom: [rc.baseUom || null],
          includingChargeType: [includingChargeTypeIds],
        }));
      });
    }

    if (Array.isArray(initialValue.ntRateCharts)) {
      this.ntRateCharts.clear();
      initialValue.ntRateCharts.forEach((rc: any) => {
        const includingChargeTypeIds = Array.isArray(rc.includingChargeType)
          ? rc.includingChargeType.map((item: any) => item.chargeType?.id).filter(Boolean)
          : [];
        this.ntRateCharts.push(this.fb.group({
          materialTypeId: [rc.materialTypeId || null],
          geoType: [rc.geoType || null],
          GeoName: [rc.GeoName || null],
          deliveryZone: [rc.deliveryZone || null],
          startDate: [rc.startDate ? this.convertToDate(rc.startDate) : ''],
          endDate: [rc.endDate ? this.convertToDate(rc.endDate) : ''],
          freightRate: [rc.freightRate || 0],
          rateBasisCode: [rc.rateBasisCode || null],
          chargeTypeId: [rc.chargeTypeId || null],
          serviceId: [rc.serviceId || null],
          subServiceId: [rc.subServiceId || null],
          baseValue: [rc.baseValue || 0],
          incrementRate: [rc.incrementRate || 0],
          baseUom: [rc.baseUom || null],
          includingChargeType: [includingChargeTypeIds],
        }));
      });
    }

    if (Array.isArray(initialValue.liabilities)) {
      this.liabilities.clear();
      initialValue.liabilities.forEach((liab: any) => {
        this.liabilities.push(this.fb.group({
          type: liab.type || null,
          mainClauseCodeId: liab.mainClauseCodeId || null,
          subClauseCodeId: liab.subClauseCodeId || null,
          applicable: liab.applicable || false,
          chargeRate: liab.chargeRate || 0,
          chargeBasis: liab.chargeBasis || null,
          chargeType: liab.chargeType || null,
          clauseDetails: liab.clauseDetails || ''
        }));
      });
    }
    if (Array.isArray(initialValue.fuelSurcharge)) {
      this.diesels.clear();
      initialValue.fuelSurcharge.forEach((diesel: any) => {
        this.diesels.push(this.fb.group({
          baseValue: [diesel.baseValue || 0],
          baseDate: [diesel.baseDate ? this.convertToDate(diesel.baseDate) : ''],
          fuelPercentageOfFreight: [diesel.fuelPercentageOfFreight || 0],
          fuelChangePercentage: [diesel.fuelChangePercentage || 0],
          fuelCity: [Array.isArray(diesel.fuelCity)
            ? diesel.fuelCity.map((fc: any) => fc.cityId)
            : []],
        }));

      });
    }
    if (Array.isArray(initialValue.exception)) {
      this.exception.clear();
      initialValue.exception.forEach((et: any) => {
        this.exception.push(this.fb.group({
          zoneTypeId: et.zoneTypeId || null,
          geoType: et.geoType || null,
          areaName: et.areaName || '',
          additionDays: et.additionDays || 0,
          chargeRate: et.chargeRate || 0,
          chargeType: et.chargeType || null,
          chargeBasis: et.chargeBasis || null
        }));
      });
    }
    if (initialValue.attachments && Array.isArray(initialValue.attachments)) {
      this.displayDocumentArray = initialValue.attachments;
    }
    this.contractForm.updateValueAndValidity();
    this.cdr.markForCheck();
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



  showContractVersion(index: number) {
    const version = this.contractVersions[index];
    this.patchFormWithInitialValue(version);
    if (version.documents && Array.isArray(version.documents)) {
      this.displayDocumentArray = version.documents;
    }
  }

  addLiability() {
    if (this.liabilitiesInputForm.valid) {
      this.liabilities.push(this.fb.group({
        type: this.liabilitiesInputForm.value.type,
        mainClauseCodeId: this.liabilitiesInputForm.value.mainClauseCodeId,
        subClauseCodeId: this.liabilitiesInputForm.value.subClauseCodeId,
        applicable: this.liabilitiesInputForm.value.applicable,
        chargeRate: this.liabilitiesInputForm.value.chargeRate,
        chargeBasis: this.liabilitiesInputForm.value.chargeBasis,
        chargeType: this.liabilitiesInputForm.value.chargeType,
        clauseDetails: this.liabilitiesInputForm.value.clauseDetails
      }));
      this.liabilitiesInputForm.reset();
    }
  }

  addDiesel() {
    if (this.dieselInputForm.valid && this.dieselInputForm.value.fuelCity?.length > 0) {
      this.diesels.push(this.fb.group({
        baseValue: [this.dieselInputForm.value.baseValue],
        baseDate: [this.dieselInputForm.value.baseDate],
        fuelPercentageOfFreight: [this.dieselInputForm.value.fuelPercentageOfFreight],
        fuelChangePercentage: [this.dieselInputForm.value.fuelChangePercentage],
        fuelCity: [this.dieselInputForm.value.fuelCity || []]
      }));
      this.dieselInputForm.reset({ fuelCity: [] });
    }
  }

  geoTypeChangeListener() {
    this.rateChartInputForm.get('geoType')?.valueChanges.subscribe((geoTypeId: string) => {
      const selectedGeoType = this.geoTypeOptions.find(opt => opt.value === geoTypeId)?.label;

      if (selectedGeoType && this.geoTypeEndpoints[selectedGeoType]) {
        const config = this.geoTypeEndpoints[selectedGeoType];
        this.http.post<any>(environment.baseUrl + config.endpoint, {
          ...config.payload,
          sortBy: config.optionValue,
          sortOrder: 'asc'
        }).subscribe((res: any) => {
          this.fromGeoNameOptions = res.data?.data?.map((item: any) => ({
            label: config.optionLabel(item),
            value: item[config.optionValue]
          })) || [];
          this.toGeoNameOptions = [...this.fromGeoNameOptions];
        });
      } else {
        this.fromGeoNameOptions = [];
        this.toGeoNameOptions = [];
      }

      this.rateChartInputForm.patchValue({ fromGeoName: null, toGeoName: null });
    });
  }

  ntGeoTypeChangeListener() {
    this.ntRateChartInputForm.get('geoType')?.valueChanges.subscribe((geoTypeId: string) => {
      const selectedGeoType = this.geoTypeOptions.find(opt => opt.value === geoTypeId)?.label;

      if (selectedGeoType && this.geoTypeEndpoints[selectedGeoType]) {
        const config = this.geoTypeEndpoints[selectedGeoType];
        this.http.post<any>(environment.baseUrl + config.endpoint, {
          ...config.payload,
          sortBy: config.optionValue,
          sortOrder: 'asc'
        }).subscribe((res: any) => {
          this.geoNameOptions = res.data?.data?.map((item: any) => ({
            label: config.optionLabel(item),
            value: item[config.optionValue]
          })) || [];
          this.allGeoNames = [...this.geoNameOptions];
        });
      } else {
        this.geoNameOptions = [];
      }

      this.ntRateChartInputForm.patchValue({ GeoName: null });
    });
  }

  initContractForm() {
    this.contractForm = this.fb.group({
      customerProjectName: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9\s\._\/-]+$/)]],
      contractName: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9\s\._\/-]+$/)]],
      contractDescription: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9\s\._\/-]+$/)]],
      rfpNumber: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9!@#$%^&*()_\-={}[\]|:;"'<>,.?/~\s]+$/)]],
      rfpDate: ['', Validators.required],
      categoryId: [null, Validators.required],
      contractStartDate: ['', Validators.required],
      contractEndDate: ['', Validators.required],
      loadingCutOffTime: [''],
      arrivalForUnloadingCutOffTime: [''],
      minimumChargeUom: [null],
      standardContract: [false],
      customerId: [null],
      vendorId: [null],
      type: [null, Validators.required],
      rateCharts: this.fb.array([]),
      ntRateCharts: this.fb.array([]),
      fuelSurcharge: this.fb.array([]),
      exception: this.fb.array([]),
      liabilities: this.fb.array([]),
      documents: this.fb.array([]),
    });

    this.rateCharts = this.contractForm.get('rateCharts') as FormArray;
    this.ntRateCharts = this.contractForm.get('ntRateCharts') as FormArray;
    this.liabilities = this.contractForm.get('liabilities') as FormArray;
    this.documents = this.contractForm.get('documents') as FormArray;
    this.diesels = this.contractForm.get('fuelSurcharge') as FormArray;
    this.exception = this.contractForm.get('exception') as FormArray;
  }

  onGeoNameDropdownTypeahead(event: { filter: string }) {
    const geoType = this.rateChartInputForm.get('geoType')?.value;
    if (!geoType || !this.geoTypeEndpoints[geoType]) return;
    const config = this.geoTypeEndpoints[geoType];
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrl + config.endpoint,
      event.filter,
      config.optionValue,
      config.payload
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.geoNameOptions = arr.map((item: any) => ({
        label: config.optionLabel(item),
        value: item[config.optionValue]
      }));
      this.allGeoNames = [...this.geoNameOptions];
      this.cdr.markForCheck();
    });
  }

  onFromGeoNameDropdownTypeahead(event: { filter: string }) {
    const geoType = this.rateChartInputForm.get('geoType')?.value;
    if (!geoType || !this.geoTypeEndpoints[geoType]) return;
    const config = this.geoTypeEndpoints[geoType];
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrl + config.endpoint,
      event.filter,
      config.optionValue,
      config.payload
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.fromGeoNameOptions = arr.map((item: any) => ({
        label: config.optionLabel(item),
        value: item[config.optionValue]
      }));
      this.cdr.markForCheck();
    });
  }

  onToGeoNameDropdownTypeahead(event: { filter: string }) {
    const geoType = this.rateChartInputForm.get('geoType')?.value;
    if (!geoType || !this.geoTypeEndpoints[geoType]) return;
    const config = this.geoTypeEndpoints[geoType];
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrl + config.endpoint,
      event.filter,
      config.optionValue,
      config.payload
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.toGeoNameOptions = arr.map((item: any) => ({
        label: config.optionLabel(item),
        value: item[config.optionValue]
      }));
      this.cdr.markForCheck();
    });
  }

  // Generic label lookup utility
  private getLabel(options: any[], id: any, fallback: string = ''): string {
    // Handle array of IDs
    if (Array.isArray(id)) {
      if (id.length === 0) return fallback;

      const labels = id
        .map(singleId => {
          const item = options.find(opt => opt.value === singleId);
          return item ? (item.label || item.name) : singleId?.toString();
        })
        .filter(label => label); // Remove any null/undefined values

      return labels.length > 0 ? labels.join(', ') : fallback;
    }

    // Handle single ID
    const item = options.find(opt => opt.value === id);
    return item ? (item.label || item.name) : (id?.toString() || fallback);
  }

  onSubmit(submitFlag: boolean = false) {
    this.addContract(submitFlag);
  }


  cleanPayload(payload: any): any {
    return Object.fromEntries(
      Object.entries(payload).filter(([key, value]) => value !== null && value !== '' && value !== undefined)
    );
  }

  addContract(submitFlag: boolean = false) {
    if (!this.contractForm.valid) return;

    const { documents, ...formDataWithoutDocs } = this.contractForm.value;

    const isEmpty = (val: any) =>
      val === null ||
      val === undefined ||
      val === '' ||
      (Array.isArray(val) && val.length === 0);

    // Utility to convert all dates to ISO string
    const convertDates = (obj: any): any => {
      if (obj instanceof File || obj instanceof Blob) return obj;
      if (obj && typeof obj === 'object' && obj.fileUpload) return obj;
      if (Array.isArray(obj)) return obj.map(convertDates);
      if (obj && typeof obj === 'object') {
        return Object.fromEntries(
          Object.entries(obj).map(([key, val]) => {
            if (val instanceof Date) return [key, val.toISOString()];
            if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
              return [key, new Date(val).toISOString()];
            }
            return [key, convertDates(val)];
          })
        );
      }
      return obj;
    };

    let payload = convertDates(this.cleanPayload(formDataWithoutDocs));
    if (submitFlag) {
      payload = { ...payload, submit: true };
    }

    if (payload.type === 'BUY') {
      payload.customerId = null;
    } else if (payload.type === 'SELL') {
      payload.vendorId = null;
    }

    // Prepare FormData
    const formData = new FormData();
    formData.append('data', JSON.stringify(payload));


    this.uploadedFiles.length && (this.uploadedFiles || []).forEach((item, idx) => {
      const uniqueId = item.id;
      const meta = { ...item, uniqueId };
      const fileName = item.originalFile instanceof File ? item.originalFile.name : 'unnamed_blob';
      formData.append('files', item.originalFile, `${uniqueId}_${fileName}`);
      formData.append(`filesMeta`, JSON.stringify(meta));
    });


    // Submit via service
    const request$ = this.isEditMode && this.contractId
      ? this.partyService.updateContract(this.contractId, formData)
      : this.partyService.addContract(formData);

    request$.subscribe({
      next: () => this.router.navigate(['/master/party/customer-contract']),
      error: (error) => console.error('Error submitting contract:', error),
    });
  }


  isFormValid(): boolean {
    if (!this.contractForm.valid || !this.contractForm.get('standardContract')?.value && (!this.contractForm.get('customerId')?.value && !this.contractForm.get('vendorId')?.value)) {
      return false;
    } else {
      return true;
    }
  }

  onChangeType() {
    this.contractForm.patchValue({ customerId: null, vendorId: null });
  }

  formatDisplayDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = date.toLocaleString('en-US', { month: 'short' });
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  loadCategories() {
    this.quickCodeService.getQuickCode({ filters: { codeType: 'Category' }, sortBy: 'codeValue', sortOrder: 'asc' })
      .subscribe((res: any) => {
        this.categories = (res?.data?.data || []).map((item: any) => ({ label: item.codeValue, value: item.id }));
      });
  }

  loadMinimumChargeUom() {
    this.globalService.getUom({
      filters: { type: { codeValue: 'Weight' } },
      sortBy: 'options',
      sortOrder: 'asc'
    })
      .subscribe((res: any) => {
        this.minimumChargeUomOptions = (res?.data?.data || []).flatMap((item: any) =>
          (item.options || []).map((option: string) => ({
            label: option,
            value: option
          }))
        );
      });
  }

  loadCustomers() {
    this.partyService.getCustomer({ sortBy: 'nameCode', sortOrder: 'asc' })
      .subscribe((res: any) => {
        this.customers = (res?.data?.data || []).map((item: any) => ({ label: item.nameCode, value: item.id }));
      });
  }

  loadCityOptions() {
    this.geoService.getCity({ sortBy: 'name', sortOrder: 'asc' })
      .subscribe((res: any) => {
        this.dieselCityOptions = (res?.data?.data || []).map((item: any) => ({ label: item.name, value: item.id }));
      });
  }

  loadTransitUom() {
    this.globalService.getUom({
      filters: { type: { codeValue: 'Time' } },
      sortBy: 'options',
      sortOrder: 'asc'
    })
      .subscribe((res: any) => {
        this.transitUom = (res?.data?.data || []).flatMap((item: any) =>
          (item.options || []).map((option: string) => ({
            label: option,
            value: option
          }))
        );
      });
  }

  loadVendors() {
    this.partyService.getVendor({ sortBy: 'nameCode', sortOrder: 'asc' })
      .subscribe((res: any) => {
        this.vendors = (res?.data?.data || []).map((item: any) => ({ label: item.nameCode, value: item.id }));
      });
  }

  loadMaterialType() {
    this.configService.getMaterials({ sortBy: 'nameCode', sortOrder: 'asc' })
      .subscribe((res: any) => {
        this.materialTypes = (res?.data?.data || []).map((item: any) => ({ label: item.nameCode, value: item.id }));
      });
  }


  loadVehicleType() {
    this.partyService.getVehicleType({ sortBy: 'vehicleType', sortOrder: 'asc' })
      .subscribe((res: any) => {
        this.vehicleTypes = (res?.data?.data || []).map((item: any) => ({ label: item.vehicleType, value: item.id }));
      });
  }

  onChangeGeoTypeT(event: any) {
    this.geoTypeT=event.value;
    if(this.geoTypeT && this.fromGeoName){
      let payload:any={
        filters:{
          geoType:this.geoTypeT,
          odaName:this.fromGeoName
        }
      }
      this.loadDeliveryZoneOdaOptions(payload,'fromDeliveryZone');
    }
    if(this.geoTypeT && this.toGeoName){
      let payload:any={
        filters:{
          geoType:this.geoTypeT,
          odaName:this.toGeoName
        }
      }
      this.loadDeliveryZoneOdaOptions(payload,'toDeliveryZone');
    }
  }

  onChangeFromGeoName(event: any) {
    this.fromGeoName=event.value;
    if(this.geoTypeT && this.fromGeoName){
      let payload:any={
        filters:{
          geoType:this.geoTypeT,
          odaName:this.fromGeoName
        }
      }
      this.loadDeliveryZoneOdaOptions(payload,'fromDeliveryZone');
    }
  }

  onChangeToGeoName(event: any){
    this.toGeoName=event.value;
    if(this.geoTypeT && this.toGeoName){
      let payload:any={
        filters:{
          geoType:this.geoTypeT,
          odaName:this.toGeoName
        }
      }
      this.loadDeliveryZoneOdaOptions(payload,'toDeliveryZone');
    }
  }

  onChangeGeoType(event: any){
    this.geoType=event.value;
    if(this.geoType && this.geoName){
      let payload:any={
        filters:{
          geoType:this.geoType,
          odaName:this.geoName
        }
      }
      this.loadDeliveryZoneOdaOptions(payload, 'deliveryZone');
    }
  }

  onChangeGeoName(event: any) {
    this.geoName=event.value;
    if(this.geoType && this.geoName){
      let payload:any={
        filters:{
          geoType:this.geoType,
          odaName:this.geoName
        }
      }
      this.loadDeliveryZoneOdaOptions(payload, 'deliveryZone');
    }
  }

  onZoneTypeChange(event?: any) {
    this.zoneType=this.zoneTypeOptions.find(opt => opt.value === event.value)?.label;
    if(this.zoneType && this.geoTypeE){
      let payload:any={
        filters:{
          zoneType:{codeValue : this.zoneType},
          geoType:this.geoTypeE
        }
      }
      this.loadDeliveryZoneOdaOptions(payload, 'areaName');
    }

  }

  onGeoTypeChange(event?: any) {
    this.geoTypeE=event.value;
    if(this.zoneType && this.geoTypeE){
      let payload:any={
        filters:{
          zoneType:{codeValue : this.zoneType},
          geoType:this.geoTypeE
        }
      }
      this.loadDeliveryZoneOdaOptions(payload, 'areaName');
    }
  }


  onFromDeliveryZoneChange(event?: any) {
    if(!this.geoTypeT && !this.fromGeoName ){
      return;
    }
    if(event?.filter && event?.filter?.length < 2){
      return;
    }
    let payload:any={
      filters:{
        geoType:this.geoTypeT,
      }
    }
    if(event?.filter){
      payload.filters={
        ...payload.filters,
        odaName:event.filter,
      }
    }
    this.loadDeliveryZoneOdaOptions(payload,'fromDeliveryZone');
  }

  onToDeliveryZoneChange(event?: any) {
     if(!this.geoTypeT || !this.toGeoName){
      return;
    }
    if(event?.filter && event?.filter?.length < 2){
      return;
    }
    let payload:any={
      filters:{
        geoType:this.geoTypeT,
        odaName:this.toGeoName
      }
    }
    if(event?.filter){
      payload.filters={
        ...payload.filters,
        odaName:event.filter,
      }
    }
    this.loadDeliveryZoneOdaOptions(payload,'toDeliveryZone');
  }

  onDeliveryZoneChange(event?: any) {
    if(!this.geoType || !this.geoName){
      return;
    }
    if(event?.filter && event?.filter?.length < 2){
      return;
    }
    let payload:any={
      filters:{
        geoType:this.geoType,
        odaName:this.geoName
      }
    }
    if(event?.filter){
      payload.filters={
        ...payload.filters,
        odaName:event.filter,
      }
    }
    this.loadDeliveryZoneOdaOptions(payload, 'deliveryZone');
  }

  private loadDeliveryZoneOdaOptions(payload: any, type:string = ''): void {
    if (!payload) return;
    let apiPayload: any = {
      ...payload
    };
    const apiEndpoint = environment.baseUrl + this.endpoints.GET_ODA;
    this.commonFunctionService.postApi(apiEndpoint, apiPayload).subscribe((response: any) => {
      if(response){
        let options = (response?.data?.data || []).map((item: any) => ({
            label: item?.odaName || 'Normal',
            value: item?.id,
            data: item
          }));
          if(response?.data?.data?.length === 0 && !(type === 'areaName')){
            options=[{label:'Normal',value:'Normal'}];
          }
        if(type === 'fromDeliveryZone'){
          this.fromDeliveryZoneOptions = options;
          this.rateChartInputForm.patchValue({ fromDeliveryZone: options[0]?.label||'Normal'});
          this.cdr.markForCheck();
        }else if(type === 'toDeliveryZone'){
          this.toDeliveryZoneOptions = options;
          this.rateChartInputForm.patchValue({ toDeliveryZone: options[0]?.label||'Normal'});
          this.cdr.markForCheck();
        }else if(type === 'deliveryZone'){
          this.deliveryZoneOptions = options;
        }else if(type === 'areaName'){
          this.areaNameOptions = options;
        }
      }
    });
  }

  loadMainClauseCode() {
    this.quickCodeService.getQuickCode({
      filters: { codeType: 'MainClause' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.mainClauseCodeOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  loadSubClauseCode() {
    this.quickCodeService.getQuickCode({
      filters: { codeType: 'SubClause' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.subClauseCodeOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }


  loadDieselUom() {
    this.globalService.getUom({
      filters: { type: { codeValue: 'Inventory' } },
      sortBy: 'options',
      sortOrder: 'asc'
    })
      .subscribe((res: any) => {
        this.dieselUomOptions = (res?.data?.data || []).flatMap((item: any) =>
          (item.options || []).map((option: string) => ({
            label: option,
            value: option
          }))
        );
      });
  }

  loadRateBasisCode() {
    this.globalService.getUom({
      filters: { type: { codeValue: 'Weight' } },
      sortBy: 'options',
      sortOrder: 'asc'
    })
      .subscribe((res: any) => {
        this.rateBasisCodeOptions = (res?.data?.data || []).flatMap((item: any) =>
          (item.options || []).map((option: string) => ({
            label: option,
            value: option
          }))
        );
      });
  }

  loadChargeTypes() {
    this.itemService.getItem({
      filters: { 'goodsService': { 'codeValue': 'Services' } },
      sortBy: 'nameCode',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.chargeTypeOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  loadServiceOptions() {
    this.configService.getService({
      sortBy: 'nameCode',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.serviceIdOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  loadSubServiceIdOptions(serviceId: string): Promise<void> {
    return new Promise((resolve) => {
      if (!serviceId) {
        this.subServiceIdOptions = [];
        // this.rateChartInputForm.patchValue({ subServiceId: null });
        resolve();
        return;
      }
      const payload = {
        sortBy: 'name',
        sortOrder: 'asc',
        filters: { serviceMasterId: { equals: serviceId } }
      };
      this.http.post<any>(environment.baseUrl + 'subService/search-subService', payload)
        .subscribe((res: any) => {
          this.subServiceIdOptions = (res?.data?.data || []).map((item: any) => ({
            label: item.name,
            value: item.id
          }));
          resolve();
        });
    });
  }

  ntLoadSubServiceIdOptions(serviceId: string): Promise<void> {
    return new Promise((resolve) => {
      if (!serviceId) {
        this.ntSubServiceIdOptions = [];
        // this.ntRateChartInputForm.patchValue({ subServiceId: null });
        resolve();
        return;
      }
      const payload = {
        sortBy: 'name',
        sortOrder: 'asc',
        filters: { serviceMasterId: { equals: serviceId } }
      };
      this.http.post<any>(environment.baseUrl + 'subService/search-subService', payload)
        .subscribe((res: any) => {
          this.ntSubServiceIdOptions = (res?.data?.data || []).map((item: any) => ({
            label: item.name,
            value: item.id
          }));
          resolve();
        });
    });
  }

  serviceChangeListener() {
    this.rateChartInputForm.get('serviceId')?.valueChanges.subscribe((serviceId: string) => {
      if (serviceId) {
        this.loadSubServiceIdOptions(serviceId).then(() => {
          if (this.ntRateChartEditIndex != null) {
            this.rateChartInputForm.patchValue({ subServiceId: null });
            this.cdr.markForCheck();
          }
        });
      }
    });
  }

  ntServiceChangeListener() {
    this.ntRateChartInputForm.get('serviceId')?.valueChanges.subscribe((serviceId: string) => {
      if (serviceId) {
        this.ntLoadSubServiceIdOptions(serviceId).then(() => {
          if (this.ntRateChartEditIndex != null) {
            this.ntRateChartInputForm.patchValue({ subServiceId: null });
            this.cdr.markForCheck();
          }
        });
      }
    });
  }

  private setupChargeTypeValidation(): void {

    this.rateChartInputForm.get('chargeTypeId')?.valueChanges.subscribe(chargeTypeId => {
      if (chargeTypeId) {
        const includingChargeTypes = this.rateChartInputForm.get('includingChargeType')?.value || [];
        if (includingChargeTypes.includes(chargeTypeId)) {
          this.utilityService.openSnackBar('Charge Type cannot be same as Including Charge Type');
          setTimeout(() => {
            this.rateChartInputForm.patchValue({ chargeTypeId: null });
            this.cdr.detectChanges();
          }, 0);
        }
      }
    });

    this.rateChartInputForm.get('includingChargeType')?.valueChanges.subscribe(includingChargeTypes => {
      const chargeTypeId = this.rateChartInputForm.get('chargeTypeId')?.value;
      if (chargeTypeId && Array.isArray(includingChargeTypes) && includingChargeTypes.includes(chargeTypeId)) {
        this.utilityService.openSnackBar('Including Charge Type cannot contain the same value as Charge Type');
        setTimeout(() => {
          const filtered = includingChargeTypes.filter(id => id !== chargeTypeId);
          this.rateChartInputForm.patchValue({ includingChargeType: filtered });
          this.cdr.detectChanges();
        }, 0);
      }
    });

    // For Non-Transport Rate Charts
    this.ntRateChartInputForm.get('chargeTypeId')?.valueChanges.subscribe(chargeTypeId => {
      if (chargeTypeId) {
        const includingChargeTypes = this.ntRateChartInputForm.get('includingChargeType')?.value || [];
        if (includingChargeTypes.includes(chargeTypeId)) {
          this.utilityService.openSnackBar('Charge Type cannot be same as Including Charge Type');
          setTimeout(() => {
            this.ntRateChartInputForm.patchValue({ chargeTypeId: null });
            this.cdr.detectChanges();
          }, 0);
        }
      }
    });

    this.ntRateChartInputForm.get('includingChargeType')?.valueChanges.subscribe(includingChargeTypes => {
      const chargeTypeId = this.ntRateChartInputForm.get('chargeTypeId')?.value;
      if (chargeTypeId && Array.isArray(includingChargeTypes) && includingChargeTypes.includes(chargeTypeId)) {
        this.utilityService.openSnackBar('Including Charge Type cannot contain the same value as Charge Type');
        setTimeout(() => {
          const filtered = includingChargeTypes.filter(id => id !== chargeTypeId);
          this.ntRateChartInputForm.patchValue({ includingChargeType: filtered });
          this.cdr.detectChanges();
        }, 0);
      }
    });
  }


  loadAllSubServices() {
    const payload = {
      sortBy: 'name',
      sortOrder: 'asc',
      filters: {}
    };
    this.http.post<any>(environment.baseUrl + 'subService/search-subService', payload)
      .subscribe((res: any) => {
        this.allSubServices = (res?.data?.data || []).map((item: any) => ({
          label: item.name,
          value: item.id
        }));
      });
  }

  loadAllGeoNames() {
    const payload = {
      sortBy: 'name',
      sortOrder: 'asc',
      filters: {}
    };
    this.http.post<any>(environment.baseUrl + 'subService/search-subService', payload)
      .subscribe((res: any) => {
        this.allSubServices = (res?.data?.data || []).map((item: any) => ({
          label: item.name,
          value: item.id
        }));
      });
  }

  // Rate Chart Methods

  addRateChart() {
    if (this.rateChartInputForm.valid) {
      const formValue = this.rateChartInputForm.value;
      this.rateCharts.push(this.fb.group({
        materialTypeId: [formValue.materialTypeId],
        vehicleTypeId: [formValue.vehicleTypeId],
        geoType: [formValue.geoType],
        fromGeoName: [formValue.fromGeoName],
        fromDeliveryZone: [formValue.fromDeliveryZone],
        toDeliveryZone: [formValue.toDeliveryZone],
        toGeoName: [formValue.toGeoName],
        km: [formValue.km],
        transitTime: [formValue.transitTime],
        transitUom: [formValue.transitUom],
        startDate: [formValue.startDate],
        endDate: [formValue.endDate],
        freightRate: [formValue.freightRate],
        rateBasisCode: [formValue.rateBasisCode],
        chargeTypeId: [formValue.chargeTypeId],
        serviceId: [formValue.serviceId],
        subServiceId: [formValue.subServiceId],
        baseValue: [formValue.baseValue],
        incrementRate: [formValue.incrementRate],
        baseUom: [formValue.baseUom],
        includingChargeType: [formValue.includingChargeType || []], // Ensure array
      }));
      this.rateChartInputForm.reset();
      this.fromGeoNameOptions = [];
      this.toGeoNameOptions = [];
      this.subServiceIdOptions = [];
    }
  }

  editRateChart(index: number) {
    this.tabularVisibility['rateCharts'] = true;
    const rc = this.rateCharts.at(index).value;
    this.rateChartInputForm.patchValue({
      materialTypeId: rc.materialTypeId,
      vehicleTypeId: rc.vehicleTypeId,
      geoType: rc.geoType,
      fromGeoName: rc.fromGeoName,
      fromDeliveryZone: rc.fromDeliveryZone,
      toDeliveryZone: rc.toDeliveryZone,
      toGeoName: rc.toGeoName,
      km: rc.km,
      transitTime: rc.transitTime,
      transitUom: rc.transitUom,
      startDate: rc.startDate,
      endDate: rc.endDate,
      freightRate: rc.freightRate,
      rateBasisCode: rc.rateBasisCode,
      chargeTypeId: rc.chargeTypeId,
      serviceId: rc.serviceId,
      subServiceId: null,
      baseValue: rc.baseValue,
      incrementRate: rc.incrementRate,
      baseUom: rc.baseUom,
      includingChargeType: rc.includingChargeType,
    });
    this.fromDeliveryZoneOptions=rc.fromDeliveryZone && [{label:rc.fromDeliveryZone,value:rc.fromDeliveryZone}]||[];
    this.toDeliveryZoneOptions=rc.toDeliveryZone && [{label:rc.toDeliveryZone,value:rc.toDeliveryZone}]||[];
    this.geoTypeT=rc.geoType;
    this.fromGeoName=rc.fromGeoName;
    this.toGeoName=rc.toGeoName;
    this.rateChartEditIndex = index;
    if (rc.serviceId) {
      this.loadSubServiceIdOptions(rc.serviceId).then(() => {
        this.rateChartInputForm.patchValue({ subServiceId: rc.subServiceId });
        this.cdr.markForCheck();
      });
    }
  }

  updateRateChart() {
    if (this.rateChartInputForm.valid && this.rateChartEditIndex !== null) {
      this.rateCharts.at(this.rateChartEditIndex).patchValue(this.rateChartInputForm.value);
      this.rateChartInputForm.reset();
      this.fromGeoNameOptions = [];
      this.toGeoNameOptions = [];
      this.subServiceIdOptions = [];
      this.rateChartEditIndex = null;
    }
  }

  deleteRateChart(index: number) {
    this.rateCharts.removeAt(index);
    if (this.rateChartEditIndex === index) {
      this.rateChartInputForm.reset();
      this.fromGeoNameOptions = [];
      this.toGeoNameOptions = [];
      this.subServiceIdOptions = [];
      this.rateChartEditIndex = null;
    }
  }

  cancelRateChartEdit() {
    this.rateChartInputForm.reset();
    this.fromGeoNameOptions = [];
    this.toGeoNameOptions = [];
    this.subServiceIdOptions = [];
    this.rateChartEditIndex = null;
  }

  //ntratechart methods
  addNtRateChart() {
    if (this.ntRateChartInputForm.valid) {
      const formValue = this.ntRateChartInputForm.value;
      this.ntRateCharts.push(this.fb.group({
        materialTypeId: [formValue.materialTypeId],
        geoType: [formValue.geoType],
        GeoName: [formValue.GeoName],
        deliveryZone: [formValue.deliveryZone],
        startDate: [formValue.startDate],
        endDate: [formValue.endDate],
        freightRate: [formValue.freightRate],
        rateBasisCode: [formValue.rateBasisCode],
        chargeTypeId: [formValue.chargeTypeId],
        serviceId: [formValue.serviceId],
        subServiceId: [formValue.subServiceId],
        baseValue: [formValue.baseValue],
        incrementRate: [formValue.incrementRate],
        baseUom: [formValue.baseUom],
        includingChargeType: [formValue.includingChargeType || []], // Ensure array
      }));
      this.ntRateChartInputForm.reset();
      this.geoNameOptions = [];
      this.ntSubServiceIdOptions = [];
    }
  }

  editNtRateChart(index: number) {
    this.tabularVisibility['ntRateCharts'] = true;
    const rc = this.ntRateCharts.at(index).value;
    this.ntRateChartInputForm.patchValue({
      materialTypeId: rc.materialTypeId,
      geoType: rc.geoType,
      GeoName: rc.GeoName,
      deliveryZone: rc.deliveryZone,
      startDate: rc.startDate,
      endDate: rc.endDate,
      freightRate: rc.freightRate,
      rateBasisCode: rc.rateBasisCode,
      chargeTypeId: rc.chargeTypeId,
      serviceId: rc.serviceId,
      subServiceId: null,
      baseValue: rc.baseValue,
      incrementRate: rc.incrementRate,
      baseUom: rc.baseUom,
      includingChargeType: rc.includingChargeType,
    });
    this.ntRateChartEditIndex = index;
    if (rc.serviceId) {
      this.ntLoadSubServiceIdOptions(rc.serviceId).then(() => {
        this.ntRateChartInputForm.patchValue({ subServiceId: rc.subServiceId });
        this.cdr.markForCheck();
      });
    }
    this.deliveryZoneOptions=rc.deliveryZone && [{label:rc.deliveryZone,value:rc.deliveryZone}]||[];
    this.geoType=rc.geoType;
    this.geoName=rc.GeoName;
  }

  updateNtRateChart() {
    if (this.ntRateChartInputForm.valid && this.ntRateChartEditIndex !== null) {
      this.ntRateCharts.at(this.ntRateChartEditIndex).patchValue(this.ntRateChartInputForm.value);
      this.ntRateChartInputForm.reset();
      this.geoNameOptions = [];
      this.ntSubServiceIdOptions = [];
      this.ntRateChartEditIndex = null;
    }
  }

  deleteNtRateChart(index: number) {
    this.ntRateCharts.removeAt(index);
    if (this.ntRateChartEditIndex === index) {
      this.ntRateChartInputForm.reset();
      this.geoNameOptions = [];
      this.ntSubServiceIdOptions = [];
      this.ntRateChartEditIndex = null;
    }
  }

  cancelNtRateChartEdit() {
    this.ntRateChartInputForm.reset();
    this.geoNameOptions = [];
    this.ntSubServiceIdOptions = [];
    this.ntRateChartEditIndex = null;
  }

  // Update Liability

  editLiability(index: number) {
    this.tabularVisibility['liabilities'] = true;
    const liab = this.liabilities.at(index).value;
    this.liabilitiesInputForm.patchValue({
      type: liab.type,
      mainClauseCodeId: liab.mainClauseCodeId,
      subClauseCodeId: liab.subClauseCodeId,
      applicable: liab.applicable,
      chargeRate: liab.chargeRate,
      chargeBasis: liab.chargeBasis,
      chargeType: liab.chargeType,
      clauseDetails: liab.clauseDetails
    });
    this.liabilityEditIndex = index;
  }

  updateLiability() {
    if (this.liabilitiesInputForm.valid && this.liabilityEditIndex !== null) {
      this.liabilities.at(this.liabilityEditIndex).patchValue(this.liabilitiesInputForm.value);
      this.liabilitiesInputForm.reset();
      this.liabilityEditIndex = null;
    }
  }
  cancelLiabilityEdit() {
    this.liabilitiesInputForm.reset();
    this.liabilityEditIndex = null;
  }

  deleteLiability(index: number) {
    this.liabilities.removeAt(index);
    if (this.liabilityEditIndex === index) {
      this.liabilitiesInputForm.reset();
      this.liabilityEditIndex = null;
    }
  }

  // update diesel
  editDiesel(index: number) {
    this.tabularVisibility['fuelSurcharge'] = true;
    const diesel = this.diesels.at(index).value;
    this.dieselInputForm.patchValue({
      baseValue: diesel.baseValue || 0,
      baseDate: diesel.baseDate || '',
      fuelPercentageOfFreight: diesel.fuelPercentageOfFreight || 0,
      fuelChangePercentage: diesel.fuelChangePercentage || 0,
      fuelCity: Array.isArray(diesel.fuelCity) ? diesel.fuelCity :
        (diesel.fuelCity ? [diesel.fuelCity] : []),
    });
    this.dieselEditIndex = index;
  }

  updateDiesel() {
    if (this.dieselInputForm.valid && this.dieselEditIndex !== null) {
      this.diesels.at(this.dieselEditIndex).patchValue(this.dieselInputForm.value);
      this.dieselInputForm.reset();
      this.dieselEditIndex = null;
    }
  }
  cancelDieselEdit() {
    this.dieselInputForm.reset();
    this.dieselEditIndex = null;
  }

  deleteDiesel(index: number) {
    this.diesels.removeAt(index);
    if (this.dieselEditIndex === index) {
      this.dieselInputForm.reset();
      this.dieselEditIndex = null;
    }
  }

  // Exception Time Methods
  loadZoneTypes() {
    this.quickCodeService.getQuickCode({
      filters: { codeType: 'ZoneType' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.zoneTypeOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  // exceptionGeoTypeChangeListener() {
  //   this.exceptionInputForm.get('geoType')?.valueChanges.subscribe((geoTypeId: string) => {
  //     const selectedGeoType = this.geoTypeOptions.find(opt => opt.value === geoTypeId)?.label;

  //     if (selectedGeoType && this.geoTypeEndpoints[selectedGeoType]) {
  //       const config = this.geoTypeEndpoints[selectedGeoType];
  //       this.http.post<any>(environment.baseUrl + config.endpoint, {
  //         ...config.payload,
  //         sortBy: config.optionValue,
  //         sortOrder: 'asc'
  //       }).subscribe((res: any) => {
  //         this.exceptionGeoNameOptions = res.data?.data?.map((item: any) => ({
  //           label: config.optionLabel(item),
  //           value: item[config.optionValue]
  //         })) || [];
  //       });
  //     } else {
  //       this.exceptionGeoNameOptions = [];
  //     }

  //     this.exceptionInputForm.patchValue({ areaName: null });
  //   });
  // }

  onExceptionGeoNameDropdownTypeahead(event: { filter: string }) {
    const geoTypeId = this.exceptionInputForm.get('geoType')?.value;
    if (!geoTypeId) return;

    const selectedGeoType = this.geoTypeOptions.find(opt => opt.value === geoTypeId)?.label;
    if (!selectedGeoType || !this.geoTypeEndpoints[selectedGeoType]) return;

    const config = this.geoTypeEndpoints[selectedGeoType];
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrl + config.endpoint,
      event.filter,
      config.optionValue,
      config.payload
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.exceptionGeoNameOptions = arr.map((item: any) => ({
        label: config.optionLabel(item),
        value: item[config.optionValue]
      }));
      this.cdr.markForCheck();
    });
  }

  addExceptionTime() {
    if (this.exceptionInputForm.valid) {
      const formValue = this.exceptionInputForm.value;
      this.exception.push(this.fb.group({
        zoneTypeId: [formValue.zoneTypeId],
        geoType: [formValue.geoType],
        areaName: [formValue.areaName],
        additionDays: [formValue.additionDays],
        chargeRate: [formValue.chargeRate],
        chargeType: [formValue.chargeType],
        chargeBasis: [formValue.chargeBasis]
      }));
      this.exceptionInputForm.reset();
      this.exceptionGeoNameOptions = [];
    }
  }

  editExceptionTime(index: number) {
    this.tabularVisibility['exception'] = true;
    const et = this.exception.at(index).value;
    this.exceptionInputForm.patchValue({
      zoneTypeId: et.zoneTypeId,
      geoType: et.geoType,
      areaName: et.areaName,
      additionDays: et.additionDays,
      chargeRate: et.chargeRate,
      chargeType: et.chargeType,
      chargeBasis: et.chargeBasis
    });
    this.areaNameOptions=et.areaName && [{ label: et.areaName, value: et.areaName }] || [];
    this.geoTypeE=et.geoType;
    this.zoneType= this.zoneTypeOptions.find(opt => opt.value === et.zoneTypeId)?.label;
    this.exceptionTimeEditIndex = index;

    // Load geo names based on geoType
    if (et.geoTypeId) {
      const selectedGeoType = this.geoTypeOptions.find(opt => opt.value === et.geoTypeId)?.label;
      if (selectedGeoType && this.geoTypeEndpoints[selectedGeoType]) {
        const config = this.geoTypeEndpoints[selectedGeoType];
        this.http.post<any>(environment.baseUrl + config.endpoint, {
          ...config.payload,
          sortBy: config.optionValue,
          sortOrder: 'asc'
        }).subscribe((res: any) => {
          this.exceptionGeoNameOptions = res.data?.data?.map((item: any) => ({
            label: config.optionLabel(item),
            value: item[config.optionValue]
          })) || [];
          this.cdr.markForCheck();
        });
      }
    }
  }

  updateExceptionTime() {
    if (this.exceptionInputForm.valid && this.exceptionTimeEditIndex !== null) {
      this.exception.at(this.exceptionTimeEditIndex).patchValue(this.exceptionInputForm.value);
      this.exceptionInputForm.reset();
      this.exceptionGeoNameOptions = [];
      this.exceptionTimeEditIndex = null;
    }
  }

  deleteExceptionTime(index: number) {
    this.exception.removeAt(index);
    if (this.exceptionTimeEditIndex === index) {
      this.exceptionInputForm.reset();
      this.exceptionGeoNameOptions = [];
      this.exceptionTimeEditIndex = null;
    }
  }

  cancelExceptionTimeEdit() {
    this.exceptionInputForm.reset();
    this.exceptionGeoNameOptions = [];
    this.exceptionTimeEditIndex = null;
  }

  onReset(): void {
    this.contractForm.reset();
    this.rateChartInputForm.reset();
    this.liabilitiesInputForm.reset();
    this.dieselInputForm.reset();
    this.exceptionInputForm.reset();
    this.rateCharts.clear();
    this.ntRateChartInputForm.reset();
    this.ntRateCharts.clear();
    this.liabilities.clear();
    this.diesels.clear();
    this.exception.clear();
    this.uploadedFiles = [];
    this.displayDocumentArray = [];
    this.rateChartEditIndex = null;
    this.liabilityEditIndex = null;
    this.dieselEditIndex = null;
    this.exceptionTimeEditIndex = null;
  }

  onCancel(): void {
    this.router.navigate(['/master/party/customer-contract']);
  }

  getMaterialLabel(id: number): string { return this.getLabel(this.materialTypes, id); }
  getGeoLabel(id: string): string { return this.getLabel(this.geoTypeOptions, id); }
  getVehicleLabel(id: number): string { return this.getLabel(this.vehicleTypes, id); }
  getChargeTypeLabel(id: number): string { return this.getLabel(this.chargeTypeOptions, id); }
  getIncludingChargeTypeLabel(id: number): string { return this.getLabel(this.chargeTypeOptions, id); }
  getServiceLabel(id: number): string { return this.getLabel(this.serviceIdOptions, id); }
  getSubServiceLabel(id: number): string {
    let item = this.subServiceIdOptions.find(m => m.value === id);
    // if (item && (item.label || item.name)) return item.label || item.name;
    item = this.allSubServices.find(m => m.value === id);
    if (item && (item.label || item.name)) return item.label || item.name;
    return id ? id.toString() : 'Unknown';
  }
  getMaterialTypeLabel(id: number): string { return this.getLabel(this.materialTypes, id); }
  getVehicleTypeLabel(id: number): string { return this.getLabel(this.vehicleTypes, id); }
  getGeoTypeLabel(id: string): string { return this.getLabel(this.geoTypeOptions, id); }
  getFromGeoNameLabel(val: string): string { return this.getLabel(this.fromGeoNameOptions, val); }
  getGeoNameLabel(val: string): string { return this.getLabel(this.allGeoNames, val); }
  getToGeoNameLabel(val: string): string { return this.getLabel(this.toGeoNameOptions, val); }
  getMainClauseLabel(id: number): string { return this.getLabel(this.mainClauseCodeOptions, id); }
  getSubClauseLabel(id: number): string { return this.getLabel(this.subClauseCodeOptions, id); }
  toggleTabularVisibility(fieldName: string): void {
    this.tabularVisibility[fieldName] = !this.tabularVisibility[fieldName];
  }
  getZoneTypeLabel(id: string): string { return this.getLabel(this.zoneTypeOptions, id); }
  getExceptionGeoTypeLabel(id: string): string { return this.getLabel(this.geoTypeOptions, id); }
  getExceptionAreaNameLabel(val: string): string {
    const item = this.exceptionGeoNameOptions.find(opt => opt.value === val);
    return item ? item.label : (val || '');
  }
  getFuelCityLabel(ids: any[]): string {
    return this.getLabel(this.dieselCityOptions, ids);
  }
}