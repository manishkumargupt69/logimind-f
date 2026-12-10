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
import { DatePickerModule } from 'primeng/datepicker';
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
  PickStnPayload,
  StnDetailsApiResponse,
  StockTransferService
} from '../stock-transfer.service';

export interface StnDropdownOption {
  id: string;
  stnNo: string;
}

export interface StnHeaderDetails {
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
  remarks: string;
  reason: string;
}

export interface PickStnLineRow {
  id: string;
  istnId: string;
  srNo: number;
  itemId: string;
  itemName: string;
  itemSubGroupId: string;
  itemSubGroupName: string;
  uom: string;
  stockStatusId: string;
  stockStatusName: string;
  inventoryStatusId: string;
  inventoryStatusName: string;
  availableQty: number | null;
  requestedQty: number;
  pickQty: number | null;
  pickRemarks: string;
  requiresSerial: boolean;
  serialNo: string[];
  stnDetailSerials: string[];
  alreadyPickedInBackend: boolean;
  selected?: boolean;
}

export interface StnSerialOption {
  serialNo: string;
  storeName?: string;
  usedByOtherLine?: boolean;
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
  selector: 'app-pick-stn-line-items',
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
    DatePickerModule,
    DialogModule,
    InputTextModule,
    TagModule,
    TooltipModule,
    LazyDropdownComponent,
    SortableFilterTableComponent
  ],
  templateUrl: './pick-stn-line-items.component.html',
  styleUrl: './pick-stn-line-items.component.scss'
})
export class PickStnLineItemsComponent implements OnInit, OnDestroy {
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

  readonly stnDropdownPayload = {
    sortOrder: 'desc',
    sortBy: 'createdAt',
    filters: {
      status: { codeValue: 'Submitted' }
    },
    select: {
      id: true,
      stnNo: true
    }
  };

  pickStnForm!: FormGroup;
  selectedStnOption: StnDropdownOption | null = null;
  stnDetails: StnHeaderDetails | null = null;
  returnUrl = '/inventory/stock-transfer/pick-stn';
  isViewOnly = false;

  hasSearched = false;
  isSearching = false;
  isSubmittingPick = false;
  isPickConfirmed = false;
  layoutMode: 'side' | 'list' = 'side';
  maxDate = new Date();

  allLines: PickStnLineRow[] = [];
  pendingLines: PickStnLineRow[] = [];
  filteredPendingLines: PickStnLineRow[] = [];
  selectedPendingLines: PickStnLineRow[] = [];
  pickedLines: PickStnLineRow[] = [];

  pendingColumns: SortableFilterColumn[] = [];
  pickedColumns: SortableFilterColumn[] = [];

  // Serial Number Selection Dialog State
  serialDialogVisible = false;
  serialDialogReadOnly = false;
  pickAfterSerialSave = false;
  activeSerialRow: PickStnLineRow | null = null;
  availableSerialOptions: StnSerialOption[] = [];
  tempSelectedSerials: string[] = [];
  serialSearchText = '';

  get isStnSubmitted(): boolean {
    return this.stnDetails?.statusCode === 'Submitted';
  }

  get isStnPicked(): boolean {
    return this.stnDetails?.statusCode === 'Picked';
  }

  get showStnDetailsFields(): boolean {
    return Boolean(this.pickStnForm?.get('stnId')?.value) && this.hasSearched && !!this.stnDetails;
  }

  get fromLocationStoreDisplay(): string {
    if (!this.stnDetails) return '';
    return [this.stnDetails.fromLocationLabel, this.stnDetails.fromStoreLabel].filter(Boolean).join(' — ');
  }

  get toLocationStoreDisplay(): string {
    if (!this.stnDetails) return '';
    return [this.stnDetails.toLocationLabel, this.stnDetails.toStoreLabel].filter(Boolean).join(' — ');
  }

  get totalLineCount(): number {
    return this.pendingLines.length + this.pickedLines.length;
  }

  get pendingCount(): number {
    return this.filteredPendingLines.length;
  }

  get pendingTotalReqQty(): number {
    return this.filteredPendingLines.reduce((sum, row) => sum + (Number(row.requestedQty) || 0), 0);
  }

  get pickedCount(): number {
    return this.pickedLines.length;
  }

  get pickedTotalQty(): number {
    return this.pickedLines.reduce((sum, row) => sum + (Number(row.pickQty) || 0), 0);
  }

