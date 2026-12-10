import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  inject
} from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { Subject } from 'rxjs';
import { finalize, skip, takeUntil } from 'rxjs/operators';

import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import {
  SortableFilterColumn,
  SortableFilterTableComponent
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import {
  PackStnGhuPayload,
  PackStnPayload,
  StnDetailsApiResponse,
  StockTransferService
} from '../stock-transfer.service';

export interface PackStnDropdownOption {
  id: string;
  stnNo: string;
}

export interface GhuDropdownOptionData {
  id: string;
  code?: string;
  name?: string;
  nameCode?: string;
  description?: string;
  serialNumber?: boolean;
  ghuCode?: {
    itemName?: string;
    serialNumber?: boolean;
  };
}

export interface PackStnHeaderDetails {
  id: string;
  stnNo: string;
  stockTransferDate: string | null;
  fromLocationId: string;
  toLocationId: string;
  fromStoreId: string;
  toStoreId: string;
  fromLocationLabel: string;
  toLocationLabel: string;
  fromStoreLabel: string;
  toStoreLabel: string;
  itemGroupLabel: string;
  statusCode: string;
}

export interface PackStnLineRow {
  id: string;
  istnId: string;
  srNo: number;
  itemId: string;
  itemName: string;
  itemSubGroupName: string;
  uom: string;
  stockStatusName: string;
  inventoryStatusName: string;
  pickedQty: number;
  packedQtyFromApi: number;
  stagedQty: number;
  remainingQty: number;
  packQtyInput: number | null;
  packedQty: number | null;
  requiresSerial: boolean;
  pickedSerials: string[];
  alreadyPackedInBackend: boolean;
  selected?: boolean;
}

export interface StagedGhuLine {
  lineId: string;
  itemId: string;
  itemName: string;
  itemSubGroupName: string;
  uom: string;
  stockStatusName: string;
  pickedQty: number;
  packedQty: number | null;
  requiresSerial: boolean;
  serialNo: string[];
  pickedSerials: string[];
  alreadyPackedInBackend?: boolean;
}

export interface PackedGhuCard {
  localId: string;
  ghuId: string;
  ghuOption: GhuDropdownOptionData | null;
  ghuLabel: string;
  isSerializedGhu: boolean;
  ghuSerialNo: string;
  remarks: string;
  expanded: boolean;
  lines: StagedGhuLine[];
  readonly?: boolean;
}

export interface PackSerialOption {
  serialNo: string;
  usedInOtherGhu: boolean;
}

const STN_DETAIL_INCLUDE = {
  include: {
    packDetails: true,
    internalStockSerial: true,
    InventoryTransaction: {
      select: {
        docType: true,
        inventoryTransactionSerial: {
          select: {
            serialNo: true
          }
        }
      }
    },
    fromLocation: {
      select: {
        branchName: true,
        id: true,
        nameCode: true
      }
    },
    toLocation: {
      select: {
        branchName: true,
        id: true,
        nameCode: true
      }
    },
    fromStore: {
      select: {
        storeName: true,
        id: true
      }
    },
    toStore: {
      select: {
        storeName: true,
        id: true
      }
    },
    itemGroup: {
      select: {
        nameCode: true,
        id: true
      }
    },
    status: {
      select: {
        codeValue: true
      }
    },
    lines: {
      include: {
        stockStatus: {
          select: {
            nameCode: true,
            id: true
          }
        },
        inventoryStatus: {
          select: {
            status: true,
            code: true,
            id: true,
            nameCode: true
          }
        },
        item: {
          select: {
            itemName: true,
            serialNumber: true,
            id: true
          }
        },
        itemSubGroup: {
          select: {
            nameCode: true,
            id: true
          }
        }
      }
    }
  }
};

@Component({
  selector: 'app-pack-stn-line-items',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ConfirmationService],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    CheckboxModule,
    ConfirmDialogModule,
    DialogModule,
    InputTextModule,
    TagModule,
    TooltipModule,
    LazyDropdownComponent,
    SortableFilterTableComponent
  ],
  templateUrl: './pack-stn-line-items.component.html',
  styleUrl: './pack-stn-line-items.component.scss'
})
export class PackStnLineItemsComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly stockService = inject(StockTransferService);
  private readonly utilityService = inject(UtilityService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly translationService = inject(TranslationService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();

  readonly t = this.translationService.translate.bind(this.translationService);
  readonly stnSearchEndpoint = this.stockService.stnSearchEndpoint;
  readonly ghuSearchEndpoint = this.stockService.ghuSearchEndpoint;

  readonly stnDropdownPayload = {
    sortOrder: 'desc',
    sortBy: 'createdAt',
    filters: {
      status: { codeValue: 'Picked' }
    },
    select: {
      id: true,
      stnNo: true
    }
  };

  readonly ghuLazyPayload = {
    page: 1,
    limit: 100,
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: {
      ghuCode: { select: { itemName: true, serialNumber: true } },
      id: true,
      code: true,
      description: true,
      externalUom: true,
      nameCode: true,
      uom: true
    }
  };

  packStnForm!: FormGroup;
  ghuForm!: FormGroup;

  selectedStnOption: PackStnDropdownOption | null = null;
  selectedGhuOption: GhuDropdownOptionData | null = null;
  stnDetails: PackStnHeaderDetails | null = null;
  rawStnData: Record<string, any> | null = null;
  returnUrl = '/inventory/stock-transfer/pack-stn';
  isViewOnly = false;

  hasSearched = false;
  isSearching = false;
  isSubmittingPack = false;
  isPackConfirmed = false;
  layoutMode: 'side' | 'list' = 'side';
  leftPanelCollapsed = false;
  rightPanelCollapsed = false;

  allLines: PackStnLineRow[] = [];
  pendingLines: PackStnLineRow[] = [];
  filteredPendingLines: PackStnLineRow[] = [];
  selectedPendingLines: PackStnLineRow[] = [];

  /** GHUs added by the user in the right panel; each row expands to show its packed line items. */
  packedGhus: PackedGhuCard[] = [];
  activeGhuLocalId: string | null = null;
  private ghuSeq = 0;

  pendingColumns: SortableFilterColumn[] = [];

  // Picked / Pack Serial dialog state (both read-only inspection and pack serial selection)
  serialDialogVisible = false;
  serialDialogReadOnly = false;
  activeSerialRow: PackStnLineRow | StagedGhuLine | null = null;
  private pendingPackAddContext: { ghu: PackedGhuCard; row: PackStnLineRow; addQty: number; targetQty: number } | null = null;
  private editingStagedSerialContext: { ghu: PackedGhuCard; line: StagedGhuLine } | null = null;
  availableSerialOptions: PackSerialOption[] = [];
  tempSelectedSerials: string[] = [];
  serialSearchText = '';

  get isStnPicked(): boolean {
    return this.stnDetails?.statusCode === 'Picked';
  }

  get isStnPacked(): boolean {
    return this.stnDetails?.statusCode === 'Packed';
  }

  get showStnDetailsFields(): boolean {
    return Boolean(this.packStnForm?.get('stnId')?.value) && this.hasSearched && !!this.stnDetails;
  }

  get canEditPack(): boolean {
    return !this.isViewOnly && this.hasSearched && this.isStnPicked && !this.isPackConfirmed && !this.isSubmittingPack;
  }

  get isSelectedGhuSerialized(): boolean {
    return Boolean(
      this.selectedGhuOption?.ghuCode?.serialNumber === true ||
      this.selectedGhuOption?.serialNumber === true
    );
  }

  get activeGhu(): PackedGhuCard | null {
    if (!this.activeGhuLocalId) return null;
    return this.packedGhus.find(g => g.localId === this.activeGhuLocalId) || null;
  }

  get activeGhuDisplayLabel(): string {
    return this.activeGhu?.ghuLabel || '';
  }

  get canAddGhu(): boolean {
    if (!this.canEditPack) return false;
    const ghuId = this.ghuForm?.get('ghuId')?.value;
    if (!ghuId) return false;
    if (this.isSelectedGhuSerialized) {
      const ghuSerialNo = String(this.ghuForm?.get('ghuSerialNo')?.value || '').trim();
      if (!ghuSerialNo || this.isDuplicateSerializedGhu(ghuId, ghuSerialNo)) {
        return false;
      }
    }
    return true;
  }

  get allGhusExpanded(): boolean {
    return this.packedGhus.length > 0 && this.packedGhus.every(g => g.expanded);
  }

  get fromLocationStoreDisplay(): string {
    if (!this.stnDetails) return '';
    return [this.stnDetails.fromLocationLabel, this.stnDetails.fromStoreLabel].filter(Boolean).join(' — ');
  }

  get toLocationStoreDisplay(): string {
    if (!this.stnDetails) return '';
    return [this.stnDetails.toLocationLabel, this.stnDetails.toStoreLabel].filter(Boolean).join(' — ');
  }

  get totalPickedQty(): number {
    return this.allLines.reduce((sum, row) => sum + (Number(row.pickedQty) || 0), 0);
  }

  get totalRemainingQty(): number {
    return this.pendingLines.reduce((sum, row) => sum + (Number(row.remainingQty) || 0), 0);
  }

  get totalPackedLineCount(): number {
    return this.packedGhus.reduce((sum, ghu) => sum + ghu.lines.length, 0);
  }

  get totalPackedGhuQty(): number {
    return this.packedGhus.reduce(
      (sum, ghu) => sum + ghu.lines.reduce((lSum, l) => lSum + (Number(l.packedQty) || 0), 0),
      0
    );
  }

  get totalAlreadyPackedQty(): number {
    return this.allLines.reduce((sum, row) => sum + (Number(row.packedQtyFromApi) || 0), 0);
  }

  get isAllPendingSelected(): boolean {
    return (
      this.filteredPendingLines.length > 0 &&
      this.selectedPendingLines.length === this.filteredPendingLines.length
    );
  }

  get activeSerialItemName(): string {
    return this.activeSerialRow?.itemName || '';
  }

  get activeSerialItemSubGroup(): string {
    return this.activeSerialRow?.itemSubGroupName || '';
  }

  get activeSerialRequiredQty(): number {
    if (this.pendingPackAddContext) {
      return this.pendingPackAddContext.targetQty;
    }
    if (this.editingStagedSerialContext) {
      return Number(this.editingStagedSerialContext.line.packedQty || 0);
    }
    return this.activeSerialRow?.pickedSerials?.length || 0;
  }

  get filteredSerialOptions(): PackSerialOption[] {
    const term = this.serialSearchText.trim().toLowerCase();
    if (!term) return this.availableSerialOptions;
    return this.availableSerialOptions.filter(opt => opt.serialNo.toLowerCase().includes(term));
  }

  get canConfirmPack(): boolean {
    if (!this.canEditPack || this.packedGhus.length === 0) {
      return false;
    }
    return this.packedGhus.every(
      ghu =>
        ghu.lines.length > 0 &&
        ghu.lines.every(
          line => !this.isGhuLineQtyInvalid(ghu, line) && !this.isGhuLineSerialMismatch(line)
        )
    );
  }

  get canDispatch(): boolean {
    return !this.isViewOnly && this.hasSearched && !!this.stnDetails && (this.isPackConfirmed || this.isStnPacked);
  }

  ngOnInit(): void {
    this.initColumns();
    this.initForms();
    this.resolveInitialNavigationContext();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForms(): void {
    this.packStnForm = this.fb.group({
      stnId: ['', Validators.required],
      filterText: ['']
    });

    this.ghuForm = this.fb.group({
      ghuId: ['', Validators.required],
      ghuSerialNo: [''],
      remarks: ['']
    });

    this.packStnForm
      .get('filterText')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((text: string) => {
        this.applyPendingFilter(text || '');
      });
  }

  private initColumns(): void {
    this.pendingColumns = [
      {
        key: 'select',
        type: 'checkbox',
        showHeaderCheckbox: true,
        header: '',
        width: '36px',
        minWidth: '36px',
        maxWidth: '44px',
        align: 'center',
        sortable: false,
        filterable: false
      },
      {
        key: 'action',
        header: this.t('label.action', 'Action'),
        width: '76px',
        minWidth: '72px',
        align: 'center',
        sortable: false,
        filterable: false
      },
      {
        key: 'itemName',
        header: this.t('label.item', 'Item Name'),
        minWidth: '190px',
        sortable: true,
        filterable: true
      },
      {
        key: 'uom',
        header: this.t('label.uom', 'UOM'),
        width: '70px',
        minWidth: '64px',
        align: 'center',
        sortable: true,
        filterable: true
      },
      {
        key: 'pickedQty',
        header: this.t('label.pickedQtyShort', 'Picked'),
        width: '76px',
        minWidth: '70px',
        align: 'right',
        sortable: true,
        filterable: true
      },
      {
        key: 'remainingQty',
        header: this.t('label.remainingQtyShort', 'Remaining'),
        width: '88px',
        minWidth: '80px',
        align: 'right',
        sortable: true,
        filterable: true
      },
      {
        key: 'packQtyInput',
        header: this.t('label.qtyToPack', 'Pack Qty'),
        width: '92px',
        minWidth: '84px',
        align: 'center',
        sortable: false,
        filterable: false
      }
    ];
  }

  private resolveInitialNavigationContext(): void {
    const info = (window as any)?.history?.state?.info;
    if (info?.returnUrl) {
      this.returnUrl = info.returnUrl;
    }

    this.isViewOnly = Boolean(info?.viewOnly || this.route.snapshot.queryParamMap.get('viewOnly') === 'true');
    if (this.isViewOnly) {
      this.packStnForm.get('stnId')?.disable({ emitEvent: false });
    }

    const queryId = this.route.snapshot.queryParamMap.get('id');
    const stnId = info?.stnId || info?.initialValue?.id || queryId || '';

    if (stnId) {
      const initialObj = info?.initialValue;
      this.selectedStnOption = {
        id: stnId,
        stnNo: initialObj?.stnNo || info?.stnNo || stnId
      };
      this.packStnForm.patchValue({ stnId }, { emitEvent: false });
      this.syncStnQueryParam(stnId);
      this.searchStnDetails(true);
    }

    this.route.queryParamMap.pipe(skip(1), takeUntil(this.destroy$)).subscribe(params => {
      const nextViewOnly = params.get('viewOnly') === 'true';
      if (nextViewOnly !== this.isViewOnly) {
        this.isViewOnly = nextViewOnly;
        if (this.isViewOnly) {
          this.packStnForm.get('stnId')?.disable({ emitEvent: false });
        } else {
          this.packStnForm.get('stnId')?.enable({ emitEvent: false });
        }
      }

      const nextId = params.get('id') || '';
      const currentFormId = this.packStnForm.get('stnId')?.value || '';
      if (nextId === currentFormId) return;

      if (nextId) {
        this.selectedStnOption = { id: nextId, stnNo: nextId };
        this.packStnForm.patchValue({ stnId: nextId }, { emitEvent: false });
        this.searchStnDetails(true);
      } else {
        this.selectedStnOption = null;
        this.packStnForm.patchValue({ stnId: '' }, { emitEvent: false });
        this.clearLoadedState();
      }
      this.cdr.markForCheck();
    });
  }

  private syncStnQueryParam(stnId: string | null): void {
    const targetId = stnId ? String(stnId) : null;
    const currentId = this.route.snapshot.queryParamMap.get('id');
    if (currentId === targetId) return;

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { id: targetId },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  onStnSelect(option: PackStnDropdownOption | null): void {
    this.selectedStnOption = option || null;
    this.clearLoadedState();
    this.syncStnQueryParam(option?.id || null);
    this.cdr.markForCheck();
  }

  onGhuSelect(option: GhuDropdownOptionData | null): void {
    this.selectedGhuOption = option || null;
    const ghuSerialCtrl = this.ghuForm.get('ghuSerialNo');
    if (this.isSelectedGhuSerialized) {
      ghuSerialCtrl?.setValidators([Validators.required]);
    } else {
      ghuSerialCtrl?.clearValidators();
      ghuSerialCtrl?.setValue('', { emitEvent: false });
    }
    ghuSerialCtrl?.updateValueAndValidity({ emitEvent: false });
    this.cdr.markForCheck();
  }

  toggleLeftPanel(): void {
    this.leftPanelCollapsed = !this.leftPanelCollapsed;
    this.cdr.markForCheck();
  }

  toggleRightPanel(): void {
    this.rightPanelCollapsed = !this.rightPanelCollapsed;
    this.cdr.markForCheck();
  }

  private clearLoadedState(): void {
    this.hasSearched = false;
    this.isPackConfirmed = false;
    this.leftPanelCollapsed = false;
    this.rightPanelCollapsed = false;
    this.stnDetails = null;
    this.rawStnData = null;
    this.allLines = [];
    this.pendingLines = [];
    this.filteredPendingLines = [];
    this.selectedPendingLines = [];
    this.packedGhus = [];
    this.activeGhuLocalId = null;
    this.ghuSeq = 0;
    this.closeSerialDialog();
    this.resetGhuForm();
    this.ghuForm?.enable({ emitEvent: false });
    this.packStnForm?.patchValue({ filterText: '' }, { emitEvent: false });
  }

  private resetGhuForm(): void {
    this.selectedGhuOption = null;
    this.ghuForm?.reset({ ghuId: '', ghuSerialNo: '', remarks: '' }, { emitEvent: false });
    this.ghuForm?.get('ghuSerialNo')?.clearValidators();
    this.ghuForm?.get('ghuSerialNo')?.updateValueAndValidity({ emitEvent: false });
  }

  private resolveGhuLabel(option: GhuDropdownOptionData | null, fallbackId = ''): string {
    if (!option) return fallbackId;
    return (
      option.nameCode ||
      option.name ||
      option.code ||
      option.ghuCode?.itemName ||
      option.description ||
      option.id ||
      fallbackId
    );
  }

  searchStnDetails(silent = false): void {
    const stnId = this.packStnForm.get('stnId')?.value;
    if (!stnId) {
      this.packStnForm.get('stnId')?.markAsTouched();
      if (!silent) {
        this.utilityService.showWarn(this.t('errorMessages.selectStnFirst', 'Please select an STN first.'));
      }
      return;
    }

    this.syncStnQueryParam(stnId);
    this.isSearching = true;
    this.cdr.markForCheck();

    this.stockService
      .detailStockTransfer(stnId, STN_DETAIL_INCLUDE)
      .pipe(
        finalize(() => {
          this.isSearching = false;
          this.cdr.markForCheck();
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (res: StnDetailsApiResponse) => {
          const data = res?.data?.data || res?.data;
          if (!data || !data['id']) {
            this.clearLoadedState();
            this.utilityService.showError(
              this.t('errorMessages.failedToLoadStnDetails', 'Failed to load STN details.')
            );
            return;
          }

          this.applyStnDetailsResponse(data);
        },
        error: (err: any) => {
          this.clearLoadedState();
          this.utilityService.showError(
            err?.error?.message ||
            err?.message ||
            this.t('errorMessages.failedToLoadStnDetails', 'Failed to load STN details.')
          );
        }
      });
  }

  private applyStnDetailsResponse(data: Record<string, any>, suppressPackedToast = false): void {
    const rawStatusCode = data['status']?.codeValue || '';
    const stnNo = data['stnNo'] || data['id'];

    this.rawStnData = data;
    this.selectedStnOption = { id: data['id'], stnNo };
    this.syncStnQueryParam(data['id']);

    const pickTxnEntries = this.extractPickTransactionEntries(data);
    const usedPickSerials = new Set<string>();
    const rawLines: any[] = Array.isArray(data['lines']) ? data['lines'] : [];

    this.allLines = rawLines
      .filter((line: any) => Number(line?.pickedQty ?? 0) > 0 || Number(line?.requestedQty ?? 0) > 0)
      .map((line: any, index: number) => {
        const pickedQty = Number(line?.pickedQty ?? 0) > 0
          ? Number(line.pickedQty)
          : Number(line?.requestedQty ?? 0);
        const rawPacked = Number(line?.packedQty ?? 0);
        const normalizedPackedQty = Number.isFinite(rawPacked) && rawPacked > 0 ? rawPacked : 0;
        const hasLinePackedQty = normalizedPackedQty > 0;
        const packedFromApi = rawStatusCode === 'Packed'
          ? (hasLinePackedQty ? normalizedPackedQty : pickedQty)
          : normalizedPackedQty;
        // Any line item already carrying packedQty from API is considered packed and excluded from the Picked Items list
        const alreadyPackedInBackend = rawStatusCode === 'Packed' || hasLinePackedQty;
        const remainingQty = alreadyPackedInBackend ? 0 : Math.max(0, pickedQty - packedFromApi);
        const pickedSerials = this.extractLineSerials(line, data, pickTxnEntries, pickedQty, usedPickSerials);

        return {
          id: line?.id || '',
          istnId: line?.istnId || data['id'],
          srNo: index + 1,
          itemId: line?.itemId || line?.item?.id || '',
          itemName: line?.item?.itemName || line?.item?.nameCode || '',
          itemSubGroupName: line?.itemSubGroup?.nameCode || '',
          uom: line?.uom || '',
          stockStatusName: line?.stockStatus?.nameCode || '',
          inventoryStatusName: line?.inventoryStatus?.nameCode || line?.inventoryStatus?.status || '',
          pickedQty,
          packedQtyFromApi: packedFromApi,
          stagedQty: 0,
          remainingQty,
          packQtyInput: remainingQty > 0 ? remainingQty : 0,
          packedQty: packedFromApi > 0 ? packedFromApi : null,
          requiresSerial: Boolean(line?.item?.serialNumber === true),
          pickedSerials,
          alreadyPackedInBackend,
          selected: false
        };
      });

    // If all line items of a Picked STN already have packedQty, treat the STN itself as Packed
    const allLinesHavePackedQty =
      this.allLines.length > 0 && this.allLines.every(line => line.packedQtyFromApi > 0);
    const statusCode =
      rawStatusCode === 'Picked' && allLinesHavePackedQty ? 'Packed' : rawStatusCode;

    if (statusCode === 'Packed') {
      this.allLines.forEach(line => {
        if (line.packedQtyFromApi <= 0) {
          line.packedQtyFromApi = line.pickedQty;
          line.packedQty = line.pickedQty;
        }
        line.remainingQty = 0;
        line.packQtyInput = 0;
        line.alreadyPackedInBackend = true;
      });
    }

    this.stnDetails = {
      id: data['id'],
      stnNo,
      stockTransferDate: data['stockTransferDate'] || null,
      fromLocationId: data['fromLocationId'] || data['fromLocation']?.id || '',
      toLocationId: data['toLocationId'] || data['toLocation']?.id || '',
      fromStoreId: data['fromStoreId'] || data['fromStore']?.id || '',
      toStoreId: data['toStoreId'] || data['toStore']?.id || '',
      fromLocationLabel: data['fromLocation']?.nameCode || data['fromLocation']?.branchName || '',
      toLocationLabel: data['toLocation']?.nameCode || data['toLocation']?.branchName || '',
      fromStoreLabel: data['fromStore']?.storeName || '',
      toStoreLabel: data['toStore']?.storeName || '',
      itemGroupLabel: data['itemGroup']?.nameCode || '',
      statusCode
    };

    this.selectedPendingLines = [];
    this.packedGhus = [];
    this.activeGhuLocalId = null;
    this.ghuSeq = 0;
    this.resetGhuForm();

    const rawPackDetails: any[] = Array.isArray(data['packDetails']) ? data['packDetails'] : [];
    const ghuData = data['ghu'] || null;

    if (rawPackDetails.length > 0) {
      const lineById = new Map(this.allLines.map(l => [l.id, l]));
      const lineByItemId = new Map(this.allLines.map(l => [l.itemId, l]));
      const ghuMap = new Map<string, PackedGhuCard>();

      rawPackDetails.forEach((pd: any) => {
        const ghuId = pd?.ghuId || '';
        const ghuSerialNo = String(pd?.ghuSerialNo || '').trim();
        const groupKey = `${ghuId}::${ghuSerialNo.toLowerCase()}`;
        const matchedLine =
          lineById.get(pd?.internalStockLineId || '') ||
          lineByItemId.get(pd?.itemId || '');

        const packedQty = Number(pd?.packedQty ?? 0);
        const rawSerialInput = Array.isArray(pd?.serialNo)
          ? pd.serialNo
          : (typeof pd?.serialNo === 'string' && pd.serialNo.trim()
              ? pd.serialNo.split(',').map((s: string) => s.trim())
              : []);
        const detailSerials = this.extractSerialStrings(rawSerialInput);
        const lineSerials =
          detailSerials.length > 0
            ? detailSerials
            : (matchedLine?.requiresSerial && statusCode === 'Packed'
                ? matchedLine.pickedSerials.slice(0, packedQty || matchedLine.pickedQty)
                : []);

        const stagedLine: StagedGhuLine = matchedLine
          ? this.toStagedGhuLine(matchedLine, packedQty, lineSerials, true)
          : {
              lineId: pd?.internalStockLineId || pd?.id || '',
              itemId: pd?.itemId || '',
              itemName: pd?.itemName || pd?.itemId || '',
              itemSubGroupName: '',
              uom: '',
              stockStatusName: '',
              pickedQty: packedQty,
              packedQty,
              requiresSerial: lineSerials.length > 0,
              serialNo: lineSerials,
              pickedSerials: lineSerials,
              alreadyPackedInBackend: true
            };

        let card = ghuMap.get(groupKey);
        if (!card) {
          const ghuOption: GhuDropdownOptionData | null = ghuId
            ? {
                id: ghuId,
                code: pd?.ghuCode || '',
                nameCode: pd?.ghuName || pd?.ghuCode || ghuId,
                serialNumber: Boolean(ghuSerialNo)
              }
            : null;
          card = {
            localId: `ghu-${++this.ghuSeq}`,
            ghuId,
            ghuOption,
            ghuLabel:
              pd?.ghuName ||
              pd?.ghuCode ||
              (ghuOption ? this.resolveGhuLabel(ghuOption) : '') ||
              this.t('label.packedItemsInGhuTitle', 'Packed Items'),
            isSerializedGhu: Boolean(ghuSerialNo),
            ghuSerialNo,
            remarks: pd?.remarks || '',
            expanded: true,
            lines: [],
            readonly: true
          };
          ghuMap.set(groupKey, card);
        } else if (!card.remarks && pd?.remarks) {
          card.remarks = pd.remarks;
        }

        card.lines = [...card.lines, stagedLine];
      });

      this.packedGhus = Array.from(ghuMap.values());
      this.activeGhuLocalId = this.packedGhus[0]?.localId || null;
    } else if (statusCode === 'Packed') {
      const packedLines = this.allLines
        .filter(l => l.packedQtyFromApi > 0 || l.pickedQty > 0)
        .map(l => this.toStagedGhuLine(l, l.packedQtyFromApi || l.pickedQty, l.pickedSerials, true));

      if (packedLines.length > 0) {
        const ghuOption: GhuDropdownOptionData | null =
          data['ghuId'] || ghuData?.id
            ? {
                id: data['ghuId'] || ghuData?.id,
                nameCode: ghuData?.nameCode || ghuData?.name || data['ghuName'] || data['ghuId'],
                code: ghuData?.code || '',
                description: ghuData?.description || '',
                ghuCode: ghuData?.ghuCode
              }
            : null;
        const card: PackedGhuCard = {
          localId: `ghu-${++this.ghuSeq}`,
          ghuId: ghuOption?.id || '',
          ghuOption,
          ghuLabel: ghuOption
            ? this.resolveGhuLabel(ghuOption)
            : this.t('label.packedItemsInGhuTitle', 'Packed Items'),
          isSerializedGhu: Boolean(
            ghuOption?.ghuCode?.serialNumber === true ||
            ghuOption?.serialNumber === true ||
            data['ghuSerialNo']
          ),
          ghuSerialNo: data['ghuSerialNo'] || '',
          remarks: data['packRemarks'] || data['remarks'] || '',
          expanded: true,
          lines: packedLines,
          readonly: true
        };
        this.packedGhus = [card];
        this.activeGhuLocalId = card.localId;
      }
    }

    this.syncSplitTablesFromAllLines();

    this.isPackConfirmed =
      statusCode === 'Packed' ||
      (this.allLines.length > 0 && this.pendingLines.length === 0 && this.totalPackedLineCount > 0);

    if (this.isViewOnly || this.isPackConfirmed || statusCode !== 'Picked') {
      this.ghuForm.disable({ emitEvent: false });
    } else {
      this.ghuForm.enable({ emitEvent: false });
    }
    this.hasSearched = true;

    if (!this.isViewOnly && statusCode === 'Packed' && allLinesHavePackedQty && !suppressPackedToast) {
      this.utilityService.showInfo(
        this.t('info.allStnLineItemsPacked', 'All line items for this STN are already packed.')
      );
    } else if (!this.isViewOnly && statusCode !== 'Picked' && statusCode !== 'Packed') {
      this.utilityService.showWarn(
        this.t('errorMessages.onlyPickedStnCanBePacked', "Only STN with status 'Picked' can be packed.")
      );
    }
  }

  private toStagedGhuLine(
    line: PackStnLineRow,
    packedQty: number,
    serialNo: string[],
    alreadyPackedInBackend = false
  ): StagedGhuLine {
    return {
      lineId: line.id,
      itemId: line.itemId,
      itemName: line.itemName,
      itemSubGroupName: line.itemSubGroupName,
      uom: line.uom,
      stockStatusName: line.stockStatusName,
      pickedQty: line.pickedQty,
      packedQty,
      requiresSerial: line.requiresSerial,
      serialNo: [...serialNo],
      pickedSerials: [...line.pickedSerials],
      alreadyPackedInBackend
    };
  }

  private getUsedQtyAcrossGhus(lineId: string, excludeGhuLocalId?: string): number {
    return this.packedGhus
      .filter(g => !g.readonly && g.localId !== excludeGhuLocalId)
      .reduce((sum, ghu) => {
        const lineSum = ghu.lines
          .filter(l => l.lineId === lineId)
          .reduce((acc, l) => acc + (Number(l.packedQty) || 0), 0);
        return sum + lineSum;
      }, 0);
  }

  private getSerialsUsedInOtherGhus(excludeGhuLocalId: string | null, lineId: string): Set<string> {
    const used = new Set<string>();
    this.packedGhus.forEach(ghu => {
      if (ghu.readonly || (excludeGhuLocalId && ghu.localId === excludeGhuLocalId)) return;
      ghu.lines.forEach(line => {
        if (line.lineId !== lineId) return;
        line.serialNo.forEach(sn => used.add(sn));
      });
    });
    return used;
  }

  getAvailableSerialsForPendingRow(row: PackStnLineRow): string[] {
    if (!row.requiresSerial || row.pickedSerials.length === 0) return [];
    const usedAnywhere = this.getSerialsUsedInOtherGhus(null, row.id);
    return row.pickedSerials.filter(sn => !usedAnywhere.has(sn));
  }

  private syncSplitTablesFromAllLines(): void {
    this.allLines.forEach(line => {
      if (line.alreadyPackedInBackend || line.packedQtyFromApi > 0) {
        line.remainingQty = 0;
        line.stagedQty = line.packedQtyFromApi;
        line.packQtyInput = 0;
        line.selected = false;
        return;
      }
      line.stagedQty = this.getUsedQtyAcrossGhus(line.id);
      line.remainingQty = Math.max(0, line.pickedQty - line.packedQtyFromApi - line.stagedQty);
      if (line.remainingQty === 0) {
        line.packQtyInput = 0;
        line.selected = false;
      } else if (
        line.packQtyInput == null ||
        line.packQtyInput <= 0 ||
        line.packQtyInput > line.remainingQty
      ) {
        line.packQtyInput = line.remainingQty;
      }
    });

    this.pendingLines = this.allLines.filter(
      l => !l.alreadyPackedInBackend && l.packedQtyFromApi <= 0 && l.remainingQty > 0
    );
    this.packedGhus = [...this.packedGhus];
    this.applyPendingFilter(this.packStnForm?.get('filterText')?.value || '');
  }

  // --- Add / Select / Collapse / Remove GHUs in Right Table ---

  private isDuplicateSerializedGhu(ghuId: string, ghuSerialNo: string): boolean {
    const normalized = ghuSerialNo.trim().toLowerCase();
    return this.packedGhus.some(
      g =>
        !g.readonly &&
        g.isSerializedGhu &&
        g.ghuId === ghuId &&
        g.ghuSerialNo.trim().toLowerCase() === normalized
    );
  }

  onAddGhu(): void {
    if (!this.canEditPack) return;

    Object.keys(this.ghuForm.controls).forEach(key => this.ghuForm.get(key)?.markAsTouched());

    const ghuId = this.ghuForm.get('ghuId')?.value;
    if (!ghuId) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectGhuFirst', 'Please select a GHU before saving.')
      );
      return;
    }

    const ghuSerialNo = String(this.ghuForm.get('ghuSerialNo')?.value || '').trim();
    if (this.isSelectedGhuSerialized) {
      if (!ghuSerialNo) {
        this.utilityService.showWarn(
          this.t('errorMessages.ghuSerialNoRequired', 'GHU Serial No is required for a serialized GHU.')
        );
        return;
      }
      if (this.isDuplicateSerializedGhu(ghuId, ghuSerialNo)) {
        this.utilityService.showWarn(
          this.t(
            'errorMessages.duplicateGhuSerialNo',
            "GHU Serial No '{serialNo}' is already added for this GHU.",
            { serialNo: ghuSerialNo }
          )
        );
        return;
      }
    }

    const remarks = String(this.ghuForm.get('remarks')?.value || '').trim();
    const newCard: PackedGhuCard = {
      localId: `ghu-${++this.ghuSeq}`,
      ghuId,
      ghuOption: this.selectedGhuOption,
      ghuLabel: this.resolveGhuLabel(this.selectedGhuOption, ghuId),
      isSerializedGhu: this.isSelectedGhuSerialized,
      ghuSerialNo,
      remarks,
      expanded: true,
      lines: []
    };

    this.packedGhus = [...this.packedGhus, newCard];
    this.activeGhuLocalId = newCard.localId;
    this.rightPanelCollapsed = false;
    this.resetGhuForm();
    this.cdr.markForCheck();
  }

  onSelectGhuRow(card: PackedGhuCard): void {
    if (card.readonly) return;
    this.activeGhuLocalId = card.localId;
    card.expanded = true;
    this.cdr.markForCheck();
  }

  toggleGhuRowExpand(card: PackedGhuCard, event?: Event): void {
    event?.stopPropagation();
    card.expanded = !card.expanded;
    this.cdr.markForCheck();
  }

  toggleAllGhusExpand(): void {
    const nextExpanded = !this.allGhusExpanded;
    this.packedGhus = this.packedGhus.map(g => ({ ...g, expanded: nextExpanded }));
    this.cdr.markForCheck();
  }

  onRemovePackedGhu(card: PackedGhuCard, event?: Event): void {
    event?.stopPropagation();
    if (!this.canEditPack || card.readonly) return;

    this.packedGhus = this.packedGhus.filter(g => g.localId !== card.localId);
    if (this.activeGhuLocalId === card.localId) {
      this.activeGhuLocalId = this.packedGhus.find(g => !g.readonly)?.localId || null;
    }
    this.syncSplitTablesFromAllLines();
    this.cdr.markForCheck();
  }

  getGhuTotalQty(card: PackedGhuCard): number {
    return card.lines.reduce((sum, l) => sum + (Number(l.packedQty) || 0), 0);
  }

  // --- Serial Extraction ---

  private extractSerialStrings(entries: unknown): string[] {
    if (!Array.isArray(entries)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    entries.forEach((entry: any) => {
      const raw = typeof entry === 'object' && entry !== null ? (entry?.serialNo ?? entry?.serialNumber) : entry;
      const serialNo = raw != null ? String(raw).trim() : '';
      if (serialNo && !seen.has(serialNo)) {
        seen.add(serialNo);
        result.push(serialNo);
      }
    });
    return result;
  }

  private extractPickTransactionEntries(data: Record<string, any>): any[] {
    const transactions = Array.isArray(data['InventoryTransaction']) ? data['InventoryTransaction'] : [];
    const exactPickEntries: any[] = [];
    const fallbackPickEntries: any[] = [];
    transactions.forEach((tx: any) => {
      if (!Array.isArray(tx?.inventoryTransactionSerial)) return;
      const docType = String(tx?.docType || '').trim().toUpperCase();
      if (docType === 'ISTN-PICK') {
        exactPickEntries.push(...tx.inventoryTransactionSerial);
      } else if (docType.includes('PICK')) {
        fallbackPickEntries.push(...tx.inventoryTransactionSerial);
      }
    });
    return exactPickEntries.length > 0 ? exactPickEntries : fallbackPickEntries;
  }

  private extractLineSerials(
    line: any,
    parentData: Record<string, any>,
    pickTxnEntries: any[],
    pickedQty: number,
    usedPickSerials: Set<string>
  ): string[] {
    if (!line?.item?.serialNumber) {
      return [];
    }

    const parentSerials = Array.isArray(parentData['internalStockSerial']) ? parentData['internalStockSerial'] : [];
    const matchedParent = parentSerials.filter((s: any) =>
      (s?.internalStockLineId && s.internalStockLineId === line?.id) ||
      (s?.itemId && s.itemId === line?.itemId)
    );

    const direct = this.extractSerialStrings([
      ...(Array.isArray(line?.internalStockSerial) ? line.internalStockSerial : []),
      ...(Array.isArray(line?.serialNo) ? line.serialNo : []),
      ...matchedParent
    ]);

    const pickTxnSerials = this.extractSerialStrings(pickTxnEntries);
    if (pickTxnSerials.length > 0) {
      const matchedPickEntries = pickTxnEntries.filter((s: any) =>
        (s?.internalStockLineId && s.internalStockLineId === line?.id) ||
        (s?.itemId && s.itemId === line?.itemId)
      );
      const taggedPickSerials = this.extractSerialStrings(matchedPickEntries).filter(
        sn => !usedPickSerials.has(sn)
      );
      if (taggedPickSerials.length > 0) {
        const chosen = pickedQty > 0 ? taggedPickSerials.slice(0, pickedQty) : taggedPickSerials;
        chosen.forEach(sn => usedPickSerials.add(sn));
        return chosen;
      }

      if (direct.length > 0) {
        const directSet = new Set(direct);
        const intersected = pickTxnSerials.filter(
          sn => directSet.has(sn) && !usedPickSerials.has(sn)
        );
        if (intersected.length > 0) {
          const chosen = pickedQty > 0 ? intersected.slice(0, pickedQty) : intersected;
          chosen.forEach(sn => usedPickSerials.add(sn));
          return chosen;
        }
      }

      const remainingPickSerials = pickTxnSerials.filter(sn => !usedPickSerials.has(sn));
      const chosen = pickedQty > 0 ? remainingPickSerials.slice(0, pickedQty) : remainingPickSerials;
      chosen.forEach(sn => usedPickSerials.add(sn));
      return chosen;
    }

    return direct;
  }

  // --- Filtering & Selection ---

  private applyPendingFilter(text: string): void {
    const term = text.trim().toLowerCase();
    if (!term) {
      this.filteredPendingLines = [...this.pendingLines];
    } else {
      this.filteredPendingLines = this.pendingLines.filter(row =>
        (row.itemName || '').toLowerCase().includes(term) ||
        (row.itemSubGroupName || '').toLowerCase().includes(term) ||
        (row.uom || '').toLowerCase().includes(term) ||
        (row.stockStatusName || '').toLowerCase().includes(term)
      );
    }
    const visibleIds = new Set(this.filteredPendingLines.map(r => r.id));
    this.selectedPendingLines = this.selectedPendingLines.filter(r => visibleIds.has(r.id));
    this.cdr.markForCheck();
  }

  onToggleAllPending(checked: boolean): void {
    if (checked) {
      this.filteredPendingLines.forEach(item => (item.selected = true));
      this.selectedPendingLines = [...this.filteredPendingLines];
    } else {
      this.filteredPendingLines.forEach(item => (item.selected = false));
      this.selectedPendingLines = [];
    }
    this.filteredPendingLines = [...this.filteredPendingLines];
    this.cdr.markForCheck();
  }

  onPendingRowSelect(event: any, row: PackStnLineRow): void {
    const checked = Boolean(event?.checked ?? row.selected);
    row.selected = checked;
    if (checked) {
      if (!this.selectedPendingLines.some(x => x.id === row.id)) {
        this.selectedPendingLines = [...this.selectedPendingLines, row];
      }
    } else {
      this.selectedPendingLines = this.selectedPendingLines.filter(x => x.id !== row.id);
    }
    this.filteredPendingLines = [...this.filteredPendingLines];
    this.cdr.markForCheck();
  }

  // --- Pack Qty Validation (Pending Left Table & Nested GHU Lines) ---

  private sanitizeIntegerInput(event: Event): number | null {
    const input = event.target as HTMLInputElement;
    if (!input) return null;
    const cleanValue = input.value.replace(/[^0-9]/g, '');
    if (cleanValue !== input.value) {
      input.value = cleanValue;
    }
    return cleanValue !== '' ? Number(cleanValue) : null;
  }

  onPendingQtyInput(event: Event, row: PackStnLineRow): void {
    row.packQtyInput = this.sanitizeIntegerInput(event);
    this.cdr.markForCheck();
  }

  validatePendingQty(row: PackStnLineRow): void {
    const qty = row.packQtyInput != null ? Number(row.packQtyInput) : null;
    if (qty == null || isNaN(qty) || qty <= 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.packQtyInvalid', 'Pack Qty must be greater than 0.')
      );
      return;
    }
    if (qty > row.remainingQty) {
      this.utilityService.showWarn(
        this.t('errorMessages.packQtyExceedsRemaining', 'Pack Qty cannot exceed remaining Picked Qty.')
      );
      row.packQtyInput = row.remainingQty;
      this.cdr.markForCheck();
    }
  }

  isPendingQtyInvalid(row: PackStnLineRow): boolean {
    const qty = row?.packQtyInput != null ? Number(row.packQtyInput) : 0;
    return !Number.isFinite(qty) || qty <= 0 || qty > row.remainingQty;
  }

  getPendingQtyValidationError(row: PackStnLineRow): string | null {
    const qty = row?.packQtyInput != null ? Number(row.packQtyInput) : 0;
    if (!Number.isFinite(qty) || qty <= 0) {
      return this.t('errorMessages.packQtyInvalid', 'Pack Qty must be greater than 0.');
    }
    if (qty > row.remainingQty) {
      return this.t('errorMessages.packQtyExceedsRemaining', 'Pack Qty cannot exceed remaining Picked Qty.');
    }
    return null;
  }

  onGhuLineQtyInput(event: Event, ghu: PackedGhuCard, row: StagedGhuLine): void {
    const val = this.sanitizeIntegerInput(event);
    row.packedQty = val;
    const maxQty = this.getMaxPackableQtyForLineInGhu(ghu, row.lineId);
    if (val != null && val > 0 && val <= maxQty) {
      if (row.requiresSerial && row.serialNo.length > val) {
        row.serialNo = row.serialNo.slice(0, val);
      }
      this.syncSplitTablesFromAllLines();
    }
    this.cdr.markForCheck();
  }

  validateGhuLineQty(ghu: PackedGhuCard, row: StagedGhuLine): void {
    const maxQty = this.getMaxPackableQtyForLineInGhu(ghu, row.lineId);
    const qty = row.packedQty != null ? Number(row.packedQty) : null;
    if (qty == null || isNaN(qty) || qty <= 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.packQtyInvalid', 'Pack Qty must be greater than 0.')
      );
      return;
    }
    if (qty > maxQty) {
      this.utilityService.showWarn(
        this.t('errorMessages.packQtyExceedsRemaining', 'Pack Qty cannot exceed remaining Picked Qty.')
      );
      row.packedQty = maxQty;
    }
    if (row.requiresSerial && row.serialNo.length > Number(row.packedQty)) {
      row.serialNo = row.serialNo.slice(0, Number(row.packedQty));
    }
    this.syncSplitTablesFromAllLines();
  }

  isGhuLineQtyInvalid(ghu: PackedGhuCard, row: StagedGhuLine): boolean {
    const maxQty = this.getMaxPackableQtyForLineInGhu(ghu, row.lineId);
    const qty = row?.packedQty != null ? Number(row.packedQty) : 0;
    return !Number.isFinite(qty) || qty <= 0 || qty > maxQty;
  }

  getGhuLineQtyValidationError(ghu: PackedGhuCard, row: StagedGhuLine): string | null {
    const maxQty = this.getMaxPackableQtyForLineInGhu(ghu, row.lineId);
    const qty = row?.packedQty != null ? Number(row.packedQty) : 0;
    if (!Number.isFinite(qty) || qty <= 0) {
      return this.t('errorMessages.packQtyInvalid', 'Pack Qty must be greater than 0.');
    }
    if (qty > maxQty) {
      return this.t('errorMessages.packQtyExceedsRemaining', 'Pack Qty cannot exceed remaining Picked Qty.');
    }
    return null;
  }

  isGhuLineSerialMismatch(row: StagedGhuLine): boolean {
    return Boolean(
      row.requiresSerial &&
      row.pickedSerials.length > 0 &&
      row.serialNo.length !== Number(row.packedQty || 0)
    );
  }

  private getMaxPackableQtyForLineInGhu(ghu: PackedGhuCard, lineId: string): number {
    const baseRow = this.allLines.find(l => l.id === lineId);
    if (!baseRow) return 0;
    return Math.max(0, baseRow.pickedQty - baseRow.packedQtyFromApi - this.getUsedQtyAcrossGhus(lineId, ghu.localId));
  }

  // --- Pack / Unpack Items into Active GHU ---

  private requireActiveGhu(): PackedGhuCard | null {
    const current = this.activeGhu;
    if (current && !current.readonly) {
      return current;
    }
    this.ghuForm?.get('ghuId')?.markAsTouched();
    this.utilityService.showWarn(
      this.t(
        'errorMessages.selectOrAddGhuFirst',
        'Please add and select a GHU in the right panel before packing items.'
      )
    );
    return null;
  }

  onPackSingleRow(row: PackStnLineRow, event?: Event): void {
    event?.stopPropagation();
    if (!this.canEditPack) {
      this.utilityService.showWarn(
        this.t('errorMessages.onlyPickedStnCanBePacked', "Only STN with status 'Picked' can be packed.")
      );
      return;
    }

    const targetGhu = this.requireActiveGhu();
    if (!targetGhu) return;

    const qtyError = this.getPendingQtyValidationError(row);
    if (qtyError) {
      this.utilityService.showWarn(qtyError);
      return;
    }

    const addQty = Number(row.packQtyInput);
    if (row.requiresSerial && row.pickedSerials.length > 0) {
      this.openSerialDialogForPackAdd(targetGhu, row, addQty);
      return;
    }

    this.stageRowQtyIntoGhu(targetGhu, row, addQty, []);
  }

  onPackSelected(): void {
    if (!this.canEditPack || this.selectedPendingLines.length === 0) return;

    const targetGhu = this.requireActiveGhu();
    if (!targetGhu) return;

    const invalidRow = this.selectedPendingLines.find(r => !!this.getPendingQtyValidationError(r));
    if (invalidRow) {
      this.utilityService.showWarn(this.getPendingQtyValidationError(invalidRow)!);
      return;
    }

    const nonSerialRows = this.selectedPendingLines.filter(r => !r.requiresSerial || r.pickedSerials.length === 0);
    const serialRows = this.selectedPendingLines.filter(r => r.requiresSerial && r.pickedSerials.length > 0);

    nonSerialRows.forEach(row => {
      this.applyRowStageIntoGhu(targetGhu, row, Number(row.packQtyInput), []);
    });

    if (nonSerialRows.length > 0) {
      targetGhu.expanded = true;
      this.rightPanelCollapsed = false;
      this.selectedPendingLines = this.selectedPendingLines.filter(r => r.requiresSerial && r.pickedSerials.length > 0);
      this.syncSplitTablesFromAllLines();
    }

    if (serialRows.length > 0) {
      const firstSerial = serialRows[0];
      this.openSerialDialogForPackAdd(targetGhu, firstSerial, Number(firstSerial.packQtyInput));
    }
  }

  onPackAllReady(): void {
    if (!this.canEditPack || this.pendingLines.length === 0) return;

    const targetGhu = this.requireActiveGhu();
    if (!targetGhu) return;

    const invalidRow = this.pendingLines.find(r => !!this.getPendingQtyValidationError(r));
    if (invalidRow) {
      this.utilityService.showWarn(this.getPendingQtyValidationError(invalidRow)!);
      return;
    }

    const nonSerialRows = this.pendingLines.filter(r => !r.requiresSerial || r.pickedSerials.length === 0);
    const serialRows = this.pendingLines.filter(r => r.requiresSerial && r.pickedSerials.length > 0);

    nonSerialRows.forEach(row => {
      this.applyRowStageIntoGhu(targetGhu, row, Number(row.packQtyInput), []);
    });

    if (nonSerialRows.length > 0) {
      targetGhu.expanded = true;
      this.rightPanelCollapsed = false;
    }

    this.selectedPendingLines = [];
    this.syncSplitTablesFromAllLines();

    if (serialRows.length > 0) {
      const firstSerial = serialRows[0];
      this.openSerialDialogForPackAdd(targetGhu, firstSerial, Number(firstSerial.packQtyInput));
    }
  }

  private stageRowQtyIntoGhu(ghu: PackedGhuCard, row: PackStnLineRow, qty: number, serials: string[]): void {
    this.applyRowStageIntoGhu(ghu, row, qty, serials);
    ghu.expanded = true;
    this.rightPanelCollapsed = false;
    this.selectedPendingLines = this.selectedPendingLines.filter(r => r.id !== row.id);
    this.syncSplitTablesFromAllLines();
  }

  private applyRowStageIntoGhu(
    ghu: PackedGhuCard,
    row: PackStnLineRow,
    addQty: number,
    serialsForTargetQty: string[]
  ): void {
    const maxAllowed = this.getMaxPackableQtyForLineInGhu(ghu, row.id);
    const existing = ghu.lines.find(l => l.lineId === row.id);
    if (existing) {
      const nextQty = Math.min(maxAllowed, Number(existing.packedQty || 0) + addQty);
      existing.packedQty = nextQty;
      if (row.requiresSerial && serialsForTargetQty.length > 0) {
        existing.serialNo = [...serialsForTargetQty];
      }
    } else {
      const nextQty = Math.min(maxAllowed, addQty);
      ghu.lines = [...ghu.lines, this.toStagedGhuLine(row, nextQty, serialsForTargetQty)];
    }
    row.selected = false;
  }

  onRemoveLineFromGhu(ghu: PackedGhuCard, row: StagedGhuLine, event?: Event): void {
    event?.stopPropagation();
    if (!this.canEditPack || ghu.readonly || row.alreadyPackedInBackend) return;

    ghu.lines = ghu.lines.filter(l => l.lineId !== row.lineId);
    this.syncSplitTablesFromAllLines();
  }

  // --- Serial Selection & Inspection Dialog ---

  openViewSerials(row: PackStnLineRow | StagedGhuLine, event?: Event, targetGhu?: PackedGhuCard): void {
    event?.stopPropagation();
    const lineId = 'lineId' in row ? row.lineId : row.id;
    const isStagedLine = 'lineId' in row && !!targetGhu;

    this.activeSerialRow = row;
    this.pendingPackAddContext = null;
    this.editingStagedSerialContext =
      isStagedLine && targetGhu && this.canEditPack && !targetGhu.readonly && !row.alreadyPackedInBackend
        ? { ghu: targetGhu, line: row }
        : null;
    this.serialDialogReadOnly = !this.editingStagedSerialContext;

    if (this.serialDialogReadOnly) {
      const displaySerials =
        'lineId' in row && row.serialNo.length > 0
          ? row.serialNo
          : this.getAvailableSerialsForPendingRow(row as PackStnLineRow);
      const fallbackSerials = displaySerials.length > 0 ? displaySerials : row.pickedSerials;
      this.availableSerialOptions = fallbackSerials.map(sn => ({
        serialNo: sn,
        usedInOtherGhu: false
      }));
      this.tempSelectedSerials = [...fallbackSerials];
    } else if (targetGhu) {
      const usedInOtherGhus = this.getSerialsUsedInOtherGhus(targetGhu.localId, lineId);
      this.availableSerialOptions = row.pickedSerials.map(sn => ({
        serialNo: sn,
        usedInOtherGhu: usedInOtherGhus.has(sn)
      }));
      this.tempSelectedSerials = 'lineId' in row ? [...row.serialNo] : [];
    }

    this.serialSearchText = '';
    this.serialDialogVisible = true;
    this.cdr.markForCheck();
  }

  private openSerialDialogForPackAdd(ghu: PackedGhuCard, row: PackStnLineRow, addQty: number): void {
    const existing = ghu.lines.find(l => l.lineId === row.id);
    const maxAllowed = this.getMaxPackableQtyForLineInGhu(ghu, row.id);
    const targetQty = Math.min(maxAllowed, (existing ? Number(existing.packedQty || 0) : 0) + addQty);

    const usedInOtherGhus = this.getSerialsUsedInOtherGhus(ghu.localId, row.id);
    this.activeSerialRow = row;
    this.pendingPackAddContext = { ghu, row, addQty, targetQty };
    this.editingStagedSerialContext = null;
    this.serialDialogReadOnly = false;
    this.availableSerialOptions = row.pickedSerials.map(sn => ({
      serialNo: sn,
      usedInOtherGhu: usedInOtherGhus.has(sn)
    }));
    this.tempSelectedSerials = existing ? [...existing.serialNo] : [];
    this.serialSearchText = '';
    this.serialDialogVisible = true;
    this.cdr.markForCheck();
  }

  isSerialTempSelected(serialNo: string): boolean {
    return this.tempSelectedSerials.includes(serialNo);
  }

  toggleSerialSelection(option: PackSerialOption): void {
    if (this.serialDialogReadOnly || option.usedInOtherGhu) return;

    if (this.tempSelectedSerials.includes(option.serialNo)) {
      this.tempSelectedSerials = this.tempSelectedSerials.filter(s => s !== option.serialNo);
    } else {
      if (this.tempSelectedSerials.length >= this.activeSerialRequiredQty) {
        this.utilityService.showWarn(
          this.t('errorMessages.serialLimitReached', 'Required serial count ({count}) already selected.', {
            count: this.activeSerialRequiredQty
          })
        );
        return;
      }
      this.tempSelectedSerials = [...this.tempSelectedSerials, option.serialNo];
    }
    this.cdr.markForCheck();
  }

  onSerialScanEnter(event: Event): void {
    event.preventDefault();
    if (this.serialDialogReadOnly) return;

    const term = this.serialSearchText.trim();
    if (!term) return;

    const match = this.availableSerialOptions.find(
      s => s.serialNo.toLowerCase() === term.toLowerCase() && !s.usedInOtherGhu
    );
    if (!match) {
      this.utilityService.showWarn(
        this.t('errorMessages.serialNotFoundInStnDetails', 'Serial number "{serial}" not found in STN details.', {
          serial: term
        })
      );
      return;
    }

    if (this.isSerialTempSelected(match.serialNo)) {
      this.utilityService.showWarn(
        this.t('errorMessages.serialAlreadySelected', 'Serial number "{serial}" is already selected.', {
          serial: match.serialNo
        })
      );
      this.serialSearchText = '';
      this.cdr.markForCheck();
      return;
    }

    if (this.tempSelectedSerials.length >= this.activeSerialRequiredQty) {
      this.utilityService.showWarn(
        this.t('errorMessages.serialLimitReached', 'Required serial count ({count}) already selected.', {
          count: this.activeSerialRequiredQty
        })
      );
      return;
    }

    this.tempSelectedSerials = [...this.tempSelectedSerials, match.serialNo];
    this.serialSearchText = '';
    this.cdr.markForCheck();
  }

  autoSelectSerials(): void {
    if (this.serialDialogReadOnly) return;
    const needed = this.activeSerialRequiredQty - this.tempSelectedSerials.length;
    if (needed <= 0) return;

    const candidates = this.filteredSerialOptions.filter(
      s => !s.usedInOtherGhu && !this.tempSelectedSerials.includes(s.serialNo)
    );
    const additions = candidates.slice(0, needed).map(s => s.serialNo);
    if (additions.length === 0) return;

    this.tempSelectedSerials = [...this.tempSelectedSerials, ...additions];
    this.cdr.markForCheck();
  }

  clearTempSelectedSerials(): void {
    if (this.serialDialogReadOnly) return;
    this.tempSelectedSerials = [];
    this.cdr.markForCheck();
  }

  confirmSelectedSerials(): void {
    if (this.serialDialogReadOnly) {
      this.closeSerialDialog();
      return;
    }

    const requiredQty = this.activeSerialRequiredQty;
    if (this.tempSelectedSerials.length !== requiredQty) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectExactSerialCount', 'Please select exactly {count} serial number(s).', {
          count: requiredQty
        })
      );
      return;
    }

    const chosenSerials = [...this.tempSelectedSerials];
    const packAdd = this.pendingPackAddContext;
    const stagedEdit = this.editingStagedSerialContext;

    this.closeSerialDialog();

    if (packAdd) {
      this.stageRowQtyIntoGhu(packAdd.ghu, packAdd.row, packAdd.addQty, chosenSerials);
    } else if (stagedEdit) {
      stagedEdit.line.serialNo = chosenSerials;
      this.packedGhus = [...this.packedGhus];
      this.cdr.markForCheck();
    }
  }

  closeSerialDialog(): void {
    this.serialDialogVisible = false;
    this.serialDialogReadOnly = false;
    this.activeSerialRow = null;
    this.pendingPackAddContext = null;
    this.editingStagedSerialContext = null;
    this.availableSerialOptions = [];
    this.tempSelectedSerials = [];
    this.serialSearchText = '';
    this.cdr.markForCheck();
  }

  // --- Confirm Pack & Submit Multi-GHU Payload ---

  private validatePackagesForSubmission(): PackedGhuCard[] | null {
    const packages = this.packedGhus.filter(g => !g.readonly);
    if (packages.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.addAtLeastOneGhu', 'Please create at least one GHU before confirming pack.')
      );
      return null;
    }

    for (const ghu of packages) {
      if (ghu.lines.length === 0) {
        this.utilityService.showWarn(
          this.t(
            'errorMessages.emptyGhuExists',
            'Every added GHU must contain at least one item. Please pack items into empty GHUs or remove them.'
          )
        );
        return null;
      }
      for (const line of ghu.lines) {
        const qtyError = this.getGhuLineQtyValidationError(ghu, line);
        if (qtyError) {
          this.utilityService.showWarn(qtyError);
          return null;
        }
        if (this.isGhuLineSerialMismatch(line)) {
          this.utilityService.showWarn(
            this.t(
              'errorMessages.packSerialCountMismatch',
              'Selected serial count must match Pack Qty ({count}) for {item}.',
              { count: Number(line.packedQty || 0), item: line.itemName }
            )
          );
          return null;
        }
      }
    }

    return packages;
  }

  onConfirmPack(): void {
    if (!this.stnDetails || !this.canEditPack) return;

    const packages = this.validatePackagesForSubmission();
    if (!packages) return;

    const totalLineCount = packages.reduce((sum, pkg) => sum + pkg.lines.length, 0);
    const confirmMessage =
      packages.length === 1
        ? this.t(
            'dialogs.confirmPackMessage',
            'Are you sure you want to confirm packing {count} line item(s) into this GHU?',
            { count: totalLineCount }
          )
        : this.t(
            'dialogs.confirmPackMultiGhuMessage',
            'Are you sure you want to confirm packing {count} line item(s) across {ghuCount} GHU(s)?',
            { count: totalLineCount, ghuCount: packages.length }
          );

    this.confirmationService.confirm({
      key: 'packStnConfirm',
      header: this.t('dialogs.confirmPackTitle', 'Confirm Pack'),
      message: confirmMessage,
      icon: 'pi pi-check-circle',
      accept: () => this.submitPackToApi(packages)
    });
  }

  private buildPackPayload(packages: PackedGhuCard[]): PackStnPayload {
    const pack: PackStnGhuPayload[] = packages.map(pkg => ({
      ghuId: pkg.ghuId,
      ...(pkg.isSerializedGhu && pkg.ghuSerialNo ? { ghuSerialNo: pkg.ghuSerialNo } : {}),
      ...(pkg.remarks ? { remarks: pkg.remarks } : {}),
      lines: pkg.lines.map(line => ({
        itemId: line.itemId,
        packedQty: Number(line.packedQty),
        ...(line.requiresSerial ? { serialNo: [...line.serialNo] } : {})
      }))
    }));
    return { pack };
  }

  private submitPackToApi(packages?: PackedGhuCard[]): void {
    if (!this.stnDetails) return;

    const packagesToSubmit = packages || this.validatePackagesForSubmission();
    if (!packagesToSubmit) return;

    const payload = this.buildPackPayload(packagesToSubmit);

    this.isSubmittingPack = true;
    this.cdr.markForCheck();

    this.stockService
      .packStockTransfer(this.stnDetails.id, payload)
      .pipe(
        finalize(() => {
          this.isSubmittingPack = false;
          this.cdr.markForCheck();
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (res: any) => {
          this.utilityService.showSuccess(
            res?.message || this.t('info.stnPackedSuccess', 'STN items packed into GHU(s) successfully.')
          );

          const updatedData = res?.data?.data || (res?.data?.id && Array.isArray(res?.data?.lines) ? res.data : null);
          if (updatedData) {
            this.applyStnDetailsResponse(updatedData, true);
            return;
          }

          const packedByLineId = new Map<string, number>();
          packagesToSubmit.forEach(pkg => {
            pkg.lines.forEach(line => {
              packedByLineId.set(
                line.lineId,
                (packedByLineId.get(line.lineId) || 0) + Number(line.packedQty || 0)
              );
            });
          });

          this.allLines.forEach(line => {
            const addedQty = packedByLineId.get(line.id) || 0;
            if (addedQty > 0) {
              line.packedQtyFromApi = Math.min(line.pickedQty, line.packedQtyFromApi + addedQty);
              line.stagedQty = 0;
              line.alreadyPackedInBackend = true;
              line.remainingQty = 0;
            }
          });

          const responseStatus = res?.data?.status?.codeValue;
          const allPacked =
            responseStatus === 'Packed' ||
            this.allLines.every(line => line.alreadyPackedInBackend || line.packedQtyFromApi > 0 || line.remainingQty === 0);

          if (allPacked) {
            this.isPackConfirmed = true;
            if (this.stnDetails) {
              this.stnDetails = { ...this.stnDetails, statusCode: responseStatus || 'Packed' };
            }
            this.ghuForm.disable({ emitEvent: false });
            this.packedGhus = packagesToSubmit.map(pkg => ({
              ...pkg,
              expanded: true,
              readonly: true,
              lines: pkg.lines.map(l => ({ ...l, alreadyPackedInBackend: true }))
            }));
            this.activeGhuLocalId = null;
            this.syncSplitTablesFromAllLines();
          } else {
            this.packedGhus = [];
            this.activeGhuLocalId = null;
            this.resetGhuForm();
            this.allLines.forEach(line => {
              line.stagedQty = 0;
              line.packedQty = line.packedQtyFromApi > 0 ? line.packedQtyFromApi : null;
            });
            this.syncSplitTablesFromAllLines();
          }
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          this.utilityService.showError(
            err?.error?.message ||
            err?.message ||
            this.t('errorMessages.failedToPackStn', 'Failed to pack STN line items.')
          );
        }
      });
  }

  onDispatch(): void {
    if (!this.canDispatch || !this.stnDetails) return;
    this.router.navigate(['/inventory/stock-transfer/dispatch-stn/form'], {
      state: {
        info: {
          master: 'stock transfer',
          initialValue: this.rawStnData || { id: this.stnDetails.id, stnNo: this.stnDetails.stnNo },
          returnUrl: this.returnUrl || '/inventory/stock-transfer/generate-stn',
          mode: 'dispatch'
        }
      }
    });
  }

  onResetStaged(): void {
    if (this.isViewOnly || !this.hasSearched || this.isPackConfirmed) return;
    this.searchStnDetails(true);
  }

  onBack(): void {
    this.router.navigateByUrl(this.returnUrl || '/inventory/stock-transfer/pack-stn');
  }
}
