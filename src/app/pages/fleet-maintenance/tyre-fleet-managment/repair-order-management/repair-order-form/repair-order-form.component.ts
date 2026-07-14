import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, ChangeDetectorRef, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  VENDOR_ENDPOINTS,
  LOCATION_ENDPOINTS,
  STORE_ENDPOINTS,
  QUICK_CODE_ENDPOINTS,
  ITEM_ENDPOINTS
} from '@/apiEndPoint';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CardModule } from 'primeng/card';
import { TooltipModule } from 'primeng/tooltip';
import { DatePicker } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { CheckboxModule } from 'primeng/checkbox';
import { PanelModule } from 'primeng/panel';
import { TableModule } from 'primeng/table';

export interface RepairOrderPayload {
  location_id: string;
  store_id: string;
  vendor_id: string;
  vendor_code: string;
  purpose_id: string;
  is_returnable: boolean;
  remarks: string;
  line_items: Array<{
    item_code: string;
    stock_status: string;
    planned_qty: number;
    reason: string;
    line_remarks: string;
  }>;
}

@Component({
  selector: 'app-repair-order-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LazyDropdownComponent,
    SortableFilterTableComponent,
    TableModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    CardModule,
    TooltipModule,
    SelectModule,
    ConfirmDialogModule,
    CheckboxModule,
    PanelModule
  ],
  providers: [ConfirmationService],
  templateUrl: './repair-order-form.component.html',
  styleUrl: './repair-order-form.component.scss'
})
export class RepairOrderFormComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private utilityService = inject(UtilityService);
  private cdr = inject(ChangeDetectorRef);
  private confirmationService = inject(ConfirmationService);
  private apiClient = inject(ApiClientService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private destroy$ = new Subject<void>();

  orderForm!: FormGroup;
  viewOnly = false;
  returnUrl = '/fleet-maintenance/tyre-fleet-managment/repair-order-management';
  isEditMode = false;
  orderId: string | null = null;
  lineItemsTableData: any[] = [];
  lineItemsTableColumns: SortableFilterColumn[] = [];

  // Dropdown endpoints
  readonly vendorEndpoint = VENDOR_ENDPOINTS.GET_ALL;
  readonly vendorPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { 
        id: true, 
        name: true, 
        nameCode: true, 
        address1: true, 
        address2: true 
    },
  };

  readonly locationEndpoint = LOCATION_ENDPOINTS.GET_ALL;
  readonly locationPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true },
  };

  readonly purposeEndpoint = QUICK_CODE_ENDPOINTS.GET_ALL;
  readonly purposePayload = {
    sortBy: 'codeValue',
    sortOrder: 'asc',
    select: { id: true, codeValue: true },
    filters: { codeType: "RepairOrderPurpose" }
  };

  readonly stockStatusEndpoint = QUICK_CODE_ENDPOINTS.GET_ALL;
  readonly stockStatusPayload = {
    sortBy: 'codeValue',
    sortOrder: 'asc',
    select: { id: true, codeValue: true },
    filters: { codeType: "StockStatus" }
  };

  readonly itemEndpoint = ITEM_ENDPOINTS.GET_ALL;
  readonly itemPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { 
      id: true, 
      nameCode: true, 
      uom: true 
    },
  };

  // State
  selectedVendorCode: string = '';
  vendorName: string = '';
  vendorAddress: string = '';
  selectedLocationOption: any = null;

  get storeEndpoint() {
    return STORE_ENDPOINTS.GET_ALL;
  }

  get storePayload() {
    const locationId = this.orderForm?.get('location_id')?.value;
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

  get lineItemsArray(): FormArray {
    return this.orderForm.get('line_items') as FormArray;
  }

  get isStoreSelected(): boolean {
    return !!this.orderForm?.get('store_id')?.value;
  }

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
      this.orderId = initialValue.id;
    }
  }

  ngOnInit(): void {
    this.lineItemsTableColumns = [
      { key: 'item_code', header: this.t('label.itemCode', 'Item Code') + ' *', minWidth: '15rem', sortable: false, filterable: false },
      { key: 'stock_status', header: this.t('label.stockStatus', 'Stock Status') + ' *', minWidth: '12rem', sortable: false, filterable: false },
      { key: 'stockQty', header: this.t('label.stockQty', 'Stock Qty'), minWidth: '8rem', sortable: false, filterable: false },
      { key: 'uom', header: this.t('label.uom', 'UOM'), minWidth: '8rem', sortable: false, filterable: false },
      { key: 'planned_qty', header: this.t('label.plannedQty', 'Planned Qty') + ' *', minWidth: '10rem', sortable: false, filterable: false },
      { key: 'reason', header: this.t('label.reason', 'Reason') + ' *', minWidth: '12rem', sortable: false, filterable: false },
      { key: 'line_remarks', header: this.t('label.remarks', 'Remarks'), minWidth: '12rem', sortable: false, filterable: false }
    ];

    this.initForm();

    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((queryParams) => {
      if (queryParams['viewOnly'] === 'true') {
        this.viewOnly = true;
        if (this.orderForm) {
          this.orderForm.disable();
        }
      }
    });

    if (this.isEditMode && this.orderId) {
       // load detail if needed, currently no endpoint provided for GET Detail
    }

    const selectedBranchId = localStorage.getItem('selectBranchId');
    if (selectedBranchId && !this.orderForm.get('location_id')?.value) {
      this.orderForm.patchValue({ location_id: selectedBranchId });
      
      const payload = {
        ...this.locationPayload,
        filters: { id: selectedBranchId }
      };
      this.apiClient.post<any>(this.locationEndpoint, payload).pipe(takeUntil(this.destroy$)).subscribe({
        next: (res) => {
          const matchedBranch = res?.data?.data?.[0];
          if (matchedBranch) {
            this.selectedLocationOption = matchedBranch;
            this.cdr.markForCheck();
          }
        }
      });
    }

    if (!this.orderForm.get('location_id')?.value) {
      this.orderForm.get('store_id')?.disable();
    }
  }

  initForm(): void {
    this.orderForm = this.fb.group({
      location_id: [null, Validators.required],
      store_id: [{ value: null, disabled: true }, Validators.required],
      vendor_id: [null, Validators.required],
      purpose_id: [null, Validators.required],
      is_returnable: [true],
      remarks: [''],
      line_items: this.fb.array([])
    });

    if (this.viewOnly) {
      this.orderForm.disable();
    }

    // Handle Location Change -> Reset and Enable Store
    this.orderForm.get('location_id')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((locationId) => {
        const storeIdCtrl = this.orderForm.get('store_id');
        if (locationId) {
          if (!this.viewOnly) storeIdCtrl?.enable();
        } else {
          storeIdCtrl?.disable();
        }
        storeIdCtrl?.setValue(null);
      });

    // Handle Store Change -> Clear Line Items to prevent invalid inventory
    this.orderForm.get('store_id')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.lineItemsArray.clear();
        this.syncTableData();
      });
  }

  addLineItem(): void {
    const rowGroup = this.fb.group({
      item_code: [null, Validators.required],
      stock_status: [null, Validators.required],
      planned_qty: [null, [Validators.required, Validators.min(1)]],
      reason: [null, Validators.required],
      line_remarks: [''],
      stockQty: [null],
      uom: [null],
      _itemOption: [null],
      _stockStatusOption: [null]
    });

    rowGroup.get('_itemOption')?.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => this.checkRowInventory(rowGroup));
    rowGroup.get('_stockStatusOption')?.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => this.checkRowInventory(rowGroup));

    this.lineItemsArray.push(rowGroup);
    this.syncTableData();
    this.cdr.markForCheck();
  }

  checkRowInventory(rowGroup: FormGroup): void {
    const itemCode = rowGroup.get('item_code')?.value;
    const stockStatusId = rowGroup.get('stock_status')?.value;
    const locationId = this.orderForm.get('location_id')?.value;
    const storeId = this.orderForm.get('store_id')?.value;
    const stockStatusOption = rowGroup.get('_stockStatusOption')?.value;

    if (itemCode && stockStatusId && locationId && storeId && stockStatusOption) {
      const statusValue = stockStatusOption.codeValue || '';

      const payload = {
        page: 1,
        limit: 25,
        sortBy: "locationId",
        sortOrder: "asc",
        include: {
          rate: true,
          itemGroup: { select: { nameCode: true } },
          store: { select: { storeName: true } },
          location: { select: { nameCode: true } },
          stockStatus: { select: { codeValue: true } }
        },
        filters: {
          locationId: locationId,
          storeId: storeId,
          itemId: itemCode,
          stockStatus: { codeValue: statusValue }
        }
      };

      this.apiClient.post<any>('onHandInventory/search-OnHandInventory', payload).subscribe({
        next: (res) => {
          const data = res?.data?.data?.[0];
          if (data) {
            const currentStockQty = data.stockQty || 0;
            const itemOpt = rowGroup.get('_itemOption')?.value;
            const itemUom = itemOpt?.uom;
            const fallbackUom = typeof itemUom === 'string' ? itemUom : (itemUom?.codeValue || itemUom?.nameCode || 'QTY');
            const currentUom = data.uom || fallbackUom;
            
            rowGroup.patchValue({ stockQty: currentStockQty, uom: currentUom }, { emitEvent: false });
            rowGroup.get('planned_qty')?.setValidators([Validators.required, Validators.min(1), Validators.max(currentStockQty)]);
            rowGroup.get('planned_qty')?.updateValueAndValidity();
          } else {
            rowGroup.patchValue({ stockQty: 0, uom: null }, { emitEvent: false });
            rowGroup.get('planned_qty')?.setValidators([Validators.required, Validators.min(1), Validators.max(0)]);
            rowGroup.get('planned_qty')?.updateValueAndValidity();
          }
          this.cdr.markForCheck();
        }
      });
    } else {
      rowGroup.patchValue({ stockQty: null, uom: null }, { emitEvent: false });
      rowGroup.get('planned_qty')?.clearValidators();
      rowGroup.get('planned_qty')?.setValidators([Validators.required, Validators.min(1)]);
      rowGroup.get('planned_qty')?.updateValueAndValidity();
      this.cdr.markForCheck();
    }
  }

  removeLineItem(index: number): void {
    this.lineItemsArray.removeAt(index);
    this.syncTableData();
    this.cdr.markForCheck();
  }

  private syncTableData(): void {
    this.lineItemsTableData = [...this.lineItemsArray.controls];
    this.cdr.markForCheck();
  }

  onVendorSelect(option: any): void {
    this.selectedVendorCode = option?.nameCode || '';
    this.vendorName = option?.name || '';
    const add1 = option?.address1 || '';
    const add2 = option?.address2 || '';
    this.vendorAddress = [add1, add2].filter(a => a).join(', ');
  }

  save(): void {
    if (this.orderForm.invalid) {
      this.orderForm.markAllAsTouched();
      this.utilityService.showError(
        this.t('errorMessages.formInvalid', 'Please fill all required fields correctly.')
      );
      return;
    }

    if (this.lineItemsArray.length === 0) {
       this.utilityService.showError(
        this.t('errorMessages.noLineItems', 'Please add at least one line item.')
       );
       return;
    }

    this.confirmationService.confirm({
      message: this.t(
        'dialogs.confirmSubmitOrder',
        'Do you really want to submit this repair order?'
      ),
      header: this.t('dialogs.confirmSubmitHeader', 'Confirm Submit'),
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.submitForm();
      },
    });
  }

  private submitForm(): void {
    const raw = this.orderForm.getRawValue();
    
    const payload: RepairOrderPayload = {
      location_id: raw.location_id,
      store_id: raw.store_id,
      vendor_id: raw.vendor_id,
      vendor_code: this.selectedVendorCode,
      purpose_id: raw.purpose_id,
      is_returnable: raw.is_returnable,
      remarks: raw.remarks || '',
      line_items: raw.line_items.map((item: any) => ({
        item_code: item.item_code,
        stock_status: item.stock_status,
        planned_qty: item.planned_qty,
        reason: item.reason,
        line_remarks: item.line_remarks
      }))
    };

    console.log('Submitting Payload:', payload);
    // Placeholder for actual API call
    // this.apiClient.post('your-endpoint', payload).subscribe(...)
    this.utilityService.showSuccess(this.t('messages.addSuccess', 'Repair order created successfully.'));
    this.cancel();
  }

  cancel(): void {
    this.router.navigateByUrl(this.returnUrl);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