  get isAllPendingSelected(): boolean {
    return (
      this.filteredPendingLines.length > 0 &&
      this.selectedPendingLines.length === this.filteredPendingLines.length
    );
  }

  get canConfirmPick(): boolean {
    if (this.isViewOnly || !this.hasSearched || !this.stnDetails || !this.isStnSubmitted || this.isPickConfirmed || this.isSubmittingPick) {
      return false;
    }
    if (this.pendingLines.length > 0 || this.pickedLines.length === 0) {
      return false;
    }
    if (!this.pickStnForm?.get('pickDate')?.value) {
      return false;
    }
    return this.pickedLines.every(line => this.isLineValidForPick(line));
  }

  get canPack(): boolean {
    return !this.isViewOnly && this.hasSearched && !!this.stnDetails && (this.isPickConfirmed || this.isStnPicked) && this.pickedLines.length > 0;
  }

  get filteredSerialOptions(): StnSerialOption[] {
    const term = this.serialSearchText.trim().toLowerCase();
    if (!term) return this.availableSerialOptions;
    return this.availableSerialOptions.filter(s => s.serialNo.toLowerCase().includes(term));
  }

  get activeSerialRequiredQty(): number {
    return Number(this.activeSerialRow?.pickQty ?? this.activeSerialRow?.requestedQty ?? 0);
  }

