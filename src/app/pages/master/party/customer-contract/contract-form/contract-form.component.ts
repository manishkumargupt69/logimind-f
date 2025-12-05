import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { QuickCodeService } from '@/pages/master/quickCode/quick-code.service';
import { FileUploadComponent, FileUploadConfig, DropdownOptionsConfig } from '@/shared/components/file-upload';
import { DropdownModule } from 'primeng/dropdown';
import { PartyService } from '../../party.service';
import { ConfigService } from '@/pages/master/config/config.service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { TableModule } from 'primeng/table';
import { Router } from '@angular/router';
@Component({
  selector: 'app-contract-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DropdownModule,
    FileUploadComponent,
    TableModule
  ],
  templateUrl: './contract-form.component.html',
  styleUrls: ['./contract-form.component.scss']
})
export class ContractFormComponent implements OnInit {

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
      contractId: string | null = null;
      mainClauseCodeOptions: any[] = [];
      subClauseCodeOptions: any[] = [];
      rateUoMCodeOptions: any[] = [];
      liabilitiesInputForm: FormGroup;
      rateBasisCodeOptions: any[] = [];
      chargeTypeOptions: any[] = [];
      serviceIdOptions: any[] = [];
      subServiceIdOptions: any[] = [];
      contractForm: FormGroup;
      rateChartInputForm: FormGroup;
      rateCharts!: FormArray;
      liabilities!: FormArray;
      documentTypeOptions: any[] = [];
      isEditMode: boolean = false;
      displayDocumentArray: any[] = [];
      uploadedFiles: any[] = [];
      geoTypeOptions: { label: string; value: string }[] = [];
      fromGeoNameOptions: { label: string; value: string }[] = [];
      toGeoNameOptions: { label: string; value: string }[] = [];
      categories: any[] = [];
      customers: any[] = [];
      materialTypes: any[] = [];
      vehicleTypes: any[] = [];
    rateChartEditIndex: number | null = null;
    liabilityEditIndex: number | null = null;

