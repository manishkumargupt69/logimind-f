import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, FormArray, Validators, FormControl } from '@angular/forms';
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
  selected?: boolean; // For checkbox selection
  ghuOrCn: string;
  packageNumber: string;
  docNumber: string; // Added for search and display
  packageCount: number;
  totalWeight: number;
  totalVolume: number;
  destination: string;
  damaged?: boolean;
  damageRemarks?: string;
  damageType?: string;
  damageLocation?: string;
  damagePhotoUrl?: string;
  previousDamages?: Array<{ type: string; remarks: string; photoUrl?: string }>;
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
    MultiSelectModule
  ],
  providers: [
    ConfirmationService,
    MessageService
  ],
  templateUrl: './transport-job-planning.component.html',
  styleUrl: './transport-job-planning.component.scss'
})
export class TransportJobPlanningComponent implements OnInit {
  private commonFunctionService = inject(CommonFunctionService);

  modeOptions = [
    { label: 'Air', value: 'Air' },
    { label: 'Road', value: 'Road' },
  ];

  vehicleTypeOptions: Array<{ label: string; value: string; data?: any }> = [];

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


  showPrevDamageTable = false;
  // Show previous damages dialog for a consignment
  showPrevDamageListForConsignment(consignment: any) {
    this.loadPreviousDamagesForConsignment(consignment);
    this.showPrevDamageList = true;
  }

  showScanActionDialog: boolean = false;
  scanActionConsignment: bookingJob | null = null;
  showDamageDialog = false;
  showPrevDamageList = false;
  damageRemarkInput = '';
  damageTypeInput = '';
  damagePhotoFile: File | null = null;
  damagePhotoUrl: string | null = null;
  editingConsignment: bookingJob | null = null;
  // Demo static previous damages per consignment
  allPreviousDamages: { [key: string]: Array<{ type: string; remarks: string; location: string; photoUrl?: string }> } = {
    'PKG001': [
      { type: 'Torn Label', remarks: 'Label partially torn, barcode visible', location: 'Top', photoUrl: 'assets/demo/damage1.jpg' },
      { type: 'Wet', remarks: 'Package wet at bottom, contents dry', location: 'Bottom', photoUrl: 'assets/demo/damage2.jpg' }
    ],
    'PKG002': [
      { type: 'Crushed Corner', remarks: 'Box corner crushed, minor dent', location: 'Front Left', photoUrl: 'assets/demo/damage3.jpg' }
    ],
    'PKG011': [
      { type: 'Seal Broken', remarks: 'Seal broken, contents checked', location: 'Back', photoUrl: 'assets/demo/damage4.jpg' },
      { type: 'Wet', remarks: 'Minor water marks', location: 'Side', photoUrl: 'assets/demo/damage2.jpg' }
    ],
    // Default demo data for any consignment
    'DEFAULT': [
      { type: 'Box Tear', remarks: 'Tear on side, tape applied', location: 'Side', photoUrl: 'assets/demo/damage1.jpg' },
      { type: 'Dented', remarks: 'Corner dented, no content loss', location: 'Corner', photoUrl: 'assets/demo/damage3.jpg' }
    ]
  };

  previousDamages: Array<{ type: string; remarks: string; photoUrl?: string }> = [];
  damageTypeOptions = [
    { label: 'Full Damage', value: 'Full Damage' },
    { label: 'Partial Damage', value: 'Partial Damage' },
    { label: 'Minor Damage', value: 'Minor Damage' }
  ];
  legBehaviourOptions = [
    { label: 'Pickup', value: 'Pickup' },
    { label: 'Linehaul', value: 'Linehaul' },
    { label: 'Delivery', value: 'Delivery' }
  ];
  selectedBranch = localStorage.getItem('selectedBranch');
  selectedBranchId = localStorage.getItem('selectedBranchId');
  locationOptions = [
    { label: this.selectedBranch || '', value: this.selectedBranchId ||''},
  ];
  jobNameOptions:any[] = [];
  toLocationOptions: any[] = [];
  destinationOptions: any[] = [];
  ghuOptions: any[] = [];
  brOptions: any[] = [];
  cnOptions: any[] = [];
  customerOptions: any[] = [];
  consigneeOptions: any[] = [];

