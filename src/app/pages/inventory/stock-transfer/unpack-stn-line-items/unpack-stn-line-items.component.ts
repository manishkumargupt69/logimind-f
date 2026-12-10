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
  StnDetailsApiResponse,
  StockTransferService,
  UnpackStnPayload
} from '../stock-transfer.service';

export interface UnpackStnDropdownOption {
  id: string;
  stnNo: string;
}

export interface UnpackGhuDropdownOptionData {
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

export interface UnpackStnHeaderDetails {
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

export interface UnpackStnLineRow {
  id: string;
  istnId: string;
  srNo: number;
  itemId: string;
  itemName: string;
  itemSubGroupName: string;
  uom: string;
  stockStatusName: string;
  inventoryStatusName: string;
  packedQty: number;
  unpackedQtyFromApi: number;
  stagedQty: number;
  remainingQty: number;
  unpackQtyInput: number | null;
  unpackedQty: number | null;
  requiresSerial: boolean;
  packedSerials: string[];
  alreadyUnpackedInBackend: boolean;
  selected?: boolean;
}

export interface UnpackGhuLineItem {
  packDetailId: string;
  lineId: string;
  itemId: string;
  itemName: string;
  itemSubGroupName: string;
  uom: string;
  stockStatusName: string;
  packedQty: number;
  unpackedQtyFromApi: number;
  stagedQty: number;
  remainingQty: number;
  unpackQtyInput: number | null;
  requiresSerial: boolean;
  packedSerials: string[];
  alreadyUnpackedInBackend: boolean;
  selected?: boolean;
}

export interface UnpackSourceGhuCard {
  localId: string;
  ghuId: string;
  ghuCode: string;
  ghuName: string;
  ghuLabel: string;
  ghuSerialNo: string;
  remarks: string;
  packDate: string | null;
  packedBy: string;
  expanded: boolean;
  lines: UnpackGhuLineItem[];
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
  selector: 'app-unpack-stn-line-items',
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
  templateUrl: './unpack-stn-line-items.component.html',
  styleUrl: './unpack-stn-line-items.component.scss'
})
export class UnpackStnLineItemsComponent implements OnInit, OnDestroy {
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

  unpackStnForm!: FormGroup;
  ghuForm!: FormGroup;

  selectedStnOption: UnpackStnDropdownOption | null = null;
  selectedGhuOption: UnpackGhuDropdownOptionData | null = null;
  stnDetails: UnpackStnHeaderDetails | null = null;
  rawStnData: Record<string, any> | null = null;
  returnUrl = '/inventory/stock-transfer/unpack-stn';
  isViewOnly = false;
  hasPrefilledGhu = false;

  hasSearched = false;
  isSearching = false;
  isSubmittingUnpack = false;
  isUnpackConfirmed = false;
  layoutMode: 'side' | 'list' = 'side';

  allLines: UnpackStnLineRow[] = [];
  packedLines: UnpackStnLineRow[] = [];
  filteredPackedLines: UnpackStnLineRow[] = [];
  selectedPackedLines: UnpackStnLineRow[] = [];
  stagedUnpackLines: UnpackStnLineRow[] = [];

  packedGhus: UnpackSourceGhuCard[] = [];
  filteredPackedGhus: UnpackSourceGhuCard[] = [];
  activeUnpackGhuLocalId: string | null = null;
  private ghuSeq = 0;

  packedColumns: SortableFilterColumn[] = [];
  stagedColumns: SortableFilterColumn[] = [];

  // Read-only serial inspection dialog
  serialDialogVisible = false;
  activeSerialRow: { itemName: string; itemSubGroupName: string; packedSerials: string[] } | null = null;

  get isStnUnpacked(): boolean {
    return this.stnDetails?.statusCode === 'Unpacked';
  }

  get isStnDispatched(): boolean {
    return this.stnDetails?.statusCode === 'Dispatched' || this.stnDetails?.statusCode === 'Partially Received';
  }

  get showStnDetailsFields(): boolean {
    return Boolean(this.unpackStnForm?.get('stnId')?.value) && this.hasSearched && !!this.stnDetails;
  }

  get canEditUnpack(): boolean {
    return (
      !this.isViewOnly &&
      this.hasSearched &&
      !!this.stnDetails &&
      !this.isStnUnpacked &&
      !this.isUnpackConfirmed &&
      !this.isSubmittingUnpack
    );
  }