  ngOnInit(): void {
    this.initColumns();
    this.initForm();
    this.resolveInitialNavigationContext();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.pickStnForm = this.fb.group({
      stnId: ['', Validators.required],
      pickDate: [new Date(), Validators.required],
      filterText: ['']
    });

    this.pickStnForm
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
        minWidth: '150px',
        sortable: true,
        filterable: true
      },
      {
        key: 'itemSubGroupName',
        header: this.t('label.itemSubGroup', 'Item Sub Group'),
        minWidth: '150px',
        sortable: true,
        filterable: true
      },
      {
        key: 'uom',
        header: this.t('label.uom', 'UOM'),
        width: '70px',
        minWidth: '65px',
        align: 'center',
        sortable: true,
        filterable: true
      },
      {
        key: 'stockStatusName',
        header: this.t('label.stockStatus', 'Stock Status'),
        minWidth: '125px',
        sortable: true,
        filterable: true
      },
      {
        key: 'inventoryStatusName',
        header: this.t('label.inventoryStatus', 'Inventory Status'),
        minWidth: '125px',
        sortable: true,
        filterable: true
      },
      {
        key: 'availableQty',
        header: this.t('label.availableQty', 'Available Qty'),
        width: '95px',
        minWidth: '85px',
        align: 'right',
        sortable: true,
        filterable: true
      },
      {
        key: 'requestedQty',
        header: this.t('label.reqQtyShort', 'Req Qty'),
        width: '85px',
        minWidth: '75px',
        align: 'right',
        sortable: true,
        filterable: true
      },
      {
        key: 'pickQty',
        header: this.t('label.pickQty', 'Pick Qty'),
        width: '95px',
        minWidth: '85px',
        align: 'center',
        sortable: false,
        filterable: false
      },
      {
        key: 'serialNo',
        header: this.t('label.serialNo', 'Serial No'),
        width: '185px',
        minWidth: '185px',
        sortable: false,
        filterable: false
      },
      {
        key: 'pickRemarks',
        header: this.t('label.pickRemarks', 'Pick Remarks'),
        minWidth: '170px',
        sortable: false,
        filterable: false
      }
    ];

    this.pickedColumns = [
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
        minWidth: '150px',
        sortable: true,
        filterable: true
      },
      {
        key: 'itemSubGroupName',
        header: this.t('label.itemSubGroup', 'Item Sub Group'),
        minWidth: '150px',
        sortable: true,
        filterable: true
      },
      {
        key: 'uom',
        header: this.t('label.uom', 'UOM'),
        width: '70px',
        minWidth: '65px',
        align: 'center',
        sortable: true,
        filterable: true
      },
      {
        key: 'stockStatusName',
        header: this.t('label.stockStatus', 'Stock Status'),
        minWidth: '125px',
        sortable: true,
        filterable: true
      },
      {
        key: 'inventoryStatusName',
        header: this.t('label.inventoryStatus', 'Inventory Status'),
        minWidth: '125px',
        sortable: true,
        filterable: true
      },
      {
        key: 'requestedQty',
        header: this.t('label.reqQtyShort', 'Req Qty'),
        width: '85px',
        minWidth: '75px',
        align: 'right',
        sortable: true,
        filterable: true
      },
      {
        key: 'pickQty',
        header: this.t('label.pickQty', 'Pick Qty'),
        width: '95px',
        minWidth: '85px',
        align: 'center',
        sortable: false,
        filterable: false
      },
      {
        key: 'serialNo',
        header: this.t('label.serialNo', 'Serial No'),
        width: '185px',
        minWidth: '185px',
        sortable: false,
        filterable: false
      },
      {
        key: 'pickRemarks',
        header: this.t('label.pickRemarks', 'Pick Remarks'),
        minWidth: '170px',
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
      this.pickStnForm.get('stnId')?.disable({ emitEvent: false });
      this.pickStnForm.get('pickDate')?.disable({ emitEvent: false });
    }

    const queryId = this.route.snapshot.queryParamMap.get('id');
    const stnId = info?.stnId || info?.initialValue?.id || queryId || '';

    if (stnId) {
      const initialObj = info?.initialValue;
      this.selectedStnOption = {
        id: stnId,
        stnNo: initialObj?.stnNo || info?.stnNo || stnId
      };

      this.pickStnForm.patchValue({ stnId }, { emitEvent: false });
      this.syncStnQueryParam(stnId);
      this.searchStnDetails(true);
    }

    this.route.queryParamMap.pipe(skip(1), takeUntil(this.destroy$)).subscribe(params => {
      const nextViewOnly = params.get('viewOnly') === 'true';
      if (nextViewOnly !== this.isViewOnly) {
        this.isViewOnly = nextViewOnly;
        if (this.isViewOnly) {
          this.pickStnForm.get('stnId')?.disable({ emitEvent: false });
          this.pickStnForm.get('pickDate')?.disable({ emitEvent: false });
        } else {
          this.pickStnForm.get('stnId')?.enable({ emitEvent: false });
        }
      }

      const nextId = params.get('id') || '';
      const currentFormId = this.pickStnForm.get('stnId')?.value || '';
      if (nextId === currentFormId) return;

      if (nextId) {
        this.selectedStnOption = { id: nextId, stnNo: nextId };
        this.pickStnForm.patchValue({ stnId: nextId }, { emitEvent: false });
        this.searchStnDetails(true);
      } else {
        this.selectedStnOption = null;
        this.pickStnForm.patchValue({ stnId: '' }, { emitEvent: false });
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

  onStnSelect(option: StnDropdownOption | null): void {
    this.selectedStnOption = option || null;
    this.clearLoadedState();
    this.syncStnQueryParam(option?.id || null);
    this.cdr.markForCheck();
  }

  private clearLoadedState(): void {
    this.hasSearched = false;
    this.isPickConfirmed = false;
    this.stnDetails = null;
    this.allLines = [];
    this.pendingLines = [];
    this.filteredPendingLines = [];
    this.selectedPendingLines = [];
    this.pickedLines = [];
    if (this.serialDialogVisible) {
      this.closeSerialDialog();
    }
    this.pickStnForm?.get('pickDate')?.enable({ emitEvent: false });
    this.pickStnForm?.patchValue({ pickDate: null, filterText: '' }, { emitEvent: false });
  }

  searchStnDetails(silent = false): void {
    const stnId = this.pickStnForm.get('stnId')?.value;
    if (!stnId) {
      this.pickStnForm.get('stnId')?.markAsTouched();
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

  private applyStnDetailsResponse(data: Record<string, any>): void {
    const statusCode = data['status']?.codeValue || '';
    const stnNo = data['stnNo'] || data['id'];

    this.selectedStnOption = {
      id: data['id'],
      stnNo
    };
    this.syncStnQueryParam(data['id']);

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
      statusCode,
      remarks: data['remarks'] || '',
      reason: data['reason'] || ''
    };

    if (data['pickedAt']) {
      const parsedPickDate = this.parseApiDate(data['pickedAt']);
      if (parsedPickDate) {
        this.pickStnForm.patchValue({ pickDate: parsedPickDate }, { emitEvent: false });
      }
    } else if (!this.pickStnForm.get('pickDate')?.value) {
      this.pickStnForm.patchValue({ pickDate: new Date() }, { emitEvent: false });
    }

    const txnSerials = this.extractStnTransactionSerials(data);
    const rawLines: any[] = Array.isArray(data['lines']) ? data['lines'] : [];

    const mappedLines: PickStnLineRow[] = rawLines.map((line: any, index: number) => {
      const requestedQty = Number(line?.requestedQty ?? 0);
      const pickedQtyFromApi = Number(line?.pickedQty ?? 0);
      const isAlreadyPicked = pickedQtyFromApi > 0;
      const initialPickQty = isAlreadyPicked ? pickedQtyFromApi : requestedQty;
      const { directSerials, detailSerials } = this.extractLineStnSerials(line, data, txnSerials);

      let initialSelectedSerials: string[] = [];
      if (isAlreadyPicked) {
        initialSelectedSerials = directSerials.length > 0
          ? [...directSerials]
          : (line?.item?.serialNumber ? detailSerials.slice(0, pickedQtyFromApi) : []);
      } else if (directSerials.length > 0 && directSerials.length <= initialPickQty) {
        initialSelectedSerials = [...directSerials];
      }

      return {
        id: line?.id || '',
        istnId: line?.istnId || data['id'],
        srNo: index + 1,
        itemId: line?.itemId || line?.item?.id || '',
        itemName: line?.item?.itemName || line?.item?.nameCode || '',
        itemSubGroupId: line?.itemSubGroupId || line?.itemSubGroup?.id || '',
        itemSubGroupName: line?.itemSubGroup?.nameCode || '',
        uom: line?.uom || '',
        stockStatusId: line?.stockStatusId || line?.stockStatus?.id || '',
        stockStatusName: line?.stockStatus?.nameCode || '',
        inventoryStatusId: line?.inventoryStatusId || line?.inventoryStatus?.id || '',
        inventoryStatusName: line?.inventoryStatus?.nameCode || line?.inventoryStatus?.status || '',
        availableQty: line?.availableQty != null ? Number(line.availableQty) : null,
        requestedQty,
        pickQty: initialPickQty,
        pickRemarks: line?.pickRemarks || '',
        requiresSerial: Boolean(line?.item?.serialNumber === true),
        serialNo: initialSelectedSerials,
        stnDetailSerials: detailSerials,
        alreadyPickedInBackend: isAlreadyPicked,
        selected: false
      };
    });

    this.allLines = mappedLines;
    this.pendingLines = mappedLines.filter(l => !l.alreadyPickedInBackend);
    this.pickedLines = mappedLines.filter(l => l.alreadyPickedInBackend);
    this.selectedPendingLines = [];
    this.applyPendingFilter(this.pickStnForm.get('filterText')?.value || '');
    this.isPickConfirmed = this.pickedLines.length > 0 && this.pendingLines.length === 0;
    if (this.isViewOnly || this.isPickConfirmed || statusCode !== 'Submitted') {
      this.pickStnForm.get('pickDate')?.disable({ emitEvent: false });
    } else {
      this.pickStnForm.get('pickDate')?.enable({ emitEvent: false });
    }
    this.hasSearched = true;

    if (!this.isViewOnly && statusCode !== 'Submitted' && statusCode !== 'Picked') {
      this.utilityService.showWarn(
        this.t('errorMessages.onlySubmittedStnCanBePicked', "Only STN with status 'Submitted' can be picked.")
      );
    }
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

  private extractStnTransactionSerials(data: Record<string, any>): { pickSerials: string[]; otherTxnSerials: string[] } {
    const transactions = Array.isArray(data['InventoryTransaction']) ? data['InventoryTransaction'] : [];
    const pickEntries: any[] = [];
    const otherEntries: any[] = [];

    transactions.forEach((tx: any) => {
      const serials = Array.isArray(tx?.inventoryTransactionSerial) ? tx.inventoryTransactionSerial : [];
      if (serials.length === 0) return;
      const docType = String(tx?.docType || '').toLowerCase();
      if (docType.includes('pick')) {
        pickEntries.push(...serials);
      } else if (!docType.includes('dispatch') && !docType.includes('receive')) {
        otherEntries.push(...serials);
      }
    });

    return {
      pickSerials: this.extractSerialStrings(pickEntries),
      otherTxnSerials: this.extractSerialStrings(otherEntries)
    };
  }

  private extractLineStnSerials(
    line: any,
    parentData: Record<string, any>,
    txnSerials: { pickSerials: string[]; otherTxnSerials: string[] }
  ): { directSerials: string[]; detailSerials: string[] } {
    const parentSerials = Array.isArray(parentData['internalStockSerial']) ? parentData['internalStockSerial'] : [];
    const matchedParent = parentSerials.filter((s: any) =>
      (s?.internalStockLineId && s.internalStockLineId === line?.id) ||
      (s?.itemId && s.itemId === line?.itemId)
    );

    const directSerials = this.extractSerialStrings([
      ...(Array.isArray(line?.internalStockSerial) ? line.internalStockSerial : []),
      ...(Array.isArray(line?.serialNo) ? line.serialNo : []),
      ...matchedParent
    ]);

    if (directSerials.length > 0) {
      return { directSerials, detailSerials: [...directSerials] };
    }

    if (!line?.item?.serialNumber) {
      return { directSerials: [], detailSerials: [] };
    }

    const unattributedParent = parentSerials.filter(
      (s: any) => !s?.internalStockLineId && !s?.itemId
    );
    const unattributedSerials = this.extractSerialStrings(unattributedParent);
    const isAlreadyPicked = Number(line?.pickedQty ?? 0) > 0;
    const txnList = isAlreadyPicked
      ? [...txnSerials.pickSerials, ...txnSerials.otherTxnSerials]
      : [...txnSerials.otherTxnSerials, ...txnSerials.pickSerials];

    const detailSerials = this.extractSerialStrings([...unattributedSerials, ...txnList]);
    return { directSerials: [], detailSerials };
  }

  private parseApiDate(raw: unknown): Date | null {
    if (!raw) return null;
    if (raw instanceof Date) return isNaN(raw.getTime()) ? null : raw;
    const str = String(raw).trim();
    if (!str) return null;
    const parsed = new Date(str.includes('T') ? str : str.replace(' ', 'T'));
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  private applyPendingFilter(text: string): void {
    const term = text.trim().toLowerCase();
    if (!term) {
      this.filteredPendingLines = [...this.pendingLines];
    } else {
      this.filteredPendingLines = this.pendingLines.filter(row => {
        return (
          (row.itemName || '').toLowerCase().includes(term) ||
          (row.itemSubGroupName || '').toLowerCase().includes(term) ||
          (row.uom || '').toLowerCase().includes(term) ||
          (row.stockStatusName || '').toLowerCase().includes(term) ||
          (row.inventoryStatusName || '').toLowerCase().includes(term) ||
          (row.pickRemarks || '').toLowerCase().includes(term)
        );
      });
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

  onPendingRowSelect(event: any, row: PickStnLineRow): void {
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

  onPickQtyInput(event: Event, row: PickStnLineRow): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;
    const cleanValue = input.value.replace(/[^0-9]/g, '');
    if (cleanValue !== input.value) {
      input.value = cleanValue;
    }
    row.pickQty = cleanValue !== '' ? Number(cleanValue) : null;
    this.cdr.markForCheck();
  }

  validatePickQty(row: PickStnLineRow): void {
    const qty = row.pickQty != null ? Number(row.pickQty) : null;
    if (qty == null || isNaN(qty) || qty <= 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.pickQtyInvalid', 'Pick Qty must be greater than 0.')
      );
      return;
    }
    if (row.requestedQty > 0 && qty > row.requestedQty) {
      this.utilityService.showWarn(
        this.t('errorMessages.pickQtyExceedsRequested', 'Pick Qty cannot be greater than Requested Qty.')
      );
      row.pickQty = row.requestedQty;
      this.cdr.markForCheck();
      return;
    }
    if (row.availableQty != null && row.availableQty >= 0 && qty > row.availableQty) {
      this.utilityService.showWarn(
        this.t('errorMessages.pickQtyExceedsAvailable', 'Pick Qty cannot be greater than Available Qty.')
      );
    }
  }

  isPickQtyInvalid(row: PickStnLineRow): boolean {
    const qty = row?.pickQty != null ? Number(row.pickQty) : 0;
    return !Number.isFinite(qty) || qty <= 0 || (row.requestedQty > 0 && qty > row.requestedQty);
  }

  getPickQtyValidationError(row: PickStnLineRow): string | null {
    const qty = row?.pickQty != null ? Number(row.pickQty) : 0;
    if (!Number.isFinite(qty) || qty <= 0) {
      return this.t('errorMessages.pickQtyInvalid', 'Pick Qty must be greater than 0.');
    }
    if (row.requestedQty > 0 && qty > row.requestedQty) {
      return this.t('errorMessages.pickQtyExceedsRequested', 'Pick Qty cannot be greater than Requested Qty.');
    }
    return null;
  }

  private isLineValidForPick(row: PickStnLineRow): boolean {
    if (!row || this.isPickQtyInvalid(row)) {
      return false;
    }
    const qty = Number(row.pickQty);
    if (row.requiresSerial) {
      return Array.isArray(row.serialNo) && row.serialNo.length === qty;
    }
    return true;
  }

  onPickSingleRow(row: PickStnLineRow, event?: Event): void {
    event?.stopPropagation();
    if (this.isViewOnly) return;
    if (!this.isStnSubmitted || this.isPickConfirmed) {
      this.utilityService.showWarn(
        this.t('errorMessages.onlySubmittedStnCanBePicked', "Only STN with status 'Submitted' can be picked.")
      );
      return;
    }

    const qtyError = this.getPickQtyValidationError(row);
    if (qtyError) {
      this.utilityService.showWarn(qtyError);
      return;
    }

    const pickQty = Number(row.pickQty);
    if (row.requiresSerial && row.serialNo.length !== pickQty) {
      this.openSerialDialog(row, false, true);
      return;
    }

    this.moveRowsToPicked([row]);
  }

  onPickSelected(): void {
    if (this.isViewOnly || !this.isStnSubmitted || this.isPickConfirmed) return;
    if (this.selectedPendingLines.length === 0) return;

    const readyRows: PickStnLineRow[] = [];
    const incompleteSerialRows: PickStnLineRow[] = [];
    let firstQtyError: string | null = null;

    for (const row of this.selectedPendingLines) {
      const qtyError = this.getPickQtyValidationError(row);
      if (qtyError) {
        if (!firstQtyError) firstQtyError = qtyError;
        continue;
      }
      const pickQty = Number(row.pickQty);
      if (row.requiresSerial && row.serialNo.length !== pickQty) {
        incompleteSerialRows.push(row);
      } else if (this.isLineValidForPick(row)) {
        readyRows.push(row);
      }
    }

    if (readyRows.length > 0) {
      this.moveRowsToPicked(readyRows);
    }

    if (firstQtyError) {
      this.utilityService.showWarn(firstQtyError);
    }

    if (incompleteSerialRows.length > 0) {
      const firstIncomplete = incompleteSerialRows[0];
      this.utilityService.showWarn(
        this.t('errorMessages.selectRequiredSerialsCount', 'Please select exactly {count} serial number(s) for {item}.', {
          count: Number(firstIncomplete.pickQty ?? 0),
          item: firstIncomplete.itemName
        })
      );
      if (readyRows.length === 0) {
        this.openSerialDialog(firstIncomplete, false, true);
      }
    }
  }

  onPickAllReady(): void {
    if (this.isViewOnly || !this.isStnSubmitted || this.isPickConfirmed || this.pendingLines.length === 0) return;

    const readyRows = this.pendingLines.filter(row => this.isLineValidForPick(row));
    const remainingSerialRow = this.pendingLines.find(
      row => !this.getPickQtyValidationError(row) && row.requiresSerial && row.serialNo.length !== Number(row.pickQty)
    );

    if (readyRows.length > 0) {
      this.moveRowsToPicked(readyRows);
    }

    if (remainingSerialRow) {
      this.openSerialDialog(remainingSerialRow, false, true);
    } else if (readyRows.length === 0) {
      const invalidQtyRow = this.pendingLines.find(row => !!this.getPickQtyValidationError(row));
      if (invalidQtyRow) {
        this.utilityService.showWarn(this.getPickQtyValidationError(invalidQtyRow)!);
      } else {
        this.utilityService.showWarn(
          this.t('errorMessages.noReadyItemsToPick', 'No ready items to pick. Please select serial numbers for serialized items first.')
        );
      }
    }
  }

  private moveRowsToPicked(rowsToMove: PickStnLineRow[]): void {
    if (rowsToMove.length === 0) return;
    const idsToMove = new Set(rowsToMove.map(r => r.id));

    rowsToMove.forEach(row => {
      row.selected = false;
    });

    this.pendingLines = this.pendingLines.filter(r => !idsToMove.has(r.id));
    this.pickedLines = [...this.pickedLines, ...rowsToMove];
    this.selectedPendingLines = this.selectedPendingLines.filter(r => !idsToMove.has(r.id));
    this.applyPendingFilter(this.pickStnForm.get('filterText')?.value || '');
    this.cdr.markForCheck();
  }

  onUnpickRow(row: PickStnLineRow, event?: Event): void {
    event?.stopPropagation();
    if (this.isViewOnly || this.isPickConfirmed || row.alreadyPickedInBackend) return;

    row.selected = false;
    this.pickedLines = this.pickedLines.filter(r => r.id !== row.id);
    this.pendingLines = [...this.pendingLines, row].sort((a, b) => a.srNo - b.srNo);
    this.applyPendingFilter(this.pickStnForm.get('filterText')?.value || '');
    this.cdr.markForCheck();
  }

  // --- STN Serial Selection Dialog ---

  openSerialDialog(row: PickStnLineRow, readOnly = false, pickAfterSave = false, event?: Event): void {
    event?.stopPropagation();
    this.activeSerialRow = row;
    this.serialDialogReadOnly = readOnly || this.isViewOnly || this.isPickConfirmed || row.alreadyPickedInBackend || !this.isStnSubmitted;
    this.pickAfterSerialSave = pickAfterSave;
    this.tempSelectedSerials = [...(row.serialNo || [])];
    this.serialSearchText = '';
    this.availableSerialOptions = this.buildDialogSerialOptions(row);
    this.serialDialogVisible = true;
    this.cdr.markForCheck();
  }

  private buildDialogSerialOptions(row: PickStnLineRow): StnSerialOption[] {
    const usedInOtherLines = this.getSerialsUsedByOtherLines(row.id);
    const serialMap = new Map<string, StnSerialOption>();
    const selectedSet = new Set(
      (row.serialNo || []).map(s => String(s).trim()).filter(Boolean)
    );

    const appendSerial = (raw: string) => {
      const serialNo = String(raw || '').trim();
      if (!serialNo || serialMap.has(serialNo)) return;
      serialMap.set(serialNo, {
        serialNo,
        usedByOtherLine: !this.serialDialogReadOnly && !selectedSet.has(serialNo) && usedInOtherLines.has(serialNo)
      });
    };

    (row.serialNo || []).forEach(appendSerial);
    (row.stnDetailSerials || []).forEach(appendSerial);

    return Array.from(serialMap.values());
  }

  private getSerialsUsedByOtherLines(excludeLineId: string): Set<string> {
    const used = new Set<string>();
    this.allLines.forEach(line => {
      if (line.id === excludeLineId) return;
      (line.serialNo || []).forEach(sn => used.add(sn));
    });
    return used;
  }

  isSerialTempSelected(serialNo: string): boolean {
    return this.tempSelectedSerials.includes(serialNo);
  }

  toggleSerialSelection(option: StnSerialOption): void {
    if (this.serialDialogReadOnly || option.usedByOtherLine) return;

    const idx = this.tempSelectedSerials.indexOf(option.serialNo);
    if (idx >= 0) {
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
      s => s.serialNo.toLowerCase() === term.toLowerCase() && !s.usedByOtherLine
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
      s => !s.usedByOtherLine && !this.tempSelectedSerials.includes(s.serialNo)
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
    if (!this.activeSerialRow || this.serialDialogReadOnly) {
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

    const targetRow = this.activeSerialRow;
    targetRow.serialNo = [...this.tempSelectedSerials];
    const shouldPick = this.pickAfterSerialSave && this.pendingLines.some(r => r.id === targetRow.id);

    this.closeSerialDialog();

    if (shouldPick) {
      this.moveRowsToPicked([targetRow]);
    } else {
      this.filteredPendingLines = [...this.filteredPendingLines];
      this.pickedLines = [...this.pickedLines];
      this.cdr.markForCheck();
    }
  }

  closeSerialDialog(): void {
    this.serialDialogVisible = false;
    this.serialDialogReadOnly = false;
    this.pickAfterSerialSave = false;
    this.activeSerialRow = null;
    this.availableSerialOptions = [];
    this.tempSelectedSerials = [];
    this.serialSearchText = '';
    this.cdr.markForCheck();
  }

  // --- Confirm Pick & Pack ---

  onConfirmPick(): void {
    if (this.isViewOnly || !this.stnDetails || !this.isStnSubmitted || this.isPickConfirmed || this.isSubmittingPick) {
      return;
    }

    const pickDateVal = this.pickStnForm.get('pickDate')?.value;
    if (!pickDateVal) {
      this.pickStnForm.get('pickDate')?.markAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.pickDateRequired', 'Pick Date & Time is required.'));
      return;
    }

    if (this.pendingLines.length > 0 || this.pickedLines.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.pickAllLinesBeforeConfirm', 'Please move all line items to the Picked list before confirming.')
      );
      return;
    }

    for (const line of this.pickedLines) {
      const qtyError = this.getPickQtyValidationError(line);
      if (qtyError) {
        this.utilityService.showWarn(qtyError);
        return;
      }
      const pickQty = Number(line.pickQty);
      if (line.requiresSerial && line.serialNo.length !== pickQty) {
        this.utilityService.showWarn(
          this.t('errorMessages.selectRequiredSerialsCount', 'Please select exactly {count} serial number(s) for {item}.', {
            count: pickQty,
            item: line.itemName
          })
        );
        return;
      }
    }

    this.confirmationService.confirm({
      key: 'pickStnConfirm',
      header: this.t('dialogs.confirmPickTitle', 'Confirm Pick'),
      message: this.t(
        'dialogs.confirmPickMessage',
        'Are you sure you want to confirm picking for all {count} line item(s)?',
        { count: this.pickedLines.length }
      ),
      icon: 'pi pi-check-circle',
      accept: () => this.submitPickToApi(pickDateVal)
    });
  }

  private submitPickToApi(pickDateVal: Date | string): void {
    if (!this.stnDetails) return;

    const payload: PickStnPayload = {
      pickDate: this.formatDateTimeForApi(pickDateVal),
      lines: this.pickedLines.map(line => ({
        id: line.id,
        pickQty: Number(line.pickQty),
        pickRemarks: (line.pickRemarks || '').trim(),
        serialNo: line.requiresSerial ? [...line.serialNo] : []
      }))
    };

    this.isSubmittingPick = true;
    this.cdr.markForCheck();

    this.stockService
      .pickStockTransfer(this.stnDetails.id, payload)
      .pipe(
        finalize(() => {
          this.isSubmittingPick = false;
          this.cdr.markForCheck();
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (res: any) => {
          this.isPickConfirmed = true;
          if (this.stnDetails) {
            this.stnDetails = {
              ...this.stnDetails,
              statusCode: res?.data?.status?.codeValue || 'Picked'
            };
          }
          this.pickStnForm.get('pickDate')?.disable({ emitEvent: false });
          this.pickedLines = this.pickedLines.map(line => ({
            ...line,
            alreadyPickedInBackend: true,
            selected: false
          }));
          this.utilityService.showSuccess(
            res?.message || this.t('info.stnPickedSuccess', 'STN line items picked successfully.')
          );
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          this.utilityService.showError(
            err?.error?.message ||
            err?.message ||
            this.t('errorMessages.failedToPickStn', 'Failed to pick STN line items.')
          );
        }
      });
  }

  onPack(): void {
    if (!this.canPack || !this.stnDetails?.id) return;
    this.router.navigate(['/inventory/stock-transfer/pack-stn/form'], {
      queryParams: { id: this.stnDetails.id },
      state: {
        info: {
          stnId: this.stnDetails.id,
          stnNo: this.stnDetails.stnNo,
          returnUrl: this.returnUrl || '/inventory/stock-transfer/generate-stn'
        }
      }
    });
  }

  onResetStaged(): void {
    if (this.isViewOnly || !this.hasSearched || this.isPickConfirmed) return;
    this.searchStnDetails(true);
  }

  onBack(): void {
    this.router.navigateByUrl(this.returnUrl || '/inventory/stock-transfer/pick-stn');
  }

  updateMaxDate(): void {
    this.maxDate = new Date();
  }

  private formatDateTimeForApi(dateInput: Date | string): string {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
}