  // getBranchById = (arr: any[], id: string) => arr.flatMap(item => item.userBranch || []).find(b => b.branchId === id)?.branch || null;

  // Call this when opening the damage dialog for a consignment
  showDamageDialogForConsignment(consignment: any) {
    this.editingConsignment = consignment;
    this.showDamageDialog = true;
    this.loadPreviousDamagesForConsignment(consignment);
  }

  // Loads static previous damages for the selected consignment
  loadPreviousDamagesForConsignment(consignment: any) {
    const key = consignment?.packageNumber || consignment?.ghuOrCn;
    let damages = this.allPreviousDamages[key] || this.allPreviousDamages['DEFAULT'] || [];
    // Ensure all entries have a 'location' property
    damages = damages.map(d => ({
      ...d,
      location: Object.prototype.hasOwnProperty.call(d, 'location') ? (d as any).location : '-'
    }));
    // For demo: always show data if nothing found
    if (!damages || damages.length === 0) {
      damages = this.allPreviousDamages['DEFAULT'].map(d => ({
        ...d,
        location: d.location !== undefined ? d.location : '-'
      }));
    }
    this.previousDamages = damages;
  }
  search = { ghuOrCn: '', packageNumber: '', destination: '' };
  filteredEligibleJobs: bookingJob[] = [];
  selectedJobs: bookingJob[] = [];
  selectedPlannedJobs: bookingJob[] = [];
  plannedJobs: bookingJob[] = [];
  latestScannedConsignment: bookingJob | null = null;
  eligibleJobs: bookingJob[] = [];
  hubLoadingForm!: FormGroup;
  damageDialogConsignments: bookingJob[] = [];
  tripOptions = [
    { label: 'Trip 001', value: '001' },
    { label: 'Trip 002', value: '002' }
  ];
  get totalWeight(): number {
    return (this.plannedJobs || [])?.reduce((sum: number, c: bookingJob) => sum + (c.totalWeight || 0), 0);
  }
  get totalVolume(): number {
    return (this.plannedJobs || [])?.reduce((sum: number, c: bookingJob) => sum + (c.totalVolume || 0), 0);
  }
  constructor(private fb: FormBuilder, private hubService: HubManagementService) { }

  ngOnInit(): void {
    this.damageDialogConsignments = [];
    this.editingConsignment = null;
    this.hubLoadingForm = this.fb.group({
      mode: ['', [Validators.required]],
      vehicleType: [''],
      location: [null],
      legBehavior: [null, [Validators.required]],
      jobName: [''],
      toLocation: [null, [Validators.required]],
      destination: [null, [Validators.required]],
      ghu: [''],
      br: [''],
      cn: [''],
      customer: [''],
      consignee: ['']
    });
    // this.eligibleConsigmentList();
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

    this.hubLoadingForm.patchValue({
      location: this.selectedBranchId || ''
    });
    this.hubLoadingForm.updateValueAndValidity();
  }

  onCnFilter(event: any): void {
    this.loadCn(event?.filter ?? '');
  }

