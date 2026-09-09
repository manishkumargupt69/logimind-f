import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
  inject,
} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';
import { DatePickerModule } from 'primeng/datepicker';
import { CheckboxModule } from 'primeng/checkbox';
import { CardModule } from 'primeng/card';
import { PanelModule } from 'primeng/panel';
import { DividerModule } from 'primeng/divider';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { AutoCompleteModule } from 'primeng/autocomplete';

import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { FileUploadComponent } from '@/shared/components/file-upload/file-upload.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { FleetMaintenanceService } from '../../fleet-maintenance.service';
import { UtilityService } from '@/layout/service/utility.service';
import { ApiClientService } from '@/core/api/api-client.service';

import {
  CITY_ENDPOINTS,
  ITEM_ENDPOINTS,
  ITEM_GROUP_ENDPOINTS,
  ITEM_SUB_GROUP_ENDPOINTS,
  ITEM_WORK_SUB_GROUP,
  LOCATION_ENDPOINTS,
  LONGITUDE_LATITUDE_ENDPOINTS,
  PROCESS_LEVEL_ENDPOINTS,
  QUICK_CODE_ENDPOINTS,
  TRIPSHEET_ENDPOINTS,
  USER_ENDPOINTS,
  VEHICLE_ENDPOINTS,
} from '@/apiEndPoint';


/** Detail payload — strictly mirrors masterConfig['orm'] */
const DETAIL_PAYLOAD = {
  include: {
    nearestCity: { select: { id: true, nameCode: true, name: true } },
    attachments: true,
    trip: {
      include: {
        status: {
          select: {
            codeValue: true
          }
        }
      }
    },
    parts: {
      select: {
        qty: true,
        lineNo: true,
        oldPartsReturnRequired: true,
        itemSubGroup: { select: { nameCode: true, id: true } },
        itemGroup: { select: { nameCode: true, id: true } },
        item: { select: { nameCode: true, id: true } },
      },
    },
    ormNature: { select: { codeValue: true } },
    ormType: { select: { codeValue: true } },
    status: { select: { codeValue: true } },
    vehicle: {
      select: {
        vehicleNumber: true,
        fleetTraffic: {
          select: {
            fleetTrafficName: true,
            fleetSupervisor: true,
            email: true,
          },
        },
      },
    },
    driver: { select: { id: true, name: true, code: true, nameCode: true, mobile: true } },
    workGroup: {
      select: {
        id: true,
        itemWorkSubGroup: { select: { id: true, codeValue: true, codeType: true } },
      },
    },
    workItem: {
      select: { id: true, nameCode: true, itemName: true, itemCode: true }
    },
    maintenanceSupervisor: {
      select: { id: true, nameCode: true, name: true }
    }
  },
};

@Component({
  selector: 'app-orm-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    TextareaModule,
    DatePickerModule,
    CheckboxModule,
    CardModule,
    PanelModule,
    DividerModule,
    TableModule,
    TooltipModule,
    AutoCompleteModule,
    LazyDropdownComponent,
    FileUploadComponent,
  ],
  templateUrl: './orm-form.component.html',
  styleUrl: './orm-form.component.scss',
})
export class OrmFormComponent implements OnInit, OnChanges {
  @Input() ormId: string | null = null;
  @Input() viewOnly = false;
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private fleetService = inject(FleetMaintenanceService);
  private utilityService = inject(UtilityService);
  private apiClient = inject(ApiClientService);
  ORM_TRIPSHEET_REQUIRED: boolean = false;
  isConfigLoading: boolean = true;
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  // ─── Mode flags ───────────────────────────────────────────────────────────
  isViewMode = false;
  isEditMode = false;
  isCreateMode = true;
  isLoading = false;
  isSubmitting = false;

  recordId: string | null = null;
  returnUrl = '/fleet-maintenance/orm';

  // ─── Form ─────────────────────────────────────────────────────────────────
  form!: FormGroup;

  // ─── Existing files for edit/view ─────────────────────────────────────────
  existingFiles: any[] = [];

  // ─── Uploaded new files ───────────────────────────────────────────────────
  uploadedFiles: any[] = [];

  // ─── Supervisor role (loaded once from processLevel) ──────────────────────
  supervisorRoleName = '';
  itemGroupName = '';

  // ─── Prefilled selected-option data for lazy-dropdowns ────────────────────
  tripSheetSelectedData: any = null;
  vehicleSelectedData: any = null;
  supervisorSelectedData: any = null;
  ormTypeSelectedData: any = null;
  workGroupSelectedData: any = null;
  workItemSelectedData: any = null;
  nearestCitySelectedData: any = null;
  ormNatureSelectedData: any = null;

  // ─── Endpoint constants (only endpoints for lazy-dropdown) ─────────────────────
  readonly ENDPOINTS = {
    tripSheet: TRIPSHEET_ENDPOINTS.GET_ALL,
    vehicle: VEHICLE_ENDPOINTS.GET_ALL,
    supervisor: USER_ENDPOINTS.GET_ALL,
    ormType: QUICK_CODE_ENDPOINTS.GET_ALL,
    workGroup: ITEM_WORK_SUB_GROUP.GET_ALL,
    workItem: ITEM_ENDPOINTS.GET_ALL,
    nearestCity: CITY_ENDPOINTS.GET_ALL,
    ormNature: QUICK_CODE_ENDPOINTS.GET_ALL,
    itemGroup: ITEM_GROUP_ENDPOINTS.GET_ALL,
    itemSubGroup: ITEM_SUB_GROUP_ENDPOINTS.GET_ALL,
    item: ITEM_ENDPOINTS.GET_ALL,
  };

  // ─── Payload builders ─────────────────────────────────────────────────────
  readonly activeBranchId = localStorage.getItem('selectBranchId') || '';

  readonly tripSheetPayload = {
    sortBy: 'vehicle.vehicleNumber',
    sortOrder: 'asc',
    filters: { toDate: null },
    include: {
      vehicle: {
        select: {
          currentGPSStatus: { select: { address: true } },
          id: true,
          vehicleNumber: true,
          vehicleTypeId: true,
          fleetTraffic: {
            select: {
              fleetSupervisor: { select: { nameCode: true } },
              fleetTrafficName: true,
            },
          },
          gpsLastLocation: true,
          gpsLastLocationTime: true,
        },
      },
      driver: { select: { nameCode: true, id: true, mobile: true } },
      status: { select: { codeValue: true } },
      trips: {
        select: {
          id: true, endDate: true, startDate: true, tripNumber: true,

          "status": {
            "select": {
              "codeValue": true
            }
          }
        }
      },
    },
  };

