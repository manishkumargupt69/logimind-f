import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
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
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { PanelModule } from 'primeng/panel';
import { TagModule } from 'primeng/tag';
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

export interface DueItemRow extends CycleCountDueItem {
  selected: boolean;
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
    DatePickerModule,
    InputNumberModule,
    InputTextModule,
    PanelModule,
    TagModule,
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
  private readonly dueItemById = new Map<string, CycleCountDueItem>();
  private readonly cycleCountIdSignal = signal<string | null>(null);
  private inputViewOnly?: boolean;

  @Input() editId: string | null = null;
  @Input('viewOnly') set viewOnlyInput(value: boolean) {
    this.inputViewOnly = value;
  }
  @Input() isModal = false;
  @Input() showActions = true;

  readonly dropdownEndpoints = this.inventoryService.cycleCountDropdownEndpoints;

  readonly locationPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true }
  };

  storePayload: Record<string, unknown> = this.buildStorePayload(null);

  selectedLocationOption: LookupOption | null = null;
  selectedStoreOption: LookupOption | null = null;
  private lastStoreOption: LookupOption | null = null;

  returnUrl = '/masterData/inventory/cycle-count';

  get cycleCountId(): string | null {
    return this.cycleCountIdSignal();
  }
  set cycleCountId(value: string | null) {
    this.cycleCountIdSignal.set(value);
  }

  readonly viewOnly = signal(false);
  readonly isAddMode = computed(() => !this.viewOnly() && !this.cycleCountIdSignal());
  readonly isEditMode = computed(() => !this.viewOnly() && !!this.cycleCountIdSignal());
  readonly leftPanelCollapsed = signal(false);
  readonly rightPanelCollapsed = signal(false);
  readonly isFetchingDueItems = signal(false);
  readonly isLoadingDetail = signal(false);
  readonly savingAction = signal<'save' | 'submit' | null>(null);
  readonly isSubmitting = computed(() => this.savingAction() !== null);
  readonly hasFetched = signal(false);
  readonly dueMeta = signal<Omit<CycleCountDueItemsData, 'items'> | null>(null);
  readonly dueRows = signal<DueItemRow[]>([]);
  readonly tableRows = signal<FormGroup[]>([]);
  readonly selectedCount = computed(() => this.tableRows().length);
  readonly totalCountedQty = signal(0);

  readonly dueSelectedCount = computed(() => this.dueRows().filter((row) => row.selected).length);
  readonly allDueSelected = computed(() => {
    const rows = this.dueRows();
    return rows.length > 0 && rows.every((row) => row.selected);
  });

  readonly activeBlindCount = computed<boolean>(() => {
    if (this.viewOnly()) {
      return false;
    }
    return !!this.dueMeta()?.blindCount;
  });

  readonly dueTableColumns = computed<SortableFilterColumn[]>(() => {
    this.translationService.languageAppliedVersion();

    const cols: SortableFilterColumn[] = [
      {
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
      },
      {
        key: 'nameCode',
        header: this.t('label.item', 'Item Name'),
        minWidth: '14rem',
        sortable: true,
        filterable: true,
        frozen: 'left',
        getValue: (row: DueItemRow) => this.getDueItemNameCode(row)
      },
      {
        key: 'uom',
        header: this.t('label.uom', 'UOM'),
        minWidth: '5.5rem',
        align: 'center',
        sortable: true,
        filterable: true,
        getValue: (row: DueItemRow) => this.normalizeUom(row.uom)
      },
      {
        key: 'itemGroupName',
        header: this.t('label.itemGroup', 'Item Group'),
        minWidth: '11rem',
        sortable: true,
        filterable: true,
        getValue: (row: DueItemRow) => String(row.itemGroupName || '-')
      },
      {
        key: 'itemSubGroupName',
        header: this.t('label.itemSubGroup', 'Item Sub Group'),
        minWidth: '10rem',
        sortable: true,
        filterable: true,
        getValue: (row: DueItemRow) => String(row.itemSubGroupName || '-')
      },
      {
        key: 'classification',
        header: this.t('label.fsnAbc', 'FSN-ABC'),
        minWidth: '9.5rem',
        sortable: true,
        filterable: true,
        getValue: (row: DueItemRow) =>
          [row.fsn_abc, row.abcCategory, row.fsnCategory].filter(Boolean).join(' ')
      },
      {
        key: 'countStatus',
        header: this.t('label.countStatus', 'Status'),
        minWidth: '10rem',
        sortable: true,
        filterable: true,
        getValue: (row: DueItemRow) => this.getDueItemStatusLabel(row)
      },
      {
        key: 'nextDueDate',
        header: this.t('label.nextDueDate', 'Next Due Date'),
        minWidth: '9.5rem',
        sortable: true,
        filterable: true,
        getValue: (row: DueItemRow) => this.formatDisplayDate(row.nextDueDate)
      }
    ];

    if (!this.activeBlindCount()) {
      cols.push({
        key: 'systemQty',
        header: this.t('label.systemQty', 'System Qty'),
        minWidth: '7rem',
        align: 'right',
        sortable: true,
        filterable: false,
        getValue: (row: DueItemRow) =>
          row.systemQty !== null && row.systemQty !== undefined ? String(row.systemQty) : '-'
      });
    }

    return cols;
  });

  readonly tableColumns = computed<SortableFilterColumn[]>(() => {
    this.translationService.languageAppliedVersion();

    const cols: SortableFilterColumn[] = [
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
    ];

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
        minWidth: '9rem',
        sortable: false,
        filterable: false,
        getValue: (row: FormGroup) => {
          const val = row.get('countedQty')?.value;
          return val !== null && val !== undefined ? String(val) : '';
        }
      },
      {
        key: 'remarks',
        header: this.t('label.remarks', 'Remarks'),
        minWidth: '13rem',
        sortable: false,
        filterable: false,
        getValue: (row: FormGroup) => String(row.get('remarks')?.value ?? '')
      }
    );

    return cols;
  });

  readonly getDueRowClass = (row: DueItemRow): Record<string, boolean> => ({
    'cycle-count-row--selected': !!row.selected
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
      date: [new Date() as Date | null, Validators.required],
      items: this.fb.array<FormGroup>([])
    });
  }

  private hydrateNavigationContext(): void {
    const info = this.navigationInfo;
    const isView =
      this.inputViewOnly ??
      (!!info['viewOnly'] || this.route.snapshot.queryParamMap.get('viewOnly') === 'true');
    this.viewOnly.set(isView);

    if (typeof info['returnUrl'] === 'string' && info['returnUrl']) {
      this.returnUrl = info['returnUrl'];
    }

    const initialValue = (info['initialValue'] as CycleCountDetailRecord | undefined) || null;
    const routeId = this.route.snapshot.paramMap.get('id') || this.route.snapshot.queryParamMap.get('id');
    this.cycleCountId = this.editId || initialValue?.id || routeId || null;

    if (this.cycleCountId) {
      if (initialValue) {
        this.patchHeaderFromRecord(initialValue);
        const embeddedItems = initialValue.items || initialValue.cycleCountItems || initialValue.details;
        if (Array.isArray(embeddedItems) && embeddedItems.length > 0) {
          this.populateDetailItems(embeddedItems, initialValue);
        }
      }
      if (this.viewOnly()) {
        this.cycleCountForm.disable({ emitEvent: false });
      } else {
        this.lockHeaderControls();
      }
      this.loadCycleCountDetails(this.cycleCountId);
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

  private patchHeaderFromRecord(record: CycleCountDetailRecord): void {
    const statusCode =
      typeof record.status === 'string'
        ? record.status
        : record.status?.codeValue || record.status?.nameCode || '';
    const isRecordSubmitted =
      record.submit === true || statusCode.trim().toLowerCase() === 'submitted';
    if (!this.viewOnly() && isRecordSubmitted) {
      this.viewOnly.set(true);
    }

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
    } else {
      this.selectedStoreOption = null;
    }
    this.lastStoreOption = this.selectedStoreOption;

    this.cycleCountForm.patchValue(
      {
        locationId,
        storeId,
        date: this.parseDateValue(record.countDate || record.date) ?? (this.viewOnly() ? null : new Date())
      },
      { emitEvent: false }
    );

    if (!this.isAddMode()) {
      this.lockHeaderControls();
    }
  }

  private lockHeaderControls(): void {
    this.cycleCountForm.get('locationId')?.disable({ emitEvent: false });
    this.cycleCountForm.get('storeId')?.disable({ emitEvent: false });
    this.cycleCountForm.get('date')?.disable({ emitEvent: false });
  }

  private patchDetailRecord(record: CycleCountDetailRecord): void {
    this.patchHeaderFromRecord(record);

    const detailItems = record.items || record.cycleCountItems || record.details || [];
    this.populateDetailItems(detailItems, record);

    if (this.viewOnly()) {
      this.cycleCountForm.disable({ emitEvent: false });
    }
  }

  private populateDetailItems(items: CycleCountDetailItem[], record?: CycleCountDetailRecord): void {
    this.itemsFormArray.clear();
    this.hasFetched.set(true);

    let totalQty = 0;
    for (const item of items) {
      const rawUom = item.uom ?? item.item?.uom;
      const uomLabel =
        typeof rawUom === 'string'
          ? rawUom
          : rawUom?.codeValue || rawUom?.nameCode || '-';
      const normalizedUom = this.normalizeUom(uomLabel);
      const countedQty = item.countedQty ?? null;
      if (countedQty !== null && !Number.isNaN(Number(countedQty))) {
        totalQty += Number(countedQty);
      }

      const rowGroup = this.createCountRowGroup({
        itemId: item.itemId || item.item?.id || '',
        itemCode: item.itemCode || item.item?.itemCode || item.item?.nameCode || '-',
        itemName: item.itemName || item.item?.itemName || item.item?.nameCode || '-',
        uom: normalizedUom,
        systemQty: item.systemQty ?? null,
        countedQty,
        remarks: item.remarks || ''
      });

      if (!this.viewOnly()) {
        this.applyRowValidators(rowGroup);
        this.bindCountRowListeners(rowGroup);
      }

      this.itemsFormArray.push(rowGroup);
    }

    this.tableRows.set([...this.itemsFormArray.controls]);
    this.totalCountedQty.set(totalQty);
    this.dueMeta.set({
      locationId: this.cycleCountForm.get('locationId')?.value || '',
      locationName: this.selectedLocationOption?.nameCode || null,
      storeId: this.cycleCountForm.get('storeId')?.value || null,
      storeName: this.selectedStoreOption?.storeName || null,
      countType: record?.countType ?? null,
      blindCount: !!record?.blindCount,
      totalDueItems: items.length
    });
    this.cdr.markForCheck();
  }

  private createCountRowGroup(values: {
    itemId: string;
    itemCode: string;
    itemName: string;
    uom: string;
    systemQty: number | null;
    countedQty: number | null;
    remarks: string;
  }): FormGroup {
    return this.fb.group({
      itemId: [values.itemId],
      itemCode: [values.itemCode],
      itemName: [values.itemName],
      uom: [values.uom],
      systemQty: [values.systemQty],
      countedQty: [values.countedQty],
      remarks: [values.remarks]
    });
  }

  private normalizeUom(value: string | null | undefined): string {
    return value && value.toUpperCase() !== 'NULL' ? value : '-';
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
    if (!this.isAddMode()) {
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
    this.lastStoreOption = null;
    this.storePayload = this.buildStorePayload(locationId);
    this.clearCountSheet();
  }

  onStoreSelect(store: LookupOption | null): void {
    if (!this.isAddMode()) {
      return;
    }

    const previousStore = this.lastStoreOption;
    const prevStoreId = previousStore?.id || null;
    const nextStoreId = store?.id || null;

    if (prevStoreId === nextStoreId) {
      this.selectedStoreOption = store;
      this.lastStoreOption = store;
      this.cycleCountForm.patchValue({ storeId: nextStoreId }, { emitEvent: false });
      return;
    }

    if (this.itemsFormArray.length > 0) {
      this.confirmationService.confirm({
        header: this.t('dialogs.warning', 'Warning'),
        message: this.t(
          'dialogs.storeChangeClearItemsWarning',
          'Changing the store will clear the Items to Count table. Do you want to continue?'
        ),
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: this.t('buttons.yes', 'Yes'),
        rejectLabel: this.t('buttons.cancel', 'Cancel'),
        accept: () => {
          this.applyStoreSelection(store, true);
        },
        reject: () => {
          this.selectedStoreOption = previousStore;
          this.cycleCountForm.patchValue({ storeId: prevStoreId }, { emitEvent: false });
          this.cdr.markForCheck();
        }
      });
      return;
    }

    this.applyStoreSelection(store, false);
  }

  private applyStoreSelection(store: LookupOption | null, clearItems: boolean): void {
    this.selectedStoreOption = store;
    this.lastStoreOption = store;
    this.cycleCountForm.patchValue({ storeId: store?.id || null }, { emitEvent: false });

    if (clearItems) {
      this.clearCountItems();
    }

    if (this.hasFetched()) {
      this.dueRows.set([]);
      this.dueItemById.clear();
      this.dueMeta.set(null);
      this.hasFetched.set(false);
    }
    this.cdr.markForCheck();
  }

  toggleLeftPanel(): void {
    this.leftPanelCollapsed.update((collapsed) => !collapsed);
  }

  toggleRightPanel(): void {
    this.rightPanelCollapsed.update((collapsed) => !collapsed);
  }

  fetchDueItems(): void {
    if (!this.isAddMode()) {
      return;
    }
    const locationControl = this.cycleCountForm.get('locationId');
    const storeControl = this.cycleCountForm.get('storeId');
    const dateControl = this.cycleCountForm.get('date');
    const locationId = locationControl?.value as string | null;
    const storeId = storeControl?.value as string | null;
    const formattedDate = this.formatDateToYMD(dateControl?.value);

    if (!locationId) {
      locationControl?.markAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.locationRequired', 'Location is required'));
      return;
    }

    if (!storeId) {
      storeControl?.markAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.storeRequired', 'Store is required'));
      return;
    }

    if (!formattedDate) {
      dateControl?.markAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.dateRequired', 'Date is required'));
      return;
    }

    const payload: CycleCountDueItemsRequest = {
      locationId,
      storeId,
      date: formattedDate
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
            this.dueRows.set([]);
            this.dueItemById.clear();
            this.dueMeta.set(null);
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
            this.lastStoreOption = this.selectedStoreOption;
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
    this.dueItemById.clear();
    const alreadyAddedIds = new Set(
      this.itemsFormArray.controls.map((row) => String(row.get('itemId')?.value ?? ''))
    );

    const availableRows: DueItemRow[] = [];
    for (const item of items) {
      this.dueItemById.set(item.itemId, item);
      if (!alreadyAddedIds.has(item.itemId)) {
        availableRows.push({ ...item, selected: false });
      }
    }

    this.dueRows.set(availableRows);
  }

  onDueRowCheckboxChange(row: DueItemRow, checked: boolean): void {
    row.selected = checked;
    this.dueRows.set([...this.dueRows()]);
  }

  onDueHeaderSelectAllToggle(checked: boolean): void {
    if (!this.isAddMode()) {
      return;
    }
    this.dueRows.set(this.dueRows().map((row) => ({ ...row, selected: checked })));
  }

  addDueItemsAction(): void {
    if (!this.isAddMode()) {
      return;
    }
    const selected = this.dueRows().filter((row) => row.selected);
    const itemsToMove = selected.length > 0 ? selected : this.dueRows();
    if (itemsToMove.length === 0) {
      return;
    }
    this.moveDueItemsToCountSheet(itemsToMove);
  }

  getDueItemNameCode(row: DueItemRow): string {
    return row.nameCode || [row.itemCode, row.itemName].filter(Boolean).join(' - ') || '-';
  }

  private moveDueItemsToCountSheet(itemsToAdd: DueItemRow[]): void {
    const existingIds = new Set(
      this.itemsFormArray.controls.map((row) => String(row.get('itemId')?.value ?? ''))
    );
    const movedIds = new Set<string>();

    for (const item of itemsToAdd) {
      if (existingIds.has(item.itemId)) {
        movedIds.add(item.itemId);
        continue;
      }

      const rowGroup = this.createCountRowGroup({
        itemId: item.itemId,
        itemCode: item.itemCode || '-',
        itemName: item.itemName || '-',
        uom: this.normalizeUom(item.uom),
        systemQty: item.systemQty ?? null,
        countedQty: null,
        remarks: ''
      });

      this.applyRowValidators(rowGroup);
      this.bindCountRowListeners(rowGroup);
      this.itemsFormArray.push(rowGroup);
      existingIds.add(item.itemId);
      movedIds.add(item.itemId);
    }

    this.dueRows.set(this.dueRows().filter((row) => !movedIds.has(row.itemId)));
    this.tableRows.set([...this.itemsFormArray.controls]);
    this.recomputeTotals();
  }

  removeCountItem(row: FormGroup): void {
    if (this.viewOnly()) {
      return;
    }
    const index = this.itemsFormArray.controls.indexOf(row);
    if (index === -1) {
      return;
    }

    const itemId = String(row.get('itemId')?.value ?? '');
    this.itemsFormArray.removeAt(index);

    if (this.isAddMode()) {
      this.restoreDueItemIfKnown(itemId);
    }

    this.tableRows.set([...this.itemsFormArray.controls]);
    this.recomputeTotals();
  }

  clearCountItems(): void {
    if (!this.isAddMode() || this.itemsFormArray.length === 0) {
      return;
    }

    const currentRows = [...this.itemsFormArray.controls];
    this.itemsFormArray.clear();

    for (const row of currentRows) {
      const itemId = String(row.get('itemId')?.value ?? '');
      this.restoreDueItemIfKnown(itemId);
    }

    this.tableRows.set([]);
    this.recomputeTotals();
  }

  private restoreDueItemIfKnown(itemId: string): void {
    const original = this.dueItemById.get(itemId);
    if (!original) {
      return;
    }
    const alreadyInDue = this.dueRows().some((r) => r.itemId === itemId);
    if (!alreadyInDue) {
      this.dueRows.set([...this.dueRows(), { ...original, selected: false }]);
    }
  }

  private bindCountRowListeners(rowGroup: FormGroup): void {
    rowGroup
      .get('countedQty')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.recomputeTotals();
      });
  }

  private applyRowValidators(rowGroup: FormGroup): void {
    const qtyCtrl = rowGroup.get('countedQty');
    qtyCtrl?.setValidators([Validators.required, Validators.min(0)]);
    qtyCtrl?.updateValueAndValidity({ emitEvent: false });
  }

  private recomputeTotals(): void {
    let totalQty = 0;

    for (const row of this.itemsFormArray.controls) {
      const val = row.get('countedQty')?.value;
      if (val !== null && val !== undefined && val !== '') {
        const qty = Number(val);
        if (!Number.isNaN(qty)) {
          totalQty += qty;
        }
      }
    }

    this.totalCountedQty.set(totalQty);
    this.cdr.markForCheck();
  }

  isRowControlInvalid(row: FormGroup, controlName: string): boolean {
    if (this.viewOnly()) {
      return false;
    }
    const ctrl = row.get(controlName);
    return !!ctrl && ctrl.invalid && (ctrl.touched || ctrl.dirty);
  }

  getDueItemStatusLabel(item: CycleCountDueItem): string {
    if (item.neverCounted) {
      return this.t('label.neverCounted', 'Never Counted');
    }
    const overdueDays = item.overdueDays;
    if (overdueDays !== null && overdueDays !== undefined && overdueDays > 0) {
      return this.t('common.daysOverdue', '{days}d overdue', { days: overdueDays });
    }
    return this.t('label.due', 'Due');
  }

  getDueItemStatusSeverity(item: CycleCountDueItem): 'warn' | 'danger' | 'info' {
    if (item.neverCounted) {
      return 'warn';
    }
    const overdueDays = item.overdueDays;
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

  confirmSubmit(isSubmit = true): void {
    if (this.viewOnly()) {
      return;
    }

    const locationCtrl = this.cycleCountForm.get('locationId');
    const storeCtrl = this.cycleCountForm.get('storeId');
    const dateCtrl = this.cycleCountForm.get('date');
    locationCtrl?.markAsTouched();
    storeCtrl?.markAsTouched();
    dateCtrl?.markAsTouched();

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

    if (!this.formatDateToYMD(dateCtrl?.value)) {
      this.utilityService.showWarn(this.t('errorMessages.dateRequired', 'Date is required'));
      this.cdr.markForCheck();
      return;
    }

    const rowsToSubmit = this.itemsFormArray.controls;
    if (rowsToSubmit.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.addAtLeastOneCountItem', 'Please add at least one item to the count sheet.')
      );
      return;
    }

    let hasInvalidRow = false;
    for (const row of rowsToSubmit) {
      this.applyRowValidators(row);
      if (row.invalid) {
        row.markAllAsTouched();
        hasInvalidRow = true;
      }
    }

    if (hasInvalidRow) {
      this.utilityService.showWarn(
        this.t(
          'errorMessages.invalidCountRows',
          'Please enter counted quantity for all selected items.'
        )
      );
      this.cdr.markForCheck();
      return;
    }

    if (!isSubmit) {
      this.executeSubmit(rowsToSubmit, false);
      return;
    }

    this.confirmationService.confirm({
      header: this.t('dialogs.confirmSubmitHeader', 'Confirm Submit'),
      message: this.t(
        'dialogs.confirmSubmitCycleCount',
        'Are you sure you want to submit physical count for {count} item(s)?',
        { count: rowsToSubmit.length }
      ),
      icon: 'pi pi-check-circle',
      acceptLabel: this.t('buttons.submit', 'Submit'),
      rejectLabel: this.t('buttons.cancel', 'Cancel'),
      accept: () => this.executeSubmit(rowsToSubmit, true)
    });
  }

  private executeSubmit(selectedRows: FormGroup[], isSubmit = true): void {
    const rawHeader = this.cycleCountForm.getRawValue();
    const items: CycleCountSubmitItem[] = selectedRows.map((row) => {
      const itemVal = row.getRawValue();
      const entry: CycleCountSubmitItem = {
        itemId: itemVal.itemId,
        countedQty: Number(itemVal.countedQty)
      };
      const itemRemark = String(itemVal.remarks || '').trim();
      if (itemRemark) {
        entry.remarks = itemRemark;
      }
      return entry;
    });

    const payload: CycleCountSubmitRequest = {
      ...(this.cycleCountId ? { id: this.cycleCountId } : {}),
      locationId: rawHeader.locationId,
      storeId: rawHeader.storeId,
      submit: isSubmit,
      items
    };

    this.savingAction.set(isSubmit ? 'submit' : 'save');
    this.inventoryService
      .submitCycleCount(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.savingAction.set(null);
          this.utilityService.showSuccess(
            res?.message ||
              (isSubmit
                ? this.t('common.cycleCountSubmittedSuccess', 'Cycle count submitted successfully.')
                : this.t('common.cycleCountSavedSuccess', 'Cycle count saved successfully.'))
          );
          this.cancel();
        },
        error: (err) => {
          this.savingAction.set(null);
          this.utilityService.showError(
            err?.error?.message ||
              err?.message ||
              (isSubmit
                ? this.t('errorMessages.failedToSubmitCycleCount', 'Failed to submit cycle count.')
                : this.t('errorMessages.failedToSaveCycleCount', 'Failed to save cycle count.'))
          );
          this.cdr.markForCheck();
        }
      });
  }

  resetFilters(): void {
    if (!this.isAddMode()) {
      return;
    }
    this.cycleCountForm.patchValue(
      {
        storeId: null,
        date: new Date()
      },
      { emitEvent: false }
    );
    this.selectedStoreOption = null;
    this.lastStoreOption = null;
    this.clearCountSheet();
  }

  private formatDateToYMD(value: unknown): string | null {
    if (!value) {
      return null;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        return trimmed;
      }
      const parsed = new Date(trimmed);
      if (Number.isNaN(parsed.getTime())) {
        return null;
      }
      return this.formatLocalYMD(parsed);
    }
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return this.formatLocalYMD(value);
    }
    return null;
  }

  private formatLocalYMD(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private parseDateValue(value: string | Date | null | undefined): Date | null {
    if (!value) {
      return null;
    }
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? null : value;
    }
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  cancel(): void {
    this.router.navigateByUrl(this.returnUrl);
  }

  private clearCountSheet(keepFetchedFlag = false): void {
    this.itemsFormArray.clear();
    this.tableRows.set([]);
    this.dueRows.set([]);
    this.dueItemById.clear();
    this.dueMeta.set(null);
    this.hasFetched.set(keepFetchedFlag);
    this.totalCountedQty.set(0);
    this.cdr.markForCheck();
  }
}
