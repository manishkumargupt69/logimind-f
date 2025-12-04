import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { QuickCodeService } from '@/pages/master/quickCode/quick-code.service';
import { FileUploadComponent } from '@/shared/components/file-upload';
import { DropdownModule } from 'primeng/dropdown';
import { PartyService } from '../../party.service';
import { ConfigService } from '@/pages/master/config/config.service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { TableModule } from 'primeng/table';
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
  rateBasisCodeOptions: any[] = [];
  chargeTypeOptions: any[] = [];
  serviceIdOptions: any[] = [];
  subServiceIdOptions: any[] = [];
  contractForm: FormGroup;
  rateChartInputForm: FormGroup;
  rateCharts!: FormArray;
  liabilities!: FormArray;
  documentTypeOptions: any[] = [];
  geoTypeOptions: { label: string; value: string }[] = [];
  fromGeoNameOptions: { label: string; value: string }[] = [];
  toGeoNameOptions: { label: string; value: string }[] = [];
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
  categories: any[] = [];
  customers: any[] = [];
  materialTypes: any[] = [];
  vehicleTypes: any[] = [];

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
      freightRate: [false],
      rateBasisCodeId: [null, Validators.required],
      chargeTypeId: [null, Validators.required],
      serviceId: [null, Validators.required],
      subServiceId: [null, Validators.required]
    });
  }
  ngOnInit(): void {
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
      console.log('Form Value:', value);
    }
  }
}
