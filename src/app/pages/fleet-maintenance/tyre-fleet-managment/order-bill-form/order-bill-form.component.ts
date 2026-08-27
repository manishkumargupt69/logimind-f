import {
  Component,
  OnInit,
  OnDestroy,
  OnChanges,
  SimpleChanges,
  Input,
  inject,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  signal,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormArray,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TyreFleetService } from '../tyre-fleet.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import {
  VENDOR_ENDPOINTS,
  LOCATION_ENDPOINTS,
  STORE_ENDPOINTS,
  TYRE_MASTER_ENDPOINTS,
} from '@/apiEndPoint';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CardModule } from 'primeng/card';
import { TooltipModule } from 'primeng/tooltip';
import { DatePicker } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { Textarea } from 'primeng/textarea';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

export type OrderType = 'Scrap' | 'Claim' | 'Remould';

export interface OrderBillTyreLine {
  tyreId: string;
  saleAmount?: number | null;
  claimAmount?: number | null;
  remarks: string;
  _tyreOption?: any; // cached for display
}

export interface OrderBillPayload {
  submit: boolean;
  vendorId: string;
  locationId: string;
  storeId: string;
  orderType: OrderType;
  noOfTyres: number;
  balanceQty: number;
  scrapDate: string;
  saleRemarks: string;
  tyres: Array<{ tyreId: string; saleAmount?: number | null; claimAmount?: number | null; remarks: string }>;
}

const ORDER_TYPE_OPTIONS: Array<{ label: string; value: OrderType }> = [
  { label: 'Scrap', value: 'Scrap' },
  { label: 'Claim', value: 'Claim' },
  { label: 'Remould', value: 'Remould' },
];

