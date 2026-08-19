import {
  Component,
  OnInit,
  inject,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  signal
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormArray,
  Validators,
  ReactiveFormsModule,
  FormsModule
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';

import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import {
  SortableFilterTableComponent,
  SortableFilterColumn
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { TyreJobsheetService } from '../tyre-jobsheet.service';
import {
  TyreDetailItem,
  TyreJobSheetHeader,
  TyreChecklistItem,
  WheelPositionRef
} from '../tyre-jobsheet.interfaces';
import {
  VEHICLE_ENDPOINTS,
  LOCATION_ENDPOINTS,
  USER_ENDPOINTS,
  QUICK_CODE_ENDPOINTS
} from '@/apiEndPoint';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CardModule } from 'primeng/card';
import { TooltipModule } from 'primeng/tooltip';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { DialogModule } from 'primeng/dialog';
import { CheckboxModule } from 'primeng/checkbox';
import { TextareaModule } from 'primeng/textarea';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-tyre-jobsheet-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    LazyDropdownComponent,
    SortableFilterTableComponent,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    CardModule,
    TooltipModule,
    DatePickerModule,
    SelectModule,
    DialogModule,
    CheckboxModule,
    TextareaModule,
    ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './tyre-jobsheet-form.component.html',
  styleUrl: './tyre-jobsheet-form.component.scss'
})
export class TyreJobsheetFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly tyreJobsheetService = inject(TyreJobsheetService);
  private readonly utilityService = inject(UtilityService);
  private readonly translationService = inject(TranslationService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly t = this.translationService.translate.bind(this.translationService);

  // Navigation data captured in constructor
  private readonly navigationInfo: any;

  // Endpoints & Payloads for LazyDropdowns
  readonly vehicleEndpoint = VEHICLE_ENDPOINTS.GET_ALL;
  readonly vehiclePayload = {
    sortBy: 'vehicleNumber',
    sortOrder: 'asc',
    select: {
      id: true,
      vehicleNumber: true,
      modelName: true,
      totalTyres: true,
      noOfTyresWithoutStepney: true,
      noOfStepney: true,
      totalKilometer: true,
      currentDriverId: true,
      currentDriverName: true,
      currentDriverCode: true,
      currentDriverMobile: true,
      controllingLocationId: true
    }
  };

  readonly locationEndpoint = LOCATION_ENDPOINTS.GET_ALL;
  readonly locationPayload = {
    sortBy: 'locationName',
    sortOrder: 'asc',
    select: {
      id: true,
      locationName: true,
      locationCode: true,
      nameCode: true
    }
  };

  readonly userEndpoint = USER_ENDPOINTS.GET_ALL;
  readonly supervisorPayload = {
    sortBy: 'name',
    sortOrder: 'asc',
    select: {
      id: true,
      name: true,
      nameCode: true,
      code: true
    }
  };

  readonly wheelPositionEndpoint = QUICK_CODE_ENDPOINTS.GET_ALL;
  readonly wheelPositionPayload = {
    filters: {
      codeType: 'TyreWheelPosition'
    },
    select: {
      id: true,
      codeValue: true,
      codeDescription: true
    },
    sortBy: 'codeValue',
    sortOrder: 'asc'
  };

  // Prefilled LazyDropdown Option Data
  selectedLocationOption: any = null;
  selectedVehicleOption: any = null;
  selectedSupervisorOption: any = null;

  // Wheel positions loaded from General Code API (codeType: 'TyreWheelPosition')
  wheelPositionOptions = signal<WheelPositionRef[]>([]);

  // State Signals
  activeView = signal<'form' | 'visual'>('form');
  isViewOnly = signal<boolean>(false);
  isEditMode = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  isSubmitting = signal<boolean>(false);
  showChecklistModal = signal<boolean>(false);

  jobSheetId: string | null = null;
  returnUrl = '/fleet-maintenance/tyre-jobsheet';

  maxAllowedTyres = 11;
  form!: FormGroup;

  // SortableFilterTable Column Definitions
  tyreTableColumns: SortableFilterColumn[] = [
    {
      key: 'index',
      header: '#',
      minWidth: '50px',
      align: 'center',
      sortable: false,
      filterable: false
    },
    {
      key: 'tyreNumber',
      header: this.t('label.tyreNumber', 'Tyre Number'),
      minWidth: '130px',
      sortable: true,
      filterable: true,
      getValue: (row) => row?.get('tyreNumber')?.value || ''
    },
    {
      key: 'sol',
      header: this.t('label.solFlags', 'S / O / L'),
      minWidth: '95px',
      align: 'center',
      sortable: false,
      filterable: false
    },
    {
      key: 'makeModel',
      header: this.t('label.makeModel', 'Make & Model'),
      minWidth: '160px',
      sortable: true,
      filterable: true,
      getValue: (row) => `${row?.get('make')?.value || ''} ${row?.get('model')?.value || ''}`.trim()
    },
    {
      key: 'lastWp',
      header: 'Last WP',
      minWidth: '85px',
      align: 'center',
      sortable: true,
      filterable: true,
      getValue: (row) => row?.get('lastWp')?.value || this.getWpCodeById(row?.get('lastWheelPositionId')?.value) || ''
    },
    {
      key: 'lastDate',
      header: 'Last Date',
      minWidth: '95px',
      align: 'center',
      sortable: true,
      filterable: true,
      getValue: (row) => row?.get('lastWPDate')?.value || row?.get('lastDate')?.value || ''
    },
    {
      key: 'lastPsi',
      header: 'Last PSI',
      minWidth: '80px',
      align: 'center',
      sortable: true,
      filterable: true,
      getValue: (row) => String(row?.get('lastPSI')?.value ?? row?.get('lastPsi')?.value ?? '')
    },
    {
      key: 'lastNsd',
      header: 'Last NSD',
      minWidth: '80px',
      align: 'center',
      sortable: true,
      filterable: true,
      getValue: (row) => String(row?.get('lastNSD')?.value ?? row?.get('lastNsd')?.value ?? '')
    },
    {
      key: 'currentWp',
      header: 'Current WP',
      minWidth: '140px',
      align: 'center',
      sortable: true,
      filterable: true,
      getValue: (row) => row?.get('currentWp')?.value || this.getWpCodeById(row?.get('currentWheelPositionId')?.value) || ''
    },
    {
      key: 'currentDate',
      header: 'Date',
      minWidth: '140px',
      align: 'center',
      sortable: true,
      filterable: true,
      getValue: (row) => {
        const val = row?.get('currentWPDate')?.value || row?.get('wpDate')?.value;
        if (val instanceof Date) return val.toISOString().slice(0, 10);
        return val || '';
      }
    },
    {
      key: 'currentPsi',
      header: 'PSI',
      minWidth: '80px',
      align: 'center',
      sortable: true,
      filterable: true,
      getValue: (row) => String(row?.get('currentPSI')?.value ?? row?.get('psi')?.value ?? '')
    },
    {
      key: 'currentNsd',
      header: 'NSD',
      minWidth: '80px',
      align: 'center',
      sortable: true,
      filterable: true,
      getValue: (row) => String(row?.get('currentNSD')?.value ?? row?.get('nsd')?.value ?? '')
    },
    {
      key: 'prevKm',
      header: 'Prev KM',
      minWidth: '85px',
      align: 'center',
      sortable: true,
      filterable: true,
      getValue: (row) => String(row?.get('prevKmRun')?.value ?? '')
    },
    {
      key: 'totalKm',
      header: 'Total KM',
      minWidth: '85px',
      align: 'center',
      sortable: true,
      filterable: true,
      getValue: (row) => String(row?.get('totalKmRun')?.value ?? '')
    }
  ];

  // Checklist items
  checklistItems: TyreChecklistItem[] = [
    {
      id: 1,
      itemKey: 'tyrePressureCheck',
      itemText: 'Tyre Pressure Checked & Corrected to Specification',
      checked: true,
      remarks: 'All tyres inflated to specification standard'
    },
    {
      id: 2,
      itemKey: 'wheelNutTorqueCheck',
      itemText: 'Wheel Nut Torque & Rim Inspection Completed',
      checked: true,
      remarks: 'Torqued to standard 650 Nm'
    },
    {
      id: 3,
      itemKey: 'stepneyMountingCheck',
      itemText: 'Stepney Mounting & Carrier Lock Verified',
      checked: true,
      remarks: 'Locked securely in carrier'
    },
    {
      id: 4,
      itemKey: 'nsdComplianceCheck',
      itemText: 'Non-Skid Depth (NSD) Minimum Compliance (> 3mm)',
      checked: true,
      remarks: 'All fitted tyres meet safety tread limits'
    }
  ];

  constructor() {
    const nav: any = this.router.getCurrentNavigation();
    this.navigationInfo =
      nav?.extras?.info ||
      nav?.extras?.state?.info ||
      (window.history.state ? window.history.state.info : null);
  }

  ngOnInit(): void {
    this.initForm();
    this.loadWheelPositions();
    this.loadInitialState();
  }

  loadWheelPositions(): void {
    this.tyreJobsheetService.getWheelPositions().subscribe({
      next: (res: any) => {
        const list = res?.data?.data || res?.data || [];
        if (Array.isArray(list) && list.length > 0) {
          this.wheelPositionOptions.set(list);
          this.syncTyresWithWheelPositions();
        }
        this.cdr.markForCheck();
      },
      error: () => {}
    });
  }

  private syncTyresWithWheelPositions(): void {
    this.tyresArray.controls.forEach((ctrl) => {
      const cWp = ctrl.get('currentWp')?.value;
      const cWpId = ctrl.get('currentWheelPositionId')?.value;
      if (!cWpId && cWp) {
        const match = this.wheelPositionOptions().find(
          (o) => o.codeValue?.toLowerCase() === cWp.toLowerCase()
        );
        if (match) {
          ctrl.patchValue({ currentWheelPositionId: match.id });
        }
      } else if (cWpId && !cWp) {
        const match = this.wheelPositionOptions().find((o) => o.id === cWpId);
        if (match) {
          ctrl.patchValue({ currentWp: match.codeValue });
        }
      }

      const lWp = ctrl.get('lastWp')?.value;
      const lWpId = ctrl.get('lastWheelPositionId')?.value;
      if (!lWpId && lWp) {
        const match = this.wheelPositionOptions().find(
          (o) => o.codeValue?.toLowerCase() === lWp.toLowerCase()
        );
        if (match) {
          ctrl.patchValue({ lastWheelPositionId: match.id });
        }
      } else if (lWpId && !lWp) {
        const match = this.wheelPositionOptions().find((o) => o.id === lWpId);
        if (match) {
          ctrl.patchValue({ lastWp: match.codeValue });
        }
      }
    });
  }

  getWheelPositionOption(id: string | null | undefined, code?: string | null): WheelPositionRef | null {
    if (id) {
      const match = this.wheelPositionOptions().find((o) => o.id === id);
      if (match) return match;
      return { id, codeValue: code || id };
    }
    if (code) {
      const match = this.wheelPositionOptions().find(
        (o) => o.codeValue?.toLowerCase() === code.toLowerCase()
      );
      if (match) return match;
      return { codeValue: code };
    }
    return null;
  }

  getWpCodeById(id: string | null | undefined): string {
    if (!id) return '';
    const match = this.wheelPositionOptions().find((o) => o.id === id);
    return match?.codeValue || '';
  }

  resolveWheelPositionId(val: string | null | undefined): string | null {
    if (!val) return null;
    const match = this.wheelPositionOptions().find(
      (o) => o.id === val || (o.codeValue && o.codeValue.toLowerCase() === val.toLowerCase())
    );
    return match?.id || (val.length === 36 ? val : null);
  }

  onLazyWheelPositionSelect(ctrl: FormGroup, option: any): void {
    if (option) {
      ctrl.patchValue({
        currentWheelPositionId: option.id || null,
        currentWp: option.codeValue || null
      });
    } else {
      ctrl.patchValue({
        currentWheelPositionId: null,
        currentWp: null
      });
    }
    ctrl.get('currentWheelPositionId')?.markAsDirty();
    ctrl.markAsDirty();
    this.cdr.markForCheck();
  }

  onLazyWheelPositionChange(ctrl: FormGroup, id: string | null): void {
    if (!id) {
      ctrl.patchValue({
        currentWheelPositionId: null,
        currentWp: null
      });
    } else {
      const match = this.wheelPositionOptions().find((o) => o.id === id);
      ctrl.patchValue({
        currentWheelPositionId: id,
        currentWp: match?.codeValue || null
      });
    }
    ctrl.get('currentWheelPositionId')?.markAsDirty();
    ctrl.markAsDirty();
    this.cdr.markForCheck();
  }

  private initForm(): void {
    const today = new Date();
    const expDate = new Date(today.getTime() + 24 * 60 * 60 * 1000);

    this.form = this.fb.group({
      id: [''],
      tyrejobSheetNumber: [''],
      locationId: [''],
      locationName: [''],
      vehicleId: [''],
      vehicleNumber: [''],
      driverId: [''],
      driverName: [''],
      driverMobile: [''],
      driverLicExpiry: [''],
      type: ['Tyre'],
      modelName: [''],
      totalTyres: [6],
      vehicleInDate: [today],
      prevKmReading: [0],
      kmReading: [0],
      addKmRun: [0],
      kmRun: [{ value: 0, disabled: true }],
      expectedCompletionDate: [expDate],
      actualCompletionDate: [null],
      tyreSupervisorId: [''],
      tyreSupervisorName: [''],
      statusId: [''],
      remarks: [''],
      tyreJobSheetDetails: this.fb.array([])
    });
  }

  get tyresArray(): FormArray {
    return this.form.get('tyreJobSheetDetails') as FormArray;
  }

  private loadInitialState(): void {
    const info =
      this.navigationInfo ||
      (window.history.state ? window.history.state.info : null) ||
      (window.history.state && window.history.state.initialValue ? { initialValue: window.history.state.initialValue } : null);

    if (info?.returnUrl) {
      this.returnUrl = info.returnUrl;
    }

    if (info?.viewOnly) {
      this.isViewOnly.set(true);
      this.form.disable();
    }

    const routeId = this.route.snapshot.paramMap.get('id');
    const initialValue = info?.initialValue;

    if (initialValue && (initialValue.id || initialValue.tyrejobSheetNumber || initialValue.vehicleId)) {
      if (initialValue.id) {
        this.jobSheetId = initialValue.id;
        this.isEditMode.set(true);
      }
      // Instantly prefill with initial values from list
      this.populateForm(initialValue);

      // Also fetch full detail from backend to get complete details
      if (initialValue.id) {
        this.loadJobSheetDetail(initialValue.id);
      }
    } else if (routeId) {
      this.jobSheetId = routeId;
      this.isEditMode.set(true);
      this.loadJobSheetDetail(routeId);
    }
  }

  private loadJobSheetDetail(id: string): void {
    this.isLoading.set(true);
    this.tyreJobsheetService.getTyreJobSheetDetail(id).subscribe({
      next: (response: any) => {
        const data = response?.data?.data || response?.data || response;
        if (data) {
          this.populateForm(data);
        }
        this.isLoading.set(false);
        this.cdr.markForCheck();
      },
      error: () => {
        this.utilityService.showError('Failed to load Tyre JobSheet details');
        this.isLoading.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  private populateForm(data: any): void {
    if (!data) return;

    const jsNumber =
      data.tyrejobSheetNumber ||
      data.tyreJobSheetNumber ||
      data.jobSheetNumber ||
      this.form.get('tyrejobSheetNumber')?.value ||
      '';

    const locationId = data.locationId || data.location?.id || '';
    const locationName =
      data.locationName ||
      data.location?.nameCode ||
      data.location?.locationName ||
      '';

    const vehicleId = data.vehicleId || data.vehicle?.id || '';
    const vehicleNumber =
      data.vehicleNumber ||
      data.vehicle?.vehicleNumber ||
      '';

    const driverId = data.driverId || data.vehicle?.currentDriverId || '';
    const driverName =
      data.driverName ||
      (data.vehicle?.currentDriverName
        ? `${data.vehicle.currentDriverName} (${data.vehicle.currentDriverCode || ''})`
        : '');
    const driverMobile = data.driverMobile || data.vehicle?.currentDriverMobile || '';

    const modelName =
      data.modelName ||
      data.vehicle?.modelName ||
      data.vehicle?.model?.modelName ||
      '';

    const totalTyres =
      data.totalTyres ||
      data.vehicle?.totalTyres ||
      data.vehicle?.noOfTyresWithoutStepney ||
      6;

    const tyreSupervisorId =
      data.tyreSupervisorId ||
      data.tyreSupervisor?.id ||
      '';
    const tyreSupervisorName =
      data.tyreSupervisorName ||
      data.tyreSupervisor?.nameCode ||
      data.tyreSupervisor?.name ||
      '';

    const prevKm = data.prevKmReading ?? data.vehicle?.initialKm ?? 0;
    const currKm = data.kmReading ?? data.vehicle?.totalKilometer ?? prevKm;
    const addKm = data.addKmRun ?? 0;

    // Set Option Data for LazyDropdowns
    if (locationId) {
      this.selectedLocationOption = {
        id: locationId,
        nameCode: locationName || locationId,
        locationName: locationName
      };
    }

    if (vehicleId) {
      this.selectedVehicleOption = {
        id: vehicleId,
        vehicleNumber: vehicleNumber || vehicleId
      };
    }

    if (tyreSupervisorId) {
      this.selectedSupervisorOption = {
        id: tyreSupervisorId,
        nameCode: tyreSupervisorName || tyreSupervisorId,
        name: tyreSupervisorName
      };
    }

    this.form.patchValue({
      id: data.id || this.form.get('id')?.value || '',
      tyrejobSheetNumber: jsNumber,
      locationId: locationId,
      locationName: locationName,
      vehicleId: vehicleId,
      vehicleNumber: vehicleNumber,
      driverId: driverId,
      driverName: driverName,
      driverMobile: driverMobile,
      driverLicExpiry: data.driverLicExpiry || 'Valid',
      type: 'Tyre',
      modelName: modelName,
      totalTyres: totalTyres,
      vehicleInDate: data.vehicleInDate ? new Date(data.vehicleInDate) : new Date(),
      prevKmReading: prevKm,
      kmReading: currKm,
      addKmRun: addKm,
      expectedCompletionDate: data.expectedCompletionDate ? new Date(data.expectedCompletionDate) : null,
      actualCompletionDate: data.actualCompletionDate ? new Date(data.actualCompletionDate) : null,
      tyreSupervisorId: tyreSupervisorId,
      tyreSupervisorName: tyreSupervisorName,
      statusId: data.statusId || '',
      remarks: data.remarks || ''
    });

    this.maxAllowedTyres = totalTyres + 1;
    this.calculateKmRun();

    // Populate tyre rows from backend response
    const details = data.tyreJobSheetDetails || data.tyres || data.details || [];
    if (Array.isArray(details) && details.length > 0) {
      this.tyresArray.clear();
      details.forEach((item) => this.addTyreRow(item));
      this.syncTyresWithWheelPositions();
    }

    if (data.checklist && Array.isArray(data.checklist) && data.checklist.length > 0) {
      this.checklistItems = data.checklist;
    }

    if (this.isViewOnly()) {
      this.form.disable();
    }

    this.cdr.markForCheck();
  }

  calculateKmRun(): void {
    const prevKm = Number(this.form.get('prevKmReading')?.value) || 0;
    const currKm = Number(this.form.get('kmReading')?.value) || 0;
    const addKm = Number(this.form.get('addKmRun')?.value) || 0;

    const diff = Math.max(0, currKm - prevKm);
    const totalKmRun = diff + addKm;

    this.form.get('kmRun')?.setValue(totalKmRun);
    this.cdr.markForCheck();
  }

  addTyreRow(item?: Partial<TyreDetailItem>): void {
    // Resolve wheel position IDs and codes
    const lastWpId =
      item?.lastWheelPositionId ||
      item?.lastWheelPosition?.id ||
      (item?.lastWp ? this.resolveWheelPositionId(item.lastWp) : null);

    const lastWpCode =
      item?.lastWheelPosition?.codeValue ||
      item?.lastWp ||
      this.getWpCodeById(lastWpId) ||
      null;

    const currWpId =
      item?.currentWheelPositionId ||
      item?.currentWheelPosition?.id ||
      (item?.currentWp ? this.resolveWheelPositionId(item.currentWp) : null);

    const currentWpCode =
      item?.currentWheelPosition?.codeValue ||
      item?.currentWp ||
      this.getWpCodeById(currWpId) ||
      null;

    const isStepney = item?.stepney ?? item?.isStepney ?? false;
    const isOld = item?.old ?? item?.isOld ?? false;
    const lifeVal = item?.life ?? 0;

    // Historical display values (from backend)
    const lastWpDateVal = item?.lastWPDate || item?.lastDate || null;
    const lastPsiVal = item?.lastPSI != null ? item.lastPSI : (item?.lastPsi != null ? item.lastPsi : null);
    const lastNsdVal = item?.lastNSD != null ? item.lastNSD : (item?.lastNsd != null ? item.lastNsd : null);

    // Current input values (user enters these; null by default unless already entered/saved)
    const currWpDateVal = item?.currentWPDate ? new Date(item.currentWPDate) : (item?.wpDate ? new Date(item.wpDate) : null);
    const currPsiVal = item?.currentPSI != null ? item.currentPSI : (item?.psi != null ? item.psi : null);
    const currNsdVal = item?.currentNSD != null ? item.currentNSD : (item?.nsd != null ? item.nsd : null);
    const prevKmVal = item?.prevKmRun != null ? item.prevKmRun : null;
    const totalKmVal = item?.totalKmRun != null ? item.totalKmRun : null;

    const rowGroup = this.fb.group({
      id: [item?.id || ''],
      tyreJobSheetHeaderId: [item?.tyreJobSheetHeaderId || ''],
      tyreId: [item?.tyreId || ''],
      tyreNumber: [item?.tyreNumber || ''],
      stepney: [isStepney],
      isStepney: [isStepney],
      old: [isOld],
      isOld: [isOld],
      life: [lifeVal],
      make: [item?.make || ''],
      model: [item?.model || ''],
      size: [item?.size || ''],
      tyreType: [item?.tyreType || ''],
      lastWheelPositionId: [lastWpId],
      lastWp: [lastWpCode],
      lastWPDate: [lastWpDateVal],
      lastDate: [lastWpDateVal],
      lastPSI: [lastPsiVal],
      lastPsi: [lastPsiVal],
      lastNSD: [lastNsdVal],
      lastNsd: [lastNsdVal],
      currentWheelPositionId: [currWpId],
      currentWp: [currentWpCode],
      currentWPDate: [currWpDateVal],
      wpDate: [currWpDateVal],
      currentPSI: [currPsiVal, [Validators.min(0)]],
      psi: [currPsiVal, [Validators.min(0)]],
      currentNSD: [currNsdVal, [Validators.min(0)]],
      nsd: [currNsdVal, [Validators.min(0)]],
      prevKmRun: [prevKmVal],
      totalKmRun: [totalKmVal],
      remarks: [item?.remarks || null]
    });

    if (this.isViewOnly()) {
      rowGroup.disable();
    }

    if (item?.id) {
      this.initialTyreValuesMap.set(item.id, {
        currentWheelPositionId: currWpId,
        currentPSI: currPsiVal != null ? Number(currPsiVal) : null,
        currentNSD: currNsdVal != null ? Number(currNsdVal) : null,
        currentWPDate: currWpDateVal ? currWpDateVal.toISOString() : null
      });
    }

    this.tyresArray.push(rowGroup);
    this.cdr.markForCheck();
  }

  switchView(view: 'form' | 'visual'): void {
    this.activeView.set(view);
    this.cdr.markForCheck();
  }

  openChecklist(): void {
    this.showChecklistModal.set(true);
  }

  closeChecklist(): void {
    this.showChecklistModal.set(false);
  }

  saveChecklist(): void {
    this.showChecklistModal.set(false);
    this.utilityService.showSuccess(
      this.t('info.checklistSavedSuccess', 'Job Completion Checklist verified & linked to Tyre JobSheet!')
    );
  }

  getVisualTyreData(pos: string): {
    id: string;
    psi: number | string;
    nsd: number | string;
    statusClass: string;
  } {
    const rows = this.tyresArray.controls;
    const match = rows.find((ctrl) => {
      const cWp = ctrl.get('currentWp')?.value || this.getWpCodeById(ctrl.get('currentWheelPositionId')?.value);
      const lWp = ctrl.get('lastWp')?.value || this.getWpCodeById(ctrl.get('lastWheelPositionId')?.value);
      return cWp === pos || lWp === pos;
    });

    if (!match) {
      return {
        id: '—',
        psi: '—',
        nsd: '—',
        statusClass: 'border-slate-600 opacity-60'
      };
    }

    const id = match.get('tyreNumber')?.value || '—';
    const psiVal = match.get('currentPSI')?.value ?? match.get('lastPSI')?.value ?? match.get('psi')?.value;
    const nsdVal = match.get('currentNSD')?.value ?? match.get('lastNSD')?.value ?? match.get('nsd')?.value;

    const psiNum = Number(psiVal) || 0;
    const nsdNum = Number(nsdVal) || 0;

    let statusClass = 'border-emerald-500 shadow-emerald-500/10';
    if (nsdNum > 0 && nsdNum <= 3) {
      statusClass = 'border-amber-500 shadow-amber-500/20';
    } else if (pos === 'ST') {
      statusClass = 'border-purple-500 shadow-purple-500/20';
    }

    return {
      id,
      psi: psiVal != null ? psiVal : '—',
      nsd: nsdVal != null ? nsdVal : '—',
      statusClass
    };
  }

  // Baseline cache of initial tyre readings to detect modifications
  private readonly initialTyreValuesMap = new Map<string, {
    currentWheelPositionId: string | null;
    currentPSI: number | null;
    currentNSD: number | null;
    currentWPDate: string | null;
  }>();

  formatDateDisplay(val: any): string {
    if (!val) return '—';
    if (val instanceof Date) {
      return val.toLocaleString('en-GB', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }).replace(',', '');
    }
    return String(val);
  }

  onSubmit(): void {
    this.confirmationService.confirm({
      message: this.t('dialogs.confirmSubmit', 'Are you sure you want to submit?'),
      header: this.t('buttons.submit', 'Submit'),
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.saveTyreReadings(true);
      }
    });
  }

  saveTyreReadings(submit: boolean = false): void {
    if (this.tyresArray.length === 0) {
      this.utilityService.showWarn(
        this.t('info.noTyresToSave', 'No tyres found to update.')
      );
      return;
    }

    const formVal = this.form.getRawValue();
    const headerId = this.jobSheetId || formVal.id;

    // Filter and map ONLY tyres that were actually updated by the user
    const updatedTyreDetails: any[] = [];

    this.tyresArray.controls.forEach((ctrl, idx) => {
      const detailId = ctrl.get('id')?.value || ctrl.get('tyreJobSheetDetailId')?.value || undefined;
      const currPosId = ctrl.get('currentWheelPositionId')?.value || this.resolveWheelPositionId(ctrl.get('currentWp')?.value) || null;

      const rawPsi = ctrl.get('currentPSI')?.value ?? ctrl.get('psi')?.value;
      const psiVal = rawPsi != null && rawPsi !== '' ? Number(rawPsi) : null;

      const rawNsd = ctrl.get('currentNSD')?.value ?? ctrl.get('nsd')?.value;
      const nsdVal = rawNsd != null && rawNsd !== '' ? Number(rawNsd) : null;

      const rawDate = ctrl.get('currentWPDate')?.value || ctrl.get('wpDate')?.value;
      let dateIso: string | null = null;
      let dateComparisonStr: string | null = null;
      if (rawDate instanceof Date) {
        dateIso = rawDate.toISOString();
        dateComparisonStr = dateIso.slice(0, 10);
      } else if (typeof rawDate === 'string' && rawDate.trim()) {
        try {
          const parsed = new Date(rawDate);
          dateIso = isNaN(parsed.getTime()) ? rawDate : parsed.toISOString();
          dateComparisonStr = dateIso.slice(0, 10);
        } catch {
          dateIso = rawDate;
          dateComparisonStr = rawDate.slice(0, 10);
        }
      }

      // Check whether this row has changes compared to initial state
      const initial = detailId ? this.initialTyreValuesMap.get(detailId) : null;
      let isUpdated = false;

      if (initial) {
        const initWp = initial.currentWheelPositionId || null;
        const initPsi = initial.currentPSI != null ? Number(initial.currentPSI) : null;
        const initNsd = initial.currentNSD != null ? Number(initial.currentNSD) : null;
        const initDate = initial.currentWPDate ? initial.currentWPDate.slice(0, 10) : null;

        isUpdated =
          currPosId !== initWp ||
          psiVal !== initPsi ||
          nsdVal !== initNsd ||
          dateComparisonStr !== initDate;
      } else {
        // If not in initial cache, check if dirty or has entered values
        const isDirty = ctrl.dirty ||
          ctrl.get('currentWheelPositionId')?.dirty ||
          ctrl.get('currentPSI')?.dirty ||
          ctrl.get('currentNSD')?.dirty ||
          ctrl.get('currentWPDate')?.dirty;

        const hasValues = currPosId !== null || psiVal !== null || nsdVal !== null || dateIso !== null;
        isUpdated = !!isDirty || hasValues;
      }

      if (isUpdated) {
        updatedTyreDetails.push({
          tyreJobSheetDetailId: detailId,
          currentWheelPositionId: currPosId,
          currentPSI: psiVal,
          currentNSD: nsdVal,
          currentWPDate: dateIso
        });
      }
    });

    if (!submit && updatedTyreDetails.length === 0) {
      this.utilityService.showInfo(
        this.t('info.noTyresUpdated', 'No tyre readings were changed.')
      );
      return;
    }

    const payload: any = {
      tyreJobSheetHeaderId: headerId,
      submit: submit
    };

    if (updatedTyreDetails.length > 0) {
      payload.tyreDetails = updatedTyreDetails;
    }

    this.isSubmitting.set(true);
    this.tyreJobsheetService.updateTyreReading(payload).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        const msg = submit
          ? this.t('info.tyreJobSheetSubmitted', 'Tyre JobSheet submitted successfully.')
          : this.t('info.tyreReadingsSaved', 'Tyre JobSheet saved successfully.');
        this.utilityService.showSuccess(msg);
        this.router.navigate([this.returnUrl]);
      },
      error: () => {
        this.isSubmitting.set(false);
        this.utilityService.showError('Failed to update tyre readings');
        this.cdr.markForCheck();
      }
    });
  }

  onReset(): void {
    if (this.isViewOnly()) return;
    const routeId = this.route.snapshot.paramMap.get('id') || this.jobSheetId;
    if (routeId) {
      this.loadJobSheetDetail(routeId);
    }
    this.utilityService.showInfo(this.t('info.formResetSuccess', 'Form reset to original values.'));
  }

  goBack(): void {
    this.router.navigate([this.returnUrl]);
  }
}
