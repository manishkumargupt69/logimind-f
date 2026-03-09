import {
  Component,
  ViewEncapsulation,
  inject,
  OnDestroy,
  ChangeDetectorRef,
  OnInit,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  FormGroup,
  FormArray,
  Validators,
  FormBuilder,
} from '@angular/forms';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { OrgService } from '../org.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject } from 'rxjs';
import { primeNgModules } from '@/importPrimeNg';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { environment } from '../../../../../environment/environment';
import {
  QUICK_CODE_ENDPOINTS,
  DRIVER_MASTER_ENDPOINTS,
  EQUIPMENT_ENDPOINTS,
  EMPLOYEE_ENDPOINTS,
  TRIPSHEET_ENDPOINTS,
  VENDOR_ENDPOINTS,
} from '../../../../apiEndPoint';

@Component({
  selector: 'app-trip',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule, primeNgModules],
  templateUrl: './trip.component.html',
  styleUrl: './trip.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class TripComponent implements OnInit, OnDestroy {
  // ─── Injected Services ────────────────────────────────────────────────────────
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private orgService = inject(OrgService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private commonFunctionService = inject(CommonFunctionService);
  private destroy$ = new Subject<void>();

  constructor(private fb: FormBuilder, private cdr: ChangeDetectorRef) {}

  // ─── Table State ──────────────────────────────────────────────────────────────
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = {
    page: 1, limit: 25, search: '', sortBy: '', sortOrder: '',
  };

  // ─── Toolbar Permissions ──────────────────────────────────────────────────────
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showAllocateResource = false;
  viewBidResponse = false;

  // ─── Resource Allocation State ────────────────────────────────────────────────
  selectedTrip: any = {};
  resourceAllocationForm!: FormGroup;
  openResourceAllocationDialog = false;
  isEditableV = false;
  isEditableH = false;
  isEditableE = false;

  // ─── Dropdown Options ─────────────────────────────────────────────────────────
  ownershipOptions: any[] = [];
  driverOptions: any[] = [];
  vehicleOptions: any[] = [];
  vendorOptions: any[] = [];
  handlerOptions: any[] = [];
  equipmentOptions: any[] = [];
  locationOptions: any[] = [];

  // ─── Ownership Type Trackers ──────────────────────────────────────────────────
  vehicleOwnershipType: string = '';
  handlerOwnershipType: string = '';
  equipmentOwnershipType: string = '';

  get ownershipType(): string {
    return this.vehicleOwnershipType;
  }

  // ─── Module / Component ───────────────────────────────────────────────────────
  moduleName = '';
  componentName = '';

  // ─── Grid Config ──────────────────────────────────────────────────────────────
  columnDefs = [];
  defaultColDef = {
    resizable: true, editable: true, sortable: true, filter: true,
    flex: 1, minWidth: 150, suppressSorting: false, suppressFilterSync: true,
  };
  gridOptions = {
    rowSelection: { mode: 'multiRow', checkboxes: true, headerCheckbox: true },
  };

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.orgService.getTrip(finalPayload);
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // BID RESPONSE DIALOG STATE
  // ═══════════════════════════════════════════════════════════════════════════

  showBidResponseDialog = false;
  bidSummaryData: any = null;
  bidSummaryLoading = false;
  bidSummaryError: string | null = null;

  /** Selected bidSupplierId for the vehicle bid */
  selectedVehicleVendor: string | null = null;

  /**
   * Per-detail vendor selection for handlers.
   * Key = detailId, Value = bidSupplierId
   */
  selectedHandlerVendors: { [detailId: string]: string } = {};

  /**
   * Per-detail vendor selection for equipment.
   * Key = detailId, Value = bidSupplierId
   */
  selectedEquipmentVendors: { [detailId: string]: string } = {};

  // ─── Lifecycle ────────────────────────────────────────────────────────────────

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

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private parseDate(dateStr: any): Date | null {
    return dateStr ? new Date(dateStr) : null;
  }

  // ─── Location Helpers ─────────────────────────────────────────────────────────

  buildLocationOptions(): void {
    this.locationOptions = [
      { label: this.selectedTrip.source, value: this.selectedTrip.source },
      { label: this.selectedTrip.destination, value: this.selectedTrip.destination },
    ];
  }

  // ─── Duplicate Checks ─────────────────────────────────────────────────────────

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

  private hasDuplicateHandlers(): boolean {
    const handlerIds = this.handlers.controls
      .map((c) => c.get('handlerId')?.value)
      .filter((id) => id);
    return handlerIds.length !== new Set(handlerIds).size;
  }

  private hasDuplicateEquipment(): boolean {
    const equipmentIds = this.equipments.controls
      .map((c) => c.get('equipmentId')?.value)
      .filter((id) => id);
    return equipmentIds.length !== new Set(equipmentIds).size;
  }

  private isLastHandlerRowValid(): boolean {
    if (this.handlers.length === 0) return true;
    const lastGroup = this.handlers.at(this.handlers.length - 1) as FormGroup;
    if (this.handlerOwnershipType === 'Own') {
      const { handlerId, employeeCode, contact, timeFrom, timeTo, location } = lastGroup.controls;
      return !!(handlerId?.value && employeeCode?.value && contact?.value && timeFrom?.value && timeTo?.value && location?.value && lastGroup.valid);
    }
    const { handlerCount, timeFrom, timeTo, location } = lastGroup.controls;
    return !!(handlerCount?.value && timeFrom?.value && timeTo?.value && location?.value && lastGroup.valid);
  }

  private isLastEquipmentRowValid(): boolean {
    if (this.equipments.length === 0) return true;
    const lastGroup = this.equipments.at(this.equipments.length - 1) as FormGroup;
    const { equipmentId, equipmentCode, quantity, timeFrom, timeTo, location } = lastGroup.controls;
    return !!(equipmentId?.value && equipmentCode?.value && quantity?.value && timeFrom?.value && timeTo?.value && location?.value && lastGroup.valid);
  }

  // ─── Handler Events ───────────────────────────────────────────────────────────

  onHandlerChange(event: any, index: number): void {
    const handlerGroup = this.handlers.at(index) as FormGroup;
    const selectedHandlerId = event?.value;
    if (this.isHandlerDuplicate(selectedHandlerId, index)) {
      this.utilityService.openSnackBar('This handler has already been added. Please select a different handler.');
      handlerGroup.patchValue({ handlerId: '', employeeCode: '', contact: '' });
      return;
    }
    handlerGroup.patchValue({ employeeCode: '', contact: '' });
    const selectedHandler = this.handlerOptions.find((o) => o.value === selectedHandlerId);
    if (selectedHandler?.data) {
      handlerGroup.patchValue({
        employeeCode: selectedHandler.data.employeeCode || '',
        contact: selectedHandler.data.phoneNumber || '',
      });
    }
  }

  onHandlerFilter(event: any): void { this.loadHandler(event?.filter ?? ''); }

  private loadHandler(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + EMPLOYEE_ENDPOINTS.GET_ALL;
    const payload: any = { page: 1, sortBy: 'fullName', sortOrder: 'asc' };
    if (searchTerm && searchTerm.length < 2) return;
    if (searchTerm) payload.filters = { ...payload.filters, fullName: { contains: searchTerm } };
    this.commonFunctionService.searchDropdown(endpoint, payload).subscribe(
      (response: any) => {
        this.handlerOptions = (response?.data?.data || []).map((item: any) => ({
          label: item.fullName, value: item.id, data: item,
        }));
      },
      () => { this.handlerOptions = []; },
    );
  }

  // ─── Equipment Events ─────────────────────────────────────────────────────────

  onEquipmentChange(event: any, index: number): void {
    const equipmentGroup = this.equipments.at(index) as FormGroup;
    const selectedEquipmentId = event?.value;
    if (this.isEquipmentDuplicate(selectedEquipmentId, index)) {
      this.utilityService.openSnackBar('This equipment has already been added. Please select a different equipment.');
      equipmentGroup.patchValue({ equipmentId: '', equipmentCode: '', quantity: '' });
      return;
    }
    equipmentGroup.patchValue({ equipmentCode: '', quantity: '' });
    const selectedEquipment = this.equipmentOptions.find((o) => o.value === selectedEquipmentId);
    if (selectedEquipment?.data) {
      equipmentGroup.patchValue({
        equipmentId: selectedEquipment.data.id || '',
        equipmentCode: selectedEquipment.data.code || '',
        quantity: 1,
      });
    }
  }

  onEquipmentFilter(event: any): void { this.loadEquipment(event?.filter ?? ''); }

  private loadEquipment(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + EQUIPMENT_ENDPOINTS.GET_ALL;
    const payload: any = { page: 1, sortBy: 'nameCode', sortOrder: 'asc' };
    if (searchTerm && searchTerm.length < 2) return;
    if (searchTerm) payload.filters = { ...payload.filters, nameCode: { contains: searchTerm } };
    this.commonFunctionService.searchDropdown(endpoint, payload).subscribe(
      (response: any) => {
        const apiOptions = (response?.data?.data || []).map((item: any) => ({
          label: item.nameCode, value: item.id, data: item,
        }));
        const existingIds = new Set(apiOptions.map((o: any) => o.value));
        const seeded = this.equipmentOptions.filter((o) => !existingIds.has(o.value));
        this.equipmentOptions = [...seeded, ...apiOptions];
      },
      () => {},
    );
  }

  // ─── Table / Data ─────────────────────────────────────────────────────────────

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions(): void {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
    this.showAllocateResource = permissions.includes('write');
    this.viewBidResponse = permissions.includes('write');
  }

  getData(payload: any): void {
    this.orgService.getTrip(this.buildPayload()).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: (err) => {
        console.error('Error fetching trip data:', err);
        this.utilityService.openSnackBar('Error fetching trip data.');
      },
    });
  }

  buildPayload(extra = {}): any {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...extra,
      include: {
        status: { select: { codeValue: true } },
        vehicleType: { select: { vehicleType: true } },
        vendor: { select: { id: true, name: true, code: true } },
        tripHandlers: {
          include: {
            tripHandlerDetails: {
              include: {
                employee: { select: { id: true, fullName: true, employeeCode: true } },
                vendor: { select: { id: true, name: true, code: true } },
              },
            },
            bidHeader: {
              include: { bidSuppliers: { include: { bidSupplierResponses: true } } },
            },
          },
        },
        tripEquipments: {
          include: {
            tripEquipmentDetails: {
              include: {
                equipment: { select: { id: true, name: true, code: true } },
                vendor: { select: { id: true, name: true, code: true } },
              },
            },
            bidHeader: {
              include: { bidSuppliers: { include: { bidSupplierResponses: true } } },
            },
          },
        },
        bids: {
          where: { tripHandlerId: null, tripEquipmentId: null },
          include: { bidSuppliers: { include: { bidSupplierResponses: true } } },
        },
        tripsheet: {
          include: {
            vehicle: { select: { id: true, vehicleNumber: true, vehicleCode: true } },
            driver: { select: { id: true, nameCode: true } },
          },
        },
      },
    };
  }

  // ─── CRUD Actions ─────────────────────────────────────────────────────────────

  viewData(row: any): void {
    if (!row) {
      this.orgService.getTrip(this.buildPayload()).subscribe((response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/operations/transport-job-planning'], {
      info: { master: 'trip', initialValue: selected, returnUrl: this.router.url, viewOnly: true },
    });
  }

  async addData(): Promise<void> {
    this.router.navigate(['/operations/transport-job-planning'], {
      info: { master: 'trip', initialValue: {}, returnUrl: this.router.url },
    });
  }

  async editData(row: any): Promise<void> {
    if (!row) { this.utilityService.openSnackBar('Please select a row to edit.'); return; }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/operations/transport-job-planning'], {
      info: { master: 'trip', initialValue: selected, returnUrl: this.router.url },
    });
  }

  confirmDelete(item: string | any | any[]): void {
    const idArray = Array.isArray(item)
      ? item.map((row: any) => row.id || row).filter((id: any) => !!id)
      : typeof item === 'string' ? [item]
        : item && typeof item === 'object' && item.id ? [item.id] : [];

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
          },
        });
      },
    });
  }

  // ─── Handler Form Array ───────────────────────────────────────────────────────

  addHandler(): void {
    if (!this.handlerOwnershipType) {
      this.utilityService.openSnackBar('Please select an Ownership Type first.'); return;
    }
    if (!this.isLastHandlerRowValid()) {
      this.utilityService.openSnackBar('Please complete the current handler row before adding a new one.');
      if (this.handlers.length > 0) {
        const lastGroup = this.handlers.at(this.handlers.length - 1) as FormGroup;
        Object.keys(lastGroup.controls).forEach((key) => lastGroup.get(key)?.markAsTouched());
      }
      return;
    }
    if (this.handlerOwnershipType === 'Own') {
      this.handlers.push(this.fb.group({
        handlerId: ['', Validators.required],
        employeeCode: ['', Validators.required],
        contact: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
        timeFrom: [null, Validators.required],
        timeTo: [null, Validators.required],
        location: ['', Validators.required],
      }));
    } else {
      this.handlers.push(this.fb.group({
        handlerCount: [null, [Validators.required, Validators.min(1)]],
        timeFrom: [null, Validators.required],
        timeTo: [null, Validators.required],
        location: ['', Validators.required],
      }));
    }
  }

  removeHandler(index: number): void {
    if (this.handlers.length > 0) this.handlers.removeAt(index);
  }

  // ─── Equipment Form Array ─────────────────────────────────────────────────────

  addEquipment(): void {
    if (!this.equipmentOwnershipType) {
      this.utilityService.openSnackBar('Please select an Ownership Type first.'); return;
    }
    if (!this.isLastEquipmentRowValid()) {
      this.utilityService.openSnackBar('Please complete the current equipment row before adding a new one.');
      if (this.equipments.length > 0) {
        const lastGroup = this.equipments.at(this.equipments.length - 1) as FormGroup;
        Object.keys(lastGroup.controls).forEach((key) => lastGroup.get(key)?.markAsTouched());
      }
      return;
    }
    this.equipments.push(this.fb.group({
      equipmentId: ['', Validators.required],
      equipmentCode: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      timeFrom: [null, Validators.required],
      timeTo: [null, Validators.required],
      location: ['', Validators.required],
    }));
  }

  removeEquipment(index: number): void {
    if (this.equipments.length > 0) this.equipments.removeAt(index);
  }

  // ─── Vendor Form Array Removals ───────────────────────────────────────────────

  removeVendor(index: number): void {
    const vendor = this.vendors.at(index);
    if (vendor.get('hasResponses')?.value) {
      this.utilityService.openSnackBar('Cannot remove vendor: Bids have already been received.'); return;
    }
    this.vendors.removeAt(index);
  }

  removeHandlerVendor(index: number): void {
    const vendor = this.handlerVendors.at(index);
    if (vendor.get('hasResponses')?.value) {
      this.utilityService.openSnackBar('Cannot remove vendor: Bids have already been received.'); return;
    }
    this.handlerVendors.removeAt(index);
  }

  removeEquipmentVendor(index: number): void {
    const vendor = this.equipmentVendors.at(index);
    if (vendor.get('hasResponses')?.value) {
      this.utilityService.openSnackBar('Cannot remove vendor: Bids have already been received.'); return;
    }
    this.equipmentVendors.removeAt(index);
  }

  // ─── Ownership Lookup Helper ──────────────────────────────────────────────────

  private resolveOwnershipOption(apiType: string): { value: any; label: string } | null {
    if (!apiType) return null;
    const normalised = apiType.toUpperCase() === 'OWN' ? 'Own' : 'Market';
    const option = this.ownershipOptions.find((o) => o.label === normalised);
    return option || null;
  }

  private getOwnershipValueByString(apiType: string): any {
    return this.resolveOwnershipOption(apiType)?.value ?? null;
  }

  // ─── Resource Allocation Dialog ───────────────────────────────────────────────

  openAllocateResourceDialog(row: any): void {
    this.selectedTrip = row;
    this.isEditableV = row?.ownershipType;
    this.isEditableH = row?.tripHandlers?.length > 0;
    this.isEditableE = row?.tripEquipments?.length > 0;
    this.initResourceAllocation(row);
  }

  initResourceAllocation(existingData?: any): void {
    this.resourceAllocationForm = this.fb.group({
      ownershipType: [''],
      vehicleId: [''],
      driverId: [''],
      settlementId: [''],
      vehicleAskingPrice: [null],
      lastResponseDate: [null],
      vehicleRemarks: [''],
      vendors: this.fb.array([]),
      handlerOwnershipType: [''],
      handlerAskingPrice: [null],
      handlerRemarks: [''],
      handlers: this.fb.array([]),
      handlerVendors: this.fb.array([]),
      equipmentOwnershipType: [''],
      equipmentAskingPrice: [null],
      equipmentRemarks: [''],
      equipments: this.fb.array([]),
      equipmentVendors: this.fb.array([]),
    });

    this.openResourceAllocationDialog = true;

    this.loadownershipType('', () => {
      if (existingData) this.patchExistingData(existingData);
    });

    this.loadHandler();
    this.loadEquipment();
    this.buildLocationOptions();
  }

  // ─── Prefill (Edit Mode) ──────────────────────────────────────────────────────

  patchExistingData(data: any): void {
    if (!data) return;

    if (data.ownershipType) {
      const rootOption = this.resolveOwnershipOption(data.ownershipType);
      if (rootOption) {
        this.vehicleOwnershipType = rootOption.label;
        this.resourceAllocationForm.get('ownershipType')?.setValue(rootOption.value);

        if (this.vehicleOwnershipType === 'Own' && data.tripsheet) {
          this.vehicleOptions = [{
            label: data.tripsheet.vehicle?.vehicleNumber || 'N/A',
            value: data.tripsheet.vehicleId, data: data.tripsheet,
          }];
          this.driverOptions = [{
            label: data.tripsheet.driver?.nameCode || 'N/A',
            value: data.tripsheet.driverId,
          }];
          this.resourceAllocationForm.patchValue({
            vehicleId: data.tripsheet.vehicleId,
            driverId: data.tripsheet.driverId,
            settlementId: data.tripsheet.id,
          });
        } else if (this.vehicleOwnershipType === 'Market') {
          const vehicleBid = (data.bids || []).find(
            (b: any) => !b.tripHandlerId && !b.tripEquipmentId,
          );
          if (vehicleBid) {
            this.resourceAllocationForm.patchValue({
              vehicleAskingPrice: vehicleBid.askingPrice ?? null,
              lastResponseDate: vehicleBid.lastResponseDate ? new Date(vehicleBid.lastResponseDate) : null,
              vehicleRemarks: vehicleBid.remark ?? '',
            });
            this.fillVendorArray(this.vendors, vehicleBid.bidSuppliers || []);
          }
        }
      }
    }

    if (data.tripHandlers?.length > 0) {
      const handlerHeader = data.tripHandlers[0];
      if (handlerHeader.ownershipType) {
        const hOption = this.resolveOwnershipOption(handlerHeader.ownershipType);
        if (hOption) {
          this.handlerOwnershipType = hOption.label;
          this.resourceAllocationForm.get('handlerOwnershipType')?.setValue(hOption.value);
        }
      }
      const rawHandlerDetails: any[] = handlerHeader.tripHandlerDetails || [];
      const uniqueHandlerDetails = this.deduplicateDetails(rawHandlerDetails, (det) =>
        this.handlerOwnershipType === 'Own'
          ? `${det.employeeId}|${det.location}|${det.timeFrom}|${det.timeTo}`
          : `${det.handlerCount}|${det.location}|${det.timeFrom}|${det.timeTo}`,
      );
      if (uniqueHandlerDetails.length > 0) {
        this.handlers.clear();
        if (this.handlerOwnershipType === 'Own') {
          const seeded = uniqueHandlerDetails.filter((det) => det.employeeId && det.employee)
            .map((det) => ({ label: det.employee.fullName || '', value: det.employeeId, data: det.employee }));
          const existingIds = new Set(this.handlerOptions.map((o) => o.value));
          seeded.forEach((opt) => {
            if (!existingIds.has(opt.value)) { this.handlerOptions.push(opt); existingIds.add(opt.value); }
          });
          uniqueHandlerDetails.forEach((det: any) => {
            this.handlers.push(this.fb.group({
              handlerId: [det.employeeId || '', Validators.required],
              id: [det.id || ''],
              employeeCode: [det.employee?.employeeCode || ''],
              contact: [det.contact || det.employee?.phoneNumber || '', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
              timeFrom: [this.parseDate(det.timeFrom), Validators.required],
              timeTo: [this.parseDate(det.timeTo), Validators.required],
              location: [det.location || '', Validators.required],
            }));
          });
        } else {
          uniqueHandlerDetails.forEach((det: any) => {
            this.handlers.push(this.fb.group({
              handlerCount: [det.handlerCount ?? null, [Validators.required, Validators.min(1)]],
              id: [det.id || ''],
              timeFrom: [this.parseDate(det.timeFrom), Validators.required],
              timeTo: [this.parseDate(det.timeTo), Validators.required],
              location: [det.location || '', Validators.required],
            }));
          });
        }
      }
      if (this.handlerOwnershipType === 'Market' && handlerHeader.bidHeader?.length > 0) {
        const bid = handlerHeader.bidHeader[0];
        this.resourceAllocationForm.patchValue({ handlerAskingPrice: bid.askingPrice ?? null, handlerRemarks: bid.remark ?? '' });
        this.fillVendorArray(this.handlerVendors, bid.bidSuppliers || []);
      }
    }

    if (data.tripEquipments?.length > 0) {
      const equipHeader = data.tripEquipments[0];
      if (equipHeader.ownershipType) {
        const eOption = this.resolveOwnershipOption(equipHeader.ownershipType);
        if (eOption) {
          this.equipmentOwnershipType = eOption.label;
          this.resourceAllocationForm.get('equipmentOwnershipType')?.setValue(eOption.value);
        }
      }
      const rawEquipDetails: any[] = equipHeader.tripEquipmentDetails || [];
      const uniqueEquipDetails = this.deduplicateDetails(rawEquipDetails, (det) =>
        `${det.equipmentId}|${det.location}|${det.quantity}|${det.timeFrom}|${det.timeTo}`,
      );
      if (uniqueEquipDetails.length > 0) {
        this.equipments.clear();
        const equipMap = new Map<string, any>();
        uniqueEquipDetails.forEach((det: any) => {
          if (det.equipmentId && det.equipment && !equipMap.has(det.equipmentId)) {
            equipMap.set(det.equipmentId, { label: det.equipment.name || det.equipment.code || '', value: det.equipmentId, data: det.equipment });
          }
        });
        const existingEqIds = new Set(this.equipmentOptions.map((o) => o.value));
        equipMap.forEach((opt, id) => { if (!existingEqIds.has(id)) this.equipmentOptions.push(opt); });
        uniqueEquipDetails.forEach((det: any) => {
          this.equipments.push(this.fb.group({
            equipmentId: [det.equipmentId || '', Validators.required],
            id: [det.id || ''],
            equipmentCode: [det.equipment?.code || ''],
            quantity: [det.quantity ?? 1, [Validators.required, Validators.min(1)]],
            timeFrom: [this.parseDate(det.timeFrom), Validators.required],
            timeTo: [this.parseDate(det.timeTo), Validators.required],
            location: [det.location || '', Validators.required],
          }));
        });
      }
      if (this.equipmentOwnershipType === 'Market' && equipHeader.bidHeader?.length > 0) {
        const bid = equipHeader.bidHeader[0];
        this.resourceAllocationForm.patchValue({ equipmentAskingPrice: bid.askingPrice ?? null, equipmentRemarks: bid.remark ?? '' });
        this.fillVendorArray(this.equipmentVendors, bid.bidSuppliers || []);
      }
    }
  }

  private deduplicateDetails<T extends { createdAt?: string }>(details: T[], keyFn: (item: T) => string): T[] {
    if (!details?.length) return [];
    const sorted = [...details].sort((a, b) => {
      const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tB - tA;
    });
    const seen = new Set<string>();
    const unique: T[] = [];
    for (const item of sorted) {
      const key = keyFn(item);
      if (!seen.has(key)) { seen.add(key); unique.push(item); }
    }
    return unique.reverse();
  }

  private fillVendorArray(formArray: FormArray, suppliers: any[]): void {
    formArray.clear();
    suppliers.forEach((s) => {
      formArray.push(this.fb.group({
        vendorId: [s.vendorId],
        vendorName: [s.vendorName || 'N/A'],
        vendorCode: [s.vendorCode || 'N/A'],
        vendorAddress: [s.vendorAddress || 'N/A'],
        contactPersonName: [s.bidSupplierName || 'N/A'],
        contactPersonPhone: [s.bidSupplierPhone || 'N/A'],
        contactPersonEmail: [s.bidSupplierEmail || 'N/A'],
        hasResponses: [!!(s.bidSupplierResponses && s.bidSupplierResponses.length > 0)],
      }));
    });
  }

  private loadAllVendorsInto(targetArray: FormArray): void {
    const endpoint = environment.baseUrl + VENDOR_ENDPOINTS.GET_ALL;
    const selectedBranchId = localStorage.getItem('selectBranchId');
    const payload: any = {
      page: 1, limit: 1000, sortBy: 'nameCode', sortOrder: 'asc',
      include: { vendorBranches: { select: { branchId: true } } },
      filters: {
        vendorBranches: { some: { branchId: { equals: selectedBranchId } } },
        vendorTypes: { some: { type: { codeValue: 'Market Vehicle' } } },
      },
    };
    this.commonFunctionService.postApi(endpoint, payload).subscribe(
      (response: any) => {
        const apiVendorsList = response?.data?.data || [];
        const existingVendorIds = new Set(targetArray.controls.map((c) => c.get('vendorId')?.value));
        apiVendorsList.forEach((vendor: any) => {
          if (!existingVendorIds.has(vendor.id)) {
            targetArray.push(this.fb.group({
              vendorId: [vendor.id],
              vendorName: [vendor.nameCode || 'N/A'],
              vendorAddress: [vendor.address2 ? `${vendor.address1}, ${vendor.address2}` : vendor.address1 || 'N/A'],
              vendorCode: [vendor.code || 'N/A'],
              contactPersonName: [vendor.contactPerson || 'N/A'],
              contactPersonPhone: [vendor.mobile || 'N/A'],
              contactPersonEmail: [vendor.email || 'N/A'],
              askingPrice: [null],
              remarks: [''],
              hasResponses: [false],
            }));
          }
        });
      },
      () => { this.utilityService.openSnackBar('Error loading additional vendors.'); },
    );
  }

  closeAllocateResourceDialog(): void {
    this.openResourceAllocationDialog = false;
    this.selectedTrip = null;
    this.isEditableV = false;
    this.isEditableH = false;
    this.isEditableE = false;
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

  // ─── Form Array Getters ───────────────────────────────────────────────────────

  get handlers(): FormArray { return this.resourceAllocationForm.get('handlers') as FormArray; }
  get equipments(): FormArray { return this.resourceAllocationForm.get('equipments') as FormArray; }
  get vendors(): FormArray { return this.resourceAllocationForm.get('vendors') as FormArray; }
  get handlerVendors(): FormArray { return this.resourceAllocationForm.get('handlerVendors') as FormArray; }
  get equipmentVendors(): FormArray { return this.resourceAllocationForm.get('equipmentVendors') as FormArray; }

  // ─── Ownership Type Changes ───────────────────────────────────────────────────

  onOwnershipTypeChange(event: any): void {
    if (this.isEditableV) return;
    const selectedOption = this.ownershipOptions.find((o) => o.value === event?.value);
    this.vehicleOwnershipType = selectedOption?.label || '';
    this.resourceAllocationForm.get('vehicleId')?.reset();
    this.resourceAllocationForm.get('driverId')?.reset();
    while (this.vendors.length > 0) this.vendors.removeAt(0);
    if (this.vehicleOwnershipType === 'Own') this.loadVehicle();
    if (this.vehicleOwnershipType === 'Market') this.loadAllVendorsInto(this.vendors);
  }

  onHandlerOwnershipTypeChange(event: any): void {
    if (this.isEditableH) return;
    const selectedOption = this.ownershipOptions.find((o) => o.value === event?.value);
    this.handlerOwnershipType = selectedOption?.label || '';
    while (this.handlers.length > 0) this.handlers.removeAt(0);
    while (this.handlerVendors.length > 0) this.handlerVendors.removeAt(0);
    if (this.handlerOwnershipType === 'Market') this.loadAllVendorsInto(this.handlerVendors);
  }

  onEquipmentOwnershipTypeChange(event: any): void {
    if (this.isEditableE) return;
    const selectedOption = this.ownershipOptions.find((o) => o.value === event?.value);
    this.equipmentOwnershipType = selectedOption?.label || '';
    while (this.equipments.length > 0) this.equipments.removeAt(0);
    while (this.equipmentVendors.length > 0) this.equipmentVendors.removeAt(0);
    if (this.equipmentOwnershipType === 'Market') this.loadAllVendorsInto(this.equipmentVendors);
  }

  // ─── Vehicle / Driver Loading ─────────────────────────────────────────────────

  onVehicleFilter(event: any): void { this.loadVehicle(event?.filter ?? ''); }

  private loadVehicle(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + TRIPSHEET_ENDPOINTS.GET_ALL;
    const payload: any = {
      page: 1, limit: 25, sortBy: 'vehicle.vehicleNumber', sortOrder: 'asc',
      filters: { vehicle: { ownershipType: { codeValue: 'Own' } }, status: { codeValue: 'Created' } },
      include: { vehicle: { select: { vehicleNumber: true } }, driver: { select: { nameCode: true } }, status: { select: { codeValue: true } }, shipPoint: { select: { nameCode: true } } },
    };
    if (searchTerm && searchTerm.length < 2) return;
    if (searchTerm) payload.filters = { ...payload.filters, vehicleNumber: { contains: searchTerm } };
    this.commonFunctionService.searchDropdown(endpoint, payload).subscribe(
      (response: any) => {
        this.vehicleOptions = (response?.data?.data || []).map((item: any) => ({
          label: item?.vehicle?.vehicleNumber, value: item.vehicleId, data: item,
        }));
      },
      () => { this.vehicleOptions = []; },
    );
  }

  onVehicleChange(event: any): void {
    this.resourceAllocationForm.get('driverId')?.reset();
    const selectedSettlement = this.vehicleOptions.find((o) => o.value === event?.value)?.data;
    if (selectedSettlement) {
      this.driverOptions = [{ label: selectedSettlement?.driver?.nameCode, value: selectedSettlement?.driverId }];
      this.resourceAllocationForm.controls['driverId']?.setValue(selectedSettlement?.driverId);
      this.resourceAllocationForm.controls['settlementId']?.setValue(selectedSettlement?.id);
    }
  }

  onDriverFilter(event: any): void { this.loadDriver(event?.filter ?? ''); }

  private loadDriver(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + DRIVER_MASTER_ENDPOINTS.GET_ALL;
    const payload: any = { page: 1, limit: 25, sortBy: 'nameCode', sortOrder: 'asc' };
    if (searchTerm && searchTerm.length < 2) return;
    if (searchTerm) payload.filters = { ...payload.filters, nameCode: { contains: searchTerm } };
    this.commonFunctionService.searchDropdown(endpoint, payload).subscribe(
      (response: any) => {
        this.driverOptions = (response?.data?.data || []).map((item: any) => ({ label: item.nameCode, value: item.id, data: item }));
      },
      () => { this.driverOptions = []; },
    );
  }

  onOwnershipTypeFilter(event: any): void { this.loadownershipType(event?.filter ?? ''); }

  private loadownershipType(searchTerm: string = '', callback?: () => void): void {
    const endpoint = environment.baseUrl + QUICK_CODE_ENDPOINTS.GET_ALL;
    const payload: any = { page: 1, limit: 25, sortBy: 'codeValue', sortOrder: 'asc', filters: { codeType: 'OwnershipType' } };
    if (searchTerm && searchTerm.length < 2) { if (callback) callback(); return; }
    if (searchTerm) payload.filters = { ...payload.filters, codeValue: { contains: searchTerm } };
    this.commonFunctionService.searchDropdown(endpoint, payload).subscribe(
      (response: any) => {
        this.ownershipOptions = (response?.data?.data || []).map((item: any) => ({ label: item.codeValue, value: item.id, data: item }));
        if (callback) callback();
      },
      () => { this.ownershipOptions = []; if (callback) callback(); },
    );
  }

  // ─── Validation ───────────────────────────────────────────────────────────────

  getFormErrors(form: FormGroup): { [key: string]: any } {
    const errors: { [key: string]: any } = {};
    Object.keys(form.controls).forEach((field) => {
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

  private toISOString(dateValue: any): string {
    if (!dateValue) return '';
    if (dateValue instanceof Date) return dateValue.toISOString();
    return new Date(dateValue).toISOString();
  }

  validateResourceAllocation(): boolean {
    this.handlers.controls.forEach((c) => Object.keys((c as FormGroup).controls).forEach((k) => c.get(k)?.markAsTouched()));
    this.equipments.controls.forEach((c) => Object.keys((c as FormGroup).controls).forEach((k) => c.get(k)?.markAsTouched()));
    if (this.handlerOwnershipType === 'Own' && this.hasDuplicateHandlers()) {
      this.utilityService.openSnackBar('Duplicate handlers are not allowed.'); return false;
    }
    if (!this.resourceAllocationForm.get('lastResponseDate')?.value) {
      this.utilityService.openSnackBar('Please select Last Response Date.'); return false;
    }
    if (this.equipmentOwnershipType === 'Own' && this.hasDuplicateEquipment()) {
      this.utilityService.openSnackBar('Duplicate equipment is not allowed.'); return false;
    }
    if (this.vehicleOwnershipType === 'Own' && !this.resourceAllocationForm?.value?.settlementId) {
      this.utilityService.openSnackBar('Please select a vehicle to auto-assign the settlement.'); return false;
    }
    return true;
  }

  validatebiddingForm(): boolean {
    if (!this.resourceAllocationForm.get('lastResponseDate')?.value) {
      this.utilityService.openSnackBar('Please select Last Response Date.'); return false;
    }
    if (this.vehicleOwnershipType === 'Market' && this.vendors.length === 0) {
      this.utilityService.openSnackBar('No vendors available for vehicle bidding.'); return false;
    }
    return true;
  }

  // ─── Payload Builders ─────────────────────────────────────────────────────────

  private buildHandlersPayload(): any {
    const formValue = this.resourceAllocationForm.value;
    if (this.handlerOwnershipType === 'Own') {
      return { ownershipType: 'OWN', details: formValue.handlers.map((h: any) => ({ id: h.id, employeeId: h.handlerId, employeeCode: h.employeeCode, contact: h.contact, location: h.location, timeFrom: this.toISOString(h.timeFrom), timeTo: this.toISOString(h.timeTo) })) };
    } else if (this.handlerOwnershipType) {
      return { ownershipType: 'MARKET', askingPrice: formValue.handlerAskingPrice || 0, remarks: formValue.handlerRemarks || '', details: formValue.handlers.map((h: any) => ({ handlerCount: h.handlerCount, id: h.id, location: h.location, timeFrom: this.toISOString(h.timeFrom), timeTo: this.toISOString(h.timeTo) })), suppliers: formValue.handlerVendors.map((v: any) => ({ vendorId: v.vendorId, vendorCode: v.vendorCode, vendorName: v.vendorName, vendorAddress: v.vendorAddress, bidSupplierName: v.contactPersonName, bidSupplierEmail: v.contactPersonEmail, bidSupplierPhone: v.contactPersonPhone })) };
    }
    return [];
  }

  private buildEquipmentsPayload(): any {
    const formValue = this.resourceAllocationForm.value;
    if (this.equipmentOwnershipType === 'Own') {
      return { ownershipType: 'OWN', details: formValue.equipments.map((e: any) => ({ id: e.id || '', equipmentId: e.equipmentId, equipmentCode: e.equipmentCode, quantity: e.quantity, location: e.location, timeFrom: this.toISOString(e.timeFrom), timeTo: this.toISOString(e.timeTo) })) };
    } else if (this.equipmentOwnershipType) {
      return { ownershipType: 'MARKET', askingPrice: formValue.equipmentAskingPrice || 0, remarks: formValue.equipmentRemarks || '', details: formValue.equipments.map((e: any) => ({ equipmentId: e.equipmentId, id: e.id, equipmentCode: e.equipmentCode, quantity: e.quantity, location: e.location, timeFrom: this.toISOString(e.timeFrom), timeTo: this.toISOString(e.timeTo) })), suppliers: formValue.equipmentVendors.map((v: any) => ({ vendorId: v.vendorId, vendorCode: v.vendorCode, vendorName: v.vendorName, vendorAddress: v.vendorAddress, bidSupplierName: v.contactPersonName, bidSupplierEmail: v.contactPersonEmail, bidSupplierPhone: v.contactPersonPhone })) };
    }
    return [];
  }

  onLasteResponseDateChange(event: any): void {
    this.resourceAllocationForm.get('lastResponseDate')?.setValue(event);
    this.cdr.detectChanges();
  }

  prepareAllocationPayload(): any {
    const formValue = this.resourceAllocationForm.value;
    const payload: any = {
      tripId: this.selectedTrip?.id,
      lastResponseDate: this.toISOString(formValue.lastResponseDate),
      handlers: this.buildHandlersPayload() || [],
      equipments: this.buildEquipmentsPayload() || [],
    };
    if (this.vehicleOwnershipType === 'Own') payload.tripsheetId = formValue.settlementId;
    return payload;
  }

  prepareBiddingPayload(): any {
    const formValue = this.resourceAllocationForm.value;
    const payload: any = {
      tripId: this.selectedTrip?.id,
      lastResponseDate: this.toISOString(formValue.lastResponseDate),
      handlers: this.buildHandlersPayload(),
      equipments: this.buildEquipmentsPayload(),
    };
    if (this.vehicleOwnershipType === 'Market') {
      payload.vehicleSuppliers = {
        askingPrice: formValue.vehicleAskingPrice || 0,
        remarks: formValue.vehicleRemarks || '',
        suppliers: formValue.vendors.map((v: any) => ({ vendorId: v.vendorId, vendorCode: v.vendorCode, vendorName: v.vendorName, vendorAddress: v.vendorAddress, bidSupplierName: v.contactPersonName, bidSupplierEmail: v.contactPersonEmail, bidSupplierPhone: v.contactPersonPhone })),
      };
    }
    return payload;
  }

  // ─── Submit ───────────────────────────────────────────────────────────────────

  submitResourceAllocation(): void {
    if (!this.validateResourceAllocation()) return;
    const payload = this.prepareAllocationPayload();
    if (!payload.tripId) { this.utilityService.openSnackBar('Please fill all mandatory fields.'); return; }
    this.orgService.allocateResources(payload).subscribe({
      next: () => { this.utilityService.openSnackBar('Resources allocated successfully!'); this.closeAllocateResourceDialog(); this.getData(this.lastPayload); },
      error: (error: any) => { this.utilityService.openSnackBar(error?.error?.message || 'Error allocating resources. Please try again.'); },
    });
  }

  submitForVendorAllocation(): void {
    if (!this.validatebiddingForm()) return;
    const payload = this.prepareBiddingPayload();
    if (!payload.tripId) { this.utilityService.openSnackBar('Please fill all mandatory fields.'); return; }
    this.orgService.allocateResources(payload).subscribe({
      next: () => { this.utilityService.openSnackBar('Requested for Bidding successfully!'); this.closeAllocateResourceDialog(); this.getData(this.lastPayload); },
      error: (error: any) => { this.utilityService.openSnackBar(error?.error?.message || 'Error bidding request. Please try again.'); },
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // BID RESPONSE DIALOG METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Opens the Bid Response dialog and loads the summary from the API.
   * (Replaces the previous broken implementation that overwrote the permission flag.)
   */
  openViewBidResponseDialog(row: any): void {
    const selected = Array.isArray(row) ? row[0] : row;
    this.selectedTrip = selected;

    // Reset selection state
    this.selectedVehicleVendor = null;
    this.selectedHandlerVendors = {};
    this.selectedEquipmentVendors = {};
    this.bidSummaryData = null;
    this.bidSummaryError = null;

    this.showBidResponseDialog = true;
    this.loadBidSummary(selected?.id);
  }

  closeBidResponseDialog(): void {
    this.showBidResponseDialog = false;
    this.bidSummaryData = null;
    this.bidSummaryError = null;
    this.bidSummaryLoading = false;
    this.selectedVehicleVendor = null;
    this.selectedHandlerVendors = {};
    this.selectedEquipmentVendors = {};
  }

  /**
   * Loads bid summary via POST /trip/bid-summary/{tripId}.
   */
  loadBidSummary(tripId: string): void {
    if (!tripId) {
      this.bidSummaryError = 'Trip ID not found.';
      return;
    }
    this.bidSummaryLoading = true;
    this.bidSummaryError = null;

    const endpoint = `${environment.baseUrl}trip/bid-summary/${tripId}`;
    this.commonFunctionService.getApi(endpoint, {}).subscribe({
      next: (res: any) => {
        this.bidSummaryLoading = false;
        this.bidSummaryData = res?.data || null;
        if (!this.bidSummaryData) {
          this.bidSummaryError = 'No bid data returned.';
        }
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.bidSummaryLoading = false;
        this.bidSummaryError = err?.error?.message || 'Failed to load bid summary.';
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Bid Selection Helpers ────────────────────────────────────────────────────

  /**
   * Selects a vendor for a specific handler or equipment detail row.
   */
  selectVendorForDetail(type: string, detailId: string, bidSupplierId: string): void {
    if (type === 'handler') {
      this.selectedHandlerVendors = { ...this.selectedHandlerVendors, [detailId]: bidSupplierId };
    } else if (type === 'equipment') {
      this.selectedEquipmentVendors = { ...this.selectedEquipmentVendors, [detailId]: bidSupplierId };
    }
  }

  isVendorSelectedForDetail(selectionMap: { [detailId: string]: string }, detailId: string, bidSupplierId: string): boolean {
    return selectionMap?.[detailId] === bidSupplierId;
  }

  hasDetailSelection(selectionMap: { [detailId: string]: string }, detailId: string): boolean {
    return !!selectionMap?.[detailId];
  }

  getSelectedCount(selectionMap: { [detailId: string]: string }): number {
    return Object.keys(selectionMap || {}).length;
  }

  hasAnyBidSelection(): boolean {
    return !!this.selectedVehicleVendor
      || this.getSelectedCount(this.selectedHandlerVendors) > 0
      || this.getSelectedCount(this.selectedEquipmentVendors) > 0;
  }

  // ─── Vendor Display Helpers ───────────────────────────────────────────────────

  /**
   * Returns vendors that have at least one response (response !== null && interested)
   * across all details in a HANDLER or EQUIPMENT bid.
   * Used to build dynamic columns in the detail table.
   */
  getRespondingVendors(details: any[]): any[] {
    const vendorMap = new Map<string, any>();
    (details || []).forEach((detail) => {
      (detail.vendors || []).forEach((v: any) => {
        if (v.response !== null && v.interested && !vendorMap.has(v.vendorId)) {
          vendorMap.set(v.vendorId, v);
        }
      });
    });
    return Array.from(vendorMap.values());
  }

  /**
   * Finds the specific vendor entry within a detail row by vendorId.
   */
  getVendorForDetail(detail: any, vendorId: string): any {
    return (detail.vendors || []).find((v: any) => v.vendorId === vendorId) || null;
  }

  getRespondedCount(vendors: any[]): number {
    return (vendors || []).filter((v) => v.response !== null && v.interested).length;
  }

  getDeclinedCount(vendors: any[]): number {
    return (vendors || []).filter((v) => !v.interested || v.response === null).length;
  }

  /** Maps L1/L2/L3 ranking string to CSS modifier class */
  getRankClass(ranking: string): string {
    if (!ranking) return 'brd-rank--default';
    if (ranking === 'L1') return 'brd-rank--gold';
    if (ranking === 'L2') return 'brd-rank--silver';
    return 'brd-rank--bronze';
  }

  // ─── Confirm Bid Selection ────────────────────────────────────────────────────

  confirmBidSelection(): void {
    if (!this.hasAnyBidSelection()) {
      this.utilityService.openSnackBar('Please select at least one vendor before confirming.');
      return;
    }

    const payload: any = { tripId: this.selectedTrip?.id };

    if (this.selectedVehicleVendor) {
      payload.vehicle = { bidSupplierId: this.selectedVehicleVendor };
    }
    if (this.getSelectedCount(this.selectedHandlerVendors) > 0) {
      payload.handlers = Object.entries(this.selectedHandlerVendors).map(([detailId, bidSupplierId]) => ({ detailId, bidSupplierId }));
    }
    if (this.getSelectedCount(this.selectedEquipmentVendors) > 0) {
      payload.equipments = Object.entries(this.selectedEquipmentVendors).map(([detailId, bidSupplierId]) => ({ detailId, bidSupplierId }));
    }

    // Replace with: this.orgService.confirmBidSelection(payload).subscribe(...)
    const confirmEndpoint = `${environment.baseUrl}trip/confirm-bid`;
    this.commonFunctionService.postApi(confirmEndpoint, payload).subscribe({
      next: (res: any) => {
        this.utilityService.openSnackBar(res?.message || 'Bid selection confirmed successfully!');
        this.closeBidResponseDialog();
        this.getData(this.lastPayload);
      },
      error: (err: any) => {
        this.utilityService.openSnackBar(err?.error?.message || 'Failed to confirm bid selection.');
      },
    });
  }

  // ─── End of BID RESPONSE methods ─────────────────────────────────────────────

  private _unused(): any {
    return {
      vehicle: {
        bidId: '35d8e35c-17dd-48af-87ba-efbb0520567f',
        bidNumber: 'BID-V-1772774164979',
        askingPrice: 5000,
        lastResponseDate: '2026-03-06 23:36:32',
        vendors: [
          {
            bidSupplierId: 'b2e1b659-1d8f-40b4-b60f-b9b6f992f7ec',
            vendorId: '6da41f88-70ed-4d68-9f2f-e4cf50f15b8e',
            vendorName: 'Skyline Aviation Services (VEND-010)',
            vendorCode: 'VEND-010',
            interested: false,
            remark: null,
            response: null,
          },
          {
            bidSupplierId: '2f9dcc95-23b5-4b05-9f29-399124cbad70',
            vendorId: '0f9050ea-e5ba-4d3e-b985-a01e6bc5e6c6',
            vendorName: 'Tata Motors Ltd (VEND-008)',
            vendorCode: 'VEND-008',
            interested: true,
            remark: null,
            response: {
              price: 5500, remarks: 'okrm123', ranking: 'L1',
              scoreRanking: 1, responseDate: '2026-03-06 11:53:45', responseBy: 'Tata Motors Ltd',
            },
          },
        ],
      },
      handler: {
        headerId: 'f9a33511-5fb7-4452-8ec6-f32c7ea046a1',
        ownershipType: 'MARKET',
        bidId: '9ae65bc9-609a-47bd-87cd-13b86130df41',
        bidNumber: 'BID-H-1772774165015',
        askingPrice: 4500,
        lastResponseDate: '2026-03-06 23:36:32',
        details: [
          {
            detailId: 'bf8348e6-3736-4f8a-a92b-ed155be7c331',
            handlerCount: 6,
            location: 'ABC Tata Dealer - Delhi - New Delhi - 110001',
            timeFrom: '2026-03-06 23:37:48',
            timeTo: '2026-03-07 23:37:51',
            vendors: [
              { bidSupplierId: 'ff71bf35-bcf6-493a-8b96-acb013cba8eb', vendorId: '6da41f88-70ed-4d68-9f2f-e4cf50f15b8e', vendorName: 'Skyline Aviation Services (VEND-010)', vendorCode: 'VEND-010', interested: false, remark: null, response: null },
              { bidSupplierId: 'eb5cc9a9-076d-465a-9b39-ba702c1294f3', vendorId: '0f9050ea-e5ba-4d3e-b985-a01e6bc5e6c6', vendorName: 'Tata Motors Ltd (VEND-008)', vendorCode: 'VEND-008', interested: true, remark: 'okkkk', response: { price: 3400, remarks: 'ok', ranking: 'L1', scoreRanking: 1, responseDate: '2026-03-06 11:23:17', responseBy: 'Tata Motors Ltd' } },
            ],
          },
          {
            detailId: '3fad1577-77ac-4ef4-b70b-348e022b9c6b',
            handlerCount: 7,
            location: 'Mahindra - Delhi - New Delhi - 110010',
            timeFrom: '2026-03-08 23:38:05',
            timeTo: '2026-03-09 23:38:08',
            vendors: [
              { bidSupplierId: 'ff71bf35-bcf6-493a-8b96-acb013cba8eb', vendorId: '6da41f88-70ed-4d68-9f2f-e4cf50f15b8e', vendorName: 'Skyline Aviation Services (VEND-010)', vendorCode: 'VEND-010', interested: false, remark: null, response: null },
              { bidSupplierId: 'eb5cc9a9-076d-465a-9b39-ba702c1294f3', vendorId: '0f9050ea-e5ba-4d3e-b985-a01e6bc5e6c6', vendorName: 'Tata Motors Ltd (VEND-008)', vendorCode: 'VEND-008', interested: true, remark: 'okkkk', response: { price: 3600, remarks: 'ok', ranking: 'L1', scoreRanking: 1, responseDate: '2026-03-06 11:23:17', responseBy: 'Tata Motors Ltd' } },
            ],
          },
        ],
      },
      equipment: {
        headerId: '4e77c7af-1065-4dbc-8c83-8f534729d630',
        ownershipType: 'MARKET',
        bidId: '332d10cb-f7f9-45a1-bf72-8b15b5737a55',
        bidNumber: 'BID-E-1772527249466',
        askingPrice: 600,
        lastResponseDate: '2026-03-09 16:15:37',
        details: [
          {
            detailId: '1d7fa619-bc06-42e9-b407-761bcb542592',
            equipmentId: 'fb947ad6-f924-4d02-a2ba-aa1195b9fae3',
            equipmentName: 'Fork Lift',
            equipmentCode: 'EQP002',
            quantity: 1,
            location: 'Abcd - Haryana - Gurugram - 122004',
            timeFrom: '2026-03-03 10:40:37',
            timeTo: '2026-03-04 10:40:39',
            vendors: [
              { bidSupplierId: '6ac612b1-aae1-4e30-b8b5-e2b8a9ba3a11', vendorId: '6da41f88-70ed-4d68-9f2f-e4cf50f15b8e', vendorName: 'Skyline Aviation Services (VEND-010)', vendorCode: 'VEND-010', interested: false, remark: null, response: null },
              { bidSupplierId: '6986f545-89b3-4d65-b11d-0d57d7629b9d', vendorId: '0f9050ea-e5ba-4d3e-b985-a01e6bc5e6c6', vendorName: 'Tata Motors Ltd (VEND-008)', vendorCode: 'VEND-008', interested: true, remark: 'okk1', response: { price: 1, remarks: 'ok', ranking: 'L1', scoreRanking: 1, responseDate: '2026-03-05 17:10:58', responseBy: 'Tata Motors Ltd' } },
            ],
          },
          {
            detailId: 'ab67c631-2524-4e2f-9c5a-4b6a0a47ca74',
            equipmentId: 'eea09f2b-2469-413a-854b-f24a3fe9f122',
            equipmentName: 'Crane',
            equipmentCode: 'EQP004',
            quantity: 2,
            location: 'Delhi - Delhi - New Delhi - 110001',
            timeFrom: '2026-03-02 10:40:26',
            timeTo: '2026-03-03 10:40:28',
            vendors: [
              { bidSupplierId: '6ac612b1-aae1-4e30-b8b5-e2b8a9ba3a11', vendorId: '6da41f88-70ed-4d68-9f2f-e4cf50f15b8e', vendorName: 'Skyline Aviation Services (VEND-010)', vendorCode: 'VEND-010', interested: false, remark: null, response: null },
              { bidSupplierId: '6986f545-89b3-4d65-b11d-0d57d7629b9d', vendorId: '0f9050ea-e5ba-4d3e-b985-a01e6bc5e6c6', vendorName: 'Tata Motors Ltd (VEND-008)', vendorCode: 'VEND-008', interested: true, remark: 'okk1', response: null },
            ],
          },
        ],
      },
    };  // end _unused
  }
}