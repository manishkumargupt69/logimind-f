import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, FormArray, Validators, FormControl } from '@angular/forms';
import {BookingRequestCreateComponent} from '../../booking-request/booking-request-create/booking-request-create.component';
import { ConfirmationService, MessageService } from 'primeng/api';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { CheckboxModule } from 'primeng/checkbox';
import { SelectModule } from 'primeng/select';
import { MultiSelectModule } from 'primeng/multiselect';
import { HubManagementService } from '../hub-management/hub.service';
import { environment } from '../../../../environment/environment';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { UtilityService } from '@/layout/service/utility.service';
import { primeNgModules } from '@/importPrimeNg';
import {NetworkService} from '@/pages/master/network/network.service';
import { 
  VEHICLE_TYPE_ENDPOINTS, 
  BOOKING_ENDPOINTS, 
  SHIP_POINT_ENDPOINTS,
  GHU_ENDPOINTS,
  GN,
  CUSTOMER_ENDPOINTS,
  CONSIGNOR_CONSIGNEE_ENDPOINTS
} from '../../../apiEndPoint';

interface bookingJob {
  packageType: string;
  id?: string;
  selected?: boolean;
  mode: string;
  vehicleType: string;
  startDate: string;
  from: string;
  legBehavior: string;
  jobName: string;
  packageNumber: string;
  to: string;
  destination: string;
  ghu: string;
  br: string;
  cn: string;
  customer: string;
  consignee: string;
  totalWeight: number;
  totalVolume: number;
}

@Component({
  selector: 'app-transport-job-planning',
  standalone: true,
  imports: [
    InputTextModule,
    ButtonModule,
    TableModule,
    CommonModule,
    CardModule,
    FormsModule,
    ReactiveFormsModule,
    DialogModule,
    DropdownModule,
    CalendarModule,
    CheckboxModule,
    SelectModule,
    MultiSelectModule,
    BookingRequestCreateComponent,
    primeNgModules
  ],
  providers: [
    ConfirmationService,
    MessageService
  ],
  templateUrl: './transport-job-planning.component.html',
  styleUrl: './transport-job-planning.component.scss'
})
export class TransportJobPlanningComponent implements OnInit {
  constructor(private fb: FormBuilder, private hubService: HubManagementService) { }
  private commonFunctionService = inject(CommonFunctionService);
  private utilityService = inject(UtilityService);
  private networkService = inject(NetworkService);

  fromPage: string = '';
  isFilterVisible = signal(false);

  toggleFilter() {
    this.isFilterVisible.update(value => !value);
  }

  modeOptions = [
    { label: 'Air', value: 'Air' },
    { label: 'Road', value: 'Road' },
  ];

  legBehaviourOptions = [
    { label: 'Pickup', value: 'Pickup' },
    { label: 'Linehaul', value: 'Linehaul' },
    { label: 'Delivery', value: 'Delivery' }
  ];
  selectedBranch:string = '';
  selectedBranchId:string = '';
  userCompany:any[] = [];
  getBranchById=(arr: any[], id: string) => arr.flatMap(item => item.userBranch || []).find(b => b.branchId === id)?.branch || null;
  selectedBranchObject:any = {};
  locationOptions: any[] = [];
  vehicleTypeOptions: any[] = [];
  jobNameOptions:any[] = [];
  toLocationOptions: any[] = [];
  destinationOptions: any[] = [];
  ghuOptions: any[] = [];
  brOptions: any[] = [];
  cnOptions: any[] = [];
  customerOptions: any[] = [];
  consigneeOptions: any[] = [];
  filteredEligibleJobs: bookingJob[] = [];
  selectedJobs: bookingJob[] = [];
  selectedPlannedJobs: bookingJob[] = [];
  plannedJobs: bookingJob[] = [];
  latestScannedConsignment: bookingJob | null = null;
  eligibleJobs: bookingJob[] = [];
  selectedVehicleType: any = {};
  openBookingDialog: boolean = false;
  selectedBookingRequest: any = null;
  hubLoadingForm!: FormGroup;
  get totalWeight(): number {
    return (this.plannedJobs || [])?.reduce((sum: number, c: bookingJob) => sum + (c.totalWeight || 0), 0);
  }
  get totalVolume(): number {
    return (this.plannedJobs || [])?.reduce((sum: number, c: bookingJob) => sum + (c.totalVolume || 0), 0);
  }

