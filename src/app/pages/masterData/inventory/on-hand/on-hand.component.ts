import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  TemplateRef,
  ViewChild,
  ViewEncapsulation,
  computed,
  inject,
  signal
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import {
  SortableFilterColumn,
  SortableFilterTableComponent
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { TabViewModule } from 'primeng/tabview';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';
import { ConfirmationService } from 'primeng/api';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { TranslationService } from '@/core/i18n/translation.service';
import {
  InventoryService,
  InventoryStockBranchMetric,
  InventoryStockSummaryBranch,
  InventoryStockSummaryData,
  InventoryStockSummaryItem,
  InventoryStockSummaryRequest
} from '../inventory.service';

export type OnHandViewMode = 'list' | 'company' | 'branch';

interface OnHandViewOption {
  label: string;
  value: OnHandViewMode;
  icon: string;
  tooltip: string;
}

@Component({
  selector: 'app-on-hand',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ConfirmationService],
  imports: [
    MasterListComponent,
    SortableFilterTableComponent,
    ConfirmDialogModule,
    DialogModule,
    TabViewModule,
    TableModule,
    CardModule,
    ButtonModule,
    SelectButtonModule,
    TooltipModule,
    SkeletonModule,
    FormsModule,
    CommonModule
  ],
  templateUrl: './on-hand.component.html',
  styleUrls: ['./on-hand.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class OnHandComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly utilityService = inject(UtilityService);
  private readonly inventoryService = inject(InventoryService);
  private readonly formEvents = inject(MasterFormEventsService);
  private readonly configService = inject(MasterFieldConfigService);
  private readonly roleManagementService = inject(RoleManagementService);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private readonly destroy$ = new Subject<void>();
  private readonly branchColPrefix = 'branch_';

  @ViewChild('qtyCellTpl', { static: true }) qtyCellTpl?: TemplateRef<unknown>;
  @ViewChild('valueCellTpl', { static: true }) valueCellTpl?: TemplateRef<unknown>;
  @ViewChild('branchStockCellTpl', { static: true }) branchStockCellTpl?: TemplateRef<unknown>;

  // View toggle & stock summary state
  readonly viewMode = signal<OnHandViewMode>('list');
  readonly viewOptions = computed<OnHandViewOption[]>(() => {
    this.translationService.language();
    return [
      {
        label: this.t('buttons.list', 'List'),
        value: 'list',
        icon: 'pi pi-list',
        tooltip: this.t('tooltips.listView', 'List View')
      },
      {
        label: this.t('buttons.companyWise', 'Company Wise'),
        value: 'company',
        icon: 'pi pi-building',
        tooltip: this.t('tooltips.companyWiseView', 'Company Wise View')
      },
      {
        label: this.t('buttons.branchWise', 'Branch Wise'),
        value: 'branch',
        icon: 'pi pi-sitemap',
        tooltip: this.t('tooltips.branchWiseView', 'Branch Wise View')
      }
    ];
  });

  readonly summaryLoading = signal<boolean>(false);
  readonly summaryLoaded = signal<boolean>(false);
  readonly summaryData = signal<InventoryStockSummaryData | null>(null);
  readonly summaryPage = signal<number>(1);
  readonly summaryLimit = signal<number>(25);

  readonly summaryCompany = computed(() => this.summaryData()?.company ?? null);
  readonly summaryTotals = computed(() => this.summaryData()?.summary ?? null);
  readonly summaryItems = computed<InventoryStockSummaryItem[]>(() => this.summaryData()?.itemSummary ?? []);
  readonly summaryTotalRecords = computed<number>(
    () => this.summaryData()?.totalRecords ?? this.summaryItems().length
  );

  readonly summaryBranches = computed<InventoryStockSummaryBranch[]>(() => {
    const data = this.summaryData();
    if (!data) return [];

    const orderedBranches: InventoryStockSummaryBranch[] = Array.isArray(data.branches) ? [...data.branches] : [];
    const knownBranchIds = new Set(orderedBranches.map((branch) => branch.branchId));
    const branchQtyTotals = new Map<string, number>();

    for (const item of data.itemSummary ?? []) {
      for (const [branchId, metric] of Object.entries(item.branches ?? {})) {
        if (!knownBranchIds.has(branchId)) {
          knownBranchIds.add(branchId);
          orderedBranches.push({ branchId, branchName: branchId, branchCode: '' });
        }
        const qty = Number(metric?.stockQty ?? 0);
        branchQtyTotals.set(branchId, (branchQtyTotals.get(branchId) ?? 0) + (Number.isFinite(qty) ? qty : 0));
      }
    }

    return orderedBranches.sort((a, b) => {
      const qtyDiff = (branchQtyTotals.get(b.branchId) ?? 0) - (branchQtyTotals.get(a.branchId) ?? 0);
      if (qtyDiff !== 0) {
        return qtyDiff;
      }
      const nameA = (a.branchName || a.branchCode || a.branchId || '').trim();
      const nameB = (b.branchName || b.branchCode || b.branchId || '').trim();
      return nameA.localeCompare(nameB, undefined, { numeric: true, sensitivity: 'base' });
    });
  });

  readonly companyColumns = computed<SortableFilterColumn[]>(() => {
    this.translationService.language();
    return this.buildBaseSummaryColumns(false);
  });

  readonly branchColumns = computed<SortableFilterColumn[]>(() => {
    this.translationService.language();
    const baseColumns = this.buildBaseSummaryColumns(true);
    const dynamicBranchColumns: SortableFilterColumn[] = this.summaryBranches().map((branch) => ({
      key: this.getBranchColumnKey(branch.branchId),
      header: branch.branchCode ? `${branch.branchName} (${branch.branchCode})` : branch.branchName,
      minWidth: '165px',
      align: 'right',
      sortable: true,
      filterable: true,
      wrap: false,
      getValue: (row: InventoryStockSummaryItem) => {
        const metric = row?.branches?.[branch.branchId];
        if (!metric) return '';
        return `${metric.stockQty ?? 0} / ${metric.stockValue ?? 0}`;
      }
    }));

    return [...baseColumns, ...dynamicBranchColumns];
  });

  readonly companyCellTemplates = signal<Record<string, TemplateRef<unknown>>>({});
  readonly branchCellTemplates = signal<Record<string, TemplateRef<unknown>>>({});

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showItemCoInventory = false;
  showDownloadReport = false;
  moduleName = '';
  componentName = '';
  columnDefs = [];
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  // Popup dialog properties
  showInventoryDialog = false;
  inventoryDialogData: any = null;

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.inventoryService.getOnHandInventoryList(finalPayload);
  };

  constructor(private route: ActivatedRoute) { }

  ngOnInit(): void {
    this.syncSummaryCellTemplates();

    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
      this.cdr.markForCheck();
    });

    this.getData(this.lastPayload);
    this.setToolbarPermissions();
  }

  onViewModeChange(mode: OnHandViewMode): void {
    if (!mode || mode === this.viewMode()) {
      return;
    }

    this.viewMode.set(mode);
    if ((mode === 'company' || mode === 'branch') && !this.summaryLoaded() && !this.summaryLoading()) {
      this.loadInventoryStockSummary();
    }
  }

  refreshInventoryStockSummary(): void {
    this.loadInventoryStockSummary();
  }

  onSummaryPageChange(event: { page?: number; first?: number; rows?: number; pageCount?: number }): void {
    const nextPage = (event.page ?? 0) + 1;
    const nextLimit = event.rows ?? this.summaryLimit();
    this.summaryPage.set(nextPage);
    this.summaryLimit.set(nextLimit);
    this.loadInventoryStockSummary();
  }

  loadInventoryStockSummary(): void {
    const payload: InventoryStockSummaryRequest = {
      page: this.summaryPage(),
      limit: this.summaryLimit(),
      sortBy: 'item.nameCode',
      sortOrder: 'asc',
      filters: {}
    };

    this.summaryLoading.set(true);
    this.inventoryService
      .getInventoryStockSummary(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.summaryLoading.set(false);
          if (response?.data) {
            this.summaryData.set(response.data);
            this.summaryLoaded.set(true);
            if (response.data.currentPage && response.data.currentPage > 0) {
              this.summaryPage.set(response.data.currentPage);
            }
            this.syncSummaryCellTemplates();
          } else {
            this.utilityService.showError(
              response?.message || this.t('errorMessages.failedToLoadInventorySummary', 'Failed to load inventory stock summary.')
            );
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.summaryLoading.set(false);
          this.utilityService.showError(
            err?.error?.message || err?.message || this.t('errorMessages.failedToLoadInventorySummary', 'Failed to load inventory stock summary.')
          );
          this.cdr.markForCheck();
        }
      });
  }

  getBranchColumnKey(branchId: string): string {
    return `${this.branchColPrefix}${branchId}`;
  }

  getBranchMetric(row: InventoryStockSummaryItem, colKey: string): InventoryStockBranchMetric | null {
    const branchId = colKey.startsWith(this.branchColPrefix) ? colKey.slice(this.branchColPrefix.length) : colKey;
    return row?.branches?.[branchId] ?? null;
  }

  private buildBaseSummaryColumns(freezeItemCols: boolean): SortableFilterColumn[] {
    return [
      {
        key: 'itemCode',
        header: this.t('label.itemCode', 'Item Code'),
        width: freezeItemCols ? '125px' : undefined,
        minWidth: freezeItemCols ? '125px' : '120px',
        maxWidth: freezeItemCols ? '125px' : undefined,
        frozen: freezeItemCols ? true : undefined,
        sortable: true,
        filterable: true,
        wrap: false
      },
      {
        key: 'itemName',
        header: this.t('label.itemName', 'Item Name'),
        width: freezeItemCols ? '190px' : undefined,
        minWidth: freezeItemCols ? '190px' : '180px',
        maxWidth: freezeItemCols ? '190px' : undefined,
        frozen: freezeItemCols ? true : undefined,
        sortable: true,
        filterable: true
      },
      {
        key: 'itemGroupName',
        header: this.t('label.itemGroup', 'Item Group'),
        minWidth: '140px',
        sortable: true,
        filterable: true
      },
      {
        key: 'itemSubGroupName',
        header: this.t('label.itemSubGroup', 'Item Sub Group'),
        minWidth: '140px',
        sortable: true,
        filterable: true
      },
      {
        key: 'uom',
        header: this.t('label.uom', 'UOM'),
        minWidth: '90px',
        align: 'center',
        sortable: true,
        filterable: true,
        wrap: false
      },
      {
        key: 'totalStockQty',
        header: this.t('label.totalQuantity', 'Total Qty'),
        minWidth: '125px',
        align: 'right',
        sortable: true,
        filterable: true,
        wrap: false
      },
      {
        key: 'totalStockValue',
        header: this.t('label.totalValue', 'Total Value'),
        minWidth: '140px',
        align: 'right',
        sortable: true,
        filterable: true,
        wrap: false
      }
    ];
  }

  private syncSummaryCellTemplates(): void {
    const baseTemplates: Record<string, TemplateRef<unknown>> = {};
    if (this.qtyCellTpl) {
      baseTemplates['totalStockQty'] = this.qtyCellTpl;
    }
    if (this.valueCellTpl) {
      baseTemplates['totalStockValue'] = this.valueCellTpl;
    }

    this.companyCellTemplates.set({ ...baseTemplates });

    const branchTemplates: Record<string, TemplateRef<unknown>> = { ...baseTemplates };
    if (this.branchStockCellTpl) {
      for (const branch of this.summaryBranches()) {
        branchTemplates[this.getBranchColumnKey(branch.branchId)] = this.branchStockCellTpl;
      }
    }
    this.branchCellTemplates.set(branchTemplates);
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
    this.showItemCoInventory = permissions.includes('write');
    this.showDownloadReport = permissions.includes('write');
  }

  getData(payload: any) {
    this.inventoryService
      .getOnHandInventoryList(this.buildPayload())
      .pipe(takeUntil(this.destroy$))
      .subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
        this.cdr.markForCheck();
      });
  }

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}), ...extra,
      include: {
        itemGroup: { select: { nameCode: true } },
        store: { select: { storeName: true } },
        itemSubGroup: { select: { nameCode: true } },
        location: { select: { nameCode: true } },
        stockStatus: { select: { nameCode: true } },
        item: { select: { nameCode: true } },
        inventoryStatus: { select: { nameCode: true } },
        onHandInventorySerial: {
          include: {
            item: { select: { nameCode: true } },
            location: { select: { nameCode: true } },
            inventoryStatus: { select: { nameCode: true } },
            stockStatus: { select: { nameCode: true } },
            store: { select: { storeName: true } }
          }
        },
        onHandInventoryLot: {
          include: {
            location: { select: { nameCode: true } },
            stockStatus: { select: { nameCode: true } },
            item: { select: { nameCode: true } },
            inventoryStatus: { select: { nameCode: true } }
          }
        }
      }
    };
  }

  downloadReport(payload: any) {
    this.inventoryService.downloadReport({ download: true }).subscribe(response => {
      // If the API returns a file URL, trigger download
      const url = response?.fileUrl;
      if (url) {
        const link = document.createElement('a');
        link.href = url;
        link.download = '';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        this.utilityService.showError(this.t('errorMessages.failedToDownload', 'Download URL not found.'));
      }
    }, error => {
      this.utilityService.showError(error?.message);
    });
  }

  onShowItemCoInventory(event: any) {
    const selectedRow = event && event.data ? event.data : event;
    if (!selectedRow || !selectedRow.companyId || !selectedRow.itemId) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowWithCompanyAndItem', 'Please select a row with companyId and itemId.'));
      return;
    }
    const payload: {} = {
      itemId: selectedRow.itemId,
      companyId: selectedRow.companyId
    };

    this.inventoryService.getInventoryItemByCompany(payload).pipe(takeUntil(this.destroy$)).subscribe({
      next: (response) => {
        if (response?.status === 'success' && response?.data) {
          this.inventoryDialogData = response.data;
          this.showInventoryDialog = true;
        } else {
          this.utilityService.showError(this.t('errorMessages.noInventoryDataFound', 'No inventory data found.'));
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.noInventoryDataFound', 'Error fetching inventory data.'));
        this.cdr.markForCheck();
      }
    });
  }

  closeInventoryDialog() {
    this.showInventoryDialog = false;
    this.inventoryDialogData = null;
    this.cdr.markForCheck();
  }

  getStatusClass(status: any): string {
    const statusStr = String(status);
    const statusMap: any = {
      'Available': 'status-available',
      'Allocated': 'status-allocated',
      'In-Transit': 'status-in-transit'
    };
    return statusMap[statusStr] || 'status-default';
  }

  getStatusKey(key: any): string {
    return String(key);
  }

  getStatusValue(value: any): any {
    return value as { qty: number; value: number; count: number };
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
