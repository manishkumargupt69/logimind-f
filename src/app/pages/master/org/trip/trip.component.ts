import { Component, ViewEncapsulation, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormGroup, FormArray, Validators, FormControl, FormBuilder } from '@angular/forms';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { OrgService } from '../org.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { filter, Subject } from 'rxjs';
import {primeNgModules} from "@/importPrimeNg";
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { environment } from '../../../../../environment/environment';
import { 
  QUICK_CODE_ENDPOINTS,
  DRIVER_MASTER_ENDPOINTS,
  EQUIPMENT_ENDPOINTS,
  EMPLOYEE_ENDPOINTS,
  TRIPSHEET_ENDPOINTS,
  VENDOR_ENDPOINTS
} from '../../../../apiEndPoint';

@Component({
  selector: 'app-trip',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule, primeNgModules],
  templateUrl: './trip.component.html',
  styleUrl: './trip.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class TripComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private orgService = inject(OrgService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonFunctionService = inject(CommonFunctionService);

  constructor(private fb: FormBuilder) { }

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showAllocateResource = false;
  selectedTrip: any = {};
  resourceAllocationForm!: FormGroup;

  ownershipOptions: any[] = [];
  driverOptions: any[] = [];
  vehicleOptions: any[] = [];
  vendorOptions: any[] = [];
  ownershipType: string = '';
  handlerOptions: any[] = [];
  equipmentOptions: any[] = [];

  moduleName = '';
  componentName = '';
  openResourceAllocationDialog = false;

  columnDefs = [];
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.orgService.getTrip(finalPayload);
  };

  ngOnInit(): void {
    // Get module/component name from query params or session storage
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });

    this.getData(this.lastPayload);
    this.setToolbarPermissions();
  }

  onHandlerChange(event: any, index: number): void {
    console.log('Handler changed:', event, 'at index:', index);
    const selectedHandler = this.handlerOptions.find(option => option.value === event?.value);
    if (selectedHandler && selectedHandler.data) {
      const handlerGroup = this.handlers.at(index) as FormGroup;
      handlerGroup.patchValue({
        employeeId: selectedHandler.data.employeeId || '',
        contact: selectedHandler.data.mobileNumber || '',
        specialization: selectedHandler.data.specialization || 'General'
      });
    }
  }

  onHandlerFilter(event: any): void {
    this.loadHandler(event?.filter ?? '');
  }
    
  private loadHandler(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + EMPLOYEE_ENDPOINTS.GET_ALL;
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'fullName',
      sortOrder: 'asc',
    };
    
    if (searchTerm && searchTerm?.length < 2) {
      return;
    }
    
    if (searchTerm) {
      payload.filters = { ...payload.filters, fullName: { contains: searchTerm } };
    }
    
    this.commonFunctionService.searchDropdown(endpoint, payload)
      .subscribe((response: any) => {
        this.handlerOptions = (response?.data?.data || []).map((item: any) => ({
          label: item.fullName,
          value: item.id,
          data: item
        }));
      }, (error: any) => {
        console.error('Error loading handlers', error);
        this.handlerOptions = [];
      });
  }

  onEquipmentChange(event: any, index: number): void {
    console.log('Equipment changed:', event, 'at index:', index);
    const selectedEquipment = this.equipmentOptions.find(option => option.value === event?.value);
    if (selectedEquipment && selectedEquipment.data) {
      const equipmentGroup = this.equipments.at(index) as FormGroup;
      equipmentGroup.patchValue({
        equipmentId: selectedEquipment.data.equipmentId || '',
        type: selectedEquipment.data.equipmentType || '',
        condition: selectedEquipment.data.condition || 'Good'
      });
    }
  }

  onEquipmentFilter(event: any): void {
    this.loadEquipment(event?.filter ?? '');
  }
    
  private loadEquipment(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + EQUIPMENT_ENDPOINTS.GET_ALL;
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'nameCode',
      sortOrder: 'asc',
    };
    
    if (searchTerm && searchTerm?.length < 2) {
      return;
    }
    
    if (searchTerm) {
      payload.filters = { ...payload.filters, nameCode: { contains: searchTerm } };
    }
    
    this.commonFunctionService.searchDropdown(endpoint, payload)
      .subscribe((response: any) => {
        this.equipmentOptions = (response?.data?.data || []).map((item: any) => ({
          label: item.nameCode,
          value: item.id,
          data: item
        }));
      }, (error: any) => {
        console.error('Error loading Equipment:', error);
        this.equipmentOptions = [];
      });
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
    this.showAllocateResource = permissions.includes('write');
  }

  getData(payload: any) {
    this.orgService.getTrip(this.buildPayload()).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: (err) => {
        console.error('Error fetching trip data:', err);
        this.utilityService.openSnackBar('Error fetching trip data.');
      }
    });
  }

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...extra,
      include: {
        vehicleType: true,
        status: true,
        driver: true,
        vehicle: true,
        cnTrackings: true,
        hubLoadings: true,
        hubReceivings: true
      }
    };
  }

  viewData(row: any) {
    if (!row) {
      this.orgService.getTrip(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/org/trip/trip-form'], {
      info: {
        master: 'trip',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }

  async addData() {
    this.router.navigate(['/master/org/trip/trip-form'], {
      info: {
        master: 'trip',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/org/trip/trip-form'], {
      info: {
        master: 'trip',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(item: string | any | any[]) {
    const idArray = Array.isArray(item)
      ? item.map((row: any) => row.id || row).filter((id: any) => !!id)
      : typeof item === 'string'
        ? [item]
        : item && typeof item === 'object' && item.id
          ? [item.id]
          : [];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one row to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} trip(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.orgService.deleteTrip(idArray).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Trip(s) deleted successfully');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            console.error('Delete API error:', err);
            this.utilityService.openSnackBar('Error deleting trip(s).');
          }
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // Handler Form Array Methods
  addHandler(): void {
    const handlerGroup = this.fb.group({
      handlerName: ['', Validators.required],
      handlerId: [''],
      employeeId: ['', Validators.required],
      contact: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      specialization: ['General', Validators.required]
    });
    this.handlers.push(handlerGroup);
  }

  removeHandler(index: number): void {
    if (this.handlers.length > 0) {
      this.handlers.removeAt(index);
    }
  }

  // Equipment Form Array Methods
  addEquipment(): void {
    const equipmentGroup = this.fb.group({
      equipmentName: ['', Validators.required],
      equipmentMasterId: [''],
      equipmentId: ['', Validators.required],
      type: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      condition: ['Good', Validators.required]
    });
    this.equipments.push(equipmentGroup);
  }

  removeEquipment(index: number): void {
    if (this.equipments.length > 0) {
      this.equipments.removeAt(index);
    }
  }

  openAllocateResourceDialog(row: any): void {
    console.log('Opening Resource Allocation Dialog for row:', row);
    this.selectedTrip = row;
    this.initResourceAllocation();
  }

  initResourceAllocation(): void {
    console.log('Initializing Resource Allocation');
    this.resourceAllocationForm = this.fb.group({
      ownershipType: ['', [Validators.required]],
      vehicleId: ['', [Validators.required]],
      driverId: ['', [Validators.required]],
      settlementId: [''],
      vendorsId: [''],
      handlers: this.fb.array([]),
      equipments: this.fb.array([])
    });
    
    this.loadownershipType();
    this.loadHandler();
    this.loadEquipment();
    this.openResourceAllocationDialog = true;
  }

  get handlers(): FormArray {
    return this.resourceAllocationForm.get('handlers') as FormArray;
  }

  get equipments(): FormArray {
    return this.resourceAllocationForm.get('equipments') as FormArray;
  }

  onVendorChange(event: any): void {
    
  }

  onVendorFilter(event: any): void {
    this.loadVendor(event?.filter ?? '');
  }
    
  private loadVendor(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + VENDOR_ENDPOINTS.GET_ALL;
    const selectedBranchId = localStorage.getItem('selectBranchId');
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      // include:{
      //   vendorBranches: {branchId:true}
      // },
      // filters: {
      //   vendorBranches: {
      //     some: {branchId: {equals: selectedBranchId}}
      //   }
      // },
    };

    if (searchTerm && searchTerm?.length < 2) {
      return;
    }
    
    if (searchTerm) {
      payload.filters = { ...payload.filters, nameCode: { contains: searchTerm } };
    }
    
    this.commonFunctionService.postApi(endpoint, payload)
      .subscribe((response: any) => {
        this.vendorOptions = (response?.data?.data || []).map((item: any) => ({
          label: item?.nameCode,
          value: item?.id,
          data: item
        }));
      }, (error: any) => {
        console.error('Error loading Vendors', error);
        this.vendorOptions = [];
      });
  }

  onVehicleFilter(event: any): void {
    this.loadVehicle(event?.filter ?? '');
  }
    
  private loadVehicle(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + TRIPSHEET_ENDPOINTS.GET_ALL;
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'vehicle.vehicleNumber',
      sortOrder: 'asc',
      filters: {
        vehicle: {
          ownershipType: {
            codeValue: "Own"
          }
        },
        status: {
          codeValue: "Created"
        }
      },
      include: {
        "vehicle": {
          "select": {
            "vehicleNumber": true
          }
        },
        "driver": {
          "select": {
            "nameCode": true
          }
        },
        "status": {
          "select": {
            "codeValue": true
          }
        },
        "shipPoint": {
          "select": {
            "nameCode": true
          }
        }
      } 
    };

    if (searchTerm && searchTerm?.length < 2) {
      return;
    }
    
    if (searchTerm) {
      payload.filters = { ...payload.filters, vehicleNumber: { contains: searchTerm } };
    }
    
    this.commonFunctionService.searchDropdown(endpoint, payload)
      .subscribe((response: any) => {
        this.vehicleOptions = (response?.data?.data || []).map((item: any) => ({
          label: item?.vehicle?.vehicleNumber,
          value: item.vehicleId,
          data: item
        }));
      }, (error: any) => {
        console.error('Error loading vehicle types:', error);
        this.vehicleOptions = [];
      });
  }

  onVehicleChange(event: any): void {
    this.resourceAllocationForm.get('driverId')?.reset();
    const selectedSettlement = this.vehicleOptions.find(option => option.value === event?.value)?.data;
    
    if (selectedSettlement) {
      this.driverOptions = [{
        label: selectedSettlement?.driver?.nameCode,
        value: selectedSettlement?.driverId
      }];
      this.resourceAllocationForm.controls['driverId']?.setValue(selectedSettlement?.driverId);
      this.resourceAllocationForm.controls['settlementId']?.setValue(selectedSettlement?.id);
    }
  }

  onDriverFilter(event: any): void {
    this.loadDriver(event?.filter ?? '');
  }
    
  private loadDriver(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + DRIVER_MASTER_ENDPOINTS.GET_ALL;
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'nameCode',
      sortOrder: 'asc',
    };
    
    if (searchTerm && searchTerm?.length < 2) {
      return;
    }
    
    if (searchTerm) {
      payload.filters = { ...payload.filters, nameCode: { contains: searchTerm } };
    }
    
    this.commonFunctionService.searchDropdown(endpoint, payload)
      .subscribe((response: any) => {
        this.driverOptions = (response?.data?.data || []).map((item: any) => ({
          label: item.nameCode,
          value: item.id,
          data: item
        }));
      }, (error: any) => {
        console.error('Error loading drivers:', error);
        this.driverOptions = [];
      });
  }

  onOwnershipTypeFilter(event: any): void {
    this.loadownershipType(event?.filter ?? '');
  }
    
  private loadownershipType(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + QUICK_CODE_ENDPOINTS.GET_ALL;
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'codeValue',
      sortOrder: 'asc',
      filters: { codeType: "OwnershipType" }
    };
    
    if (searchTerm && searchTerm?.length < 2) {
      return;
    }
    
    if (searchTerm) {
      payload.filters = { ...payload.filters, codeValue: { contains: searchTerm } };
    }
    
    this.commonFunctionService.searchDropdown(endpoint, payload)
      .subscribe((response: any) => {
        this.ownershipOptions = (response?.data?.data || []).map((item: any) => ({
          label: item.codeValue,
          value: item.id,
          data: item
        }));
      }, (error: any) => {
        console.error('Error loading ownership types:', error);
        this.ownershipOptions = [];
      });
  }

  onOwnershipTypeChange(event: any): void {
    console.log('Ownership Type changed:', event);
    const selectedOption = this.ownershipOptions.find(option => option.value === event?.value);
    this.ownershipType = selectedOption?.label || '';
    
    this.resourceAllocationForm.get('vehicleId')?.reset();
    this.resourceAllocationForm.get('driverId')?.reset();
    this.resourceAllocationForm.get('vendorsId')?.reset();
    
    if (this.ownershipType === 'Own') {
      this.loadVehicle();
    }
    if (this.ownershipType === 'Leased') {
      this.loadVendor();
    }
  
  }

  validateResourceAllocation(): boolean {
    // Mark all fields as touched to show validation errors
    Object.keys(this.resourceAllocationForm.controls).forEach(key => {
      this.resourceAllocationForm.get(key)?.markAsTouched();
    });

    // Validate handlers array
    this.handlers.controls.forEach((control) => {
      Object.keys((control as FormGroup).controls).forEach(key => {
        control.get(key)?.markAsTouched();
      });
    });

    // Validate equipments array
    this.equipments.controls.forEach((control) => {
      Object.keys((control as FormGroup).controls).forEach(key => {
        control.get(key)?.markAsTouched();
      });
    });

    // Check if form is valid
    if (this.resourceAllocationForm.invalid) {
      this.utilityService.openSnackBar('Please fill all required fields correctly.');
      return false;
    }

    // Check if at least one handler is added
    if (this.handlers.length === 0) {
      this.utilityService.openSnackBar('Please add at least one handler.');
      return false;
    }

    // Check if at least one equipment is added
    if (this.equipments.length === 0) {
      this.utilityService.openSnackBar('Please add at least one equipment.');
      return false;
    }

    if(!this.resourceAllocationForm?.value?.settlementId){
      this.utilityService.openSnackBar('Please select a settlement.');
      return false;
    }

    return true;
  }

  prepareAllocationPayload(): any {
    const formValue = this.resourceAllocationForm.value;
    
    const payload = {
      tripId: this.selectedTrip?.id,
      tripNumber: this.selectedTrip?.tripNumber,
      ownershipTypeId: formValue.ownershipType,
      vehicleId: formValue.vehicleId,
      driverId: formValue.driverId,
      settlmentId:formValue.settlementId,
      handlers: formValue.handlers.map((handler: any) => ({
        handlerId: handler.handlerName,
        employeeId: handler.employeeId,
        contact: handler.contact,
        specialization: handler.specialization
      })),
      equipments: formValue.equipments.map((equipment: any) => ({
        equipmentId: equipment.equipmentName,
        equipmentMasterId: equipment.equipmentId,
        type: equipment.type,
        quantity: equipment.quantity,
        condition: equipment.condition
      })),
      allocatedAt: new Date().toISOString()
    };

    return payload;
  }

  submitResourceAllocation(): void {
    console.log('Submitting Resource Allocation');
    
    // Validate form
    if (!this.validateResourceAllocation()) {
      return;
    }

    // Prepare payload
    const payload = this.prepareAllocationPayload();
    console.log('Allocation Payload:', payload);

    // Call API using service
    this.orgService.allocateResources(payload).subscribe({
      next: (response: any) => {
        console.log('Resource allocation response:', response);
        this.utilityService.openSnackBar('Resources allocated successfully!');
        this.closeAllocateResourceDialog();
        this.getData(this.lastPayload); // Refresh the grid
      },
      error: (error: any) => {
        console.error('Error allocating resources:', error);
        const errorMessage = error?.error?.message || 'Error allocating resources. Please try again.';
        this.utilityService.openSnackBar(errorMessage);
      }
    });
  }

  validatebiddingForm(): boolean {
    // Mark all fields as touched to show validation errors
    Object.keys(this.resourceAllocationForm.controls).forEach(key => {
      this.resourceAllocationForm.get(key)?.markAsTouched();
    });

    // Check if form is valid
    if (this.resourceAllocationForm.invalid) {
      this.utilityService.openSnackBar('Please fill all required fields correctly.');
      return false;
    }

    return true;
  }

  prepareBiddingPayload(): any {
    const formValue = this.resourceAllocationForm.value;
    
    const payload = {
      tripId: this.selectedTrip?.id,
      tripNumber: this.selectedTrip?.tripNumber,
      ownershipTypeId: formValue.ownershipType,
      vendorsId: formValue.vendorsId,
      source: this.selectedTrip?.source,
      destination: this.selectedTrip?.destination,
      vehicleType: this.selectedTrip?.vehicleType?.vehicleType,
      volume: this.selectedTrip?.volume,
      weight: this.selectedTrip?.vehicleType?.capacity,
      allocatedAt: new Date().toISOString()
    };
    return payload;
  }

  submitForVendorAllocation(): void {
    console.log('Submitting Resource Allocation');
    
    // Validate form
    if (!this.validatebiddingForm()) {
      return;
    }

    // Prepare payload
    const payload = this.prepareBiddingPayload();
    console.log('bidding Payload:', payload);

    // Call API using service
    this.orgService.biddingProcess(payload).subscribe({
      next: (response: any) => {
        console.log('Resource allocation response:', response);
        this.utilityService.openSnackBar('Requested for Bidding successfully!');
        this.closeAllocateResourceDialog();
        this.getData(this.lastPayload); // Refresh the grid
      },
      error: (error: any) => {
        console.error('Error allocating resources:', error);
        const errorMessage = error?.error?.message || 'Error bidding request. Please try again.';
        this.utilityService.openSnackBar(errorMessage);
      }
    });
  }

  closeAllocateResourceDialog(): void {
    this.openResourceAllocationDialog = false;
    this.selectedTrip = null;
    this.ownershipType = '';
    this.resourceAllocationForm.reset();
    
    // Clear form arrays
    while (this.handlers.length > 0) {
      this.handlers.removeAt(0);
    }
    while (this.equipments.length > 0) {
      this.equipments.removeAt(0);
    }
  }
}