    editRateChart(index: number) {
      const rc = this.rateCharts.at(index).value;
      this.rateChartInputForm.patchValue({
        materialTypeId: rc.materialTypeId,
        vehicleTypeId: rc.vehicleTypeId,
        geoType: rc.geoType,
        fromGeoName: rc.fromGeoName,
        toGeoName: rc.toGeoName,
        startDate: rc.startDate,
        endDate: rc.endDate,
        freightRate: rc.freightRate,
        rateBasisCodeId: rc.rateBasisCodeId,
        chargeTypeId: rc.chargeTypeId,
        serviceId: rc.serviceId,
        subServiceId: rc.subServiceId
      });
      this.rateChartEditIndex = index;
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

    editLiability(index: number) {
      const liab = this.liabilities.at(index).value;
      this.liabilitiesInputForm.patchValue({
        mainClauseCodeId: liab.mainClauseCodeId,
        subClauseCodeId: liab.subClauseCodeId,
        applicable: liab.applicable,
        rate: liab.rate,
        rateUoMCodeId: liab.rateUoMCodeId,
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
    }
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
    payload: { filters: { codeType: 'Category' }, sortBy: 'codeValue', sortOrder: 'asc' },
    labelField: 'codeValue',
    valueField: 'id'
  };
  onFilesChange(files: any[]) {
    this.uploadedFiles = files;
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
    this.uploadedFiles = this.uploadedFiles.filter(f => f.id !== fileId);
    this.displayDocumentArray = this.displayDocumentArray.filter(f => f.id !== fileId);
  }

  constructor(
    private fb: FormBuilder,
    private quickCodeService: QuickCodeService,
    private partyService: PartyService,
    private configService: ConfigService,
    private http: HttpClient
  ) {
    this.contractForm = this.fb.group({});
    this.rateChartInputForm = this.fb.group({
      materialTypeId: [null, Validators.required],
      vehicleTypeId: [null, Validators.required],
      geoType: [null, Validators.required],
      fromGeoName: [null, Validators.required],
      toGeoName: [null, Validators.required],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      freightRate: [0, [Validators.required, Validators.pattern(/^\d*\.?\d+$/)]],
      rateBasisCodeId: [null, Validators.required],
      chargeTypeId: [null, Validators.required],
      serviceId: [null, Validators.required],
      subServiceId: [null, Validators.required]
    });
    this.liabilitiesInputForm = this.fb.group({
      mainClauseCodeId: [null, Validators.required],
      subClauseCodeId: [null, Validators.required],
      applicable: [false],
      rate: [0, [Validators.required, Validators.min(0)]],
      rateUoMCodeId: [null, Validators.required],
      clauseDetails: ['', Validators.required]
    });
  }
  ngOnInit(): void {
    this.loadMainClauseCode();
    this.loadSubClauseCode();
    this.loadRateUoMCode();
    this.loadRateBasisCode();
    this.loadChargeTypes();
    this.loadServiceOptions();
    this.serviceChangeListener();
    this.initContractForm();
    this.loadCategories();
    this.loadCustomers();
    this.loadMaterialType();
    this.loadVehicleType();
    this.geoTypeOptions = Object.keys(this.geoTypeEndpoints).map(key => ({ label: key, value: key }));
    this.geoTypeChangeListener();

    // Autofill logic for edit mode
    let initialValue: any = null;
    try {
      const nav = (window && window.history && window.history.state && window.history.state.info) ? window.history.state.info : null;
      if (nav && nav.initialValue) {
        initialValue = nav.initialValue;
        this.isEditMode = true;
        this.contractId = initialValue.id || null;
      }
    } catch (e) { this.isEditMode = false; }

    // Patch immediately after form and arrays are initialized
    if (this.isEditMode && initialValue) {
      this.patchFormWithInitialValue(initialValue);
      if (initialValue.documents && Array.isArray(initialValue.documents)) {
        this.displayDocumentArray = initialValue.documents;
      }
    }
  }
  patchFormWithInitialValue(initialValue: any) {
    if (!initialValue) return;
    // Patch simple fields
    this.contractForm.patchValue({
      contractName: initialValue.contractName || '',
      contractDescription: initialValue.contractDescription || '',
      customerProjectName: initialValue.customerProjectName || '',
      rfpNumber: initialValue.rfpNumber || '',
      rfpDate: initialValue.rfpDate ? initialValue.rfpDate.split(' ')[0] : '',
      categoryId: initialValue.categoryId || null,
      contractStartDate: initialValue.contractStartDate ? initialValue.contractStartDate.split(' ')[0] : '',
      contractEndDate: initialValue.contractEndDate ? initialValue.contractEndDate.split(' ')[0] : '',
      standardContract: initialValue.standardContract || false,
      customerId: initialValue.customerId || null
    });

    // Patch rateCharts array
    if (Array.isArray(initialValue.rateCharts)) {
      this.rateCharts.clear();
      initialValue.rateCharts.forEach((rc: any) => {
        this.rateCharts.push(this.fb.group({
          materialTypeId: rc.materialTypeId || null,
          vehicleTypeId: rc.vehicleTypeId || null,
          geoType: rc.geoType || null,
          fromGeoName: rc.fromGeoName || null,
          toGeoName: rc.toGeoName || null,
          startDate: rc.startDate ? rc.startDate.split(' ')[0] : '',
          endDate: rc.endDate ? rc.endDate.split(' ')[0] : '',
          freightRate: rc.freightRate || 0,
          rateBasisCodeId: rc.rateBasisCodeId || null,
          chargeTypeId: rc.chargeTypeId || null,
          serviceId: rc.serviceId || null,
          subServiceId: rc.subServiceId || null
        }));
      });
    }

    // Patch liabilities array
    if (Array.isArray(initialValue.liabilities)) {
      this.liabilities.clear();
      initialValue.liabilities.forEach((liab: any) => {
        this.liabilities.push(this.fb.group({
          mainClauseCodeId: liab.mainClauseCodeId || null,
          subClauseCodeId: liab.subClauseCodeId || null,
          applicable: liab.applicable || false,
          rate: liab.rate || 0,
          rateUoMCodeId: liab.rateUoMCodeId || null,
          clauseDetails: liab.clauseDetails || ''
        }));
      });
    }
  }

  addLiability() {
    if (this.liabilitiesInputForm.valid) {
      this.liabilities.push(this.fb.group({
        mainClauseCodeId: this.liabilitiesInputForm.value.mainClauseCodeId,
        subClauseCodeId: this.liabilitiesInputForm.value.subClauseCodeId,
        applicable: this.liabilitiesInputForm.value.applicable,
        rate: this.liabilitiesInputForm.value.rate,
        rateUoMCodeId: this.liabilitiesInputForm.value.rateUoMCodeId,
        clauseDetails: this.liabilitiesInputForm.value.clauseDetails
      }));
      this.liabilitiesInputForm.reset();
    }
  }

  getRateBasisLabel(id: number): string {
    const item = this.rateBasisCodeOptions.find(m => m.value === id);
    return item ? item.label : id?.toString() || '';
  }

  getChargeTypeLabel(id: number): string {
    const item = this.chargeTypeOptions.find(m => m.value === id);
    return item ? item.label : id?.toString() || '';
  }

  getServiceLabel(id: number): string {
    const item = this.serviceIdOptions.find(m => m.value === id);
    return item ? item.label : id?.toString() || '';
  }

  getSubServiceLabel(id: number): string {
    const item = this.subServiceIdOptions.find(m => m.value === id);
    return item ? (item.name || item.label) : id?.toString() || '';
  }

  getMaterialTypeLabel(id: number): string {
    const item = this.materialTypes.find(m => m.value === id);
    return item ? item.label : id?.toString() || '';
  }

  getVehicleTypeLabel(id: number): string {
    const item = this.vehicleTypes.find(m => m.value === id);
    return item ? item.label : id?.toString() || '';
  }

  getGeoTypeLabel(id: string): string {
    const item = this.geoTypeOptions.find(g => g.value === id);
    return item ? item.label : id?.toString() || '';
  }

  getFromGeoNameLabel(val: string): string {
    const item = this.fromGeoNameOptions.find(g => g.value === val);
    return item ? item.label : val?.toString() || '';
  }

  getToGeoNameLabel(val: string): string {
    const item = this.toGeoNameOptions.find(g => g.value === val);
    return item ? item.label : val?.toString() || '';
  }

  getMainClauseLabel(id: number): string {
    const item = this.mainClauseCodeOptions.find(m => m.value === id);
    return item ? (item.name || item.label) : id?.toString() || '';
  }

  getSubClauseLabel(id: number): string {
    const item = this.subClauseCodeOptions.find(m => m.value === id);
    return item ? (item.name || item.label) : id?.toString() || '';
  }

  getRateUoMLabel(id: number): string {
    const item = this.rateUoMCodeOptions.find(m => m.value === id);
    return item ? (item.name || item.label) : id?.toString() || '';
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

  loadRateUoMCode() {
    this.quickCodeService.getQuickCode({
      filters: { codeType: 'RateUomCode' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.rateUoMCodeOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  loadRateBasisCode() {
    this.quickCodeService.getQuickCode({
      filters: { codeType: 'RateBasisCode' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.rateBasisCodeOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  loadChargeTypes() {
    this.quickCodeService.getQuickCode({
      filters: { codeType: 'ChargeType' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.chargeTypeOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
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

  serviceChangeListener() {
    this.rateChartInputForm.get('serviceId')?.valueChanges.subscribe((serviceId: string) => {
      if (serviceId) {
        const payload = {
          sortBy: 'name',
          sortOrder: 'asc',
          filters: {
            serviceMasterId: { equals: serviceId }
          }
        };
        this.http.post<any>(environment.baseUrl + 'subService/search-subService', payload)
          .subscribe((res: any) => {
            this.subServiceIdOptions = (res?.data?.data || []).map((item: any) => ({
              label: item.name,
              value: item.id
            }));
          });
      } else {
        this.subServiceIdOptions = [];
      }
      this.rateChartInputForm.patchValue({ subServiceId: null });
    });
  }

  onFromGeoNameDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const geoType = this.rateChartInputForm.get('geoType')?.value;
    if (!geoType || !this.geoTypeEndpoints[geoType]) return;
    const config = this.geoTypeEndpoints[geoType];
    this.quickCodeService.getQuickCode({ endpoint: config.endpoint, ...config.payload, filter: searchTerm })
      .subscribe((res: any) => {
        const arr = res?.data?.data || [];
        this.fromGeoNameOptions = arr.map((item: any) => ({ label: config.optionLabel(item), value: item[config.optionValue] }));
      });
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
      standardContract: [false],
      customerId: [null, Validators.required],
      rateCharts: this.fb.array([]),
      liabilities: this.fb.array([]),
      documents: [[]]
    });

    this.rateCharts = this.contractForm.get('rateCharts') as FormArray;
    this.liabilities = this.contractForm.get('liabilities') as FormArray;
  }

  onToGeoNameDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const geoType = this.rateChartInputForm.get('geoType')?.value;
    if (!geoType || !this.geoTypeEndpoints[geoType]) return;
    const config = this.geoTypeEndpoints[geoType];
    this.quickCodeService.getQuickCode({ endpoint: config.endpoint, ...config.payload, filter: searchTerm })
      .subscribe((res: any) => {
        const arr = res?.data?.data || [];
        this.toGeoNameOptions = arr.map((item: any) => ({ label: config.optionLabel(item), value: item[config.optionValue] }));
      });
  }

  addRateChart() {
    if (this.rateChartInputForm.valid) {
      this.rateCharts.push(this.fb.group({
        materialTypeId: this.rateChartInputForm.value.materialTypeId,
        vehicleTypeId: this.rateChartInputForm.value.vehicleTypeId,
        geoType: this.rateChartInputForm.value.geoType,
        fromGeoName: this.rateChartInputForm.value.fromGeoName,
        toGeoName: this.rateChartInputForm.value.toGeoName,
        startDate: this.rateChartInputForm.value.startDate,
        endDate: this.rateChartInputForm.value.endDate,
        freightRate: this.rateChartInputForm.value.freightRate,
        rateBasisCodeId: this.rateChartInputForm.value.rateBasisCodeId,
        chargeTypeId: this.rateChartInputForm.value.chargeTypeId,
        serviceId: this.rateChartInputForm.value.serviceId,
        subServiceId: this.rateChartInputForm.value.subServiceId
      }));
      this.rateChartInputForm.reset();
      this.fromGeoNameOptions = [];
      this.toGeoNameOptions = [];
      this.subServiceIdOptions = [];
    }
  }

  getMaterialLabel(id: number): string {
    const item = this.materialTypes.find(m => m.value === id);
    return item ? item.label : id?.toString() || '';
  }

  getGeoLabel(id: string): string {
    const item = this.geoTypeOptions.find(g => g.value === id);
    return item ? item.label : id?.toString() || '';
  }

  getVehicleLabel(id: number): string {
    const item = this.vehicleTypes.find(v => v.value === id);
    return item ? item.label : id?.toString() || '';
  }

  loadCategories() {
    this.quickCodeService.getQuickCode({ filters: { codeType: 'Category' }, sortBy: 'codeValue', sortOrder: 'asc' })
      .subscribe((res: any) => {
        this.categories = (res?.data?.data || []).map((item: any) => ({ label: item.codeValue, value: item.id }));
      });
  }

  loadCustomers() {
    this.partyService.getCustomer({ sortBy: 'nameCode', sortOrder: 'asc' })
      .subscribe((res: any) => {
        this.customers = (res?.data?.data || []).map((item: any) => ({ label: item.nameCode, value: item.id }));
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

  onSubmit() {
    if (this.contractForm.valid) {
      const value = { ...this.contractForm.value };
      // Format contract-level dates
      value.rfpDate = value.rfpDate ? new Date(value.rfpDate).toISOString() : null;
      value.contractStartDate = value.contractStartDate ? new Date(value.contractStartDate).toISOString() : null;
      value.contractEndDate = value.contractEndDate ? new Date(value.contractEndDate).toISOString() : null;
      // Format rateCharts dates
      if (value.rateCharts && Array.isArray(value.rateCharts)) {
        value.rateCharts = value.rateCharts.map((rc: any) => ({
          ...rc,
          startDate: rc.startDate ? new Date(rc.startDate).toISOString() : null,
          endDate: rc.endDate ? new Date(rc.endDate).toISOString() : null
        }));
      }

      // Prepare FormData for contract (including documents)
      const formData = new FormData();
      // Remove documents from payload, handle files separately
      const { documents, ...payloadRest } = value;
      formData.append('data', JSON.stringify(payloadRest));
      // Always send the full documents array
      // formData.append('documents', JSON.stringify(documents));
      // Attach files and their metadata if present
      if (documents && Array.isArray(documents)) {
        documents.forEach((doc: any, idx: number) => {
          const docVal = doc.value ? doc.value : doc;
          const { fileUpload, ...meta } = docVal;
          if (fileUpload) {
            let realFile = null;
            if (fileUpload instanceof File || fileUpload instanceof Blob) {
              realFile = fileUpload;
            } else if (fileUpload.originalFile) {
              const f = fileUpload.originalFile;
              if ((typeof f === 'object') && f.name && f.size) {
                realFile = f;
              }
            }
            if (realFile) {
              formData.append('files', realFile, docVal.documentName || `document_${idx}`);
              formData.append('filesMeta', JSON.stringify(meta));
            }
          }
        });
      }
      if (this.isEditMode && this.contractId) {
        // Update contract
        this.partyService.updateContract(this.contractId, formData).subscribe({
          next: (res) => {
            this.router.navigate(['/master/party/customer-contract']);
          },
          error: (err) => {
            console.error('Error updating contract:', err);
            // Optionally show an error message
          }
        });
      } else {
        // Add contract
        this.partyService.addContract(formData).subscribe({
          next: (res) => {
            this.router.navigate(['/master/party/customer-contract']);
          },
          error: (err) => {
            console.error('Error adding contract:', err);
            // Optionally show an error message
          }
        });
      }
    }
  }

  // Format date for UI display as dd-MMM-yyyy
  formatDisplayDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = date.toLocaleString('en-US', { month: 'short' });
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }
}