@Component({
  selector: 'app-order-bill-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LazyDropdownComponent,
    SortableFilterTableComponent,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    CardModule,
    TooltipModule,
    DatePicker,
    SelectModule,
    Textarea,
    ConfirmDialogModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './order-bill-form.component.html',
  styleUrl: './order-bill-form.component.scss',
})
export class OrderBillFormComponent implements OnInit, OnDestroy, OnChanges {
  @Input() editId: string | null = null;
  @Input() viewOnly = false;
  @Input() isViewMode = false;
  @Input() showActions = true;

  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private tyreFleetService = inject(TyreFleetService);
  private utilityService = inject(UtilityService);
  private cdr = inject(ChangeDetectorRef);
  private confirmationService = inject(ConfirmationService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private destroy$ = new Subject<void>();


  // Form + mode flags
  orderBillForm!: FormGroup;
  addTyreForm!: FormGroup;
  isEditMode = false;
  orderBillId: string | null = null;
  returnUrl = '/fleet-maintenance/tyre-fleet-managment';

  // Inline form state for adding tyre lines
  showAddTyreForm = false;
  submittingTyre = signal(false);
  tyresTableData: any[] = [];

  // Static order type options list
  readonly orderTypeOptions = ORDER_TYPE_OPTIONS;

  // Selected option caches for lazy dropdowns
  selectedVendorOption: any = null;
  selectedLocationOption: any = null;
  selectedStoreOption: any = null;

  // Tyre dialog lazy dropdown state
  selectedTyreOption: any = null;
  selectedTyreId: string | null = null;

  // Lazy dropdown endpoints
  readonly vendorEndpoint = VENDOR_ENDPOINTS.GET_ALL;
  readonly vendorPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true },
  };

  readonly locationEndpoint = LOCATION_ENDPOINTS.GET_ALL;
  readonly locationPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true },
  };

  // Derived: store payload changes when location changes
  get storePayload() {
    const locationId = this.orderBillForm?.get('locationId')?.value;
    return {
      page: 1,
      limit: 25,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      filters: locationId ? { locationId } : {},
      select: {
        storeName: true,
        id: true,
        location: { select: { nameCode: true } },
      },
    };
  }

  get storeEndpoint() {
    return STORE_ENDPOINTS.GET_ALL;
  }

  // Tyre search endpoint (filtered by storeId)
  get tyreEndpoint() {
    return TYRE_MASTER_ENDPOINTS.GET_ALL;
  }

  private getStatusFiltersForOrderType(rawOrderType: any): { stockStatus?: { code: string }; inventoryStatus?: { code: string } } {
    if (!rawOrderType) return {};
    const typeStr = (
      typeof rawOrderType === 'object'
        ? (rawOrderType.value ?? rawOrderType.code ?? rawOrderType.name ?? rawOrderType.label ?? '')
        : String(rawOrderType)
    )
      .trim()
      .toUpperCase();

    if (typeStr === 'SCRAP' || typeStr === 'SCRAPE') {
      return {
        // stockStatus: { code: 'AVL' },
        inventoryStatus: { code: 'SCM' },
      };
    }

    if (typeStr === 'CLAIM' || typeStr === 'CLAIMED') {
      return {
        // stockStatus: { code: 'AVL' },
        inventoryStatus: { code: 'WCM' },
      };
    }

    if (typeStr === 'REMOULD' || typeStr === 'REMOLD') {
      return {
        // stockStatus: { code: 'AVL' },
        inventoryStatus: { code: 'RMM' },
      };
    }

    return {};
  }

  get tyreSearchPayload() {
    const storeId = this.orderBillForm?.get('storeId')?.value;
    const orderType = this.orderBillForm?.get('orderType')?.value;
    const filters: any = {};
    if (storeId) {
      filters.currentStoreId = storeId;
    }
    const statusFilters = this.getStatusFiltersForOrderType(orderType);
    if (statusFilters.stockStatus) {
      filters.stockStatus = statusFilters.stockStatus;
    }
    if (statusFilters.inventoryStatus) {
      filters.inventoryStatus = statusFilters.inventoryStatus;
    }
    return {
      page: 1,
      limit: 10,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      select: {
        id: true,
        tyreNumber: true,
        make: true,
        model: true,
        size: true,
        totalKms: true,
        currentDepth: true,
        purchaseDate: true,
        currentCost: true,
        purchaseCost: true,
        life: true,
        stockStatus: {
          select: {
            id: true,
            status: true,
            nameCode: true,
            code: true,
          },
        },
        inventoryStatus: {
          select: {
            id: true,
            status: true,
            nameCode: true,
            code: true,
          },
        },
      },
      filters,
    };
  }

  // Computed values
  get tyresArray(): FormArray {
    return this.orderBillForm.get('tyres') as FormArray;
  }

  get noOfTyres(): number {
    return this.orderBillForm.get('noOfTyres')?.value ?? 0;
  }

  get tyresCount(): number {
    return this.tyresArray?.length ?? 0;
  }

  get balanceQty(): number {
    return Math.max(0, this.noOfTyres - this.tyresCount);
  }

  /** User can submit (noOfTyres === tyres.length && noOfTyres > 0) */
  get canSubmit(): boolean {
    return this.noOfTyres > 0 && this.tyresCount === this.noOfTyres;
  }

  // Tyre option response transform for lazy dropdown (display tyreNumber)
  tyreResponseTransform = (res: any) => {
    const data = res?.data?.data || res?.data || res || [];
    return data.map((item: any) => ({
      ...item,
      displayLabel: item.tyreNumber
        ? `${item.tyreNumber}${item.model ? ' - ' + item.model : ''}${item.size ? ' (' + item.size + ')' : ''}`
        : item.id,
    }));
  };

  tyreTableColumns: SortableFilterColumn[] = [];

  constructor() {
    const nav = this.router.getCurrentNavigation();
    const info = nav?.extras?.info || window.history.state?.info;
    if (info?.viewOnly) {
      this.viewOnly = true;
    }
    if (info?.returnUrl) {
      this.returnUrl = info.returnUrl;
    }
    const initialValue = info?.initialValue || null;
    if (initialValue && initialValue.id) {
      this.isEditMode = true;
      this.orderBillId = initialValue.id;
    }

    this.initForm();
    this.initAddTyreForm();
  }

  get isScrapOrderType(): boolean {
    const raw = this.orderBillForm?.get('orderType')?.value;
    if (!raw) return false;
    const str = (
      typeof raw === 'object'
        ? (raw.value ?? raw.label ?? raw.name ?? raw.code ?? '')
        : String(raw)
    )
      .trim()
      .toUpperCase();
    return str === 'SCRAP' || str === 'SCRAPE';
  }

  updateTyreTableColumns(): void {
    const columns: SortableFilterColumn[] = [
      { key: 'tyreId', header: this.t('label.tyreNumber', 'Tyre #'), sortable: true, filterable: true },
      { key: '_make', header: this.t('label.make', 'Make'), sortable: false, filterable: false },
      { key: '_model', header: this.t('label.model', 'Model'), sortable: false, filterable: false },
      { key: '_size', header: this.t('label.size', 'Size'), sortable: false, filterable: false },
      { key: '_stockStatus', header: this.t('label.stockStatus', 'Stock Status'), sortable: false, filterable: false },
      { key: '_inventoryStatus', header: this.t('label.inventoryStatus', 'Inventory Status'), sortable: false, filterable: false },
      { key: '_currentCost', header: this.t('label.currentCost', 'Current Cost'), sortable: false, filterable: false },
      { key: '_purchaseCost', header: this.t('label.purchaseCost', 'Purchase Cost'), sortable: false, filterable: false },
      { key: '_totalKms', header: this.t('label.totalKms', 'Total Kms'), sortable: false, filterable: false },
    ];

    if (this.isScrapOrderType) {
      columns.push({
        key: 'saleAmount',
        header: this.t('label.saleAmount', 'Sale Amount'),
        sortable: true,
        filterable: true,
      });
    }

    columns.push({
      key: 'remarks',
      header: this.t('label.remarks', 'Remarks'),
      sortable: true,
      filterable: true,
    });

    this.tyreTableColumns = columns;
    this.cdr.markForCheck();
  }

  ngOnInit(): void {
    if (this.editId && this.editId !== 'form') {
      this.orderBillId = this.editId;
      if (!this.viewOnly && !this.isViewMode) {
        this.isEditMode = true;
      }
    }
    if (this.isViewMode) {
      this.viewOnly = true;
    }
    if (this.viewOnly && this.orderBillForm) {
      this.orderBillForm.disable();
    }

    this.updateTyreTableColumns();
    this.syncBalanceQty();

    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((queryParams) => {
      if (queryParams['viewOnly'] === 'true') {
        this.viewOnly = true;
        if (this.orderBillForm) {
          this.orderBillForm.disable();
        }
      }
    });

    this.route.params.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const id = params['id'] || this.editId || this.orderBillId;
      if (id && id !== 'form') {
        this.orderBillId = id;
        if (!this.viewOnly && !this.isViewMode) {
          this.isEditMode = true;
        }
        this.loadDetail(id);
      }
    });

    if (this.orderBillId && this.orderBillId !== 'form') {
      this.loadDetail(this.orderBillId);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['editId'] && this.editId && this.editId !== 'form') {
      this.orderBillId = this.editId;
      if (!this.viewOnly && !this.isViewMode) {
        this.isEditMode = true;
      }
      this.loadDetail(this.editId);
    }
    if (changes['viewOnly'] || changes['isViewMode']) {
      if (this.viewOnly || this.isViewMode) {
        this.viewOnly = true;
        if (this.orderBillForm) {
          this.orderBillForm.disable();
        }
      }
    }
  }

  initForm(): void {
    this.orderBillForm = this.fb.group({
      vendorId: [null, Validators.required],
      locationId: [null, Validators.required],
      storeId: [{ value: null, disabled: true }, Validators.required],
      orderType: [null, Validators.required],
      noOfTyres: [null, [Validators.required, Validators.min(1)]],
      balanceQty: [{ value: 0, disabled: true }],
      scrapDate: [null, Validators.required],
      saleRemarks: [''],
      tyres: this.fb.array([]),
    });

    if (this.viewOnly) {
      this.orderBillForm.disable();
    }

    // Keep balanceQty display in sync when noOfTyres changes
    this.orderBillForm.get('noOfTyres')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.syncBalanceQty());

    // Enable/disable storeId based on locationId
    this.orderBillForm.get('locationId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((locationId) => {
        const storeIdCtrl = this.orderBillForm.get('storeId');
        if (locationId) {
          if (!this.viewOnly) {
            storeIdCtrl?.enable();
          }
        } else {
          storeIdCtrl?.disable();
          storeIdCtrl?.setValue(null);
        }
      });

    // Enable/disable addTyreForm's tyreId control based on storeId and orderType
    const updateTyreDropdownState = () => {
      const storeId = this.orderBillForm.get('storeId')?.value;
      const orderType = this.orderBillForm.get('orderType')?.value;
      const tyreIdCtrl = this.addTyreForm?.get('tyreId');

      if (storeId && orderType) {
        tyreIdCtrl?.enable();
      } else {
        tyreIdCtrl?.disable();
        tyreIdCtrl?.setValue(null);
      }
    };

    this.orderBillForm.get('storeId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => updateTyreDropdownState());

    this.orderBillForm.get('orderType')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        updateTyreDropdownState();
        this.updateSaleAmountValidation();
        this.addTyreForm?.get('tyreId')?.setValue(null);
        this.selectedTyreOption = null;
        this.selectedTyreId = null;
        this.updateTyreTableColumns();
        this.cdr.markForCheck();
      });
  }

  initAddTyreForm(): void {
    const isScrap = this.isScrapOrderType;
    this.addTyreForm = this.fb.group({
      tyreId: [{ value: null, disabled: true }, Validators.required],
      saleAmount: [null, isScrap ? [Validators.required, Validators.min(0)] : [Validators.min(0)]],
      remarks: [''],
    });
  }

  private updateSaleAmountValidation(): void {
    const isScrap = this.isScrapOrderType;
    const addSaleAmountCtrl = this.addTyreForm?.get('saleAmount');
    if (addSaleAmountCtrl) {
      if (isScrap) {
        addSaleAmountCtrl.setValidators([Validators.required, Validators.min(0)]);
      } else {
        addSaleAmountCtrl.clearValidators();
        addSaleAmountCtrl.setValidators([Validators.min(0)]);
      }
      addSaleAmountCtrl.updateValueAndValidity({ emitEvent: false });
    }

    this.tyresArray?.controls.forEach((ctrl) => {
      const rowSaleAmountCtrl = ctrl.get('saleAmount');
      if (rowSaleAmountCtrl) {
        if (isScrap) {
          rowSaleAmountCtrl.setValidators([Validators.required, Validators.min(0)]);
        } else {
          rowSaleAmountCtrl.clearValidators();
          rowSaleAmountCtrl.setValidators([Validators.min(0)]);
        }
        rowSaleAmountCtrl.updateValueAndValidity({ emitEvent: false });
      }
    });

    this.tyresArray?.updateValueAndValidity({ emitEvent: false });
    this.orderBillForm?.updateValueAndValidity({ emitEvent: false });
  }

  get currentOrderType(): OrderType | null {
    return this.orderBillForm?.get('orderType')?.value;
  }

  private syncBalanceQty(): void {
    this.orderBillForm.get('balanceQty')?.setValue(this.balanceQty, { emitEvent: false });
    this.tyresTableData = [...this.tyresArray.controls];
    this.cdr.markForCheck();
  }

  loadDetail(id: string): void {
    this.tyreFleetService.getOrderBillDetail(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const data = res?.data?.data || res?.data || res;
          if (data) this.patchFormValues(data);
        },
      });
  }

  patchFormValues(data: any): void {
    // Cache selected option data for lazy dropdowns
    if (data.vendor) {
      this.selectedVendorOption = { id: data.vendor.id, nameCode: data.vendor.nameCode };
    }
    if (data.location) {
      this.selectedLocationOption = { id: data.location.id, nameCode: data.location.nameCode };
    }
    if (data.store) {
      this.selectedStoreOption = { id: data.store.id, storeName: data.store.storeName };
    }

    this.orderBillForm.patchValue({
      vendorId: data.vendorId,
      locationId: data.locationId,
      storeId: data.storeId,
      orderType: data.orderType,
      noOfTyres: data.noOfTyres,
      scrapDate: data.scrapDate ? new Date(data.scrapDate) : null,
      saleRemarks: data.saleRemarks ?? '',
    });

    if (data.locationId && !this.viewOnly) {
      this.orderBillForm.get('storeId')?.enable();
    }

    if (data.tyres && Array.isArray(data.tyres)) {
      const tyresArray = this.orderBillForm.get('tyres') as FormArray;
      tyresArray.clear();
      const isScrap = this.isScrapOrderType;
      data.tyres.forEach((tyre: any) => {
        const tyreOpt = tyre.tyre ? {
          ...tyre.tyre,
          displayLabel: tyre.tyre.tyreNumber
            ? `${tyre.tyre.tyreNumber}${tyre.tyre.model ? ' - ' + tyre.tyre.model : ''}${tyre.tyre.size ? ' (' + tyre.tyre.size + ')' : ''}`
            : tyre.tyre.id
        } : { id: tyre.tyreId };

        const saleAmountVal = tyre.saleAmount ?? tyre.claimAmount ?? null;
        const saleAmountValidators = isScrap ? [Validators.required, Validators.min(0)] : [Validators.min(0)];

        const group = this.fb.group({
          tyreId: [tyre.tyreId, Validators.required],
          saleAmount: [saleAmountVal, saleAmountValidators],
          remarks: [tyre.remarks ?? ''],
          _tyreOption: [tyre._tyreOption ?? tyreOpt],
        });
        if (this.viewOnly) {
          group.disable();
        }
        tyresArray.push(group);
      });
    }

    this.updateSaleAmountValidation();
    this.syncBalanceQty();
    this.updateTyreTableColumns();
    this.cdr.markForCheck();
  }

  // ── Location change → clear store & tyres ──────────────────────────────────

  onLocationChange(): void {
    this.orderBillForm.patchValue({ storeId: null });
    this.selectedStoreOption = null;
    this.tyresArray.clear();
    this.syncBalanceQty();
  }

  onStoreChange(): void {
    this.tyresArray.clear();
    this.syncBalanceQty();
  }

  // ── Add Tyre Form Spacing / Logic ──────────────────────────────────────────
  toggleAddTyreForm(): void {
    this.showAddTyreForm = !this.showAddTyreForm;
    if (this.showAddTyreForm) {
      const storeId = this.orderBillForm.get('storeId')?.value;
      const orderType = this.orderBillForm.get('orderType')?.value;
      this.addTyreForm.reset({
        tyreId: { value: null, disabled: !(storeId && orderType) },
        saleAmount: null,
        remarks: ''
      });
      this.updateSaleAmountValidation();
      this.selectedTyreOption = null;
      this.selectedTyreId = null;
    }
    this.cdr.markForCheck();
  }

  onTyreSelect(option: any): void {
    this.selectedTyreOption = option;
    this.selectedTyreId = option?.id ?? null;
  }

  confirmAddTyre(): void {
    this.updateSaleAmountValidation();
    if (this.addTyreForm.invalid) {
      this.addTyreForm.markAllAsTouched();
      return;
    }

    const { tyreId, saleAmount, remarks } = this.addTyreForm.getRawValue();

    // Prevent duplicate tyres
    const alreadyAdded = this.tyresArray.controls.some(
      (ctrl) => ctrl.get('tyreId')?.value === tyreId
    );
    if (alreadyAdded) {
      this.utilityService.showWarn(
        this.t('errorMessages.tyreDuplicate', 'This tyre has already been added.')
      );
      return;
    }

    const isScrap = this.isScrapOrderType;
    const saleAmountVal = isScrap ? saleAmount : (saleAmount ?? null);
    const saleAmountValidators = isScrap ? [Validators.required, Validators.min(0)] : [Validators.min(0)];

    this.tyresArray.push(
      this.fb.group({
        tyreId: [tyreId, Validators.required],
        saleAmount: [saleAmountVal, saleAmountValidators],
        remarks: [remarks ?? ''],
        _tyreOption: [this.selectedTyreOption],
      })
    );

    this.syncBalanceQty();
    // Do not hide the form, just clear fields for the next tyre
    const storeId = this.orderBillForm.get('storeId')?.value;
    const orderType = this.orderBillForm.get('orderType')?.value;
    this.addTyreForm.reset({
      tyreId: { value: null, disabled: !(storeId && orderType) },
      saleAmount: null,
      remarks: ''
    });
    this.updateSaleAmountValidation();
    this.selectedTyreOption = null;
    this.selectedTyreId = null;
    this.cdr.markForCheck();
  }

  removeTyreLine(index: number): void {
    this.tyresArray.removeAt(index);
    this.syncBalanceQty();
  }

  getTyreLabel(ctrl: any): string {
    const opt = ctrl.get('_tyreOption')?.value;
    return opt?.displayLabel || opt?.tyreNumber || ctrl.get('tyreId')?.value || '';
  }

  get selectedTyreStockStatusText(): string {
    return (
      this.selectedTyreOption?.stockStatus?.nameCode ??
      this.selectedTyreOption?.stockStatus?.status ??
      '—'
    );
  }

  get selectedTyreInventoryStatusText(): string {
    return (
      this.selectedTyreOption?.inventoryStatus?.nameCode ??
      this.selectedTyreOption?.inventoryStatus?.status ??
      '—'
    );
  }

  /** Read a tyre info field from the cached _tyreOption on a row FormGroup */
  getTyreInfo(ctrl: any, field: string): string {
    const opt = ctrl.get('_tyreOption')?.value;
    if (!opt) return '—';
    switch (field) {
      case '_make': return opt.make ?? '—';
      case '_model': return opt.model ?? '—';
      case '_size': return opt.size ?? '—';
      case '_status': return opt.stockStatus?.nameCode ?? opt.stockStatus?.status ?? opt.status?.codeValue ?? '—';
      case '_stockStatus': return opt.stockStatus?.nameCode ?? opt.stockStatus?.status ?? opt.status?.codeValue ?? '—';
      case '_inventoryStatus': return opt.inventoryStatus?.nameCode ?? opt.inventoryStatus?.status ?? '—';
      case '_currentCost': return opt.currentCost != null ? String(opt.currentCost) : '—';
      case '_purchaseCost': return opt.purchaseCost != null ? String(opt.purchaseCost) : '—';
      case '_totalKms': return opt.totalKms != null ? String(opt.totalKms) : '—';
      default: return '—';
    }
  }

  // ── Save / Submit ───────────────────────────────────────────────────────────

  private buildPayload(submit: boolean): OrderBillPayload {
    const raw = this.orderBillForm.getRawValue();
    const scrapDate = raw.scrapDate instanceof Date
      ? raw.scrapDate.toISOString().split('T')[0]
      : raw.scrapDate;
    const isScrap = this.isScrapOrderType;

    return {
      submit,
      vendorId: raw.vendorId,
      locationId: raw.locationId,
      storeId: raw.storeId,
      orderType: raw.orderType,
      noOfTyres: raw.noOfTyres ?? 0,
      balanceQty: this.balanceQty,
      scrapDate,
      saleRemarks: raw.saleRemarks ?? '',
      tyres: (raw.tyres ?? []).map((t: any) => {
        const item: any = {
          tyreId: t.tyreId,
          remarks: t.remarks ?? '',
        };
        if (t.saleAmount != null) {
          item.saleAmount = t.saleAmount;
        }
        return item;
      }),
    };
  }

  save(): void {
    this.updateSaleAmountValidation();
    if (this.orderBillForm.invalid) {
      this.orderBillForm.markAllAsTouched();
      this.utilityService.showError(
        this.t('errorMessages.formInvalid', 'Please fill all required fields correctly.')
      );
      return;
    }
    this.submitForm(false);
  }

  submitOrder(): void {
    this.updateSaleAmountValidation();
    if (this.tyresCount !== this.noOfTyres) {
      this.utilityService.showError(
        this.t(
          'errorMessages.tyreCountMismatch',
          'Number of tyres must equal the tyre list count before submitting.'
        )
      );
      return;
    }
    if (this.orderBillForm.invalid) {
      this.orderBillForm.markAllAsTouched();
      this.utilityService.showError(
        this.t('errorMessages.formInvalid', 'Please fill all required fields correctly.')
      );
      return;
    }

    this.confirmationService.confirm({
      message: this.t(
        'dialogs.confirmSubmitOrder',
        'Do you really want to submit this tyre order?'
      ),
      header: this.t('dialogs.confirmSubmitHeader', 'Confirm Submit'),
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.submitForm(true);
      },
    });
  }

  private submitForm(submit: boolean): void {
    const payload = this.buildPayload(submit);

    if (this.isEditMode && this.orderBillId) {
      this.tyreFleetService.updateOrderBill(this.orderBillId, payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res) => {
            this.utilityService.showSuccess(
              res?.message || this.t('messages.updateSuccess', 'Order bill updated successfully.')
            );
            this.cancel();
          },
          error: (err) => {
            this.utilityService.showError(
              err?.error?.message || this.t('messages.updateError', 'Error updating order bill.')
            );
          },
        });
    } else {
      this.tyreFleetService.addOrderBill(payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res) => {
            this.utilityService.showSuccess(
              res?.message || this.t('messages.addSuccess', 'Order bill created successfully.')
            );
            this.cancel();
          },
          error: (err) => {
            this.utilityService.showError(
              err?.error?.message || this.t('messages.addError', 'Error creating order bill.')
            );
          },
        });
    }
  }

  cancel(): void {
    this.router.navigateByUrl(this.returnUrl);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
