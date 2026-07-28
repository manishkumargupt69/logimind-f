import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, ChangeDetectorRef, Input } from '@angular/core';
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
  ITEM_ENDPOINTS,
  REPAIR_ORDER_MANAGMENT_ENDPOINTS,
  GATE_PASS_ENDPOINTS
} from '@/apiEndPoint';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CardModule } from 'primeng/card';
import { TooltipModule } from 'primeng/tooltip';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { CheckboxModule } from 'primeng/checkbox';
import { PanelModule } from 'primeng/panel';
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-gate-pass-form',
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
    DatePickerModule,
    SelectModule,
    ConfirmDialogModule,
    CheckboxModule,
    PanelModule,
    ToastModule
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './gate-pass-form.component.html',
  styleUrl: './gate-pass-form.component.scss'
})
export class GatePassFormComponent implements OnInit, OnDestroy {
  @Input() editId: string | null = null;
  @Input() viewOnly = false;
  @Input() isViewMode = false;

  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private utilityService = inject(UtilityService);
  private cdr = inject(ChangeDetectorRef);
  private confirmationService = inject(ConfirmationService);
  private messageService = inject(MessageService);
  private apiClient = inject(ApiClientService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private destroy$ = new Subject<void>();

  gatePassForm!: FormGroup;
  returnUrl = '/fleet-maintenance/gate-pass';
  isEditMode = false;
  gatePassId: string | null = null;

  lineItemsTableData: any[] = [];
  lineItemsTableColumns: SortableFilterColumn[] = [];

  // Order Type Quick Code Endpoint
  readonly orderTypeEndpoint = QUICK_CODE_ENDPOINTS.GET_ALL;
  readonly orderTypePayload = {
    sortBy: 'codeValue',
    sortOrder: 'asc',
    select: { id: true, codeValue: true },
    filters: { codeType: "GatePassOrderType" }
  };

  // Returnable Options Dropdown
  readonly returnableOptions = [
    { label: 'Yes', value: true },
    { label: 'No', value: false }
  ];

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

  readonly repairOrderEndpoint = REPAIR_ORDER_MANAGMENT_ENDPOINTS.GET_ALL;
  readonly repairOrderPayload = {
    sortBy: 'roNumber',
    sortOrder: 'desc',
    select: {
      id: true,
      roNumber: true
    }
  };

  // UI State
  vendorName: string = '';
  vendorAddress: string = '';
  selectedOrderTypeOption: any = null;
  selectedLocationOption: any = null;
  selectedStoreOption: any = null;
  selectedVendorOption: any = null;
  selectedPurposeOption: any = null;
  selectedOrderOption: any = null;

  get storeEndpoint() {
    return STORE_ENDPOINTS.GET_ALL;
  }

  get storePayload() {
    const locationId = this.gatePassForm?.get('location_id')?.value;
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
    return this.gatePassForm.get('line_items') as FormArray;
  }

  get isRepairOrderType(): boolean {
    const codeValue = (this.selectedOrderTypeOption?.codeValue || this.gatePassForm?.get('order_type')?.value || '').toString().toLowerCase();
    return codeValue.includes('repair');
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
      this.gatePassId = initialValue.id;
    }
  }

