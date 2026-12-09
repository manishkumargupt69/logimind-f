import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
  computed,
  inject,
  signal,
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
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { CheckboxModule } from 'primeng/checkbox';

import {
  BAY_MASTER_ENDPOINT,
  HUB_INVENTORY_ENDPOINTS,
  LOCATION_ENDPOINTS,
} from '@/apiEndPoint';
import { TranslationService } from '@/core/i18n/translation.service';
import { SESSION_KEYS, SessionContextService } from '@/core/session/session-context.service';
import { UtilityService } from '@/layout/service/utility.service';
import { AdminService } from '@/pages/masterData/admin/admin.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import {
  SortableFilterColumn,
  SortableFilterTableComponent,
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

import { HubManagementService } from '../hub.service';
import {
  buildEligibleConsignmentColumns,
  extractEligibleConsignments,
  getInitialBranchData,
  mapBayOptions,
  mapBranchOption,
} from '../hub-loading/hub-loading.helpers';
import {
  HUB_LOADING_UOM,
  HubBayOption,
  HubBranchOption,
  HubEligibleConsignment,
} from '../hub-loading/hub-loading.models';

export interface TransferGhuItem {
  id: string;
  cnId: string;
  gcNumber: string;
  ghuName: string;
  ghuDescription: string;
  quantity: number;
  weight: number;
  goodsValue: number;
  selected: boolean;
}

export interface BayTransferPrefillData {
  toBayId?: string | null;
  remarks?: string;
  items: Partial<TransferGhuItem>[];
}

export interface BayTransferCnTransaction {
  id?: string;
  packageNumber?: string | null;
  weightUom?: string | null;
  bayNumber?: {
    id?: string;
    bayNumber?: string | null;
    type?: {
      codeValue?: string | null;
    } | null;
  } | null;
}

export interface TransferEligibleConsignment extends HubEligibleConsignment {
  hubCNInvId?: string;
  transactionId?: string;
  packageNumber?: string;
  bayId?: string | null;
  bayNumber?: string;
  bayType?: string;
  weightUom?: string;
  transactions?: BayTransferCnTransaction[];
}

export interface BayToBayTransferPayload {
  toBayId: string;
  ghuLabelSerial: string[];
  remarks: string;
}

