import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { DialogModule } from 'primeng/dialog';
import { CalendarModule } from 'primeng/calendar';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TYRE_MASTER_ENDPOINTS, VEHICLE_ENDPOINTS, QUICK_CODE_ENDPOINTS, LOCATION_ENDPOINTS, STORE_ENDPOINTS, ON_HAND_INVENTORY_ENDPOINTS } from '@/apiEndPoint';
import { FleetService } from '@/pages/masterData/fleet/fleet.service';
import { FleetMaintenanceService } from '@/pages/fleet-maintenance/fleet-maintenance.service';
import { DatePicker } from 'primeng/datepicker';
import { ApiClientService } from '@/core/api/api-client.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { FormsModule } from '@angular/forms';
import { UtilityService } from '@/layout/service/utility.service';

interface VehicleOption {
  id: string;
  vehicleNumber?: string;
  controllingLocationId?: string | null;
}

interface TyreDetail {
  id?: string;
  tyreNumber?: string;
  wheelPositionId?: string | null;
  currentKms?: number | null;
  currentDepth?: number | null;
  wheelPosition?: { id?: string; codeValue?: string } | null;
  status?: { codeValue?: string } | null;
  stockStatus?: { codeValue?: string } | null;
  [key: string]: unknown;
}

interface VehicleDetail {
  id?: string;
  vehicleNumber?: string;
  totalTyres?: number | null;
  controllingLocationId?: string | null;
  controllingLocation?: { nameCode?: string | null } | null;
  currentTyres?: TyreDetail[];
  [key: string]: unknown;
}

interface TyreStatusMeta {
  cssClass: string;
  label: string;
  legendColor: string;
}

interface StepneyView {
  label: string;
  tyre: TyreDetail | null;
  statusMeta: TyreStatusMeta;
}

interface StepneyColumn {
  left: StepneyView;
  right: StepneyView | null;
}

interface StockTyreOption {
  id: string;
  tyreNumber?: string;
  currentKms?: number | null;
  currentDepth?: number | null;
  currentLocationId?: string | null;
  currentStoreId?: string | null;
  currentStore?: { id?: string; storeName?: string } | null;
}

interface WheelPositionOption {
  id: string;
  codeValue?: string;
}

const STEPNEY_LABEL = 'Stepney';
const TYRE_STATUS_META: Record<string, TyreStatusMeta> = {
  SCRAPPED: { cssClass: 'status-scrapped', label: 'Scrapped', legendColor: '#fca5a5' },
  ISSUEDTOVEHICLE: { cssClass: 'status-issued', label: 'Issued To Vehicle', legendColor: '#86efac' },
  STOCK: { cssClass: 'status-stock', label: 'Stock', legendColor: '#93c5fd' },
  AVAILABLE: { cssClass: 'status-stock', label: 'Stock', legendColor: '#93c5fd' }
};

const OTHER_STATUS_META: TyreStatusMeta = { cssClass: 'status-other', label: 'Other', legendColor: '#fde68a' };
const EMPTY_STATUS_META: TyreStatusMeta = { cssClass: 'status-empty', label: 'Empty', legendColor: '#f87171' };
type PositionSlot = 'single' | 'outer' | 'inner';
type PositionSide = 'left' | 'right';

interface PositionDefinition {
  sequence: number;
  axle: number;
  side: PositionSide;
  slot: PositionSlot;
  label: string;
}

interface TyrePositionView {
  label: string;
  axle: number;
  side: PositionSide;
  slot: PositionSlot;
  tyre: TyreDetail | null;
  statusMeta: TyreStatusMeta;
}

interface AxleColumn {
  slot: PositionSlot;
  left: TyrePositionView;
  right: TyrePositionView;
}

interface AxleGroup {
  axle: number;
  label: string;
  columns: AxleColumn[];
}

interface AxleDiagramGroup {
  axle: number;
  label: string;
  leftOuter: TyrePositionView | null;
  leftInner: TyrePositionView | null;
  rightInner: TyrePositionView | null;
  rightOuter: TyrePositionView | null;
}