  ngOnInit(): void {
    if (this.editId) {
      this.isEditMode = true;
      this.gatePassId = this.editId;
    }
    if (this.isViewMode) {
      this.viewOnly = true;
    }

    this.lineItemsTableColumns = [
      { key: 'item_code', header: this.t('label.itemCode', 'Item Code & Name') + ' *', minWidth: '15rem', sortable: false, filterable: false },
      { key: 'stock_status', header: this.t('label.stockStatus', 'Stock Status') + ' *', minWidth: '12rem', sortable: false, filterable: false },
      { key: 'uom', header: this.t('label.uom', 'UOM'), minWidth: '7rem', sortable: false, filterable: false },
      { key: 'stockQty', header: this.t('label.stockQty', 'Stock Qty'), minWidth: '8rem', sortable: false, filterable: false },
      { key: 'dispatchQty', header: this.t('label.dispatchQty', 'Dispatch Qty') + ' *', minWidth: '10rem', sortable: false, filterable: false },
      { key: 'unitRate', header: this.t('label.unitRate', 'Unit Rate / Value'), minWidth: '10rem', sortable: false, filterable: false },
      { key: 'totalAmount', header: this.t('label.totalAmount', 'Total Amount'), minWidth: '10rem', sortable: false, filterable: false },
      { key: 'remarks', header: this.t('label.remarks', 'Remarks'), minWidth: '12rem', sortable: false, filterable: false }
    ];

    this.initForm();

    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((queryParams) => {
      if (queryParams['viewOnly'] === 'true') {
        this.viewOnly = true;
        if (this.gatePassForm) {
          this.gatePassForm.disable();
        }
      }
    });

    if (this.isEditMode && this.gatePassId) {
      this.loadGatePassDetails(this.gatePassId);
    } else {
      const selectedBranchId = localStorage.getItem('selectBranchId');
      if (selectedBranchId && !this.gatePassForm.get('location_id')?.value) {
        this.gatePassForm.patchValue({ location_id: selectedBranchId });
        this.apiClient.post<any>(this.locationEndpoint, { ...this.locationPayload, filters: { id: selectedBranchId } })
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (res) => {
              const matchedBranch = res?.data?.data?.[0];
              if (matchedBranch) {
                this.selectedLocationOption = matchedBranch;
                this.cdr.markForCheck();
              }
            }
          });
      }
    }
  }

  initForm(): void {
    const today = new Date();
    this.gatePassForm = this.fb.group({
      gp_number: [{ value: 'Auto Generated', disabled: true }],
      gp_date: [today, Validators.required],
      order_type: [null, Validators.required],
      order_number: [null],
      is_returnable: [true],
      purpose_id: [null, Validators.required],
      location_id: [null, Validators.required],
      store_id: [null, Validators.required],
      vendor_id: [null],
      dispatch_date: [today, Validators.required],
      transporter: [''],
      vehicle_number: [''],
      status: [{ value: 'Draft', disabled: true }],
      remarks: [''],
      line_items: this.fb.array([])
    });

    if (this.viewOnly) {
      this.gatePassForm.disable();
    }

    this.gatePassForm.get('location_id')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((locationId) => {
        const storeCtrl = this.gatePassForm.get('store_id');
        if (locationId) {
          if (!this.viewOnly) storeCtrl?.enable();
        } else {
          storeCtrl?.disable();
        }
        storeCtrl?.setValue(null);
      });
  }

  onOrderTypeSelect(event: any) {
    this.selectedOrderTypeOption = event;
    this.gatePassForm.get('order_number')?.setValue(null);
    this.selectedOrderOption = null;
    const codeValue = (event?.codeValue || '').toLowerCase();
    if (codeValue.includes('repair')) {
      this.gatePassForm.get('is_returnable')?.setValue(true);
    }
  }

  onOrderSelect(event: any) {
    this.selectedOrderOption = event;
    if (!event || !event.id) return;

    if (this.isRepairOrderType) {
      const detailsPayload = {
        include: {
          repairOrderItems: {
            select: {
              id: true,
              item: { select: { id: true, nameCode: true, uom: true } },
              stockStatus: { select: { id: true, codeValue: true } },
              stockQuantity: true,
              uom: true,
              plannedQty: true,
              reason: true,
              remark: true
            }
          },
          location: { select: { id: true, nameCode: true } },
          store: { select: { id: true, storeName: true } },
          vendor: { select: { id: true, nameCode: true, address1: true, address2: true } },
          purpose: true
        }
      };

      const url = `${REPAIR_ORDER_MANAGMENT_ENDPOINTS.GET_DETAIL}/${event.id}`;
      this.apiClient.post<any>(url, detailsPayload).pipe(takeUntil(this.destroy$)).subscribe({
        next: (res) => {
          let data = res?.data?.data || res?.data || res;
          if (Array.isArray(data)) data = data[0];

          if (data) {
            this.selectedLocationOption = data.location;
            this.selectedStoreOption = data.store;
            this.selectedVendorOption = data.vendor;
            this.selectedPurposeOption = data.purpose;

            this.gatePassForm.patchValue({
              location_id: data.locationId || data.location_id,
              store_id: data.storeId || data.store_id,
              vendor_id: data.vendorId || data.vendor_id,
              purpose_id: data.purposeId || data.purpose_id,
              is_returnable: data.isReturnable ?? true,
              remarks: data.remarks || ''
            });

            this.onVendorSelect(data.vendor);

            this.lineItemsArray.clear();
            const items = data.repairOrderItems || [];
            items.forEach((item: any) => {
              const itemId = item.itemId || item.item?.id;
              const itemName = item.item?.nameCode || '';
              const stockStatusId = item.stockStatusId || item.stockStatus?.id;
              const stockStatusValue = item.stockStatus?.codeValue || '';

              const rowGroup = this.fb.group({
                item_code: [itemId, Validators.required],
                stock_status: [stockStatusId, Validators.required],
                stockQty: [item.stockQuantity ?? 10],
                uom: [item.uom || item.item?.uom || 'PCS'],
                dispatchQty: [item.plannedQty || 1, [Validators.required, Validators.min(1)]],
                unitRate: [0],
                totalAmount: [0],
                remarks: [item.remark || ''],
                _itemOption: [{ id: itemId, nameCode: itemName }],
                _stockStatusOption: [{ id: stockStatusId, codeValue: stockStatusValue }]
              });
              this.lineItemsArray.push(rowGroup);
            });
            this.syncTableData();
            this.cdr.markForCheck();
          }
        }
      });
    }
  }

  onVendorSelect(vendor: any) {
    this.selectedVendorOption = vendor;
    if (vendor) {
      this.vendorName = vendor.name || vendor.nameCode || '';
      this.vendorAddress = [vendor.address1, vendor.address2].filter(Boolean).join(', ') || '';
    } else {
      this.vendorName = '';
      this.vendorAddress = '';
    }
  }

  loadGatePassDetails(id: string): void {
    const detailsPayload = {
      include: {
        gatePassItems: {
          select: {
            id: true,
            item: { select: { id: true, nameCode: true, uom: true } },
            stockStatus: { select: { id: true, codeValue: true } },
            stockQuantity: true,
            uom: true,
            dispatchQty: true,
            unitRate: true,
            totalAmount: true,
            remark: true
          }
        },
        location: { select: { id: true, nameCode: true } },
        store: { select: { id: true, storeName: true } },
        vendor: { select: { id: true, nameCode: true, address1: true, address2: true } },
        purpose: true,
        orderType: true
      }
    };
    const url = `${GATE_PASS_ENDPOINTS.GET_DETAIL}/${id}`;
    this.apiClient.post<any>(url, detailsPayload).pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        let data = res?.data?.data || res?.data || res;
        if (Array.isArray(data)) data = data[0];

        if (data) {
          this.selectedOrderTypeOption = data.orderType || (typeof data.order_type === 'object' ? data.order_type : { id: data.orderTypeId || data.order_type, codeValue: data.order_type || 'Repair' });
          this.selectedLocationOption = data.location;
          this.selectedStoreOption = data.store;
          this.selectedVendorOption = data.vendor;
          this.selectedPurposeOption = data.purpose;

          this.gatePassForm.patchValue({
            gp_number: data.gpNumber || data.gp_number || 'GP20260722001',
            gp_date: data.gpDate ? new Date(data.gpDate) : new Date(),
            order_type: data.orderTypeId || data.orderType?.id || data.order_type,
            order_number: data.orderNumber || data.order_number,
            is_returnable: data.isReturnable ?? true,
            location_id: data.locationId || data.location_id,
            store_id: data.storeId || data.store_id,
            vendor_id: data.vendorId || data.vendor_id,
            purpose_id: data.purposeId || data.purpose_id,
            dispatch_date: data.dispatchDate ? new Date(data.dispatchDate) : new Date(),
            transporter: data.transporter || '',
            vehicle_number: data.vehicleNumber || '',
            status: data.status || 'Draft',
            remarks: data.remarks || ''
          });

          this.onVendorSelect(data.vendor);

          const items = data.gatePassItems || data.line_items || [];
          items.forEach((item: any) => {
            const itemId = item.itemId || item.item?.id || item.item_code;
            const itemName = item.itemName || item.item?.nameCode || '';
            const stockStatusId = item.stockStatusId || item.stockStatus?.id || item.stock_status;
            const stockStatusValue = item.stockStatus?.codeValue || '';

            const rowGroup = this.fb.group({
              item_code: [itemId, Validators.required],
              stock_status: [stockStatusId, Validators.required],
              stockQty: [item.stockQuantity ?? item.stockQty ?? 0],
              uom: [item.uom || item.item?.uom || 'PCS'],
              dispatchQty: [item.dispatchQty || 1, [Validators.required, Validators.min(1)]],
              unitRate: [item.unitRate || 0],
              totalAmount: [item.totalAmount || (item.dispatchQty * item.unitRate) || 0],
              remarks: [item.remark || item.remarks || ''],
              _itemOption: [{ id: itemId, nameCode: itemName }],
              _stockStatusOption: [{ id: stockStatusId, codeValue: stockStatusValue }]
            });
            this.lineItemsArray.push(rowGroup);
          });
          this.syncTableData();

          if (this.viewOnly) {
            this.gatePassForm.disable({ emitEvent: false });
          }
          this.cdr.markForCheck();
        }
      }
    });
  }

  addLineItem(): void {
    const rowGroup = this.fb.group({
      item_code: [null, Validators.required],
      stock_status: [null, Validators.required],
      stockQty: [0],
      uom: ['PCS'],
      dispatchQty: [1, [Validators.required, Validators.min(1)]],
      unitRate: [0],
      totalAmount: [0],
      remarks: [''],
      _itemOption: [null],
      _stockStatusOption: [null]
    });
    this.lineItemsArray.push(rowGroup);
    this.syncTableData();
  }

  removeLineItem(index: number): void {
    this.lineItemsArray.removeAt(index);
    this.syncTableData();
  }

  syncTableData(): void {
    this.lineItemsTableData = [...this.lineItemsArray.controls];
    this.cdr.markForCheck();
  }

  calculateRowTotal(ctrl: any): void {
    const dispatchQty = ctrl.get('dispatchQty')?.value || 0;
    const unitRate = ctrl.get('unitRate')?.value || 0;
    const total = dispatchQty * unitRate;
    ctrl.get('totalAmount')?.setValue(total, { emitEvent: false });
    this.cdr.markForCheck();
  }

  getTotalQuantity(): number {
    return this.lineItemsArray.controls.reduce((sum, ctrl) => sum + (ctrl.get('dispatchQty')?.value || 0), 0);
  }

  getTotalGatePassValue(): number {
    return this.lineItemsArray.controls.reduce((sum, ctrl) => sum + (ctrl.get('totalAmount')?.value || 0), 0);
  }

  save(isSubmit: boolean = false): void {
    if (this.gatePassForm.invalid) {
      this.gatePassForm.markAllAsTouched();
      this.messageService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill all required fields correctly.'
      });
      return;
    }

    if (this.lineItemsArray.length === 0) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Warning',
        detail: 'Please add at least one line item.'
      });
      return;
    }

    const formVal = this.gatePassForm.getRawValue();
    const payload = {
      gp_number: formVal.gp_number,
      gp_date: formVal.gp_date,
      order_type: formVal.order_type,
      order_number: formVal.order_number,
      is_returnable: formVal.is_returnable,
      purpose_id: formVal.purpose_id,
      location_id: formVal.location_id,
      store_id: formVal.store_id,
      vendor_id: formVal.vendor_id,
      dispatch_date: formVal.dispatch_date,
      transporter: formVal.transporter,
      vehicle_number: formVal.vehicle_number,
      status: isSubmit ? 'Dispatched' : 'Draft',
      remarks: formVal.remarks,
      line_items: formVal.line_items.map((item: any) => ({
        item_code: item.item_code,
        stock_status: item.stock_status,
        uom: item.uom,
        stock_qty: item.stockQty,
        dispatch_qty: item.dispatchQty,
        unit_rate: item.unitRate,
        total_amount: item.totalAmount,
        remarks: item.remarks
      }))
    };

    const request$ = this.isEditMode && this.gatePassId
      ? this.apiClient.put(`${GATE_PASS_ENDPOINTS.UPDATE}/${this.gatePassId}`, payload)
      : this.apiClient.post(GATE_PASS_ENDPOINTS.ADD, payload);

    request$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: `Gate Pass ${this.isEditMode ? 'updated' : 'created'} successfully.`
        });
        setTimeout(() => {
          this.router.navigateByUrl(this.returnUrl);
        }, 1000);
      },
      error: (err: any) => {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message || 'Operation failed. Please try again.'
        });
      }
    });
  }

  cancel(): void {
    this.router.navigateByUrl(this.returnUrl);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
