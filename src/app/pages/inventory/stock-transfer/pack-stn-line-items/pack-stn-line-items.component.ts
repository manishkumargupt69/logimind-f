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

const STN_DETAIL_INCLUDE = {
  include: {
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
  returnUrl = '/inventory/stock-transfer/generate-stn';

  hasSearched = false;
  isSearching = false;
  isSubmittingPack = false;
  isPackConfirmed = false;
  layoutMode: 'side' | 'list' = 'side';

  allLines: PackStnLineRow[] = [];
  pendingLines: PackStnLineRow[] = [];
  filteredPendingLines: PackStnLineRow[] = [];
  selectedPendingLines: PackStnLineRow[] = [];
  stagedPackLines: PackStnLineRow[] = [];

  pendingColumns: SortableFilterColumn[] = [];
  stagedColumns: SortableFilterColumn[] = [];

  // Read-only serial inspection dialog
  serialDialogVisible = false;
  activeSerialRow: PackStnLineRow | null = null;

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
    return this.hasSearched && this.isStnPicked && !this.isPackConfirmed && !this.isSubmittingPack;
  }

  get isSelectedGhuSerialized(): boolean {
    return Boolean(
      this.selectedGhuOption?.ghuCode?.serialNumber === true ||
      this.selectedGhuOption?.serialNumber === true
    );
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

  get totalStagedPackQty(): number {
    return this.stagedPackLines.reduce((sum, row) => sum + (Number(row.packedQty) || 0), 0);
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

  get canConfirmPack(): boolean {
    if (!this.canEditPack || this.stagedPackLines.length === 0) {
      return false;
    }
    const ghuId = this.ghuForm?.get('ghuId')?.value;
    if (!ghuId) {
      return false;
    }
    if (this.isSelectedGhuSerialized) {
      const ghuSerialNo = String(this.ghuForm?.get('ghuSerialNo')?.value || '').trim();
      if (!ghuSerialNo) {
        return false;
      }
    }
    return this.stagedPackLines.every(line => !this.isStagedQtyInvalid(line));
  }

  get canDispatch(): boolean {
    return this.hasSearched && !!this.stnDetails && (this.isPackConfirmed || this.isStnPacked);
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

    this.stagedColumns = [
      {
        key: 'action',
        header: this.t('label.action', 'Action'),
        width: '64px',
        minWidth: '60px',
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
        width: '78px',
        minWidth: '72px',
        align: 'right',
        sortable: true,
        filterable: true
      },
      {
        key: 'packedQty',
        header: this.t('label.qtyToPack', 'Pack Qty'),
        width: '96px',
        minWidth: '86px',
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

  private clearLoadedState(): void {
    this.hasSearched = false;
    this.isPackConfirmed = false;
    this.stnDetails = null;
    this.rawStnData = null;
    this.allLines = [];
    this.pendingLines = [];
    this.filteredPendingLines = [];
    this.selectedPendingLines = [];
    this.stagedPackLines = [];
    this.serialDialogVisible = false;
    this.activeSerialRow = null;
    this.selectedGhuOption = null;
    this.ghuForm?.enable({ emitEvent: false });
    this.ghuForm?.reset({ ghuId: '', ghuSerialNo: '', remarks: '' }, { emitEvent: false });
    this.ghuForm?.get('ghuSerialNo')?.clearValidators();
    this.ghuForm?.get('ghuSerialNo')?.updateValueAndValidity({ emitEvent: false });
    this.packStnForm?.patchValue({ filterText: '' }, { emitEvent: false });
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
    this.syncSplitTablesFromAllLines();

    const ghuData = data['ghu'] || null;
    if (data['ghuId'] || ghuData?.id) {
      this.selectedGhuOption = {
        id: data['ghuId'] || ghuData?.id,
        nameCode: ghuData?.nameCode || ghuData?.name || data['ghuName'] || data['ghuId'],
        code: ghuData?.code || '',
        description: ghuData?.description || '',
        ghuCode: ghuData?.ghuCode
      };
      this.ghuForm.patchValue(
        {
          ghuId: this.selectedGhuOption.id,
          ghuSerialNo: data['ghuSerialNo'] || '',
          remarks: data['packRemarks'] || data['remarks'] || ''
        },
        { emitEvent: false }
      );
    } else {
      this.onGhuSelect(null);
      this.ghuForm.patchValue({ remarks: '' }, { emitEvent: false });
    }

    this.isPackConfirmed =
      statusCode === 'Packed' ||
      (this.allLines.length > 0 && this.pendingLines.length === 0 && this.stagedPackLines.length > 0);

    if (this.isPackConfirmed || statusCode !== 'Picked') {
      this.ghuForm.disable({ emitEvent: false });
    } else {
      this.ghuForm.enable({ emitEvent: false });
    }
    this.hasSearched = true;

    if (statusCode === 'Packed' && allLinesHavePackedQty && !suppressPackedToast) {
      this.utilityService.showInfo(
        this.t('info.allStnLineItemsPacked', 'All line items for this STN are already packed.')
      );
    } else if (statusCode !== 'Picked' && statusCode !== 'Packed') {
      this.utilityService.showWarn(
        this.t('errorMessages.onlyPickedStnCanBePacked', "Only STN with status 'Picked' can be packed.")
      );
    }
  }

  private syncSplitTablesFromAllLines(): void {
    this.allLines.forEach(line => {
      if (line.alreadyPackedInBackend || line.packedQtyFromApi > 0) {
        line.remainingQty = 0;
        line.packQtyInput = 0;
        line.selected = false;
        return;
      }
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
    if (this.isStnPacked) {
      this.stagedPackLines = this.allLines.filter(l => l.packedQtyFromApi > 0 || l.pickedQty > 0);
    } else {
      this.stagedPackLines = this.allLines.filter(l => l.stagedQty > 0);
    }

    this.applyPendingFilter(this.packStnForm?.get('filterText')?.value || '');
  }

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

  // --- Pack Qty Validation (Pending Left Table & Staged Right Table) ---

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

  onStagedQtyInput(event: Event, row: PackStnLineRow): void {
    const val = this.sanitizeIntegerInput(event);
    row.packedQty = val;
    if (val != null && val > 0 && val <= this.getMaxPackableQty(row)) {
      row.stagedQty = val;
      this.syncRemainingForRow(row);
    }
    this.cdr.markForCheck();
  }

  validateStagedQty(row: PackStnLineRow): void {
    const maxQty = this.getMaxPackableQty(row);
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
      row.stagedQty = maxQty;
      this.syncRemainingForRow(row);
      this.cdr.markForCheck();
      return;
    }
    row.stagedQty = qty;
    this.syncRemainingForRow(row);
  }

  isStagedQtyInvalid(row: PackStnLineRow): boolean {
    const maxQty = this.getMaxPackableQty(row);
    const qty = row?.packedQty != null ? Number(row.packedQty) : 0;
    return !Number.isFinite(qty) || qty <= 0 || qty > maxQty;
  }

  getStagedQtyValidationError(row: PackStnLineRow): string | null {
    const maxQty = this.getMaxPackableQty(row);
    const qty = row?.packedQty != null ? Number(row.packedQty) : 0;
    if (!Number.isFinite(qty) || qty <= 0) {
      return this.t('errorMessages.packQtyInvalid', 'Pack Qty must be greater than 0.');
    }
    if (qty > maxQty) {
      return this.t('errorMessages.packQtyExceedsRemaining', 'Pack Qty cannot exceed remaining Picked Qty.');
    }
    return null;
  }

  private getMaxPackableQty(row: PackStnLineRow): number {
    return Math.max(0, row.pickedQty - row.packedQtyFromApi);
  }

  private syncRemainingForRow(row: PackStnLineRow): void {
    row.remainingQty =
      row.alreadyPackedInBackend || row.packedQtyFromApi > 0
        ? 0
        : Math.max(0, row.pickedQty - row.packedQtyFromApi - row.stagedQty);
    row.packQtyInput = row.remainingQty > 0 ? row.remainingQty : 0;
    this.pendingLines = this.allLines.filter(
      l => !l.alreadyPackedInBackend && l.packedQtyFromApi <= 0 && l.remainingQty > 0
    );
    this.applyPendingFilter(this.packStnForm?.get('filterText')?.value || '');
  }

  // --- Stage / Unstage Rows Between Left & Right Tables ---

  onPackSingleRow(row: PackStnLineRow, event?: Event): void {
    event?.stopPropagation();
    if (!this.canEditPack) {
      this.utilityService.showWarn(
        this.t('errorMessages.onlyPickedStnCanBePacked', "Only STN with status 'Picked' can be packed.")
      );
      return;
    }

    const qtyError = this.getPendingQtyValidationError(row);
    if (qtyError) {
      this.utilityService.showWarn(qtyError);
      return;
    }

    this.stageRowQty(row, Number(row.packQtyInput));
  }

  onPackSelected(): void {
    if (!this.canEditPack || this.selectedPendingLines.length === 0) return;

    const invalidRow = this.selectedPendingLines.find(r => !!this.getPendingQtyValidationError(r));
    if (invalidRow) {
      this.utilityService.showWarn(this.getPendingQtyValidationError(invalidRow)!);
      return;
    }

    this.selectedPendingLines.forEach(row => {
      this.applyRowStageQty(row, Number(row.packQtyInput));
    });
    this.selectedPendingLines = [];
    this.syncSplitTablesFromAllLines();
  }

  onPackAllReady(): void {
    if (!this.canEditPack || this.pendingLines.length === 0) return;

    const invalidRow = this.pendingLines.find(r => !!this.getPendingQtyValidationError(r));
    if (invalidRow) {
      this.utilityService.showWarn(this.getPendingQtyValidationError(invalidRow)!);
      return;
    }

    this.pendingLines.forEach(row => {
      this.applyRowStageQty(row, Number(row.packQtyInput));
    });
    this.selectedPendingLines = [];
    this.syncSplitTablesFromAllLines();
  }

  private stageRowQty(row: PackStnLineRow, qty: number): void {
    this.applyRowStageQty(row, qty);
    this.syncSplitTablesFromAllLines();
  }

  private applyRowStageQty(row: PackStnLineRow, qty: number): void {
    const newStaged = Math.min(this.getMaxPackableQty(row), row.stagedQty + qty);
    row.stagedQty = newStaged;
    row.packedQty = newStaged;
    row.selected = false;
  }

  onUnpackRow(row: PackStnLineRow, event?: Event): void {
    event?.stopPropagation();
    if (!this.canEditPack || row.alreadyPackedInBackend) return;

    row.stagedQty = 0;
    row.packedQty = null;
    row.selected = false;
    this.syncSplitTablesFromAllLines();
  }

  openViewSerials(row: PackStnLineRow, event?: Event): void {
    event?.stopPropagation();
    this.activeSerialRow = row;
    this.serialDialogVisible = true;
    this.cdr.markForCheck();
  }

  closeSerialDialog(): void {
    this.serialDialogVisible = false;
    this.activeSerialRow = null;
    this.cdr.markForCheck();
  }

  // --- Confirm Pack (Exact CURL Payload) & Navigate to Dispatch ---

  onConfirmPack(): void {
    if (!this.stnDetails || !this.canEditPack) return;

    Object.keys(this.ghuForm.controls).forEach(key => this.ghuForm.get(key)?.markAsTouched());

    const ghuId = this.ghuForm.get('ghuId')?.value;
    if (!ghuId) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectGhuFirst', 'Please select a GHU before saving.')
      );
      return;
    }

    if (this.isSelectedGhuSerialized) {
      const ghuSerialNo = String(this.ghuForm.get('ghuSerialNo')?.value || '').trim();
      if (!ghuSerialNo) {
        this.utilityService.showWarn(
          this.t('errorMessages.ghuSerialNoRequired', 'GHU Serial No is required for a serialized GHU.')
        );
        return;
      }
    }

    if (this.stagedPackLines.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.addLinesToPackFirst', 'Please move at least one picked item to pack into the GHU.')
      );
      return;
    }

    for (const line of this.stagedPackLines) {
      const qtyError = this.getStagedQtyValidationError(line);
      if (qtyError) {
        this.utilityService.showWarn(qtyError);
        return;
      }
    }

    this.confirmationService.confirm({
      key: 'packStnConfirm',
      header: this.t('dialogs.confirmPackTitle', 'Confirm Pack'),
      message: this.t(
        'dialogs.confirmPackMessage',
        'Are you sure you want to confirm packing {count} line item(s) into this GHU?',
        { count: this.stagedPackLines.length }
      ),
      icon: 'pi pi-check-circle',
      accept: () => this.submitPackToApi()
    });
  }

  private submitPackToApi(): void {
    if (!this.stnDetails) return;

    const ghuId = this.ghuForm.get('ghuId')?.value;
    const ghuSerialNo = String(this.ghuForm.get('ghuSerialNo')?.value || '').trim();
    const remarks = String(this.ghuForm.get('remarks')?.value || '').trim();

    const payload: PackStnPayload = {
      ghuId,
      ...(this.isSelectedGhuSerialized && ghuSerialNo ? { ghuSerialNo } : {}),
      ...(remarks ? { remarks } : {}),
      lines: this.stagedPackLines.map(line => ({
        id: line.id,
        packedQty: Number(line.packedQty)
      }))
    };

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

          const packedById = new Map<string, number>();
          payload.lines.forEach(item => packedById.set(item.id, item.packedQty));

          this.allLines.forEach(line => {
            const addedQty = packedById.get(line.id) || 0;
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
            this.allLines.forEach(line => {
              line.alreadyPackedInBackend = true;
              line.packedQty = line.packedQtyFromApi;
            });
            this.syncSplitTablesFromAllLines();
          } else {
            this.onGhuSelect(null);
            this.ghuForm.patchValue({ remarks: '' }, { emitEvent: false });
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
    if (!this.hasSearched || this.isPackConfirmed) return;
    this.searchStnDetails(true);
  }
}
