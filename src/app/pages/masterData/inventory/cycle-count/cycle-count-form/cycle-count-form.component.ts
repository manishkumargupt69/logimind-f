import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { PanelModule } from 'primeng/panel';
import { TagModule } from 'primeng/tag';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService } from 'primeng/api';

import { TranslationService } from '@/core/i18n/translation.service';
import { SessionContextService } from '@/core/session/session-context.service';
import { UtilityService } from '@/layout/service/utility.service';
import {
  SortableFilterColumn,
  SortableFilterTableComponent
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import {
  CycleCountDetailItem,
  CycleCountDetailRecord,
  CycleCountDueItem,
  CycleCountDueItemsData,
  CycleCountDueItemsRequest,
  CycleCountSubmitItem,
  CycleCountSubmitRequest,
  InventoryService
} from '../../inventory.service';

interface LookupOption {
  id: string;
  nameCode?: string;
  storeName?: string;
  code?: string;
}

@Component({
  selector: 'app-cycle-count-form',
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
    InputNumberModule,
    InputTextModule,
    PanelModule,
    TagModule,
    ToggleSwitchModule,
    TooltipModule,
    LazyDropdownComponent,
    SortableFilterTableComponent
  ],
  templateUrl: './cycle-count-form.component.html',
  styleUrl: './cycle-count-form.component.scss'
})
export class CycleCountFormComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly inventoryService = inject(InventoryService);
  private readonly utilityService = inject(UtilityService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly sessionCtx = inject(SessionContextService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private readonly destroy$ = new Subject<void>();
  private readonly navigationInfo: Record<string, unknown>;

  readonly dropdownEndpoints = this.inventoryService.cycleCountDropdownEndpoints;

  readonly locationPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true }
  };

  readonly inventoryStatusPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true, usable: true }
  };

  readonly stockStatusPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true, status: true, code: true }
  };

  storePayload: Record<string, unknown> = this.buildStorePayload(null);

  selectedLocationOption: LookupOption | null = null;
  selectedStoreOption: LookupOption | null = null;

  bulkInventoryStatusId: string | null = null;
  bulkInventoryStatusOption: LookupOption | null = null;
  bulkStockStatusId: string | null = null;
  bulkStockStatusOption: LookupOption | null = null;

  returnUrl = '/masterData/inventory/cycle-count';
  cycleCountId: string | null = null;

  readonly viewOnly = signal(false);
  readonly isFetchingDueItems = signal(false);
  readonly isLoadingDetail = signal(false);
  readonly isSubmitting = signal(false);
  readonly hasFetched = signal(false);
  readonly dueMeta = signal<Omit<CycleCountDueItemsData, 'items'> | null>(null);
  readonly tableRows = signal<FormGroup[]>([]);
  readonly selectedCount = signal(0);
  readonly totalCountedQty = signal(0);

  readonly activeBlindCount = computed<boolean>(() => {
    if (this.viewOnly()) {
      return false;
    }
    const meta = this.dueMeta();
    if (meta) {
      return !!meta.blindCount;
    }
    return !!this.cycleCountForm?.get('blindCount')?.value;
  });

  readonly allSelected = computed<boolean>(() => {
    const rows = this.tableRows();
    return rows.length > 0 && this.selectedCount() === rows.length;
  });

  readonly tableColumns = computed<SortableFilterColumn[]>(() => {
    this.translationService.languageAppliedVersion();
    const isReadOnly = this.viewOnly();

    const cols: SortableFilterColumn[] = [];

    if (!isReadOnly) {
      cols.push({
        key: 'selected',
        header: '',
        type: 'checkbox',
        showHeaderCheckbox: true,
        sortable: false,
        filterable: false,
        width: '3rem',
        minWidth: '3rem',
        align: 'center',
        frozen: 'left'
      });
    }

    cols.push(
      {
        key: 'itemCode',
        header: this.t('label.itemCode', 'Item Code'),
        minWidth: '10rem',
        sortable: true,
        filterable: true,
        frozen: 'left',
        getValue: (row: FormGroup) => String(row.get('itemCode')?.value ?? '')
      },
      {
        key: 'itemName',
        header: this.t('label.itemName', 'Item Name'),
        minWidth: '15rem',
        sortable: true,
        filterable: true,
        getValue: (row: FormGroup) => String(row.get('itemName')?.value ?? '')
      },
      {
        key: 'uom',
        header: this.t('label.uom', 'UOM'),
        minWidth: '5.5rem',
        align: 'center',
        sortable: true,
        filterable: true,
        getValue: (row: FormGroup) => String(row.get('uom')?.value ?? '-')
      }
    );

    if (!isReadOnly) {
      cols.push(
        {
          key: 'itemGroupName',
          header: this.t('label.itemGroup', 'Item Group'),
          minWidth: '11rem',
          sortable: true,
          filterable: true,
          getValue: (row: FormGroup) => String(row.get('itemGroupName')?.value ?? '-')
        },
        {
          key: 'itemSubGroupName',
          header: this.t('label.itemSubGroup', 'Item Sub Group'),
          minWidth: '10rem',
          sortable: true,
          filterable: true,
          getValue: (row: FormGroup) => String(row.get('itemSubGroupName')?.value ?? '-')
        },
        {
          key: 'classification',
          header: this.t('label.fsnAbc', 'FSN-ABC'),
          minWidth: '9.5rem',
          sortable: true,
          filterable: true,
          getValue: (row: FormGroup) => {
            const fsnAbc = row.get('fsn_abc')?.value || '';
            const abc = row.get('abcCategory')?.value || '';
            const fsn = row.get('fsnCategory')?.value || '';
            return [fsnAbc, abc, fsn].filter(Boolean).join(' ');
          }
        },
        {
          key: 'countStatus',
          header: this.t('label.countStatus', 'Status'),
          minWidth: '10.5rem',
          sortable: true,
          filterable: true,
          getValue: (row: FormGroup) => this.getDueStatusLabel(row)
        },
        {
          key: 'nextDueDate',
          header: this.t('label.nextDueDate', 'Next Due Date'),
          minWidth: '9.5rem',
          sortable: true,
          filterable: true,
          getValue: (row: FormGroup) => this.formatDisplayDate(row.get('nextDueDate')?.value)
        }
      );
    }

    if (!this.activeBlindCount()) {
      cols.push({
        key: 'systemQty',
        header: this.t('label.systemQty', 'System Qty'),
        minWidth: '7rem',
        align: 'right',
        sortable: true,
        filterable: false,
        getValue: (row: FormGroup) => {
          const val = row.get('systemQty')?.value;
          return val !== null && val !== undefined ? String(val) : '-';
        }
      });
    }

    cols.push(
      {
        key: 'countedQty',
        header: this.t('label.countedQty', 'Counted Qty'),
        minWidth: '8.5rem',
        sortable: false,
        filterable: false,
        getValue: (row: FormGroup) => {
          const val = row.get('countedQty')?.value;
          return val !== null && val !== undefined ? String(val) : '';
        }
      },
      {
        key: 'inventoryStatusId',
        header: this.t('label.inventoryStatus', 'Inventory Status'),
        minWidth: '12.5rem',
        sortable: false,
        filterable: false,
        getValue: (row: FormGroup) => String(row.get('_inventoryStatusOption')?.value?.nameCode ?? '')
      },
      {
        key: 'stockStatusId',
        header: this.t('label.stockStatus', 'Stock Status'),
        minWidth: '12.5rem',
        sortable: false,
        filterable: false,
        getValue: (row: FormGroup) => String(row.get('_stockStatusOption')?.value?.nameCode ?? '')
      },
      {
        key: 'remarks',
        header: this.t('label.remarks', 'Remarks'),
        minWidth: '12rem',
        sortable: false,
        filterable: false,
        getValue: (row: FormGroup) => String(row.get('remarks')?.value ?? '')
      }
    );

    return cols;
  });

  readonly getRowClass = (row: FormGroup): Record<string, boolean> => ({
    'cycle-count-row--selected': !this.viewOnly() && !!row.get('selected')?.value
  });

  cycleCountForm!: FormGroup;

  get itemsFormArray(): FormArray<FormGroup> {
    return this.cycleCountForm.get('items') as FormArray<FormGroup>;
  }

  constructor() {
    const nav = this.router.getCurrentNavigation();
    this.navigationInfo =
      (nav?.extras?.info as Record<string, unknown>) ||
      (window.history.state?.info as Record<string, unknown>) ||
      {};
  }

  ngOnInit(): void {
    this.initForm();
    this.hydrateNavigationContext();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.cycleCountForm = this.fb.group({
      locationId: [null as string | null, Validators.required],
      storeId: [null as string | null, Validators.required],
      blindCount: [true],
      includeZeroStock: [false],
      remarks: [''],
      items: this.fb.array<FormGroup>([])
    });
  }

  private hydrateNavigationContext(): void {
    const info = this.navigationInfo;
    const isView = !!info['viewOnly'] || this.route.snapshot.queryParamMap.get('viewOnly') === 'true';
    this.viewOnly.set(isView);

    if (typeof info['returnUrl'] === 'string' && info['returnUrl']) {
      this.returnUrl = info['returnUrl'];
    }

    const initialValue = (info['initialValue'] as CycleCountDetailRecord | undefined) || null;
    const routeId = this.route.snapshot.paramMap.get('id') || this.route.snapshot.queryParamMap.get('id');
    this.cycleCountId = initialValue?.id || routeId || null;

    if (isView && this.cycleCountId) {
      const hasEmbeddedItems = !!(
        initialValue &&
        (initialValue.items || initialValue.cycleCountItems || initialValue.details)
      );
      if (initialValue) {
        this.patchDetailRecord(initialValue);
      }
      this.cycleCountForm.disable({ emitEvent: false });
      if (!hasEmbeddedItems) {
        this.loadCycleCountDetails(this.cycleCountId);
      }
      return;
    }

    if (isView) {
      this.cycleCountForm.disable({ emitEvent: false });
      return;
    }

    this.prefillLocationFromSession();
  }

  private loadCycleCountDetails(id: string): void {
    this.isLoadingDetail.set(true);
    this.inventoryService
      .getCycleCountDetail(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.isLoadingDetail.set(false);
          const record = this.inventoryService.unwrapCycleCountDetail(res);
          if (record) {
            this.patchDetailRecord(record);
          }
          this.cdr.markForCheck();
        },
        error: () => {
          this.isLoadingDetail.set(false);
          this.utilityService.showError(
            this.t('errorMessages.failedToLoadCycleCountDetails', 'Failed to load cycle count details.')
          );
          this.cdr.markForCheck();
        }
      });
  }

  private patchDetailRecord(record: CycleCountDetailRecord): void {
    const locationId = record.locationId || record.location?.id || null;
    const locationLabel = record.locationName || record.location?.nameCode || locationId || '';
    if (locationId) {
      this.selectedLocationOption = { id: locationId, nameCode: locationLabel };
      this.storePayload = this.buildStorePayload(locationId);
    }

    const storeId = record.storeId || record.store?.id || null;
    const storeLabel = record.storeName || record.store?.storeName || storeId || '';
    if (storeId) {
      this.selectedStoreOption = { id: storeId, storeName: storeLabel };
    }

    this.cycleCountForm.patchValue(
      {
        locationId,
        storeId,
        remarks: record.remarks || ''
      },
      { emitEvent: false }
    );

    const detailItems = record.items || record.cycleCountItems || record.details || [];
    this.populateDetailItems(detailItems);

    if (this.viewOnly()) {
      this.cycleCountForm.disable({ emitEvent: false });
    }
  }

  private populateDetailItems(items: CycleCountDetailItem[]): void {
    this.itemsFormArray.clear();
    this.hasFetched.set(true);

    let totalQty = 0;
    for (const item of items) {
      const rawUom = item.uom ?? item.item?.uom;
      const uomLabel =
        typeof rawUom === 'string'
          ? rawUom
          : rawUom?.codeValue || rawUom?.nameCode || '-';
      const normalizedUom = uomLabel && uomLabel.toUpperCase() !== 'NULL' ? uomLabel : '-';

      const invStatusId = item.inventoryStatusId || item.inventoryStatus?.id || null;
      const invStatusLabel = item.inventoryStatus?.nameCode || item.inventoryStatus?.codeValue || '';
      const stockStatusId = item.stockStatusId || item.stockStatus?.id || null;
      const stockStatusLabel = item.stockStatus?.nameCode || item.stockStatus?.codeValue || '';
      const countedQty = item.countedQty ?? null;
      if (countedQty !== null && !Number.isNaN(Number(countedQty))) {
        totalQty += Number(countedQty);
      }

      const rowGroup = this.fb.group({
        selected: [true],
        itemId: [item.itemId || item.item?.id || ''],
        itemCode: [item.itemCode || item.item?.itemCode || item.item?.nameCode || '-'],
        itemName: [item.itemName || item.item?.itemName || item.item?.nameCode || '-'],
        uom: [normalizedUom],
        itemGroupName: ['-'],
        itemSubGroupName: ['-'],
        countType: ['-'],
        abcCategory: ['-'],
        fsnCategory: ['-'],
        fsn_abc: ['-'],
        intervalDays: [null],
        lastCountDate: [null],
        nextDueDate: [null],
        overdueDays: [null],
        neverCounted: [false],
        systemQty: [item.systemQty ?? null],
        countedQty: [countedQty],
        inventoryStatusId: [invStatusId],
        stockStatusId: [stockStatusId],
        remarks: [item.remarks || ''],
        _inventoryStatusOption: [invStatusId ? { id: invStatusId, nameCode: invStatusLabel } : null],
        _stockStatusOption: [stockStatusId ? { id: stockStatusId, nameCode: stockStatusLabel } : null]
      });

      this.itemsFormArray.push(rowGroup);
    }

    this.tableRows.set([...this.itemsFormArray.controls]);
    this.selectedCount.set(items.length);
    this.totalCountedQty.set(totalQty);
    this.dueMeta.set({
      locationId: this.cycleCountForm.get('locationId')?.value || '',
      locationName: this.selectedLocationOption?.nameCode || null,
      storeId: this.cycleCountForm.get('storeId')?.value || null,
      storeName: this.selectedStoreOption?.storeName || null,
      countType: null,
      blindCount: false,
      totalDueItems: items.length
    });
    this.cdr.markForCheck();
  }

  private prefillLocationFromSession(): void {
    const branchId = this.sessionCtx.branchId();
    const branchCode = this.sessionCtx.branchCode();
    if (!branchId) {
      return;
    }

    this.selectedLocationOption = {
      id: branchId,
      nameCode: branchCode || branchId
    };
    this.cycleCountForm.patchValue({ locationId: branchId }, { emitEvent: false });
    this.storePayload = this.buildStorePayload(branchId);
    this.fetchDueItems();
  }

  private buildStorePayload(locationId: string | null): Record<string, unknown> {
    return {
      page: 1,
      limit: 25,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      filters: locationId ? { locationId } : {},
      select: {
        id: true,
        storeName: true,
        location: { select: { nameCode: true } }
      }
    };
  }

  onLocationSelect(location: LookupOption | null): void {
    if (this.viewOnly()) {
      return;
    }
    this.selectedLocationOption = location;
    const locationId = location?.id || null;
    this.cycleCountForm.patchValue(
      {
        locationId,
        storeId: null
      },
      { emitEvent: false }
    );
    this.selectedStoreOption = null;
    this.storePayload = this.buildStorePayload(locationId);

    if (locationId) {
      this.fetchDueItems();
    } else {
      this.clearCountSheet();
    }
  }

  onStoreSelect(store: LookupOption | null): void {
    if (this.viewOnly()) {
      return;
    }
    this.selectedStoreOption = store;
    this.cycleCountForm.patchValue({ storeId: store?.id || null }, { emitEvent: false });
  }

  fetchDueItems(): void {
    if (this.viewOnly()) {
      return;
    }
    const locationControl = this.cycleCountForm.get('locationId');
    const locationId = locationControl?.value as string | null;

    if (!locationId) {
      locationControl?.markAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.locationRequired', 'Location is required'));
      return;
    }

    const raw = this.cycleCountForm.getRawValue();
    const payload: CycleCountDueItemsRequest = {
      locationId,
      ...(raw.storeId ? { storeId: raw.storeId } : {}),
      blindCount: !!raw.blindCount,
      includeZeroStock: !!raw.includeZeroStock
    };

    this.isFetchingDueItems.set(true);

    this.inventoryService
      .getCycleCountDueItems(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.isFetchingDueItems.set(false);
          this.hasFetched.set(true);

          const data = res?.data;
          if (!data) {
            this.clearCountSheet(true);
            this.cdr.markForCheck();
            return;
          }

          if (data.locationId && data.locationName) {
            this.selectedLocationOption = {
              id: data.locationId,
              nameCode: data.locationName
            };
          }

          if (data.storeId && data.storeName) {
            this.selectedStoreOption = {
              id: data.storeId,
              storeName: data.storeName
            };
          }

          this.dueMeta.set({
            locationId: data.locationId,
            locationName: data.locationName,
            storeId: data.storeId,
            storeName: data.storeName,
            countType: data.countType,
            blindCount: data.blindCount,
            totalDueItems: data.totalDueItems ?? (data.items?.length || 0)
          });

          this.populateDueItems(data.items || []);
          this.cdr.markForCheck();
        },
        error: () => {
          this.isFetchingDueItems.set(false);
          this.utilityService.showError(
            this.t('errorMessages.failedToLoadDueItems', 'Failed to fetch due cycle count items.')
          );
          this.cdr.markForCheck();
        }
      });
  }

  private populateDueItems(items: CycleCountDueItem[]): void {
    this.itemsFormArray.clear();

    for (const item of items) {
      const normalizedUom = item.uom && item.uom.toUpperCase() !== 'NULL' ? item.uom : '-';
      const rowGroup = this.fb.group({
        selected: [false],
        itemId: [item.itemId],
        itemCode: [item.itemCode || '-'],
        itemName: [item.itemName || '-'],
        uom: [normalizedUom],
        itemGroupName: [item.itemGroupName || '-'],
        itemSubGroupName: [item.itemSubGroupName || '-'],
        countType: [item.countType || '-'],
        abcCategory: [item.abcCategory || '-'],
        fsnCategory: [item.fsnCategory || '-'],
        fsn_abc: [item.fsn_abc || '-'],
        intervalDays: [item.intervalDays ?? null],
        lastCountDate: [item.lastCountDate || null],
        nextDueDate: [item.nextDueDate || null],
        overdueDays: [item.overdueDays ?? null],
        neverCounted: [!!item.neverCounted],
        systemQty: [item.systemQty ?? null],
        countedQty: [null as number | null],
        inventoryStatusId: [null as string | null],
        stockStatusId: [null as string | null],
        remarks: [''],
        _inventoryStatusOption: [null as LookupOption | null],
        _stockStatusOption: [null as LookupOption | null]
      });

      this.bindRowListeners(rowGroup);
      this.itemsFormArray.push(rowGroup);
    }

    this.tableRows.set([...this.itemsFormArray.controls]);
    this.recomputeTotals();
  }

  private bindRowListeners(rowGroup: FormGroup): void {
    rowGroup
      .get('selected')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((isSelected: boolean) => {
        this.applyRowValidators(rowGroup, !!isSelected);
        this.recomputeTotals();
      });

    rowGroup
      .get('countedQty')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((qty: number | null) => {
        const hasQty = qty !== null && qty !== undefined && !Number.isNaN(Number(qty));
        if (hasQty && !rowGroup.get('selected')?.value) {
          rowGroup.get('selected')?.setValue(true, { emitEvent: true });
        } else {
          this.recomputeTotals();
        }
      });
  }

  private applyRowValidators(rowGroup: FormGroup, isSelected: boolean): void {
    const qtyCtrl = rowGroup.get('countedQty');
    const invStatusCtrl = rowGroup.get('inventoryStatusId');
    const stockStatusCtrl = rowGroup.get('stockStatusId');

    if (isSelected) {
      qtyCtrl?.setValidators([Validators.required, Validators.min(0)]);
      invStatusCtrl?.setValidators([Validators.required]);
      stockStatusCtrl?.setValidators([Validators.required]);
    } else {
      qtyCtrl?.clearValidators();
      invStatusCtrl?.clearValidators();
      stockStatusCtrl?.clearValidators();
    }

    qtyCtrl?.updateValueAndValidity({ emitEvent: false });
    invStatusCtrl?.updateValueAndValidity({ emitEvent: false });
    stockStatusCtrl?.updateValueAndValidity({ emitEvent: false });
  }

  onHeaderSelectAllToggle(checked: boolean): void {
    if (this.viewOnly()) {
      return;
    }
    for (const row of this.itemsFormArray.controls) {
      row.get('selected')?.setValue(checked, { emitEvent: false });
      this.applyRowValidators(row, checked);
    }
    this.recomputeTotals();
    this.cdr.markForCheck();
  }

  onRowInventoryStatusSelect(row: FormGroup, option: LookupOption | null): void {
    row.patchValue(
      {
        inventoryStatusId: option?.id || null,
        _inventoryStatusOption: option
      },
      { emitEvent: false }
    );
    row.get('inventoryStatusId')?.updateValueAndValidity({ emitEvent: false });
    this.cdr.markForCheck();
  }

  onRowStockStatusSelect(row: FormGroup, option: LookupOption | null): void {
    row.patchValue(
      {
        stockStatusId: option?.id || null,
        _stockStatusOption: option
      },
      { emitEvent: false }
    );
    row.get('stockStatusId')?.updateValueAndValidity({ emitEvent: false });
    this.cdr.markForCheck();
  }

  onBulkInventoryStatusSelect(option: LookupOption | null): void {
    this.bulkInventoryStatusOption = option;
    this.bulkInventoryStatusId = option?.id || null;
  }

  onBulkStockStatusSelect(option: LookupOption | null): void {
    this.bulkStockStatusOption = option;
    this.bulkStockStatusId = option?.id || null;
  }

  applyDefaultStatuses(target: 'selected' | 'all'): void {
    if (this.viewOnly() || (!this.bulkInventoryStatusId && !this.bulkStockStatusId)) {
      return;
    }

    const rows =
      target === 'selected'
        ? this.itemsFormArray.controls.filter((row) => !!row.get('selected')?.value)
        : this.itemsFormArray.controls;

    for (const row of rows) {
      if (this.bulkInventoryStatusId) {
        row.patchValue(
          {
            inventoryStatusId: this.bulkInventoryStatusId,
            _inventoryStatusOption: this.bulkInventoryStatusOption
          },
          { emitEvent: false }
        );
        row.get('inventoryStatusId')?.updateValueAndValidity({ emitEvent: false });
      }
      if (this.bulkStockStatusId) {
        row.patchValue(
          {
            stockStatusId: this.bulkStockStatusId,
            _stockStatusOption: this.bulkStockStatusOption
          },
          { emitEvent: false }
        );
        row.get('stockStatusId')?.updateValueAndValidity({ emitEvent: false });
      }
    }

    this.cdr.markForCheck();
  }

  private recomputeTotals(): void {
    let selected = 0;
    let totalQty = 0;

    for (const row of this.itemsFormArray.controls) {
      if (row.get('selected')?.value) {
        selected += 1;
        const qty = Number(row.get('countedQty')?.value);
        if (!Number.isNaN(qty)) {
          totalQty += qty;
        }
      }
    }

    this.selectedCount.set(selected);
    this.totalCountedQty.set(totalQty);
    this.cdr.markForCheck();
  }

  isRowControlInvalid(row: FormGroup, controlName: string): boolean {
    if (this.viewOnly()) {
      return false;
    }
    const isSelected = !!row.get('selected')?.value;
    const ctrl = row.get(controlName);
    return isSelected && !!ctrl && ctrl.invalid && (ctrl.touched || ctrl.dirty);
  }

  getDueStatusLabel(row: FormGroup): string {
    const neverCounted = !!row.get('neverCounted')?.value;
    if (neverCounted) {
      return this.t('label.neverCounted', 'Never Counted');
    }
    const overdueDays = row.get('overdueDays')?.value as number | null;
    if (overdueDays !== null && overdueDays !== undefined && overdueDays > 0) {
      return this.t('common.daysOverdue', '{days}d overdue', { days: overdueDays });
    }
    return this.t('label.due', 'Due');
  }

  getDueStatusSeverity(row: FormGroup): 'warn' | 'danger' | 'info' {
    if (row.get('neverCounted')?.value) {
      return 'warn';
    }
    const overdueDays = row.get('overdueDays')?.value as number | null;
    if (overdueDays !== null && overdueDays !== undefined && overdueDays > 0) {
      return 'danger';
    }
    return 'info';
  }

  formatDisplayDate(value: string | null | undefined): string {
    if (!value) {
      return '-';
    }
    return value.split(' ')[0] || value;
  }

  confirmSubmit(): void {
    if (this.viewOnly()) {
      return;
    }

    const locationCtrl = this.cycleCountForm.get('locationId');
    const storeCtrl = this.cycleCountForm.get('storeId');
    locationCtrl?.markAsTouched();
    storeCtrl?.markAsTouched();

    if (!locationCtrl?.value) {
      this.utilityService.showWarn(this.t('errorMessages.locationRequired', 'Location is required'));
      this.cdr.markForCheck();
      return;
    }

    if (!storeCtrl?.value) {
      this.utilityService.showWarn(this.t('errorMessages.storeRequired', 'Store is required'));
      this.cdr.markForCheck();
      return;
    }

    const selectedRows = this.itemsFormArray.controls.filter((row) => !!row.get('selected')?.value);
    if (selectedRows.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectAtLeastOneCountItem', 'Please select and enter count details for at least one item.')
      );
      return;
    }

    let hasInvalidRow = false;
    for (const row of selectedRows) {
      this.applyRowValidators(row, true);
      if (row.invalid) {
        row.markAllAsTouched();
        hasInvalidRow = true;
      }
    }

    if (hasInvalidRow) {
      this.utilityService.showWarn(
        this.t(
          'errorMessages.invalidCountRows',
          'Please enter counted quantity, inventory status, and stock status for all selected items.'
        )
      );
      this.cdr.markForCheck();
      return;
    }

    this.confirmationService.confirm({
      header: this.t('dialogs.confirmSubmitHeader', 'Confirm Submit'),
      message: this.t(
        'dialogs.confirmSubmitCycleCount',
        'Are you sure you want to submit physical count for {count} item(s)?',
        { count: selectedRows.length }
      ),
      icon: 'pi pi-check-circle',
      acceptLabel: this.t('buttons.submit', 'Submit'),
      rejectLabel: this.t('buttons.cancel', 'Cancel'),
      accept: () => this.executeSubmit(selectedRows)
    });
  }

  private executeSubmit(selectedRows: FormGroup[]): void {
    const rawHeader = this.cycleCountForm.getRawValue();
    const items: CycleCountSubmitItem[] = selectedRows.map((row) => {
      const itemVal = row.getRawValue();
      const entry: CycleCountSubmitItem = {
        itemId: itemVal.itemId,
        countedQty: Number(itemVal.countedQty),
        inventoryStatusId: itemVal.inventoryStatusId,
        stockStatusId: itemVal.stockStatusId
      };
      const itemRemark = String(itemVal.remarks || '').trim();
      if (itemRemark) {
        entry.remarks = itemRemark;
      }
      return entry;
    });

    const payload: CycleCountSubmitRequest = {
      locationId: rawHeader.locationId,
      storeId: rawHeader.storeId,
      ...(String(rawHeader.remarks || '').trim() ? { remarks: String(rawHeader.remarks).trim() } : {}),
      items
    };

    this.isSubmitting.set(true);
    this.inventoryService
      .submitCycleCount(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          this.utilityService.showSuccess(
            res?.message || this.t('common.cycleCountSubmittedSuccess', 'Cycle count submitted successfully.')
          );
          this.cancel();
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.utilityService.showError(
            err?.error?.message ||
              err?.message ||
              this.t('errorMessages.failedToSubmitCycleCount', 'Failed to submit cycle count.')
          );
          this.cdr.markForCheck();
        }
      });
  }

  resetFilters(): void {
    if (this.viewOnly()) {
      return;
    }
    this.cycleCountForm.patchValue(
      {
        storeId: null,
        blindCount: true,
        includeZeroStock: false,
        remarks: ''
      },
      { emitEvent: false }
    );
    this.selectedStoreOption = null;
    this.bulkInventoryStatusId = null;
    this.bulkInventoryStatusOption = null;
    this.bulkStockStatusId = null;
    this.bulkStockStatusOption = null;

    if (this.cycleCountForm.get('locationId')?.value) {
      this.fetchDueItems();
    } else {
      this.clearCountSheet();
    }
  }

  clearSelection(): void {
    this.onHeaderSelectAllToggle(false);
  }

  cancel(): void {
    this.router.navigateByUrl(this.returnUrl);
  }

  private clearCountSheet(keepFetchedFlag = false): void {
    this.itemsFormArray.clear();
    this.tableRows.set([]);
    this.dueMeta.set(null);
    this.hasFetched.set(keepFetchedFlag);
    this.selectedCount.set(0);
    this.totalCountedQty.set(0);
    this.cdr.markForCheck();
  }
}
