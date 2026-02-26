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
  handlerOptions: any[] = [];
  equipmentOptions: any[] = [];
  locationOptions: any[] = [];

  // Separate ownership type trackers for each tab
  vehicleOwnershipType: string = '';
  handlerOwnershipType: string = '';
  equipmentOwnershipType: string = '';

  // Keep legacy alias for template compatibility
  get ownershipType(): string { return this.vehicleOwnershipType; }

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

  // ─── Location Helpers ────────────────────────────────────────────────────────

  /**
   * Builds the locationOptions from a selected trip's source, via, destination.
   * optionLabel = "source → destination", optionValue = the location string itself.
   */
  // private buildLocationOptions(trip: any): void {
  //   const locs: { label: string; value: string }[] = [];
  //   if (trip?.source) {
  //     locs.push({ label: trip.source, value: trip.source });
  //   }
  //   if (trip?.via) {
  //     locs.push({ label: trip.via, value: trip.via });
  //   }
  //   if (trip?.destination) {
  //     locs.push({ label: trip.destination, value: trip.destination });
  //   }
  //   // Deduplicate
  //   this.locationOptions = locs.filter(
  //     (loc, idx, arr) => arr.findIndex(l => l.value === loc.value) === idx
  //   );
  // }
    buildLocationOptions() {
    this.orgService.getTrip({})
      .subscribe((res: any) => { this.locationOptions = (res?.data?.data || []).map((item: any) => ({ label: `${item.source} , ${item.destination}`, value: `${item.source},${item.destination}` })); });
  }

  // ─── Duplicate Checks ────────────────────────────────────────────────────────

  private isHandlerDuplicate(handlerId: any, currentIndex: number): boolean {
    if (!handlerId) return false;
    return this.handlers.controls.some((control, index) => {
      if (index === currentIndex) return false;
      return control.get('handlerId')?.value === handlerId;
    });
  }

  private isEquipmentDuplicate(equipmentId: any, currentIndex: number): boolean {
    if (!equipmentId) return false;
    return this.equipments.controls.some((control, index) => {
      if (index === currentIndex) return false;
      return control.get('equipmentId')?.value === equipmentId;
    });
  }

  private isLastHandlerRowValid(): boolean {
    if (this.handlers.length === 0) return true;
    const lastGroup = this.handlers.at(this.handlers.length - 1) as FormGroup;

    if (this.handlerOwnershipType === 'Own') {
      const handlerId = lastGroup.get('handlerId')?.value;
      const employeeCode = lastGroup.get('employeeCode')?.value;
      const contact = lastGroup.get('contact')?.value;
      const timeFrom = lastGroup.get('timeFrom')?.value;
      const timeTo = lastGroup.get('timeTo')?.value;
      const location = lastGroup.get('location')?.value;
      return !!(handlerId && employeeCode && contact && timeFrom && timeTo && location && lastGroup.valid);
    } else {
      // Market
      const handlerCount = lastGroup.get('handlerCount')?.value;
      const timeFrom = lastGroup.get('timeFrom')?.value;
      const timeTo = lastGroup.get('timeTo')?.value;
      const location = lastGroup.get('location')?.value;
      return !!(handlerCount && timeFrom && timeTo && location && lastGroup.valid);
    }
  }

  private isLastEquipmentRowValid(): boolean {
    if (this.equipments.length === 0) return true;
    const lastGroup = this.equipments.at(this.equipments.length - 1) as FormGroup;

    if (this.equipmentOwnershipType === 'Own') {
      const equipmentId = lastGroup.get('equipmentId')?.value;
      const equipmentCode = lastGroup.get('equipmentCode')?.value;
      const quantity = lastGroup.get('quantity')?.value;
      const timeFrom = lastGroup.get('timeFrom')?.value;
      const timeTo = lastGroup.get('timeTo')?.value;
      const location = lastGroup.get('location')?.value;
      return !!(equipmentId && equipmentCode && quantity && timeFrom && timeTo && location && lastGroup.valid);
    } else {
      // Market
      const equipmentId = lastGroup.get('equipmentId')?.value;
      const equipmentCode = lastGroup.get('equipmentCode')?.value;
      const quantity = lastGroup.get('quantity')?.value;
      const timeFrom = lastGroup.get('timeFrom')?.value;
      const timeTo = lastGroup.get('timeTo')?.value;
      const location = lastGroup.get('location')?.value;
      return !!(equipmentId && equipmentCode && quantity && timeFrom && timeTo && location && lastGroup.valid);
    }
  }

  // ─── Handler Change ───────────────────────────────────────────────────────────

  onHandlerChange(event: any, index: number): void {
    const handlerGroup = this.handlers.at(index) as FormGroup;
    const selectedHandlerId = event?.value;

    if (this.isHandlerDuplicate(selectedHandlerId, index)) {
      this.utilityService.openSnackBar('This handler has already been added. Please select a different handler.');
      handlerGroup.patchValue({ handlerId: '', employeeCode: '', contact: '' });
      return;
    }

    handlerGroup.patchValue({ employeeCode: '', contact: '' });

    const selectedHandler = this.handlerOptions.find(option => option.value === selectedHandlerId);
    if (selectedHandler?.data) {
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
    const payload: any = { page: 1, sortBy: 'fullName', sortOrder: 'asc' };
    
    if (searchTerm && searchTerm?.length < 2) return;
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

  // ─── Equipment Change ─────────────────────────────────────────────────────────

  onEquipmentChange(event: any, index: number): void {
    const equipmentGroup = this.equipments.at(index) as FormGroup;
    const selectedEquipmentId = event?.value;

    if (this.isEquipmentDuplicate(selectedEquipmentId, index)) {
      this.utilityService.openSnackBar('This equipment has already been added. Please select a different equipment.');
      equipmentGroup.patchValue({ equipmentId: '', equipmentCode: '', quantity: '' });
      return;
    }

    equipmentGroup.patchValue({ equipmentCode: '', quantity: '' });

    const selectedEquipment = this.equipmentOptions.find(option => option.value === selectedEquipmentId);
    if (selectedEquipment?.data) {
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
    const payload: any = { page: 1, sortBy: 'nameCode', sortOrder: 'asc' };
    
    if (searchTerm && searchTerm?.length < 2) return;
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

  // ─── Table Payload ────────────────────────────────────────────────────────────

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
      info: { master: 'trip', initialValue: selected, returnUrl: this.router.url, viewOnly: true }
    });
  }

  async addData() {
    this.router.navigate(['/master/org/trip/trip-form'], {
      info: { master: 'trip', initialValue: {}, returnUrl: this.router.url }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/org/trip/trip-form'], {
      info: { master: 'trip', initialValue: selected, returnUrl: this.router.url }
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

  // ─── Duplicate Final Checks ───────────────────────────────────────────────────

  private hasDuplicateHandlers(): boolean {
    const handlerIds = this.handlers.controls
      .map(control => control.get('handlerId')?.value)
      .filter(id => id);
    return handlerIds.length !== new Set(handlerIds).size;
  }

  private hasDuplicateEquipment(): boolean {
    const equipmentIds = this.equipments.controls
      .map(control => control.get('equipmentId')?.value)
      .filter(id => id);
    return equipmentIds.length !== new Set(equipmentIds).size;
  }

  // ─── Handler Form Array ───────────────────────────────────────────────────────

  addHandler(): void {
    if (!this.handlerOwnershipType) {
      this.utilityService.openSnackBar('Please select an Ownership Type first.');
      return;
    }

    if (!this.isLastHandlerRowValid()) {
      this.utilityService.openSnackBar('Please complete the current handler row before adding a new one.');
      if (this.handlers.length > 0) {
        const lastGroup = this.handlers.at(this.handlers.length - 1) as FormGroup;
        Object.keys(lastGroup.controls).forEach(key => lastGroup.get(key)?.markAsTouched());
      }
      return;
    }

    if (this.handlerOwnershipType === 'Own') {
      const handlerGroup = this.fb.group({
        handlerId: ['', Validators.required],
        employeeCode: ['', Validators.required],
        contact: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
        timeFrom: [null, Validators.required],
        timeTo: [null, Validators.required],
        location: ['', Validators.required],
      });
      this.handlers.push(handlerGroup);
    } else {
      // Market
      const handlerGroup = this.fb.group({
        handlerCount: [null, [Validators.required, Validators.min(1)]],
        timeFrom: [null, Validators.required],
        timeTo: [null, Validators.required],
        location: ['', Validators.required],
      });
      this.handlers.push(handlerGroup);
    }
  }

  removeHandler(index: number): void {
    if (this.handlers.length > 0) this.handlers.removeAt(index);
  }

  // ─── Equipment Form Array ─────────────────────────────────────────────────────

  addEquipment(): void {
    if (!this.equipmentOwnershipType) {
      this.utilityService.openSnackBar('Please select an Ownership Type first.');
      return;
    }

    if (!this.isLastEquipmentRowValid()) {
      this.utilityService.openSnackBar('Please complete the current equipment row before adding a new one.');
      if (this.equipments.length > 0) {
        const lastGroup = this.equipments.at(this.equipments.length - 1) as FormGroup;
        Object.keys(lastGroup.controls).forEach(key => lastGroup.get(key)?.markAsTouched());
      }
      return;
    }

    if (this.equipmentOwnershipType === 'Own') {
      const equipmentGroup = this.fb.group({
        equipmentId: ['', Validators.required],
        equipmentCode: ['', Validators.required],
        quantity: [1, [Validators.required, Validators.min(1)]],
        timeFrom: [null, Validators.required],
        timeTo: [null, Validators.required],
        location: ['', Validators.required],
      });
      this.equipments.push(equipmentGroup);
    } else {
      // Market
      const equipmentGroup = this.fb.group({
        equipmentId: ['', Validators.required],
        equipmentCode: ['', Validators.required],
        quantity: [1, [Validators.required, Validators.min(1)]],
        timeFrom: [null, Validators.required],
        timeTo: [null, Validators.required],
        location: ['', Validators.required],
      });
      this.equipments.push(equipmentGroup);
    }
  }

  removeEquipment(index: number): void {
    if (this.equipments.length > 0) this.equipments.removeAt(index);
  }

  // ─── Vendor Form Array ────────────────────────────────────────────────────────

  removeVendor(index: number): void {
    if (this.vendors.length > 0) this.vendors.removeAt(index);
  }

  removeHandlerVendor(index: number): void {
    if (this.handlerVendors.length > 0) this.handlerVendors.removeAt(index);
  }

  removeEquipmentVendor(index: number): void {
    if (this.equipmentVendors.length > 0) this.equipmentVendors.removeAt(index);
  }

  // ─── Open Dialog ──────────────────────────────────────────────────────────────

  openAllocateResourceDialog(row: any): void {
    this.selectedTrip = row;
    this.initResourceAllocation();
  }

  initResourceAllocation(): void {
    this.resourceAllocationForm = this.fb.group({
      // Vehicle tab
      ownershipType: [''],
      vehicleId: [''],
      driverId: [''],
      settlementId: [''],
      vehicleAskingPrice: [null],
      vehicleRemarks: [''],
      vendors: this.fb.array([]),

      // Handler tab
      handlerOwnershipType: [''],
      handlerAskingPrice: [null],
      handlerRemarks: [''],
      handlers: this.fb.array([]),
      handlerVendors: this.fb.array([]),

      // Equipment tab
      equipmentOwnershipType: [''],
      equipmentAskingPrice: [null],
      equipmentRemarks: [''],
      equipments: this.fb.array([]),
      equipmentVendors: this.fb.array([]),
    });

    this.loadownershipType();
    this.loadHandler();
    this.loadEquipment();
    this.buildLocationOptions();
    this.openResourceAllocationDialog = true;
  }

  // ─── Form Array Getters ───────────────────────────────────────────────────────

  get handlers(): FormArray {
    return this.resourceAllocationForm.get('handlers') as FormArray;
  }

  get equipments(): FormArray {
    return this.resourceAllocationForm.get('equipments') as FormArray;
  }

  get vendors(): FormArray {
    return this.resourceAllocationForm.get('vendors') as FormArray;
  }

  get handlerVendors(): FormArray {
    return this.resourceAllocationForm.get('handlerVendors') as FormArray;
  }

  get equipmentVendors(): FormArray {
    return this.resourceAllocationForm.get('equipmentVendors') as FormArray;
  }

  // ─── Ownership Type Changes ───────────────────────────────────────────────────

  onOwnershipTypeChange(event: any): void {
    const selectedOption = this.ownershipOptions.find(option => option.value === event?.value);
    this.vehicleOwnershipType = selectedOption?.label || '';

    this.resourceAllocationForm.get('vehicleId')?.reset();
    this.resourceAllocationForm.get('driverId')?.reset();

    while (this.vendors.length > 0) this.vendors.removeAt(0);

    if (this.vehicleOwnershipType === 'Own') {
      this.loadVehicle();
    }
    if (this.vehicleOwnershipType === 'Market') {
      this.loadAllVendorsInto(this.vendors);
    }
  }

  onHandlerOwnershipTypeChange(event: any): void {
    const selectedOption = this.ownershipOptions.find(option => option.value === event?.value);
    this.handlerOwnershipType = selectedOption?.label || '';

    // Clear handler rows
    while (this.handlers.length > 0) this.handlers.removeAt(0);
    // Clear handler vendors
    while (this.handlerVendors.length > 0) this.handlerVendors.removeAt(0);

    if (this.handlerOwnershipType === 'Market') {
      this.loadAllVendorsInto(this.handlerVendors);
    }
  }

  onEquipmentOwnershipTypeChange(event: any): void {
    const selectedOption = this.ownershipOptions.find(option => option.value === event?.value);
    this.equipmentOwnershipType = selectedOption?.label || '';

    // Clear equipment rows
    while (this.equipments.length > 0) this.equipments.removeAt(0);
    // Clear equipment vendors
    while (this.equipmentVendors.length > 0) this.equipmentVendors.removeAt(0);

    if (this.equipmentOwnershipType === 'Market') {
      this.loadAllVendorsInto(this.equipmentVendors);
    }
  }

  // ─── Vendor Loading (shared) ──────────────────────────────────────────────────

  /**
   * Generic: loads all vendors and pushes into the given FormArray.
   */
  private loadAllVendorsInto(targetArray: FormArray): void {
    while (targetArray.length > 0) targetArray.removeAt(0);

    const endpoint = environment.baseUrl + VENDOR_ENDPOINTS.GET_ALL;
    const selectedBranchId = localStorage.getItem('selectBranchId');
    const payload: any = {
      page: 1,
      limit: 1000,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      include: {
        vendorBranches: { select: { branchId: true } }
      },
      filters: {
        vendorBranches: {
          some: { branchId: { equals: selectedBranchId } }
        },
        vendorTypes: {
          some: { type: { codeValue: "Market Vehicle" } }
        }
      },
    };
    
    this.commonFunctionService.postApi(endpoint, payload)
      .subscribe((response: any) => {
        const vendorsList = response?.data?.data || [];
        vendorsList.forEach((vendor: any) => {
          const vendorGroup = this.fb.group({
            vendorId: [vendor.id],
            vendorName: [vendor.nameCode || 'N/A'],
            vendorAddress: [vendor.address2 ? (vendor.address1 + ', ' + vendor.address2) : vendor.address1 || 'N/A'],
            vendorCode: [vendor.code || 'N/A'],
            contactPersonName: [vendor.contactPerson || 'N/A'],
            askingPrice: [vendor.askingPrice || null],
            contactPersonPhone: [vendor.mobile || 'N/A'],
            contactPersonEmail: [vendor.email || 'N/A'],
            remarks: [''],
          });
          targetArray.push(vendorGroup);
        });
      }, (error: any) => {
        console.error('Error loading vendors', error);
        this.utilityService.openSnackBar('Error loading vendors. Please try again.');
      });
  }

  /** Legacy alias used by vehicle tab */
  private loadAllVendors(): void {
    this.loadAllVendorsInto(this.vendors);
  }

  // ─── Vehicle / Driver Loading ─────────────────────────────────────────────────

  onVehicleFilter(event: any): void { this.loadVehicle(event?.filter ?? ''); }
    
  private loadVehicle(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + TRIPSHEET_ENDPOINTS.GET_ALL;
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'vehicle.vehicleNumber',
      sortOrder: 'asc',
      filters: {
        vehicle: { ownershipType: { codeValue: "Own" } },
        status: { codeValue: "Created" }
      },
      include: {
        "vehicle": { "select": { "vehicleNumber": true } },
        "driver": { "select": { "nameCode": true } },
        "status": { "select": { "codeValue": true } },
        "shipPoint": { "select": { "nameCode": true } }
      } 
    };

    if (searchTerm && searchTerm?.length < 2) return;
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

  onDriverFilter(event: any): void { this.loadDriver(event?.filter ?? ''); }
    
  private loadDriver(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + DRIVER_MASTER_ENDPOINTS.GET_ALL;
    const payload: any = { page: 1, limit: 25, sortBy: 'nameCode', sortOrder: 'asc' };
    
    if (searchTerm && searchTerm?.length < 2) return;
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

  onOwnershipTypeFilter(event: any): void { this.loadownershipType(event?.filter ?? ''); }
    
  private loadownershipType(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + QUICK_CODE_ENDPOINTS.GET_ALL;
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'codeValue',
      sortOrder: 'asc',
      filters: { codeType: "OwnershipType" }
    };
    
    if (searchTerm && searchTerm?.length < 2) return;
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

  // ─── Form Errors ──────────────────────────────────────────────────────────────

  getFormErrors(form: FormGroup): { [key: string]: any } {
    const errors: { [key: string]: any } = {};
    Object.keys(form.controls).forEach(field => {
      const control = form.get(field);
      if (control instanceof FormGroup) {
        const nestedErrors = this.getFormErrors(control);
        if (Object.keys(nestedErrors).length > 0) errors[field] = nestedErrors;
      } else if (control && control.invalid && (control.dirty || control.touched)) {
        errors[field] = control.errors;
      }
    });
    return errors;
  }

  // ─── ISO Date Helper ──────────────────────────────────────────────────────────

  private toISOString(dateValue: any): string {
    if (!dateValue) return '';
    if (dateValue instanceof Date) return dateValue.toISOString();
    return new Date(dateValue).toISOString();
  }

  // ─── Validation ───────────────────────────────────────────────────────────────

  validateResourceAllocation(): boolean {
    this.handlers.controls.forEach((control) => {
      Object.keys((control as FormGroup).controls).forEach(key => control.get(key)?.markAsTouched());
    });
    this.equipments.controls.forEach((control) => {
      Object.keys((control as FormGroup).controls).forEach(key => control.get(key)?.markAsTouched());
    });

    if (this.handlers.length === 0) {
      this.utilityService.openSnackBar('Please add at least one handler.');
      return false;
    }

    if (this.equipments.length === 0) {
      this.utilityService.openSnackBar('Please add at least one equipment.');
      return false;
    }

    if (this.handlerOwnershipType === 'Own' && this.hasDuplicateHandlers()) {
      this.utilityService.openSnackBar('Duplicate handlers are not allowed. Please remove duplicate entries.');
      return false;
    }

    if (this.equipmentOwnershipType === 'Own' && this.hasDuplicateEquipment()) {
      this.utilityService.openSnackBar('Duplicate equipment is not allowed. Please remove duplicate entries.');
      return false;
    }

    if (this.vehicleOwnershipType === 'Own' && !this.resourceAllocationForm?.value?.settlementId) {
      this.utilityService.openSnackBar('Please select a vehicle to auto-assign the settlement.');
      return false;
    }

    return true;
  }

  // ─── Payload Builders ─────────────────────────────────────────────────────────

  /**
   * Builds the handlers section of the payload based on ownershipType (OWN or MARKET).
   */
  private buildHandlersPayload(): any {
    const formValue = this.resourceAllocationForm.value;

    if (this.handlerOwnershipType === 'Own') {
      return {
        ownershipType: 'OWN',
        details: formValue.handlers.map((h: any) => ({
          id: h.handlerId,
          contact: h.contact,
          location: h.location,
          timeFrom: this.toISOString(h.timeFrom),
          timeTo: this.toISOString(h.timeTo),
        }))
      };
    } else {
      // Market
      return {
        ownershipType: 'MARKET',
        askingPrice: formValue.handlerAskingPrice || 0,
        remarks: formValue.handlerRemarks || '',
        details: formValue.handlers.map((h: any) => ({
          handlerCount: h.handlerCount,
          location: h.location,
          timeFrom: this.toISOString(h.timeFrom),
          timeTo: this.toISOString(h.timeTo),
        })),
        suppliers: formValue.handlerVendors.map((v: any) => ({
          vendorId: v.vendorId,
          vendorCode: v.vendorCode,
          vendorName: v.vendorName,
          vendorAddress: v.vendorAddress,
          bidSupplierName: v.contactPersonName,
          bidSupplierEmail: v.contactPersonEmail,
          bidSupplierPhone: v.contactPersonPhone,
        }))
      };
    }
  }

  /**
   * Builds the equipments section of the payload based on ownershipType (OWN or MARKET).
   */
  private buildEquipmentsPayload(): any {
    const formValue = this.resourceAllocationForm.value;

    if (this.equipmentOwnershipType === 'Own') {
      return {
        ownershipType: 'OWN',
        details: formValue.equipments.map((e: any) => ({
          id: e.equipmentId,
          quantity: e.quantity,
          location: e.location,
          timeFrom: this.toISOString(e.timeFrom),
          timeTo: this.toISOString(e.timeTo),
        }))
      };
    } else {
      // Market
      return {
        ownershipType: 'MARKET',
        askingPrice: formValue.equipmentAskingPrice || 0,
        remarks: formValue.equipmentRemarks || '',
        details: formValue.equipments.map((e: any) => ({
          equipmentId: e.equipmentId,
          equipmentCode: e.equipmentCode,
          quantity: e.quantity,
          location: e.location,
          timeFrom: this.toISOString(e.timeFrom),
          timeTo: this.toISOString(e.timeTo),
        })),
        suppliers: formValue.equipmentVendors.map((v: any) => ({
          vendorId: v.vendorId,
          vendorCode: v.vendorCode,
          vendorName: v.vendorName,
          vendorAddress: v.vendorAddress,
          bidSupplierName: v.contactPersonName,
          bidSupplierEmail: v.contactPersonEmail,
          bidSupplierPhone: v.contactPersonPhone,
        }))
      };
    }
  }

  prepareAllocationPayload(): any {
    const formValue = this.resourceAllocationForm.value;

    const payload: any = {
      tripId: this.selectedTrip?.id,
      handlers: this.buildHandlersPayload(),
      equipments: this.buildEquipmentsPayload(),
    };

    // OWN vehicle
    if (this.vehicleOwnershipType === 'Own') {
      payload.tripsheetId = formValue.settlementId;
    }

    return payload;
  }

  prepareBiddingPayload(): any {
    const formValue = this.resourceAllocationForm.value;

    const payload: any = {
      tripId: this.selectedTrip?.id,
      handlers: this.buildHandlersPayload(),
      equipments: this.buildEquipmentsPayload(),
    };

    // Vehicle suppliers (Market vehicle tab)
    if (this.vehicleOwnershipType === 'Market') {
      payload.vehicleSuppliers = {
        askingPrice: formValue.vehicleAskingPrice || 0,
        remarks: formValue.vehicleRemarks || '',
        suppliers: formValue.vendors.map((v: any) => ({
          vendorId: v.vendorId,
          vendorCode: v.vendorCode,
          vendorName: v.vendorName,
          vendorAddress: v.vendorAddress,
          bidSupplierName: v.contactPersonName,
          bidSupplierEmail: v.contactPersonEmail,
          bidSupplierPhone: v.contactPersonPhone
        }))
      };
    }

    return payload;
  }

  // ─── Submit ───────────────────────────────────────────────────────────────────

  submitResourceAllocation(): void {
    if (!this.validateResourceAllocation()) return;

    const payload = this.prepareAllocationPayload();
    console.log('Allocation Payload:', payload);

    if (!payload.tripId || !payload.handlers || !payload.equipments) {
      this.utilityService.openSnackBar('Please fill all mandatory fields.');
      return;
    }

    this.orgService.allocateResources(payload).subscribe({
      next: (response: any) => {
        this.utilityService.openSnackBar('Resources allocated successfully!');
        this.closeAllocateResourceDialog();
        this.getData(this.lastPayload);
      },
      error: (error: any) => {
        console.error('Error allocating resources:', error);
        const errorMessage = error?.error?.message || 'Error allocating resources. Please try again.';
        this.utilityService.openSnackBar(errorMessage);
      }
    });
  }

  validatebiddingForm(): boolean {
    if (this.handlers.length === 0) {
      this.utilityService.openSnackBar('Please add at least one handler.');
      return false;
    }
    if (this.equipments.length === 0) {
      this.utilityService.openSnackBar('Please add at least one equipment.');
      return false;
    }
    if (this.vehicleOwnershipType === 'Market' && this.vendors.length === 0) {
      this.utilityService.openSnackBar('No vendors available for vehicle bidding. Please check vendor configuration.');
      return false;
    }
    return true;
  }

  submitForVendorAllocation(): void {
    if (!this.validatebiddingForm()) return;

    const payload = this.prepareBiddingPayload();
    console.log('Bidding Payload:', payload);

    if (!payload.tripId) {
      this.utilityService.openSnackBar('Please fill all mandatory fields.');
      return;
    }

    this.orgService.allocateResources(payload).subscribe({
      next: (response: any) => {
        this.utilityService.openSnackBar('Requested for Bidding successfully!');
        this.closeAllocateResourceDialog();
        this.getData(this.lastPayload);
      },
      error: (error: any) => {
        console.error('Error in bidding request:', error);
        const errorMessage = error?.error?.message || 'Error bidding request. Please try again.';
        this.utilityService.openSnackBar(errorMessage);
      }
    });
  }

  // ─── Close Dialog ─────────────────────────────────────────────────────────────

  closeAllocateResourceDialog(): void {
    this.openResourceAllocationDialog = false;
    this.selectedTrip = null;
    this.vehicleOwnershipType = '';
    this.handlerOwnershipType = '';
    this.equipmentOwnershipType = '';
    this.resourceAllocationForm.reset();
    
    while (this.handlers.length > 0) this.handlers.removeAt(0);
    while (this.equipments.length > 0) this.equipments.removeAt(0);
    while (this.vendors.length > 0) this.vendors.removeAt(0);
    while (this.handlerVendors.length > 0) this.handlerVendors.removeAt(0);
    while (this.equipmentVendors.length > 0) this.equipmentVendors.removeAt(0);
    
    this.locationOptions = [];
  }
}