  onVehicleTypeChange(event: any) {
    const selectedId = event?.value;
    this.selectedVehicleType = this.vehicleTypeOptions.find(v => v.value === selectedId) || {};
  }

  onOpenBookingDialog(event: any, bookingRequest: any) {
    this.fromPage = 'BR';
    event.stopPropagation();
    this.openBookingDialog = true;
    this.selectedBookingRequest = bookingRequest;
  }

  onOpenGcDialog(event: any, bookingRequest: any) {
    this.fromPage = 'CN';
    event.stopPropagation();
    this.openBookingDialog = true;
    this.selectedBookingRequest = {...bookingRequest,id: bookingRequest?.gcId};
  }



  closeDialog(): void {
    this.openBookingDialog = false;
    this.selectedBookingRequest = null;
  }

  onSelectAllEligible(event: any) {
    if (event && event.checked) {
      this.selectedJobs = [...this.filteredEligibleJobs]; // Select all consignments
      this.filteredEligibleJobs.forEach(item => item.selected = true); // Update individual checkbox states
    } else {
      this.selectedJobs = []; // Deselect all
      this.filteredEligibleJobs.forEach(item => item.selected = false); // Update individual checkbox states
    }
  }

  onRowClick(event: any, row: any) {
    row.selected = !row.selected;
    event.checked = row.selected;
    this.onRowSelect(event, row);
  }

  onRowSelect(event: any, row: any) {
    // event?.stopPropagation();
    // event?.preventDefault();
    if (event.checked) {
      this.selectedJobs.push(row); // Add row to selected list
    } else {
      const index = this.selectedJobs.findIndex(x => x.id === row.id);
      if (index >= 0) {
        this.selectedJobs.splice(index, 1); // Remove row from selected list
      }
    }
    if (this.selectedJobs.length === this.filteredEligibleJobs.length) {
      this.onSelectAllEligible({ checked: true });
    } else {
      this.selectedJobs = [...this.selectedJobs];
      this.filteredEligibleJobs = [...this.filteredEligibleJobs];
    }
  }
  // Handles select all/deselect all from header checkbox in scanned consignment table

  onSelectAllScanned(event: any) {
    if (event && event.checked) {
      this.selectedPlannedJobs = [...this.plannedJobs]; // Select all consignments
      this.plannedJobs.forEach(item => item.selected = true); // Update individual checkbox states
    } else {
      this.selectedPlannedJobs = []; // Deselect all
      this.plannedJobs.forEach(item => item.selected = false); // Update individual checkbox states
    }
  }

  onRowClickScanned(event: any, row: any) {
    row.selected = !row.selected;
    event.checked = row.selected;
    this.onRowSelectScanned(event, row);
  }

  onRowSelectScanned(event: any, row: any) {
    // event?.stopPropagation();
    // event?.preventDefault();
    if (event.checked) {
      this.selectedPlannedJobs.push(row); // Add row to selected list
    } else {
      const index = this.selectedPlannedJobs.findIndex(x => x.id === row.id);
      if (index >= 0) {
        this.selectedPlannedJobs.splice(index, 1); // Remove row from selected list
      }
    }
    if (this.selectedPlannedJobs.length === this.plannedJobs.length) {
      this.onSelectAllScanned({ checked: true });
    } else {
      this.selectedPlannedJobs = [...this.selectedPlannedJobs];
      this.plannedJobs = [...this.plannedJobs];
    }
  }

