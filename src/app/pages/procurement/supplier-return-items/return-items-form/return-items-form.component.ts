import {
  Component, inject, OnInit, OnDestroy, AfterViewInit,
  ChangeDetectionStrategy, ChangeDetectorRef, ViewChild, TemplateRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, FormArray, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { DatePickerModule } from 'primeng/datepicker';
import { CheckboxModule } from 'primeng/checkbox';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { DropdownModule } from 'primeng/dropdown';

import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { LazyMultiselectDropdownComponent } from '@/shared/lazy-multiselect-dropdown/lazy-multiselect-dropdown.component';
import { SerialNoDialogComponent } from '@/shared/components/serial-no-dialog/serialNo-dialog.component';
import {
  SortableFilterTableComponent,
  SortableFilterColumn
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { VENDOR_ENDPOINTS, GSRN_ENDPOINTS, LOCATION_ENDPOINTS } from '@/apiEndPoint';
import { ProcurementService } from '../../procurement.service';

export interface ReturnTableRow {
  control: FormGroup;
  index: number;
  srNo: number;
  sheetId: string;
  gsrnId: string;
  gsrnNumber: string;
  gsrnDetailId: string;
  deliveryChallan: string;
  invoice: string;
  itemGroupId: string;
  itemSubGroupId: string;
  itemId: string;
  itemCode: string;
  itemLabel: string;
  itemDescription: string;
  itemSubGroupName: string;
  make: string;
  onHandQty: number;
  gsrnQty: number;
  returnQty: number;
  gsrnUom: string;
  uom: string;
  gsrnRate: number;
  rate: number;
  amount: number;
  stockStatus: string;
  defectReason: string;
  remarks: string;
  serialNo: string[];
  serialNos: string[];
  isSerialized: boolean;
  item?: any;
}

export interface AvailableGSRNItem {
  gsrnDetailId: string;
  itemId: string;
  itemGroupId?: string;
  itemSubGroupId?: string;
  itemLabel: string;
  itemCode: string;
  itemDescription: string;
  deliveryChallan?: string;
  invoice?: string;
  itemSubGroupName?: string;
  isSerialized: boolean;
  totalGsrnQty: number;
  uom: string;
  rate: number;
  make: string;
  item?: any;
  gsrnNumbers: string[];
  existingSerials: string[];
}

export interface GsrnSheet {
  id: string;
  gsrnNumber: string;
  branchId?: string;
  itemGroupId?: string;
  deliveryChallan?: string;
  invoice?: string;
  poNumber?: string;
  gsrnDate?: string;
  formattedDate?: string;
  branchName?: string;
  storeName?: string;
  isCollapsed: boolean;
  isLoading: boolean;

  // Available items in this document / GSRN
  availableItems: AvailableGSRNItem[];
  availableItemOptions: { label: string; value: string; data: AvailableGSRNItem }[];

  // Add-item controls state for this sheet
  selectedItemId: string | null;
  selectedGSRNItem: AvailableGSRNItem | null;
  onHandStockQty: number | null;
  onHandUom: string;
  isLoadingOnHand: boolean;
  newItemReturnQty: number | null;
  newItemDefectReason: string;
  newItemSerials: string[];

  // Items added to return for this sheet
  tableRows: ReturnTableRow[];
  isAllSelected: boolean;
}

@Component({
  selector: 'app-return-items-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    CardModule,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    DatePickerModule,
    CheckboxModule,
    ToastModule,
    TooltipModule,
    TagModule,
    DropdownModule,
    LazyDropdownComponent,
    LazyMultiselectDropdownComponent,
    SerialNoDialogComponent,
    SortableFilterTableComponent
  ],
  templateUrl: './return-items-form.component.html',
  styleUrl: './return-items-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReturnItemsFormComponent implements OnInit, AfterViewInit, OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private procurementService = inject(ProcurementService);
  private utilityService = inject(UtilityService);
  private translationService = inject(TranslationService);
  private cdr = inject(ChangeDetectorRef);
  private destroy$ = new Subject<void>();

  readonly t = this.translationService.translate.bind(this.translationService);

  returnForm!: FormGroup;
  isEditMode = false;
  isReadOnly = false;
  isSubmitting = false;

  recordId: string | null = null;
  selectedBranchId: string | null = null;
  returnUrl = '/procurement/return-items';

  // Vendor lazy dropdown config
  readonly vendorEndpoint = VENDOR_ENDPOINTS.GET_ALL;
  readonly vendorPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true },
    include: { status: { select: { codeValue: true } } },
    filters: { status: { codeValue: 'Approved' } }
  };
  selectedVendorOption: any = null;

  // Branch lazy dropdown config
  readonly branchEndpoint = LOCATION_ENDPOINTS.GET_ALL;
  readonly branchPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true }
  };
  selectedBranchOption: any = null;

  // GSRN lazy multiselect config
  readonly gsrnEndpoint = GSRN_ENDPOINTS.GET_ALL;
  selectedGsrns: any[] = [];
  selectedGsrnIds: string[] = [];

  gsrnPayload: any = {
    sortBy: 'id',
    sortOrder: 'desc',
    select: {
      id: true,
      gsrnNumber: true,
      gsrnDate: true,
      vendorId: true,
      itemGroupId: true,
      deliveryChallan: true,
      invoice: true,
      po: {
        select: {
          id: true,
          poNumber: true
        }
      }
    },
    filters: {}
  };

  gsrnCustomSearchFilter = (searchTerm: string): any => {
    const term = (searchTerm || '').trim();
    if (!term) return {};

    return {
      OR: [
        {
          deliveryChallan: {
            contains: term,
            mode: 'insensitive'
          }
        },
        {
          invoice: {
            contains: term,
            mode: 'insensitive'
          }
        },
        {
          po: {
            poNumber: {
              contains: term,
              mode: 'insensitive'
            }
          }
        },
        {
          gsrnNumber: {
            contains: term,
            mode: 'insensitive'
          }
        }
      ]
    };
  };

  gsrnClientFilter = (option: any, searchTerm: string): boolean => {
    if (!searchTerm) return true;
    const lower = searchTerm.toLowerCase();
    const label = String(option?.label ?? '').toLowerCase();
    const challan = String(option?.deliveryChallan ?? '').toLowerCase();
    const invoice = String(option?.invoice ?? '').toLowerCase();
    const poNum = String(option?.po?.poNumber ?? option?.poNumber ?? '').toLowerCase();
    const gsrnNum = String(option?.gsrnNumber ?? '').toLowerCase();

    return (
      label.includes(lower) ||
      challan.includes(lower) ||
      invoice.includes(lower) ||
      poNum.includes(lower) ||
      gsrnNum.includes(lower)
    );
  };

  formatDocumentLabel(doc: any, withDate: boolean = false): string {
    if (!doc) return '';
    const parts: string[] = [];
    const dc = doc.deliveryChallan;
    const inv = doc.invoice;
    const poNum = doc.po?.poNumber || doc.poNumber;

    if (dc) {
      parts.push(`Delivery Challan: ${dc}`);
    }
    if (inv) {
      parts.push(`Invoice: ${inv}`);
    }
    if (poNum) {
      parts.push(`PO: ${poNum}`);
    }

    let dateStr = '';
    if (withDate && doc.gsrnDate) {
      const d = new Date(doc.gsrnDate);
      if (!isNaN(d.getTime())) {
        dateStr = d.toLocaleDateString();
      }
    }

    if (parts.length > 0) {
      const base = parts.join(' | ');
      return dateStr ? `${base} (${dateStr})` : base;
    }

    // Only fallback if none of Delivery Challan, Invoice, or PO are present
    const num = doc.gsrnNumber || doc.gsrnNo || doc.documentNumber || `Doc #${doc.id || doc.value}`;
    return dateStr ? `${num} (${dateStr})` : `${num}`;
  }

  gsrnResponseTransform = (res: any): any[] => {
    const list = res?.data?.data || res?.data || [];
    return list.map((item: any) => {
      const label = this.formatDocumentLabel(item, true);
      return {
        ...item,
        label,
        value: item.id
      };
    });
  };

  // Dedicated Collapsible Sheets for each selected GSRN
  gsrnSheets: GsrnSheet[] = [];

  // Sortable filter table column definitions
  tableColumns: SortableFilterColumn[] = [
    { key: 'select', header: '', sortable: false, filterable: false, minWidth: '3.5rem', align: 'center' },
    { key: 'srNo', header: '#', sortable: true, filterable: true, minWidth: '3.5rem', align: 'center' },
    { key: 'itemLabel', header: 'Item', sortable: true, filterable: true, minWidth: '12rem' },
    { key: 'itemCode', header: 'Item Code', sortable: true, filterable: true, minWidth: '8rem' },
    { key: 'itemSubGroupName', header: 'Item Sub Group', sortable: true, filterable: true, minWidth: '10rem' },
    { key: 'onHandQty', header: 'Available Stock (AVL)', sortable: true, filterable: true, minWidth: '9rem', align: 'center' },
    { key: 'returnQty', header: 'Return Qty', sortable: false, filterable: false, minWidth: '7.5rem', align: 'center' },
    { key: 'gsrnUom', header: 'UOM', sortable: true, filterable: true, minWidth: '5rem', align: 'center' },
    { key: 'gsrnRate', header: 'Rate', sortable: true, filterable: true, minWidth: '6rem', align: 'right' },
    { key: 'amount', header: 'Return Amount', sortable: true, filterable: true, minWidth: '8rem', align: 'right' },
    { key: 'defectReason', header: 'Defect Reason / Remarks', sortable: true, filterable: true, minWidth: '12rem' },
    { key: 'serialNo', header: 'Serial Numbers', sortable: false, filterable: false, minWidth: '10rem', align: 'center' }
  ];

  cellTemplatesMap: { [key: string]: TemplateRef<any> } = {};

  @ViewChild('selectCol', { static: true }) selectCol!: TemplateRef<any>;
  @ViewChild('srNoCol', { static: true }) srNoCol!: TemplateRef<any>;
  @ViewChild('onHandQtyCol', { static: true }) onHandQtyCol!: TemplateRef<any>;
  @ViewChild('returnQtyCol', { static: true }) returnQtyCol!: TemplateRef<any>;
  @ViewChild('amountCol', { static: true }) amountCol!: TemplateRef<any>;
  @ViewChild('stockStatusCol', { static: true }) stockStatusCol!: TemplateRef<any>;
  @ViewChild('defectReasonCol', { static: true }) defectReasonCol!: TemplateRef<any>;
  @ViewChild('serialNoCol', { static: true }) serialNoCol!: TemplateRef<any>;
  @ViewChild('actionCol', { static: true }) actionCol!: TemplateRef<any>;

  // Serial dialog state (Modal only)
  serialDialogVisible = false;
  activeSerialSheet: GsrnSheet | null = null;
  activeSerialRow: ReturnTableRow | null = null;
  activeSerialIsNewItem = false;
  serialQty = 0;
  initialSerials: string[] = [];

  get gsrnDetails(): FormArray {
    return this.returnForm.get('gsrnDetails') as FormArray;
  }

  get totalReturnedItemsCount(): number {
    return this.gsrnSheets.reduce((sum, sheet) => sum + sheet.tableRows.length, 0);
  }

  get totalSelectedCount(): number {
    return this.gsrnSheets.reduce(
      (sum, sheet) => sum + sheet.tableRows.filter(r => r.control.get('isSelected')?.value).length,
      0
    );
  }

  get totalReturnQty(): number {
    return this.gsrnSheets.reduce(
      (sum, sheet) =>
        sum +
        sheet.tableRows
          .filter(r => r.control.get('isSelected')?.value)
          .reduce((s, r) => s + (Number(r.control.get('returnQty')?.value) || 0), 0),
      0
    );
  }

  get totalReturnAmount(): number {
    return this.gsrnSheets.reduce(
      (sum, sheet) =>
        sum +
        sheet.tableRows
          .filter(r => r.control.get('isSelected')?.value)
          .reduce((s, r) => s + (Number(r.control.get('amount')?.value) || 0), 0),
      0
    );
  }

  getSheetReturnQty(sheet: GsrnSheet): number {
    return sheet.tableRows
      .filter(r => r.control.get('isSelected')?.value)
      .reduce((sum, r) => sum + (Number(r.control.get('returnQty')?.value) || 0), 0);
  }

  getSheetMaxReturnQty(sheet: GsrnSheet): number {
    const stock = sheet.onHandStockQty !== null && sheet.onHandStockQty !== undefined ? sheet.onHandStockQty : 999999;
    const gsrn = sheet.selectedGSRNItem?.totalGsrnQty ? sheet.selectedGSRNItem.totalGsrnQty : 999999;
    return Math.max(0, Math.min(stock, gsrn));
  }

  getRowMaxReturnQty(row: ReturnTableRow): number {
    const stock = row.onHandQty !== null && row.onHandQty !== undefined && row.onHandQty > 0 ? row.onHandQty : 999999;
    const gsrn = row.gsrnQty !== null && row.gsrnQty !== undefined && row.gsrnQty > 0 ? row.gsrnQty : 999999;
    return Math.max(0, Math.min(stock, gsrn));
  }

  getSheetReturnAmount(sheet: GsrnSheet): number {
    return sheet.tableRows
      .filter(r => r.control.get('isSelected')?.value)
      .reduce((sum, r) => sum + (Number(r.control.get('amount')?.value) || 0), 0);
  }

  getSheetTitle(sheet: GsrnSheet): string {
    return this.formatDocumentLabel(sheet);
  }

  getSheetShortTitle(sheet: GsrnSheet): string {
    return this.formatDocumentLabel(sheet);
  }

  trackBySheetId(_index: number, sheet: GsrnSheet): string {
    return sheet.id;
  }

  ngOnInit(): void {
    this.initForm();
    this.handleRouteAndState();
    this.initCellTemplates();
  }

  ngAfterViewInit(): void {
    this.initCellTemplates();
    this.cdr.markForCheck();
  }

  private initCellTemplates(): void {
    this.cellTemplatesMap = {
      select: this.selectCol,
      srNo: this.srNoCol,
      onHandQty: this.onHandQtyCol,
      returnQty: this.returnQtyCol,
      amount: this.amountCol,
      stockStatus: this.stockStatusCol,
      defectReason: this.defectReasonCol,
      serialNo: this.serialNoCol
    };
  }

  private initForm(): void {
    this.returnForm = this.fb.group({
      vendorId: [null, Validators.required],
      branchId: [null, Validators.required],
      itemGroupId: [null],
      gsrnIds: [{ value: [], disabled: true }, Validators.required],
      returnDate: [new Date(), Validators.required],
      returnReason: ['', Validators.required],
      description: [''],
      gsrnDetails: this.fb.array([])
    });
  }

  private handleRouteAndState(): void {
    const navigation = (window as any).history.state;
    const info = navigation?.info;
    if (info?.returnUrl) {
      this.returnUrl = info.returnUrl;
    }

    if (info?.viewOnly) {
      this.isReadOnly = true;
    }

    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.recordId = id;
        this.isEditMode = true;
        this.loadExistingReturn(id);
      } else if (info?.initialValue) {
        this.recordId = info.initialValue.id;
        this.isEditMode = true;
        this.loadExistingReturn(info.initialValue.id, info.initialValue);
      }
    });
  }

  onVendorOptionSelect(option: any): void {
    const prevVendorId = this.returnForm.get('vendorId')?.value;
    this.selectedVendorOption = option;
    const vendorId = option?.id ?? null;

    if (prevVendorId !== vendorId) {
      this.selectedBranchOption = null;
      this.selectedBranchId = null;
      this.returnForm.patchValue({ vendorId, branchId: null, gsrnIds: [] });
    } else {
      this.returnForm.patchValue({ vendorId, gsrnIds: [] });
    }

    // Update GSRN payload filter and check both vendor and branch
    this.updateGsrnFilters();
    this.resetGsrnAndSheets();
  }

  onBranchOptionSelect(option: any): void {
    this.selectedBranchOption = option;
    const branchId = option?.id ?? null;
    this.selectedBranchId = branchId;
    this.returnForm.patchValue({ branchId, gsrnIds: [] });

    // Update GSRN payload filter and check both vendor and branch
    this.updateGsrnFilters();
    this.resetGsrnAndSheets();
  }

  private updateGsrnFilters(): void {
    const vendorId = this.returnForm.get('vendorId')?.value;
    const branchId = this.returnForm.get('branchId')?.value;
    const gsrnControl = this.returnForm.get('gsrnIds');

    const bothSelected = Boolean(vendorId && branchId);

    const filters: any = {
      gsrnType: {
        codeValue: {
          contains: 'PO',
          mode: 'insensitive'
        }
      }
    };

    if (vendorId) {
      filters.vendorId = vendorId;
    }
    if (branchId) {
      filters.branchId = branchId;
    }

    this.gsrnPayload = {
      ...this.gsrnPayload,
      filters
    };

    if (bothSelected && !this.isReadOnly && !this.isEditMode) {
      gsrnControl?.enable();
    } else {
      gsrnControl?.disable();
    }

    this.returnForm.updateValueAndValidity();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  private resetGsrnAndSheets(): void {
    this.selectedGsrns = [];
    this.selectedGsrnIds = [];
    this.gsrnSheets = [];
    this.gsrnDetails.clear();
    this.returnForm.patchValue({ gsrnIds: [], itemGroupId: null });
    this.returnForm.updateValueAndValidity();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  onGsrnOptionsSelect(options: any[]): void {
    this.selectedGsrns = options || [];
    const ids = (options || []).map(o => o.id || o.value).filter(Boolean);
    const itemGroupId = (options || []).find(o => o.itemGroupId)?.itemGroupId || null;
    this.selectedGsrnIds = ids;
    this.returnForm.patchValue({ gsrnIds: ids, ...(itemGroupId ? { itemGroupId } : {}) });
    this.returnForm.get('gsrnIds')?.updateValueAndValidity();
    this.returnForm.updateValueAndValidity();
    this.syncGsrnSheetsWithSelectedIds(ids, options);
  }

  onGsrnValuesChange(values: any[]): void {
    const ids = (values || []).map(v => typeof v === 'object' ? v.id || v.value : v).filter(Boolean);
    this.selectedGsrnIds = ids;
    const itemGroupId = this.selectedGsrns.find(o => o.itemGroupId)?.itemGroupId || null;
    this.returnForm.patchValue({ gsrnIds: ids, ...(itemGroupId ? { itemGroupId } : {}) });
    this.returnForm.get('gsrnIds')?.updateValueAndValidity();
    this.returnForm.updateValueAndValidity();
    this.syncGsrnSheetsWithSelectedIds(ids, this.selectedGsrns);
  }

  private syncGsrnSheetsWithSelectedIds(ids: string[], optionsData?: any[]): void {
    const currentSheetIds = new Set(this.gsrnSheets.map(s => s.id));
    const newSelectedIdsSet = new Set(ids);

    // Filter out removed sheets and cleanup their form controls in gsrnDetails
    this.gsrnSheets = this.gsrnSheets.filter(sheet => {
      const keep = newSelectedIdsSet.has(sheet.id);
      if (!keep) {
        sheet.tableRows.forEach(row => {
          const idx = this.gsrnDetails.controls.findIndex(ctrl => ctrl === row.control);
          if (idx >= 0) {
            this.gsrnDetails.removeAt(idx);
          }
        });
      }
      return keep;
    });

    // Identify newly added IDs
    const newIds = ids.filter(id => !currentSheetIds.has(id));

    if (newIds.length > 0) {
      newIds.forEach(id => {
        const opt = (optionsData || []).find(o => (o.id || o.value) === id);
        const poNum = opt?.po?.poNumber || opt?.poNumber || '';
        const deliveryChallan = opt?.deliveryChallan || '';
        const invoice = opt?.invoice || '';
        const label = this.formatDocumentLabel(opt) || `Doc #${id}`;
        const itemGroupId = opt?.itemGroupId || '';
        const newSheet: GsrnSheet = {
          id,
          gsrnNumber: opt?.gsrnNumber || label,
          itemGroupId,
          deliveryChallan,
          invoice,
          poNumber: poNum,
          gsrnDate: opt?.gsrnDate,
          formattedDate: this.formatDate(opt?.gsrnDate),
          branchName: opt?.branch?.nameCode || '',
          storeName: opt?.store?.storeName || '',
          isCollapsed: false,
          isLoading: true,
          availableItems: [],
          availableItemOptions: [],
          selectedItemId: null,
          selectedGSRNItem: null,
          onHandStockQty: null,
          onHandUom: '',
          isLoadingOnHand: false,
          newItemReturnQty: null,
          newItemDefectReason: 'Defective item return',
          newItemSerials: [],
          tableRows: [],
          isAllSelected: true
        };
        this.gsrnSheets.push(newSheet);
      });

      this.fetchDetailsForSheets(newIds);
    }

    this.returnForm.updateValueAndValidity();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  private fetchDetailsForSheets(ids: string[]): void {
    const payload = {
      page: 1,
      limit: 100,
      filters: {
        id: { in: ids }
      },
      include: {
        gsrnDetails: {
          include: {
            item: {
              select: {
                id: true,
                nameCode: true,
                itemCode: true,
                serialNumber: true,
                itemGroupId: true,
                itemSubGroupId: true,
                make: true
              }
            },
            itemSubGroup: { select: { id: true, nameCode: true } },
            itemGroup: { select: { id: true, nameCode: true } },
            itemStatus: { select: { id: true, status: true, code: true, nameCode: true } },
            invStatus: { select: { id: true, nameCode: true } },
            gsrnSerial: true
          }
        },
        vendor: { select: { id: true, nameCode: true } },
        branch: { select: { id: true, nameCode: true } },
        store: { select: { id: true, storeName: true } },
        po: { select: { id: true, poNumber: true } }
      }
    };

    this.procurementService.getGsrn(payload).subscribe({
      next: (res: any) => {
        const gsrnList = res?.data?.data || res?.data || [];
        for (const gsrn of gsrnList) {
          const sheet = this.gsrnSheets.find(s => String(s.id) === String(gsrn.id));
          if (sheet) {
            sheet.isLoading = false;
            sheet.branchId = gsrn.branchId || gsrn.branch?.id || '';
            sheet.itemGroupId = gsrn.itemGroupId || sheet.itemGroupId || '';
            sheet.gsrnNumber = gsrn.gsrnNumber || sheet.gsrnNumber;
            sheet.deliveryChallan = gsrn.deliveryChallan || sheet.deliveryChallan;
            sheet.invoice = gsrn.invoice || sheet.invoice;
            sheet.poNumber = gsrn.po?.poNumber || gsrn.poNumber || sheet.poNumber;
            sheet.gsrnDate = gsrn.gsrnDate;
            sheet.formattedDate = this.formatDate(gsrn.gsrnDate);
            sheet.branchName = gsrn.branch?.nameCode || sheet.branchName;
            sheet.storeName = gsrn.store?.storeName || sheet.storeName;
            sheet.availableItems = this.extractItemsFromSingleGsrn(gsrn);
            sheet.availableItemOptions = sheet.availableItems.map(item => ({
              label: `${item.itemLabel} (${item.itemCode || 'No Code'}) — Received Qty: ${item.totalGsrnQty} ${item.uom}`,
              value: item.itemId,
              data: item
            }));

            if (!this.selectedBranchId && sheet.branchId) {
              this.selectedBranchId = sheet.branchId;
            }
          }
        }
        ids.forEach(id => {
          const s = this.gsrnSheets.find(sheet => String(sheet.id) === String(id));
          if (s && s.isLoading) {
            s.isLoading = false;
          }
        });
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: () => {
        ids.forEach(id => {
          const s = this.gsrnSheets.find(sheet => String(sheet.id) === String(id));
          if (s) {
            s.isLoading = false;
          }
        });
        this.utilityService.showError('Failed to fetch details for selected GSRN(s).');
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      }
    });
  }

  private extractItemsFromSingleGsrn(gsrn: any): AvailableGSRNItem[] {
    const itemMap = new Map<string, AvailableGSRNItem>();
    const gsrnNumber = gsrn.gsrnNumber || `GSRN #${gsrn.id}`;
    const details = gsrn.gsrnDetails || [];

    for (const detail of details) {
      const itemId = detail.itemId || detail.item?.id;
      if (!itemId) continue;

      const key = String(itemId);
      const gsrnDetailId = detail.id || '';
      const gsrnQty = Number(detail.gsrnQty ?? detail.receivedQty ?? 1);
      const rate = Number(detail.gsrnRate ?? detail.unitRate ?? detail.rate ?? 0);
      const uom = detail.gsrnUom || detail.poUom || detail.uom || 'Each';
      const make = detail.make || detail.item?.make?.nameCode || detail.item?.make || '';
      const itemGroupId = detail.itemGroupId || detail.item?.itemGroupId || detail.itemGroup?.id || gsrn.itemGroupId || '';
      const itemSubGroupId = detail.itemSubGroupId || detail.item?.itemSubGroupId || detail.itemSubGroup?.id || '';
      const itemSubGroupName = detail.itemSubGroup?.nameCode || '';
      const itemLabel = detail.itemLabel || detail.item?.nameCode || detail.itemDescription || 'Unknown Item';
      const itemCode = detail.itemCode || detail.item?.itemCode || '';
      const itemDescription = detail.itemDescription || detail.item?.nameCode || itemLabel;
      const deliveryChallan = gsrn.deliveryChallan || '';
      const invoice = gsrn.invoice || '';
      const isSerialized = Boolean(
        detail.item?.serialNumber === true ||
        detail.serialNumber === true ||
        detail.isSerialized === true ||
        (Array.isArray(detail.gsrnSerial) && detail.gsrnSerial.length > 0)
      );
      const serials = this.extractSerialNumbers(detail);

      if (itemMap.has(key)) {
        const existing = itemMap.get(key)!;
        existing.totalGsrnQty += gsrnQty;
        if (serials.length > 0) {
          existing.existingSerials = Array.from(new Set([...existing.existingSerials, ...serials]));
        }
        if (rate > 0 && existing.rate === 0) {
          existing.rate = rate;
        }
        if (!existing.gsrnDetailId && gsrnDetailId) {
          existing.gsrnDetailId = gsrnDetailId;
        }
        if (!existing.itemGroupId && itemGroupId) {
          existing.itemGroupId = itemGroupId;
        }
        if (!existing.itemSubGroupId && itemSubGroupId) {
          existing.itemSubGroupId = itemSubGroupId;
        }
      } else {
        itemMap.set(key, {
          gsrnDetailId,
          itemId: String(itemId),
          itemGroupId,
          itemSubGroupId,
          itemLabel,
          itemCode,
          itemDescription,
          deliveryChallan,
          invoice,
          itemSubGroupName,
          isSerialized,
          totalGsrnQty: gsrnQty,
          uom,
          rate,
          make,
          item: detail.item,
          gsrnNumbers: [gsrnNumber],
          existingSerials: serials
        });
      }
    }

    return Array.from(itemMap.values());
  }

  private formatDate(dateVal: any): string {
    if (!dateVal) return '';
    const d = new Date(dateVal);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString();
  }

  // --- Per-Sheet Collapsible Actions ---
  toggleSheetCollapse(sheet: GsrnSheet): void {
    sheet.isCollapsed = !sheet.isCollapsed;
    this.cdr.markForCheck();
  }

  expandAllSheets(): void {
    this.gsrnSheets.forEach(s => (s.isCollapsed = false));
    this.cdr.markForCheck();
  }

  collapseAllSheets(): void {
    this.gsrnSheets.forEach(s => (s.isCollapsed = true));
    this.cdr.markForCheck();
  }

  // --- Per-Sheet Add Item Flow ---
  onSheetItemSelect(sheet: GsrnSheet, itemId: string): void {
    sheet.selectedItemId = itemId;
    const item = sheet.availableItems.find(i => i.itemId === itemId);
    sheet.selectedGSRNItem = item || null;
    sheet.onHandStockQty = null;
    sheet.onHandUom = item?.uom || 'Each';
    sheet.newItemReturnQty = null;
    sheet.newItemSerials = [];

    if (itemId) {
      this.checkSheetOnHandStock(sheet, itemId);
    }
    this.cdr.markForCheck();
  }

  checkSheetOnHandStock(sheet: GsrnSheet, itemId: string): void {
    sheet.isLoadingOnHand = true;
    this.cdr.markForCheck();

    const payload = {
      page: 1,
      limit: 50,
      filters: {
        itemId: itemId,
        stockStatus: {
          nameCode: 'Available (AVL)'
        }
      },
      select: {
        id: true,
        stockQty: true,
        uom: true,
        stockStatus: { select: { id: true, nameCode: true } }
      }
    };

    this.procurementService.getOnHandInventory(payload).subscribe({
      next: (res: any) => {
        sheet.isLoadingOnHand = false;
        const list = res?.data?.data || res?.data || [];
        const totalStock = list.reduce((sum: number, rec: any) => sum + (Number(rec.stockQty) || 0), 0);
        sheet.onHandStockQty = totalStock;
        if (list.length > 0 && list[0].uom) {
          sheet.onHandUom = list[0].uom;
        }
        this.cdr.markForCheck();
      },
      error: () => {
        sheet.isLoadingOnHand = false;
        sheet.onHandStockQty = 0;
        this.utilityService.showWarn('Could not load onhand stock availability.');
        this.cdr.markForCheck();
      }
    });
  }

  // Modal Dialog trigger for new item serial numbers
  openSheetItemSerialDialog(sheet: GsrnSheet): void {
    if (!sheet.selectedGSRNItem) {
      this.utilityService.showWarn('Please select an item first.');
      return;
    }
    const qty = Number(sheet.newItemReturnQty) || 1;
    this.activeSerialSheet = sheet;
    this.activeSerialRow = null;
    this.activeSerialIsNewItem = true;
    this.serialQty = qty;
    this.initialSerials = [...sheet.newItemSerials];
    this.serialDialogVisible = true;
    this.cdr.markForCheck();
  }

  addItemToSheet(sheet: GsrnSheet): void {
    if (!sheet.selectedGSRNItem) {
      this.utilityService.showWarn('Please select an item to return.');
      return;
    }

    const returnQty = Number(sheet.newItemReturnQty);
    if (!returnQty || returnQty <= 0) {
      this.utilityService.showWarn('Please enter a valid return quantity (greater than 0).');
      return;
    }

    if (sheet.onHandStockQty !== null && sheet.onHandStockQty <= 0) {
      this.utilityService.showWarn('Cannot return item: No Available (AVL) stock on hand.');
      return;
    }

    if (sheet.onHandStockQty !== null && returnQty > sheet.onHandStockQty) {
      this.utilityService.showWarn(
        `Return quantity (${returnQty}) cannot exceed Available stock on hand (${sheet.onHandStockQty}).`
      );
      return;
    }

    if (sheet.selectedGSRNItem.totalGsrnQty && returnQty > sheet.selectedGSRNItem.totalGsrnQty) {
      this.utilityService.showWarn(
        `Return quantity (${returnQty}) cannot exceed GSRN quantity (${sheet.selectedGSRNItem.totalGsrnQty}).`
      );
      return;
    }

    // Modal-based serial validation
    if (sheet.selectedGSRNItem.isSerialized) {
      if (sheet.newItemSerials.length !== returnQty) {
        this.utilityService.showWarn(
          `Please enter exactly ${returnQty} serial number(s) using the "Enter Serials" button. Currently entered: ${sheet.newItemSerials.length}.`
        );
        this.openSheetItemSerialDialog(sheet);
        return;
      }
    }

    const existingIndex = sheet.tableRows.findIndex(
      row => row.control.get('itemId')?.value === sheet.selectedGSRNItem!.itemId
    );
    if (existingIndex >= 0) {
      this.utilityService.showWarn(
        `Item "${sheet.selectedGSRNItem.itemLabel}" is already added to ${this.getSheetShortTitle(sheet)}. You can adjust its quantity directly in the table.`
      );
      return;
    }

    const rate = Number(sheet.selectedGSRNItem.rate) || 0;
    const amount = returnQty * rate;
    const gsrnDetailId = sheet.selectedGSRNItem.gsrnDetailId || '';
    const itemGroupId = sheet.selectedGSRNItem.itemGroupId || sheet.itemGroupId || this.returnForm.get('itemGroupId')?.value || '';
    const itemSubGroupId = sheet.selectedGSRNItem.itemSubGroupId || '';
    const deliveryChallan = sheet.deliveryChallan || sheet.selectedGSRNItem.deliveryChallan || '';
    const invoice = sheet.invoice || sheet.selectedGSRNItem.invoice || '';
    const itemDescription = sheet.selectedGSRNItem.itemDescription || sheet.selectedGSRNItem.itemLabel;
    const remarks = sheet.newItemDefectReason || 'Defective item return';
    const serials = [...sheet.newItemSerials];
    const maxAllowed = this.getSheetMaxReturnQty(sheet);

    const group = this.fb.group({
      isSelected: [true],
      id: [null],
      sheetId: [sheet.id],
      gsrnId: [sheet.id],
      gsrnNumber: [sheet.gsrnNumber],
      gsrnDetailId: [gsrnDetailId],
      deliveryChallan: [deliveryChallan],
      invoice: [invoice],
      itemGroupId: [itemGroupId],
      itemSubGroupId: [itemSubGroupId],
      itemId: [sheet.selectedGSRNItem.itemId, Validators.required],
      itemLabel: [sheet.selectedGSRNItem.itemLabel],
      itemCode: [sheet.selectedGSRNItem.itemCode],
      itemDescription: [itemDescription],
      itemSubGroupName: [sheet.selectedGSRNItem.itemSubGroupName || ''],
      make: [sheet.selectedGSRNItem.make || ''],
      onHandQty: [sheet.onHandStockQty || 0],
      gsrnQty: [sheet.selectedGSRNItem.totalGsrnQty || 0],
      returnQty: [returnQty, [Validators.required, Validators.min(1), Validators.max(maxAllowed)]],
      gsrnUom: [sheet.onHandUom || sheet.selectedGSRNItem.uom || 'Each'],
      uom: [sheet.onHandUom || sheet.selectedGSRNItem.uom || 'Each'],
      gsrnRate: [rate],
      rate: [rate],
      amount: [amount],
      stockStatus: ['Available (AVL)'],
      defectReason: [remarks],
      remarks: [remarks],
      isSerialized: [sheet.selectedGSRNItem.isSerialized],
      serialNo: this.fb.control<string[]>(serials),
      serialNos: this.fb.control<string[]>(serials),
      item: [sheet.selectedGSRNItem.item]
    });

    this.gsrnDetails.push(group);

    const newIndex = sheet.tableRows.length;
    const newRow: ReturnTableRow = {
      control: group,
      index: newIndex,
      srNo: newIndex + 1,
      sheetId: sheet.id,
      gsrnId: sheet.id,
      gsrnNumber: sheet.gsrnNumber,
      gsrnDetailId: gsrnDetailId,
      deliveryChallan: deliveryChallan,
      invoice: invoice,
      itemGroupId: itemGroupId,
      itemSubGroupId: itemSubGroupId,
      itemId: sheet.selectedGSRNItem.itemId,
      itemLabel: sheet.selectedGSRNItem.itemLabel,
      itemCode: sheet.selectedGSRNItem.itemCode,
      itemDescription: itemDescription,
      itemSubGroupName: sheet.selectedGSRNItem.itemSubGroupName || '',
      make: sheet.selectedGSRNItem.make || '',
      onHandQty: sheet.onHandStockQty || 0,
      gsrnQty: sheet.selectedGSRNItem.totalGsrnQty || 0,
      returnQty: returnQty,
      gsrnUom: sheet.onHandUom || sheet.selectedGSRNItem.uom || 'Each',
      uom: sheet.onHandUom || sheet.selectedGSRNItem.uom || 'Each',
      gsrnRate: rate,
      rate: rate,
      amount: amount,
      stockStatus: 'Available (AVL)',
      defectReason: remarks,
      remarks: remarks,
      serialNo: serials,
      serialNos: serials,
      isSerialized: sheet.selectedGSRNItem.isSerialized,
      item: sheet.selectedGSRNItem.item
    };

    // CRITICAL: Immutable array update so SortableFilterTableComponent detects the new data
    sheet.tableRows = [...sheet.tableRows, newRow];
    sheet.isAllSelected = sheet.tableRows.every(r => r.control.get('isSelected')?.value);

    // Reset sheet add item inputs
    sheet.selectedItemId = null;
    sheet.selectedGSRNItem = null;
    sheet.onHandStockQty = null;
    sheet.onHandUom = '';
    sheet.newItemReturnQty = null;
    sheet.newItemDefectReason = 'Defective item return';
    sheet.newItemSerials = [];

    this.returnForm.updateValueAndValidity();
    this.utilityService.showSuccess(`Added item to ${this.getSheetShortTitle(sheet)}`);
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  deleteSheetTableRow(sheet: GsrnSheet, rowIndex: number): void {
    const row = sheet.tableRows[rowIndex];
    if (!row) return;

    const formIndex = this.gsrnDetails.controls.findIndex(ctrl => ctrl === row.control);
    if (formIndex >= 0) {
      this.gsrnDetails.removeAt(formIndex);
    }

    const updatedRows = sheet.tableRows.filter((_, i) => i !== rowIndex);
    updatedRows.forEach((r, idx) => {
      r.index = idx;
      r.srNo = idx + 1;
    });

    // Immutable update
    sheet.tableRows = updatedRows;
    sheet.isAllSelected = sheet.tableRows.length > 0 && sheet.tableRows.every(r => r.control.get('isSelected')?.value);

    this.returnForm.updateValueAndValidity();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  deleteSheetRow(row: ReturnTableRow): void {
    const sheet = this.gsrnSheets.find(s => s.id === row.sheetId);
    if (!sheet) return;
    const idx = sheet.tableRows.findIndex(r => r === row);
    if (idx >= 0) {
      this.deleteSheetTableRow(sheet, idx);
    }
  }

  // --- Row Checkbox & Input Helpers ---
  toggleSheetSelectAll(sheet: GsrnSheet, checked: boolean): void {
    sheet.isAllSelected = checked;
    sheet.tableRows.forEach(row => {
      row.control.patchValue({ isSelected: checked });
    });
    sheet.tableRows = [...sheet.tableRows];
    this.returnForm.updateValueAndValidity();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  onSheetRowSelectToggle(sheet: GsrnSheet, _row: ReturnTableRow): void {
    sheet.isAllSelected = sheet.tableRows.every(r => r.control.get('isSelected')?.value);
    sheet.tableRows = [...sheet.tableRows];
    this.returnForm.updateValueAndValidity();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  onRowSelectToggleByRow(row: ReturnTableRow): void {
    const sheet = this.gsrnSheets.find(s => s.id === row.sheetId);
    if (sheet) {
      this.onSheetRowSelectToggle(sheet, row);
    }
  }

  onSheetReturnQtyInput(sheet: GsrnSheet, row: ReturnTableRow): void {
    let qty = Number(row.control.get('returnQty')?.value) || 0;
    const maxAllowed = this.getRowMaxReturnQty(row);
    if (qty > maxAllowed) {
      qty = maxAllowed;
      row.control.patchValue({ returnQty: qty });
      this.utilityService.showWarn(
        `Return quantity cannot exceed available stock (${row.onHandQty}) and GSRN quantity (${row.gsrnQty}). Maximum allowed is ${maxAllowed}.`
      );
    }
    const rate = Number(row.control.get('rate')?.value ?? row.control.get('gsrnRate')?.value) || 0;
    const amount = qty * rate;
    row.control.patchValue({ amount, returnQty: qty }, { emitEvent: false });
    row.amount = amount;
    row.returnQty = qty;
    sheet.tableRows = [...sheet.tableRows];
    this.returnForm.updateValueAndValidity();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  onSheetReturnQtyInputByRow(row: ReturnTableRow): void {
    const sheet = this.gsrnSheets.find(s => s.id === row.sheetId);
    if (sheet) {
      this.onSheetReturnQtyInput(sheet, row);
    }
  }

  // --- Serial Number Modal Helpers ---
  getSerialCount(row: ReturnTableRow): number {
    const list = row.control.get('serialNos')?.value || row.control.get('serialNo')?.value || row.serialNos || row.serialNo || [];
    return Array.isArray(list) ? list.length : 0;
  }

  openRowSerialDialog(sheet: GsrnSheet, row: ReturnTableRow): void {
    this.activeSerialSheet = sheet;
    this.activeSerialRow = row;
    this.activeSerialIsNewItem = false;
    this.serialQty = Number(row.control.get('returnQty')?.value) || 1;
    this.initialSerials = row.control.get('serialNos')?.value || row.control.get('serialNo')?.value || [];
    this.serialDialogVisible = true;
    this.cdr.markForCheck();
  }

  openRowSerialDialogByRow(row: ReturnTableRow): void {
    const sheet = this.gsrnSheets.find(s => s.id === row.sheetId);
    if (sheet) {
      this.openRowSerialDialog(sheet, row);
    }
  }

  saveSerials(serials: string[]): void {
    if (this.activeSerialRow) {
      this.activeSerialRow.control.patchValue({ serialNo: serials, serialNos: serials });
      this.activeSerialRow.serialNo = serials;
      this.activeSerialRow.serialNos = serials;
      if (this.activeSerialSheet) {
        this.activeSerialSheet.tableRows = [...this.activeSerialSheet.tableRows];
      }
    } else if (this.activeSerialSheet && this.activeSerialIsNewItem) {
      this.activeSerialSheet.newItemSerials = serials;
    }
    this.closeSerialDialog();
    this.returnForm.updateValueAndValidity();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  closeSerialDialog(): void {
    this.serialDialogVisible = false;
    this.activeSerialSheet = null;
    this.activeSerialRow = null;
    this.activeSerialIsNewItem = false;
    this.cdr.markForCheck();
  }

  private extractSerialNumbers(detail: any): string[] {
    if (!detail) return [];
    if (Array.isArray(detail.gsrnSerial) && detail.gsrnSerial.length > 0) {
      const list = detail.gsrnSerial.map((s: any) => s?.serialNo ?? s?.serialNumber ?? s).filter(Boolean);
      if (list.length > 0) return list.map((s: any) => String(s));
    }
    if (Array.isArray(detail.serialNos) && detail.serialNos.length > 0) {
      const list = detail.serialNos.filter(Boolean);
      if (list.length > 0) return list.map((s: any) => String(s));
    }
    if (Array.isArray(detail.serialNo) && detail.serialNo.length > 0) {
      const list = detail.serialNo.filter(Boolean);
      if (list.length > 0) return list.map((s: any) => String(s));
    }
    if (detail.serialNumber && String(detail.serialNumber).trim() !== '') {
      return [String(detail.serialNumber).trim()];
    }
    if (detail.serialNo && typeof detail.serialNo === 'string' && detail.serialNo.trim() !== '') {
      return [detail.serialNo.trim()];
    }
    return [];
  }

  private createGsrnDetailFormGroup(row: any, _index: number): FormGroup {
    const returnQty = Number(row.returnQty ?? row.gsrnQty ?? row.receivedQty ?? 1);
    const gsrnQty = Number(row.gsrnQty ?? returnQty);
    const onHandQty = Number(row.onHandQty ?? gsrnQty);
    const rate = Number(row.rate ?? row.gsrnRate ?? row.unitRate ?? (returnQty > 0 ? Number(row.amount ?? 0) / returnQty : 0));
    const amount = Number(row.amount ?? (returnQty * rate));
    const serialArray = Array.isArray(row.serialNos) && row.serialNos.length > 0
      ? row.serialNos
      : this.extractSerialNumbers(row);

    let itemLabel = row.itemLabel || row.item?.nameCode || '';
    if (!itemLabel && row.itemDescription) {
      itemLabel = row.itemDescription;
    }
    const itemDescription = row.itemDescription || itemLabel;
    const remarks = row.remarks || row.defectReason || 'Defective item return';

    const isSerialized = Boolean(
      row.item?.serialNumber === true ||
      row.serialNumber === true ||
      row.isSerialized === true ||
      (Array.isArray(row.gsrnSerial) && row.gsrnSerial.length > 0) ||
      (Array.isArray(row.serialNo) && row.serialNo.length > 0) ||
      (Array.isArray(row.serialNos) && row.serialNos.length > 0)
    );

    const group = this.fb.group({
      isSelected: [row.isSelected !== undefined ? Boolean(row.isSelected) : true],
      id: [row.id || null],
      sheetId: [row.sheetId || row.gsrnId || null],
      gsrnId: [row.gsrnId || row.sheetId || null],
      gsrnNumber: [row.gsrnNumber || ''],
      gsrnDetailId: [row.gsrnDetailId || row.id || ''],
      deliveryChallan: [row.deliveryChallan || ''],
      invoice: [row.invoice || ''],
      itemGroupId: [row.itemGroupId || row.item?.itemGroupId || row.itemGroup?.id || this.gsrnSheets.find(s => s.id === (row.sheetId || row.gsrnId))?.itemGroupId || this.returnForm.get('itemGroupId')?.value || ''],
      itemSubGroupId: [row.itemSubGroupId || row.item?.itemSubGroupId || ''],
      itemId: [row.itemId || row.item?.id || null, Validators.required],
      itemLabel: [itemLabel],
      itemCode: [row.itemCode || row.item?.itemCode || ''],
      itemDescription: [itemDescription],
      itemSubGroupName: [row.itemSubGroup?.nameCode || row.itemSubGroupName || ''],
      make: [row.make || row.item?.make?.nameCode || ''],
      onHandQty: [onHandQty],
      gsrnQty: [gsrnQty],
      returnQty: [returnQty, [Validators.required, Validators.min(1)]],
      gsrnUom: [row.uom || row.gsrnUom || row.poUom || 'Each'],
      uom: [row.uom || row.gsrnUom || row.poUom || 'Each'],
      gsrnRate: [rate],
      rate: [rate],
      amount: [amount],
      stockStatus: [row.stockStatus || 'Available (AVL)'],
      defectReason: [remarks],
      remarks: [remarks],
      isSerialized: [isSerialized],
      serialNo: this.fb.control<string[]>(serialArray),
      serialNos: this.fb.control<string[]>(serialArray),
      item: [row.item || null]
    });

    if (this.isReadOnly) {
      group.disable();
    }

    return group;
  }

  loadExistingReturn(id: string, cachedData?: any): void {
    if (cachedData) {
      this.patchExistingData(cachedData);
      return;
    }

    this.procurementService.detailSupplierReturn(id).subscribe({
      next: (res: any) => {
        const data = res?.data?.data || res?.data;
        if (data) {
          this.patchExistingData(data);
        }
      },
      error: () => {
        this.utilityService.showError('Failed to load return details.');
      }
    });
  }

  private patchExistingData(data: any): void {
    const vendorObj = data.vendor || (data.vendorId ? { id: data.vendorId, nameCode: data.vendor?.nameCode } : null);
    this.selectedVendorOption = vendorObj;

    const branchObj = data.branch || (data.branchId ? { id: data.branchId, nameCode: data.branch?.nameCode } : null);
    this.selectedBranchOption = branchObj;
    this.selectedBranchId = data.branchId || branchObj?.id || null;

    const details = data.returnItems || data.returnedDetails || data.gsrnDetails || [];
    const gsrnIdsFromDetails = details.map((d: any) => d.gsrnId || d.gsrn?.id).filter(Boolean);
    const gsrnIds = Array.from(new Set([...(data.gsrnIds || (data.gsrnId ? [data.gsrnId] : [])), ...gsrnIdsFromDetails])) as string[];

    this.selectedGsrnIds = gsrnIds;
    this.selectedGsrns = (data.gsrns || []).map((g: any) => ({
      id: g.id,
      label: this.formatDocumentLabel(g, true),
      deliveryChallan: g.deliveryChallan,
      invoice: g.invoice,
      poNumber: g.po?.poNumber || g.poNumber,
      ...g
    }));
    if (this.selectedGsrns.length === 0 && gsrnIds.length > 0) {
      this.selectedGsrns = gsrnIds.map((id: any) => {
        const itemWithGsrn = details.find((d: any) => (d.gsrnId || d.gsrn?.id) === id);
        return {
          id,
          label: this.formatDocumentLabel(itemWithGsrn, true) || `Doc #${id}`,
          deliveryChallan: itemWithGsrn?.deliveryChallan,
          invoice: itemWithGsrn?.invoice
        };
      });
    }

    this.returnForm.get('branchId')?.enable();
    this.returnForm.get('gsrnIds')?.enable();

    this.returnForm.patchValue({
      vendorId: data.vendorId || vendorObj?.id || null,
      branchId: data.branchId || branchObj?.id || null,
      itemGroupId: data.itemGroupId || null,
      gsrnIds: gsrnIds,
      returnDate: data.returnDate ? new Date(data.returnDate) : new Date(),
      returnReason: data.returnReason || '',
      description: data.description || ''
    });

    const filters: any = {
      gsrnType: { codeValue: { contains: 'PO', mode: 'insensitive' } }
    };
    if (data.vendorId || vendorObj?.id) {
      filters.vendorId = data.vendorId || vendorObj?.id;
    }
    if (data.branchId || branchObj?.id) {
      filters.branchId = data.branchId || branchObj?.id;
    }

    this.gsrnPayload = {
      ...this.gsrnPayload,
      filters
    };

    // Initialize sheets
    this.syncGsrnSheetsWithSelectedIds(gsrnIds, this.selectedGsrns);

    // Existing returned items
    this.gsrnDetails.clear();

    details.forEach((row: any, index: number) => {
      const gsrnId = String(row.gsrnId || row.gsrn?.id || (gsrnIds.length === 1 ? gsrnIds[0] : ''));
      const group = this.createGsrnDetailFormGroup(row, index);
      this.gsrnDetails.push(group);

      let sheet = this.gsrnSheets.find(s => String(s.id) === gsrnId);
      if (!sheet && this.gsrnSheets.length > 0) {
        sheet = this.gsrnSheets[0];
      }
      if (sheet) {
        const val = group.value;
        const newIndex = sheet.tableRows.length;
        const serials = val.serialNos || val.serialNo || [];
        const newRow: ReturnTableRow = {
          control: group,
          index: newIndex,
          srNo: row.srNo || (newIndex + 1),
          sheetId: sheet.id,
          gsrnId: sheet.id,
          gsrnNumber: sheet.gsrnNumber,
          gsrnDetailId: val.gsrnDetailId || row.gsrnDetailId || row.id || '',
          deliveryChallan: val.deliveryChallan || sheet.deliveryChallan || '',
          invoice: val.invoice || sheet.invoice || '',
          itemGroupId: val.itemGroupId || sheet.itemGroupId || data.itemGroupId || '',
          itemSubGroupId: val.itemSubGroupId || '',
          itemId: val.itemId,
          itemLabel: val.itemLabel || val.itemDescription || '',
          itemCode: val.itemCode || '',
          itemDescription: val.itemDescription || val.itemLabel || '',
          itemSubGroupName: val.itemSubGroupName || '',
          make: val.make || '',
          onHandQty: Number(val.onHandQty) || 0,
          gsrnQty: Number(val.gsrnQty) || 0,
          returnQty: Number(val.returnQty) || 0,
          gsrnUom: val.uom || val.gsrnUom || val.poUom || 'Each',
          uom: val.uom || val.gsrnUom || val.poUom || 'Each',
          gsrnRate: Number(val.rate ?? val.gsrnRate) || 0,
          rate: Number(val.rate ?? val.gsrnRate) || 0,
          amount: Number(val.amount) || 0,
          stockStatus: val.stockStatus || 'Available (AVL)',
          defectReason: val.remarks || val.defectReason || '',
          remarks: val.remarks || val.defectReason || '',
          serialNo: serials,
          serialNos: serials,
          isSerialized: Boolean(val.isSerialized),
          item: val.item
        };
        sheet.tableRows = [...sheet.tableRows, newRow];
      }
    });

    if (this.isReadOnly) {
      this.returnForm.disable();
      this.gsrnDetails.disable();
    }

    this.returnForm.updateValueAndValidity();
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  onSubmit(submitStatus: boolean = true): void {
    if (this.returnForm.invalid) {
      this.returnForm.markAllAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.formInvalid', 'Please fill all required fields correctly.'));
      return;
    }

    let srCounter = 1;
    const returnItems: any[] = [];

    for (const sheet of this.gsrnSheets) {
      for (const row of sheet.tableRows) {
        if (row.control.get('isSelected')?.value) {
          const val = row.control.getRawValue();
          const returnQty = Number(val.returnQty) || 0;
          const rate = Number(val.rate ?? val.gsrnRate) || 0;
          const amount = Number(val.amount ?? (returnQty * rate)) || 0;
          const serials = Array.isArray(val.serialNos) && val.serialNos.length > 0
            ? val.serialNos
            : (Array.isArray(val.serialNo) ? val.serialNo : []);

          if (returnQty <= 0) {
            this.utilityService.showWarn(`Return quantity for ${val.itemLabel || val.itemDescription || 'item'} must be greater than 0.`);
            return;
          }

          const onHandQty = Number(val.onHandQty);
          const gsrnQty = Number(val.gsrnQty);
          if (onHandQty > 0 && returnQty > onHandQty) {
            this.utilityService.showWarn(
              `Return quantity (${returnQty}) for ${val.itemLabel || 'item'} cannot exceed Available stock (${onHandQty}).`
            );
            return;
          }
          if (gsrnQty > 0 && returnQty > gsrnQty) {
            this.utilityService.showWarn(
              `Return quantity (${returnQty}) for ${val.itemLabel || 'item'} cannot exceed GSRN quantity (${gsrnQty}).`
            );
            return;
          }

          if (val.isSerialized && serials.length !== returnQty) {
            this.utilityService.showWarn(
              `Please enter exactly ${returnQty} serial number(s) for ${val.itemLabel || val.itemDescription || 'serialized item'}.`
            );
            return;
          }

          const rowItemGroupId = val.itemGroupId
            || sheet.itemGroupId
            || this.returnForm.get('itemGroupId')?.value
            || this.selectedGsrns.find(g => g.itemGroupId)?.itemGroupId
            || '';

          returnItems.push({
            srNo: srCounter++,
            gsrnId: sheet.id || val.gsrnId,
            gsrnNumber: sheet.gsrnNumber || val.gsrnNumber || '',
            gsrnDetailId: val.gsrnDetailId || '',
            deliveryChallan: val.deliveryChallan || sheet.deliveryChallan || '',
            invoice: val.invoice || sheet.invoice || '',
            itemGroupId: rowItemGroupId,
            itemSubGroupId: val.itemSubGroupId || '',
            itemId: val.itemId,
            itemCode: val.itemCode || '',
            itemDescription: val.itemDescription || val.itemLabel || '',
            make: val.make || '',
            uom: val.uom || val.gsrnUom || 'Each',
            gsrnQty: Number(val.gsrnQty) || 0,
            returnQty: returnQty,
            rate: rate,
            amount: amount,
            remarks: val.remarks || val.defectReason || '',
            serialNos: serials
          });
        }
      }
    }

    if (returnItems.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.atLeastOneItemRequiredInSheets', 'Please add and select at least one item to return in the return sheets.')
      );
      return;
    }

    const formRaw = this.returnForm.getRawValue();
    const branchId = formRaw.branchId
      || this.selectedBranchId
      || this.gsrnSheets.find(s => s.branchId)?.branchId
      || localStorage.getItem('selectBranchId')
      || localStorage.getItem('branchId')
      || localStorage.getItem('branch')
      || '';

    const headerItemGroupId = formRaw.itemGroupId
      || this.selectedGsrns.find(g => g.itemGroupId)?.itemGroupId
      || this.gsrnSheets.find(s => s.itemGroupId)?.itemGroupId
      || returnItems.find(item => item.itemGroupId)?.itemGroupId
      || null;

    const returnDateISO = formRaw.returnDate ? new Date(formRaw.returnDate).toISOString() : new Date().toISOString();

    const payload: any = {
      vendorId: formRaw.vendorId,
      branchId: branchId,
      itemGroupId: headerItemGroupId,
      returnDate: returnDateISO,
      returnReason: formRaw.returnReason || '',
      description: formRaw.description || '',
      submit: submitStatus,
      returnItems: returnItems
    };

    this.isSubmitting = true;
    this.cdr.markForCheck();

    const request$ = this.isEditMode && this.recordId
      ? this.procurementService.updateSupplierReturn(this.recordId, payload)
      : this.procurementService.addSupplierReturn(payload);

    request$.subscribe({
      next: () => {
        this.isSubmitting = false;
        this.utilityService.showSuccess(
          this.isEditMode ? 'Supplier return updated successfully.' : 'Supplier return created successfully.'
        );
        this.router.navigateByUrl(this.returnUrl);
      },
      error: (err: any) => {
        this.isSubmitting = false;
        this.utilityService.showError(err?.error?.message || 'Failed to save supplier return.');
        this.cdr.markForCheck();
      }
    });
  }

  onReset(): void {
    this.selectedVendorOption = null;
    this.selectedBranchOption = null;
    this.selectedBranchId = null;
    this.selectedGsrns = [];
    this.selectedGsrnIds = [];
    this.gsrnSheets = [];
    this.returnForm.reset({
      returnDate: new Date(),
      vendorId: null,
      branchId: null,
      itemGroupId: null,
      gsrnIds: []
    });
    this.returnForm.get('branchId')?.enable();
    this.returnForm.get('gsrnIds')?.disable();
    this.gsrnDetails.clear();
    this.gsrnPayload = {
      ...this.gsrnPayload,
      filters: {}
    };
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  onCancel(): void {
    this.router.navigateByUrl(this.returnUrl);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
