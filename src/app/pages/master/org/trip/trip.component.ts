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
  VEHICLE_ENDPOINTS,
  EQUIPMENT_ENDPOINTS,
  EMPLOYEE_ENDPOINTS,
  TRIPSHEET_ENDPOINTS,
  VENDOR_ENDPOINTS,
  ROLE_ENDPOINTS,
  VENDOR_PORTAL_ENDPOINTS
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

  constructor(private fb: FormBuilder, private cdr: ChangeDetectorRef) { }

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
  enableReleaseButton = false;
  selectedRow: any;


  showViewTripDialog = false;
  viewTripData: any = null;
  viewTripBidData: any = null;
  viewTripBidLoading = false;
  viewTripBidError: string | null = null;

  // Info Detail Popup (nested handler / equipment detail)
  showInfoDetailPopup = false;
  infoDetailType: 'handler' | 'equipment' = 'handler';
  infoDetailItems: any[] = [];
  infoDetailVendorName = '';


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
  roleOptions: any[] = [];
  dedicatedVendorOptions: any[] = [];

  // ─── Ownership Type Trackers ──────────────────────────────────────────────────
  vehicleOwnershipType: any = '';
  handlerOwnershipType: any = '';
  equipmentOwnershipType: any = '';

  get ownershipType(): string {
    return this.vehicleOwnershipType;
  }

  // ─── Module / Component ───────────────────────────────────────────────────────
  moduleName = '';
  componentName = '';
  readOnly = false;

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

  selectedVehicleVendor: string | null = null;
  selectedHandlerVendors: { [detailId: string]: string } = {};
  selectedEquipmentVendors: { [detailId: string]: string } = {};

  selectedDedicatedVehicleVendor: string | null = null;
  selectedDedicatedHandlerVendor: string | null = null;
  selectedDedicatedEquipmentVendor: string | null = null;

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


  onVehicleVendorChange(event: any): void {
    this.selectedDedicatedVehicleVendor = event?.value;
    this.vehicleOptions = [];
    this.loadAllDedicatedVehicles();
  }

  onHandlerVendorChange(event: any): void {
    this.selectedDedicatedHandlerVendor = event?.value;
    this.handlerOptions = [];

    const selectedVendor = this.dedicatedVendorOptions.find(
      (o: any) => o.value === this.selectedDedicatedHandlerVendor
    );

    const vendorTeams = selectedVendor?.data?.vendorTeams ?? [];

    this.handlerOptions = vendorTeams.map((t: any) => ({
      data: t,
      label: t.firstName + ' ' + t.lastName + ' (' + t.teamMember + ')',
      value: t.id,
    }));
  }

  onEquipmentVendorChange(event: any): void {
    this.selectedDedicatedEquipmentVendor = event?.value;
    this.equipmentOptions = [];

    const selectedVendor = this.dedicatedVendorOptions.find(
      (o: any) => o.value === this.selectedDedicatedEquipmentVendor
    );

    const vendorEquipments = selectedVendor?.data?.vendorEquipments ?? [];

    this.equipmentOptions = vendorEquipments.map((e: any) => ({
      data: e,
      label: e.equipmentName + (e.model ? ' (' + e.model + ')' : ''),
      value: e.id,
    }));
  }


  private loadAllDedicatedVehicles(): void {
    const endpoint = environment.baseUrl + VEHICLE_ENDPOINTS.GET_ALL;
    const payload: any = {
      sortBy: 'vehicleNumber', sortOrder: 'asc',
      include: {
        "drivers": {
          "select": {
            "nameCode": true,
            "id": true
          }
        }
      },
      filters: {
        vendorId: { equals: this.selectedDedicatedVehicleVendor },
        ownershipType: { codeValue: 'Dedicated' },
      },
    };
    this.commonFunctionService.postApi(endpoint, payload).subscribe(
      (response: any) => {
        this.vehicleOptions = response?.data?.data?.map((item: any) => ({
          label: item.vehicleNumber, value: item.id, data: item,
        })) || [];
      },
      () => { this.utilityService.openSnackBar('Error loading Dedicated vehicles.'); },
    );
  }

  // ── CHANGED: added optional callback parameter ──────────────────────────────
  private loadAllDedicatedVendors(callback?: () => void): void {
    const endpoint = environment.baseUrl + VENDOR_ENDPOINTS.GET_ALL;
    const selectedBranchId = localStorage.getItem('selectBranchId');
    const payload: any = {
      sortBy: 'nameCode', sortOrder: 'asc',
      include: {
        vendorBranches: { select: { branchId: true } },
        vendorTeams: {
          "select": {
            "firstName": true,
            "lastName": true,
            "id": true,
            "roleId": true,
            "mobile": true,
            "teamMember": true,
          }
        },
        vendorEquipments: {
          "select": {
            "equipmentName": true,
            "equipmentType": true,
            "id": true,
            "make": true,
            "model": true,
            "serialNumber": true,
          }
        },
      },
      filters: {
        vendorBranches: { some: { branchId: { equals: selectedBranchId } } },
        vendorTypes: { some: { type: { codeValue: 'Dedicated' } } },
      },
    };
    this.commonFunctionService.postApi(endpoint, payload).subscribe(
      (response: any) => {
        this.dedicatedVendorOptions = response?.data?.data?.map((item: any) => ({
          label: item.nameCode, value: item.id, data: item,
        })) || [];
        // ── CHANGED: invoke callback after options are ready ──────────────────
        if (callback) callback();
      },
      () => {
        this.utilityService.openSnackBar('Error loading additional vendors.');
        // ── CHANGED: invoke callback even on error so callers don't hang ──────
        if (callback) callback();
      },
    );
  }


  onRoleTypeahead(event: any): void {
    this.loadRoleOptions(event?.filter ?? '');
  }

  loadRoleOptions(searchTerm: string = '') {
    const endpoint = environment.baseUrl + ROLE_ENDPOINTS.GET_ALL;
    const payload: any = {
      limit: 25, page: 1, sortBy: 'roleName', sortOrder: 'asc',
      select: { id: true, roleName: true },
    };
    if (searchTerm && searchTerm?.length < 2) return;
    if (searchTerm) payload.filters = { roleName: { contains: searchTerm } };
    if (payload.filter) delete payload.filter;
    this.commonFunctionService.postApi(endpoint, payload).subscribe(
      (response: any) => {
        this.roleOptions = (response?.data?.data || []).map((item: any) => ({
          label: item.roleName, value: item.id, data: item,
        }));
      },
      () => { this.roleOptions = this.roleOptions || []; },
    );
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

  // ─── Date truncation to minute (ignore seconds & ms) ─────────────────────────

  private truncateToMinute(date: Date): Date {
    const d = new Date(date);
    d.setSeconds(0, 0);
    return d;
  }

  private toMinuteTimestamp(dateValue: any): number | null {
    if (!dateValue) return null;
    return this.truncateToMinute(new Date(dateValue)).getTime();
  }

  // ─── Duplicate Checks ─────────────────────────────────────────────────────────

  private isHandlerDuplicate(index: number): boolean {
    const current = this.handlers.at(index);
    const roleId = current.get('roleId')?.value;
    const timeFrom = this.toMinuteTimestamp(current.get('timeFrom')?.value);
    const timeTo = this.toMinuteTimestamp(current.get('timeTo')?.value);
    const location = current.get('location')?.value;

    if (!roleId || !timeFrom || !timeTo || !location) return false;

    return this.handlers.controls.some((control, i) => {
      if (i === index) return false;
      const sameRole = control.get('roleId')?.value === roleId;
      const sameFrom = this.toMinuteTimestamp(control.get('timeFrom')?.value) === timeFrom;
      const sameTo = this.toMinuteTimestamp(control.get('timeTo')?.value) === timeTo;
      const sameLocation = control.get('location')?.value === location;
      return sameRole && sameFrom && sameTo && sameLocation;
    });
  }

  private isEquipmentDuplicate(index: number): boolean {
    const current = this.equipments.at(index);
    const equipmentId = current.get('equipmentId')?.value;
    const timeFrom = this.toMinuteTimestamp(current.get('timeFrom')?.value);
    const timeTo = this.toMinuteTimestamp(current.get('timeTo')?.value);
    const location = current.get('location')?.value;

    if (!equipmentId || !timeFrom || !timeTo || !location) return false;

    return this.equipments.controls.some((control, i) => {
      if (i === index) return false;
      const sameEquip = control.get('equipmentId')?.value === equipmentId;
      const sameFrom = this.toMinuteTimestamp(control.get('timeFrom')?.value) === timeFrom;
      const sameTo = this.toMinuteTimestamp(control.get('timeTo')?.value) === timeTo;
      const sameLocation = control.get('location')?.value === location;
      return sameEquip && sameFrom && sameTo && sameLocation;
    });
  }

  private hasDuplicateHandlers(): boolean {
    for (let i = 0; i < this.handlers.length; i++) {
      if (this.isHandlerDuplicate(i)) return true;
    }
    return false;
  }

  private hasDuplicateEquipment(): boolean {
    for (let i = 0; i < this.equipments.length; i++) {
      if (this.isEquipmentDuplicate(i)) return true;
    }
    return false;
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

  // ─── Time Range Validation Against Trip Dates (to-minute precision) ───────────

  private truncateDateToMinute(date: Date): Date {
    const d = new Date(date);
    d.setSeconds(0, 0);
    return d;
  }

  private validateRowTimeRange(timeFrom: any, timeTo: any, rowLabel: string, tripStart: Date, tripEnd: Date): string | null {
    if (!timeFrom || !timeTo) return null;

    const from = this.truncateDateToMinute(new Date(timeFrom));
    const to = this.truncateDateToMinute(new Date(timeTo));
    const tripStartM = this.truncateDateToMinute(new Date(tripStart));
    const tripEndM = this.truncateDateToMinute(new Date(tripEnd));

    if (from < tripStartM || from > tripEndM) {
      return `${rowLabel}: Time From must be within trip dates (${this.formatDateDisplay(tripStart)} – ${this.formatDateDisplay(tripEnd)}).`;
    }
    if (to < tripStartM || to > tripEndM) {
      return `${rowLabel}: Time To must be within trip dates (${this.formatDateDisplay(tripStart)} – ${this.formatDateDisplay(tripEnd)}).`;
    }
    if (from >= to) {
      return `${rowLabel}: Time From must be before Time To.`;
    }
    return null;
  }

  private formatDateDisplay(date: Date): string {
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      + ' ' + date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  private validateAllRowTimes(): boolean {
    const tripStart = this.selectedTrip?.startDate ? new Date(this.selectedTrip.startDate) : null;
    const tripEnd = this.selectedTrip?.endDate ? new Date(this.selectedTrip.endDate) : null;

    if (!tripStart || !tripEnd) return true;

    for (let i = 0; i < this.handlers.length; i++) {
      const h = this.handlers.at(i);
      const err = this.validateRowTimeRange(h.get('timeFrom')?.value, h.get('timeTo')?.value, `Handler row ${i + 1}`, tripStart, tripEnd);
      if (err) { this.utilityService.openSnackBar(err); return false; }
    }

    for (let i = 0; i < this.equipments.length; i++) {
      const e = this.equipments.at(i);
      const err = this.validateRowTimeRange(e.get('timeFrom')?.value, e.get('timeTo')?.value, `Equipment row ${i + 1}`, tripStart, tripEnd);
      if (err) { this.utilityService.openSnackBar(err); return false; }
    }

    return true;
  }

  // ─── Inline time error helpers (used in template) ────────────────────────────

  getHandlerTimeError(index: number, field: 'timeFrom' | 'timeTo'): string {
    const group = this.handlers.at(index) as FormGroup;
    const ctrl = group?.get(field);
    if (!ctrl?.touched && !ctrl?.dirty) return '';

    if (ctrl?.hasError('required') || !ctrl?.value) return 'This field is required.';

    const tripStart = this.selectedTrip?.startDate ? new Date(this.selectedTrip.startDate) : null;
    const tripEnd = this.selectedTrip?.endDate ? new Date(this.selectedTrip.endDate) : null;

    if (tripStart && tripEnd) {
      const val = this.truncateDateToMinute(new Date(ctrl.value));
      const startM = this.truncateDateToMinute(new Date(tripStart));
      const endM = this.truncateDateToMinute(new Date(tripEnd));

      if (val < startM || val > endM) {
        return `Must be within trip dates (${this.formatDateDisplay(tripStart)} – ${this.formatDateDisplay(tripEnd)}).`;
      }

      if (field === 'timeFrom') {
        const toVal = group.get('timeTo')?.value;
        if (toVal) {
          const toM = this.truncateDateToMinute(new Date(toVal));
          if (val >= toM) return 'Time From must be before Time To.';
        }
      }

      if (field === 'timeTo') {
        const fromVal = group.get('timeFrom')?.value;
        if (fromVal) {
          const fromM = this.truncateDateToMinute(new Date(fromVal));
          if (val <= fromM) return 'Time To must be after Time From.';
        }
      }
    }

    return '';
  }

  getEquipmentTimeError(index: number, field: 'timeFrom' | 'timeTo'): string {
    const group = this.equipments.at(index) as FormGroup;
    const ctrl = group?.get(field);
    if (!ctrl?.touched && !ctrl?.dirty) return '';

    if (ctrl?.hasError('required') || !ctrl?.value) return 'This field is required.';

    const tripStart = this.selectedTrip?.startDate ? new Date(this.selectedTrip.startDate) : null;
    const tripEnd = this.selectedTrip?.endDate ? new Date(this.selectedTrip.endDate) : null;

    if (tripStart && tripEnd) {
      const val = this.truncateDateToMinute(new Date(ctrl.value));
      const startM = this.truncateDateToMinute(new Date(tripStart));
      const endM = this.truncateDateToMinute(new Date(tripEnd));

      if (val < startM || val > endM) {
        return `Must be within trip dates (${this.formatDateDisplay(tripStart)} – ${this.formatDateDisplay(tripEnd)}).`;
      }

      if (field === 'timeFrom') {
        const toVal = group.get('timeTo')?.value;
        if (toVal) {
          const toM = this.truncateDateToMinute(new Date(toVal));
          if (val >= toM) return 'Time From must be before Time To.';
        }
      }

      if (field === 'timeTo') {
        const fromVal = group.get('timeFrom')?.value;
        if (fromVal) {
          const fromM = this.truncateDateToMinute(new Date(fromVal));
          if (val <= fromM) return 'Time To must be after Time From.';
        }
      }
    }

    return '';
  }

  // ─── Handler Events ───────────────────────────────────────────────────────────

  onHandlerChange(event: any, index: number): void {
    const handlerGroup = this.handlers.at(index) as FormGroup;
    const selectedHandlerId = event?.value;

    handlerGroup.patchValue({ employeeCode: '', contact: '' });
    const selectedHandler = this.handlerOptions.find((o) => o.value === selectedHandlerId);
    if (selectedHandler?.data) {
      handlerGroup.patchValue({
        employeeCode: selectedHandler?.data?.employeeCode || selectedHandler?.data?.teamMember || '',
        contact: selectedHandler?.data?.phoneNumber || selectedHandler?.data?.mobile || '',
        roleId: selectedHandler?.data?.roleId || '',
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

    equipmentGroup.patchValue({ equipmentCode: '', quantity: '' });
    const selectedEquipment = this.equipmentOptions.find((o) => o.value === selectedEquipmentId);
    if (selectedEquipment?.data) {
      equipmentGroup.patchValue({
        equipmentId: selectedEquipment.data.id || '',
        equipmentCode: selectedEquipment.data.model || selectedEquipment.data.code || '',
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
      () => { },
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
      filters: {
        status: { codeValue: { in: ['Submitted', 'Allocated', 'Quotation Received'] } }
      },
      include: {
        status: { select: { codeValue: true } },
        vehicleType: { select: { vehicleType: true, capacity: true } },
        vendor: { select: { id: true, name: true, code: true } },
        "vehicle": {
          "select": {
            "nameCode": true
          }
        },
        "driver": {
          "select": {
            "nameCode": true
          }
        },
        tripHandlers: {
          include: {
            tripHandlerDetails: {
              include: {
                employee: { select: { id: true, fullName: true, employeeCode: true } },
                vendor: { select: { id: true, name: true, code: true } },
                role: { select: { id: true, roleName: true } },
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
        tripSheet: {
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
      this.utilityService.openSnackBar('Please select a row to view.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.openViewTripDialog(selected);
  }

  openViewTripDialog(trip: any): void {
    this.viewTripData = trip;
    this.viewTripBidData = null;
    this.viewTripBidError = null;
    this.viewTripBidLoading = false;
    this.showViewTripDialog = true;
    this.loadViewBidSummary(trip?.id);
  }

  closeViewTripDialog(): void {
    this.showViewTripDialog = false;
    this.viewTripData = null;
    this.viewTripBidData = null;
    this.viewTripBidError = null;
    this.viewTripBidLoading = false;
  }

  loadViewBidSummary(tripId: string): void {
    if (!tripId) {
      // No trip id — skip API, fallback will render from row data
      return;
    }
    this.viewTripBidLoading = true;
    this.viewTripBidError = null;

    const endpoint = `${environment.baseUrl}${VENDOR_PORTAL_ENDPOINTS.GET_BID_SUMMARY}/${tripId}`;
    this.commonFunctionService.putApi(endpoint, {}).subscribe({
      next: (res: any) => {
        this.viewTripBidLoading = false;
        this.viewTripBidData = res?.data || null;
        // viewTripBidData === null → fallback panels render from viewTripData
        this.cdr.detectChanges();
      },
      error: () => {
        // On API error silently fall through to fallback — don't block view
        this.viewTripBidLoading = false;
        this.viewTripBidData = null;
        this.cdr.detectChanges();
      },
    });
  }

  // ── Info Detail Popup ────────────────────────────────────────────────────────

  openInfoDetail(type: 'handler' | 'equipment', items: any[], vendorName: string): void {
    this.infoDetailType = type;
    this.infoDetailItems = items || [];
    this.infoDetailVendorName = vendorName;
    this.showInfoDetailPopup = true;
  }

  closeInfoDetail(): void {
    this.showInfoDetailPopup = false;
    this.infoDetailItems = [];
    this.infoDetailVendorName = '';
  }

  // ── Fallback tab count helpers ────────────────────────────────────────────────

  getTotalHandlerDetails(trip: any): number {
    if (!trip?.tripHandlers?.length) return 0;
    return trip.tripHandlers.reduce(
      (acc: number, h: any) => acc + (h.tripHandlerDetails?.length || 0), 0
    );
  }

  getTotalEquipmentDetails(trip: any): number {
    if (!trip?.tripEquipments?.length) return 0;
    return trip.tripEquipments.reduce(
      (acc: number, e: any) => acc + (e.tripEquipmentDetails?.length || 0), 0
    );
  }

  // ── View-mode Bid Helpers ────────────────────────────────────────────────────

  /** Vendors who responded with a non-null response and are interested */
  getViewRespondedCount(vendors: any[]): number {
    return (vendors || []).filter(
      (v) => v.interested === true && v.response !== null
    ).length;
  }

  /** Vendors who declined or have no response */
  getViewDeclinedCount(vendors: any[]): number {
    return (vendors || []).filter(
      (v) => !v.interested || v.response === null
    ).length;
  }

  /**
   * For the matrix table: unique vendors who responded to at least one detail row.
   */
  getViewRespondingVendors(details: any[]): any[] {
    const vendorMap = new Map<string, any>();
    (details || []).forEach((detail) => {
      (detail.vendors || []).forEach((v: any) => {
        if (v.interested === true && v.response !== null && !vendorMap.has(v.vendorId)) {
          vendorMap.set(v.vendorId, v);
        }
      });
    });
    return Array.from(vendorMap.values());
  }

  /** Resolve a vendor's data for a specific detail row */
  getViewVendorForDetail(detail: any, vendorId: string): any {
    return (detail.vendors || []).find((v: any) => v.vendorId === vendorId) || null;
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
    if (this.handlerOwnershipType === 'Own' || this.handlerOwnershipType === 'Dedicated') {
      this.handlers.push(this.fb.group({
        handlerId: ['', Validators.required],
        employeeCode: ['', Validators.required],
        contact: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
        roleId: ['', Validators.required],
        askingPrice: [null],
        timeFrom: [null, Validators.required],
        timeTo: [null, Validators.required],
        location: ['', Validators.required],
      }));
    } else {
      this.handlers.push(this.fb.group({
        handlerCount: [null, [Validators.required, Validators.min(1)]],
        roleId: ['', Validators.required],
        askingPrice: [null],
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
      askingPrice: [null],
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
    const normalised = apiType;
    const option = this.ownershipOptions.find((o) => o.label === normalised);
    return option || null;
  }

  private getOwnershipValueByString(apiType: string): any {
    return this.resolveOwnershipOption(apiType)?.value ?? null;
  }

  // ─── Resource Allocation Dialog ───────────────────────────────────────────────

  openAllocateResourceDialog(row: any): void {
    this.selectedTrip = row;
    if (this.selectedTrip?.status?.codeValue === 'Quotation Received' || this.selectedTrip?.status?.codeValue === 'Quotation Confirmed') {
      this.readOnly = true;
    } else {
      this.readOnly = false;
    }
    this.isEditableV = row?.ownershipType;
    this.isEditableH = row?.tripHandlers?.length > 0;
    this.isEditableE = row?.tripEquipments?.length > 0;
    this.initResourceAllocation(row);
  }

  initResourceAllocation(existingData?: any): void {
    this.resourceAllocationForm = this.fb.group({
      // Vehicle fields
      ownershipType: [''],
      vehicleId: [''],
      vendorId: [''],
      driverId: [''],
      settlementId: [''],
      vehicleAskingPrice: [null],
      lastResponseDate: [null],
      vehicleRemarks: [''],
      vendors: this.fb.array([]),

      // Handler fields
      handlerOwnershipType: [''],
      handlerVendorId: [''],
      handlerRemarks: [''],
      handlers: this.fb.array([]),
      handlerVendors: this.fb.array([]),

      // Equipment fields
      equipmentOwnershipType: [''],
      equipmentVendorId: [''],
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
    this.loadRoleOptions();
  }

  // ─── Prefill (Edit Mode) ──────────────────────────────────────────────────────

  patchExistingData(data: any): void {
    if (!data) return;

    // ══════════════════════════════════════════════════════════════════════════
    // Vehicle Tab
    // ══════════════════════════════════════════════════════════════════════════
    if (data.ownershipType) {
      this.vehicleOwnershipType = data.ownershipType;
      const rootOption = this.ownershipOptions.find((o) => o.label === data.ownershipType);
      this.resourceAllocationForm.get('ownershipType')?.setValue(rootOption?.value);

      if (this.vehicleOwnershipType === 'Own' && data.tripSheet) {
        this.vehicleOptions = [{
          label: data.tripSheet.vehicle?.vehicleNumber || 'N/A',
          value: data.tripSheet.vehicleId,
          data: data.tripSheet,
        }];
        this.driverOptions = [{
          label: data.tripSheet.driver?.nameCode || 'N/A',
          value: data.tripSheet.driverId,
        }];
        this.resourceAllocationForm.patchValue({
          vehicleId: data.tripSheet.vehicleId,
          driverId: data.tripSheet.driverId,
          settlementId: data.tripSheet.id,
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

      } else if (this.vehicleOwnershipType === 'Dedicated') {
        const vendorId = data.vendorId;
        this.selectedDedicatedVehicleVendor = vendorId;

        if (vendorId && data.vendor && !this.dedicatedVendorOptions.find((o: any) => o.value === vendorId)) {
          this.dedicatedVendorOptions = [{
            label: data.vendor.name || data.vendor.nameCode || 'N/A',
            value: vendorId,
            data: data.vendor,
          }];
        }

        if (data.vehicleId && data.vehicle) {
          this.vehicleOptions = [{
            label: data.vehicle.nameCode || 'N/A',
            value: data.vehicleId,
            data: {
              vehicleId: data.vehicleId,
              driverId: data.driverId,
              driver: data.driver,
            },
          }];
        }

        if (data.driverId && data.driver) {
          this.driverOptions = [{
            label: data.driver.nameCode || 'N/A',
            value: data.driverId,
          }];
        }

        this.resourceAllocationForm.patchValue({
          vendorId: vendorId,
          vehicleId: data.vehicleId,
          driverId: data.driverId,
        });
      }
    }

    // ══════════════════════════════════════════════════════════════════════════
    // Handler Tab
    // ══════════════════════════════════════════════════════════════════════════
    if (data.tripHandlers?.length > 0) {
      const handlerHeader = data.tripHandlers[0];
      if (handlerHeader.ownershipType) {
        this.handlerOwnershipType = handlerHeader.ownershipType;
        const hOption = this.ownershipOptions.find((o) => o.label === handlerHeader.ownershipType);
        this.resourceAllocationForm.get('handlerOwnershipType')?.setValue(hOption?.value);
      }

      const rawHandlerDetails: any[] = handlerHeader.tripHandlerDetails || [];

      const uniqueHandlerDetails = this.deduplicateDetails(rawHandlerDetails, (det) =>
        this.handlerOwnershipType === 'Own'
          ? `${det.employeeId}|${det.location}|${det.timeFrom}|${det.timeTo}`
          : this.handlerOwnershipType === 'Dedicated'
            ? `${det.teamMemberId}|${det.location}|${det.timeFrom}|${det.timeTo}`
            : `${det.handlerCount}|${det.location}|${det.timeFrom}|${det.timeTo}`,
      );

      if (uniqueHandlerDetails.length > 0) {
        this.handlers.clear();

        if (this.handlerOwnershipType === 'Own') {
          const seeded = uniqueHandlerDetails
            .filter((det) => det.employeeId && det.employee)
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
              roleId: [det.roleId || '', Validators.required],
              askingPrice: [det.askingPrice ?? null],
              timeFrom: [this.parseDate(det.timeFrom), Validators.required],
              timeTo: [this.parseDate(det.timeTo), Validators.required],
              location: [det.location || '', Validators.required],
            }));
          });

        } else if (this.handlerOwnershipType === 'Dedicated') {
          const handlerVendorId = rawHandlerDetails[0]?.vendorId;
          if (handlerVendorId) {
            this.selectedDedicatedHandlerVendor = handlerVendorId;
            this.resourceAllocationForm.get('handlerVendorId')?.setValue(handlerVendorId);
          }

          this.loadAllDedicatedVendors(() => {
            const vendor = this.dedicatedVendorOptions.find((o: any) => o.value === handlerVendorId);
            const vendorTeams: any[] = vendor?.data?.vendorTeams ?? [];

            this.handlerOptions = vendorTeams.map((t: any) => ({
              data: t,
              label: `${t.firstName} ${t.lastName} (${t.teamMember})`,
              value: t.id,
            }));

            this.handlers.clear();
            uniqueHandlerDetails.forEach((det: any) => {
              const teamMember = this.handlerOptions.find((o: any) => o.value === det.teamMemberId);
              this.handlers.push(this.fb.group({
                handlerId: [det.teamMemberId || '', Validators.required],
                id: [det.id || ''],
                employeeCode: [teamMember?.data?.teamMember || ''],
                contact: [det.contact || teamMember?.data?.mobile || '', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
                roleId: [det.roleId || '', Validators.required],
                askingPrice: [det.askingPrice ?? null],
                timeFrom: [this.parseDate(det.timeFrom), Validators.required],
                timeTo: [this.parseDate(det.timeTo), Validators.required],
                location: [det.location || '', Validators.required],
              }));
            });
            this.cdr.detectChanges();
          });

        } else {
          uniqueHandlerDetails.forEach((det: any) => {
            this.handlers.push(this.fb.group({
              handlerCount: [det.handlerCount ?? null, [Validators.required, Validators.min(1)]],
              id: [det.id || ''],
              roleId: [det.roleId || '', Validators.required],
              askingPrice: [det.askingPrice ?? null],
              timeFrom: [this.parseDate(det.timeFrom), Validators.required],
              timeTo: [this.parseDate(det.timeTo), Validators.required],
              location: [det.location || '', Validators.required],
            }));
          });
        }
      }

      if (this.handlerOwnershipType === 'Market' && handlerHeader.bidHeader?.length > 0) {
        const bid = handlerHeader.bidHeader[0];
        this.resourceAllocationForm.patchValue({ handlerRemarks: bid.remark ?? '' });
        this.fillVendorArray(this.handlerVendors, bid.bidSuppliers || []);
      }
    }

    // ══════════════════════════════════════════════════════════════════════════
    // Equipment Tab
    // ══════════════════════════════════════════════════════════════════════════
    if (data.tripEquipments?.length > 0) {
      const equipHeader = data.tripEquipments[0];
      if (equipHeader.ownershipType) {
        this.equipmentOwnershipType = equipHeader.ownershipType;
        const eOption = this.ownershipOptions.find((o) => o.label === equipHeader.ownershipType);
        this.resourceAllocationForm.get('equipmentOwnershipType')?.setValue(eOption?.value);
      }

      if (this.equipmentOwnershipType === 'Dedicated') {
        const equipVendorId = equipHeader.tripEquipmentDetails?.[0]?.vendorId ?? data.vendorId;
        if (equipVendorId) {
          this.selectedDedicatedEquipmentVendor = equipVendorId;
          this.resourceAllocationForm.get('equipmentVendorId')?.setValue(equipVendorId);
        }
      }

      const rawEquipDetails: any[] = equipHeader.tripEquipmentDetails || [];
      const uniqueEquipDetails = this.deduplicateDetails(rawEquipDetails, (det) =>
        this.equipmentOwnershipType === 'Dedicated'
          ? `${det.vendorEquipmentId}|${det.location}|${det.quantity}|${det.timeFrom}|${det.timeTo}`
          : `${det.equipmentId}|${det.location}|${det.quantity}|${det.timeFrom}|${det.timeTo}`,
      );

      if (uniqueEquipDetails.length > 0) {
        if (this.equipmentOwnershipType === 'Dedicated') {
          const equipVendorId = equipHeader.tripEquipmentDetails?.[0]?.vendorId ?? data.vendorId;
          this.loadAllDedicatedVendors(() => {
            const vendor = this.dedicatedVendorOptions.find((o: any) => o.value === equipVendorId);
            const vendorEquipments: any[] = vendor?.data?.vendorEquipments ?? [];

            this.equipmentOptions = vendorEquipments.map((e: any) => ({
              data: e,
              label: e.equipmentName + (e.model ? ' (' + e.model + ')' : ''),
              value: e.id,
            }));

            this.equipments.clear();
            uniqueEquipDetails.forEach((det: any) => {
              const vendorEquip = this.equipmentOptions.find((o: any) => o.value === det.vendorEquipmentId);
              this.equipments.push(this.fb.group({
                equipmentId: [det.vendorEquipmentId || '', Validators.required],
                id: [det.id || ''],
                equipmentCode: [vendorEquip?.data?.model || ''],
                quantity: [det.quantity ?? 1, [Validators.required, Validators.min(1)]],
                askingPrice: [det.askingPrice ?? null],
                timeFrom: [this.parseDate(det.timeFrom), Validators.required],
                timeTo: [this.parseDate(det.timeTo), Validators.required],
                location: [det.location || '', Validators.required],
              }));
            });
            this.cdr.detectChanges();
          });
        } else {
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
              askingPrice: [det.askingPrice ?? null],
              timeFrom: [this.parseDate(det.timeFrom), Validators.required],
              timeTo: [this.parseDate(det.timeTo), Validators.required],
              location: [det.location || '', Validators.required],
            }));
          });
        }
      }

      if (this.equipmentOwnershipType === 'Market' && equipHeader.bidHeader?.length > 0) {
        const bid = equipHeader.bidHeader[0];
        this.resourceAllocationForm.patchValue({ equipmentRemarks: bid.remark ?? '' });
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
    this.vehicleOptions = [];
    this.driverOptions = [];
    this.resourceAllocationForm.get('vendorId')?.reset();
    this.resourceAllocationForm.get('vehicleId')?.reset();
    this.resourceAllocationForm.get('driverId')?.reset();
    while (this.vendors.length > 0) this.vendors.removeAt(0);
    if (this.vehicleOwnershipType === 'Own') this.loadVehicle();
    if (this.vehicleOwnershipType === 'Market') this.loadAllVendorsInto(this.vendors);
    if (this.vehicleOwnershipType === 'Dedicated') this.loadAllDedicatedVendors();
  }

  onHandlerOwnershipTypeChange(event: any): void {
    if (this.isEditableH) return;
    const selectedOption = this.ownershipOptions.find((o) => o.value === event?.value);
    this.handlerOwnershipType = selectedOption?.label || '';
    this.handlerOptions = [];
    this.resourceAllocationForm.get('handlerVendorId')?.reset();
    while (this.handlers.length > 0) this.handlers.removeAt(0);
    while (this.handlerVendors.length > 0) this.handlerVendors.removeAt(0);
    if (this.handlerOwnershipType === 'Market') this.loadAllVendorsInto(this.handlerVendors);
    if (this.handlerOwnershipType === 'Dedicated') {
      this.loadAllDedicatedVendors();
    }
    if (this.handlerOwnershipType === 'Own') {
      this.loadHandler();
    }
    if (this.handlers.length === 0) {
      this.addHandler();
    }
  }

  onEquipmentOwnershipTypeChange(event: any): void {
    if (this.isEditableE) return;
    const selectedOption = this.ownershipOptions.find((o) => o.value === event?.value);
    this.equipmentOwnershipType = selectedOption?.label || '';
    this.equipmentOptions = [];
    this.selectedDedicatedEquipmentVendor = null;
    this.resourceAllocationForm.get('equipmentVendorId')?.reset();
    while (this.equipments.length > 0) this.equipments.removeAt(0);
    while (this.equipmentVendors.length > 0) this.equipmentVendors.removeAt(0);
    if (this.equipmentOwnershipType === 'Market') { this.loadAllVendorsInto(this.equipmentVendors); this.loadEquipment(); }
    if (this.equipmentOwnershipType === 'Dedicated') this.loadAllDedicatedVendors();
    if (this.equipmentOwnershipType === 'Own') this.loadEquipment();
    if (this.equipments.length === 0) {
      this.addEquipment();
    }
  }

  // ─── Vehicle / Driver Loading ─────────────────────────────────────────────────

  onVehicleFilter(event: any): void { this.loadVehicle(event?.filter ?? ''); }

  private loadVehicle(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + TRIPSHEET_ENDPOINTS.GET_ALL;
    const payload: any = {
      page: 1, limit: 25, sortBy: 'vehicle.vehicleNumber', sortOrder: 'asc',
      filters: { vehicle: { ownershipType: { codeValue: 'Own' } }, status: { codeValue: 'Created' } },
      include: {
        vehicle: { select: { vehicleNumber: true } },
        driver: { select: { nameCode: true } },
        status: { select: { codeValue: true } },
        shipPoint: { select: { nameCode: true } },
      },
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
    const driverObj = selectedSettlement?.drivers?.length && selectedSettlement?.drivers[0] || {};
    const driverId = selectedSettlement?.driverId || driverObj?.id || '';
    const driverNameCode = selectedSettlement?.driver?.nameCode || driverObj?.nameCode || '';
    if (selectedSettlement) {
      this.driverOptions = [{ label: driverNameCode, value: driverId }];
      this.resourceAllocationForm.controls['driverId']?.setValue(driverId);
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

  private markAllRowsTouched(): void {
    [
      'ownershipType', 'vehicleId', 'vendorId', 'driverId', 'lastResponseDate',
      'handlerOwnershipType', 'handlerVendorId',
      'equipmentOwnershipType', 'equipmentVendorId',
    ].forEach(field => this.resourceAllocationForm.get(field)?.markAsTouched());

    this.handlers.controls.forEach((c) =>
      Object.keys((c as FormGroup).controls).forEach((k) => c.get(k)?.markAsTouched())
    );
    this.equipments.controls.forEach((c) =>
      Object.keys((c as FormGroup).controls).forEach((k) => c.get(k)?.markAsTouched())
    );
    // Also mark handler/equipment ownership type fields
    this.resourceAllocationForm.get('handlerOwnershipType')?.markAsTouched();
    this.resourceAllocationForm.get('equipmentOwnershipType')?.markAsTouched();
  }

  private validateHandlerMandatoryFields(): string | null {
    for (let i = 0; i < this.handlers.length; i++) {
      const group = this.handlers.at(i) as FormGroup;
      if (this.handlerOwnershipType === 'Own' || this.handlerOwnershipType === 'Dedicated') {
        if (!group.get('handlerId')?.value)
          return `Handler row ${i + 1}: Handler Name is required.`;
        if (!group.get('roleId')?.value)
          return `Handler row ${i + 1}: Role is required.`;
        if (!group.get('timeFrom')?.value)
          return `Handler row ${i + 1}: Time From is required.`;
        if (!group.get('timeTo')?.value)
          return `Handler row ${i + 1}: Time To is required.`;
        if (!group.get('location')?.value)
          return `Handler row ${i + 1}: Location is required.`;
      } else {
        // Market
        if (!group.get('handlerCount')?.value || group.get('handlerCount')?.value < 1)
          return `Handler row ${i + 1}: Handler Count is required and must be at least 1.`;
        if (!group.get('roleId')?.value)
          return `Handler row ${i + 1}: Role is required.`;
        const hAskingPrice = group.get('askingPrice')?.value;
        if (hAskingPrice === null || hAskingPrice === '' || hAskingPrice === undefined)
          return `Handler row ${i + 1}: Asking Price is required.`;
        if (!group.get('timeFrom')?.value)
          return `Handler row ${i + 1}: Time From is required.`;
        if (!group.get('timeTo')?.value)
          return `Handler row ${i + 1}: Time To is required.`;
        if (!group.get('location')?.value)
          return `Handler row ${i + 1}: Location is required.`;
      }
    }
    return null;
  }

  private validateEquipmentMandatoryFields(): string | null {
    for (let i = 0; i < this.equipments.length; i++) {
      const group = this.equipments.at(i) as FormGroup;
      if (!group.get('equipmentId')?.value)
        return `Equipment row ${i + 1}: Equipment Name is required.`;
      if (!group.get('quantity')?.value || group.get('quantity')?.value < 1)
        return `Equipment row ${i + 1}: Quantity is required and must be at least 1.`;
      if (this.equipmentOwnershipType === 'Market') {
        const eAskingPrice = group.get('askingPrice')?.value;
        if (eAskingPrice === null || eAskingPrice === '' || eAskingPrice === undefined)
          return `Equipment row ${i + 1}: Asking Price is required.`;
      }
      if (!group.get('timeFrom')?.value)
        return `Equipment row ${i + 1}: Time From is required.`;
      if (!group.get('timeTo')?.value)
        return `Equipment row ${i + 1}: Time To is required.`;
      if (!group.get('location')?.value)
        return `Equipment row ${i + 1}: Location is required.`;
    }
    return null;
  }

  validateResourceAllocation(): boolean {
    this.markAllRowsTouched();

    // ── At least one ownership type must be selected ──────────────────────────
    if (!this.vehicleOwnershipType && !this.handlerOwnershipType && !this.equipmentOwnershipType) {
      this.utilityService.openSnackBar('Please select at least one Ownership Type (Vehicle, Handler, or Equipment) before submitting.');
      return false;
    }

    // ── Vehicle Tab Validation ────────────────────────────────────────────────
    if (this.vehicleOwnershipType === 'Own') {
      if (!this.resourceAllocationForm.get('vehicleId')?.value) {
        this.resourceAllocationForm.get('vehicleId')?.markAsTouched();
        this.utilityService.openSnackBar('Vehicle tab: Vehicle is required.');
        return false;
      }
      if (!this.resourceAllocationForm.get('driverId')?.value) {
        this.resourceAllocationForm.get('driverId')?.markAsTouched();
        this.utilityService.openSnackBar('Vehicle tab: Driver is required. Please select a vehicle with an assigned driver.');
        return false;
      }
      if (!this.resourceAllocationForm.get('settlementId')?.value) {
        this.utilityService.openSnackBar('Vehicle tab: Please select a valid vehicle to auto-assign the settlement.');
        return false;
      }
    }

    if (this.vehicleOwnershipType === 'Dedicated') {
      if (!this.resourceAllocationForm.get('vendorId')?.value) {
        this.resourceAllocationForm.get('vendorId')?.markAsTouched();
        this.utilityService.openSnackBar('Vehicle tab: Vendor is required.');
        return false;
      }
      if (!this.resourceAllocationForm.get('vehicleId')?.value) {
        this.resourceAllocationForm.get('vehicleId')?.markAsTouched();
        this.utilityService.openSnackBar('Vehicle tab: Vehicle is required.');
        return false;
      }
      if (!this.resourceAllocationForm.get('driverId')?.value) {
        this.resourceAllocationForm.get('driverId')?.markAsTouched();
        this.utilityService.openSnackBar('Vehicle tab: Driver is required.');
        return false;
      }
    }

    if (this.vehicleOwnershipType === 'Market') {
      if (!this.resourceAllocationForm.get('lastResponseDate')?.value) {
        this.resourceAllocationForm.get('lastResponseDate')?.markAsTouched();
        this.utilityService.openSnackBar('Vehicle tab: Last Response Date & Time is required.');
        return false;
      }
      if (this.resourceAllocationForm.get('vehicleAskingPrice')?.value === null
        || this.resourceAllocationForm.get('vehicleAskingPrice')?.value === ''
        || this.resourceAllocationForm.get('vehicleAskingPrice')?.value === undefined) {
        this.resourceAllocationForm.get('vehicleAskingPrice')?.markAsTouched();
        this.utilityService.openSnackBar('Vehicle tab: Asking Price is required.');
        return false;
      }
      if (this.vendors.length === 0) {
        this.utilityService.openSnackBar('Vehicle tab: At least one vendor is required for Market ownership.');
        return false;
      }
    }

    // ── Handler Tab Validation ────────────────────────────────────────────────
    if (this.handlerOwnershipType) {
      if (this.handlerOwnershipType === 'Dedicated' && !this.resourceAllocationForm.get('handlerVendorId')?.value) {
        this.resourceAllocationForm.get('handlerVendorId')?.markAsTouched();
        this.utilityService.openSnackBar('Handler tab: Vendor is required for Dedicated ownership.');
        return false;
      }
      if (this.handlerOwnershipType === 'Market') {
        if (!this.resourceAllocationForm.get('lastResponseDate')?.value) {
          this.resourceAllocationForm.get('lastResponseDate')?.markAsTouched();
          this.utilityService.openSnackBar('Handler tab: Last Response Date & Time is required.');
          return false;
        }
        if (this.handlerVendors.length === 0) {
          this.utilityService.openSnackBar('Handler tab: At least one vendor/supplier is required for Market ownership.');
          return false;
        }
      }
      if (this.handlers.length === 0) {
        this.utilityService.openSnackBar('Handler tab: Please add at least one handler row.');
        return false;
      }
    }

    // ── Equipment Tab Validation ──────────────────────────────────────────────
    if (this.equipmentOwnershipType) {
      if (this.equipmentOwnershipType === 'Dedicated' && !this.resourceAllocationForm.get('equipmentVendorId')?.value) {
        this.resourceAllocationForm.get('equipmentVendorId')?.markAsTouched();
        this.utilityService.openSnackBar('Equipment tab: Vendor is required for Dedicated ownership.');
        return false;
      }
      if (this.equipmentOwnershipType === 'Market') {
        if (!this.resourceAllocationForm.get('lastResponseDate')?.value) {
          this.resourceAllocationForm.get('lastResponseDate')?.markAsTouched();
          this.utilityService.openSnackBar('Equipment tab: Last Response Date & Time is required.');
          return false;
        }
        if (this.equipmentVendors.length === 0) {
          this.utilityService.openSnackBar('Equipment tab: At least one vendor/supplier is required for Market ownership.');
          return false;
        }
      }
      if (this.equipments.length === 0) {
        this.utilityService.openSnackBar('Equipment tab: Please add at least one equipment row.');
        return false;
      }
    }

    // ── Row-level Mandatory Fields ────────────────────────────────────────────
    const handlerErr = this.validateHandlerMandatoryFields();
    if (handlerErr) { this.utilityService.openSnackBar(handlerErr); return false; }

    const equipErr = this.validateEquipmentMandatoryFields();
    if (equipErr) { this.utilityService.openSnackBar(equipErr); return false; }

    // ── Duplicate Row Checks ──────────────────────────────────────────────────
    if (this.handlerOwnershipType && this.hasDuplicateHandlers()) {
      this.utilityService.openSnackBar('Duplicate handler rows are not allowed (same Role, Time From, Time To, and Location).');
      return false;
    }

    if (this.equipmentOwnershipType && this.hasDuplicateEquipment()) {
      this.utilityService.openSnackBar('Duplicate equipment rows are not allowed (same Equipment, Time From, Time To, and Location).');
      return false;
    }

    // ── Time Range Validation ─────────────────────────────────────────────────
    if (!this.validateAllRowTimes()) return false;

    return true;
  }

  // ─── Payload Builders ─────────────────────────────────────────────────────────

  private buildHandlersPayload(): any {
    const formValue = this.resourceAllocationForm.value;

    if (this.handlerOwnershipType === 'Own' || this.handlerOwnershipType === 'Dedicated') {
      let obj: any = {
        ownershipType: this.handlerOwnershipType,
        details: formValue.handlers.map((h: any) => ({
          // id: h.id,
          employeeId: h.handlerId,
          employeeCode: h.employeeCode,
          contact: h.contact,
          roleId: h.roleId,
          askingPrice: h.askingPrice || 0,
          location: h.location,
          timeFrom: this.toISOString(h.timeFrom),
          timeTo: this.toISOString(h.timeTo),
        })),
      };
      if (this.handlerOwnershipType === 'Dedicated') {
        obj.vendorId = this.selectedDedicatedHandlerVendor;
      }
      return obj;
    } else if (this.handlerOwnershipType) {
      return {
        ownershipType: this.handlerOwnershipType,
        remarks: formValue.handlerRemarks || '',
        details: formValue.handlers.map((h: any) => ({
          handlerCount: h.handlerCount,
          // id: h.id,
          roleId: h.roleId,
          askingPrice: h.askingPrice || 0,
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
        })),
      };
    }
    return [];
  }

  private buildEquipmentsPayload(): any {
    const formValue = this.resourceAllocationForm.value;
    if (this.equipmentOwnershipType === 'Own' || this.equipmentOwnershipType === 'Dedicated') {
      let obj: any = {
        ownershipType: this.equipmentOwnershipType,
        details: formValue.equipments.map((e: any) => ({
          // id: e.id || '',
          ...(this.equipmentOwnershipType === 'Dedicated'
            ? { vendorEquipmentId: e.equipmentId }
            : { equipmentId: e.equipmentId }),
          equipmentCode: e.equipmentCode,
          quantity: e.quantity,
          askingPrice: e.askingPrice || 0,
          location: e.location,
          timeFrom: this.toISOString(e.timeFrom),
          timeTo: this.toISOString(e.timeTo),
        })),
      };
      if (this.equipmentOwnershipType === 'Dedicated') {
        obj.vendorId = this.selectedDedicatedEquipmentVendor;
      }
      return obj;
    } else if (this.equipmentOwnershipType) {
      return {
        ownershipType: this.equipmentOwnershipType,
        remarks: formValue.equipmentRemarks || '',
        details: formValue.equipments.map((e: any) => ({
          equipmentId: e.equipmentId,
          // id: e.id,
          equipmentCode: e.equipmentCode,
          quantity: e.quantity,
          askingPrice: e.askingPrice || 0,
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
        })),
      };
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
    if (this.vehicleOwnershipType === 'Own') payload.tripSheetId = formValue.settlementId;
    if (this.vehicleOwnershipType === 'Dedicated') {
      payload.vehicleSuppliers = {
        driverId: formValue.driverId,
        vendorId: formValue.vendorId,
        vehicleId: formValue.vehicleId,
        ownershipType: this.vehicleOwnershipType,
      };
    }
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
          bidSupplierPhone: v.contactPersonPhone,
        })),
      };
    }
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
        suppliers: formValue.vendors.map((v: any) => ({
          vendorId: v.vendorId,
          vendorCode: v.vendorCode,
          vendorName: v.vendorName,
          vendorAddress: v.vendorAddress,
          bidSupplierName: v.contactPersonName,
          bidSupplierEmail: v.contactPersonEmail,
          bidSupplierPhone: v.contactPersonPhone,
        })),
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
      next: () => {
        this.utilityService.openSnackBar('Resources allocated successfully!');
        this.closeAllocateResourceDialog();
        this.getData(this.lastPayload);
      },
      error: (error: any) => {
        this.utilityService.openSnackBar(error?.error?.message || 'Error allocating resources. Please try again.');
      },
    });
  }


  onSelectionChange(event: any): void {
    this.selectedRow = event;
    if (this.selectedRow?.status?.codeValue) {
      this.enableReleaseButton = true;
    } else {
      this.enableReleaseButton = false;
    }
    this.cdr.detectChanges();
  }

  release(row: any) {
    const id = row?.id;

    if (!id) {
      this.utilityService.openSnackBar('Please select row to Release.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to Release?`,
      header: 'Release Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.orgService.release(id).subscribe({
          next: (res: any) => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar(res.message || 'Released successfully!');
          },
          error: (err) => {
            this.utilityService.openSnackBar(err?.error?.message || 'Error releasing. Please try again');
          }
        });
      },
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // BID RESPONSE DIALOG METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  openViewBidResponseDialog(row: any): void {
    const selected = Array.isArray(row) ? row[0] : row;
    this.selectedTrip = selected;
    if (this.selectedTrip?.status?.codeValue === 'Quotation Confirmed' || this.selectedTrip?.status?.codeValue === 'Quotation Received') {
      this.readOnly = false;
    } else {
      this.readOnly = true;
    }

    if (this.readOnly) {
      this.utilityService.openSnackBar('Quotation not received.');
      return;
    }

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

  loadBidSummary(tripId: string): void {
    if (!tripId) { this.bidSummaryError = 'Trip ID not found.'; return; }
    this.bidSummaryLoading = true;
    this.bidSummaryError = null;

    const endpoint = `${environment.baseUrl}${VENDOR_PORTAL_ENDPOINTS.GET_BID_SUMMARY}/${tripId}`;
    this.commonFunctionService.putApi(endpoint, {}).subscribe({
      next: (res: any) => {
        this.bidSummaryLoading = false;
        this.bidSummaryData = res?.data || null;
        if (!this.bidSummaryData) {
          this.bidSummaryError = 'No bid data returned.';
        } else {
          // ── Pre-populate confirmed selections from API ──────────────────────

          // Vehicle: match selectedVendorId → bidSupplierId
          if (this.bidSummaryData.vehicle?.selectedVendorId) {
            const matched = (this.bidSummaryData.vehicle.vendors || [])
              .find((v: any) => v.vendorId === this.bidSummaryData.vehicle.selectedVendorId);
            this.selectedVehicleVendor = matched?.bidSupplierId || null;
          }

          // Handler details: per-row selectedVendorId → bidSupplierId
          (this.bidSummaryData.handler?.details || []).forEach((detail: any) => {
            if (detail.selectedVendorId) {
              const matched = (detail.vendors || [])
                .find((v: any) => v.vendorId === detail.selectedVendorId);
              if (matched) {
                this.selectedHandlerVendors = {
                  ...this.selectedHandlerVendors,
                  [detail.detailId]: matched.bidSupplierId,
                };
              }
            }
          });

          // Equipment details: per-row selectedVendorId → bidSupplierId
          (this.bidSummaryData.equipment?.details || []).forEach((detail: any) => {
            if (detail.selectedVendorId) {
              const matched = (detail.vendors || [])
                .find((v: any) => v.vendorId === detail.selectedVendorId);
              if (matched) {
                this.selectedEquipmentVendors = {
                  ...this.selectedEquipmentVendors,
                  [detail.detailId]: matched.bidSupplierId,
                };
              }
            }
          });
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

  // ─── Bid Confirmation Lock Helpers ────────────────────────────────────────────

  isVehicleConfirmed(): boolean {
    return !!this.bidSummaryData?.vehicle?.selectedVendorId;
  }

  isHandlerConfirmed(): boolean {
    return (this.bidSummaryData?.handler?.details || []).some((d: any) => !!d.selectedVendorId);
  }

  isEquipmentConfirmed(): boolean {
    return (this.bidSummaryData?.equipment?.details || []).some((d: any) => !!d.selectedVendorId);
  }

  // ─── Bid Deadline Helpers ─────────────────────────────────────────────────────

  /**
   * Returns true when the current time is at or past the given deadline.
   * If no deadline is set, we do NOT restrict (returns true = open).
   */
  isBidDeadlinePassed(lastResponseDate: any): boolean {
    if (!lastResponseDate) return true;
    return new Date() >= new Date(lastResponseDate);
  }

  /** Vehicle tab: deadline passed AND not already vendor-confirmed */
  isVehicleBidSelectable(): boolean {
    return this.isBidDeadlinePassed(this.bidSummaryData?.vehicle?.lastResponseDate)
      && !this.isVehicleConfirmed();
  }

  /** Handler tab: deadline passed (per-row confirmed lock is handled separately) */
  isHandlerBidSelectable(): boolean {
    return this.isBidDeadlinePassed(this.bidSummaryData?.handler?.lastResponseDate);
  }

  /** Equipment tab: deadline passed (per-row confirmed lock is handled separately) */
  isEquipmentBidSelectable(): boolean {
    return this.isBidDeadlinePassed(this.bidSummaryData?.equipment?.lastResponseDate);
  }

  /**
   * True only when there is at least one selection AND every selected
   * section's deadline has already passed.
   */
  canConfirmBidSelection(): boolean {
    if (!this.hasAnyBidSelection()) return false;

    if (this.selectedVehicleVendor
      && !this.isBidDeadlinePassed(this.bidSummaryData?.vehicle?.lastResponseDate)) {
      return false;
    }
    if (this.getSelectedCount(this.selectedHandlerVendors) > 0
      && !this.isHandlerBidSelectable()) {
      return false;
    }
    if (this.getSelectedCount(this.selectedEquipmentVendors) > 0
      && !this.isEquipmentBidSelectable()) {
      return false;
    }
    return true;
  }

  // ─── Bid Selection Helpers ────────────────────────────────────────────────────

  selectVendorForDetail(type: string, detailId: string, bidSupplierId: string): void {
    // Guard: only allow selection after deadline has passed
    if (type === 'handler' && !this.isHandlerBidSelectable()) return;
    if (type === 'equipment' && !this.isEquipmentBidSelectable()) return;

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

  getVendorForDetail(detail: any, vendorId: string): any {
    return (detail.vendors || []).find((v: any) => v.vendorId === vendorId) || null;
  }

  getRespondedCount(vendors: any[]): number {
    return (vendors || []).filter((v) => v.response !== null && v.interested).length;
  }

  getDeclinedCount(vendors: any[]): number {
    return (vendors || []).filter((v) => !v.interested || v.response === null).length;
  }

  getRankClass(ranking: string): string {
    if (!ranking) return 'brd-rank--default';
    if (ranking === 'L1') return 'brd-rank--gold';
    if (ranking === 'L2') return 'brd-rank--silver';
    return 'brd-rank--bronze';
  }

  confirmBidSelection(): void {
    if (!this.canConfirmBidSelection()) {
      this.utilityService.openSnackBar(
        !this.hasAnyBidSelection()
          ? 'Please select at least one vendor before confirming.'
          : 'Cannot confirm — response deadline has not yet passed for the selected section(s).'
      );
      return;
    }

    const payload: any = { tripId: this.selectedTrip?.id };

    if (this.selectedVehicleVendor) {
      payload.vehicle = { bidSupplierId: this.selectedVehicleVendor };
    }

    if (this.getSelectedCount(this.selectedHandlerVendors) > 0) {
      const [bidSupplierId, detailIds] = this.groupBySupplier(this.selectedHandlerVendors);
      payload.handler = { bidSupplierId, detailIds };
    }

    if (this.getSelectedCount(this.selectedEquipmentVendors) > 0) {
      const [bidSupplierId, detailIds] = this.groupBySupplier(this.selectedEquipmentVendors);
      payload.equipment = { bidSupplierId, detailIds };
    }

    const confirmEndpoint = `${environment.baseUrl}${VENDOR_PORTAL_ENDPOINTS.SELECT_SUPPLIER}/${payload?.tripId}`;
    this.commonFunctionService.putApi(confirmEndpoint, payload).subscribe({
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

  private groupBySupplier(vendors: Record<string, string>): [string, string[]] {
    const grouped = Object.entries(vendors).reduce((acc, [detailId, bidSupplierId]) => {
      if (!acc[bidSupplierId]) acc[bidSupplierId] = [];
      acc[bidSupplierId].push(detailId);
      return acc;
    }, {} as Record<string, string[]>);

    const [bidSupplierId, detailIds] = Object.entries(grouped)[0];
    return [bidSupplierId, detailIds];
  }
}