  readonly vehiclePayload = {
    page: 1,
    limit: 25,
    sortBy: 'vehicleNumber',
    sortOrder: 'asc',
    select: {
      vehicleNumber: true,
      id: true,
      currentDriverId: true,
      currentDriverName: true,
      currentDriverCode: true,
      currentDriverMobile: true,
      fleetTraffic: {
        select: {
          fleetTrafficName: true,
        },
      },
      fleetSupervisor: true,
      gpsLastLocation: true,
    },
  };

  readonly ormTypePayload = {
    filters: { codeType: 'ORMType' },
    sortBy: 'codeValue',
    sortOrder: 'asc',
  };

  readonly ormNaturePayload = {
    filters: { codeType: 'ORMNature' },
    sortBy: 'codeValue',
    sortOrder: 'asc',
  };

  workGroupPayload: any = {};

  readonly nearestCityPayload = {
    sortBy: 'name',
    sortOrder: 'asc',

    include: {
      clientWiseCity: {
        include: {
          hub: {
            select: {
              nameCode: true
            }
          }
        }
      }
    }
  };

  readonly itemGroupPayload = { sortBy: 'nameCode', sortOrder: 'asc' };

  // ─── Dynamic payloads (rebuilt when parent changes) ───────────────────────
  supervisorPayload: any = {};
  workItemPayload: any = {};

  // ─── Per-row payloads for parts table ────────────────────────────────────
  partRowPayloads: Array<{
    itemSubGroupPayload: any;
    itemPayload: any;
    itemSubGroupSelectedData: any;
    itemSelectedData: any;
    itemGroupSelectedData: any;
  }> = [];

  // ─── Response transforms ─────────────────────────────────────────────────
  readonly tripSheetTransform = (res: any): any[] => {
    const data = res?.data?.data || res?.data || res || [];
    const hasActiveTripStr = this.t('label.hasActiveTrip', ' (Has Active Trip)');
    const noActiveTripStr = this.t('label.noActiveTrip', ' (No Active Trip)');
    return data.map((item: any) => {
      const activeTrip = item.trips?.find(
        (tr: any) => tr.endDate === null || tr.endDate === undefined
      );
      const baseVehicleNum =
        item.vehicle?.vehicleNumber || item.vehicleNumber || 'Unknown Vehicle';
      return {
        ...item,
        vehicleNumber:
          baseVehicleNum + (activeTrip ? hasActiveTripStr : noActiveTripStr),
        tripId: activeTrip ? activeTrip.id : null,
        tripNumber: activeTrip ? activeTrip.tripNumber : null,
        tripStatus: activeTrip ? activeTrip.status?.codeValue : null,
        fleetSupervisor: {
          nameCode: item.vehicle?.fleetTraffic?.fleetSupervisor?.nameCode,
        },
      };
    });
  };

  readonly workGroupTransform = (res: any): any[] => {
    const data = res?.data?.data || res?.data || res || [];
    if (Array.isArray(data)) {
      data.forEach((item: any) => {
        item.codeValue =
          item.itemWorkSubGroup?.codeValue || item.codeValue || '';
      });
    }
    return data;
  };

  readonly fileUploadConfig = {
    maxFileSize: 10,
    allowedFileTypes: ['.pdf', '.jpg', '.jpeg', '.png'],
    multipleFiles: true,
    showPreview: true,
    showDownload: true,
    showDelete: true,
    viewMode: 'both' as const,
    groupByDocumentType: true,
  };

  readonly docTypeOptionsConfig = {
    apiUrl: `documentType/search-documentType`,
    payload: {
      sortBy: 'createdAt',
      sortOrder: 'desc',
      filters: { documentType: { codeValue: { equals: 'ORM' } } },
    },
  };

  // Location Search State
  locationSuggestions: any[] = [];
  isLocationSearching = false;
  private locationSearchSubject = new Subject<string>();

  // Default Item Group state
  private defaultItemGroupId: string | null = null;

  ngOnInit(): void {
    this.initForm();
    this.loadORMNature();
    this.readNavigationState();
    this.rebuildWorkGroupPayload();
    this.loadSupervisorRole();
    this.loadItemGroupParam();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['viewOnly']) {
      this.isViewMode = this.viewOnly;
      this.isEditMode = !!(this.recordId && !this.isViewMode);
      this.applyModeRestrictions();
    }