// Fixed 22-position layout. codeValue on the tyre's wheelPosition (from Quick Code Master)
// is matched directly against `label` here — normalized (case/space-insensitive), no aliases.
const POSITION_DEFINITIONS: PositionDefinition[] = [
  { sequence: 1, axle: 1, side: 'left', slot: 'single', label: 'Front Left' },
  { sequence: 2, axle: 1, side: 'right', slot: 'single', label: 'Front Right' },
  { sequence: 3, axle: 2, side: 'left', slot: 'inner', label: 'Axle 2 Left Inner' },
  { sequence: 4, axle: 2, side: 'left', slot: 'outer', label: 'Axle 2 Left Outer' },
  { sequence: 5, axle: 2, side: 'right', slot: 'inner', label: 'Axle 2 Right Inner' },
  { sequence: 6, axle: 2, side: 'right', slot: 'outer', label: 'Axle 2 Right Outer' },
  { sequence: 7, axle: 3, side: 'left', slot: 'inner', label: 'Axle 3 Left Inner' },
  { sequence: 8, axle: 3, side: 'left', slot: 'outer', label: 'Axle 3 Left Outer' },
  { sequence: 9, axle: 3, side: 'right', slot: 'inner', label: 'Axle 3 Right Inner' },
  { sequence: 10, axle: 3, side: 'right', slot: 'outer', label: 'Axle 3 Right Outer' },
  { sequence: 11, axle: 4, side: 'left', slot: 'inner', label: 'Axle 4 Left Inner' },
  { sequence: 12, axle: 4, side: 'left', slot: 'outer', label: 'Axle 4 Left Outer' },
  { sequence: 13, axle: 4, side: 'right', slot: 'inner', label: 'Axle 4 Right Inner' },
  { sequence: 14, axle: 4, side: 'right', slot: 'outer', label: 'Axle 4 Right Outer' },
  { sequence: 15, axle: 5, side: 'left', slot: 'inner', label: 'Axle 5 Left Inner' },
  { sequence: 16, axle: 5, side: 'left', slot: 'outer', label: 'Axle 5 Left Outer' },
  { sequence: 17, axle: 5, side: 'right', slot: 'inner', label: 'Axle 5 Right Inner' },
  { sequence: 18, axle: 5, side: 'right', slot: 'outer', label: 'Axle 5 Right Outer' },
  { sequence: 19, axle: 6, side: 'left', slot: 'inner', label: 'Axle 6 Left Inner' },
  { sequence: 20, axle: 6, side: 'left', slot: 'outer', label: 'Axle 6 Left Outer' },
  { sequence: 21, axle: 6, side: 'right', slot: 'inner', label: 'Axle 6 Right Inner' },
  { sequence: 22, axle: 6, side: 'right', slot: 'outer', label: 'Axle 6 Right Outer' }
];

const SLOT_ORDER: Record<PositionSlot, number> = { single: 0, outer: 1, inner: 2 };