  ngOnInit(): void {
    this.selectedBranch = localStorage['selectedBranch']|| '';
    this.selectedBranchId = localStorage['selectBranchId'] || '';
    this.userCompany= JSON.parse(localStorage['loginInfo']||'[]')?.userData?.userCompany||[];
    this.selectedBranchObject=this.getBranchById(this.userCompany, this.selectedBranchId || '');
    // const label=this.selectedBranchObject?.city?.serviceOffice?.name || this.selectedBranchObject?.branchName || this.selectedBranch || '';
    
    // if(label){
    //   this.locationOptions = [
    //     { label: label, value: label},
    //   ];
    // }    

    this.hubLoadingForm = this.fb.group({
      mode: ['', [Validators.required]],
      from: [null, [Validators.required]],
      legBehavior: [null, [Validators.required]],
      to: [null, [Validators.required]],
      destination: [null, [Validators.required]],
      vehicleType: [''],
      startDate: [null, [Validators.required]],
      jobName: [''],
      ghu: [''],
      br: [''],
      cn: [''],
      customer: [''],
      consignee: ['']
    });
    this.plannedJobs = [];
    this.filteredEligibleJobs = [...this.eligibleJobs];
    this.selectedJobs = [];
    this.initializeOptions();
  }


  initializeOptions(): void {
    this.loadvehicleType();
    this.loadJobName();
    this.loadToLocation();
    this.loadGhu();
    this.loadCustomer();
    this.loadConsignorConsignee();
    this.loadBr();
    this.loadCn();
  }

  clearFilters(): void {
    this.hubLoadingForm.reset();
  }

  onCnFilter(event: any): void {
    this.loadCn(event?.filter ?? '');
  }

  private loadCn(searchTerm: string = ''): void {
      const endpoint = environment.baseUrl + GN.GET_ALL;
      const payload: any = {
        page: 1,
        limit: 25,
        sortBy: 'gcNumber',
        sortOrder: 'asc',
      };
      if(searchTerm && searchTerm?.length<2){
        return;
      }
      if (searchTerm) {
        payload.filters = { gcNumber: { contains: searchTerm } };
      }
      if (payload.filter) {
        delete payload.filter;
      }
      this.commonFunctionService.searchDropdown(endpoint, payload)
        .subscribe((response: any) => {
          this.cnOptions = (response?.data?.data || []).map((item: any) => ({
            label: item.gcNumber,
            value: item.id,
            data: item
          }));
        }, (error: any) => {
          this.cnOptions = [];
        });
  }

  onBrFilter(event: any): void {
    this.loadBr(event?.filter ?? '');
  }

  private loadBr(searchTerm: string = ''): void {
      const endpoint = environment.baseUrl + BOOKING_ENDPOINTS.GET_ALL;
      const payload: any = {
        page: 1,
        limit: 25,
        sortBy: 'bookingNo',
        sortOrder: 'asc',
      };
      if(searchTerm && searchTerm?.length<2){
        return;
      }
      if (searchTerm) {
        payload.filters = { bookingNo: { contains: searchTerm } };
      }
      if (payload.filter) {
        delete payload.filter;
      }
      this.commonFunctionService.searchDropdown(endpoint, payload)
        .subscribe((response: any) => {
          this.brOptions = (response?.data?.data || []).map((item: any) => ({
            label: item.bookingNo,
            value: item.id,
            data: item
          }));
        }, (error: any) => {
          this.brOptions = [];
        });
  }


  onCustomerFilter(event: any): void {
    this.loadCustomer(event?.filter ?? '');
  }