  get isSelectedGhuSerialized(): boolean {
    return Boolean(
      this.selectedGhuOption?.ghuCode?.serialNumber === true ||
      this.selectedGhuOption?.serialNumber === true ||
      String(this.ghuForm?.get('ghuSerialNo')?.value || '').trim().length > 0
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

  get totalPackedQty(): number {
    return this.allLines.reduce((sum, row) => sum + (Number(row.packedQty) || 0), 0);
  }

  get totalRemainingQty(): number {
    return this.packedLines.reduce((sum, row) => sum + (Number(row.remainingQty) || 0), 0);
  }

  get totalStagedUnpackQty(): number {
    return this.stagedUnpackLines.reduce((sum, row) => sum + (Number(row.unpackedQty) || 0), 0);
  }

  get totalAlreadyUnpackedQty(): number {
    return this.allLines.reduce((sum, row) => sum + (Number(row.unpackedQtyFromApi) || 0), 0);
  }

  get isAllPackedSelected(): boolean {
    return (
      this.filteredPackedLines.length > 0 &&
      this.selectedPackedLines.length === this.filteredPackedLines.length
    );
  }

  get hasPackDetailsGhus(): boolean {
    return this.packedGhus.length > 0;
  }

  get activeUnpackGhu(): UnpackSourceGhuCard | null {
    if (!this.activeUnpackGhuLocalId) return null;
    return this.packedGhus.find(g => g.localId === this.activeUnpackGhuLocalId) || null;
  }

  get activeUnpackGhuLabel(): string {
    return this.activeUnpackGhu?.ghuLabel || '';
  }

  get allGhusExpanded(): boolean {
    return this.filteredPackedGhus.length > 0 && this.filteredPackedGhus.every(g => g.expanded);
  }

  get totalGhuRemainingQty(): number {
    return this.packedGhus.reduce((sum, ghu) => sum + this.getGhuRemainingQty(ghu), 0);
  }

  get canConfirmUnpack(): boolean {
    if (!this.canEditUnpack || this.stagedUnpackLines.length === 0) {
      return false;
    }
    return this.stagedUnpackLines.every(line => !this.isStagedQtyInvalid(line));
  }

  get canReceive(): boolean {
    return (
      !this.isViewOnly &&
      this.hasSearched &&
      !!this.stnDetails &&
      (this.isUnpackConfirmed || this.isStnUnpacked || this.isStnDispatched)
    );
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
    this.unpackStnForm = this.fb.group({
      stnId: ['', Validators.required],
      filterText: ['']
    });

    this.ghuForm = this.fb.group({
      ghuId: [''],
      ghuSerialNo: [''],
      remarks: ['']
    });

    this.unpackStnForm
      .get('filterText')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((text: string) => {
        this.applyPackedFilter(text || '');
      });
  }

  private initColumns(): void {
    this.packedColumns = [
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
        width: '86px',
        minWidth: '80px',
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
        key: 'packedQty',
        header: this.t('label.packedQtyShort', 'Packed'),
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
        key: 'unpackQtyInput',
        header: this.t('label.qtyToUnpack', 'Unpack Qty'),
        width: '96px',
        minWidth: '88px',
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
        key: 'packedQty',
        header: this.t('label.packedQtyShort', 'Packed'),
        width: '78px',
        minWidth: '72px',
        align: 'right',
        sortable: true,
        filterable: true
      },
      {
        key: 'unpackedQty',
        header: this.t('label.qtyToUnpack', 'Unpack Qty'),
        width: '96px',
        minWidth: '88px',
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
      this.unpackStnForm.get('stnId')?.disable({ emitEvent: false });
      this.ghuForm.disable({ emitEvent: false });
    }

    const queryId = this.route.snapshot.queryParamMap.get('id');
    const stnId = info?.stnId || info?.initialValue?.id || queryId || '';

    if (stnId) {
      const initialObj = info?.initialValue;
      this.selectedStnOption = {
        id: stnId,
        stnNo: initialObj?.stnNo || info?.stnNo || stnId
      };
      this.unpackStnForm.patchValue({ stnId }, { emitEvent: false });
      this.syncStnQueryParam(stnId);
      this.searchStnDetails(true);
    }

    this.route.queryParamMap.pipe(skip(1), takeUntil(this.destroy$)).subscribe(params => {
      const nextViewOnly = params.get('viewOnly') === 'true';
      if (nextViewOnly !== this.isViewOnly) {
        this.isViewOnly = nextViewOnly;
        if (this.isViewOnly) {
          this.unpackStnForm.get('stnId')?.disable({ emitEvent: false });
          this.ghuForm.disable({ emitEvent: false });
        } else {
          this.unpackStnForm.get('stnId')?.enable({ emitEvent: false });
        }
      }

      const nextId = params.get('id') || '';
      const currentFormId = this.unpackStnForm.get('stnId')?.value || '';
      if (nextId === currentFormId) return;

      if (nextId) {
        this.selectedStnOption = { id: nextId, stnNo: nextId };
        this.unpackStnForm.patchValue({ stnId: nextId }, { emitEvent: false });
        this.searchStnDetails(true);
      } else {
        this.selectedStnOption = null;
        this.unpackStnForm.patchValue({ stnId: '' }, { emitEvent: false });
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

  onStnSelect(option: UnpackStnDropdownOption | null): void {
    this.selectedStnOption = option || null;
    this.clearLoadedState();
    this.syncStnQueryParam(option?.id || null);
    this.cdr.markForCheck();
  }

  onGhuSelect(option: UnpackGhuDropdownOptionData | null): void {
    this.selectedGhuOption = option || null;
    this.cdr.markForCheck();
  }

  private clearLoadedState(): void {
    this.hasSearched = false;
    this.isUnpackConfirmed = false;
    this.hasPrefilledGhu = false;
    this.stnDetails = null;
    this.rawStnData = null;
    this.allLines = [];
    this.packedLines = [];
    this.filteredPackedLines = [];
    this.selectedPackedLines = [];
    this.stagedUnpackLines = [];
    this.packedGhus = [];
    this.filteredPackedGhus = [];
    this.activeUnpackGhuLocalId = null;
    this.ghuSeq = 0;
    this.serialDialogVisible = false;
    this.activeSerialRow = null;
    this.selectedGhuOption = null;
    this.ghuForm?.enable({ emitEvent: false });
    this.ghuForm?.reset({ ghuId: '', ghuSerialNo: '', remarks: '' }, { emitEvent: false });
    this.unpackStnForm?.patchValue({ filterText: '' }, { emitEvent: false });
  }

  searchStnDetails(silent = false): void {
    const stnId = this.unpackStnForm.get('stnId')?.value;
    if (!stnId) {
      this.unpackStnForm.get('stnId')?.markAsTouched();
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

  private applyStnDetailsResponse(data: Record<string, any>, suppressUnpackedToast = false): void {
    const rawStatusCode = data['status']?.codeValue || '';
    const stnNo = data['stnNo'] || data['id'];

    this.rawStnData = data;
    this.selectedStnOption = { id: data['id'], stnNo };
    this.syncStnQueryParam(data['id']);

    const txnEntries = this.extractPackOrDispatchTransactionEntries(data);
    const usedSerials = new Set<string>();
    const rawLines: any[] = Array.isArray(data['lines']) ? data['lines'] : [];

    this.allLines = rawLines
      .filter((line: any) => {
        return (
          Number(line?.packedQty ?? 0) > 0 ||
          Number(line?.unpackedQty ?? 0) > 0 ||
          Number(line?.dispatchedQty ?? 0) > 0 ||
          Number(line?.pickedQty ?? 0) > 0 ||
          Number(line?.requestedQty ?? 0) > 0
        );
      })
      .map((line: any, index: number) => {
        const rawPacked = Number(line?.packedQty ?? 0);
        const fallbackQty =
          Number(line?.dispatchedQty ?? 0) > 0
            ? Number(line.dispatchedQty)
            : (Number(line?.pickedQty ?? 0) > 0 ? Number(line.pickedQty) : Number(line?.requestedQty ?? 0));
        const packedQty = Number.isFinite(rawPacked) && rawPacked > 0 ? rawPacked : fallbackQty;

        const rawUnpacked = Number(line?.unpackedQty ?? 0);
        const normalizedUnpackedQty = Number.isFinite(rawUnpacked) && rawUnpacked > 0 ? rawUnpacked : 0;
        const hasLineUnpackedQty = normalizedUnpackedQty > 0;
        const unpackedFromApi =
          rawStatusCode === 'Unpacked'
            ? (hasLineUnpackedQty ? normalizedUnpackedQty : packedQty)
            : normalizedUnpackedQty;

        const alreadyUnpackedInBackend =
          rawStatusCode === 'Unpacked' || (packedQty > 0 && unpackedFromApi >= packedQty);
        const remainingQty = alreadyUnpackedInBackend ? 0 : Math.max(0, packedQty - unpackedFromApi);
        const packedSerials = this.extractLineSerials(line, data, txnEntries, packedQty, usedSerials);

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
          packedQty,
          unpackedQtyFromApi: unpackedFromApi,
          stagedQty: 0,
          remainingQty,
          unpackQtyInput: remainingQty > 0 ? remainingQty : 0,
          unpackedQty: unpackedFromApi > 0 ? unpackedFromApi : null,
          requiresSerial: Boolean(line?.item?.serialNumber === true),
          packedSerials,
          alreadyUnpackedInBackend,
          selected: false
        };
      });

    const allLinesUnpacked =
      this.allLines.length > 0 &&
      this.allLines.every(line => line.packedQty > 0 && line.unpackedQtyFromApi >= line.packedQty);
    const statusCode = allLinesUnpacked && rawStatusCode !== 'Unpacked' ? 'Unpacked' : rawStatusCode;

    if (statusCode === 'Unpacked') {
      this.allLines.forEach(line => {
        if (line.unpackedQtyFromApi <= 0) {
          line.unpackedQtyFromApi = line.packedQty;
          line.unpackedQty = line.packedQty;
        }
        line.remainingQty = 0;
        line.unpackQtyInput = 0;
        line.alreadyUnpackedInBackend = true;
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

    this.selectedPackedLines = [];
    this.packedGhus = [];
    this.filteredPackedGhus = [];
    this.activeUnpackGhuLocalId = null;
    this.ghuSeq = 0;

    const rawPackDetails: any[] = Array.isArray(data['packDetails']) ? data['packDetails'] : [];
    if (rawPackDetails.length > 0) {
      this.buildPackedGhusFromPackDetails(rawPackDetails, statusCode);
    }

    this.syncSplitTablesFromAllLines();

    const ghuData = data['ghu'] || null;
    const firstPackDetail = rawPackDetails[0] || null;
    const preferredGhuCard =
      this.packedGhus.find(g => this.getGhuRemainingQty(g) > 0) || this.packedGhus[0] || null;

    if (preferredGhuCard) {
      this.activeUnpackGhuLocalId = preferredGhuCard.localId;
      this.applyGhuCardToForm(preferredGhuCard, data['unpackRemarks']);
    } else if (data['ghuId'] || ghuData?.id || firstPackDetail?.ghuId) {
      this.hasPrefilledGhu = true;
      this.selectedGhuOption = {
        id: data['ghuId'] || ghuData?.id || firstPackDetail?.ghuId,
        nameCode:
          ghuData?.nameCode ||
          ghuData?.name ||
          data['ghuName'] ||
          firstPackDetail?.ghuName ||
          firstPackDetail?.ghuCode ||
          data['ghuId'] ||
          firstPackDetail?.ghuId,
        code: ghuData?.code || firstPackDetail?.ghuCode || '',
        description: ghuData?.description || '',
        ghuCode: ghuData?.ghuCode,
        serialNumber: Boolean(
          ghuData?.ghuCode?.serialNumber || ghuData?.serialNumber || firstPackDetail?.ghuSerialNo
        )
      };
      this.ghuForm.patchValue(
        {
          ghuId: this.selectedGhuOption.id,
          ghuSerialNo: data['ghuSerialNo'] || firstPackDetail?.ghuSerialNo || '',
          remarks: data['unpackRemarks'] || firstPackDetail?.remarks || ''
        },
        { emitEvent: false }
      );
    } else {
      this.hasPrefilledGhu = false;
      this.selectedGhuOption = null;
      this.ghuForm.patchValue(
        {
          ghuId: '',
          ghuSerialNo: data['ghuSerialNo'] || '',
          remarks: data['unpackRemarks'] || ''
        },
        { emitEvent: false }
      );
    }

    this.isUnpackConfirmed =
      statusCode === 'Unpacked' ||
      (this.allLines.length > 0 && this.packedLines.length === 0 && this.stagedUnpackLines.length > 0);

    if (this.isViewOnly || !this.canEditUnpack) {
      this.ghuForm.disable({ emitEvent: false });
    } else {
      this.ghuForm.enable({ emitEvent: false });
      if (this.hasPrefilledGhu) {
        this.ghuForm.get('ghuId')?.disable({ emitEvent: false });
        this.ghuForm.get('ghuSerialNo')?.disable({ emitEvent: false });
      }
    }
    this.hasSearched = true;

    if (!this.isViewOnly && statusCode === 'Unpacked' && allLinesUnpacked && !suppressUnpackedToast) {
      this.utilityService.showInfo(
        this.t('info.allStnLineItemsUnpacked', 'All line items for this STN are already unpacked.')
      );
    }
  }

  private buildPackedGhusFromPackDetails(rawPackDetails: any[], statusCode: string): void {
    const lineById = new Map(this.allLines.map(l => [l.id, l]));
    const lineByItemId = new Map(this.allLines.map(l => [l.itemId, l]));
    const remainingUnpackedToAllocate = new Map<string, number>();
    this.allLines.forEach(l => {
      if (l.unpackedQtyFromApi > 0) {
        remainingUnpackedToAllocate.set(l.id, l.unpackedQtyFromApi);
      }
    });

    const ghuMap = new Map<string, UnpackSourceGhuCard>();
    rawPackDetails.forEach((pd: any, index: number) => {
      const ghuId = pd?.ghuId || '';
      const ghuCode = pd?.ghuCode || '';
      const ghuName = pd?.ghuName || '';
      const ghuSerialNo = String(pd?.ghuSerialNo || '').trim();
      const groupKey = `${ghuId}::${ghuSerialNo.toLowerCase()}`;
      const matchedLine =
        lineById.get(pd?.internalStockLineId || '') ||
        lineByItemId.get(pd?.itemId || '');

      const packedQty = Number(pd?.packedQty ?? matchedLine?.packedQty ?? 0);
      const lineKey = matchedLine?.id || pd?.internalStockLineId || '';
      const unallocated = remainingUnpackedToAllocate.get(lineKey) || 0;
      const allocatedUnpacked =
        statusCode === 'Unpacked' || matchedLine?.alreadyUnpackedInBackend
          ? packedQty
          : Math.min(packedQty, unallocated);
      if (unallocated > 0 && lineKey) {
        remainingUnpackedToAllocate.set(lineKey, Math.max(0, unallocated - allocatedUnpacked));
      }

      const alreadyUnpackedInBackend =
        statusCode === 'Unpacked' ||
        Boolean(matchedLine?.alreadyUnpackedInBackend) ||
        (packedQty > 0 && allocatedUnpacked >= packedQty);
      const remainingQty = alreadyUnpackedInBackend ? 0 : Math.max(0, packedQty - allocatedUnpacked);

      const rawSerialInput = Array.isArray(pd?.serialNo)
        ? pd.serialNo
        : (typeof pd?.serialNo === 'string' && pd.serialNo.trim()
            ? pd.serialNo.split(',').map((s: string) => s.trim())
            : []);
      const detailSerials = this.extractSerialStrings(rawSerialInput);
      const packedSerials =
        detailSerials.length > 0 ? detailSerials : [...(matchedLine?.packedSerials || [])];

      const ghuLineItem: UnpackGhuLineItem = {
        packDetailId: pd?.id || `pd-${index}`,
        lineId: matchedLine?.id || pd?.internalStockLineId || pd?.id || `line-${index}`,
        itemId: matchedLine?.itemId || pd?.itemId || '',
        itemName: matchedLine?.itemName || pd?.itemName || pd?.itemId || '',
        itemSubGroupName: matchedLine?.itemSubGroupName || '',
        uom: matchedLine?.uom || '',
        stockStatusName: matchedLine?.stockStatusName || '',
        packedQty,
        unpackedQtyFromApi: allocatedUnpacked,
        stagedQty: 0,
        remainingQty,
        unpackQtyInput: remainingQty > 0 ? remainingQty : 0,
        requiresSerial: Boolean(matchedLine?.requiresSerial || packedSerials.length > 0),
        packedSerials,
        alreadyUnpackedInBackend,
        selected: false
      };

      let card = ghuMap.get(groupKey);
      if (!card) {
        card = {
          localId: `unpack-ghu-${++this.ghuSeq}`,
          ghuId,
          ghuCode,
          ghuName,
          ghuLabel: ghuName || ghuCode || ghuId || this.t('label.packedItemsInGhuTitle', 'Packed Items'),
          ghuSerialNo,
          remarks: pd?.remarks || '',
          packDate: pd?.packDate || null,
          packedBy: pd?.packedBy || '',
          expanded: true,
          lines: []
        };
        ghuMap.set(groupKey, card);
      } else if (!card.remarks && pd?.remarks) {
        card.remarks = pd.remarks;
      }

      card.lines = [...card.lines, ghuLineItem];
    });

    this.packedGhus = Array.from(ghuMap.values());
    this.filteredPackedGhus = [...this.packedGhus];
  }

  private applyGhuCardToForm(card: UnpackSourceGhuCard, overrideRemarks?: string): void {
    if (card.ghuId) {
      this.hasPrefilledGhu = true;
      this.selectedGhuOption = {
        id: card.ghuId,
        nameCode: card.ghuLabel,
        code: card.ghuCode,
        serialNumber: Boolean(card.ghuSerialNo)
      };
    } else {
      this.hasPrefilledGhu = false;
      this.selectedGhuOption = null;
    }

    this.ghuForm.patchValue(
      {
        ghuId: card.ghuId || '',
        ghuSerialNo: card.ghuSerialNo || '',
        remarks: overrideRemarks ?? card.remarks ?? ''
      },
      { emitEvent: false }
    );
  }

  private syncSplitTablesFromAllLines(): void {
    this.allLines.forEach(line => {
      if (line.alreadyUnpackedInBackend || (line.packedQty > 0 && line.unpackedQtyFromApi >= line.packedQty)) {
        line.remainingQty = 0;
        line.unpackQtyInput = 0;
        line.selected = false;
        return;
      }
      line.remainingQty = Math.max(0, line.packedQty - line.unpackedQtyFromApi - line.stagedQty);
      if (line.remainingQty === 0) {
        line.unpackQtyInput = 0;
        line.selected = false;
      } else if (
        line.unpackQtyInput == null ||
        line.unpackQtyInput <= 0 ||
        line.unpackQtyInput > line.remainingQty
      ) {
        line.unpackQtyInput = line.remainingQty;
      }
    });

    this.packedLines = this.allLines.filter(
      l => !l.alreadyUnpackedInBackend && l.remainingQty > 0
    );
    if (this.isStnUnpacked) {
      this.stagedUnpackLines = this.allLines.filter(l => l.unpackedQtyFromApi > 0 || l.packedQty > 0);
    } else {
      this.stagedUnpackLines = this.allLines.filter(l => l.stagedQty > 0);
    }

    this.applyPackedFilter(this.unpackStnForm?.get('filterText')?.value || '');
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

  private extractPackOrDispatchTransactionEntries(data: Record<string, any>): any[] {
    const transactions = Array.isArray(data['InventoryTransaction']) ? data['InventoryTransaction'] : [];
    const packEntries: any[] = [];
    const dispatchEntries: any[] = [];
    const pickEntries: any[] = [];
    transactions.forEach((tx: any) => {
      if (!Array.isArray(tx?.inventoryTransactionSerial)) return;
      const docType = String(tx?.docType || '').trim().toUpperCase();
      if (docType === 'ISTN-PACK' || docType.includes('PACK')) {
        packEntries.push(...tx.inventoryTransactionSerial);
      } else if (docType === 'ISTN-DISPATCH' || docType.includes('DISPATCH')) {
        dispatchEntries.push(...tx.inventoryTransactionSerial);
      } else if (docType === 'ISTN-PICK' || docType.includes('PICK')) {
        pickEntries.push(...tx.inventoryTransactionSerial);
      }
    });
    if (packEntries.length > 0) return packEntries;
    if (dispatchEntries.length > 0) return dispatchEntries;
    return pickEntries;
  }

  private extractLineSerials(
    line: any,
    parentData: Record<string, any>,
    txnEntries: any[],
    packedQty: number,
    usedSerials: Set<string>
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

    const txnSerials = this.extractSerialStrings(txnEntries);
    if (txnSerials.length > 0) {
      const matchedTxnEntries = txnEntries.filter((s: any) =>
        (s?.internalStockLineId && s.internalStockLineId === line?.id) ||
        (s?.itemId && s.itemId === line?.itemId)
      );
      const taggedTxnSerials = this.extractSerialStrings(matchedTxnEntries).filter(
        sn => !usedSerials.has(sn)
      );
      if (taggedTxnSerials.length > 0) {
        const chosen = packedQty > 0 ? taggedTxnSerials.slice(0, packedQty) : taggedTxnSerials;
        chosen.forEach(sn => usedSerials.add(sn));
        return chosen;
      }

      if (direct.length > 0) {
        const directSet = new Set(direct);
        const intersected = txnSerials.filter(
          sn => directSet.has(sn) && !usedSerials.has(sn)
        );
        if (intersected.length > 0) {
          const chosen = packedQty > 0 ? intersected.slice(0, packedQty) : intersected;
          chosen.forEach(sn => usedSerials.add(sn));
          return chosen;
        }
      }

      const remainingTxnSerials = txnSerials.filter(sn => !usedSerials.has(sn));
      const chosen = packedQty > 0 ? remainingTxnSerials.slice(0, packedQty) : remainingTxnSerials;
      chosen.forEach(sn => usedSerials.add(sn));
      return chosen;
    }

    return direct;
  }

  // --- Filtering & Selection ---

  private applyPackedFilter(text: string): void {
    const term = text.trim().toLowerCase();
    if (!term) {
      this.filteredPackedLines = [...this.packedLines];
      this.filteredPackedGhus = [...this.packedGhus];
    } else {
      this.filteredPackedLines = this.packedLines.filter(row =>
        (row.itemName || '').toLowerCase().includes(term) ||
        (row.itemSubGroupName || '').toLowerCase().includes(term) ||
        (row.uom || '').toLowerCase().includes(term) ||
        (row.stockStatusName || '').toLowerCase().includes(term)
      );

      this.filteredPackedGhus = this.packedGhus
        .map(ghu => {
          const ghuMatches =
            (ghu.ghuLabel || '').toLowerCase().includes(term) ||
            (ghu.ghuCode || '').toLowerCase().includes(term) ||
            (ghu.ghuSerialNo || '').toLowerCase().includes(term) ||
            (ghu.remarks || '').toLowerCase().includes(term);

          if (ghuMatches) {
            return ghu;
          }

          const matchingLines = ghu.lines.filter(line =>
            (line.itemName || '').toLowerCase().includes(term) ||
            (line.itemSubGroupName || '').toLowerCase().includes(term) ||
            (line.uom || '').toLowerCase().includes(term) ||
            (line.stockStatusName || '').toLowerCase().includes(term)
          );
          return matchingLines.length > 0 ? { ...ghu, lines: matchingLines } : null;
        })
        .filter((g): g is UnpackSourceGhuCard => g !== null);
    }
    const visibleIds = new Set(this.filteredPackedLines.map(r => r.id));
    this.selectedPackedLines = this.selectedPackedLines.filter(r => visibleIds.has(r.id));
    this.cdr.markForCheck();
  }

  getGhuRemainingQty(ghu: UnpackSourceGhuCard): number {
    return ghu.lines.reduce((sum, l) => sum + (Number(l.remainingQty) || 0), 0);
  }

  getGhuPackedQty(ghu: UnpackSourceGhuCard): number {
    return ghu.lines.reduce((sum, l) => sum + (Number(l.packedQty) || 0), 0);
  }

  toggleGhuRowExpand(ghu: UnpackSourceGhuCard, event?: Event): void {
    event?.stopPropagation();
    ghu.expanded = !ghu.expanded;
    this.cdr.markForCheck();
  }

  toggleAllGhusExpand(): void {
    const nextExpanded = !this.allGhusExpanded;
    this.packedGhus = this.packedGhus.map(g => ({ ...g, expanded: nextExpanded }));
    this.applyPackedFilter(this.unpackStnForm?.get('filterText')?.value || '');
  }

  onSelectSourceGhu(ghu: UnpackSourceGhuCard): void {
    if (
      this.stagedUnpackLines.length > 0 &&
      this.activeUnpackGhuLocalId &&
      this.activeUnpackGhuLocalId !== ghu.localId
    ) {
      const currentLabel = this.activeUnpackGhuLabel || '';
      this.utilityService.showWarn(
        this.t(
          'errorMessages.unpackSingleGhuAtATime',
          "Please confirm or revert staged items from '{ghu}' before unpacking another GHU.",
          { ghu: currentLabel }
        )
      );
      return;
    }

    this.activeUnpackGhuLocalId = ghu.localId;
    ghu.expanded = true;
    this.applyGhuCardToForm(ghu);
    this.cdr.markForCheck();
  }

  onGhuLineQtyInput(event: Event, ghuLine: UnpackGhuLineItem): void {
    ghuLine.unpackQtyInput = this.sanitizeIntegerInput(event);
    this.cdr.markForCheck();
  }

  validateGhuLineQty(ghuLine: UnpackGhuLineItem): void {
    const qty = ghuLine.unpackQtyInput != null ? Number(ghuLine.unpackQtyInput) : null;
    if (qty == null || isNaN(qty) || qty <= 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.unpackQtyInvalid', 'Unpack Qty must be greater than 0.')
      );
      return;
    }
    if (qty > ghuLine.remainingQty) {
      this.utilityService.showWarn(
        this.t('errorMessages.unpackQtyExceedsRemaining', 'Unpack Qty cannot exceed remaining Packed Qty.')
      );
      ghuLine.unpackQtyInput = ghuLine.remainingQty;
      this.cdr.markForCheck();
    }
  }

  isGhuLineQtyInvalid(ghuLine: UnpackGhuLineItem): boolean {
    const qty = ghuLine?.unpackQtyInput != null ? Number(ghuLine.unpackQtyInput) : 0;
    return !Number.isFinite(qty) || qty <= 0 || qty > ghuLine.remainingQty;
  }

  getGhuLineQtyValidationError(ghuLine: UnpackGhuLineItem): string | null {
    const qty = ghuLine?.unpackQtyInput != null ? Number(ghuLine.unpackQtyInput) : 0;
    if (!Number.isFinite(qty) || qty <= 0) {
      return this.t('errorMessages.unpackQtyInvalid', 'Unpack Qty must be greater than 0.');
    }
    if (qty > ghuLine.remainingQty) {
      return this.t('errorMessages.unpackQtyExceedsRemaining', 'Unpack Qty cannot exceed remaining Packed Qty.');
    }
    return null;
  }

  onUnpackGhuLine(ghu: UnpackSourceGhuCard, ghuLine: UnpackGhuLineItem, event?: Event): void {
    event?.stopPropagation();
    if (!this.canEditUnpack) {
      this.utilityService.showWarn(
        this.t('errorMessages.onlyPackedStnCanBeUnpacked', 'Only STN with packed GHU items can be unpacked.')
      );
      return;
    }
    if (
      this.stagedUnpackLines.length > 0 &&
      this.activeUnpackGhuLocalId &&
      this.activeUnpackGhuLocalId !== ghu.localId
    ) {
      this.utilityService.showWarn(
        this.t(
          'errorMessages.unpackSingleGhuAtATime',
          "Please confirm or revert staged items from '{ghu}' before unpacking another GHU.",
          { ghu: this.activeUnpackGhuLabel }
        )
      );
      return;
    }

    const qtyError = this.getGhuLineQtyValidationError(ghuLine);
    if (qtyError) {
      this.utilityService.showWarn(qtyError);
      return;
    }

    this.activeUnpackGhuLocalId = ghu.localId;
    this.applyGhuCardToForm(ghu);
    this.stageGhuLineQty(ghuLine, Number(ghuLine.unpackQtyInput));
    this.syncLineStagedTotalsFromGhus();
  }

  onUnpackGhuCard(ghu: UnpackSourceGhuCard, event?: Event): void {
    event?.stopPropagation();
    if (!this.canEditUnpack) return;
    if (
      this.stagedUnpackLines.length > 0 &&
      this.activeUnpackGhuLocalId &&
      this.activeUnpackGhuLocalId !== ghu.localId
    ) {
      this.utilityService.showWarn(
        this.t(
          'errorMessages.unpackSingleGhuAtATime',
          "Please confirm or revert staged items from '{ghu}' before unpacking another GHU.",
          { ghu: this.activeUnpackGhuLabel }
        )
      );
      return;
    }

    const pendingGhuLines = ghu.lines.filter(l => !l.alreadyUnpackedInBackend && l.remainingQty > 0);
    if (pendingGhuLines.length === 0) return;

    const invalidLine = pendingGhuLines.find(l => !!this.getGhuLineQtyValidationError(l));
    if (invalidLine) {
      this.utilityService.showWarn(this.getGhuLineQtyValidationError(invalidLine)!);
      return;
    }

    this.activeUnpackGhuLocalId = ghu.localId;
    this.applyGhuCardToForm(ghu);
    pendingGhuLines.forEach(line => this.stageGhuLineQty(line, Number(line.unpackQtyInput)));
    this.syncLineStagedTotalsFromGhus();
  }

  private stageGhuLineQty(ghuLine: UnpackGhuLineItem, qty: number): void {
    const maxAllowed = Math.max(0, ghuLine.packedQty - ghuLine.unpackedQtyFromApi);
    ghuLine.stagedQty = Math.min(maxAllowed, ghuLine.stagedQty + qty);
    ghuLine.remainingQty = Math.max(0, maxAllowed - ghuLine.stagedQty);
    ghuLine.unpackQtyInput = ghuLine.remainingQty > 0 ? ghuLine.remainingQty : 0;
  }

  private syncLineStagedTotalsFromGhus(): void {
    const stagedByLineId = new Map<string, number>();
    this.packedGhus.forEach(ghu => {
      ghu.lines.forEach(gl => {
        if (gl.stagedQty > 0) {
          stagedByLineId.set(gl.lineId, (stagedByLineId.get(gl.lineId) || 0) + gl.stagedQty);
        }
      });
    });

    this.allLines.forEach(line => {
      const staged = stagedByLineId.get(line.id) || 0;
      line.stagedQty = staged;
      line.unpackedQty = staged > 0 ? staged : (line.unpackedQtyFromApi > 0 ? line.unpackedQtyFromApi : null);
    });

    this.syncSplitTablesFromAllLines();
  }

  onToggleAllPacked(checked: boolean): void {
    if (checked) {
      this.filteredPackedLines.forEach(item => (item.selected = true));
      this.selectedPackedLines = [...this.filteredPackedLines];
    } else {
      this.filteredPackedLines.forEach(item => (item.selected = false));
      this.selectedPackedLines = [];
    }
    this.filteredPackedLines = [...this.filteredPackedLines];
    this.cdr.markForCheck();
  }

  onPackedRowSelect(event: any, row: UnpackStnLineRow): void {
    const checked = Boolean(event?.checked ?? row.selected);
    row.selected = checked;
    if (checked) {
      if (!this.selectedPackedLines.some(x => x.id === row.id)) {
        this.selectedPackedLines = [...this.selectedPackedLines, row];
      }
    } else {
      this.selectedPackedLines = this.selectedPackedLines.filter(x => x.id !== row.id);
    }
    this.filteredPackedLines = [...this.filteredPackedLines];
    this.cdr.markForCheck();
  }

  // --- Unpack Qty Validation ---

  private sanitizeIntegerInput(event: Event): number | null {
    const input = event.target as HTMLInputElement;
    if (!input) return null;
    const cleanValue = input.value.replace(/[^0-9]/g, '');
    if (cleanValue !== input.value) {
      input.value = cleanValue;
    }
    return cleanValue !== '' ? Number(cleanValue) : null;
  }

  onPackedQtyInput(event: Event, row: UnpackStnLineRow): void {
    row.unpackQtyInput = this.sanitizeIntegerInput(event);
    this.cdr.markForCheck();
  }

  validatePackedQty(row: UnpackStnLineRow): void {
    const qty = row.unpackQtyInput != null ? Number(row.unpackQtyInput) : null;
    if (qty == null || isNaN(qty) || qty <= 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.unpackQtyInvalid', 'Unpack Qty must be greater than 0.')
      );
      return;
    }
    if (qty > row.remainingQty) {
      this.utilityService.showWarn(
        this.t('errorMessages.unpackQtyExceedsRemaining', 'Unpack Qty cannot exceed remaining Packed Qty.')
      );
      row.unpackQtyInput = row.remainingQty;
      this.cdr.markForCheck();
    }
  }

  isPackedQtyInvalid(row: UnpackStnLineRow): boolean {
    const qty = row?.unpackQtyInput != null ? Number(row.unpackQtyInput) : 0;
    return !Number.isFinite(qty) || qty <= 0 || qty > row.remainingQty;
  }

  getPackedQtyValidationError(row: UnpackStnLineRow): string | null {
    const qty = row?.unpackQtyInput != null ? Number(row.unpackQtyInput) : 0;
    if (!Number.isFinite(qty) || qty <= 0) {
      return this.t('errorMessages.unpackQtyInvalid', 'Unpack Qty must be greater than 0.');
    }
    if (qty > row.remainingQty) {
      return this.t('errorMessages.unpackQtyExceedsRemaining', 'Unpack Qty cannot exceed remaining Packed Qty.');
    }
    return null;
  }

  onStagedQtyInput(event: Event, row: UnpackStnLineRow): void {
    const val = this.sanitizeIntegerInput(event);
    row.unpackedQty = val;
    if (val != null && val > 0 && val <= this.getMaxUnpackableQty(row)) {
      row.stagedQty = val;
      this.syncGhuLinesFromStagedRow(row, val);
      this.syncRemainingForRow(row);
    }
    this.cdr.markForCheck();
  }

  validateStagedQty(row: UnpackStnLineRow): void {
    const maxQty = this.getMaxUnpackableQty(row);
    const qty = row.unpackedQty != null ? Number(row.unpackedQty) : null;
    if (qty == null || isNaN(qty) || qty <= 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.unpackQtyInvalid', 'Unpack Qty must be greater than 0.')
      );
      return;
    }
    if (qty > maxQty) {
      this.utilityService.showWarn(
        this.t('errorMessages.unpackQtyExceedsRemaining', 'Unpack Qty cannot exceed remaining Packed Qty.')
      );
      row.unpackedQty = maxQty;
      row.stagedQty = maxQty;
      this.syncGhuLinesFromStagedRow(row, maxQty);
      this.syncRemainingForRow(row);
      this.cdr.markForCheck();
      return;
    }
    row.stagedQty = qty;
    this.syncGhuLinesFromStagedRow(row, qty);
    this.syncRemainingForRow(row);
  }

  private syncGhuLinesFromStagedRow(row: UnpackStnLineRow, targetQty: number): void {
    const targetGhu = this.activeUnpackGhu;
    if (!targetGhu) return;
    let remainingToAssign = targetQty;
    targetGhu.lines.forEach(gl => {
      if (gl.lineId !== row.id) return;
      const maxGhuLine = Math.max(0, gl.packedQty - gl.unpackedQtyFromApi);
      const assigned = Math.min(maxGhuLine, remainingToAssign);
      gl.stagedQty = assigned;
      gl.remainingQty = Math.max(0, maxGhuLine - assigned);
      gl.unpackQtyInput = gl.remainingQty > 0 ? gl.remainingQty : 0;
      remainingToAssign = Math.max(0, remainingToAssign - assigned);
    });
  }

  isStagedQtyInvalid(row: UnpackStnLineRow): boolean {
    const maxQty = this.getMaxUnpackableQty(row);
    const qty = row?.unpackedQty != null ? Number(row.unpackedQty) : 0;
    return !Number.isFinite(qty) || qty <= 0 || qty > maxQty;
  }

  getStagedQtyValidationError(row: UnpackStnLineRow): string | null {
    const maxQty = this.getMaxUnpackableQty(row);
    const qty = row?.unpackedQty != null ? Number(row.unpackedQty) : 0;
    if (!Number.isFinite(qty) || qty <= 0) {
      return this.t('errorMessages.unpackQtyInvalid', 'Unpack Qty must be greater than 0.');
    }
    if (qty > maxQty) {
      return this.t('errorMessages.unpackQtyExceedsRemaining', 'Unpack Qty cannot exceed remaining Packed Qty.');
    }
    return null;
  }

  private getMaxUnpackableQty(row: UnpackStnLineRow): number {
    return Math.max(0, row.packedQty - row.unpackedQtyFromApi);
  }

  private syncRemainingForRow(row: UnpackStnLineRow): void {
    row.remainingQty =
      row.alreadyUnpackedInBackend || (row.packedQty > 0 && row.unpackedQtyFromApi >= row.packedQty)
        ? 0
        : Math.max(0, row.packedQty - row.unpackedQtyFromApi - row.stagedQty);
    row.unpackQtyInput = row.remainingQty > 0 ? row.remainingQty : 0;
    this.packedLines = this.allLines.filter(
      l => !l.alreadyUnpackedInBackend && l.remainingQty > 0
    );
    this.applyPackedFilter(this.unpackStnForm?.get('filterText')?.value || '');
  }

  // --- Stage / Revert Rows Between Left & Right Tables ---

  onUnpackSingleRow(row: UnpackStnLineRow, event?: Event): void {
    event?.stopPropagation();
    if (!this.canEditUnpack) {
      this.utilityService.showWarn(
        this.t('errorMessages.onlyPackedStnCanBeUnpacked', 'Only STN with packed GHU items can be unpacked.')
      );
      return;
    }

    const qtyError = this.getPackedQtyValidationError(row);
    if (qtyError) {
      this.utilityService.showWarn(qtyError);
      return;
    }

    this.stageRowQty(row, Number(row.unpackQtyInput));
  }

  onUnpackSelected(): void {
    if (!this.canEditUnpack || this.selectedPackedLines.length === 0) return;

    const invalidRow = this.selectedPackedLines.find(r => !!this.getPackedQtyValidationError(r));
    if (invalidRow) {
      this.utilityService.showWarn(this.getPackedQtyValidationError(invalidRow)!);
      return;
    }

    this.selectedPackedLines.forEach(row => {
      this.applyRowStageQty(row, Number(row.unpackQtyInput));
    });
    this.selectedPackedLines = [];
    this.syncSplitTablesFromAllLines();
  }

  onUnpackAllReady(): void {
    if (!this.canEditUnpack || this.packedLines.length === 0) return;

    const invalidRow = this.packedLines.find(r => !!this.getPackedQtyValidationError(r));
    if (invalidRow) {
      this.utilityService.showWarn(this.getPackedQtyValidationError(invalidRow)!);
      return;
    }

    this.packedLines.forEach(row => {
      this.applyRowStageQty(row, Number(row.unpackQtyInput));
    });
    this.selectedPackedLines = [];
    this.syncSplitTablesFromAllLines();
  }

  private stageRowQty(row: UnpackStnLineRow, qty: number): void {
    this.applyRowStageQty(row, qty);
    this.syncSplitTablesFromAllLines();
  }

  private applyRowStageQty(row: UnpackStnLineRow, qty: number): void {
    const newStaged = Math.min(this.getMaxUnpackableQty(row), row.stagedQty + qty);
    row.stagedQty = newStaged;
    row.unpackedQty = newStaged;
    row.selected = false;
  }

  onRevertUnpackRow(row: UnpackStnLineRow, event?: Event): void {
    event?.stopPropagation();
    if (!this.canEditUnpack || row.alreadyUnpackedInBackend) return;

    this.packedGhus.forEach(ghu => {
      ghu.lines.forEach(gl => {
        if (gl.lineId === row.id && !gl.alreadyUnpackedInBackend) {
          const maxAllowed = Math.max(0, gl.packedQty - gl.unpackedQtyFromApi);
          gl.stagedQty = 0;
          gl.remainingQty = maxAllowed;
          gl.unpackQtyInput = maxAllowed > 0 ? maxAllowed : 0;
        }
      });
    });

    row.stagedQty = 0;
    row.unpackedQty = row.unpackedQtyFromApi > 0 ? row.unpackedQtyFromApi : null;
    row.selected = false;
    this.syncSplitTablesFromAllLines();
  }

  openViewSerials(row: { itemName: string; itemSubGroupName: string; packedSerials: string[] }, event?: Event): void {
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

  // --- Confirm Unpack & Navigate to Receive ---

  onConfirmUnpack(): void {
    if (!this.stnDetails || !this.canEditUnpack) return;

    Object.keys(this.ghuForm.controls).forEach(key => this.ghuForm.get(key)?.markAsTouched());

    if (this.stagedUnpackLines.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.addLinesToUnpackFirst', 'Please move at least one packed item to unpack from the GHU.')
      );
      return;
    }

    for (const line of this.stagedUnpackLines) {
      const qtyError = this.getStagedQtyValidationError(line);
      if (qtyError) {
        this.utilityService.showWarn(qtyError);
        return;
      }
    }

    this.confirmationService.confirm({
      key: 'unpackStnConfirm',
      header: this.t('dialogs.confirmUnpackTitle', 'Confirm Unpack'),
      message: this.t(
        'dialogs.confirmUnpackMessage',
        'Are you sure you want to confirm unpacking {count} line item(s) from this GHU?',
        { count: this.stagedUnpackLines.length }
      ),
      icon: 'pi pi-check-circle',
      accept: () => this.submitUnpackToApi()
    });
  }

  private submitUnpackToApi(): void {
    if (!this.stnDetails) return;

    const rawGhu = this.ghuForm.getRawValue();
    const ghuId = rawGhu?.ghuId || '';
    const ghuSerialNo = String(rawGhu?.ghuSerialNo || '').trim();
    const remarks = String(rawGhu?.remarks || '').trim();

    const payload: UnpackStnPayload = {
      ...(ghuId ? { ghuId } : {}),
      ...(ghuSerialNo ? { ghuSerialNo } : {}),
      ...(remarks ? { remarks } : {}),
      lines: this.stagedUnpackLines.map(line => ({
        id: line.id,
        unpackedQty: Number(line.unpackedQty)
      }))
    };

    this.isSubmittingUnpack = true;
    this.cdr.markForCheck();

    this.stockService
      .unpackStockTransfer(this.stnDetails.id, payload)
      .pipe(
        finalize(() => {
          this.isSubmittingUnpack = false;
          this.cdr.markForCheck();
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (res: any) => {
          this.utilityService.showSuccess(
            res?.message || this.t('info.stnUnpackedSuccess', 'STN items unpacked from GHU(s) successfully.')
          );

          const updatedData = res?.data?.data || (res?.data?.id && Array.isArray(res?.data?.lines) ? res.data : null);
          if (updatedData) {
            this.applyStnDetailsResponse(updatedData, true);
            return;
          }

          const unpackedById = new Map<string, number>();
          payload.lines.forEach(item => unpackedById.set(item.id, item.unpackedQty));

          this.allLines.forEach(line => {
            const addedQty = unpackedById.get(line.id) || 0;
            if (addedQty > 0) {
              line.unpackedQtyFromApi = Math.min(line.packedQty, line.unpackedQtyFromApi + addedQty);
              line.stagedQty = 0;
              line.alreadyUnpackedInBackend = line.unpackedQtyFromApi >= line.packedQty;
              line.remainingQty = Math.max(0, line.packedQty - line.unpackedQtyFromApi);
            }
          });

          const responseStatus = res?.data?.status?.codeValue;
          const allUnpacked =
            responseStatus === 'Unpacked' ||
            this.allLines.every(line => line.alreadyUnpackedInBackend || line.remainingQty === 0);

          if (allUnpacked) {
            this.isUnpackConfirmed = true;
            if (this.stnDetails) {
              this.stnDetails = { ...this.stnDetails, statusCode: responseStatus || 'Unpacked' };
            }
            this.ghuForm.disable({ emitEvent: false });
            this.allLines.forEach(line => {
              line.alreadyUnpackedInBackend = true;
              line.unpackedQty = line.unpackedQtyFromApi;
            });
            this.syncSplitTablesFromAllLines();
          } else {
            this.ghuForm.patchValue({ remarks: '' }, { emitEvent: false });
            this.allLines.forEach(line => {
              line.stagedQty = 0;
              line.unpackedQty = line.unpackedQtyFromApi > 0 ? line.unpackedQtyFromApi : null;
            });
            this.syncSplitTablesFromAllLines();
          }
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          this.utilityService.showError(
            err?.error?.message ||
            err?.message ||
            this.t('errorMessages.failedToUnpackStn', 'Failed to unpack STN line items.')
          );
        }
      });
  }

  onReceive(): void {
    if (!this.canReceive || !this.stnDetails) return;
    this.router.navigate(['/inventory/stock-transfer/receive-stn/form'], {
      state: {
        info: {
          master: 'stock transfer',
          initialValue: this.rawStnData || { id: this.stnDetails.id, stnNo: this.stnDetails.stnNo },
          returnUrl: this.returnUrl || '/inventory/stock-transfer/receive-stn',
          mode: 'receive'
        }
      }
    });
  }

  onResetStaged(): void {
    if (this.isViewOnly || !this.hasSearched || this.isUnpackConfirmed) return;
    this.searchStnDetails(true);
  }

  onBack(): void {
    this.router.navigateByUrl(this.returnUrl || '/inventory/stock-transfer/unpack-stn');
  }
}