@Component({
  selector: 'app-tyre-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePicker, FormsModule, LazyDropdownComponent, DialogModule, CalendarModule, InputNumberModule, ButtonModule],
  templateUrl: './tyre-management.component.html',
  styleUrl: './tyre-management.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})

export class TyreManagementComponent {
  private readonly fleetService = inject(FleetService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  readonly vehicleEndpoint = VEHICLE_ENDPOINTS.GET_ALL;
  readonly vehiclePayload = {
    sortBy: 'vehicleNumber',
    sortOrder: 'asc',
    select: { id: true, vehicleNumber: true, controllingLocationId: true }
  };

  readonly selectedVehicle = signal<VehicleOption | null>(null);
  readonly selectedVehicleId = signal<string | null>(null);
  readonly vehicleDetail = signal<VehicleDetail | null>(null);
  readonly loading = signal(false);
  readonly treadRows = Array.from({ length: 9 });
  private readonly fleetMaintenanceService = inject(FleetMaintenanceService);
  private readonly fb = inject(FormBuilder);

  readonly receiptDialogVisible = signal(false);
  readonly selectedTyreForReceipt = signal<TyreDetail | null>(null);
  readonly selectedTyrePositionLabel = signal<string>('');
  readonly submittingReceipt = signal(false);

  readonly receiptForm = this.fb.group({
    receiptDate: this.fb.control<Date | null>(null, Validators.required),
    vehicleCurrentKm: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
    currentDepth: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)])
  });

  readonly issueForm = this.fb.group({
    vehicleCurrentKm: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
    issueNsd: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)])
  });

  private readonly apiClient = inject(ApiClientService);

  readonly tyreMasterEndpoint = TYRE_MASTER_ENDPOINTS.GET_ALL;
  readonly tyreMasterPayload = {
    sortBy: 'tyreNumber',
    sortOrder: 'asc',
    filters: { status: { codeValue: 'Stock' } },
    select: {
      id: true, tyreNumber: true, size: true, currentKms: true, currentDepth: true,
      currentLocationId: true, currentStoreId: true,
      currentStore: { select: { id: true, storeName: true } }
    }
  };

  readonly wheelPositionEndpoint = QUICK_CODE_ENDPOINTS.GET_ALL;
  readonly wheelPositionPayload = { filters: { codeType: 'TyreWheelPosition' } };
  readonly wheelPositionOptions = signal<WheelPositionOption[]>([]);

  readonly issueDialogVisible = signal(false);
  readonly issueMode = signal<'position' | 'general'>('position');
  readonly selectedPositionLabelForIssue = signal<string>('');
  readonly selectedWheelPositionId = signal<string | null>(null);
  readonly selectedWheelPositionOption = signal<WheelPositionOption | null>(null);
  readonly selectedTyreForIssue = signal<StockTyreOption | null>(null);
  readonly selectedTyreIdForIssue = signal<string | null>(null);
  readonly submittingIssue = signal(false);

  readonly locationEndpoint = LOCATION_ENDPOINTS.GET_ALL;
  readonly locationPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true }
  };

  private readonly utilityService = inject(UtilityService);

  readonly commonLocationOption = signal<{ id: string; nameCode?: string | null } | null>(this.getInitialBranchOption());
  readonly commonLocationId = computed(() => this.commonLocationOption()?.id ?? null);
  readonly commonStoreOption = signal<{ id: string; storeName?: string | null } | null>(null);
  readonly commonStoreId = computed(() => this.commonStoreOption()?.id ?? null);
  readonly commonStorePayload = computed(() => ({
    sortBy: 'storeName', sortOrder: 'asc',
    filters: this.commonLocationId() ? { locationId: this.commonLocationId() } : {}
  }));
  readonly commonIssueDate = signal<Date>(new Date(Date.now()));

  private getInitialBranchOption(): { id: string; nameCode?: string | null } | null {
    const id = localStorage.getItem('selectBranchId');
    const name = localStorage.getItem('selectedBranch');
    return id ? { id, nameCode: name ?? undefined } : null;
  }

  onCommonLocationSelect(option: { id: string; nameCode?: string | null } | null): void {
    this.commonLocationOption.set(option);
    this.commonStoreOption.set(null);
  }

  onCommonStoreSelect(option: { id: string; storeName?: string | null } | null): void {
    this.commonStoreOption.set(option);
  }

  readonly storeEndpoint = STORE_ENDPOINTS.GET_ALL;
  readonly onHandInventoryEndpoint = ON_HAND_INVENTORY_ENDPOINTS.GET_ALL;
  readonly onHandInventoryPayload = computed(() => ({
    filters: {
      locationId: { equals: this.commonLocationId() },
      storeId: { equals: this.commonStoreId() },
      itemGroup: { itemGroupName: { equals: 'Fleet Maintenance' } },
      itemSubGroup: { itemSubGroupName: { equals: 'Tyre' } }
    },
    select: {
      id: true,
      onHandInventorySerial: {
        select: { id: true, serialNo: true }
      }
    }
  }));

  onHandSerialTransform = (response: unknown): { id: string; serialNo: string }[] => {
    const record = this.asRecord(response);
    const data = this.asRecord(record['data']);
    const list = (data['data'] ?? record['data'] ?? response) as any[];
    if (!Array.isArray(list)) {
      return [];
    }
    return list
      .flatMap((inv) =>
        (inv.onHandInventorySerial ?? []).map((serial: any) => ({
          id: serial.id,
          serialNo: serial.serialNo
        }))
      )
      .sort((a, b) => (a.serialNo ?? '').localeCompare(b.serialNo ?? '', undefined, { numeric: true }));
  };

  readonly selectedOnHandSerialId = signal<string | null>(null);
  readonly selectedOnHandSerialOption = signal<{ id: string; serialNo: string } | null>(null);

  constructor() {
    this.loadWheelPositionOptions();
  }

  /** Front axle rendered separately (attached to cab), so exclude it from the main axle loop. */
  readonly rearAxleGroups = computed<AxleGroup[]>(() =>
    this.axleGroups().filter((group) => group.axle !== 1)
  );

  readonly rearDiagramAxles = computed<AxleDiagramGroup[]>(() =>
    this.rearAxleGroups().map((group) => ({
      axle: group.axle,
      label: group.label,
      leftOuter: this.findColumnPosition(group, 'outer', 'left'),
      leftInner: this.findColumnPosition(group, 'inner', 'left'),
      rightInner: this.findColumnPosition(group, 'inner', 'right'),
      rightOuter: this.findColumnPosition(group, 'outer', 'right')
    }))
  );

  readonly frontAxleColumn = computed<AxleColumn | null>(() => {
    const front = this.axleGroups().find((group) => group.axle === 1);
    return front?.columns[0] ?? null;
  });
  /** Pairs stepney tyres into left/right columns, same visual pattern as axle columns.
     *  Odd one out gets a column with only `left` filled (right stays null → renders empty). */
  readonly stepneyColumns = computed<StepneyColumn[]>(() => {
    const detail = this.vehicleDetail();
    const currentTyres = detail?.currentTyres ?? [];
    const target = this.normalize(STEPNEY_LABEL);
    const stepneyTyres = currentTyres.filter((tyre) => this.normalize(tyre.wheelPosition?.codeValue ?? '') === target);

    if (!stepneyTyres.length) {
      return [{
        left: {
          label: STEPNEY_LABEL,
          axle: 0,
          side: 'left',
          slot: 'single',
          tyre: null,
          statusMeta: EMPTY_STATUS_META
        },
        right: null
      }];
    }

    const views: StepneyView[] = stepneyTyres.map((tyre, index) => ({
      label: stepneyTyres.length > 1 ? `${STEPNEY_LABEL} ${index + 1}` : STEPNEY_LABEL,
      tyre,
      statusMeta: this.statusMetaFor(tyre)
    }));

    const columns: StepneyColumn[] = [];
    for (let i = 0; i < views.length; i += 2) {
      columns.push({ left: views[i], right: views[i + 1] ?? null });
    }
    return columns;
  });

  readonly legendItems = [
    ...Object.values(TYRE_STATUS_META).filter(
      (meta, index, all) => all.findIndex((m) => m.label === meta.label) === index
    ),
    OTHER_STATUS_META,
    EMPTY_STATUS_META
  ];
  readonly axleGroups = computed<AxleGroup[]>(() => {
    const detail = this.vehicleDetail();
    if (!detail) {
      return [];
    }

    const tyres = detail.currentTyres ?? [];
    const totalTyres = detail.totalTyres ?? 0;
    const activeDefinitions = POSITION_DEFINITIONS.filter((d) => d.sequence <= totalTyres);

    const bySlot = new Map<string, { axle: number; slot: PositionSlot; left?: TyrePositionView; right?: TyrePositionView }>();

    activeDefinitions.forEach((definition) => {
      const view = this.buildView(definition, tyres);
      const key = `${definition.axle}-${definition.slot}`;
      const entry = bySlot.get(key) ?? { axle: definition.axle, slot: definition.slot };
      if (definition.side === 'left') {
        entry.left = view;
      } else {
        entry.right = view;
      }
      bySlot.set(key, entry);
    });
    bySlot.forEach((entry) => {
      if (!entry.left) {
        const def = POSITION_DEFINITIONS.find((d) => d.axle === entry.axle && d.slot === entry.slot && d.side === 'left');
        if (def) entry.left = this.buildView(def, tyres);
      }
      if (!entry.right) {
        const def = POSITION_DEFINITIONS.find((d) => d.axle === entry.axle && d.slot === entry.slot && d.side === 'right');
        if (def) entry.right = this.buildView(def, tyres);
      }
    });

    const axleMap = new Map<number, AxleColumn[]>();
    bySlot.forEach((entry) => {
      if (!entry.left || !entry.right) {
        return; // safety net — practically won't trigger now
      }
      const columns = axleMap.get(entry.axle) ?? [];
      columns.push({ slot: entry.slot, left: entry.left, right: entry.right });
      axleMap.set(entry.axle, columns);
    });

    return Array.from(axleMap.entries())
      .map(([axle, columns]) => ({
        axle,
        label: axle === 1 ? 'Front Axle' : `Axle - ${axle - 1}`,
        columns: [...columns].sort((a, b) => SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot])
      }))
      .sort((a, b) => b.axle - a.axle);
  });

  private buildView(definition: PositionDefinition, tyres: TyreDetail[]): TyrePositionView {
    const tyre = this.findTyreForDefinition(definition, tyres);
    return {
      label: definition.label,
      axle: definition.axle,
      side: definition.side,
      slot: definition.slot,
      tyre,
      statusMeta: this.statusMetaFor(tyre)
    };
  }

  private findColumnPosition(group: AxleGroup, slot: PositionSlot, side: PositionSide): TyrePositionView | null {
    const column = group.columns.find((item) => item.slot === slot);
    return column?.[side] ?? null;
  }

  onVehicleSelect(option: VehicleOption | null): void {
    this.selectedVehicle.set(option);
    this.selectedVehicleId.set(option?.id ?? null);
    this.vehicleDetail.set(null);

    if (!option?.id) return;
    this.loadVehicleDetail(option.id);
  }

  private loadVehicleDetail(vehicleId: string): void {
    this.loading.set(true);

    const payload = {
      include: {
        controllingLocation: { select: { id: true, nameCode: true } },
        currentTyres: {
          include: {
            wheelPosition: { select: { id: true, codeValue: true } },
            status: { select: { id: true, codeValue: true } },
            stockStatus: { select: { id: true, codeValue: true } },
            oemVehicle: { select: { id: true, vehicleNumber: true } },
            currentVehicle: { select: { id: true, vehicleNumber: true } }
          }
        }
      }
    };

    this.fleetService.detailVehicle(vehicleId, payload)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response: unknown) => {
          const detail = this.extractData<VehicleDetail>(response) ?? {};
          this.vehicleDetail.set(detail);
        },
        error: () => {
          this.vehicleDetail.set(null);
        }
      });
  }

  private findTyreForDefinition(definition: PositionDefinition, tyres: TyreDetail[]): TyreDetail | null {
    return this.findTyreByLabel(definition.label, tyres);
  }

  private findTyreByLabel(label: string, tyres: TyreDetail[]): TyreDetail | null {
    const target = this.normalize(label);
    return tyres.find((tyre) => this.normalize(tyre.wheelPosition?.codeValue ?? '') === target) ?? null;
  }

  private statusMetaFor(tyre: TyreDetail | null): TyreStatusMeta {
    if (!tyre) {
      return EMPTY_STATUS_META;
    }
    const code = this.normalize(tyre.status?.codeValue ?? tyre.stockStatus?.codeValue ?? '');
    return TYRE_STATUS_META[code] ?? OTHER_STATUS_META;
  }
  private normalize(value: string): string {
    return value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  }

  private extractData<T>(response: unknown): T | null {
    const record = this.asRecord(response);
    const data = this.asRecord(record['data']);
    return (data['data'] ?? record['data'] ?? response) as T;
  }

  /** Only tyres issued to a vehicle are receipt-eligible; clicking any other status does nothing. */
  isIssued(tyre: TyreDetail | null): boolean {
    if (!tyre) {
      return false;
    }
    const statusCode = this.normalize(tyre.status?.codeValue ?? '');
    const stockStatusCode = this.normalize(tyre.stockStatus?.codeValue ?? '');
    return statusCode === 'ISSUEDTOVEHICLE' || stockStatusCode === 'ISSUEDTOVEHICLE';
  }

  closeReceiptDialog(): void {
    this.receiptDialogVisible.set(false);
    this.selectedTyreForReceipt.set(null);
  }

  submitReceipt(): void {
    if (this.receiptForm.invalid) {
      this.receiptForm.markAllAsTouched();
      return;
    }

    const tyre = this.selectedTyreForReceipt();
    const vehicleId = this.selectedVehicleId();
    const locationId = this.commonLocationId();
    const storeId = this.commonStoreId();
    const { receiptDate, vehicleCurrentKm, currentDepth } = this.receiptForm.getRawValue();

    if (!tyre?.id || !vehicleId || !locationId || !storeId) {
      return;
    }

    const payload = {
      tyreId: tyre.id, vehicleId, locationId, storeId,
      receiptDate: this.formatDateForApi(receiptDate as Date),
      vehicleCurrentKm, currentDepth
    };

    this.submittingReceipt.set(true);

    this.fleetMaintenanceService.receiptTyre(payload)
      .pipe(finalize(() => this.submittingReceipt.set(false)))
      .subscribe({
        next: () => {
          this.closeReceiptDialog();
          this.loadVehicleDetail(vehicleId);
        },
        error: () => {
        }
      });
  }

  private formatDateForApi(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    const y = date.getFullYear();
    const m = pad(date.getMonth() + 1);
    const d = pad(date.getDate());
    const h = pad(date.getHours());
    const min = pad(date.getMinutes());
    const s = pad(date.getSeconds());
    return `${y}-${m}-${d} ${h}:${min}:${s}`;
  }

  private asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  }

  /** Fetched once — used to resolve the UUID behind a position label (e.g. "Axle 2 Right Outer")
   *  so we can auto-fill + lock the wheel position field when issuing to a known empty slot. */
  private loadWheelPositionOptions(): void {
    this.apiClient.post<any>(QUICK_CODE_ENDPOINTS.GET_ALL, this.wheelPositionPayload).subscribe({
      next: (response: unknown) => {
        const list = this.extractData<WheelPositionOption[]>(response) ?? [];
        this.wheelPositionOptions.set(Array.isArray(list) ? list : []);
      },
      error: () => this.wheelPositionOptions.set([])
    });
  }

  private resolveWheelPositionId(label: string): string | null {
    const target = this.normalize(label);
    const match = this.wheelPositionOptions().find((opt) => this.normalize(opt.codeValue ?? '') === target);
    return match?.id ?? null;
  }

  isEmpty(tyre: TyreDetail | null): boolean {
    return !tyre;
  }

  isClickable(tyre: TyreDetail | null): boolean {
    return this.isIssued(tyre) || this.isEmpty(tyre);
  }

  /** Clicking an ISSUED tyre → receipt flow. Clicking an EMPTY position → issue flow. */
  onTyreNodeClick(tyre: TyreDetail | null, positionLabel: string): void {
    if (this.isIssued(tyre)) {
      this.openReceiptDialog(tyre as TyreDetail, positionLabel);
      return;
    }
    if (!tyre) {
      this.openIssueDialogForPosition(positionLabel);
    }
  }

  private openReceiptDialog(tyre: TyreDetail, positionLabel: string): void {
    if (!this.commonLocationId() || !this.commonStoreId()) {
      this.utilityService.showWarn('Please select Location and Store first');
      return;
    }
    this.selectedTyreForReceipt.set(tyre);
    this.selectedTyrePositionLabel.set(positionLabel);

    this.receiptForm.reset({
      receiptDate: new Date(),
      vehicleCurrentKm: (tyre.currentKms as number | null) ?? null,
      currentDepth: (tyre.currentDepth as number | null) ?? null
    });
    this.receiptDialogVisible.set(true);
  }

  openIssueDialogForPosition(positionLabel: string): void {
    if (!this.commonLocationId() || !this.commonStoreId() || !this.commonIssueDate()) {
      this.utilityService.showWarn('Please select Location, Store and Issue Date first');
      return;
    }
    this.issueMode.set('position');
    this.selectedPositionLabelForIssue.set(positionLabel);
    this.selectedWheelPositionId.set(this.resolveWheelPositionId(positionLabel));
    this.selectedTyreForIssue.set(null);
    this.selectedTyreIdForIssue.set(null);
    this.selectedOnHandSerialOption.set(null);
    this.selectedOnHandSerialId.set(null);

    this.issueForm.reset({ vehicleCurrentKm: null, issueNsd: null });
    this.issueDialogVisible.set(true);
  }

  openGeneralIssueDialog(): void {
    if (!this.commonLocationId() || !this.commonStoreId() || !this.commonIssueDate()) {
      this.utilityService.showWarn('Please select Location, Store and Issue Date first');
      return;
    }
    this.issueMode.set('general');
    this.selectedPositionLabelForIssue.set('');
    this.selectedWheelPositionId.set(null);
    this.selectedWheelPositionOption.set(null);
    this.selectedTyreForIssue.set(null);
    this.selectedTyreIdForIssue.set(null);
    this.selectedOnHandSerialOption.set(null);
    this.selectedOnHandSerialId.set(null);

    this.issueForm.reset({ vehicleCurrentKm: null, issueNsd: null });
    this.issueDialogVisible.set(true);
  }

  onIssueTyreSelect(option: { id: string; serialNo: string } | null): void {
    this.selectedOnHandSerialOption.set(option);
    this.selectedOnHandSerialId.set(option?.id ?? null);
    this.selectedTyreForIssue.set(null);
    this.selectedTyreIdForIssue.set(null);

    if (!option?.serialNo) {
      return;
    }

    const payload = { ...this.tyreMasterPayload, filters: { tyreNumber: { equals: option.serialNo } } };

    this.apiClient.post<any>(this.tyreMasterEndpoint, payload).subscribe({
      next: (response: unknown) => {
        const list = this.extractData<StockTyreOption[]>(response) ?? [];
        const tyre = Array.isArray(list) ? list[0] : null;
        if (!tyre) return;

        this.selectedTyreForIssue.set(tyre);
        this.selectedTyreIdForIssue.set(tyre.id ?? null);

        this.issueForm.patchValue({
          vehicleCurrentKm: tyre.currentKms ?? null,
          issueNsd: tyre.currentDepth ?? null
        });
      },
      error: () => { }
    });
  }

  onIssueWheelPositionSelect(option: WheelPositionOption | null): void {
    this.selectedWheelPositionOption.set(option);
    this.selectedWheelPositionId.set(option?.id ?? null);
  }

  closeIssueDialog(): void {
    this.issueDialogVisible.set(false);
  }

  submitIssue(): void {
    if (this.issueForm.invalid || !this.selectedTyreIdForIssue() || !this.selectedWheelPositionId()) {
      this.issueForm.markAllAsTouched();
      return;
    }

    const vehicleId = this.selectedVehicleId();
    const tyreId = this.selectedTyreIdForIssue();
    const wheelPositionId = this.selectedWheelPositionId();
    const locationId = this.commonLocationId();
    const storeId = this.commonStoreId();
    const issueDate = this.commonIssueDate();
    const { vehicleCurrentKm, issueNsd } = this.issueForm.getRawValue();

    if (!vehicleId || !locationId || !storeId || !tyreId || !wheelPositionId || !issueDate) {
      return;
    }

    const positionLabel = this.issueMode() === 'position'
      ? this.selectedPositionLabelForIssue()
      : (this.selectedWheelPositionOption()?.codeValue ?? '');

    const payload = {
      tyreId, vehicleId, locationId, storeId, wheelPositionId,
      stepney: this.normalize(positionLabel).startsWith('STEPNEY'),
      issueDate: this.formatDateForApi(issueDate),
      vehicleCurrentKm, issueNsd
    };

    this.submittingIssue.set(true);

    this.fleetMaintenanceService.issuedTyre(payload)
      .pipe(finalize(() => this.submittingIssue.set(false)))
      .subscribe({
        next: () => {
          this.closeIssueDialog();
          this.loadVehicleDetail(vehicleId);
        },
        error: () => { }
      });
  }
}