  private loadCustomer(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + CUSTOMER_ENDPOINTS.GET_ALL; // Adjust if needed
    const payload: any = {
      page: 1,
      limit: 50,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      include: { country: { select: { id: true, name: true, code: true } } },
    };
    if (searchTerm) {
      payload.filters = { name: { contains: searchTerm } };
    }
    if (payload.filter) {
      delete payload.filter;
    }
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'name', payload)
      .subscribe((response: any) => {
        this.customerOptions = (response?.data?.data || []).map((item: any) => ({
          label: item.nameCode,
          value: item.id,
          data: item
        }));
      }, (error: any) => {
        console.error('Error loading customers:', error);
        this.customerOptions = [];
      });
  }

  onConsigneeFilter(event: any): void {
    this.loadConsignorConsignee(event?.filter ?? '');
  }

  private loadConsignorConsignee(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + CONSIGNOR_CONSIGNEE_ENDPOINTS.GET_ALL;
    const payload: any = {
      sortBy: 'nameCode',
      sortOrder: 'asc',
    };
    if (searchTerm) {
      payload.filters = { ...payload.filters, name: { contains: searchTerm } };
    }
    payload.include = {
      state: { select: { name: true } },
      city: { select: { name: true } },
      postalCode: { select: { code: true } }
    }

    if (payload.filter) {
      delete payload.filter;
    }
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'name', payload)
      .subscribe((response: any) => {
        this.consigneeOptions = (response?.data?.data || []).map((item: any) => ({
            label: item?.nameCode || item?.contactPerson || 'Unknown',
            value: item?.id,
            data: item
          }));

      }, (error: any) => {
        this.consigneeOptions = [];
      });
  }

  onGhuFilter(event: any): void {
    this.loadGhu(event?.filter ?? '');
  }

  loadGhu(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + GHU_ENDPOINTS.GET_ALL;
    const payload: any = {
      page: 1,
      limit: 100,
      sortBy: 'nameCode',
      sortOrder: 'asc'
    };
    if (searchTerm) {
      payload.filters = { "ghuCode.itemName": { contains: searchTerm } };
    }
    payload.include = {
      ghuCode: { select: { itemName: true, serialNumber: true } }
    };
    if (payload.filter) {
      delete payload.filter;
    }
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, '', payload)
      .subscribe((response: any) => {
        this.ghuOptions = (response?.data?.data || []).map((item: any) => ({
          label: item.nameCode,
          value: item.id,
          data: item
        }));
      }, (error: any) => {
        this.ghuOptions = [];
      });
  }

  onLocationFilter(event: any): void {
   this.loadToLocation(event?.filter ?? '','location');
  }

  onDestinationFilter(event: any): void {
    this.loadToLocation(event?.filter ?? '','destination');
  }

  onToLocationFilter(event: any): void {
   this.loadToLocation(event?.filter ?? '','toLocation');
  }

  private loadToLocation(searchTerm: string = '', type: string=''): void {
      const endpoint = environment.baseUrl + SHIP_POINT_ENDPOINTS.GET_ALL;
      const payload: any = {
        page: 1,
        limit: 25,
        sortBy: 'nameCode',
        sortOrder: 'asc',
      };
      if(searchTerm && searchTerm?.length<2){
        return;
      }
      if (searchTerm) {
        payload.filters = { nameCode: { contains: searchTerm } };
      }
      if (payload.filter) {
        delete payload.filter;
      }
      this.commonFunctionService.searchDropdown(endpoint, payload)
        .subscribe((response: any) => {
          const options = (response?.data?.data || []).map((item: any) => ({
            label: item.nameCode,
            value: item.name,
            id: item.id,
            data: item
          }));
          if(type === 'location'){
            this.locationOptions = options;
          }else if(type === 'destination'){
            this.destinationOptions = options;
          }else if(type === 'toLocation'){
            this.toLocationOptions = options;
          }else{
            this.toLocationOptions = options;
            this.destinationOptions = options;
             this.locationOptions = options;
          }
        }, (error: any) => {
          if(type === 'location'){
            this.locationOptions = [];
          }else if(type === 'destination'){
            this.destinationOptions = [];
          }else if(type === 'toLocation'){
            this.toLocationOptions = [];
          }else{
            this.toLocationOptions = [];
            this.destinationOptions = [];
            this.locationOptions = [];
          }
        });
  }


  onNetworkFilter(event: any): void {
   this.loadNetwork(event?.filter ?? '','toLocation');
  }

  private loadNetwork(searchTerm: string = '', type: string=''): void {
      const payload: any = {
        page: 1,
        limit: 25,
        sortBy: 'nameCode',
        sortOrder: 'asc',
      };
      if(searchTerm && searchTerm?.length<2){
        return;
      }
      if (searchTerm) {
        payload.filters = { nameCode: { contains: searchTerm } };
      }
      if (payload.filter) {
        delete payload.filter;
      }
      this.networkService.getServiceNetwork(payload)
        .subscribe((response: any) => {
          const options = (response?.data?.data || []).map((item: any) => ({
            label: item.nameCode,
            value: item.name,
            id: item.id,
            data: item
          }));
          if(type === 'location'){
            this.locationOptions = options;
          }else if(type === 'destination'){
            this.destinationOptions = options;
          }else if(type === 'toLocation'){
            this.toLocationOptions = options;
          }else{
            this.toLocationOptions = options;
            this.destinationOptions = options;
             this.locationOptions = options;
          }
        }, (error: any) => {
          if(type === 'location'){
            this.locationOptions = [];
          }else if(type === 'destination'){
            this.destinationOptions = [];
          }else if(type === 'toLocation'){
            this.toLocationOptions = [];
          }else{
            this.toLocationOptions = [];
            this.destinationOptions = [];
            this.locationOptions = [];
          }
        });
  }

  onJobNameFilter(event: any): void {
   this.loadJobName(event?.filter ?? '');
  }

  private loadJobName(searchTerm: string = ''): void {
      const endpoint = environment.baseUrl + BOOKING_ENDPOINTS.GET_ALL_BOOKINGJOBS;
      const payload: any = {
        page: 1,
        limit: 25,
        sortBy: 'jobName',
        sortOrder: 'asc',
      };
      if(searchTerm && searchTerm?.length<2){
        return;
      }
      payload.filters = { jobType:'TRANSPORT',status:"Pending"};
      if (searchTerm) {
        payload.filters = {...payload.filters, jobName: { contains: searchTerm }};
      }
      if (payload.filter) {
        delete payload.filter;
      }
      this.commonFunctionService.searchDropdown(endpoint, payload)
        .subscribe((response: any) => {
          this.jobNameOptions = (response?.data?.data || []).map((item: any) => ({
            label: item.jobName,
            labelGcNumber: item.jobName+'('+item?.bookingRequest?.bookingNo+')',
            value: item.id,
            data: item
          }));
        }, (error: any) => {
          this.jobNameOptions = [];
        });
  }

  onVehicleTypeFilter(event: any): void {
      this.loadvehicleType(event?.filter ?? '');
  }
  
  private loadvehicleType(searchTerm: string = ''): void {
      const endpoint = environment.baseUrl + VEHICLE_TYPE_ENDPOINTS.GET_ALL;
      const payload: any = {
        page: 1,
        limit: 25,
        sortBy: 'vehicleType',
        sortOrder: 'asc',
      };
      if(searchTerm && searchTerm?.length<2){
        return;
      }
      if (searchTerm) {
        payload.filters = { vehicleType: { contains: searchTerm } };
      }
      if (payload.filter) {
        delete payload.filter;
      }
      this.commonFunctionService.searchDropdown(endpoint, payload)
        .subscribe((response: any) => {
          this.vehicleTypeOptions = (response?.data?.data || []).map((item: any) => ({
            label: item.vehicleType,
            value: item.id,
            data: item
          }));
        }, (error: any) => {
          console.error('Error loading vehicle types:', error);
          this.vehicleTypeOptions = [];
        });
  }

  cleanObject(obj: any): any {
    return Object.fromEntries(
      Object.entries(obj).filter(([_, value]) => value)
    );
  }

  getTransportationJobs(f: any) {
    const {jobName, mode, from, to, legBehavior, br, cn, consignee, customer} = this.cleanObject(f);
    let filters: any = {
        jobName: jobName ? { equals: jobName } : undefined,
        mode: mode ? { equals: mode } : undefined,
        from: from ? { equals: from } : undefined,
        to: to ? { in: to } : undefined,
        legBehavior: legBehavior ? { in: legBehavior } : undefined
      };
      
      if (br) {
        filters["bookingRequest"] ={id:{ in: br }};
      }

      if (cn) {
        filters["bookingRequest"] ={...filters.bookingRequest, gcId:{ in: cn }};
      }

      if (customer) {
        filters["bookingRequest"] = {...filters.bookingRequest, customerId: { equals: customer }};
      }

      if (consignee) {
        filters["bookingRequest"] = {...filters.bookingRequest, consigneeId: { equals: consignee }};
      }
      
      Object.keys(filters).forEach(
        key => filters[key] === undefined && delete filters[key]
      );
      this.searchBookingJobs(filters);

  }


  private searchBookingJobs(filters: any={}): void {
      const endpoint = environment.baseUrl + BOOKING_ENDPOINTS.GET_ALL_BOOKINGJOBS;
      const payload: any = {
        page: 1,
        limit: 50,
        sortBy: 'jobName',
        sortOrder: 'asc',
        filters: {
          ...filters,
          jobType:'TRANSPORT',
          status:"Pending"
        }
      };
      this.commonFunctionService.searchDropdown(endpoint, payload)
        .subscribe((response: any) => {
          this.eligibleJobs = this.filteredEligibleJobs = (response?.data?.data || []).map((item: any) => ({
            ...item
          }));
        }, (error: any) => {
          this.eligibleJobs = [];
        });
  }

  onScanSelected(rows: bookingJob[] | bookingJob) {
    let toScan: bookingJob[] = [];
    if (Array.isArray(rows)) {
      toScan = rows;
    } else if (rows) {
      toScan = [rows];
    }
    toScan.forEach(row => {
      const idx = this.eligibleJobs.findIndex(c => c.id === row.id);
      if (idx !== -1) {
        const consignment = this.eligibleJobs.splice(idx, 1)[0];
        if (!this.plannedJobs.some(job => job.id === consignment.id)) {
          this.plannedJobs.push({ ...consignment, selected: false });
        }
      }
    });
    this.filteredEligibleJobs = [...this.eligibleJobs];
    this.selectedJobs = [];
  }

  onUndoScanSelected(rows: bookingJob[] | bookingJob) {
    let toUndo: bookingJob[] = [];
    if (Array.isArray(rows)) {
      toUndo = rows;
    } else if (rows) {
      toUndo = [rows];
    }
    toUndo.forEach(row => {
      row.selected = false;
      const idx = this.plannedJobs.findIndex(c => c.id === row.id);
      if (idx !== -1) {
        const consignment = this.plannedJobs.splice(idx, 1)[0];
      }
    });
    const newItems = toUndo.filter(
      undoItem => !this.eligibleJobs.some(job => job.id === undoItem.id)
    );
    this.eligibleJobs = [...this.eligibleJobs, ...newItems];
    this.filteredEligibleJobs = [...this.eligibleJobs];
    this.selectedPlannedJobs = [];
  }  

  onFormSubmit() {
    let {mode, vehicleType, from, to, legBehavior, destination, startDate}=this.hubLoadingForm.value;
    if(mode && mode==='Road' && !vehicleType){
      this.utilityService.openSnackBar('Please select vehicle type for Road transport mode','Close');
      return;
    }
    let Payload={
      transportMode:mode,
      vehicleTypeId:vehicleType,
      startDate:startDate,
      source:from,
      destination:destination,
      via:to,
      legBehavior,
      jobIds:this.plannedJobs.map(j=>j.id)
    }
    Payload = this.cleanObject(Payload);
    this.allocate(Payload);
  }

  private allocate(payload: any={}): void {
      const endpoint = environment.baseUrl + BOOKING_ENDPOINTS.ALLOCATE_BOOKINGJOBS;
      this.commonFunctionService.searchDropdown(endpoint, payload)
        .subscribe((response: any) => {
          this.utilityService.openSnackBar('Trip allocated successfully','Close');
          window.location.reload();
        }, (error: any) => {
          this.utilityService.openSnackBar(error.message||'Error allocating booking jobs',error.status || 'Unknown error');
        });
  }

}