  private loadCn(searchTerm: string = ''): void {
      const endpoint = environment.baseUrl + GN.GET_ALL;
      const payload: any = {
        page: 1,
        limit: 15,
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
        limit: 15,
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
        limit: 15,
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
            value: item.id,
            data: item
          }));
          if(type === 'destination'){
            this.destinationOptions = options;
          }else if(type === 'toLocation'){
            this.toLocationOptions = options;
          }else{
            this.toLocationOptions = options;
            this.destinationOptions = options;
          }
        }, (error: any) => {
          if(type === 'destination'){
            this.destinationOptions = [];
          }else if(type === 'toLocation'){
            this.toLocationOptions = [];
          }else{
            this.toLocationOptions = [];
            this.destinationOptions = [];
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
        limit: 15,
        sortBy: 'jobName',
        sortOrder: 'asc',
      };
      if(searchTerm && searchTerm?.length<2){
        return;
      }
      if (searchTerm) {
        payload.filters = { jobName: { contains: searchTerm }, jobType: { equals: 'Transport' } };
      }
      if (payload.filter) {
        delete payload.filter;
      }
      this.commonFunctionService.searchDropdown(endpoint, payload)
        .subscribe((response: any) => {
          this.jobNameOptions = (response?.data?.data || []).map((item: any) => ({
            label: item.jobName,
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
        limit: 15,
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
    console.log('Get Transportation Jobs with filters:', f);
    const {jobName,jobType,mode} = this.cleanObject(f);
    this.searchBookingJobs({jobName,jobType,mode});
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
          jobType:'TRANSPORT'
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

  eligibleConsigmentList() {
    this.hubService.geteligibleCnList({ page: 1, limit: 1000, include: { transactions: true, branch: true, nextLocation: true } }).subscribe((response: any) => {
      let data = response.data.data;
      let list: any[] = [];
      if (Array.isArray(data)) {
        list = data;
      } else if (data && typeof data === 'object') {
        list = [data];
      }
      const eligible: any[] = [];
      const scanned: any[] = [];
      list.forEach((item: any) => {
        if (item.docType === 'GC' && Array.isArray(item.transactions) && item.transactions.length > 0) {
          item.transactions.forEach((tx: any) => {
            const cons = {
              ...item,
              packageNumber: tx.packageNumber,
              weight: tx.weight,
              volume: tx.volume,
              damage: tx.damage,
              damageRemarks: tx.damageRemarks,
              activityType: tx.activityType,
              scan: tx.scan,
              remarks: tx.remarks,
              damageType: tx.damageType,
              damageLocation: tx.damageLocation,
              damagePhotoUrl: tx.damagePhotoUrl,
              transactionId: tx.id,
              docNumber: item.docNumber || '',
              branchName: item.branch?.branchName || '',
              nextLocationName: item.nextLocation?.branchName || '',
              transactions: undefined
            };
            if (tx.scan) {
              scanned.push(cons);
            } else {
              eligible.push(cons);
            }
          });
        } else {
          const cons = {
            ...item,
            docNumber: item.docNumber || '',
            branchName: item.branch?.branchName || '',
            nextLocationName: item.nextLocation?.branchName || ''
          };
          if (item.scan) {
            scanned.push(cons);
          } else {
            eligible.push(cons);
          }
        }
      });
      this.eligibleJobs = eligible;
      this.plannedJobs = scanned;
      this.filteredEligibleJobs = [...this.eligibleJobs];
      this.selectedJobs = [];
    });
  }

  onScan() {
    // Scan by GHU/CN/Package# (ghuOrCn or packageNumber only)
    const code = (this.hubLoadingForm.get('scanInput')?.value || '').trim();
    if (!code) return;
    const idx = this.eligibleJobs.findIndex(c => {
      const ghuOrCn = c.ghuOrCn ? c.ghuOrCn.toLowerCase() : '';
      const packageNumber = c.packageNumber ? c.packageNumber.toLowerCase() : '';
      const searchCode = code.toLowerCase();
      return ghuOrCn === searchCode || packageNumber === searchCode;
    });
    if (idx === -1) {
      alert('bookingJob not found or already scanned.');
      this.hubLoadingForm.get('scanInput')?.setValue('');
      return;
    }
    // Before moving to scanned, call scanEligibleList API
    const consignment = this.eligibleJobs[idx];
    const payload = { docNumber: consignment.docNumber, packageNumber: consignment.packageNumber };
    this.hubService.scanEligibleList(payload).subscribe({
      next: (res: any) => {
        // On success, move to scanned (preserve previous scanned)
        this.plannedJobs = [...this.plannedJobs, consignment];
        this.eligibleJobs.splice(idx, 1);
        this.filteredEligibleJobs = [...this.eligibleJobs];
        this.selectedJobs = [];
        this.hubLoadingForm.get('scanInput')?.setValue('');
      },
      error: (err: any) => {
        alert('Scan failed: ' + (err?.error?.message || 'Unknown error'));
      }
    });
  }

  cancelScanActionDialog() {
    this.showScanActionDialog = false;
    this.scanActionConsignment = null;
  }

  onScanFromScanDialog() {
    if (!this.scanActionConsignment) return;
    const idx = this.eligibleJobs.findIndex(c => c.packageNumber === this.scanActionConsignment!.packageNumber);
    if (idx !== -1) {
      const consignment = this.eligibleJobs.splice(idx, 1)[0];
      this.plannedJobs.push({ ...consignment, damaged: false });
      this.filteredEligibleJobs = this.eligibleJobs.filter(c => this.filterConsignment(c));
    }
    this.cancelScanActionDialog();
  }

  onMarkDamageFromScan() {
    if (!this.scanActionConsignment) return;
    this.editingConsignment = this.scanActionConsignment;
    this.damageTypeInput = '';
    this.damageRemarkInput = '';
    this.damagePhotoFile = null;
    this.damagePhotoUrl = null;
    this.previousDamages = this.editingConsignment.previousDamages || [];
    this.showDamageDialog = true;
    this.showScanActionDialog = false;
    this.scanActionConsignment = null;
  }

  onScanSelected(rows: bookingJob[] | bookingJob) {
    let toScan: bookingJob[] = [];
    if (Array.isArray(rows)) {
      toScan = rows;
    } else if (rows) {
      toScan = [rows];
    }
    toScan.forEach(row => {
      const idx = this.eligibleJobs.findIndex(c => c.packageNumber === row.packageNumber);
      if (idx !== -1) {
        const consignment = this.eligibleJobs.splice(idx, 1)[0];
        this.plannedJobs.push({ ...consignment, damaged: false, selected: false });
      }
    });
    this.filteredEligibleJobs = this.eligibleJobs.filter(c => this.filterConsignment(c));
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
      const idx = this.plannedJobs.findIndex(c => c.packageNumber === row.packageNumber);
      if (idx !== -1) {
        const consignment = this.plannedJobs.splice(idx, 1)[0];
      }
    });
    this.eligibleJobs = [...this.eligibleJobs, ...toUndo];
    this.filteredEligibleJobs = this.eligibleJobs.filter(c => this.filterConsignment(c));
    this.selectedPlannedJobs = [];
  }

  onMarkDamageSelected(rows: bookingJob[] | bookingJob) {
    // Only allow if exactly one selected
    let row: bookingJob | null = null;
    if (Array.isArray(rows)) {
      if (rows.length !== 1) return;
      row = rows[0];
    } else {
      row = rows;
    }
    if (!row) return;
    this.editingConsignment = row;
    this.damageTypeInput = '';
    this.damageRemarkInput = '';
    this.damagePhotoFile = null;
    this.damagePhotoUrl = null;
    let damages = row.previousDamages || [];
    damages = damages.map(d => ({
      ...d,
      location: Object.prototype.hasOwnProperty.call(d, 'location') ? (d as any).location : '-'
    }));
    this.previousDamages = damages;
    this.showDamageDialog = true;
  }

  onDamagePhotoUpload(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.damagePhotoFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.damagePhotoUrl = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }
  // Auto-calc total weight and volume from scanned consignments
  compareConsignments(a: any, b: any): boolean {
    if (!a || !b) return false;
    return (a.packageNumber || a.ghuOrCn) === (b.packageNumber || b.ghuOrCn);
  }

  saveDamageRemark() {
    if (this.editingConsignment) {
      // Save to previous damages
      const newDamage = {
        type: this.damageTypeInput,
        remarks: this.damageRemarkInput,
        photoUrl: this.damagePhotoUrl || ''
      };
      if (!this.editingConsignment.previousDamages) {
        this.editingConsignment.previousDamages = [];
      }
      this.editingConsignment.previousDamages.push(newDamage);
      // Set current damage info
      this.editingConsignment.damaged = true;
      this.editingConsignment.damageType = this.damageTypeInput;
      this.editingConsignment.damageRemarks = this.damageRemarkInput;
      this.editingConsignment.damagePhotoUrl = this.damagePhotoUrl || '';
      // Only update in plannedJobs (do not move)
      const idx = this.plannedJobs.findIndex(c => c.packageNumber === this.editingConsignment!.packageNumber);
      if (idx !== -1) {
        this.plannedJobs[idx] = { ...this.plannedJobs[idx], ...this.editingConsignment };
      }
      this.showDamageDialog = false;
      this.editingConsignment = null;
      this.damageRemarkInput = '';
      this.damageTypeInput = '';
      this.damagePhotoFile = null;
      this.damagePhotoUrl = null;
    }
  }

  cancelDamageDialog() {
    this.showDamageDialog = false;
    this.editingConsignment = null;
    this.damageRemarkInput = '';
    this.damageTypeInput = '';
    this.damagePhotoFile = null;
    this.damagePhotoUrl = null;
  }
  // Called when Mark Damage is clicked for the latest scanned consignment
  onMarkDamageLatest() {
    if (this.latestScannedConsignment) {
      this.showDamageDialogForConsignment(this.latestScannedConsignment);
    }
  }

  onSearchChange() {
    this.filteredEligibleJobs = this.eligibleJobs.filter(c => this.filterConsignment(c));
    this.selectedJobs = [];
  }

  filterConsignment(c: bookingJob): boolean {
    const ghuOrCn = this.search.ghuOrCn.trim().toLowerCase();
    const packageNumber = this.search.packageNumber.trim().toLowerCase();
    const destination = this.search.destination.trim().toLowerCase();
    return (
      (!ghuOrCn || c.ghuOrCn.toLowerCase().includes(ghuOrCn)) &&
      (!packageNumber || c.packageNumber.toLowerCase().includes(packageNumber)) &&
      (!destination || c.destination.toLowerCase().includes(destination))
    );
  }

  onSelectAll() {
    // Move all eligible consignments to scanned
    while (this.eligibleJobs.length > 0) {
      const consignment = this.eligibleJobs.shift();
      if (consignment !== undefined) {
        this.plannedJobs.push({
          packageType: consignment.packageType,
          ghuOrCn: consignment.ghuOrCn,
          packageNumber: consignment.packageNumber,
          docNumber: consignment.docNumber,
          packageCount: consignment.packageCount,
          totalWeight: consignment.totalWeight,
          totalVolume: consignment.totalVolume,
          destination: consignment.destination,
          damaged: false,
          damageRemarks: ''
        });
      }
    }
  }
  
  onScanInputChange(value: any) {
    const code = (value || '').trim();
    if (!code) {
      this.latestScannedConsignment = null;
      return;
    }
    // Find in eligibleJobs by ghuOrCn or packageNumber only
    const idx = this.eligibleJobs.findIndex((c: bookingJob) => {
      const ghuOrCn = c.ghuOrCn ? c.ghuOrCn.toLowerCase() : '';
      const packageNumber = c.packageNumber ? c.packageNumber.toLowerCase() : '';
      const searchCode = code.toLowerCase();
      return ghuOrCn === searchCode || packageNumber === searchCode;
    });
    if (idx !== -1) {
      const consignment = this.eligibleJobs[idx];
      const payload = { docNumber: consignment.docNumber, packageNumber: consignment.packageNumber };
      this.hubService.scanEligibleList(payload).subscribe({
        next: (res: any) => {
          // On success, move to scanned (preserve previous scanned)
          this.plannedJobs = [...this.plannedJobs, consignment];
          this.eligibleJobs.splice(idx, 1);
          this.filteredEligibleJobs = [...this.eligibleJobs];
          this.selectedJobs = [];
          this.latestScannedConsignment = consignment;
        },
        error: (err: any) => {
          alert('Scan failed: ' + (err?.error?.message || 'Unknown error'));
        }
      });
    }
  }

  onFormSubmit() {
    // Save logic here
    alert('Hub Loading saved!');
  }


}
