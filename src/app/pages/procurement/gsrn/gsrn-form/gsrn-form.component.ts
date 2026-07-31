import { TranslationService } from '@/core/i18n/translation.service';
import { Component, inject, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { CheckboxModule } from 'primeng/checkbox';
import { MultiSelectModule } from 'primeng/multiselect';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { ProgressBarModule } from 'primeng/progressbar';
import { DropdownModule } from 'primeng/dropdown';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { ProcurementService } from '../../procurement.service';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { Router } from '@angular/router';
import { UtilityService } from '@/layout/service/utility.service';
import { SerialNoDialogComponent } from '@/shared/components/serial-no-dialog/serialNo-dialog.component';
import { primeNgModules } from '@/importPrimeNg';
import { InventoryService } from '@/pages/masterData/inventory/inventory.service';
import { AccountService } from '@/pages/masterData/account/account.service';
import { GlobalService } from '@/pages/masterData/global/global.service';
import { AdminService } from '@/pages/masterData/admin/admin.service';

@Component({
  selector: 'app-gsrn-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DropdownModule,
    CardModule,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    InputNumberModule,
    SelectModule,
    DatePickerModule,
    CheckboxModule,
    MultiSelectModule,
    ConfirmDialogModule,
    ToastModule,
    TooltipModule,
    ProgressBarModule,
    TableModule,
    DialogModule,
    SerialNoDialogComponent,
    primeNgModules
  ],
  templateUrl: './gsrn-form.component.html',
  styleUrl: './gsrn-form.component.scss'
})

export class GsrnFormComponent {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  serialQty: number = 0;
  serialRowIndex: number | null = null;
  serialDialogVisible: boolean = false;
  initialSerials: string[] = [];
  @Input() selectedData: any = null;
  // Available inventory status ID
  private availableInventoryStatusId: number | null = null;
  private availableStockStatusId: number | null = null;