    if (changes['ormId'] && !changes['ormId'].firstChange) {
      const newId = changes['ormId'].currentValue;
      this.recordId = newId;
      this.isEditMode = !!(this.recordId && !this.isViewMode);
      this.isCreateMode = !this.recordId;
      if (newId) {
        this.loadDetail(newId);
      } else {
        this.form.reset();
        this.partsArray.clear();
        this.cdr.markForCheck();
      }
    }
  }

  // ─── Init ─────────────────────────────────────────────────────────────────
  private initForm(): void {
    this.form = this.fb.group({
      // Basic Information
      tripSheetId: [null],
      vehicleId: [null],
      maintenanceSupervisorId: [null, Validators.required],
      tripsheetNo: [{ value: '', disabled: true }],
      vehicleNumber: [{ value: '', disabled: true }],
      tripId: [null],
      tripNumber: [{ value: '', disabled: true }],
      driverId: [null],
      driverName: [{ value: '', disabled: true }],
      driverMobile: [{ value: '', disabled: true }],
      tripStatus: [{ value: '', disabled: true }],
      fleetTrafficName: [{ value: '', disabled: true }],
      fleetSupervisorName: [{ value: '', disabled: true }],
      maintenanceSupervisorName: [{ value: '', disabled: true }],
      currentGPSLocation: [{ value: '', disabled: true }],

      // ORM Details
      ormDate: [null, Validators.required],
      ormTypeId: [null, Validators.required],
      workGroupId: [null, Validators.required],
      workItemId: [null],
      nearestCityId: [null],
      nearestBranch: [{ value: '', disabled: true }],
      ormNatureId: [null, Validators.required],
      ormPlace: [null, Validators.required],
      lat: [null],
      lng: [null],
      approxAmount: [null, Validators.required],
      driverComments: [''],
      fleetSupervisorRemarks: [''],
      maintenanceSupervisorRemarks: [''],
      remark: [''],

      // Attachments (managed via file-upload component)
      attachments: [[]],

      // Parts
      parts: this.fb.array([]),
    });

    // Setup location search debouncing
    this.locationSearchSubject
      .pipe(debounceTime(400), distinctUntilChanged())
      .subscribe((query: string) => {
        if (!query || query.trim().length < 2) {
          this.locationSuggestions = [];
          this.isLocationSearching = false;
          this.cdr.markForCheck();
          return;
        }

        this.isLocationSearching = true;
        this.cdr.markForCheck();

        this.apiClient.post<any>(LONGITUDE_LATITUDE_ENDPOINTS.LOCATION, { address: query }).subscribe({
          next: (res: any) => {
            this.locationSuggestions = res?.data ? [res.data] : [];
            this.isLocationSearching = false;
            this.cdr.markForCheck();
          },
          error: () => {
            this.locationSuggestions = [];
            this.isLocationSearching = false;
            this.cdr.markForCheck();
          }
        });
      });
  }

  private navigationInfo: any = null;

  constructor() {
    const nav = this.router.getCurrentNavigation();
    this.navigationInfo = (nav?.extras as any)?.info || null;
  }

  private readNavigationState(): void {
    const info = this.navigationInfo;
    if (info) {
      this.returnUrl = info.returnUrl || this.returnUrl;
      this.isViewMode = !!info.viewOnly;
      const initialValue = info.initialValue || {};
      this.recordId = initialValue.id || null;
      const initialStatus = (
        initialValue?.status?.codeValue ||
        (typeof initialValue?.status === 'string' ? initialValue?.status : '') ||
        ''
      )
        .toString()
        .trim()
        .toLowerCase();
      if (initialStatus === 'submitted' || initialStatus === 'approved') {
        this.isViewMode = true;
      }
      this.isEditMode = !!(this.recordId && !this.isViewMode);
      this.isCreateMode = !this.recordId;
    } else {
      this.isViewMode = this.viewOnly;
      this.recordId = this.ormId;
      this.isEditMode = !!(this.recordId && !this.isViewMode);
      this.isCreateMode = !this.recordId;
    }

    if (this.recordId) {
      this.loadDetail(this.recordId);
    } else {
      this.applyModeRestrictions();
    }
    this.cdr.markForCheck();
  }

  private applyModeRestrictions(): void {
    if (this.isViewMode) {
      this.form.disable();
    }
  }

  // ─── Load supervisor role ─────────────────────────────────────────────────
  private loadSupervisorRole(): void {
    const payload = {
      page: 1,
      limit: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      filters: { parameterName: 'Fleet-Maintenance-Supervisor-Role' },
    };
    this.apiClient.post<any>(PROCESS_LEVEL_ENDPOINTS.GET_ALL, payload).subscribe({
      next: (res: any) => {
        const data = res?.data?.data || res?.data || [];
        this.supervisorRoleName = data[0]?.parameterValue || '';
        this.rebuildSupervisorPayload();
        this.cdr.markForCheck();
      },
      error: () => {
        this.rebuildSupervisorPayload();
        this.cdr.markForCheck();
      }
    });
  }

  /**
   * Loads the ORM nature from the process level configuration.
   * @param OrmParameterName The parameter name to search for in the process level configuration.
   * Default value is "ORM-TripSheet-Required".
   * after loading this then only ORM form will render to a UI coz its very much dependent 
   */
  private loadORMNature(OrmParameterName: string = "ORM-TripSheet-Required") {
    this.isConfigLoading = true;
    const payload = {
      "page": 1,
      "limit": 1,
      "select": {
        "id": true,
        "parameterName": true,
        "parameterValue": true
      },
      "filters": {
        "parameterName": OrmParameterName
      }
    };
    this.apiClient.post<any>(PROCESS_LEVEL_ENDPOINTS.GET_ALL, payload).subscribe({
      next: (res: any) => {
        const data = res?.data?.data || res?.data || [];
        this.ORM_TRIPSHEET_REQUIRED = this.checkORMStatus(data[0]?.parameterValue ?? false);
        this.updateTripSheetValidators();
        this.isConfigLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.ORM_TRIPSHEET_REQUIRED = false;
        this.updateTripSheetValidators();
        this.isConfigLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private updateTripSheetValidators(): void {
    const tripSheetCtrl = this.form?.get('tripSheetId');
    const vehicleCtrl = this.form?.get('vehicleId');
    if (this.ORM_TRIPSHEET_REQUIRED) {
      tripSheetCtrl?.setValidators([Validators.required]);
      vehicleCtrl?.clearValidators();
    } else {
      tripSheetCtrl?.clearValidators();
      vehicleCtrl?.setValidators([Validators.required]);
    }
    tripSheetCtrl?.updateValueAndValidity({ emitEvent: false });
    vehicleCtrl?.updateValueAndValidity({ emitEvent: false });
  }

  /**
   * Checks if the given value represents an ORM status.
   * @param value The value to check.
   * @returns True if the value represents an ORM status, false otherwise.
   */
  private checkORMStatus(value: string | boolean | number | undefined): boolean {
    if (value === undefined) return false;

    if (typeof value === "boolean") {
      return value;
    }

    if (typeof value === "number") {
      return value === 1;
    }

    switch (value.toLowerCase()) {
      case "true":
      case "yes":
      case "1":
        return true;

      case "false":
      case "no":
      case "0":
        return false;

      default:
        return false;
    }
  }

  private loadDefaultItemGroup(): void {
    const igUrl = this.ENDPOINTS.itemGroup;
    const igPayload = {
      page: 1,
      limit: 1,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      filters: { nameCode: { contains: this.itemGroupName } }
    };
    this.apiClient.post<any>(igUrl, igPayload).subscribe({
      next: (igRes: any) => {
        const itemGroupId = igRes?.data?.data?.[0]?.id || igRes?.data?.[0]?.id;
        if (itemGroupId) {
          this.defaultItemGroupId = itemGroupId;

          // If any empty part row was added before this loaded, update it
          this.partsArray.controls.forEach((ctrl, i) => {
            if (!ctrl.get('itemGroupId')?.value) {
              ctrl.get('itemGroupId')?.setValue(this.defaultItemGroupId);
              this.partRowPayloads[i].itemSubGroupPayload = this.buildItemSubGroupPayload(this.defaultItemGroupId);
            }
          });
          this.cdr.markForCheck();
        }
      }
    });
  }

  private rebuildSupervisorPayload(): void {
    const userCompanySome: any = {};
    if (this.activeBranchId) {
      userCompanySome.userBranch = { some: { branchId: this.activeBranchId } };
    }
    if (this.supervisorRoleName) {
      userCompanySome.userRole = { some: { role: { roleName: this.supervisorRoleName } } };
    }

    this.supervisorPayload = {
      sortBy: 'nameCode',
      sortOrder: 'asc',
      select: { id: true, name: true, nameCode: true },
      filters: Object.keys(userCompanySome).length > 0
        ? { userCompany: { some: userCompanySome } }
        : {}
    };
    this.cdr.markForCheck();

    const val = this.form?.get('maintenanceSupervisorId')?.value;
    if (val) {
      this.form.get('maintenanceSupervisorId')?.setValue(null, { emitEvent: false });
      setTimeout(() => {
        this.form.get('maintenanceSupervisorId')?.setValue(val, { emitEvent: false });
        this.cdr.markForCheck();
      });
    }
  }

  // ─── Load item group parameter ─────────────────────────────────────────────
  private loadItemGroupParam(): void {
    const payload = {
      page: 1,
      limit: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      filters: { parameterName: 'Fleet-Maintenance-Item-Group' },
    };
    this.apiClient.post<any>(PROCESS_LEVEL_ENDPOINTS.GET_ALL, payload).subscribe({
      next: (res: any) => {
        const data = res?.data?.data || res?.data || [];
        this.itemGroupName = data[0]?.parameterValue || 'Fleet Maintenance';
        this.rebuildWorkGroupPayload();
        this.loadDefaultItemGroup();
      },
      error: () => {
        this.itemGroupName = 'Fleet Maintenance';
        this.rebuildWorkGroupPayload();
        this.loadDefaultItemGroup();
      }
    });
  }

  private rebuildWorkGroupPayload(): void {
    this.workGroupPayload = {
      page: 0,
      limit: 25,
      sortOrder: 'asc',
      sortBy: "itemWorkSubGroup.codeValue",
      select: {
        id: true,
        itemWorkGroupMasterId: true,
        itemWorkSubGroup: { select: { id: true, codeType: true, codeValue: true } },
      },
      filters: {
        itemWorkGroupMaster: {
          itemWorkGroup: { codeValue: this.itemGroupName },
        },
      },
    };
    this.cdr.markForCheck();

    const val = this.form?.get('workGroupId')?.value;
    if (val) {
      this.form.get('workGroupId')?.setValue(null, { emitEvent: false });
      setTimeout(() => {
        this.form.get('workGroupId')?.setValue(val, { emitEvent: false });
        this.cdr.markForCheck();
      });
    }
  }

  // ─── Load detail for edit/view ────────────────────────────────────────────
  private loadDetail(id: string): void {
    this.isLoading = true;
    this.cdr.markForCheck();

    this.fleetService.getOrmDetail(id, DETAIL_PAYLOAD).subscribe({
      next: (res: any) => {
        const raw = res?.data?.data || res?.data || {};
        this.patchFormFromDetail(raw);
        this.isLoading = false;

        // If the backend returns submit: true, or status is Submitted / Approved, lock the form to view mode
        const statusCode = (
          raw?.status?.codeValue ||
          (typeof raw?.status === 'string' ? raw?.status : '') ||
          ''
        )
          .toString()
          .trim()
          .toLowerCase();
        if (raw.submit || statusCode === 'submitted' || statusCode === 'approved') {
          this.isViewMode = true;
          this.isEditMode = false;
        }

        this.applyModeRestrictions();
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        this.utilityService.showError(
          this.t('errorMessages.invalidForm', 'Failed to load ORM details.')
        );
        this.cdr.markForCheck();
      },
    });
  }

  private patchFormFromDetail(data: any): void {
    console.log('ORM Detail loaded:', data);
    console.log('ORM Detail driver:', data?.driver);
    console.log('ORM Detail trip:', data?.trip);
    if (!data) return;

    // Map IDs from nested objects (mirrors responseTransform in masterConfig)
    if (data.workGroup) {
      data.workGroupId = data.workGroup.id;
    }
    if (data.workItem) {
      data.workItemId = data.workItem.id;
    }
    if (data.nearestCity) {
      data.nearestCityId = data.nearestCity.id;
    }

    // Set selected-option data for lazy-dropdowns to show the label
    if (data.tripSheetId) {
      this.tripSheetSelectedData = {
        id: data.tripSheetId,
        vehicleNumber: data.vehicleNumber || data.vehicle?.vehicleNumber || data.tripSheet?.vehicle?.vehicleNumber || '',
      };
    }
    const vehId = data.vehicleId || data.vehicle?.id || data.tripSheet?.vehicleId || data.tripSheet?.vehicle?.id;
    if (vehId) {
      this.vehicleSelectedData = {
        id: vehId,
        vehicleNumber: data.vehicleNumber || data.vehicle?.vehicleNumber || data.tripSheet?.vehicle?.vehicleNumber || '',
      };
    }
    const supId = data.maintenanceSupervisorId || data.supervisorId || data.maintenanceSupervisor?.id || data.supervisor?.id;
    if (supId) {
      this.supervisorSelectedData = {
        id: supId,
        nameCode: data.maintenanceSupervisorName || data.supervisor?.nameCode || data.supervisor?.name || data.maintenanceSupervisor?.nameCode || data.maintenanceSupervisor?.name || '',
      };
    }
    if (data.ormTypeId || data.ormType) {
      this.ormTypeSelectedData = data.ormType
        ? { id: data.ormTypeId, codeValue: data.ormType.codeValue }
        : null;
    }
    if (data.workGroupId || data.workGroup || data.jobGroup) {
      const wgId = data.workGroup?.id || data.jobGroup?.id || data.workGroupId;
      this.workGroupSelectedData = {
        id: wgId,
        codeValue: data.workGroup?.itemWorkSubGroup?.codeValue || data.jobGroup?.codeValue || '',
      };
      data.workGroupId = wgId; // ensure it's patched correctly later
      // Build workItem payload based on workGroup
      this.rebuildWorkItemPayload(wgId);
    }
    if (data.workItemId || data.workItem) {
      this.workItemSelectedData = data.workItem
        ? { id: data.workItem.id, nameCode: data.workItem.nameCode || data.workItem.itemName || data.workItem.itemCode || '' }
        : null;
    }
    if (data.nearestCityId || data.nearestCity) {
      const cityId = data.nearestCityId || data.nearestCity.id;
      this.nearestCitySelectedData = data.nearestCity
        ? { id: cityId, name: data.nearestCity.name || '' }
        : { id: cityId, name: '' };
      // Do NOT trigger onNearestCitySelect to avoid overwriting saved nearestBranch on edit load
    }
    if (data.ormNatureId || data.ormNature) {
      this.ormNatureSelectedData = data.ormNature
        ? { id: data.ormNatureId, codeValue: data.ormNature.codeValue }
        : null;
    }

    // Patch scalar fields
    this.form.patchValue({
      tripSheetId: data.tripSheetId || null,
      vehicleId: vehId || null,
      maintenanceSupervisorId: data.maintenanceSupervisorId || data.supervisorId || data.maintenanceSupervisor?.id || data.supervisor?.id || null,
      tripsheetNo: data.tripsheetNo || data.tripSheet?.tripSheetNumber || '',
      vehicleNumber:
        data.vehicleNumber ||
        data.vehicle?.vehicleNumber ||
        data.tripSheet?.vehicle?.vehicleNumber ||
        '',
      tripId: data.tripId || data.trip?.id || null,
      tripNumber: data.tripNumber || data.trip?.tripNumber || '',
      driverId:
        data.driverId || data.driver?.id || data.tripSheet?.driver?.id || null,
      driverName:
        data.driverName ||
        data.driver?.nameCode ||
        data.tripSheet?.driver?.nameCode ||
        '',
      driverMobile:
        data.driverMobile ||
        data.driver?.mobile ||
        data.tripSheet?.driver?.mobile ||
        '',
      tripStatus:
        data.tripStatus ||
        data.trip?.status?.codeValue ||
        data.tripSheet?.trips?.find((tr: any) => tr.id === data.tripId || tr.id === data.trip?.id)?.status?.codeValue ||
        '',
      fleetTrafficName:
        data.fleetTrafficName ||
        data.vehicle?.fleetTraffic?.fleetTrafficName ||
        '',
      fleetSupervisorName:
        data.fleetSupervisorName ||
        data.vehicle?.fleetTraffic?.fleetSupervisor?.nameCode ||
        '',
      maintenanceSupervisorName:
        data.maintenanceSupervisorName ||
        data.maintenanceSupervisor?.nameCode ||
        '',
      currentGPSLocation:
        data.currentGPSLocation ||
        data.tripSheet?.vehicle?.gpsLastLocation ||
        '',

      ormDate: data.ormDate ? new Date(data.ormDate) : null,
      ormTypeId: data.ormTypeId || data.ormType?.id || null,
      workGroupId: data.workGroupId || null,
      workItemId: data.workItemId || data.workItem?.id || null,
      nearestCityId: data.nearestCityId || data.nearestCity?.id || null,
      nearestBranch: data.nearestBranch || '',
      ormNatureId: data.ormNatureId || data.ormNature?.id || null,
      ormPlace: data.ormPlace || '',
      lat: data.lat ?? null,
      lng: data.lng ?? null,
      approxAmount: data.approxAmount ?? null,
      driverComments: data.driverComments || '',
      fleetSupervisorRemarks: data.fleetSupervisorRemarks || '',
      maintenanceSupervisorRemarks: data.maintenanceSupervisorRemarks || '',
      remark: data.remark || '',
    });

    // Patch parts array
    const partsArray = this.form.get('parts') as FormArray;
    partsArray.clear();
    this.partRowPayloads = [];
    this.editingRowIndex = null;
    if (Array.isArray(data.parts)) {
      data.parts.forEach((p: any) => {
        const itemGroupId = p.itemGroup?.id || p.itemGroupId || null;
        const itemSubGroupId = p.itemSubGroup?.id || p.itemSubGroupId || null;
        const itemId = p.item?.id || p.itemId || null;
        partsArray.push(this.buildPartRow(itemGroupId, itemSubGroupId, itemId, p.qty, !!p.oldPartsReturnRequired));
        this.partRowPayloads.push({
          itemSubGroupPayload: this.buildItemSubGroupPayload(itemGroupId),
          itemPayload: this.buildItemPayload(itemSubGroupId),
          itemSubGroupSelectedData: p.itemSubGroup
            ? { id: p.itemSubGroup.id, nameCode: p.itemSubGroup.nameCode }
            : null,
          itemSelectedData: p.item
            ? { id: p.item.id, nameCode: p.item.nameCode }
            : null,
          itemGroupSelectedData: p.itemGroup
            ? { id: p.itemGroup.id, nameCode: p.itemGroup.nameCode }
            : null,
        });
      });
    }

    // Existing attachments
    if (Array.isArray(data.attachments)) {
      this.existingFiles = data.attachments;
      this.form.get('attachments')?.setValue(data.attachments);
    }
  }

  onSupervisorSelect(option: any): void {
    if (option) {
      this.form.patchValue({
        maintenanceSupervisorName: option.nameCode || option.name || '',
      });
    } else {
      this.form.patchValue({
        maintenanceSupervisorName: '',
      });
    }
  }

  // ─── Dynamic dropdown handlers & Parts Table Management ────────────────────
  editingRowIndex: number | null = null;

  get partsArray(): FormArray {
    return this.form.get('parts') as FormArray;
  }

  private buildPartRow(
    itemGroupId: any = null,
    itemSubGroupId: any = null,
    itemId: any = null,
    qty: any = null,
    oldPartsReturnRequired = true
  ): FormGroup {
    return this.fb.group({
      itemGroupId: [itemGroupId],
      itemSubGroupId: [itemSubGroupId],
      itemId: [itemId, Validators.required],
      qty: [qty, [Validators.required, Validators.min(1)]],
      oldPartsReturnRequired: [oldPartsReturnRequired],
    });
  }

  addPartRow(): void {
    if (this.isViewMode) return;

    if (this.editingRowIndex !== null) {
      const currentRow = this.partsArray.at(this.editingRowIndex) as FormGroup;
      if (currentRow) {
        currentRow.markAllAsTouched();
        const currentItemId = currentRow.get('itemId')?.value;
        if (!currentItemId) {
          this.utilityService.showWarn(
            this.t('errorMessages.itemRequired', 'Item is required in the current parts row before adding another.')
          );
          this.cdr.markForCheck();
          return;
        }

        const isDuplicate = this.partsArray.controls.some((ctrl, idx) => {
          return idx !== this.editingRowIndex && ctrl.get('itemId')?.value === currentItemId;
        });
        if (isDuplicate) {
          const itemName = this.getPartItemName(this.editingRowIndex) || 'Item';
          this.utilityService.showWarn(
            this.t('errorMessages.duplicateItemInList', `Duplicate item "${itemName}" is not allowed in parts list. Each item must be unique.`)
          );
          this.cdr.markForCheck();
          return;
        }

        if (currentRow.get('qty')?.invalid) {
          this.utilityService.showWarn(
            this.t('errorMessages.qtyRequired', 'Qty is required and must be at least 1 in the current parts row.')
          );
          this.cdr.markForCheck();
          return;
        }
      }
    }

    this.partsArray.push(this.buildPartRow(this.defaultItemGroupId));
    this.partRowPayloads.push({
      itemSubGroupPayload: this.buildItemSubGroupPayload(this.defaultItemGroupId),
      itemPayload: { sortBy: 'nameCode', sortOrder: 'asc' },
      itemSubGroupSelectedData: null,
      itemSelectedData: null,
      itemGroupSelectedData: null,
    });
    this.editingRowIndex = this.partsArray.length - 1;
    this.cdr.markForCheck();
  }

  editPartRow(index: number): void {
    if (this.isViewMode) return;

    if (this.editingRowIndex !== null && this.editingRowIndex !== index) {
      const currentRow = this.partsArray.at(this.editingRowIndex) as FormGroup;
      if (currentRow) {
        currentRow.markAllAsTouched();
        const currentItemId = currentRow.get('itemId')?.value;
        if (!currentItemId) {
          this.utilityService.showWarn(
            this.t('errorMessages.itemRequired', 'Item is required in the current parts row before editing another row.')
          );
          this.cdr.markForCheck();
          return;
        }
        const isDuplicate = this.partsArray.controls.some((ctrl, idx) => {
          return idx !== this.editingRowIndex && ctrl.get('itemId')?.value === currentItemId;
        });
        if (isDuplicate) {
          const itemName = this.getPartItemName(this.editingRowIndex) || 'Item';
          this.utilityService.showWarn(
            this.t('errorMessages.duplicateItemInList', `Duplicate item "${itemName}" is not allowed in parts list. Each item must be unique.`)
          );
          this.cdr.markForCheck();
          return;
        }
        if (currentRow.get('qty')?.invalid) {
          this.utilityService.showWarn(
            this.t('errorMessages.qtyRequired', 'Qty is required and must be at least 1 in the current parts row.')
          );
          this.cdr.markForCheck();
          return;
        }
      }
    }

    this.editingRowIndex = index;
    this.cdr.markForCheck();
  }

  savePartRow(index: number): void {
    if (this.isViewMode) return;

    const row = this.partsArray.at(index) as FormGroup;
    if (!row) return;

    row.markAllAsTouched();
    const itemId = row.get('itemId')?.value;
    if (!itemId) {
      this.utilityService.showWarn(
        this.t('errorMessages.itemRequired', 'Item is required in the parts list row.')
      );
      this.cdr.markForCheck();
      return;
    }

    const isDuplicate = this.partsArray.controls.some((ctrl, idx) => {
      return idx !== index && ctrl.get('itemId')?.value === itemId;
    });

    if (isDuplicate) {
      const itemName = this.getPartItemName(index) || 'Item';
      this.utilityService.showWarn(
        this.t('errorMessages.duplicateItemInList', `Duplicate item "${itemName}" is not allowed in parts list. Each item must be unique.`)
      );
      this.cdr.markForCheck();
      return;
    }

    if (row.get('qty')?.invalid) {
      this.utilityService.showWarn(
        this.t('errorMessages.qtyRequired', 'Qty is required and must be at least 1 in the parts list row.')
      );
      this.cdr.markForCheck();
      return;
    }

    this.editingRowIndex = null;
    this.cdr.markForCheck();
  }

  removePartRow(index: number): void {
    if (this.isViewMode) return;

    this.partsArray.removeAt(index);
    this.partRowPayloads.splice(index, 1);
    if (this.editingRowIndex === index) {
      this.editingRowIndex = null;
    } else if (this.editingRowIndex !== null && this.editingRowIndex > index) {
      this.editingRowIndex--;
    }
    this.cdr.markForCheck();
  }

  getPartSubGroupName(index: number): string {
    return (
      this.partRowPayloads[index]?.itemSubGroupSelectedData?.nameCode ||
      this.partRowPayloads[index]?.itemSubGroupSelectedData?.name ||
      ''
    );
  }

  getPartItemName(index: number): string {
    return (
      this.partRowPayloads[index]?.itemSelectedData?.nameCode ||
      this.partRowPayloads[index]?.itemSelectedData?.itemName ||
      this.partRowPayloads[index]?.itemSelectedData?.name ||
      ''
    );
  }

  private buildItemSubGroupPayload(itemGroupId: any): any {
    const payload: any = { sortBy: 'nameCode', sortOrder: 'asc' };
    if (itemGroupId) {
      payload.filters = { itemGroupId };
    }
    return payload;
  }

  private buildItemPayload(itemSubGroupId: any): any {
    const payload: any = { sortBy: 'nameCode', sortOrder: 'asc', select: { id: true, nameCode: true } };
    if (itemSubGroupId) {
      payload.filters = { itemSubGroupId };
    }
    return payload;
  }

  // ─── Cascade handlers for parts rows ─────────────────────────────────────
  onPartItemGroupSelect(index: number, option: any): void {
    const row = this.partsArray.at(index) as FormGroup;
    row.patchValue({ itemSubGroupId: null, itemId: null });
    const id = option?.id ?? null;
    this.partRowPayloads[index].itemGroupSelectedData = option
      ? { id: option.id, nameCode: option.nameCode || option.name || '' }
      : null;
    this.partRowPayloads[index].itemSubGroupPayload = this.buildItemSubGroupPayload(id);
    this.partRowPayloads[index].itemPayload = this.buildItemPayload(null);
    this.partRowPayloads[index].itemSubGroupSelectedData = null;
    this.partRowPayloads[index].itemSelectedData = null;
    this.cdr.markForCheck();
  }

  onPartItemSubGroupSelect(index: number, option: any): void {
    const row = this.partsArray.at(index) as FormGroup;
    row.patchValue({ itemSubGroupId: option?.id ?? null, itemId: null });
    const id = option?.id ?? null;
    this.partRowPayloads[index].itemSubGroupSelectedData = option
      ? { id: option.id, nameCode: option.nameCode || option.name || '' }
      : null;
    this.partRowPayloads[index].itemPayload = this.buildItemPayload(id);
    this.partRowPayloads[index].itemSelectedData = null;
    this.cdr.markForCheck();
  }

  onPartItemSelect(index: number, option: any): void {
    const row = this.partsArray.at(index) as FormGroup;
    if (!option) {
      row.patchValue({ itemId: null });
      this.partRowPayloads[index].itemSelectedData = null;
      this.cdr.markForCheck();
      return;
    }

    const selectedId = option.id;
    const selectedName = option.nameCode || option.itemName || option.name || 'Item';
    row.patchValue({ itemId: selectedId });
    this.partRowPayloads[index].itemSelectedData = {
      id: option.id,
      nameCode: selectedName,
    };

    const isDuplicate = this.partsArray.controls.some((ctrl, idx) => {
      return idx !== index && ctrl.get('itemId')?.value === selectedId;
    });

    if (isDuplicate) {
      this.utilityService.showWarn(
        this.t(
          'errorMessages.duplicateItemInList',
          `Duplicate item "${selectedName}" is not allowed in parts list. Each item must be unique.`
        )
      );
    }
    this.cdr.markForCheck();
  }

  // ─── Trip sheet select → auto-fill readonly fields ────────────────────────
  onTripSheetSelect(option: any): void {
    console.log('onTripSheetSelect option:', option);
    if (!option) {
      this.form.patchValue({
        tripSheetId: null,
        tripsheetNo: '',
        vehicleNumber: '',
        vehicleId: null,
        tripId: null,
        tripNumber: '',
        tripStatus: '',
        driverId: null,
        driverName: '',
        driverMobile: '',
        fleetTrafficName: '',
        fleetSupervisorName: '',
        currentGPSLocation: '',
      });
      this.tripSheetSelectedData = null;
      this.cdr.markForCheck();
      return;
    }

    this.tripSheetSelectedData = option;

    this.form.patchValue({
      tripSheetId: option.id,
      tripsheetNo: option.tripSheetNumber || '',
      vehicleNumber: option.vehicle?.vehicleNumber || option.vehicleNumber || '',
      vehicleId: option.vehicleId || option.vehicle?.id || null,
      tripId: option.tripId || null,
      tripNumber: option.tripNumber || '',
      tripStatus: option.tripStatus || '',
      driverId: option.driver?.id || null,
      driverName: option.driver?.nameCode || '',
      driverMobile: option.driver?.mobile || '',
      fleetTrafficName: option.vehicle?.fleetTraffic?.fleetTrafficName || '',
      fleetSupervisorName: option.fleetSupervisor?.nameCode || option.vehicle?.fleetTraffic?.fleetSupervisor?.nameCode || '',
      currentGPSLocation: option.vehicle?.gpsLastLocation || '',
    });
    this.cdr.markForCheck();
  }

  // ─── Vehicle select (when tripsheet is not required) ──────────────────────
  onVehicleSelect(option: any): void {
    console.log('onVehicleSelect option:', option);
    if (!option) {
      this.form.patchValue({
        vehicleNumber: '',
        vehicleId: null,
        tripSheetId: null,
        tripsheetNo: '',
        tripId: null,
        tripNumber: '',
        tripStatus: '',
        driverId: null,
        driverName: '',
        driverMobile: '',
        fleetTrafficName: '',
        fleetSupervisorName: '',
        currentGPSLocation: '',
      });
      this.vehicleSelectedData = null;
      this.cdr.markForCheck();
      return;
    }

    const driverNameStr = option.currentDriverName || option.currentDriverCode || '';
    const supervisorNameStr =
      typeof option.fleetSupervisor === 'object'
        ? option.fleetSupervisor?.nameCode || option.fleetSupervisor?.name || ''
        : option.fleetSupervisor || '';

    this.vehicleSelectedData = option;

    this.form.patchValue({
      vehicleId: option.id,
      vehicleNumber: option.vehicleNumber || '',
      tripSheetId: null,
      tripsheetNo: '',
      tripId: null,
      tripNumber: '',
      tripStatus: '',
      driverId: option.currentDriverId || null,
      driverName: driverNameStr,
      driverMobile: option.currentDriverMobile || '',
      fleetTrafficName: option.fleetTraffic?.fleetTrafficName || '',
      fleetSupervisorName: supervisorNameStr,
      currentGPSLocation: option.gpsLastLocation || '',
    });
    this.cdr.markForCheck();
  }

  onNearestCitySelect(option: any): void {
    if (!option) {
      this.form.patchValue({ nearestBranch: '' });
      this.cdr.markForCheck();
      return;
    }
    const branchName = option.clientWiseCity?.[0]?.hub?.nameCode || '';
    this.form.patchValue({ nearestBranch: branchName });
    this.cdr.markForCheck();
  }

  // ─── WorkGroup → WorkItem dependency ─────────────────────────────────────
  onWorkGroupSelect(option: any): void {
    this.form.patchValue({ workItemId: null });
    this.workItemSelectedData = null;
    const workSubGroupId = option?.id ?? null;
    this.rebuildWorkItemPayload(workSubGroupId);
  }

  private rebuildWorkItemPayload(workSubGroupId: any): void {
    this.workItemPayload = {
      page: 0,
      limit: 25,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      select: { id: true, nameCode: true, itemId: true, workSubGroupId: true },
      ...(workSubGroupId ? { filters: { workSubGroupId } } : {}),
    };
    this.cdr.markForCheck();
  }

  // ─── Files change ─────────────────────────────────────────────────────────
  onFilesChange(files: any[]): void {
    this.uploadedFiles = files;
    this.form.get('attachments')?.setValue(files);
  }

  // ─── Location Search Methods ──────────────────────────────────────────────
  searchLocation(event: any): void {
    const query = event?.query ?? '';
    this.locationSearchSubject.next(query);
  }

  selectLocation(event: any): void {
    const selectedItem = event?.value || event;
    const formattedAddress = selectedItem?.formattedAddress ?? '';
    const lat = selectedItem?.location?.lat ?? null;
    const lng = selectedItem?.location?.lng ?? null;

    this.form.patchValue({
      ormPlace: formattedAddress,
      lat: lat,
      lng: lng
    });
  }

  private getFormValidationErrorMessage(): string {
    if (this.ORM_TRIPSHEET_REQUIRED && this.form.get('tripSheetId')?.invalid) {
      return this.t('errorMessages.vehicleRequired', 'Vehicle is required.');
    }
    if (!this.ORM_TRIPSHEET_REQUIRED && this.form.get('vehicleId')?.invalid) {
      return this.t('errorMessages.vehicleRequired', 'Vehicle is required.');
    }
    if (this.form.get('maintenanceSupervisorId')?.invalid) {
      return this.t('errorMessages.maintenanceSupervisorRequired', 'Maintenance Supervisor is required.');
    }
    if (this.form.get('ormDate')?.invalid) {
      return this.t('errorMessages.ormDateRequired', 'ORM Date is required.');
    }
    if (this.form.get('ormTypeId')?.invalid) {
      return this.t('errorMessages.ormTypeRequired', 'ORM Type is required.');
    }
    if (this.form.get('ormPlace')?.invalid) {
      return this.t('errorMessages.ormPlaceRequired', 'ORM Location is required.');
    }
    if (this.form.get('workGroupId')?.invalid) {
      return this.t('errorMessages.workGroupRequired', 'Work Group is required.');
    }
    if (this.form.get('ormNatureId')?.invalid) {
      return this.t('errorMessages.ormNatureRequired', 'ORM Nature is required.');
    }
    if (this.form.get('approxAmount')?.invalid) {
      return this.t('errorMessages.approxAmountRequired', 'Requested Amount is required.');
    }
    for (let i = 0; i < this.partsArray.length; i++) {
      const partCtrl = this.partsArray.at(i) as FormGroup;
      if (partCtrl.get('itemId')?.invalid) {
        return this.t('errorMessages.itemRequired', `Item is required in parts row #${i + 1}.`);
      }
      if (partCtrl.get('qty')?.invalid) {
        return this.t('errorMessages.qtyRequired', `Qty is required in parts row #${i + 1}.`);
      }
    }
    return this.t('errorMessages.invalidForm', 'Please fix validation errors before submitting.');
  }

  // ─── Save / Submit ───────────────────────────────────────────────────────────────
  onSubmit(isSubmitAction = false): void {
    if (this.isViewMode || this.isSubmitting) return;

    // If a row is currently in edit mode, validate and save it before submitting
    if (this.editingRowIndex !== null) {
      const editingRow = this.partsArray.at(this.editingRowIndex) as FormGroup;
      if (editingRow) {
        editingRow.markAllAsTouched();
        if (editingRow.get('itemId')?.invalid) {
          this.utilityService.showWarn(
            this.t('errorMessages.itemRequired', `Item is required in parts row #${this.editingRowIndex + 1}.`)
          );
          return;
        }
        if (editingRow.get('qty')?.invalid) {
          this.utilityService.showWarn(
            this.t('errorMessages.qtyRequired', `Qty must be at least 1 in parts row #${this.editingRowIndex + 1}.`)
          );
          return;
        }
        const editingItemId = editingRow.get('itemId')?.value;
        const isDuplicate = this.partsArray.controls.some((ctrl, idx) => {
          return idx !== this.editingRowIndex && ctrl.get('itemId')?.value === editingItemId;
        });
        if (isDuplicate) {
          const itemName = this.getPartItemName(this.editingRowIndex) || 'Item';
          this.utilityService.showWarn(
            this.t(
              'errorMessages.duplicateItemInList',
              `Duplicate item "${itemName}" is not allowed in parts list. Each item must be unique.`
            )
          );
          return;
        }
      }
      this.editingRowIndex = null;
    }

    // Final duplicate check across all rows
    const seen = new Set<string>();
    for (let i = 0; i < this.partsArray.length; i++) {
      const itemId = this.partsArray.at(i)?.get('itemId')?.value;
      if (itemId) {
        if (seen.has(itemId)) {
          const itemName = this.getPartItemName(i) || 'Item';
          this.utilityService.showWarn(
            this.t(
              'errorMessages.duplicateItemInList',
              `Duplicate item "${itemName}" is not allowed in parts list. Each item must be unique.`
            )
          );
          return;
        }
        seen.add(itemId);
      }
    }

    // Mark everything touched to trigger validation UI
    this.form.markAllAsTouched();
    this.partsArray.controls.forEach((g) => (g as FormGroup).markAllAsTouched());

    if (this.form.invalid) {
      const errorMsg = this.getFormValidationErrorMessage();
      this.utilityService.showWarn(errorMsg);
      return;
    }

    this.isSubmitting = true;
    const rawValue = this.form.getRawValue();
    const { attachments, ...restPayload } = rawValue;

    // Build final payload
    const payload: any = {
      ...restPayload,
      tripSheetId: this.ORM_TRIPSHEET_REQUIRED ? restPayload.tripSheetId : null,
      vehicleId: restPayload.vehicleId || null,
      tripId: this.ORM_TRIPSHEET_REQUIRED ? (restPayload.tripId || null) : null,
      driverMobile: restPayload.driverMobile || '',
      tripStatus: this.ORM_TRIPSHEET_REQUIRED ? (restPayload.tripStatus || '') : '',
      nearestBranch: restPayload.nearestBranch || '',
      submit: isSubmitAction,
      parts: (restPayload.parts || []).map((p: any) => ({
        itemGroupId: p.itemGroupId,
        itemSubGroupId: p.itemSubGroupId,
        itemId: p.itemId,
        qty: p.qty,
        oldPartsReturnRequired: !!p.oldPartsReturnRequired,
      })),
    };

    // Check for new files with originalFile
    const newFiles = (this.uploadedFiles || []).filter(
      (f: any) => f && f.originalFile instanceof File
    );

    if (newFiles.length > 0) {
      // Build FormData
      const formData = new FormData();
      formData.append('data', JSON.stringify(payload));
      newFiles.forEach((item: any) => {
        const uniqueId = item.id;
        const meta = { ...item, uniqueId };
        const fileName =
          item.originalFile instanceof File
            ? item.originalFile.name
            : 'unnamed_blob';
        formData.append('files', item.originalFile, `${uniqueId}_${fileName}`);
        formData.append('filesMeta', JSON.stringify(meta));
      });
      this.sendRequest(formData);
    } else {
      this.sendRequest(payload);
    }
  }

  private sendRequest(payload: any): void {
    const request$ = this.isEditMode && this.recordId
      ? this.fleetService.updateOrm(this.recordId, payload)
      : this.fleetService.addOrm(payload);

    request$.subscribe({
      next: (res: any) => {
        this.isSubmitting = false;
        this.utilityService.showSuccess(
          res?.message ||
          res?.data?.message ||
          this.t('info.jobSheetSubmitted', 'ORM saved successfully.')
        );
        this.router.navigate(['/fleet-maintenance/orm']);
      },
      error: (err: any) => {
        this.isSubmitting = false;
        this.utilityService.showError(
          err?.error?.message ||
          this.t('errorMessages.invalidForm', 'Failed to save ORM.')
        );
        this.cdr.markForCheck();
      },
    });
  }

  onCancel(): void {
    this.router.navigate(['/fleet-maintenance/orm']);
  }

  // ─── Template helpers ─────────────────────────────────────────────────────
  isFieldInvalid(controlName: string): boolean {
    const ctrl = this.form.get(controlName);
    return !!(ctrl && ctrl.invalid && ctrl.touched);
  }

  isPartFieldInvalid(rowIndex: number, controlName: string): boolean {
    const ctrl = this.partsArray.at(rowIndex)?.get(controlName);
    return !!(ctrl && ctrl.invalid && ctrl.touched);
  }

  getPartControl(rowIndex: number, controlName: string) {
    return this.partsArray.at(rowIndex)?.get(controlName);
  }
}