@Component({
  selector: 'app-bay-transfer-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    TooltipModule,
    CheckboxModule,
    LazyDropdownComponent,
    SortableFilterTableComponent,
  ],
  templateUrl: './bay-transfer-form.component.html',
  styleUrl: './bay-transfer-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BayTransferFormComponent implements OnInit, OnChanges, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly utilityService = inject(UtilityService);
  private readonly hubService = inject(HubManagementService);
  private readonly adminService = inject(AdminService);
  private readonly translationService = inject(TranslationService);
  private readonly sessionCtx = inject(SessionContextService);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly destroy$ = new Subject<void>();

  @ViewChild(SortableFilterTableComponent)
  private eligibleTable?: SortableFilterTableComponent;

  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() isModal = false;
  @Input() prefillData: BayTransferPrefillData | null = null;
  @Output() transferSuccess = new EventEmitter<void>();
  @Output() cancelTransfer = new EventEmitter<void>();

  bayTransferForm!: FormGroup;

  isReadOnly = false;
  isEditMode = false;
  isSavingDraft = false;
  isLoadingDetail = false;
  transferId: string | null = null;
  returnUrl = '/operations/hub-management/bay-transfer';

  // Endpoints
  readonly LOCATION_ENDPOINTS = LOCATION_ENDPOINTS;
  readonly BAY_MASTER_ENDPOINT = BAY_MASTER_ENDPOINT;
  readonly endpoints = {
    location: LOCATION_ENDPOINTS.GET_ALL,
    bay: BAY_MASTER_ENDPOINT.GET_ALL,
    hubCnInv: HUB_INVENTORY_ENDPOINTS.GET_ALL,
  };

  readonly branchPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: {
      id: true,
      nameCode: true,
      branchName: true,
      branchCode: true,
    },
  };

  private branchOptions: HubBranchOption[] = [];
  selectedLocationBranchData = signal<HubBranchOption | null>(null);
  selectedSourceBayData = signal<HubBayOption | null>(null);
  selectedDestBayOption: HubBayOption | null = null;

  hasSearched = signal<boolean>(false);
  isSearching = signal<boolean>(false);

  eligibleColumns: SortableFilterColumn[] = [];
  eligibleConsignments = signal<TransferEligibleConsignment[]>([]);
  selectedCnIds = signal<Set<string>>(new Set());

  // Prefill GHU Items (used by modal prefill from Excess / Short screens)
  transferGhuList: TransferGhuItem[] = [];

  private cachedBayPayloadBranchId: string | null = null;
  private cachedBayPayload: Record<string, unknown> | null = null;

  readonly selectedConsignments = computed<TransferEligibleConsignment[]>(() => {
    const ids = this.selectedCnIds();
    return this.eligibleConsignments().filter((row) => ids.has(row.id));
  });

  readonly isAllEligibleSelected = computed<boolean>(() => {
    const rows = this.eligibleConsignments();
    const ids = this.selectedCnIds();
    return rows.length > 0 && rows.every((row) => ids.has(row.id));
  });

  readonly branchResponseTransform = (res: any): HubBranchOption[] => {
    const list = res?.data?.data || res?.data || [];
    return Array.isArray(list) ? list.map(mapBranchOption) : [];
  };

  readonly bayResponseTransform = (res: any): HubBayOption[] => mapBayOptions(res);

  readonly getEligibleRowClass = (row: TransferEligibleConsignment): string | null =>
    this.isRowSelected(row) ? 'selected-row' : null;

  private get currentBranchId(): string {
    const signalBranchId = this.sessionCtx.branchId();
    if (signalBranchId) {
      return signalBranchId;
    }
    return typeof localStorage !== 'undefined'
      ? localStorage.getItem(SESSION_KEYS.BRANCH_ID) || ''
      : '';
  }

  private get activeBranchId(): string {
    const formBranchId = (this.bayTransferForm?.get('branchId')?.value as string) || '';
    return formBranchId || this.currentBranchId;
  }

  private buildBayPayloadForBranch(branchId: string): Record<string, unknown> {
    return {
      sortOrder: 'asc',
      select: {
        id: true,
        bayNumber: true,
        branch: {
          select: {
            id: true,
            branchCode: true,
            branchName: true,
            bayNumber: true,
          },
        },
        type: {
          select: {
            codeValue: true,
          },
        },
      },
      ...(branchId ? { filters: { branchId } } : {}),
      limit: 100,
    };
  }

  get bayPayload(): Record<string, unknown> {
    const branchId = this.activeBranchId;
    if (!this.cachedBayPayload || this.cachedBayPayloadBranchId !== branchId) {
      this.cachedBayPayloadBranchId = branchId;
      this.cachedBayPayload = this.buildBayPayloadForBranch(branchId);
    }
    return this.cachedBayPayload;
  }

  get destinationBayPayload(): Record<string, unknown> {
    return this.bayPayload;
  }

  /**
   * Builds the hubCNInv/search-HubCNInv search payload matching hub-loading
   * with the mandatory `transactions: { some: {} }` filter.
   */
  buildCnSearchPayload(
    branchId: string,
    bayId?: string | null,
    cnGhu?: string | null
  ): Record<string, unknown> {
    const trimmedCnGhu = cnGhu?.trim();
    return {
      filters: {
        status: 'received',
        branchId,
        ...(bayId ? { bayId } : {}),
        transactions: {
          some: {},
        },
        ...(trimmedCnGhu
          ? {
              OR: [
                { docNumber: trimmedCnGhu },
                { transactions: { some: { packageNumber: trimmedCnGhu } } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        docNumber: true,
        docType: true,
        customerName: true,
        consignorName: true,
        consigneeName: true,
        consignorAddress: true,
        consigneeAddress: true,
        sourceBranchName: true,
        totalPackages: true,
        totalVolume: true,
        gcId: true,
        totalWeight: true,
        destinationBranchName: true,
        branch: {
          select: { nameCode: true },
        },
        nextLocation: {
          select: { nameCode: true },
        },
        transactions: {
          select: {
            id: true,
            packageNumber: true,
            bayNumber: {
              select: {
                id: true,
                bayNumber: true,
                type: {
                  select: {
                    codeValue: true,
                  },
                },
              },
            },
          },
        },
      },
    };
  }

  // Prefill table columns (used only when opened as modal with prefillData items)
  readonly transferColumns: SortableFilterColumn[] = [
    {
      key: 'selected',
      header: '',
      width: '50px',
      type: 'checkbox',
      showHeaderCheckbox: true,
      align: 'center',
    },
    {
      key: 'gcNumber',
      header: this.t('label.consignmentNo', 'Consignment / CN#'),
      sortable: true,
      filterable: true,
      width: '160px',
    },
    {
      key: 'ghuName',
      header: this.t('label.ghuName', 'GHU Name / Code'),
      sortable: true,
      filterable: true,
      width: '200px',
    },
    {
      key: 'ghuDescription',
      header: this.t('label.description', 'Description'),
      sortable: true,
      filterable: true,
    },
    {
      key: 'quantity',
      header: this.t('label.quantity', 'Quantity'),
      sortable: true,
      width: '100px',
      align: 'right',
      getValue: (row: TransferGhuItem) => String(row.quantity ?? 1),
    },
    {
      key: 'weight',
      header: this.t('label.weightKg', 'Weight (kg)'),
      sortable: true,
      width: '120px',
      align: 'right',
      getValue: (row: TransferGhuItem) => `${row.weight ?? 0} kg`,
    },
    {
      key: 'goodsValue',
      header: this.t('label.goodsValue', 'Goods Value'),
      sortable: true,
      width: '120px',
      align: 'right',
      getValue: (row: TransferGhuItem) => `₹${row.goodsValue ?? 0}`,
    },
    {
      key: 'status',
      header: this.t('label.status', 'Status'),
      width: '110px',
      align: 'center',
    },
    {
      key: 'actions',
      header: this.t('label.action', 'Action'),
      width: '70px',
      align: 'center',
    },
  ];

  private readonly navigationInfo: any;

  constructor() {
    const nav = this.router.getCurrentNavigation();
    this.navigationInfo =
      nav?.extras?.info ||
      (window.history.state?.info ?? window.history.state) ||
      {};
  }

  ngOnInit(): void {
    this.eligibleColumns = this.buildTransactionTableColumns();
    this.buildForm();
    this.loadInitialBranchIfPresent();

    if (this.isModal) {
      if (this.prefillData) {
        this.applyModalPrefill(this.prefillData);
      }
      return;
    }
    this.hydrateFromNavigation();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['prefillData'] && this.bayTransferForm) {
      this.applyModalPrefill(this.prefillData);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get isPrefillMode(): boolean {
    return this.isModal && this.transferGhuList.length > 0;
  }

  get selectedTransferCount(): number {
    return this.isPrefillMode
      ? this.selectedGhuItems.length
      : this.selectedConsignments().length;
  }

  private resolveInitialBranch(): { branchId: string; initialBranch: HubBranchOption | null } {
    const initialBranch = typeof localStorage !== 'undefined' ? getInitialBranchData() : null;
    const branchId = this.currentBranchId || initialBranch?.id || '';
    if (initialBranch && (!this.currentBranchId || initialBranch.id === this.currentBranchId)) {
      return { branchId, initialBranch };
    }
    return { branchId, initialBranch: null };
  }

  private buildForm(): void {
    const { branchId, initialBranch } = this.resolveInitialBranch();
    this.selectedLocationBranchData.set(initialBranch);
    if (initialBranch) {
      this.cacheBranchOption(initialBranch);
    }

    this.bayTransferForm = this.fb.group({
      branchId: [branchId, [Validators.required]],
      bayId: [''],
      toBayId: [null, [Validators.required]],
      remarks: [''],
      cnGhu: [''],
    });

    this.bayTransferForm
      .get('branchId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((nextBranchId: string) => {
        this.onBranchChanged(nextBranchId || '');
      });
  }

  private onBranchChanged(branchId: string): void {
    if (!branchId) {
      this.selectedLocationBranchData.set(null);
    } else if (
      !this.selectedLocationBranchData() ||
      this.selectedLocationBranchData()?.id !== branchId
    ) {
      const existing = this.branchOptions.find((b) => b.id === branchId);
      if (existing) {
        this.selectedLocationBranchData.set(existing);
      } else {
        this.fetchBranchDetails(branchId);
      }
    }

    this.selectedSourceBayData.set(null);
    this.selectedDestBayOption = null;
    this.bayTransferForm.patchValue({ bayId: '', toBayId: null }, { emitEvent: false });

    this.eligibleConsignments.set([]);
    this.selectedCnIds.set(new Set());
    this.hasSearched.set(false);
    this.cdr.markForCheck();
  }

  private loadInitialBranchIfPresent(): void {
    const branchId = (this.bayTransferForm?.get('branchId')?.value as string) || '';
    if (branchId) {
      this.fetchBranchDetails(branchId);
    }
  }

  private fetchBranchDetails(branchId: string): void {
    if (!branchId) return;
    this.adminService
      .getLocation({
        page: 1,
        limit: 10,
        filters: { id: branchId },
        select: { id: true, nameCode: true, branchName: true, branchCode: true },
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const match = res?.data?.data?.[0];
          if (!match) return;
          const updatedBranch = mapBranchOption(match);
          this.selectedLocationBranchData.set(updatedBranch);
          this.cacheBranchOption(updatedBranch);
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          console.error('Error fetching initial branch:', err);
        },
      });
  }

  private cacheBranchOption(option: HubBranchOption | null): void {
    if (option?.id && !this.branchOptions.some((b) => b.id === option.id)) {
      this.branchOptions.push(option);
    }
  }

  private applyModalPrefill(data: BayTransferPrefillData | null): void {
    this.isSavingDraft = false;
    this.selectedSourceBayData.set(null);
    this.selectedDestBayOption = null;

    const { branchId } = this.resolveInitialBranch();
    this.bayTransferForm.reset(
      {
        branchId,
        bayId: '',
        toBayId: null,
        remarks: '',
      },
      { emitEvent: false }
    );

    if (data && Array.isArray(data.items) && data.items.length > 0) {
      this.patchFormWithTransferDetail(data);
    } else {
      this.transferGhuList = [];
    }
    this.cdr.markForCheck();
  }

  private hydrateFromNavigation(): void {
    const info = this.navigationInfo || {};
    const initialValue = info['initialValue'] || {};
    const queryParamId = this.route.snapshot.queryParams['id'];
    const queryParamMode = this.route.snapshot.queryParams['mode'];

    this.isReadOnly = !!info['viewOnly'] || queryParamMode === 'view';
    this.isEditMode = queryParamMode === 'edit';
    const incomingReturnUrl = info['returnUrl'] || window.history.state?.info?.returnUrl;
    if (
      typeof incomingReturnUrl === 'string' &&
      incomingReturnUrl.startsWith('/operations/hub-management/bay-transfer')
    ) {
      this.returnUrl = incomingReturnUrl;
    } else {
      this.returnUrl = '/operations/hub-management/bay-transfer';
    }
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
    this.hubService
      .getBaytransferDetail(id, {})
      .pipe(takeUntil(this.destroy$))
      .subscribe({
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

    const patchBranchId = data.branchId || this.bayTransferForm.get('branchId')?.value || '';
    const patchSourceBayId = data.fromBayId || data.bayId || '';
    const patchToBayId = data.toBayId || data.destinationBayId || null;

    if (data.branch) {
      const mappedBranch = mapBranchOption(data.branch);
      this.selectedLocationBranchData.set(mappedBranch);
      this.cacheBranchOption(mappedBranch);
    }

    if (data.fromBay || data.bay) {
      const mappedSource = mapBayOptions({ data: [data.fromBay || data.bay] })[0] || null;
      this.selectedSourceBayData.set(mappedSource);
    }

    if (data.toBay || data.destinationBay) {
      this.selectedDestBayOption =
        mapBayOptions({ data: [data.toBay || data.destinationBay] })[0] || null;
    }

    this.bayTransferForm.patchValue(
      {
        branchId: patchBranchId,
        bayId: patchSourceBayId,
        toBayId: patchToBayId,
        remarks: data.remarks || '',
      },
      { emitEvent: false }
    );

    if (data.items && Array.isArray(data.items)) {
      this.transferGhuList = data.items.map((it: any, idx: number) => ({
        id: it.id || it.ghuId || `ghu-${idx}`,
        cnId: it.cnId || it.consignmentId || '',
        gcNumber: it.gcNumber || it.consignmentNo || it.cnNumber || '',
        ghuName: it.ghuName || it.ghuCode || it.code || '',
        ghuDescription: it.ghuDescription || it.article || '',
        quantity: Number(it.quantity ?? 1),
        weight: Number(it.weight ?? 0),
        goodsValue: Number(it.goodsValue ?? 0),
        selected: it.selected !== false,
      }));
    }

    if (this.isReadOnly) {
      this.bayTransferForm.disable({ emitEvent: false });
    }
  }

  // Dropdown Selection Handlers
  onLocationBranchSelect(option: HubBranchOption | null): void {
    this.selectedLocationBranchData.set(option || null);
    this.cacheBranchOption(option);
  }

  onSourceBaySelect(bay: HubBayOption | null): void {
    this.selectedSourceBayData.set(bay || null);
  }

  onDestBaySelect(bay: HubBayOption | null): void {
    this.selectedDestBayOption = bay || null;
    this.cdr.markForCheck();
  }

  // -------------------------------------------------------------
  // Inventory Search & CN Selection (Matching Hub Loading)
  // -------------------------------------------------------------
  searchInventory(silent = false): void {
    const branchId = (this.bayTransferForm.get('branchId')?.value as string) || '';
    if (!branchId) {
      this.bayTransferForm.get('branchId')?.markAsTouched();
      if (!silent) {
        this.utilityService.showWarn(
          this.t('errorMessages.selectLocationFirst', 'Please select a Location (Branch) first.')
        );
      }
      return;
    }

    const bayId = (this.bayTransferForm.get('bayId')?.value as string) || '';
    const cnGhu = (this.bayTransferForm.get('cnGhu')?.value as string) || '';
    const payload = this.buildCnSearchPayload(branchId, bayId, cnGhu);

    this.isSearching.set(true);
    this.hubService
      .geteligibleCnList(payload)
      .pipe(
        finalize(() => {
          this.isSearching.set(false);
          this.cdr.markForCheck();
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (response: unknown) => {
          this.eligibleConsignments.set(this.flattenAndSortTransactions(response));
          this.selectedCnIds.set(new Set());
          this.hasSearched.set(true);
        },
        error: (err: any) => {
          console.error('Bay transfer inventory fetch error:', err);
          this.utilityService.showError(
            err?.error?.message ||
              this.t(
                'errorMessages.failedToFetchInventory',
                'Failed to fetch inventory for selected location.'
              )
          );
          this.eligibleConsignments.set([]);
          this.selectedCnIds.set(new Set());
          this.hasSearched.set(true);
        },
      });
  }

  isRowSelected(row: TransferEligibleConsignment | null | undefined): boolean {
    return Boolean(row?.id && this.selectedCnIds().has(row.id));
  }

  onToggleAllEligible(checked: boolean): void {
    if (this.isReadOnly) return;
    const visibleRows: TransferEligibleConsignment[] =
      this.eligibleTable?.processedData?.map(
        (item) => item.row as TransferEligibleConsignment
      ) ?? this.eligibleConsignments();

    const nextIds = new Set(this.selectedCnIds());
    if (checked) {
      visibleRows.forEach((row) => {
        if (row?.id) nextIds.add(row.id);
      });
    } else {
      visibleRows.forEach((row) => {
        if (row?.id) nextIds.delete(row.id);
      });
    }

    this.selectedCnIds.set(nextIds);
    this.eligibleConsignments.update((rows) => [...rows]);
  }

  onEligibleRowClick(row: TransferEligibleConsignment): void {
    if (this.isReadOnly) return;
    this.setRowSelected(row, !this.isRowSelected(row));
  }

  onRowSelect(checked: boolean, row: TransferEligibleConsignment): void {
    if (this.isReadOnly) return;
    this.setRowSelected(row, Boolean(checked));
  }

  private setRowSelected(row: TransferEligibleConsignment, selected: boolean): void {
    if (!row?.id) return;
    const nextIds = new Set(this.selectedCnIds());
    if (selected) {
      nextIds.add(row.id);
    } else {
      nextIds.delete(row.id);
    }
    this.selectedCnIds.set(nextIds);
    this.eligibleConsignments.update((rows) => [...rows]);
  }

  // -------------------------------------------------------------
  // Prefill GHU Selection Logic (Modal mode from Excess/Short)
  // -------------------------------------------------------------
  toggleSelectAllGhus(selected: boolean): void {
    if (this.isReadOnly) return;
    this.transferGhuList.forEach((it) => (it.selected = selected));
    this.cdr.markForCheck();
  }

  onGhuSelectionChange(): void {
    this.cdr.markForCheck();
  }

  removeGhuItem(index: number): void {
    if (this.isReadOnly) return;
    this.transferGhuList.splice(index, 1);
    this.cdr.markForCheck();
  }

  get isAllGhusSelected(): boolean {
    return (
      this.transferGhuList.length > 0 &&
      this.transferGhuList.every((it) => it.selected)
    );
  }

  get selectedGhuItems(): TransferGhuItem[] {
    return this.transferGhuList.filter((item) => item.selected);
  }

  get totalSelectedWeight(): number {
    return this.selectedGhuItems.reduce(
      (sum, item) => sum + (Number(item.weight) || 0),
      0
    );
  }

  get totalSelectedQuantity(): number {
    return this.selectedGhuItems.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0),
      0
    );
  }

  get totalSelectedGoodsValue(): number {
    return this.selectedGhuItems.reduce(
      (sum, item) => sum + (Number(item.goodsValue) || 0),
      0
    );
  }

  extractGhuCode(item: TransferGhuItem): string {
    if (item.ghuName) {
      const match = item.ghuName.match(/\(([^)]+)\)/);
      if (match && match[1]) {
        return match[1].trim();
      }
      return item.ghuName.trim();
    }
    return item.id;
  }

  // -------------------------------------------------------------
  // Minimal Transfer Payload Builder & Submission (Save / Submit)
  // -------------------------------------------------------------
  private buildTransactionTableColumns(): SortableFilterColumn[] {
    const baseCols = buildEligibleConsignmentColumns(this.t.bind(this));
    const consigneeColIndex = baseCols.findIndex((col) => col.key === 'consigneeName');
    const visibleBaseCols =
      consigneeColIndex >= 0 ? baseCols.slice(0, consigneeColIndex + 1) : baseCols;
    const cnColIndex = visibleBaseCols.findIndex((col) => col.key === 'docNumber');
    const ghuCol: SortableFilterColumn = {
      key: 'packageNumber',
      header: this.t('label.ghuLabelSerial', 'GHU Label Serial'),
      width: '130px',
      minWidth: '110px',
      sortable: true,
      filterable: true,
      wrap: false,
    };
    const bayCol: SortableFilterColumn = {
      key: 'bayNumber',
      header: this.t('label.bayNumber', 'Bay Number'),
      width: '140px',
      minWidth: '120px',
      sortable: true,
      filterable: true,
      wrap: false,
    };
    const bayTypeCol: SortableFilterColumn = {
      key: 'bayType',
      header: this.t('label.bayType', 'Bay Type'),
      width: '120px',
      minWidth: '100px',
      sortable: true,
      filterable: true,
      wrap: false,
    };

    const insertAt = cnColIndex >= 0 ? cnColIndex + 1 : 1;
    return [
      ...visibleBaseCols.slice(0, insertAt),
      ghuCol,
      bayCol,
      bayTypeCol,
      ...visibleBaseCols.slice(insertAt),
    ];
  }

  private compareNatural(a: unknown, b: unknown): number {
    return String(a ?? '').localeCompare(String(b ?? ''), undefined, {
      numeric: true,
      sensitivity: 'base',
    });
  }

  flattenAndSortTransactions(response: unknown): TransferEligibleConsignment[] {
    const cnRecords = extractEligibleConsignments(response) as TransferEligibleConsignment[];
    const rows: TransferEligibleConsignment[] = [];

    cnRecords.forEach((cn) => {
      const txs = Array.isArray(cn?.transactions) ? cn.transactions : [];
      if (txs.length === 0) {
        rows.push({
          ...cn,
          hubCNInvId: cn.id,
          packageNumber: '',
          bayId: null,
          bayNumber: '-',
          bayType: '-',
        });
        return;
      }

      txs.forEach((tx, idx) => {
        const txId = String(tx?.id || '').trim();
        const packageNumber = String(tx?.packageNumber || '').trim();
        const bayNumber = String(tx?.bayNumber?.bayNumber || '').trim() || '-';
        const bayType = String(tx?.bayNumber?.type?.codeValue || '').trim() || '-';
        rows.push({
          ...cn,
          id: txId || `${cn.id}-${packageNumber || idx}`,
          hubCNInvId: cn.id,
          transactionId: txId,
          packageNumber,
          bayId: tx?.bayNumber?.id || null,
          bayNumber,
          bayType,
          weightUom: tx?.weightUom || cn.weightUom || HUB_LOADING_UOM.WEIGHT,
        });
      });
    });

    return rows.sort((a, b) => {
      const cnCmp = this.compareNatural(a.docNumber, b.docNumber);
      if (cnCmp !== 0) return cnCmp;
      const ghuCmp = this.compareNatural(a.packageNumber, b.packageNumber);
      if (ghuCmp !== 0) return ghuCmp;
      return this.compareNatural(a.transactionId || a.id, b.transactionId || b.id);
    });
  }

  private collectSelectedGhuSerials(): {
    serials: string[];
    missingSerialCns: string[];
  } {
    const serials = new Set<string>();
    const missingSerialCns = new Set<string>();

    if (this.isPrefillMode) {
      this.selectedGhuItems.forEach((item) => {
        const cn = String(item.gcNumber || item.cnId || item.id || '').trim();
        const serial = item.ghuName ? this.extractGhuCode(item) : '';
        if (!serial) {
          if (cn) missingSerialCns.add(cn);
          return;
        }
        serials.add(serial);
      });
    } else {
      this.selectedConsignments().forEach((row) => {
        const cn = String(
          row.docNumber || row.gcId || row.hubCNInvId || row.id || ''
        ).trim();
        const serial = String(row.packageNumber || '').trim();
        if (!serial) {
          if (cn) missingSerialCns.add(cn);
          return;
        }
        serials.add(serial);
      });
    }

    return {
      serials: Array.from(serials),
      missingSerialCns: Array.from(missingSerialCns),
    };
  }

  buildTransferPayload(formValue: {
    toBayId: string;
    remarks?: string;
  }): BayToBayTransferPayload {
    const { serials } = this.collectSelectedGhuSerials();
    return {
      toBayId: formValue.toBayId,
      ghuLabelSerial: serials,
      remarks: String(formValue.remarks || '').trim(),
    };
  }

  private validateBeforeTransfer(): boolean {
    if (this.bayTransferForm.invalid) {
      this.utilityService.showWarn(
        this.t('errorMessages.fillRequiredFields', 'Please fill all required fields.')
      );
      this.bayTransferForm.markAllAsTouched();
      return false;
    }

    if (this.selectedTransferCount === 0) {
      this.utilityService.showWarn(
        this.isPrefillMode
          ? this.t(
              'errorMessages.selectAtLeastOneGhu',
              'Please select at least one GHU item to transfer.'
            )
          : this.t(
              'errorMessages.selectAtLeastOneCn',
              'Please select at least one Consignment Note.'
            )
      );
      return false;
    }

    const { serials, missingSerialCns } = this.collectSelectedGhuSerials();
    if (missingSerialCns.length > 0) {
      this.utilityService.showError(
        this.t(
          'errorMessages.missingGhuSerialForCns',
          'GHU serial is missing for Consignment(s): {cns}',
          { cns: missingSerialCns.join(', ') }
        )
      );
      return false;
    }

    if (serials.length === 0) {
      this.utilityService.showError(
        this.t(
          'errorMessages.missingGhuSerialForCns',
          'GHU serial is missing for Consignment(s): {cns}',
          { cns: '-' }
        )
      );
      return false;
    }

    return true;
  }

  onSaveDraft(): void {
    if (!this.validateBeforeTransfer()) {
      return;
    }

    this.executeTransfer(this.bayTransferForm.getRawValue());
  }

  private executeTransfer(formValue: any): void {
    const payload = this.buildTransferPayload(formValue);
    if (!payload.ghuLabelSerial.length) {
      return;
    }

    this.isSavingDraft = true;
    this.cdr.markForCheck();

    this.hubService
      .bayToBayTransfer(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.isSavingDraft = false;
          this.utilityService.showSuccess(
            res?.message ||
              this.t('info.bayTransferSavedSuccess', 'Bay transfer saved successfully.')
          );
          if (this.isModal) {
            this.transferSuccess.emit();
          } else {
            this.navigateBack();
          }
        },
        error: (err: any) => {
          this.isSavingDraft = false;
          this.cdr.markForCheck();
          this.utilityService.showError(
            err?.error?.message ||
              this.t('errorMessages.errorSavingBayTransfer', 'Error saving Bay Transfer.')
          );
        },
      });
  }

  navigateBack(): void {
    const targetUrl =
      this.returnUrl &&
      typeof this.returnUrl === 'string' &&
      this.returnUrl.startsWith('/operations/hub-management/bay-transfer')
        ? this.returnUrl
        : '/operations/hub-management/bay-transfer';
    this.router.navigateByUrl(targetUrl);
  }

  onCancel(): void {
    if (this.isModal) {
      this.cancelTransfer.emit();
      return;
    }
    this.navigateBack();
  }
}