  ngOnInit(): void {
    this.gsrnForm = this.fb.group({
      isPo: [null, Validators.required],
      poId: [null],
      vendorId: [null, Validators.required],
      itemGroupId: [null],
      branchId: [null, Validators.required],
      storeId: [null, Validators.required],
      gsrnDate: [null, Validators.required],
      gsrnBasisId: [null, Validators.required],
      deliveryChallan: ['', [Validators.pattern('^[A-Za-z0-9\-\s]+$')]],
      deliveryChallanDate: [null],
      invoice: ['', [Validators.pattern('^[A-Za-z0-9\-\s]+$')]],
      invoiceDate: [null],
      description: [''],
      gsrnDetails: this.fb.array([])
    });
    this.gsrnDetails = this.gsrnForm.get('gsrnDetails') as FormArray;
    this.gsrnForm.get('itemGroupId')?.valueChanges.subscribe((itemGroupId) => {
      if (itemGroupId) {
        this.loadItemSubGroupOptions(itemGroupId);
        this.gsrnDetails.get('itemSubGroupId')?.setValue(null);
      } else {
        this.itemSubGroupOptions = [];
        this.gsrnDetails.get('itemSubGroupId')?.setValue(null);
      }
    });
    this.gsrnDetailsInputForm.get('itemSubGroupId')?.valueChanges.subscribe((itemSubGroupId) => {
      if (itemSubGroupId) {
        this.loadItemOptions(itemSubGroupId);
        this.gsrnDetailsInputForm.get('itemId')?.setValue(null);
      } else {
        this.itemOptions = [];
        this.gsrnDetailsInputForm.get('itemId')?.setValue(null);
      }
    });
    this.loadVendorOptions();
    this.loadBanchOptions();
    this.gsrnForm.get('branchId')?.valueChanges.subscribe((branchId) => {
      if (branchId) {
        this.loadStoreOptions(branchId);
        this.gsrnDetails.get('branchId')?.setValue(null);
      } else {
        this.itemSubGroupOptions = [];
        this.gsrnDetails.get('branchId')?.setValue(null);
      }
    }); this.loadGsrnBasisOptions();
    this.loadItemStatusOptions();
    this.loadItemGroupOptions();
    this.loadInventoryStatusOptions();
    this.gsrnForm.get('isPo')?.valueChanges.subscribe((isPo) => {
      if (isPo) {
        this.loadPoOptions();
      } else {
        this.poOptions = [];
        this.gsrnForm.get('poId')?.setValue(null);
        this.isAutoFilled = {};
        this.poDetailsTable.clear();
      }
    });
    this.gsrnForm.get('poId')?.valueChanges.subscribe((poId) => {
      if (poId) {
        const selectedPO = this.poOptions.find(po => po.value === poId)?.fullData;
        if (selectedPO) {
          this.gsrnForm.patchValue({
            vendorId: selectedPO.vendorId,
            itemGroupId: selectedPO.itemGroupId,
            branchId: selectedPO.branchId,
            storeId: selectedPO.deliveryStoreId,
          });
          this.isAutoFilled = {
            vendorId: true,
            itemGroupId: true,
            branchId: true,
            storeId: true,
          };
          this.populatePoDetailsTable(selectedPO.PODetails || []);
          // Setup valueChanges for amount calculation per row
          setTimeout(() => {
            this.poDetailsTable.controls.forEach((ctrl: any) => {
              ctrl.get('gsrnQty')?.valueChanges.subscribe(() => this.calculatePoDetailAmount(ctrl));
              ctrl.get('gsrnRate')?.valueChanges.subscribe(() => this.calculatePoDetailAmount(ctrl));
            });
          }, 0);
        }
      } else {
        this.isAutoFilled = {};
        this.gsrnForm.patchValue({
          vendorId: null,
          itemGroupId: null,
          branchId: null,
          storeId: null
        });
        this.poDetailsTable.clear();
      }
    });
    this.gsrnDetailsInputForm.get('gsrnQty')?.valueChanges.subscribe(() => this.calculateAmount());
    this.gsrnDetailsInputForm.get('gsrnRate')?.valueChanges.subscribe(() => this.calculateAmount());
    this.gsrnDetailsInputForm.get('itemId')?.valueChanges.subscribe((value) => this.patchValuefromItemSelection(value));
    const navigation = (window as any).history.state;
    const info = navigation?.info;
    this.isEditMode = info?.initialValue ? true : false;
    if (this.isEditMode && info.initialValue.id) {
      this.fetchAndPatchGsrn(info.initialValue.id);
    }
    if (info?.viewOnly) {
      this.isReadOnly = true;
    }
    let initialValue: any = null;
    if (this.isEditMode && initialValue?.id) {
      this.fetchAndPatchGsrn(initialValue.id);
    }
    if (this.selectedData?.id) {
      this.isReadOnly = true;
      this.fetchAndPatchGsrn(this.selectedData?.gsrnId);
    }
  }
  private fb = inject(FormBuilder);
  private route = inject(Router)
  private commonFunctionService = inject(CommonFunctionService);
  private utilityService = inject(UtilityService);
  gsrnForm!: FormGroup
  gsrnDetailsInputForm: FormGroup
  gsrnDetails!: FormArray
  po: any[] = [
    { label: 'YES', value: true },
    { label: 'NO', value: false },
  ]
  poDetailsTable: FormArray = this.fb.array([]);
  isAutoFilled: { [key: string]: boolean } = {};
  poOptions: any[] = [];
  vendorOptions: any[] = [];
  branchOptions: any[] = [];
  storeOptions: any[] = [];
  gsrnBasisOptions: any[] = [];
  itemStatusOptions: any[] = [];
  itemGroupOptions: any[] = [];
  itemSubGroupOptions: any[] = [];
  inventoryOptions: any[] = [];
  itemOptions: any[] = [];
  gsrnDetailsEditIndex: number | null = null;
  tabularFieldData: { [key: string]: any[] } = {};
  isEditMode: boolean = false;
  isPoTableSerial: boolean = false;
  tabularVisibility: { [key: string]: boolean } = {
    gsrnDetails: false,
  };
  isReadOnly: boolean = false;
  endpoints = {
    po: 'po/search-po',
    vendor: 'vendor/search-vendor',
    quickCode: 'quick/search-generalCode',
    itemGroup: 'itemGroup/search-itemGroup',
    branch: 'location/search-location',
    store: 'store/search-store',
    item: 'item/search-item',
  };
  isSubmitDialogVisible = false;
  onSubmitDialogNo() {
    this.isSubmitDialogVisible = false;
  }

  constructor(
    private process_service: ProcurementService,
    private accountService: AccountService,
    private inventoryService: InventoryService,
    private quickService: GlobalService,
    private adminService: AdminService
  ) {
    this.gsrnForm = this.fb.group({});
    this.gsrnDetailsInputForm = this.fb.group({
      srNo: [''],
      itemId: [null, Validators.required],
      itemSubGroupId: [null, Validators.required],
      itemCode: [''],
      itemDescription: [''],
      make: [''],
      poUom: [''],
      poQuantity: [0],
      receivedQty: [0],
      balanceQty: [0],
      gsrnQty: [0, [Validators.required, Validators.min(0)]],
      gsrnUom: [''],
      gsrnRate: [0, [Validators.required, Validators.min(0)]],
      amount: [0, [Validators.required, Validators.min(0)]],
      itemStatusId: [null, Validators.required],
      invStatusId: [null, Validators.required],
      remarks: [''],
      serialNo: []
    });
  }

