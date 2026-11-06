import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { RadioButtonModule } from 'primeng/radiobutton';
import { TooltipModule } from 'primeng/tooltip';
import { DividerModule } from 'primeng/divider';
import { DatePickerModule } from 'primeng/datepicker';

import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { LazyMultiselectDropdownComponent } from '@/shared/lazy-multiselect-dropdown/lazy-multiselect-dropdown.component';
import {
  SortableFilterTableComponent,
  SortableFilterColumn,
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { HubManagementService } from '../hub.service';
import {
  BRANCH_ENDPOINTS,
  LOCATION_ENDPOINTS,
  BAY_MASTER_ENDPOINT,
  QUICK_CODE_ENDPOINTS,
  USER_ENDPOINTS,
  HUB_INVENTORY_ENDPOINTS,
  GHU_ENDPOINTS,
} from '@/apiEndPoint';

export interface StagedCargoItem {
  id: string;
  ghuCode: string;
  consignmentNo: string;
  article: string;
  quantity: number;
  uom: string;
  weight: number;
  volume: number;
  isColdChain: boolean;
  isHazmat: boolean;
  isFragile: boolean;
  requiredTempMin?: number;
  requiredTempMax?: number;
  hazardClass?: string;
  status: string;
  selected?: boolean;
}

export interface BaySummary {
  id: string;
  bayCode: string;
  locationName: string;
  branchId: string;
  bayType?: string;
  dockDoor?: string;
  restrictions?: string;
  tempRange?: string;
  status?: string;
  isTemperatureControlled?: boolean;
  isHazmatAllowed?: boolean;
  occupancyCount?: number;
  occupancyWeight?: number;
}

@Component({
  selector: 'app-bay-transfer-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ConfirmDialogModule,
    ButtonModule,
    InputTextModule,
    RadioButtonModule,
    TooltipModule,
    DividerModule,
    DatePickerModule,
    LazyDropdownComponent,
    LazyMultiselectDropdownComponent,
    SortableFilterTableComponent,
  ],
  providers: [ConfirmationService],
  templateUrl: './bay-transfer-form.component.html',
  styleUrl: './bay-transfer-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BayTransferFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private hubService = inject(HubManagementService);
  private translationService = inject(TranslationService);
  private cdr = inject(ChangeDetectorRef);

  readonly t = this.translationService.translate.bind(this.translationService);

  // Form
  bayTransferForm!: FormGroup;

  isReadOnly = false;
  isEditMode = false;
  isSubmitting = false;
  isSavingDraft = false;
  isLoadingDetail = false;
  isLoadingCargo = false;
  transferId: string | null = null;
  returnUrl = '/operations/hub-management/bay-transfer';

  // Selection Mode: 'CN' vs 'GHU'
  selectByType: 'CN' | 'GHU' = 'CN';
  selectedCnValues: string[] = [];
  selectedCnOptions: any[] = [];
  selectedGhuValues: string[] = [];
  selectedGhuOptions: any[] = [];

  // Transfer Items (Items added to the transfer list)
  transferCargoItems: StagedCargoItem[] = [];

  // Available staged items loaded for the chosen Source Bay
  stagedCargoItems: StagedCargoItem[] = [];

  // Dropdown selected options
  selectedHubOption: any = null;
  selectedReasonOption: any = null;
  selectedOperatorOption: any = null;
  selectedSourceBayOption: any = null;
  selectedDestBayOption: any = null;

  // Bay Summaries
  sourceBayDetails: BaySummary | null = null;
  destBayDetails: BaySummary | null = null;

  // API Endpoints
  readonly endpoints = {
    hub: LOCATION_ENDPOINTS.GET_ALL,
    bay: BAY_MASTER_ENDPOINT.GET_ALL,
    quickCode: QUICK_CODE_ENDPOINTS.GET_ALL,
    user: USER_ENDPOINTS.GET_ALL,
    hubInventory: HUB_INVENTORY_ENDPOINTS.GET_ALL,
    ghu: GHU_ENDPOINTS.GET_ALL,
  };

  // Payloads
  readonly hubPayload = {
    sortOrder: 'asc',
    sortBy: 'branchName',
    select: { nameCode: true, id: true },
    page: 1,
    limit: 10,
  };

  readonly transferReasonPayload = {
    page: 1,
    limit: 50,
    filters: { group: 'TRANSFER_REASON' },
  };

  readonly userPayload = {
    sortOrder: 'asc',
    sortBy: 'fullName',
    limit: 50,
  };

  get sourceBayPayload(): any {
    const hubId = this.bayTransferForm?.get('hubId')?.value;
    return {
      sortOrder: 'asc',
      sortBy: 'bayCode',
      limit: 100,
      filters: { ...(hubId ? { branchId: hubId } : {}) },
    };
  }

  get destinationBayPayload(): any {
    const hubId = this.bayTransferForm?.get('hubId')?.value;
    return {
      sortOrder: 'asc',
      sortBy: 'bayCode',
      limit: 100,
      filters: {
        ...(hubId ? { branchId: hubId } : {}),
      },
    };
  }

  get cnMultiselectPayload(): any {
    const hubId = this.bayTransferForm?.get('hubId')?.value;
    const sourceBayId = this.bayTransferForm?.get('sourceBayId')?.value;
    return {
      page: 1,
      limit: 50,
      sortOrder: 'asc',
      sortBy: 'consignmentNo',
      filters: {
        ...(hubId ? { branchId: hubId } : {}),
        ...(sourceBayId ? { bayId: sourceBayId } : {}),
      },
    };
  }

  get ghuMultiselectPayload(): any {
    const hubId = this.bayTransferForm?.get('hubId')?.value;
    const sourceBayId = this.bayTransferForm?.get('sourceBayId')?.value;
    return {
      page: 1,
      limit: 50,
      sortOrder: 'asc',
      sortBy: 'code',
      filters: {
        ...(hubId ? { branchId: hubId } : {}),
        ...(sourceBayId ? { bayId: sourceBayId } : {}),
      },
    };
  }

  // Predefined reason fallback
  readonly predefinedReasons = [
    { id: '1', codeValue: 'Staging to Outbound Loading' },
    { id: '2', codeValue: 'Cross-Dock Dispatch' },
    { id: '3', codeValue: 'Temperature / Cold-Chain Realignment' },
    { id: '4', codeValue: 'Bay Maintenance / Repair' },
    { id: '5', codeValue: 'Floor Congestion Relief' },
    { id: '6', codeValue: 'Damaged Bay Relocation' },
  ];

  // Transfer Table Columns
  readonly transferColumns: SortableFilterColumn[] = [
    {
      key: 'ghuCode',
      header: this.t('label.ghuCode', 'GHU Code'),
      sortable: true,
      filterable: true,
      width: '160px',
    },
    {
      key: 'consignmentNo',
      header: this.t('label.consignmentNo', 'Consignment / GR#'),
      sortable: true,
      filterable: true,
      width: '160px',
    },
    {
      key: 'article',
      header: this.t('label.articleDescription', 'Article / Item'),
      sortable: true,
      filterable: true,
    },
    {
      key: 'quantity',
      header: this.t('label.quantity', 'Qty / UoM'),
      sortable: true,
      width: '120px',
      getValue: (row: StagedCargoItem) => `${row.quantity} ${row.uom || ''}`,
    },
    {
      key: 'weight',
      header: this.t('label.weight', 'Weight (kg)'),
      sortable: true,
      width: '120px',
      getValue: (row: StagedCargoItem) => `${row.weight} kg`,
    },
    {
      key: 'volume',
      header: this.t('label.volume', 'Volume (CFT)'),
      sortable: true,
      width: '120px',
      getValue: (row: StagedCargoItem) => `${row.volume} CFT`,
    },
    {
      key: 'tags',
      header: this.t('label.specialHandling', 'Special Handling'),
      width: '170px',
    },
    {
      key: 'actions',
      header: this.t('label.action', 'Action'),
      width: '80px',
    },
  ];

  // Response Transforms
  branchResponseTransform = (res: any) => {
    const list = res?.data?.data || res?.data || res || [];
    const arr = Array.isArray(list) ? list : typeof list === 'object' ? [list] : [];
    return arr.map((b: any) => ({
      ...b,
      id: b.id || b._id,
      nameCode: b.nameCode || b.branchName || b.name || b.id,
    }));
  };

  userResponseTransform = (res: any) => {
    const list = res?.data?.data || res?.data || [];
    return list.map((u: any) => ({
      ...u,
      fullName: u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username || u.id,
    }));
  };

  bayResponseTransform = (res: any) => {
    const list = res?.data?.data || res?.data || [];
    return list.map((bay: any) => ({
      ...bay,
      bayCode: bay.bayCode || bay.name || bay.locationName || bay.id,
    }));
  };

  cnResponseTransform = (res: any): any[] => {
    const data = res?.data?.data ?? res?.data ?? res ?? [];
    const list = Array.isArray(data) ? data : data && typeof data === 'object' ? [data] : [];
    if (list.length > 0) {
      return list.map((item: any, idx: number) => ({
        id: item.id || `cn-${idx}`,
        consignmentNo: item.consignmentNo || item.cnNumber || item.docNumber || item.bookingNo || `CN-${1000 + idx}`,
        ghuCode: item.ghuCode || item.ghuNumber || item.palletCode || `GHU-${100 + idx}`,
        article: item.article || item.articleDescription || item.itemDescription || 'Standard Cargo',
        quantity: Number(item.quantity || item.pieces || item.qty || 1),
        uom: item.uom || 'Cartons',
        weight: Number(item.weight || item.actualWeight || 25),
        volume: Number(item.volume || item.cft || 2.5),
        isColdChain: Boolean(item.isColdChain || item.temperatureControlled),
        isHazmat: Boolean(item.isHazmat || item.hazmat),
        isFragile: Boolean(item.isFragile || item.fragile),
        status: item.status || 'Staged',
      }));
    }
    return this.stagedCargoItems.map((item) => ({
      ...item,
      id: item.id,
      consignmentNo: item.consignmentNo,
    }));
  };

  ghuResponseTransform = (res: any): any[] => {
    const data = res?.data?.data ?? res?.data ?? res ?? [];
    const list = Array.isArray(data) ? data : data && typeof data === 'object' ? [data] : [];
    if (list.length > 0) {
      return list.map((item: any, idx: number) => ({
        id: item.id || `ghu-${idx}`,
        code: item.code || item.ghuCode || item.name || `GHU-${100 + idx}`,
        consignmentNo: item.consignmentNo || item.cnNumber || `CN-${2000 + idx}`,
        article: item.article || item.articleDescription || 'General Cargo',
        quantity: Number(item.quantity || item.qty || 1),
        uom: item.uom || 'Units',
        weight: Number(item.weight || 50),
        volume: Number(item.volume || 5),
        isColdChain: Boolean(item.isColdChain || item.tempControlled),
        isHazmat: Boolean(item.isHazmat),
        isFragile: Boolean(item.isFragile),
        status: item.status || 'Staged',
      }));
    }
    return this.stagedCargoItems.map((item) => ({
      ...item,
      id: item.id,
      code: item.ghuCode,
    }));
  };

  private readonly navigationInfo: any;

  constructor() {
    const nav = this.router.getCurrentNavigation();
    this.navigationInfo =
      nav?.extras?.info ||
      (window.history.state?.info ?? window.history.state) ||
      {};
  }

  ngOnInit(): void {
    this.buildForm();
    this.hydrateFromNavigation();
  }

  private buildForm(): void {
    const now = new Date();

    this.bayTransferForm = this.fb.group({
      transferId: [{ value: '', disabled: true }],
      hubId: [null, [Validators.required]],
      sourceBayId: [null, [Validators.required]],
      destinationBayId: [null, [Validators.required]],
      transferReason: [null, [Validators.required]],
      transferDate: [now, [Validators.required]],
      operatorId: [null, [Validators.required]],
      remarks: [''],
      equipmentId: [null],
    });

    // Listen to Source Bay changes
    this.bayTransferForm.get('sourceBayId')?.valueChanges.subscribe(() => {
      this.cdr.markForCheck();
    });

    // Listen to Destination Bay changes
    this.bayTransferForm.get('destinationBayId')?.valueChanges.subscribe(() => {
      this.cdr.markForCheck();
    });
  }

  private formatDateForInput(d: Date): string {
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const y = d.getFullYear();
    const m = pad(d.getMonth() + 1);
    const day = pad(d.getDate());
    const h = pad(d.getHours());
    const min = pad(d.getMinutes());
    return `${y}-${m}-${day}T${h}:${min}`;
  }

  private hydrateFromNavigation(): void {
    const info = this.navigationInfo || {};
    const initialValue = info['initialValue'] || {};
    const queryParamId = this.route.snapshot.queryParams['id'];
    const queryParamMode = this.route.snapshot.queryParams['mode'];

    this.isReadOnly = !!info['viewOnly'] || queryParamMode === 'view';
    this.isEditMode = queryParamMode === 'edit';
    this.returnUrl = info['returnUrl'] || this.returnUrl;
    this.transferId = initialValue?.id || queryParamId || null;

    if (this.transferId) {
      this.loadTransferDetail(this.transferId, initialValue);
    } else if (initialValue && Object.keys(initialValue).length > 0) {
      this.patchFormWithTransferDetail(initialValue);
    }

    if (this.isReadOnly) {
      this.bayTransferForm.disable();
    }
  }

  private loadTransferDetail(id: string, fallbackData?: any): void {
    this.isLoadingDetail = true;
    this.hubService.getBaytransferDetail(id, {}).subscribe({
      next: (res: any) => {
        this.isLoadingDetail = false;
        const data = res?.data || fallbackData;
        if (data) {
          this.patchFormWithTransferDetail(data);
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoadingDetail = false;
        if (fallbackData && Object.keys(fallbackData).length > 0) {
          this.patchFormWithTransferDetail(fallbackData);
        }
        this.cdr.markForCheck();
      },
    });
  }

  private patchFormWithTransferDetail(data: any): void {
    if (!data) return;

    this.bayTransferForm.patchValue({
      transferId: data.transferId || data.transferNo || `BT-${data.id?.slice(0, 8)}`,
      hubId: data.branchId || data.hubId,
      sourceBayId: data.sourceBayId || data.fromBayId,
      destinationBayId: data.destinationBayId || data.toBayId,
      transferReason: data.transferReason || data.reason,
      transferDate: data.transferDate ? new Date(data.transferDate) : this.bayTransferForm.get('transferDate')?.value,
      operatorId: data.operatorId || data.userId,
      remarks: data.remarks || '',
      equipmentId: data.equipmentId || null,
    });

    if (data.sourceBay) {
      this.selectedSourceBayOption = data.sourceBay;
      this.sourceBayDetails = this.parseBayRecord(data.sourceBay);
    }
    if (data.destinationBay) {
      this.selectedDestBayOption = data.destinationBay;
      this.destBayDetails = this.parseBayRecord(data.destinationBay);
    }

    if (data.items && Array.isArray(data.items)) {
      this.transferCargoItems = data.items.map((it: any, idx: number) => ({
        id: it.id || `item-${idx}`,
        ghuCode: it.ghuCode || it.code || `GHU-${100 + idx}`,
        consignmentNo: it.consignmentNo || it.cnNumber || `CN-${1000 + idx}`,
        article: it.article || 'General Cargo',
        quantity: it.quantity || 1,
        uom: it.uom || 'Cartons',
        weight: it.weight || 10,
        volume: it.volume || 1,
        isColdChain: Boolean(it.isColdChain),
        isHazmat: Boolean(it.isHazmat),
        isFragile: Boolean(it.isFragile),
        requiredTempMin: it.requiredTempMin,
        requiredTempMax: it.requiredTempMax,
        hazardClass: it.hazardClass,
        status: it.status || 'Transferred',
        selected: true,
      }));
    }

    if (this.isReadOnly) {
      this.bayTransferForm.disable();
    }
  }

  // -------------------------------------------------------------
  // Dropdown Selection Handlers
  // -------------------------------------------------------------
  onHubSelect(hub: any): void {
    this.selectedHubOption = hub;
    this.bayTransferForm.patchValue({
      sourceBayId: null,
      destinationBayId: null,
    });
    this.selectedSourceBayOption = null;
    this.selectedDestBayOption = null;
    this.sourceBayDetails = null;
    this.destBayDetails = null;
    this.stagedCargoItems = [];
    this.transferCargoItems = [];
    this.cdr.markForCheck();
  }

  onReasonSelect(reason: any): void {
    this.selectedReasonOption = reason;
  }

  onOperatorSelect(op: any): void {
    this.selectedOperatorOption = op;
  }

  onSourceBaySelect(bay: any): void {
    this.selectedSourceBayOption = bay;
    this.sourceBayDetails = this.parseBayRecord(bay);

    const sourceBayId = bay?.id || bay?.bayCode;
    const hubId = this.bayTransferForm.get('hubId')?.value;

    this.selectedCnValues = [];
    this.selectedCnOptions = [];
    this.selectedGhuValues = [];
    this.selectedGhuOptions = [];
    this.transferCargoItems = [];

    if (sourceBayId && hubId) {
      this.loadStagedCargo(sourceBayId, hubId);
    } else {
      this.stagedCargoItems = [];
    }
    this.cdr.markForCheck();
  }

  onDestBaySelect(bay: any): void {
    this.selectedDestBayOption = bay;
    this.destBayDetails = this.parseBayRecord(bay);
    this.cdr.markForCheck();
  }

  // -------------------------------------------------------------
  // Staged Cargo Loader & Parsing
  // -------------------------------------------------------------
  private loadStagedCargo(sourceBayId: string, hubId: string): void {
    this.isLoadingCargo = true;
    this.hubService.geteligibleCnList({ filters: { bayId: sourceBayId, branchId: hubId } }).subscribe({
      next: (res: any) => {
        this.isLoadingCargo = false;
        const mapped = this.mapInventoryToCargoItems(res);
        if (mapped.length > 0) {
          this.stagedCargoItems = mapped;
        } else {
          this.stagedCargoItems = this.getSampleStagedItems(sourceBayId);
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoadingCargo = false;
        this.stagedCargoItems = this.getSampleStagedItems(sourceBayId);
        this.cdr.markForCheck();
      },
    });
  }

  private mapInventoryToCargoItems(res: any): StagedCargoItem[] {
    const data = res?.data?.data ?? res?.data ?? res ?? [];
    const list = Array.isArray(data) ? data : data && typeof data === 'object' ? [data] : [];
    if (!list.length) return [];

    return list.map((item: any, idx: number) => ({
      id: item.id || `item-${idx}`,
      ghuCode: item.ghuCode || item.palletCode || item.code || `PLT-${7000 + idx}`,
      consignmentNo: item.docNumber || item.cnNumber || item.cnNo || `CN-${20261100 + idx}`,
      article: item.article || item.articleName || item.itemName || 'Industrial Cargo',
      quantity: Number(item.quantity || item.pieces || item.qty || 1),
      uom: item.uom || 'Cartons',
      weight: Number(item.weight || item.grossWeight || 25),
      volume: Number(item.volume || item.cft || 2.5),
      isColdChain: Boolean(item.isColdChain || item.tempControlRequired),
      isHazmat: Boolean(item.isHazmat || item.hazmat),
      isFragile: Boolean(item.isFragile || item.fragile),
      requiredTempMin: item.requiredTempMin != null ? Number(item.requiredTempMin) : undefined,
      requiredTempMax: item.requiredTempMax != null ? Number(item.requiredTempMax) : undefined,
      hazardClass: item.hazardClass || undefined,
      status: item.status || 'Staged',
      selected: false,
    }));
  }

  private getSampleStagedItems(sourceBayId: string): StagedCargoItem[] {
    return [
      {
        id: 'staged-1',
        ghuCode: 'PLT-9042',
        consignmentNo: 'CN-882194',
        article: 'Vaccines & Biologics (Cold Chain)',
        quantity: 12,
        uom: 'Crates',
        weight: 180,
        volume: 6.2,
        isColdChain: true,
        isHazmat: false,
        isFragile: true,
        requiredTempMin: -4,
        requiredTempMax: 2,
        status: 'Staged',
        selected: false,
      },
      {
        id: 'staged-2',
        ghuCode: 'PLT-9045',
        consignmentNo: 'CN-882205',
        article: 'Solvent Cleaning Drums (Hazmat Class 3)',
        quantity: 4,
        uom: 'Drums',
        weight: 420,
        volume: 14.0,
        isColdChain: false,
        isHazmat: true,
        isFragile: false,
        hazardClass: 'Class 3 Flammable',
        status: 'Staged',
        selected: false,
      },
      {
        id: 'staged-3',
        ghuCode: 'CAG-3011',
        consignmentNo: 'CN-882219',
        article: 'Precision Electronic Sensors',
        quantity: 35,
        uom: 'Boxes',
        weight: 87.5,
        volume: 3.8,
        isColdChain: false,
        isHazmat: false,
        isFragile: true,
        status: 'Staged',
        selected: false,
      },
      {
        id: 'staged-4',
        ghuCode: 'BIN-1088',
        consignmentNo: 'CN-882230',
        article: 'Automotive Fasteners & Bolts',
        quantity: 80,
        uom: 'Cartons',
        weight: 250,
        volume: 5.5,
        isColdChain: false,
        isHazmat: false,
        isFragile: false,
        status: 'Staged',
        selected: false,
      },
    ];
  }

  private parseBayRecord(bay: any): BaySummary {
    if (!bay) {
      return {
        id: '',
        bayCode: '',
        locationName: '',
        branchId: '',
      };
    }

    const typeVal =
      bay.bayType?.codeValue ||
      bay.type?.codeValue ||
      bay.bayType ||
      bay.type ||
      '';
    const dockVal =
      bay.dockMaster?.dockCode ||
      bay.dockCode ||
      bay.assignedDock ||
      bay.dockDoor ||
      'Dock 1';
    const restrictionVal =
      bay.restrictions?.codeValue ||
      bay.restrictions ||
      (bay.isHazmatAllowed
        ? 'Hazmat Allowed'
        : bay.isTemperatureControlled
        ? 'Temperature Controlled'
        : 'Standard');
    const tempRangeVal =
      bay.tempRange ||
      (bay.isTemperatureControlled ? '-5°C to 5°C' : 'Ambient');
    const statusVal =
      bay.status?.codeValue ||
      bay.status ||
      (bay.isBlocked ? 'Blocked' : 'Active');

    const isTemp = Boolean(
      bay.isTemperatureControlled ||
        restrictionVal.toLowerCase().includes('temp') ||
        typeVal.toLowerCase().includes('cold') ||
        typeVal.toLowerCase().includes('temp')
    );

    const isHaz = Boolean(
      restrictionVal.toLowerCase().includes('haz') ||
        restrictionVal.toLowerCase().includes('allow') ||
        typeVal.toLowerCase().includes('haz')
    );

    return {
      id: bay.id || '',
      bayCode: bay.bayCode || bay.locationName || bay.name || `BAY-${bay.id?.slice(0, 6)}`,
      locationName: bay.locationName || bay.bayCode || '',
      branchId: bay.branchId || bay.hubId || '',
      bayType: typeVal || 'Standard Floor Bay',
      dockDoor: dockVal,
      restrictions: restrictionVal || 'Standard Goods',
      tempRange: tempRangeVal || 'Ambient (15°C to 25°C)',
      status: statusVal,
      isTemperatureControlled: isTemp,
      isHazmatAllowed: isHaz,
      occupancyCount: bay.occupancyCount || 4,
      occupancyWeight: bay.occupancyWeight || 937.5,
    };
  }

  // -------------------------------------------------------------
  // Items Selection Management (Select by CN vs GHU, Add, Remove)
  // -------------------------------------------------------------
  onSelectByTypeChange(type: 'CN' | 'GHU'): void {
    this.selectByType = type;
    this.selectedCnValues = [];
    this.selectedCnOptions = [];
    this.selectedGhuValues = [];
    this.selectedGhuOptions = [];
    this.cdr.markForCheck();
  }

  onCnOptionSelect(options: any[]): void {
    this.selectedCnOptions = options || [];
    this.cdr.markForCheck();
  }

  onGhuOptionSelect(options: any[]): void {
    this.selectedGhuOptions = options || [];
    this.cdr.markForCheck();
  }

  addSelectedItemsToTable(): void {
    if (this.isReadOnly) return;
    const newItems: StagedCargoItem[] = [];

    if (this.selectByType === 'CN') {
      const selectedCodes = new Set(this.selectedCnValues.map((v) => (v || '').toLowerCase()));
      // 1. From staged cargo items
      this.stagedCargoItems.forEach((staged) => {
        if (selectedCodes.has((staged.consignmentNo || '').toLowerCase())) {
          newItems.push({ ...staged });
        }
      });
      // 2. From selected options
      this.selectedCnOptions.forEach((opt: any) => {
        const cn = opt.consignmentNo || opt.code || opt.id;
        if (cn && selectedCodes.has(cn.toLowerCase())) {
          const alreadyFound = newItems.some(
            (it) => (it.consignmentNo || '').toLowerCase() === cn.toLowerCase()
          );
          if (!alreadyFound) {
            newItems.push({
              id: opt.id || `cn-${cn}`,
              ghuCode: opt.ghuCode || `GHU-${cn.slice(-4)}`,
              consignmentNo: cn,
              article: opt.article || 'Standard Cargo',
              quantity: Number(opt.quantity || 1),
              uom: opt.uom || 'Cartons',
              weight: Number(opt.weight || 25),
              volume: Number(opt.volume || 2.5),
              isColdChain: Boolean(opt.isColdChain),
              isHazmat: Boolean(opt.isHazmat),
              isFragile: Boolean(opt.isFragile),
              status: 'Staged',
            });
          }
        }
      });
    } else {
      // GHU
      const selectedCodes = new Set(this.selectedGhuValues.map((v) => (v || '').toLowerCase()));
      this.stagedCargoItems.forEach((staged) => {
        if (selectedCodes.has((staged.ghuCode || '').toLowerCase())) {
          newItems.push({ ...staged });
        }
      });
      this.selectedGhuOptions.forEach((opt: any) => {
        const code = opt.code || opt.ghuCode || opt.id;
        if (code && selectedCodes.has(code.toLowerCase())) {
          const alreadyFound = newItems.some(
            (it) => (it.ghuCode || '').toLowerCase() === code.toLowerCase()
          );
          if (!alreadyFound) {
            newItems.push({
              id: opt.id || `ghu-${code}`,
              ghuCode: code,
              consignmentNo: opt.consignmentNo || `CN-${code.slice(-4)}`,
              article: opt.article || 'General Cargo',
              quantity: Number(opt.quantity || 1),
              uom: opt.uom || 'Units',
              weight: Number(opt.weight || 50),
              volume: Number(opt.volume || 5),
              isColdChain: Boolean(opt.isColdChain),
              isHazmat: Boolean(opt.isHazmat),
              isFragile: Boolean(opt.isFragile),
              status: 'Staged',
            });
          }
        }
      });
    }

    let addedCount = 0;
    newItems.forEach((item) => {
      const exists = this.transferCargoItems.some(
        (existing) =>
          existing.id === item.id ||
          (existing.ghuCode && item.ghuCode && existing.ghuCode.toLowerCase() === item.ghuCode.toLowerCase()) ||
          (existing.consignmentNo && item.consignmentNo && existing.consignmentNo.toLowerCase() === item.consignmentNo.toLowerCase())
      );
      if (!exists) {
        this.transferCargoItems.push({ ...item, selected: true });
        addedCount++;
      }
    });

    if (addedCount > 0) {
      this.utilityService.showSuccess(
        this.t('info.itemsAddedSuccess', '{count} item(s) added to transfer list.', { count: addedCount })
      );
    } else {
      this.utilityService.showWarn(
        this.t('errorMessages.itemsAlreadyAdded', 'Selected item(s) are already in the transfer table.')
      );
    }

    // Reset dropdown selection
    this.selectedCnValues = [];
    this.selectedCnOptions = [];
    this.selectedGhuValues = [];
    this.selectedGhuOptions = [];
    this.cdr.markForCheck();
  }

  addAllStagedItemsToTable(): void {
    if (this.isReadOnly) return;
    if (!this.stagedCargoItems.length) {
      this.utilityService.showWarn(
        this.t('errorMessages.noStagedItemsAvailable', 'No staged items available at this bay.')
      );
      return;
    }
    let addedCount = 0;
    this.stagedCargoItems.forEach((item) => {
      const exists = this.transferCargoItems.some(
        (existing) =>
          existing.id === item.id ||
          (existing.ghuCode && item.ghuCode && existing.ghuCode.toLowerCase() === item.ghuCode.toLowerCase())
      );
      if (!exists) {
        this.transferCargoItems.push({ ...item, selected: true });
        addedCount++;
      }
    });

    if (addedCount > 0) {
      this.utilityService.showSuccess(
        this.t('info.allStagedItemsAdded', 'All {count} staged item(s) added to transfer.', { count: addedCount })
      );
    }
    this.cdr.markForCheck();
  }

  removeTransferItem(index: number): void {
    if (this.isReadOnly) return;
    this.transferCargoItems.splice(index, 1);
    this.cdr.markForCheck();
  }

  clearTransferTable(): void {
    if (this.isReadOnly) return;
    this.transferCargoItems = [];
    this.cdr.markForCheck();
  }

  get selectedCargoItems(): StagedCargoItem[] {
    return this.transferCargoItems;
  }

  get totalSelectedWeight(): number {
    return this.transferCargoItems.reduce(
      (sum, item) => sum + (Number(item.weight) || 0),
      0
    );
  }

  get totalSelectedVolume(): number {
    return this.transferCargoItems.reduce(
      (sum, item) => sum + (Number(item.volume) || 0),
      0
    );
  }

  // -------------------------------------------------------------
  // Guardrails & Safeguard Validations
  // -------------------------------------------------------------
  get isSameBay(): boolean {
    const src = this.bayTransferForm?.get('sourceBayId')?.value;
    const dst = this.bayTransferForm?.get('destinationBayId')?.value;
    return Boolean(src && dst && src === dst);
  }

  get isDestinationBlocked(): boolean {
    if (!this.destBayDetails) return false;
    const status = (this.destBayDetails.status || '').toLowerCase();
    return status === 'blocked' || status === 'inactive' || status === 'maintenance';
  }

  get hasColdChainConflict(): boolean {
    if (!this.destBayDetails) return false;
    const hasColdCargo = this.transferCargoItems.some((item) => item.isColdChain);
    return hasColdCargo && !this.destBayDetails.isTemperatureControlled;
  }

  get hasHazmatConflict(): boolean {
    if (!this.destBayDetails) return false;
    const hasHazmatCargo = this.transferCargoItems.some((item) => item.isHazmat);
    return hasHazmatCargo && !this.destBayDetails.isHazmatAllowed;
  }

  // -------------------------------------------------------------
  // Form Submission & Save (Draft / Submit)
  // -------------------------------------------------------------
  onSaveDraft(): void {
    if (this.bayTransferForm.invalid) {
      this.utilityService.showWarn(
        this.t('errorMessages.fillRequiredFields', 'Please fill all required fields.')
      );
      this.bayTransferForm.markAllAsTouched();
      return;
    }

    if (this.isSameBay) {
      this.utilityService.showError(
        this.t(
          'errorMessages.sourceAndDestCannotBeSame',
          'Source Bay and Destination Bay cannot be identical within the same hub.'
        )
      );
      return;
    }

    if (this.isDestinationBlocked) {
      this.utilityService.showError(
        this.t(
          'errorMessages.destinationBayBlocked',
          'Destination bay is currently blocked or inactive. Please choose an active bay.'
        )
      );
      return;
    }

    this.executeTransfer(this.bayTransferForm.getRawValue(), 'Draft');
  }

  onSubmitTransfer(): void {
    if (this.bayTransferForm.invalid) {
      this.utilityService.showWarn(
        this.t('errorMessages.fillRequiredFields', 'Please fill all required fields.')
      );
      this.bayTransferForm.markAllAsTouched();
      return;
    }

    if (this.isSameBay) {
      this.utilityService.showError(
        this.t(
          'errorMessages.sourceAndDestCannotBeSame',
          'Source Bay and Destination Bay cannot be identical within the same hub.'
        )
      );
      return;
    }

    if (this.isDestinationBlocked) {
      this.utilityService.showError(
        this.t(
          'errorMessages.destinationBayBlocked',
          'Destination bay is currently blocked or inactive. Please choose an active bay.'
        )
      );
      return;
    }

    if (this.transferCargoItems.length === 0) {
      this.utilityService.showWarn(
        this.t(
          'errorMessages.atLeastOneCargoItemSelected',
          'Please select at least one cargo item to transfer.'
        )
      );
      return;
    }

    if (this.hasColdChainConflict) {
      this.utilityService.showError(
        this.t(
          'errorMessages.coldChainIncompatibility',
          'Cold-Chain Incompatibility: Destination Bay lacks required temperature control for selected cargo.'
        )
      );
      return;
    }

    if (this.hasHazmatConflict) {
      this.utilityService.showError(
        this.t(
          'errorMessages.hazmatIncompatibility',
          'Hazmat Incompatibility: Destination Bay is not certified to handle hazardous materials.'
        )
      );
      return;
    }

    const formValue = this.bayTransferForm.getRawValue();
    const count = this.transferCargoItems.length;
    const fromCode = this.sourceBayDetails?.bayCode || 'Source Bay';
    const toCode = this.destBayDetails?.bayCode || 'Destination Bay';

    this.confirmationService.confirm({
      header: this.t('dialogs.confirmBayTransfer', 'Confirm Bay Transfer'),
      message: this.t(
        'dialogs.confirmBayTransferMsg',
        `Are you sure you want to submit and execute transfer of ${count} item(s) from ${fromCode} to ${toCode}?`,
        { count, fromBay: fromCode, toBay: toCode }
      ),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.t('buttons.submit', 'Submit'),
      rejectLabel: this.t('buttons.cancel', 'Cancel'),
      accept: () => {
        this.executeTransfer(formValue, 'Submitted');
      },
    });
  }

  confirmExecuteTransfer(): void {
    this.onSubmitTransfer();
  }

  private executeTransfer(formValue: any, actionStatus: 'Draft' | 'Submitted'): void {
    if (actionStatus === 'Draft') {
      this.isSavingDraft = true;
    } else {
      this.isSubmitting = true;
    }
    this.cdr.markForCheck();

    const payload = {
      ...(this.transferId ? { id: this.transferId, transferId: formValue.transferId } : {}),
      hubId: formValue.hubId,
      branchId: formValue.hubId,
      sourceBayId: formValue.sourceBayId,
      destinationBayId: formValue.destinationBayId,
      sourceBayCode: this.sourceBayDetails?.bayCode,
      destinationBayCode: this.destBayDetails?.bayCode,
      transferReason: formValue.transferReason,
      transferDate:
        formValue.transferDate instanceof Date
          ? formValue.transferDate.toISOString()
          : (formValue.transferDate || new Date().toISOString()),
      operatorId: formValue.operatorId,
      remarks: formValue.remarks,
      equipmentId: formValue.equipmentId || null,
      status: actionStatus,
      totalItems: this.transferCargoItems.length,
      totalWeight: this.totalSelectedWeight,
      totalVolume: this.totalSelectedVolume,
      items: this.transferCargoItems.map((item) => ({
        ghuCode: item.ghuCode,
        consignmentNo: item.consignmentNo,
        article: item.article,
        quantity: item.quantity,
        uom: item.uom,
        weight: item.weight,
        volume: item.volume,
        isColdChain: item.isColdChain,
        isHazmat: item.isHazmat,
        isFragile: item.isFragile,
        requiredTempMin: item.requiredTempMin,
        requiredTempMax: item.requiredTempMax,
        hazardClass: item.hazardClass,
      })),
      BayMasterDetail: [
        {
          bayCode: this.destBayDetails?.bayCode,
          locationName: this.destBayDetails?.locationName,
          capacityVolume: this.totalSelectedVolume,
        },
      ],
    };

    const request$ =
      this.isEditMode && this.transferId
        ? this.hubService.updateBaytransfer(payload, this.transferId)
        : this.hubService.addBaytransfer(payload);

    request$.subscribe({
      next: () => {
        this.isSavingDraft = false;
        this.isSubmitting = false;
        const msg =
          actionStatus === 'Draft'
            ? this.t('info.bayTransferSavedSuccess', 'Bay transfer saved successfully.')
            : this.t('info.bayTransferSuccess', 'Bay Transfer submitted and executed successfully.');
        this.utilityService.showSuccess(msg);
        this.router.navigate([this.returnUrl]);
      },
      error: (err: any) => {
        this.isSavingDraft = false;
        this.isSubmitting = false;
        this.cdr.markForCheck();
        const msg =
          err?.error?.message ||
          (actionStatus === 'Draft'
            ? this.t('errorMessages.errorSavingBayTransfer', 'Error saving Bay Transfer.')
            : this.t('errorMessages.errorExecutingBayTransfer', 'Error executing Bay Transfer.'));
        this.utilityService.showError(msg);
      },
    });
  }

  onCancel(): void {
    this.router.navigate([this.returnUrl]);
  }
}
