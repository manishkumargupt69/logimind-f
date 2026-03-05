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

  constructor(private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {}

  // ─── Table State ──────────────────────────────────────────────────────────────
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = {
    page: 1,
    limit: 25,
    search: '',
    sortBy: '',
    sortOrder: '',
  };

  // ─── Toolbar Permissions ──────────────────────────────────────────────────────
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showAllocateResource = false;

  // ─── Resource Allocation State ────────────────────────────────────────────────
  selectedTrip: any = {};
  resourceAllocationForm!: FormGroup;
  openResourceAllocationDialog = false;

  /**
   * True when opening the dialog for a trip that already has allocation data.
   * In edit mode, ownership-type dropdowns are locked (read-only).
   */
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

  // ─── Ownership Type Trackers (per tab) ───────────────────────────────────────
  vehicleOwnershipType: string = '';
  handlerOwnershipType: string = '';
  equipmentOwnershipType: string = '';

  /** Legacy alias for template compatibility */
  get ownershipType(): string {
    return this.vehicleOwnershipType;
  }

  // ─── Module / Component ───────────────────────────────────────────────────────
  moduleName = '';
  componentName = '';

  // ─── Grid Config ──────────────────────────────────────────────────────────────
  columnDefs = [];

  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true,
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true,
    },
  };

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.orgService.getTrip(finalPayload);
  };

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
      {
        label: this.selectedTrip.source,
        value: this.selectedTrip.source
      },
      {
        label: this.selectedTrip.destination,
        value: this.selectedTrip.destination
      }
    ];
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

  private hasDuplicateHandlers(): boolean {
    const handlerIds = this.handlers.controls
      .map((control) => control.get('handlerId')?.value)
      .filter((id) => id);
    return handlerIds.length !== new Set(handlerIds).size;
  }

  private hasDuplicateEquipment(): boolean {
    const equipmentIds = this.equipments.controls
      .map((control) => control.get('equipmentId')?.value)
      .filter((id) => id);
    return equipmentIds.length !== new Set(equipmentIds).size;
  }

  // ─── Last-Row Validation ──────────────────────────────────────────────────────

  private isLastHandlerRowValid(): boolean {
    if (this.handlers.length === 0) return true;

    const lastGroup = this.handlers.at(this.handlers.length - 1) as FormGroup;

    if (this.handlerOwnershipType === 'Own') {
      const { handlerId, employeeCode, contact, timeFrom, timeTo, location } =
        lastGroup.controls;
      return !!(
        handlerId?.value &&
        employeeCode?.value &&
        contact?.value &&
        timeFrom?.value &&
        timeTo?.value &&
        location?.value &&
        lastGroup.valid
      );
    }

    // Market
    const { handlerCount, timeFrom, timeTo, location } = lastGroup.controls;
    return !!(
      handlerCount?.value &&
      timeFrom?.value &&
      timeTo?.value &&
      location?.value &&
      lastGroup.valid
    );
  }

  private isLastEquipmentRowValid(): boolean {
    if (this.equipments.length === 0) return true;

    const lastGroup = this.equipments.at(
      this.equipments.length - 1,
    ) as FormGroup;

    const { equipmentId, equipmentCode, quantity, timeFrom, timeTo, location } =
      lastGroup.controls;
    return !!(
      equipmentId?.value &&
      equipmentCode?.value &&
      quantity?.value &&
      timeFrom?.value &&
      timeTo?.value &&
      location?.value &&
      lastGroup.valid
    );
  }

  // ─── Handler Events ───────────────────────────────────────────────────────────

  onHandlerChange(event: any, index: number): void {
    const handlerGroup = this.handlers.at(index) as FormGroup;
    const selectedHandlerId = event?.value;

    if (this.isHandlerDuplicate(selectedHandlerId, index)) {
      this.utilityService.openSnackBar(
        'This handler has already been added. Please select a different handler.',
      );
      handlerGroup.patchValue({ handlerId: '', employeeCode: '', contact: '' });
      return;
    }

    handlerGroup.patchValue({ employeeCode: '', contact: '' });

    const selectedHandler = this.handlerOptions.find(
      (option) => option.value === selectedHandlerId,
    );
    if (selectedHandler?.data) {
      handlerGroup.patchValue({
        employeeCode: selectedHandler.data.employeeCode || '',
        contact: selectedHandler.data.phoneNumber || '',
      });
    }
  }

  onHandlerFilter(event: any): void {
    this.loadHandler(event?.filter ?? '');
  }

  private loadHandler(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + EMPLOYEE_ENDPOINTS.GET_ALL;
    const payload: any = { page: 1, sortBy: 'fullName', sortOrder: 'asc' };

    if (searchTerm && searchTerm.length < 2) return;
    if (searchTerm) {
      payload.filters = {
        ...payload.filters,
        fullName: { contains: searchTerm },
      };
    }

    this.commonFunctionService.searchDropdown(endpoint, payload).subscribe(
      (response: any) => {
        this.handlerOptions = (response?.data?.data || []).map((item: any) => ({
          label: item.fullName,
          value: item.id,
          data: item,
        }));
      },
      (error: any) => {
        console.error('Error loading handlers', error);
        this.handlerOptions = [];
      },
    );
  }

  // ─── Equipment Events ─────────────────────────────────────────────────────────

  onEquipmentChange(event: any, index: number): void {
    const equipmentGroup = this.equipments.at(index) as FormGroup;
    const selectedEquipmentId = event?.value;

    if (this.isEquipmentDuplicate(selectedEquipmentId, index)) {
      this.utilityService.openSnackBar(
        'This equipment has already been added. Please select a different equipment.',
      );
      equipmentGroup.patchValue({
        equipmentId: '',
        equipmentCode: '',
        quantity: '',
      });
      return;
    }

    equipmentGroup.patchValue({ equipmentCode: '', quantity: '' });

    const selectedEquipment = this.equipmentOptions.find(
      (option) => option.value === selectedEquipmentId,
    );
    if (selectedEquipment?.data) {
      equipmentGroup.patchValue({
        equipmentId: selectedEquipment.data.id || '',
        equipmentCode: selectedEquipment.data.code || '',
        quantity: 1,
      });
    }
  }

  onEquipmentFilter(event: any): void {
    this.loadEquipment(event?.filter ?? '');
  }

  private loadEquipment(searchTerm: string = ''): void {
    const endpoint = environment.baseUrl + EQUIPMENT_ENDPOINTS.GET_ALL;
    const payload: any = { page: 1, sortBy: 'nameCode', sortOrder: 'asc' };

    if (searchTerm && searchTerm.length < 2) return;
    if (searchTerm) {
      payload.filters = {
        ...payload.filters,
        nameCode: { contains: searchTerm },
      };
    }

    this.commonFunctionService.searchDropdown(endpoint, payload).subscribe(
      (response: any) => {
        // Merge API results with any already-seeded options from edit mode prefill
        const apiOptions = (response?.data?.data || []).map((item: any) => ({
          label: item.nameCode,
          value: item.id,
          data: item,
        }));
        // Keep existing seeded options not in the API response
        const existingIds = new Set(apiOptions.map((o: any) => o.value));
        const seeded = this.equipmentOptions.filter((o) => !existingIds.has(o.value));
        this.equipmentOptions = [...seeded, ...apiOptions];
      },
      (error: any) => {
        console.error('Error loading Equipment:', error);
      },
    );
  }

  // ─── Table / Data ─────────────────────────────────────────────────────────────

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions(): void {
    const permissions = this.roleManagementService.getPermissionsForComponent(
      this.moduleName,
      this.componentName,
    );
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
    this.showAllocateResource = permissions.includes('write');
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
      ...(this.lastPayload.search
        ? { search: { name: this.lastPayload.search } }
        : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...extra,
      include: {
        "status": {
          "select": { "codeValue": true }
        },
        "vehicleType": {
          "select": { "vehicleType": true }
        },
        "vendor": {
          "select": { "id": true, "name": true, "code": true }
        },
        "tripHandlers": {
          "include": {
            "tripHandlerDetails": {
              "include": {
                "employee": {
                  "select": { "id": true, "fullName": true, "employeeCode": true }
                },
                "vendor": {
                  "select": { "id": true, "name": true, "code": true }
                }
              }
            },
            "bidHeader": {
              "include": {
                "bidSuppliers": {
                  "include": {
                    "bidSupplierResponses": true
                  }
                }
              }
            }
          }
        },
        "tripEquipments": {
          "include": {
            "tripEquipmentDetails": {
              "include": {
                "equipment": {
                  "select": { "id": true, "name": true, "code": true }
                },
                "vendor": {
                  "select": { "id": true, "name": true, "code": true }
                }
              }
            },
            "bidHeader": {
              "include": {
                "bidSuppliers": {
                  "include": {
                    "bidSupplierResponses": true
                  }
                }
              }
            }
          }
        },
        "bids": {
          "where": {
            "tripHandlerId": null,
            "tripEquipmentId": null
          },
          "include": {
            "bidSuppliers": {
              "include": {
                "bidSupplierResponses": true
              }
            }
          }
        },
        "tripsheet": {
          "include": {
            "vehicle": {
              "select": { "id": true, "vehicleNumber": true, "vehicleCode": true }
            },
            "driver": {
              "select": { "id": true, "nameCode": true }
            }
          }
        }
      }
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
    this.router.navigate(['/master/org/trip/trip-form'], {
      info: {
        master: 'trip',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true,
      },
    });
  }

  async addData(): Promise<void> {
    this.router.navigate(['/master/org/trip/trip-form'], {
      info: { master: 'trip', initialValue: {}, returnUrl: this.router.url },
    });
  }

  async editData(row: any): Promise<void> {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/org/trip/trip-form'], {
      info: {
        master: 'trip',
        initialValue: selected,
        returnUrl: this.router.url,
      },
    });
  }

  confirmDelete(item: string | any | any[]): void {
    const idArray = Array.isArray(item)
      ? item.map((row: any) => row.id || row).filter((id: any) => !!id)
      : typeof item === 'string'
        ? [item]
        : item && typeof item === 'object' && item.id
          ? [item.id]
          : [];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar(
        'Please select at least one row to delete.',
      );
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
      this.utilityService.openSnackBar(
        'Please select an Ownership Type first.',
      );
      return;
    }

    if (!this.isLastHandlerRowValid()) {
      this.utilityService.openSnackBar(
        'Please complete the current handler row before adding a new one.',
      );
      if (this.handlers.length > 0) {
        const lastGroup = this.handlers.at(
          this.handlers.length - 1,
        ) as FormGroup;
        Object.keys(lastGroup.controls).forEach((key) =>
          lastGroup.get(key)?.markAsTouched(),
        );
      }
      return;
    }

    if (this.handlerOwnershipType === 'Own') {
      this.handlers.push(
        this.fb.group({
          handlerId: ['', Validators.required],
          employeeCode: ['', Validators.required],
          contact: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
          timeFrom: [null, Validators.required],
          timeTo: [null, Validators.required],
          location: ['', Validators.required],
        }),
      );
    } else {
      // Market
      this.handlers.push(
        this.fb.group({
          handlerCount: [null, [Validators.required, Validators.min(1)]],
          timeFrom: [null, Validators.required],
          timeTo: [null, Validators.required],
          location: ['', Validators.required],
        }),
      );
    }
  }

  removeHandler(index: number): void {
    if (this.handlers.length > 0) this.handlers.removeAt(index);
  }

  // ─── Equipment Form Array ─────────────────────────────────────────────────────

  addEquipment(): void {
    if (!this.equipmentOwnershipType) {
      this.utilityService.openSnackBar(
        'Please select an Ownership Type first.',
      );
      return;
    }

    if (!this.isLastEquipmentRowValid()) {
      this.utilityService.openSnackBar(
        'Please complete the current equipment row before adding a new one.',
      );
      if (this.equipments.length > 0) {
        const lastGroup = this.equipments.at(
          this.equipments.length - 1,
        ) as FormGroup;
        Object.keys(lastGroup.controls).forEach((key) =>
          lastGroup.get(key)?.markAsTouched(),
        );
      }
      return;
    }

    // Own and Market share the same fields for equipment
    this.equipments.push(
      this.fb.group({
        equipmentId: ['', Validators.required],
        equipmentCode: ['', Validators.required],
        quantity: [1, [Validators.required, Validators.min(1)]],
        timeFrom: [null, Validators.required],
        timeTo: [null, Validators.required],
        location: ['', Validators.required],
      }),
    );
  }

  removeEquipment(index: number): void {
    if (this.equipments.length > 0) this.equipments.removeAt(index);
  }

  // ─── Vendor Form Array Removals ───────────────────────────────────────────────

  removeVendor(index: number): void {
    const vendor = this.vendors.at(index);
    if (vendor.get('hasResponses')?.value) {
      this.utilityService.openSnackBar('Cannot remove vendor: Bids have already been received.');
      return;
    }
    this.vendors.removeAt(index);
  }

  removeHandlerVendor(index: number): void {
    const vendor = this.handlerVendors.at(index);
    if (vendor.get('hasResponses')?.value) {
      this.utilityService.openSnackBar('Cannot remove vendor: Bids have already been received.');
      return;
    }
    this.handlerVendors.removeAt(index);
  }

  removeEquipmentVendor(index: number): void {
    const vendor = this.equipmentVendors.at(index);
    if (vendor.get('hasResponses')?.value) {
      this.utilityService.openSnackBar('Cannot remove vendor: Bids have already been received.');
      return;
    }
    this.equipmentVendors.removeAt(index);
  }

  // ─── Ownership Lookup Helper ──────────────────────────────────────────────────

  /**
   * Resolves the option object for a given ownership type string (e.g. "MARKET" or "OWN").
   * Returns { id, label } or null.
   */
  private resolveOwnershipOption(apiType: string): { value: any; label: string } | null {
    if (!apiType) return null;
    const normalised = apiType.toUpperCase() === 'OWN' ? 'Own' : 'Market';
    const option = this.ownershipOptions.find((o) => o.label === normalised);
    return option ? option : null;
  }

  /** @deprecated Use resolveOwnershipOption instead */
  private getOwnershipValueByString(apiType: string): any {
    return this.resolveOwnershipOption(apiType)?.value ?? null;
  }

  // ─── Dialog ───────────────────────────────────────────────────────────────────

  /**
   * Opens the resource allocation dialog.
   * Detects edit mode when the trip row already has allocation data.
   */
  openAllocateResourceDialog(row: any): void {
    this.selectedTrip = row;

    // Edit mode: trip already has an ownershipType set at root level
    // OR already has handler / equipment records
    this.isEditableV = row?.ownershipType;
    this.isEditableH = row?.tripHandlers?.length > 0;
    this.isEditableE = row?.tripEquipments?.length > 0;
    this.initResourceAllocation(row);
  }

  /**
   * Initialises the reactive form, loads ownership options first (required for
   * patching), then patches existing data once the options are available.
   */
  initResourceAllocation(existingData?: any): void {
    this.resourceAllocationForm = this.fb.group({
      // Vehicle tab
      ownershipType: [''],
      vehicleId: [''],
      driverId: [''],
      settlementId: [''],
      vehicleAskingPrice: [null],
      lastResponseDate: [null],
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

    this.openResourceAllocationDialog = true;

    // Load ownership options first; patch existing data only once options are ready.
    // Other dropdowns (handler, equipment) load in parallel.
    this.loadownershipType('', () => {
      if (existingData) {
        this.patchExistingData(existingData);
      }
    });

    this.loadHandler();
    this.loadEquipment();
    this.buildLocationOptions();
  }

  // ─── Prefill (Edit Mode) ──────────────────────────────────────────────────────

  /**
   * Prefills all three tabs from the API response.
   * Called AFTER ownershipOptions have been loaded to guarantee lookups succeed.
   */
  patchExistingData(data: any): void {
    if (!data) return;

    // ── Tab 1: Vehicle / Driver ──────────────────────────────────────────────────
    if (data.ownershipType) {
      const rootOption = this.resolveOwnershipOption(data.ownershipType);
      if (rootOption) {
        this.vehicleOwnershipType = rootOption.label; // 'Own' | 'Market'
        this.resourceAllocationForm.get('ownershipType')?.setValue(rootOption.value);

        if (this.vehicleOwnershipType === 'Own' && data.tripsheet) {
          // Seed vehicle & driver options so the p-select can display the value
          this.vehicleOptions = [
            {
              label: data.tripsheet.vehicle?.vehicleNumber || 'N/A',
              value: data.tripsheet.vehicleId,
              data: data.tripsheet,
            },
          ];
          this.driverOptions = [
            {
              label: data.tripsheet.driver?.nameCode || 'N/A',
              value: data.tripsheet.driverId,
            },
          ];
          this.resourceAllocationForm.patchValue({
            vehicleId: data.tripsheet.vehicleId,
            driverId: data.tripsheet.driverId,
            settlementId: data.tripsheet.id,
          });
        } else if (this.vehicleOwnershipType === 'Market') {
          // Vehicle bid: the bid where both tripHandlerId and tripEquipmentId are null
          const vehicleBid = (data.bids || []).find(
            (b: any) => !b.tripHandlerId && !b.tripEquipmentId,
          );
          if (vehicleBid) {
            this.resourceAllocationForm.patchValue({
              vehicleAskingPrice: vehicleBid.askingPrice ?? null,
              lastResponseDate: vehicleBid.lastResponseDate
                ? new Date(vehicleBid.lastResponseDate)
                : null,
              vehicleRemarks: vehicleBid.remark ?? '',
            });
            this.fillVendorArray(this.vendors, vehicleBid.bidSuppliers || []);
          }
        }
      }
    }

    // ── Tab 2: Handlers ──────────────────────────────────────────────────────────
    if (data.tripHandlers?.length > 0) {
      const handlerHeader = data.tripHandlers[0];

      if (handlerHeader.ownershipType) {
        const hOption = this.resolveOwnershipOption(handlerHeader.ownershipType);
        if (hOption) {
          this.handlerOwnershipType = hOption.label; // 'Own' | 'Market'
          this.resourceAllocationForm.get('handlerOwnershipType')?.setValue(hOption.value);
        }
      }

      const rawHandlerDetails: any[] = handlerHeader.tripHandlerDetails || [];
      // Deduplicate: for Own mode key = employeeId+location+timeFrom+timeTo,
      // for Market mode key = handlerCount+location+timeFrom+timeTo.
      // Keep only the latest record per key (highest createdAt).
      const uniqueHandlerDetails = this.deduplicateDetails(
        rawHandlerDetails,
        (det) =>
          this.handlerOwnershipType === 'Own'
            ? `${det.employeeId}|${det.location}|${det.timeFrom}|${det.timeTo}`
            : `${det.handlerCount}|${det.location}|${det.timeFrom}|${det.timeTo}`,
      );

      if (uniqueHandlerDetails.length > 0) {
        this.handlers.clear();

        if (this.handlerOwnershipType === 'Own') {
          // Seed handlerOptions so the p-dropdown can display selected names
          const seeded = uniqueHandlerDetails
            .filter((det) => det.employeeId && det.employee)
            .map((det) => ({
              label: det.employee.fullName || '',
              value: det.employeeId,
              data: det.employee,
            }));
          // Merge with existing options (loaded by loadHandler()) without duplicates
          const existingIds = new Set(this.handlerOptions.map((o) => o.value));
          seeded.forEach((opt) => {
            if (!existingIds.has(opt.value)) {
              this.handlerOptions.push(opt);
              existingIds.add(opt.value);
            }
          });

          uniqueHandlerDetails.forEach((det: any) => {
            this.handlers.push(
              this.fb.group({
                handlerId: [det.employeeId || '', Validators.required],
                id: [det.id || ''],
                employeeCode: [det.employee?.employeeCode || ''],
                contact: [
                  det.contact || det.employee?.phoneNumber || '',
                  [Validators.required, Validators.pattern(/^[0-9]{10}$/)],
                ],
                timeFrom: [this.parseDate(det.timeFrom), Validators.required],
                timeTo: [this.parseDate(det.timeTo), Validators.required],
                location: [det.location || '', Validators.required],
              }),
            );
          });
        } else {
          // Market: form group only has handlerCount + time + location
          uniqueHandlerDetails.forEach((det: any) => {
            this.handlers.push(
              this.fb.group({
                handlerCount: [
                  det.handlerCount ?? null,
                  [Validators.required, Validators.min(1)],
                ],
                id: [det.id || ''],
                timeFrom: [this.parseDate(det.timeFrom), Validators.required],
                timeTo: [this.parseDate(det.timeTo), Validators.required],
                location: [det.location || '', Validators.required],
              }),
            );
          });
        }
      }

      // Market: prefill asking price, remarks and vendor suppliers
      if (this.handlerOwnershipType === 'Market' && handlerHeader.bidHeader?.length > 0) {
        const bid = handlerHeader.bidHeader[0];
        this.resourceAllocationForm.patchValue({
          handlerAskingPrice: bid.askingPrice ?? null,
          handlerRemarks: bid.remark ?? '',
        });
        this.fillVendorArray(this.handlerVendors, bid.bidSuppliers || []);
      }
    }

    // ── Tab 3: Equipment ─────────────────────────────────────────────────────────
    if (data.tripEquipments?.length > 0) {
      const equipHeader = data.tripEquipments[0];

      if (equipHeader.ownershipType) {
        const eOption = this.resolveOwnershipOption(equipHeader.ownershipType);
        if (eOption) {
          this.equipmentOwnershipType = eOption.label; // 'Own' | 'Market'
          this.resourceAllocationForm.get('equipmentOwnershipType')?.setValue(eOption.value);
        }
      }

      const rawEquipDetails: any[] = equipHeader.tripEquipmentDetails || [];
      // Deduplicate: key = equipmentId+location+quantity+timeFrom+timeTo.
      // Keep only the latest record per key (highest createdAt).
      const uniqueEquipDetails = this.deduplicateDetails(
        rawEquipDetails,
        (det) =>
          `${det.equipmentId}|${det.location}|${det.quantity}|${det.timeFrom}|${det.timeTo}`,
      );

      if (uniqueEquipDetails.length > 0) {
        this.equipments.clear();

        // Seed equipmentOptions so the p-dropdown can display selected names.
        const equipMap = new Map<string, any>();
        uniqueEquipDetails.forEach((det: any) => {
          if (det.equipmentId && det.equipment && !equipMap.has(det.equipmentId)) {
            equipMap.set(det.equipmentId, {
              label: det.equipment.name || det.equipment.code || '',
              value: det.equipmentId,
              data: det.equipment,
            });
          }
        });
        // Merge with already-loaded equipment options without duplicates
        const existingEqIds = new Set(this.equipmentOptions.map((o) => o.value));
        equipMap.forEach((opt, id) => {
          if (!existingEqIds.has(id)) {
            this.equipmentOptions.push(opt);
          }
        });

        uniqueEquipDetails.forEach((det: any) => {
          this.equipments.push(
            this.fb.group({
              equipmentId: [det.equipmentId || '', Validators.required],
              id: [det.id || ''],
              equipmentCode: [det.equipment?.code || ''],
              quantity: [
                det.quantity ?? 1,
                [Validators.required, Validators.min(1)],
              ],
              timeFrom: [this.parseDate(det.timeFrom), Validators.required],
              timeTo: [this.parseDate(det.timeTo), Validators.required],
              location: [det.location || '', Validators.required],
            }),
          );
        });
      }

      // Market: prefill asking price, remarks and vendor suppliers
      if (this.equipmentOwnershipType === 'Market' && equipHeader.bidHeader?.length > 0) {
        const bid = equipHeader.bidHeader[0];
        this.resourceAllocationForm.patchValue({
          equipmentAskingPrice: bid.askingPrice ?? null,
          equipmentRemarks: bid.remark ?? '',
        });
        this.fillVendorArray(this.equipmentVendors, bid.bidSuppliers || []);
      }
    }
  }

  // ─── Deduplication Helper ─────────────────────────────────────────────────────

  /**
   * Removes duplicate detail rows from tripHandlerDetails / tripEquipmentDetails.
   *
   * The API accumulates one set of rows per save, so opening the dialog on an
   * already-allocated trip would show every row doubled (or more).
   *
   * Strategy:
   *  1. Sort descending by createdAt so the most-recent record is processed first.
   *  2. Walk the sorted list; the FIRST record seen for each composite key wins.
   *  3. Reverse the surviving records back to ascending createdAt order so the
   *     display order matches what the user originally entered.
   *
   * @param details   Raw array from the API (tripHandlerDetails / tripEquipmentDetails)
   * @param keyFn     Function that returns a string key unique to each logical row
   */
  private deduplicateDetails<T extends { createdAt?: string }>(
    details: T[],
    keyFn: (item: T) => string,
  ): T[] {
    if (!details?.length) return [];

    // Sort newest-first so the latest version of a duplicate is kept
    const sorted = [...details].sort((a, b) => {
      const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tB - tA; // descending
    });

    const seen = new Set<string>();
    const unique: T[] = [];

    for (const item of sorted) {
      const key = keyFn(item);
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(item);
      }
    }

    // Restore original ascending order for display
    return unique.reverse();
  }

  // ─── Vendor Helpers ───────────────────────────────────────────────────────────

  /**
   * Fills a vendor FormArray from an array of bid-supplier objects.
   * Marks rows with existing responses as non-deletable.
   */
  private fillVendorArray(formArray: FormArray, suppliers: any[]): void {
    formArray.clear();
    suppliers.forEach((s) => {
      formArray.push(
        this.fb.group({
          vendorId: [s.vendorId],
          vendorName: [s.vendorName || 'N/A'],
          vendorCode: [s.vendorCode || 'N/A'],
          vendorAddress: [s.vendorAddress || 'N/A'],
          contactPersonName: [s.bidSupplierName || 'N/A'],
          contactPersonPhone: [s.bidSupplierPhone || 'N/A'],
          contactPersonEmail: [s.bidSupplierEmail || 'N/A'],
          hasResponses: [
            !!(s.bidSupplierResponses && s.bidSupplierResponses.length > 0),
          ],
        }),
      );
    });
  }

  /**
   * Fetches vendors from the API and adds any not already present in the target FormArray.
   * Used only for NEW allocations (not edit mode).
   */
  private loadAllVendorsInto(targetArray: FormArray): void {
    const endpoint = environment.baseUrl + VENDOR_ENDPOINTS.GET_ALL;
    const selectedBranchId = localStorage.getItem('selectBranchId');

    const payload: any = {
      page: 1,
      limit: 1000,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      include: {
        vendorBranches: { select: { branchId: true } },
      },
      filters: {
        vendorBranches: {
          some: { branchId: { equals: selectedBranchId } },
        },
        vendorTypes: {
          some: { type: { codeValue: 'Market Vehicle' } },
        },
      },
    };

    this.commonFunctionService.postApi(endpoint, payload).subscribe(
      (response: any) => {
        const apiVendorsList = response?.data?.data || [];
        const existingVendorIds = new Set(
          targetArray.controls.map((c) => c.get('vendorId')?.value),
        );

        apiVendorsList.forEach((vendor: any) => {
          if (!existingVendorIds.has(vendor.id)) {
            targetArray.push(
              this.fb.group({
                vendorId: [vendor.id],
                vendorName: [vendor.nameCode || 'N/A'],
                vendorAddress: [
                  vendor.address2
                    ? `${vendor.address1}, ${vendor.address2}`
                    : vendor.address1 || 'N/A',
                ],
                vendorCode: [vendor.code || 'N/A'],
                contactPersonName: [vendor.contactPerson || 'N/A'],
                contactPersonPhone: [vendor.mobile || 'N/A'],
                contactPersonEmail: [vendor.email || 'N/A'],
                askingPrice: [null],
                remarks: [''],
                hasResponses: [false],
              }),
            );
          }
        });
      },
      (error: any) => {
        console.error('Error loading vendors from API:', error);
        this.utilityService.openSnackBar('Error loading additional vendors.');
      },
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
    // Blocked in edit mode – the template disables the control, but guard here too.
    if (this.isEditableV) return;

    const selectedOption = this.ownershipOptions.find(
      (option) => option.value === event?.value,
    );
    this.vehicleOwnershipType = selectedOption?.label || '';

    this.resourceAllocationForm.get('vehicleId')?.reset();
    this.resourceAllocationForm.get('driverId')?.reset();

    while (this.vendors.length > 0) this.vendors.removeAt(0);

    if (this.vehicleOwnershipType === 'Own') this.loadVehicle();
    if (this.vehicleOwnershipType === 'Market') this.loadAllVendorsInto(this.vendors);
  }

  onHandlerOwnershipTypeChange(event: any): void {
    if (this.isEditableH) return;

    const selectedOption = this.ownershipOptions.find(
      (option) => option.value === event?.value,
    );
    this.handlerOwnershipType = selectedOption?.label || '';

    while (this.handlers.length > 0) this.handlers.removeAt(0);
    while (this.handlerVendors.length > 0) this.handlerVendors.removeAt(0);

    if (this.handlerOwnershipType === 'Market') this.loadAllVendorsInto(this.handlerVendors);
  }

  onEquipmentOwnershipTypeChange(event: any): void {
    if (this.isEditableE) return;

    const selectedOption = this.ownershipOptions.find(
      (option) => option.value === event?.value,
    );
    this.equipmentOwnershipType = selectedOption?.label || '';

    while (this.equipments.length > 0) this.equipments.removeAt(0);
    while (this.equipmentVendors.length > 0) this.equipmentVendors.removeAt(0);

    if (this.equipmentOwnershipType === 'Market') this.loadAllVendorsInto(this.equipmentVendors);
  }

  // ─── Vehicle / Driver Loading ─────────────────────────────────────────────────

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
        vehicle: { ownershipType: { codeValue: 'Own' } },
        status: { codeValue: 'Created' },
      },
      include: {
        vehicle: { select: { vehicleNumber: true } },
        driver: { select: { nameCode: true } },
        status: { select: { codeValue: true } },
        shipPoint: { select: { nameCode: true } },
      },
    };

    if (searchTerm && searchTerm.length < 2) return;
    if (searchTerm) {
      payload.filters = {
        ...payload.filters,
        vehicleNumber: { contains: searchTerm },
      };
    }

    this.commonFunctionService.searchDropdown(endpoint, payload).subscribe(
      (response: any) => {
        this.vehicleOptions = (response?.data?.data || []).map((item: any) => ({
          label: item?.vehicle?.vehicleNumber,
          value: item.vehicleId,
          data: item,
        }));
      },
      (error: any) => {
        console.error('Error loading vehicle types:', error);
        this.vehicleOptions = [];
      },
    );
  }

  onVehicleChange(event: any): void {
    this.resourceAllocationForm.get('driverId')?.reset();

    const selectedSettlement = this.vehicleOptions.find(
      (option) => option.value === event?.value,
    )?.data;

    if (selectedSettlement) {
      this.driverOptions = [
        {
          label: selectedSettlement?.driver?.nameCode,
          value: selectedSettlement?.driverId,
        },
      ];
      this.resourceAllocationForm.controls['driverId']?.setValue(
        selectedSettlement?.driverId,
      );
      this.resourceAllocationForm.controls['settlementId']?.setValue(
        selectedSettlement?.id,
      );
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

    if (searchTerm && searchTerm.length < 2) return;
    if (searchTerm) {
      payload.filters = {
        ...payload.filters,
        nameCode: { contains: searchTerm },
      };
    }

    this.commonFunctionService.searchDropdown(endpoint, payload).subscribe(
      (response: any) => {
        this.driverOptions = (response?.data?.data || []).map((item: any) => ({
          label: item.nameCode,
          value: item.id,
          data: item,
        }));
      },
      (error: any) => {
        console.error('Error loading drivers:', error);
        this.driverOptions = [];
      },
    );
  }

  onOwnershipTypeFilter(event: any): void {
    this.loadownershipType(event?.filter ?? '');
  }

  /**
   * Loads ownership-type quick-codes.
   * @param searchTerm  Optional filter string
   * @param callback    Invoked after the options array is populated (used for
   *                    guaranteed-order patching in edit mode).
   */
  private loadownershipType(searchTerm: string = '', callback?: () => void): void {
    const endpoint = environment.baseUrl + QUICK_CODE_ENDPOINTS.GET_ALL;
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'codeValue',
      sortOrder: 'asc',
      filters: { codeType: 'OwnershipType' },
    };

    if (searchTerm && searchTerm.length < 2) {
      // Still invoke callback so caller is not blocked
      if (callback) callback();
      return;
    }
    if (searchTerm) {
      payload.filters = {
        ...payload.filters,
        codeValue: { contains: searchTerm },
      };
    }

    this.commonFunctionService.searchDropdown(endpoint, payload).subscribe(
      (response: any) => {
        this.ownershipOptions = (response?.data?.data || []).map(
          (item: any) => ({
            label: item.codeValue,
            value: item.id,
            data: item,
          }),
        );
        // ⚠️ Callback MUST run after ownershipOptions is populated
        if (callback) callback();
      },
      (error: any) => {
        console.error('Error loading ownership types:', error);
        this.ownershipOptions = [];
        if (callback) callback();
      },
    );
  }

  // ─── Form Errors ──────────────────────────────────────────────────────────────

  getFormErrors(form: FormGroup): { [key: string]: any } {
    const errors: { [key: string]: any } = {};
    Object.keys(form.controls).forEach((field) => {
      const control = form.get(field);
      if (control instanceof FormGroup) {
        const nestedErrors = this.getFormErrors(control);
        if (Object.keys(nestedErrors).length > 0) errors[field] = nestedErrors;
      } else if (
        control &&
        control.invalid &&
        (control.dirty || control.touched)
      ) {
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
      Object.keys((control as FormGroup).controls).forEach((key) =>
        control.get(key)?.markAsTouched(),
      );
    });
    this.equipments.controls.forEach((control) => {
      Object.keys((control as FormGroup).controls).forEach((key) =>
        control.get(key)?.markAsTouched(),
      );
    });

    // if (this.handlers.length === 0) {
    //   this.utilityService.openSnackBar('Please add at least one handler.');
    //   return false;
    // }

    // if (this.equipments.length === 0) {
    //   this.utilityService.openSnackBar('Please add at least one equipment.');
    //   return false;
    // }

    if (this.handlerOwnershipType === 'Own' && this.hasDuplicateHandlers()) {
      this.utilityService.openSnackBar(
        'Duplicate handlers are not allowed. Please remove duplicate entries.',
      );
      return false;
    }

    if(!this.resourceAllocationForm.get('lastResponseDate')?.value){
      this.utilityService.openSnackBar('Please select Last Response Date.');
      return false;
    }

    if (this.equipmentOwnershipType === 'Own' && this.hasDuplicateEquipment()) {
      this.utilityService.openSnackBar(
        'Duplicate equipment is not allowed. Please remove duplicate entries.',
      );
      return false;
    }

    if (
      this.vehicleOwnershipType === 'Own' &&
      !this.resourceAllocationForm?.value?.settlementId
    ) {
      this.utilityService.openSnackBar(
        'Please select a vehicle to auto-assign the settlement.',
      );
      return false;
    }

    return true;
  }

  validatebiddingForm(): boolean {
    // if (this.handlers.length === 0) {
    //   this.utilityService.openSnackBar('Please add at least one handler.');
    //   return false;
    // }
    // if (this.equipments.length === 0) {
    //   this.utilityService.openSnackBar('Please add at least one equipment.');
    //   return false;
    // }

    if(!this.resourceAllocationForm.get('lastResponseDate')?.value){
      this.utilityService.openSnackBar('Please select Last Response Date.');
      return false;
    }

    if (this.vehicleOwnershipType === 'Market' && this.vendors.length === 0) {
      this.utilityService.openSnackBar(
        'No vendors available for vehicle bidding. Please check vendor configuration.',
      );
      return false;
    }
    return true;
  }

  // ─── Payload Builders ─────────────────────────────────────────────────────────

  private buildHandlersPayload(): any {
    const formValue = this.resourceAllocationForm.value;

    if (this.handlerOwnershipType === 'Own') {
      return {
        ownershipType: 'OWN',
        details: formValue.handlers.map((h: any) => ({
          id: h.id,
          employeeId: h.handlerId,
          employeeCode: h.employeeCode,
          contact: h.contact,
          location: h.location,
          timeFrom: this.toISOString(h.timeFrom),
          timeTo: this.toISOString(h.timeTo),
        })),
      };
    }else if(this.handlerOwnershipType){
      return {
        ownershipType: 'MARKET',
        askingPrice: formValue.handlerAskingPrice || 0,
        remarks: formValue.handlerRemarks || '',
        details: formValue.handlers.map((h: any) => ({
          handlerCount: h.handlerCount,
          id:h.id,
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
    }else {
      return [];
    }
  }

  private buildEquipmentsPayload(): any {
    const formValue = this.resourceAllocationForm.value;

    if (this.equipmentOwnershipType === 'Own') {
      return {
        ownershipType: 'OWN',
        details: formValue.equipments.map((e: any) => ({
          id: e.id||'',
          equipmentId: e.equipmentId,
          equipmentCode: e.equipmentCode,
          quantity: e.quantity,
          location: e.location,
          timeFrom: this.toISOString(e.timeFrom),
          timeTo: this.toISOString(e.timeTo),
        })),
      };
    }else if(this.equipmentOwnershipType){
       return {
        ownershipType: 'MARKET',
        askingPrice: formValue.equipmentAskingPrice || 0,
        remarks: formValue.equipmentRemarks || '',
        details: formValue.equipments.map((e: any) => ({
          equipmentId: e.equipmentId,
          id:e.id,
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
        })),
      };
    }else{
      return [];
    }   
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
      handlers: this.buildHandlersPayload()||[],
      equipments: this.buildEquipmentsPayload()||[],
    };

    if (this.vehicleOwnershipType === 'Own') {
      payload.tripsheetId = formValue.settlementId;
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
    console.log('Allocation Payload:', payload);

    if (!payload.tripId) {
      this.utilityService.openSnackBar('Please fill all mandatory fields.');
      return;
    }

    this.orgService.allocateResources(payload).subscribe({
      next: () => {
        this.utilityService.openSnackBar('Resources allocated successfully!');
        this.closeAllocateResourceDialog();
        this.getData(this.lastPayload);
      },
      error: (error: any) => {
        console.error('Error allocating resources:', error);
        const errorMessage =
          error?.error?.message ||
          'Error allocating resources. Please try again.';
        this.utilityService.openSnackBar(errorMessage);
      },
    });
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
      next: () => {
        this.utilityService.openSnackBar('Requested for Bidding successfully!');
        this.closeAllocateResourceDialog();
        this.getData(this.lastPayload);
      },
      error: (error: any) => {
        console.error('Error in bidding request:', error);
        const errorMessage =
          error?.error?.message || 'Error bidding request. Please try again.';
        this.utilityService.openSnackBar(errorMessage);
      },
    });
  }
}