  loadPoOptions() {
    this.process_service.getPo({
      sortBy: 'poNumber',
      sortOrder: 'asc',
      filters: { status: { codeValue: { 'in': ['Short Closed', 'Approved'] } } },
      include: {
        status: true,
        PODetails: {
          include: {
            lineStatus: { select: { codeValue: true } },
            item: { select: { nameCode: true, serialNumber: true } },
            itemSubGroup: { select: { nameCode: true } },
          }
        },
        itemNature: { select: { codeValue: true } },
      }
    }).subscribe((res: any) => {
      this.poOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.poNumber,
        value: item.id,
        fullData: item
      }));
    });
  }

  loadBanchOptions() {
    this.adminService.getLocation({
      sortBy: 'nameCode',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.branchOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  loadVendorOptions() {
    this.accountService.getVendor({
      sortBy: 'nameCode',
      sortOrder: 'asc',
      include: { status: { select: { codeValue: true } } },
      filters: { 'status': { 'codeValue': 'Approved' } }
    }).subscribe((res: any) => {
      this.vendorOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  loadItemStatusOptions() {
    this.inventoryService.getStockStatus({
      page: 1,
      limit: 25,
      sortBy: 'status',
      sortOrder: 'asc',
      select: { code: true, status: true, id: true, nameCode: true }
    }).subscribe((res: any) => {
      this.itemStatusOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));

      // Set Available ID after loading options
      this.setAvailableStockStatusId();

      // Set default value in gsrnDetailsInputForm if not already set
      if (!this.gsrnDetailsInputForm.get('itemStatusId')?.value) {
        const availableStockId = this.getAvailableStockStatusId();
        if (availableStockId) {
          this.gsrnDetailsInputForm.patchValue({ itemStatusId: availableStockId });
        }
      }
    });
  }

  loadStoreOptions(branchId?: string) {
    const params: any = {
      sortBy: 'storeName',
      sortOrder: 'asc'
    };
    if (branchId) {
      params.filters = { locationId: branchId };
    }
    this.inventoryService.getStore(params).subscribe((res: any) => {
      this.storeOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.storeName,
        value: item.id
      }));
    });
  }

  loadGsrnBasisOptions() {
    this.quickService.getQuickCode({
      filters: { codeType: 'GSRNBasis' },
      sortBy: 'codeValue', sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.gsrnBasisOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  loadItemOptions(itemSubGroupId?: string) {
    const params: any = {
      sortBy: 'nameCode',
      sortOrder: 'asc',
      include: {
        oem: { select: { nameCode: true } },
        make: { select: { nameCode: true } }
      }
    };
    if (itemSubGroupId) {
      params.filters = { itemSubGroupId };
    }
    this.inventoryService.getItem(params).subscribe((res: any) => {
      this.itemOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id,
        fullData: item
      }));
    });
  }

  loadItemGroupOptions() {
    this.inventoryService.getItemGroup({
      sortBy: 'nameCode',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.itemGroupOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  loadItemSubGroupOptions(itemGroupId?: string) {
    const params: any = {
      sortBy: 'nameCode',
      sortOrder: 'asc'
    };
    if (itemGroupId) {
      params.filters = { itemGroupId };
    }
    this.inventoryService.getItemSubGroup(params).subscribe((res: any) => {
      this.itemSubGroupOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  loadInventoryStatusOptions() {
    this.inventoryService.getInventoryStatus({
      page: 1,
      limit: 25,
      sortBy: 'status',
      sortOrder: 'asc',
      select: { code: true, status: true, id: true, nameCode: true }
    }).subscribe((res: any) => {
      this.inventoryOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));

      // Set Available ID after loading options
      this.setAvailableInventoryStatusId();

      // Set default value in gsrnDetailsInputForm if not already set
      if (!this.gsrnDetailsInputForm.get('invStatusId')?.value) {
        const availableId = this.getAvailableInventoryStatusId();
        if (availableId) {
          this.gsrnDetailsInputForm.patchValue({ invStatusId: availableId });
        }
      }
    });
  }

  onInventoryStatusDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const params: any = {
      page: 1,
      limit: 25,
      sortBy: 'status',
      sortOrder: 'asc',
      select: { code: true, status: true, id: true, nameCode: true }
    };
    if (searchTerm) {
      params.filters = { nameCode: { contains: searchTerm } };
    }
    this.inventoryService.getInventoryStatus(params).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.inventoryOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }
  onItemGroupDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.itemGroup}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.itemGroupOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }
  onItemSubGroupDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const itemGroupId = this.gsrnForm.get('itemGroupId')?.value;
    const params: any = {
      sortBy: 'nameCode',
      sortOrder: 'asc',
      filters: {}
    };
    if (itemGroupId) {
      params.filters.itemGroupId = itemGroupId;
    }
    if (searchTerm) {
      params.filters.nameCode = { contains: searchTerm };
    }
    this.inventoryService.getItemSubGroup(params).subscribe((res: any) => {
      this.itemSubGroupOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }
  onItemStatusDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const params: any = {
      page: 1,
      limit: 25,
      sortBy: 'status',
      sortOrder: 'asc',
      select: { code: true, status: true, id: true, nameCode: true }
    };
    if (searchTerm) {
      params.filters = { nameCode: { contains: searchTerm } };
    }
    this.inventoryService.getStockStatus(params).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.itemStatusOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }
  onItemDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.item}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc', filters: { itemSubGroupId: this.gsrnDetailsInputForm.get('itemSubGroupId')?.value }, include: { oem: { select: { nameCode: true } }, make: { select: { nameCode: true } } } }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.itemOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
        fullData: s
      }));
    });
  }
  onGSRNDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'Gsrn Basis' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.gsrnBasisOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }
  onStoreDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.store}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'storeName',
      { sortBy: 'storeName', sortOrder: 'asc', filters: { locationId: this.gsrnForm.get('branchId')?.value } }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.storeOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.storeName,
      }));
    });
  }
  onBranchDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.branch}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.branchOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }

  onVendorDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.vendor}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc', include: { status: { select: { codeValue: true } } }, filters: { 'status': { 'codeValue': 'Approved' } } }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.vendorOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }
  onPODropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.po}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'poNumber',
      { sortBy: 'poNumber', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.poOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.poNumber,
      }));
    });
  }

  toggleTabularVisibility(fieldName: string): void {
    this.tabularVisibility[fieldName] = !this.tabularVisibility[fieldName];
  }

  private updateSrNoForGSRNDetails(): void {
    const gsrnDetailsArray = this.gsrnDetails;
    gsrnDetailsArray.controls.forEach((control, index) => {
      control.patchValue({ srNo: index + 1 }, { emitEvent: false });
    });
  }

  private calculatePoDetailAmount(ctrl: FormGroup) {
    const gsrnQty = ctrl.get('gsrnQty')?.value || 0;
    const gsrnRate = ctrl.get('gsrnRate')?.value || 0;
    ctrl.get('amount')?.setValue(gsrnQty * gsrnRate, { emitEvent: false });
  }


  // Helper method to cache the Available inventory status ID
  private setAvailableInventoryStatusId() {
    const availableOption = this.inventoryOptions.find(
      opt => opt.label?.toLowerCase() === 'new (new)'
    );
    if (availableOption) {
      this.availableInventoryStatusId = availableOption.value;
    }
  }
  // Helper method to get Available inventory status ID
  private getAvailableInventoryStatusId(): number | null {
    if (this.availableInventoryStatusId !== null) {
      return this.availableInventoryStatusId;
    }
    const availableOption = this.inventoryOptions.find(
      opt => opt.label?.toLowerCase() === 'new (new)'
    );
    if (availableOption) {
      this.availableInventoryStatusId = availableOption.value;
      return availableOption.value;
    }
    return null;
  }

  // Helper method to cache the Available stock status ID
  private setAvailableStockStatusId() {
    const availableOption = this.itemStatusOptions.find(
      opt => opt.label?.toLowerCase() === 'available (avl)'
    );
    if (availableOption) {
      this.availableStockStatusId = availableOption.value;
    }
  }
  // Helper method to get Available stock status ID
  private getAvailableStockStatusId(): number | null {
    if (this.availableStockStatusId !== null) {
      return this.availableStockStatusId;
    }
    const availableOption = this.itemStatusOptions.find(
      opt => opt.label?.toLowerCase() === 'available (avl)'
    );
    if (availableOption) {
      this.availableStockStatusId = availableOption.value;
      return availableOption.value;
    }
    return null;
  }

  private createPoDetailFormGroup(row: any, gsrnRow: any = {}): FormGroup {
    const availableId = this.getAvailableInventoryStatusId();
    const availableStockId = this.getAvailableStockStatusId();
    const invStatusId = gsrnRow.invStatusId ?? availableId;
    const itemStatusId = gsrnRow.itemStatusId ?? availableStockId;
    let itemLabel = '';
    if (row.item && row.item.nameCode) {
      itemLabel = row.item.nameCode;
    } else if (row.itemName) {
      itemLabel = row.itemName;
    }
    const serialArray: string[] = Array.isArray(gsrnRow.gsrnSerial) ? gsrnRow.gsrnSerial.map((s: any) => s.serialNo) : [];
    return this.fb.group({
      srNo: [{ value: row.srNumber, disabled: true }],
      itemId: [{ value: row.itemId, disabled: true }],
      itemLabel: [{ value: itemLabel, disabled: true }],
      item: row.item ?? gsrnRow.item ?? null,
      itemSubGroupId: [{ value: row.itemSubGroupId, disabled: true }],
      itemCode: [{ value: row.itemCode, disabled: true }],
      itemDescription: [{ value: row.itemName, disabled: true }],
      make: [{ value: row.make, disabled: true }],
      poUom: [{ value: row.Uom, disabled: true }],
      poQuantity: [{ value: row.orderedQuantity, disabled: true }],
      receivedQty: [{ value: row.receivedQuantity, disabled: true }],
      balanceQty: [{ value: row.balanceQuantity, disabled: true }],
      amount: [{ value: gsrnRow.amount ?? row.totalAmount, disabled: true }],
      gsrnUom: [{ value: row.Uom, disabled: true }],
      gsrnRate: [gsrnRow.gsrnRate ?? row.unitRate, [Validators.required, Validators.min(0)]],
      gsrnQty: [{ value: gsrnRow?.gsrnQty ?? row?.balanceQuantity, disabled: false }],
      itemStatusId: [itemStatusId, Validators.required],
      invStatusId: [invStatusId, Validators.required],
      remarks: [gsrnRow.remarks ?? ''],
      serialNo: [serialArray]
    });
  }

  // Helper to patch PO details table (add rows and set up calculations)
  private patchPoDetailsTable(details: any[], gsrnDetailsMap: any = {}) {
    this.poDetailsTable.clear();
    details.forEach((row: any) => {
      const gsrnRow = gsrnDetailsMap[row.itemId] || {};
      const ctrl = this.createPoDetailFormGroup(row, gsrnRow);
      this.poDetailsTable.push(ctrl);
    });
    setTimeout(() => {
      this.poDetailsTable.controls.forEach((ctrl: any) => {
        ctrl.get('gsrnQty')?.valueChanges.subscribe(() => this.calculatePoDetailAmount(ctrl));
        ctrl.get('gsrnRate')?.valueChanges.subscribe(() => this.calculatePoDetailAmount(ctrl));
      });
    }, 0);
  }

  populatePoDetailsTable(details: any[]) {
    this.patchPoDetailsTable(details);
  }
  editGsrnDetail(index: number) {
    this.tabularVisibility['gsrnDetails'] = true;
    const detail = this.gsrnDetails.at(index).value;
    this.gsrnDetailsInputForm.patchValue({
      srNo: detail.srNo,
      itemId: detail.itemId,
      itemCode: detail.itemCode,
      itemSubGroupId: detail.itemSubGroupId,
      itemDescription: detail.itemDescription,
      make: detail.make,
      poUom: detail.poUom,
      poQuantity: detail.poQuantity,
      receivedQty: detail.receivedQty,
      balanceQty: detail.balanceQty,
      gsrnQty: detail.gsrnQty,
      gsrnUom: detail.gsrnUom,
      gsrnRate: detail.gsrnRate,
      amount: detail.amount,
      itemStatusId: detail.itemStatusId,
      invStatusId: detail.invStatusId,
      remarks: detail.remarks
    });
    setTimeout(() => {
      this.gsrnDetailsInputForm.get('itemId')?.setValue(detail.itemId);
    }, 0);
    this.gsrnDetailsEditIndex = index;
    this.updateSrNoForGSRNDetails();
  }

  updateGsrnDetail() {
    if (this.gsrnDetailsInputForm.valid && this.gsrnDetailsEditIndex !== null) {
      const formValue = { ...this.gsrnDetailsInputForm.value };
      let itemLabel = '';
      if (this.gsrnDetailsInputForm.get('itemId')?.value && this.itemOptions && this.itemOptions.length) {
        const found = this.itemOptions.find((item: any) => item.value === this.gsrnDetailsInputForm.get('itemId')?.value);
        if (found && found.label) itemLabel = found.label;
      }
      this.gsrnDetails.at(this.gsrnDetailsEditIndex).patchValue({ ...formValue, itemLabel });
      this.gsrnDetailsInputForm.reset();
      const availableId = this.getAvailableInventoryStatusId();
      if (availableId) {
        this.gsrnDetailsInputForm.patchValue({ invStatusId: availableId });
      }

      this.gsrnDetailsEditIndex = null;
      this.updateSrNoForGSRNDetails();
    }
  }
  cancelGsrnDetailEdit() {
    this.gsrnDetailsInputForm.reset();

    // Reset invStatusId to Available
    const availableId = this.getAvailableInventoryStatusId();
    if (availableId) {
      this.gsrnDetailsInputForm.patchValue({ invStatusId: availableId });
    }

    this.gsrnDetailsEditIndex = null;
  }

  deleteGsrnDetail(index: number) {
    this.gsrnDetails.removeAt(index);
    if (this.gsrnDetailsEditIndex === index) {
      this.gsrnDetailsInputForm.reset();

      // Reset invStatusId to Available
      const availableId = this.getAvailableInventoryStatusId();
      if (availableId) {
        this.gsrnDetailsInputForm.patchValue({ invStatusId: availableId });
      }

      this.gsrnDetailsEditIndex = null;
    }
    this.updateSrNoForGSRNDetails();
  }

  // Helper to create a GSRN detail FormGroup
  private createGsrnDetailFormGroup(row: any, idx?: number): FormGroup {
    const availableId = this.getAvailableInventoryStatusId();
    const availableStockId = this.getAvailableStockStatusId();
    const invStatusId = row.invStatusId ?? availableId;
    const itemStatusId = row.itemStatusId ?? availableStockId;
    // Always set the full item object from itemOptions if possible
    let itemObj = row.item;
    if (!itemObj && row.itemId) {
      const found = this.itemOptions.find((opt: any) => opt.value === row.itemId);
      if (found && found.fullData) {
        itemObj = found.fullData;
      }
    }
    const serialArray: string[] = Array.isArray(row.gsrnSerial) ? row.gsrnSerial.map((s: any) => s.serialNo) : [];
    return this.fb.group({
      srNo: idx !== undefined ? idx + 1 : row.srNo ?? '',
      itemId: row.itemId ?? null,
      itemLabel: row.itemLabel ?? '',
      itemCode: row.itemCode ?? '',
      item: itemObj ?? null,
      itemSubGroup: row.itemSubGroup ?? null,
      itemStatus: row.itemStatus ?? null,
      itemSubGroupId: row.itemSubGroupId ?? null,
      itemDescription: row.itemDescription ?? '',
      make: row.make ?? '',
      poUom: row.poUom ?? '',
      poQuantity: 0,
      receivedQty: 0,
      balanceQty: 0,
      gsrnQty: row.gsrnQty ?? 0,
      gsrnUom: row.gsrnUom ?? '',
      gsrnRate: row.gsrnRate ?? 0,
      amount: row.amount ?? 0,
      itemStatusId: itemStatusId,
      invStatusId: invStatusId,
      remarks: row.remarks ?? '',
      serialNo: [serialArray]
    });
  }

  addGsrnDetail() {
    if (this.gsrnDetailsInputForm.valid) {
      const formValue = { ...this.gsrnDetailsInputForm.value };
      let itemLabel = '';
      if (formValue.itemId && this.itemOptions && this.itemOptions.length) {
        const found = this.itemOptions.find((item: any) => item.value === formValue.itemId);
        if (found && found.label) itemLabel = found.label;
      }
      this.gsrnDetails.push(this.createGsrnDetailFormGroup({ ...formValue, itemLabel }));
      this.gsrnDetailsInputForm.reset();
      const availableId = this.getAvailableInventoryStatusId();
      if (availableId) {
        this.gsrnDetailsInputForm.patchValue({ invStatusId: availableId });
      }
      const availableStockId = this.getAvailableStockStatusId();
      if (availableStockId) {
        this.gsrnDetailsInputForm.patchValue({ itemStatusId: availableStockId });
      }

      this.updateSrNoForGSRNDetails();
    }
  }

  calculateAmount() {
    const gsrnQty = this.gsrnDetailsInputForm.get('gsrnQty')?.value || 0;
    const gsrnRate = this.gsrnDetailsInputForm.get('gsrnRate')?.value || 0;
    const amount = gsrnQty * gsrnRate;
    this.gsrnDetailsInputForm.patchValue({ amount });
  }

  patchValuefromItemSelection(itemId: any) {
    if (!itemId) {
      return;
    }
    const selectedItem = this.itemOptions.find((item: any) => item.value === itemId);
    if (selectedItem && selectedItem.fullData) {
      const data = selectedItem.fullData;
      this.gsrnDetailsInputForm.patchValue({
        itemCode: data.itemCode ?? '',
        itemDescription: data.description ?? '',
        make: data.oem?.nameCode ?? data.make?.nameCode ?? '',
        poUom: data.uom ?? '',
        gsrnUom: data.uom ?? '',
      });
    }
  }

  isSerialRequired(row: any): boolean {
    let itemObj: any = null;
    if (row.value.item && typeof row.value.item === 'object') {
      itemObj = row.value.item;
    } else if (row.value.itemId) {
      const found = this.itemOptions.find(opt => opt.value === row.value.itemId);
      if (found && found.fullData) itemObj = found.fullData;
    }
    if (!itemObj || typeof itemObj.serialNumber === 'undefined') {
      const found = this.itemOptions.find(opt => opt.value === row.value.itemId);
      if (found && found.fullData && found.fullData.serialNumber === true) {
        return true;
      }
    }
    return !!(itemObj && itemObj.serialNumber === true);
  }

  openSerialDialog(rowIndex: number, isPoTable: boolean = false) {
    const row = isPoTable ? this.poDetailsTable.at(rowIndex) : this.gsrnDetails.at(rowIndex);
    this.serialQty = row.get('gsrnQty')?.value || 0;
    if (!this.serialQty || this.serialQty < 1) {
      this.utilityService.showWarn('Enter a valid Qty first.');
      return;
    }
    this.serialRowIndex = rowIndex;
    this.isPoTableSerial = isPoTable;
    const serials = row.get('serialNo')?.value || [];
    this.initialSerials = Array.isArray(serials) ? serials.map((s: any) => String(s)) : [];
    this.serialDialogVisible = true;
  }


  saveSerials(serials: string[]) {
    if (this.serialRowIndex !== null) {
      if (this.isPoTableSerial) {
        this.poDetailsTable.at(this.serialRowIndex).patchValue({ serialNo: serials });
      } else {
        this.gsrnDetails.at(this.serialRowIndex).patchValue({ serialNo: serials });
      }
    }
    this.closeSerialDialog();
  }

  // Close dialog - reset state
  closeSerialDialog() {
    this.serialDialogVisible = false;
    this.serialRowIndex = null;
    this.serialQty = 0;
    this.initialSerials = [];
    this.isPoTableSerial = false;
  }

  onSubmitGsrn(isSubmit: boolean = false) {
    if (!this.gsrnForm.valid) return;
    let gsrnDetails: any[] = [];
    if (this.gsrnForm.get('isPo')?.value) {
      // Serial number required validation for PO mode
      for (let i = 0; i < this.poDetailsTable.length; i++) {
        const ctrl = this.poDetailsTable.at(i);
        if (this.isSerialRequired(ctrl) && (!ctrl.get('serialNo')?.value || !Array.isArray(ctrl.get('serialNo')?.value) || ctrl.get('serialNo')?.value.length === 0)) {
          this.utilityService.showWarn('Please add serial numbers for all required items before submitting.');
          return;
        }
      }
      gsrnDetails = this.poDetailsTable.controls.map(ctrl => {
        const { item, itemLabel, ...rest } = ctrl.getRawValue();
        return rest;
      });
    } else {
      // Serial number required validation for non-PO mode
      for (let i = 0; i < this.gsrnDetails.length; i++) {
        const ctrl = this.gsrnDetails.at(i);
        if (this.isSerialRequired(ctrl) && (!ctrl.get('serialNo')?.value || !Array.isArray(ctrl.get('serialNo')?.value) || ctrl.get('serialNo')?.value.length === 0)) {
          this.utilityService.showWarn('Please add serial numbers for all required items before submitting.');
          return;
        }
      }
      gsrnDetails = this.gsrnDetails.getRawValue();
      if (!gsrnDetails.length) return;
    }
    const formValue = this.gsrnForm.getRawValue();
    const payload: any = {
      ...formValue,
      gsrnDetails
    };
    if (isSubmit) {
      payload.submit = true;
    }
    const id = (window as any).history.state?.info?.initialValue?.id;
    const action$ = this.isEditMode && id
      ? this.process_service.updateGsrn(id, payload)
      : this.process_service.addGsrn(payload);

    action$.subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message);
        this.route.navigate(['/procurement/gsrn']);
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message);
      }
    });
  }

  fetchAndPatchGsrn(id: string) {
    const include = {
      include: {
        gsrnDetails: {
          include: {
            item: { select: { nameCode: true, serialNumber: true } },
            itemSubGroup: { select: { nameCode: true } },
            itemStatus: { select: { status: true, code:true,id:true, nameCode: true } },
            gsrnSerial: true
          }
        },
        vendor: { select: { nameCode: true } },
        itemNature: { select: { codeValue: true } },
        branch: { select: { nameCode: true } },
        store: { select: { storeName: true } },
        gsrnBasis: { select: { codeValue: true } },
        po: { select: { poNumber: true, PODetails: true, vendorId: true, itemGroupId: true, branchId: true, deliveryStoreId: true } }
      }
    }
    this.process_service.detailGsrn(id, include).subscribe((res: any) => {
      const data = res?.data?.data;
      if (!data) return;
      // Patch main form fields
      this.gsrnForm.patchValue({
        isPo: data.isPo ?? null,
        poId: data.poId ?? null,
        vendorId: data.vendorId ?? null,
        itemGroupId: data.itemGroupId ?? null,
        branchId: data.branchId ?? null,
        storeId: data.storeId ?? null,
        gsrnDate: data.gsrnDate ? new Date(data.gsrnDate) : null,
        gsrnBasisId: data.gsrnBasisId ?? null,
        deliveryChallan: data.deliveryChallan ?? '',
        deliveryChallanDate: data.deliveryChallanDate ? new Date(data.deliveryChallanDate) : null,
        invoice: data.invoice ?? '',
        invoiceDate: data.invoiceDate ? new Date(data.invoiceDate) : null,
        description: data.description ?? '',
      });

      // If isPo is true and PO details exist, patch PO Details table with values from gsrnDetails if present
      if (data.isPo && data.po && Array.isArray(data.po.PODetails) && data.po.PODetails.length > 0) {
        // Map gsrnDetails by itemId for quick lookup
        const gsrnDetailsMap = (data.gsrnDetails || []).reduce((acc: any, row: any) => {
          if (row.itemId != null) acc[row.itemId] = row;
          return acc;
        }, {});
        this.patchPoDetailsTable(data.po.PODetails, gsrnDetailsMap);
      } else {
        this.gsrnDetails.clear();
        (data.gsrnDetails || []).forEach((row: any, idx: number) => {
          let itemLabel = row.itemLabel;
          if ((!itemLabel || itemLabel === '') && row.item && row.item.nameCode) {
            itemLabel = row.item.nameCode;
          } else if ((!itemLabel || itemLabel === '') && row.itemDescription) {
            itemLabel = row.itemDescription;
          }
          this.gsrnDetails.push(this.createGsrnDetailFormGroup({ ...row, itemLabel }, idx));
        });
      }
    });
  }

  onCancel(): void {
    this.route.navigate(['/procurement/gsrn']);
  }
  onReset(): void {
    this.gsrnForm.reset();
    this.gsrnDetails.clear();
    this.gsrnDetailsInputForm.reset();
    const availableId = this.getAvailableInventoryStatusId();
    if (availableId) {
      this.gsrnDetailsInputForm.patchValue({ invStatusId: availableId });
    }
  }

  getItemSubGroupLabel(id: number): string {
    const item = this.itemSubGroupOptions.find(m => m.value === id);
    return item ? (item.label) : id?.toString() || '';
  }

  getItemLabel(id: number): string {
    const item = this.itemOptions.find(m => m.value === id);
    return item ? (item.label) : id?.toString() || '';
  }
  getItemStatusLabel(id: number): string {
    const status = this.itemStatusOptions.find(m => m.value === id);
    return status ? (status.label) : id?.toString() || '';
  }
  getInventoryStatusLabel(id: number): string {
    const status = this.inventoryOptions.find(m => m.value === id);
    return status ? (status.label) : id?.toString() || '';
  }

  getGsrnBasisLabel(id: number): string {
    const basis = this.gsrnBasisOptions.find(m => m.value === id);
    return basis ? (basis.label) : id?.toString() || '';
  }
  get isSaveDisabled(): boolean {
    if (!this.gsrnForm?.valid) return true;
    if (this.gsrnForm.get('isPo')?.value) {
      // For PO mode, all PO table rows must be valid
      return !this.poDetailsTable.controls.every(ctrl => ctrl.valid);
    } else {
      // For non-PO, must have at least one detail row
      return this.gsrnDetails.length === 0;
    }
  }
}




