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

  // Check if handler is duplicate (excluding current index)
  private isHandlerDuplicate(handlerId: any, currentIndex: number): boolean {
    if (!handlerId) return false;
    
    return this.handlers.controls.some((control, index) => {
      if (index === currentIndex) return false; // Skip current row
      return control.get('handlerId')?.value === handlerId;
    });
  }

  // Check if equipment is duplicate (excluding current index)
  private isEquipmentDuplicate(equipmentId: any, currentIndex: number): boolean {
    if (!equipmentId) return false;
    
    return this.equipments.controls.some((control, index) => {
      if (index === currentIndex) return false; // Skip current row
      return control.get('equipmentId')?.value === equipmentId;
    });
  }

  // Check if last handler row is properly filled
  private isLastHandlerRowValid(): boolean {
    if (this.handlers.length === 0) return true;
    
    const lastHandlerGroup = this.handlers.at(this.handlers.length - 1) as FormGroup;
    
    // Check if all required fields are filled and valid
    const handlerId = lastHandlerGroup.get('handlerId')?.value;
    const employeeCode = lastHandlerGroup.get('employeeCode')?.value;
    const contact = lastHandlerGroup.get('contact')?.value;
    
    // All three fields must be filled and the form group must be valid
    return !!(handlerId && employeeCode && contact && lastHandlerGroup.valid);
  }

  // Check if last equipment row is properly filled
  private isLastEquipmentRowValid(): boolean {
    if (this.equipments.length === 0) return true;
    
    const lastEquipmentGroup = this.equipments.at(this.equipments.length - 1) as FormGroup;
    
    // Check if all required fields are filled and valid
    const equipmentId = lastEquipmentGroup.get('equipmentId')?.value;
    const equipmentCode = lastEquipmentGroup.get('equipmentCode')?.value;
    const quantity = lastEquipmentGroup.get('quantity')?.value;
    
    // All three fields must be filled and the form group must be valid
    return !!(equipmentId && equipmentCode && quantity && lastEquipmentGroup.valid);
  }

  onHandlerChange(event: any, index: number): void {
    const handlerGroup = this.handlers.at(index) as FormGroup;
    const selectedHandlerId = event?.value;

    // Check if this handler is already selected in another row
    if (this.isHandlerDuplicate(selectedHandlerId, index)) {
      this.utilityService.openSnackBar('This handler has already been added. Please select a different handler.');
      
      // Clear all three fields
      handlerGroup.patchValue({
        handlerId: '',
        employeeCode: '',
        contact: ''
      });
      return;
    }

    // If not duplicate, clear dependent fields first
    handlerGroup.patchValue({
      employeeCode: '',
      contact: ''
    });

    // Then populate with selected handler data
    const selectedHandler = this.handlerOptions.find(option => option.value === selectedHandlerId);
    if (selectedHandler && selectedHandler.data) {
      handlerGroup.patchValue({
        employeeCode: selectedHandler.data.employeeCode || '',
        contact: selectedHandler.data.phoneNumber || ''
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
    const equipmentGroup = this.equipments.at(index) as FormGroup;
    const selectedEquipmentId = event?.value;

    // Check if this equipment is already selected in another row
    if (this.isEquipmentDuplicate(selectedEquipmentId, index)) {
      this.utilityService.openSnackBar('This equipment has already been added. Please select a different equipment.');
      
      // Clear all three fields
      equipmentGroup.patchValue({
        equipmentId: '',
        equipmentCode: '',
        quantity: ''
      });
      return;
    }

    // If not duplicate, clear dependent fields first
    equipmentGroup.patchValue({
      equipmentCode: '',
      quantity: ''
    });

    // Then populate with selected equipment data
    const selectedEquipment = this.equipmentOptions.find(option => option.value === selectedEquipmentId);
    if (selectedEquipment && selectedEquipment.data) {
      equipmentGroup.patchValue({
        equipmentId: selectedEquipment.data.id || '',
        equipmentCode: selectedEquipment.data.code || '',
        quantity: 1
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

  // Check for duplicate handlers (for final validation)
  private hasDuplicateHandlers(): boolean {
    const handlerIds = this.handlers.controls
      .map(control => control.get('handlerId')?.value)
      .filter(id => id); // Filter out empty values
    
    const uniqueHandlerIds = new Set(handlerIds);
    return handlerIds.length !== uniqueHandlerIds.size;
  }

  // Check for duplicate equipment (for final validation)
  private hasDuplicateEquipment(): boolean {
    const equipmentIds = this.equipments.controls
      .map(control => control.get('equipmentId')?.value)
      .filter(id => id); // Filter out empty values
    
    const uniqueEquipmentIds = new Set(equipmentIds);
    return equipmentIds.length !== uniqueEquipmentIds.size;
  }

  // Handler Form Array Methods
  addHandler(): void {
    // Check if last row is properly filled before adding new row
    if (!this.isLastHandlerRowValid()) {
      this.utilityService.openSnackBar('Please complete the current handler row before adding a new one.');
      
      // Mark all fields in the last row as touched to show validation errors
      if (this.handlers.length > 0) {
        const lastHandlerGroup = this.handlers.at(this.handlers.length - 1) as FormGroup;
        Object.keys(lastHandlerGroup.controls).forEach(key => {
          lastHandlerGroup.get(key)?.markAsTouched();
        });
      }
      return;
    }

    const handlerGroup = this.fb.group({
      handlerId: ['', Validators.required],
      employeeCode: ['', Validators.required],
      contact: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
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
    // Check if last row is properly filled before adding new row
    if (!this.isLastEquipmentRowValid()) {
      this.utilityService.openSnackBar('Please complete the current equipment row before adding a new one.');
      
      // Mark all fields in the last row as touched to show validation errors
      if (this.equipments.length > 0) {
        const lastEquipmentGroup = this.equipments.at(this.equipments.length - 1) as FormGroup;
        Object.keys(lastEquipmentGroup.controls).forEach(key => {
          lastEquipmentGroup.get(key)?.markAsTouched();
        });
      }
      return;
    }

    const equipmentGroup = this.fb.group({
      equipmentId: ['', Validators.required],
      equipmentCode: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
    });
    this.equipments.push(equipmentGroup);
  }

  removeEquipment(index: number): void {
    if (this.equipments.length > 0) {
      this.equipments.removeAt(index);
    }
  }

  // Vendor Form Array Methods
  removeVendor(index: number): void {
    if (this.vendors.length > 0) {
      this.vendors.removeAt(index);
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
      ownershipType: [''],
      vehicleId: [''],
      driverId: [''],
      settlementId: [''],
      handlers: this.fb.array([]),
      equipments: this.fb.array([]),
      vendors: this.fb.array([])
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

  get vendors(): FormArray {
    return this.resourceAllocationForm.get('vendors') as FormArray;
  }

  getFormErrors(form: FormGroup): { [key: string]: any } {
    const errors: { [key: string]: any } = {};

    Object.keys(form.controls).forEach(field => {
      const control = form.get(field);

      // Fallback: handle nested FormGroup recursively
      if (control instanceof FormGroup) {
        const nestedErrors = this.getFormErrors(control);
        if (Object.keys(nestedErrors).length > 0) {
          errors[field] = nestedErrors;
        }
      } else if (control && control.invalid && (control.dirty || control.touched)) {
        errors[field] = control.errors; // e.g. { required: true, minlength: {...} }
      }
    });

    return errors;
  }

  private loadAllVendors(): void {
    // Clear existing vendors
    while (this.vendors.length > 0) {
      this.vendors.removeAt(0);
    }

    const endpoint = environment.baseUrl + VENDOR_ENDPOINTS.GET_ALL;
    const selectedBranchId = localStorage.getItem('selectBranchId');
    const payload: any = {
      page: 1,
      limit: 1000, // Get all vendors
      sortBy: 'nameCode',
      sortOrder: 'asc',
      include: {
        vendorBranches: { select: { branchId: true } }
      },
      filters: {
        vendorBranches: {
          some: { branchId: { equals: selectedBranchId }}
        },
        vendorTypes: {
          some: { type: { codeValue: "Market Vehicle" } }
        }
      },
    };
    
    this.commonFunctionService.postApi(endpoint, payload)
      .subscribe((response: any) => {
        const vendors = response?.data?.data || [];
        
        // Add all vendors to the FormArray
        vendors.forEach((vendor: any) => {
          const vendorGroup = this.fb.group({
            vendorId: [vendor.id],
            vendorName: [vendor.nameCode || 'N/A'],
            vendorAddress: [vendor.address2 ? (vendor.address1+', '+ vendor.address2) : vendor.address1 || 'N/A'],
            vendorCode: [vendor.code || 'N/A'],
            contactPersonName: [vendor.contactPerson || 'N/A'],
            askingPrice: [vendor.askingPrice || 'N/A'],
            contactPersonPhone: [vendor.mobile || 'N/A'],
            contactPersonEmail: [vendor.email || 'N/A'],
            remarks: [''],
          });
          this.vendors.push(vendorGroup);
        });
      }, (error: any) => {
        console.error('Error loading vendors', error);
        this.utilityService.openSnackBar('Error loading vendors. Please try again.');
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
    
    // Clear vendors array
    while (this.vendors.length > 0) {
      this.vendors.removeAt(0);
    }
    
    if (this.ownershipType === 'Own') {
      this.loadVehicle();
    }
    
    if (this.ownershipType === 'Market') {
      // Load all vendors automatically
      this.loadAllVendors();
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
      const errors = this.getFormErrors(this.resourceAllocationForm);
      console.log('Fields with errors:', errors);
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

    // Check for duplicate handlers (final validation)
    if (this.hasDuplicateHandlers()) {
      this.utilityService.openSnackBar('Duplicate handlers are not allowed. Please remove duplicate entries.');
      return false;
    }

    // Check for duplicate equipment (final validation)
    if (this.hasDuplicateEquipment()) {
      this.utilityService.openSnackBar('Duplicate equipment is not allowed. Please remove duplicate entries.');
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
      tripsheetId: formValue.settlementId,
      employees: formValue.handlers.map((handler: any) => ({
        id: handler.handlerId,
        contact: handler.contact,
      })),
      equipment: formValue.equipments.map((equipment: any) => ({
        id: equipment.equipmentId,
        quantity: equipment.quantity,
      }))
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

    if(!payload.tripId || !payload.tripsheetId || !payload.employees || !payload.equipment){
      this.utilityService.openSnackBar('Please fill all mandatory fields.');
      return;
    }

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
      const errors = this.getFormErrors(this.resourceAllocationForm);
      console.log('Fields with errors:', errors);
      this.utilityService.openSnackBar('Please fill all required fields correctly.');
      return false;
    }
      

    // Check if at least one vendor is present
    if (this.vendors.length === 0) {
      this.utilityService.openSnackBar('No vendors available for bidding. Please check vendor configuration.');
      return false;
    }

    return true;
  }

  prepareBiddingPayload(): any {
    const formValue = this.resourceAllocationForm.value;
    const suppliers = formValue.vendors.map((vendor: any) => ({
        ...vendor
      }));
    const payload = {
      tripId: this.selectedTrip?.id,
      employees: formValue.handlers.map((handler: any) => ({
        id: handler.handlerId,
        contact: handler.contact,
      })),
      equipment: formValue.equipments.map((equipment: any) => ({
        id: equipment.equipmentId,
        quantity: equipment.quantity,
      })),
      supplier: suppliers
    };
    return payload;
  }

  submitForVendorAllocation(): void {    
    // Validate form
    if (!this.validatebiddingForm()) {
      return;
    }

    // Prepare payload
    const payload = this.prepareBiddingPayload();

    if(!payload.tripId || !payload.employees.length || !payload.equipment.length || !payload.supplier.length){
      this.utilityService.openSnackBar('Please fill all mandatory fields.');
      return;
    }

    console.log('bidding Payload:', payload);

    // Call API using service
    this.orgService.allocateResources(payload).subscribe({
      next: (response: any) => {
        console.log('Resource allocation response:', response);
        this.utilityService.openSnackBar('Requested for Bidding successfully!');
        this.closeAllocateResourceDialog();
        this.getData(this.lastPayload); // Refresh the grid
      },
      error: (error: any) => {
        console.error('Error in bidding request:', error);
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
    while (this.vendors.length > 0) {
      this.vendors.removeAt(0);
    }
  }
}