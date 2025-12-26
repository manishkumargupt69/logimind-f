import { Component, inject, OnInit } from '@angular/core';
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
import { PartyService } from '@/pages/master/party/party.service';
import { QuickCodeService } from '@/pages/master/quickCode/quick-code.service';
import { NetworkService } from '@/pages/master/network/network.service';
import { ItemService } from '@/pages/master/item/item.service';
import { Router } from '@angular/router';
import { UtilityService } from '@/layout/service/utility.service';
import { OrgService } from '@/pages/master/org/org.service';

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
  ],
  templateUrl: './gsrn-form.component.html',
  styleUrl: './gsrn-form.component.scss'
})
export class GsrnFormComponent implements OnInit {
  ngOnInit(): void {
    this.gsrnForm = this.fb.group({
      isPo: [null, Validators.required],
      poId: [null],
      vendorId: [null, Validators.required],
      itemGroupId: [null],
      itemNatureId: [null, Validators.required],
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
    this.loadVendorOptions();
    this.loadItemNatureOptions();
    this.loadBanchOptions();
    this.loadStoreOptions();
    this.loadGsrnBasisOptions();
    this.loadItemStatusOptions();
    // this.loadItemOptions();
    this.loadItemGroupOptions();
    this.gsrnDetailsInputForm.get('itemSubGroupId')?.valueChanges.subscribe(() => {
      this.loadItemOptions();
      this.gsrnForm.get('itemId')?.setValue(null);
    });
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
            itemNatureId: selectedPO.itemNatureId,
          });
          this.isAutoFilled = {
            vendorId: true,
            itemGroupId: true,
            branchId: true,
            storeId: true,
            itemNatureId: true,
          };
          this.populatePoDetailsTable(selectedPO.PODetails || []);
          // Add valueChanges subscription for receivedQty in each PO detail row
          setTimeout(() => {
            this.poDetailsTable.controls.forEach((ctrl: any) => {
              // Received Qty validation and balanceQty auto-calc
              ctrl.get('receivedQty')?.valueChanges.subscribe((receivedQty: number) => {
                const poQty = ctrl.get('poQuantity')?.value || 0;
                if (receivedQty > poQty) {
                  this.utilityService.openSnackBar('Received Qty cannot be greater than PO Qty');
                  // ctrl.get('receivedQty')?.setValue(poQty, { emitEvent: false });
                  // ctrl.get('balanceQty')?.setValue(0, { emitEvent: false });
                } else {
                  ctrl.get('balanceQty')?.setValue(poQty - (receivedQty), { emitEvent: false });
                }
              });
              // Amount auto-calc: poQuantity * gsrnRate
              ctrl.get('gsrnRate')?.valueChanges.subscribe((gsrnRate: number) => {
                const poQty = ctrl.get('poQuantity')?.value || 0;
                const rate = gsrnRate || 0;
                ctrl.get('amount')?.setValue(poQty * rate, { emitEvent: false });
              });
            });
          }, 0);
        }
      } else {
        this.isAutoFilled = {};
        this.gsrnForm.patchValue({
          vendorId: null,
          itemGroupId: null,
          branchId: null,
          storeId: null,
          itemNatureId: null,
        });
        this.poDetailsTable.clear();
      }
    });
    this.gsrnDetailsInputForm.get('gsrnQty')?.valueChanges.subscribe(() => this.calculateAmount());
    this.gsrnDetailsInputForm.get('gsrnRate')?.valueChanges.subscribe(() => this.calculateAmount());
    this.gsrnDetailsInputForm.get('itemId')?.valueChanges.subscribe((value) => this.patchValuefromItemSelection(value));
    this.gsrnDetailsInputForm.get('receivedQty')?.valueChanges.subscribe(() => this.calcBalanceQty());
    this.gsrnDetailsInputForm.get('poQuantity')?.valueChanges.subscribe(() => this.calcBalanceQty());
    const navigation = (window as any).history.state;
    const info = navigation?.info;
    this.isEditMode = info?.initialValue ? true : false;
    if (this.isEditMode && info.initialValue.id) {
      this.fetchAndPatchGsrn(info.initialValue.id);
    }
    if (info?.viewOnly) {
      this.isReadOnly = true;
    }
  }

  populatePoDetailsTable(details: any[]) {
    this.poDetailsTable.clear();
    details.forEach((row: any, idx: number) => {
      this.poDetailsTable.push(this.fb.group({
        srNo: [{ value: row.srNumber, disabled: true }],
        itemId: [{ value: row.itemId, disabled: true }],
        item: row.item ?? null,
        itemSubGroupId: [{ value: row.itemSubGroupId, disabled: true }],
        itemCode: [{ value: row.itemCode, disabled: true }],
        itemDescription: [{ value: row.itemName, disabled: true }],
        make: [{ value: row.make, disabled: true }],
        poUom: [{ value: row.Uom, disabled: true }],
        poQuantity: [{ value: row.orderedQuantity, disabled: true }],
        receivedQty: [null, [Validators.required, Validators.min(1)]], // user input
        balanceQty: [{ value: null, disabled: true }],
        gsrnQty: [0], // user input
        gsrnUom: [{ value: row.Uom, disabled: true }],
        gsrnRate: [{ value: row.unitRate, disabled: false }],
        amount: [{ value: row.totalAmount, disabled: true }],
        itemStatusId: [null, Validators.required], // user input
        remarks: ['']
      }));
    });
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
  itemNatureOptions: any[] = [];
  branchOptions: any[] = [];
  storeOptions: any[] = [];
  gsrnBasisOptions: any[] = [];
  itemStatusOptions: any[] = [];
  itemGroupOptions: any[] = [];
  itemSubGroupOptions: any[] = [];
  itemOptions: any[] = [];
  gsrnDetailsEditIndex: number | null = null;
  tabularFieldData: { [key: string]: any[] } = {};
  isEditMode: boolean = false;
  tabularVisibility: { [key: string]: boolean } = {
    gsrnDetails: true,
  };
  isReadOnly: boolean = false;
  endpoints = {
    po: 'po/search-po',
    vendor: 'vendor/search-vendor',
    itemNature: 'quick/search-generalCode',
    branch: 'location/search-location',
    store: 'store/search-store',
    gsrnBasis: 'quick/search-generalCode',
    itemStatus: 'quick/search-generalCode',
    item: 'item/search-item',
  };
  isSubmitDialogVisible = false;
  onSubmitDialogNo() {
    this.isSubmitDialogVisible = false;
  }

  constructor(
    private process_service: ProcurementService,
    private partyService: PartyService,
    private quickService: QuickCodeService,
    private networkService: NetworkService,
    private itemService: ItemService,
    private orgService: OrgService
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
      poQuantity: [null, [Validators.required, Validators.min(1)]],
      receivedQty: [null, [Validators.required, Validators.min(1)]],
      balanceQty: [null, [Validators.required, Validators.min(0)]],
      gsrnQty: [null],
      gsrnUom: [''],
      gsrnRate: [null, [Validators.required, Validators.min(0)]],
      amount: [null, [Validators.required, Validators.min(0)]],
      itemStatusId: [null, Validators.required],
      remarks: ['']
    });
  }

  loadPoOptions() {
    this.process_service.getPo({
      sortBy: 'poNumber',
      sortOrder: 'asc',
      include: {
        PODetails: {
          include: {
            lineStatus: { select: { codeValue: true } },
            item: { select: { nameCode: true } },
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
    this.networkService.getLocation({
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
    this.partyService.getVendor({
      sortBy: 'nameCode',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.vendorOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  loadItemNatureOptions() {
    this.quickService.getQuickCode({
      filters: { codeType: 'ItemNature' },
      sortBy: 'codeValue', orderBy: 'asc'
    }).subscribe((res: any) => {
      this.itemNatureOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  loadItemStatusOptions() {
    this.quickService.getQuickCode({
      filters: { codeType: 'Item Status' },
      sortBy: 'codeValue', orderBy: 'asc'
    }).subscribe((res: any) => {
      this.itemStatusOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  loadStoreOptions() {
    this.partyService.getStore({ sortBy: 'storeName', sortOrder: 'asc' }).subscribe((res: any) => {
      this.storeOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.storeName,
        value: item.id
      }));
    });
  }

  loadGsrnBasisOptions() {
    this.quickService.getQuickCode({
      filters: { codeType: 'Gsrn Basis' },
      sortBy: 'codeValue', orderBy: 'asc'
    }).subscribe((res: any) => {
      this.gsrnBasisOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
    });
  }

  loadItemOptions() {
    this.itemService.getItem({ include: { uom: { select: { codeValue: true } }, oem: { select: { nameCode: true } } }, sortBy: 'nameCode', sortOrder: 'asc' }).subscribe((res: any) => {
      this.itemOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id,
        fullData: item
      }));
    });
  }
  loadItemGroupOptions() {
    this.orgService.getItemGroup({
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
    this.orgService.getItemSubGroup(params).subscribe((res: any) => {
      this.itemSubGroupOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  onItemGroupDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    this.orgService.getItemGroup({
      sortBy: 'nameCode',
      sortOrder: 'asc',
      filters: searchTerm ? { nameCode: { $regex: searchTerm, $options: 'i' } } : undefined
    }).subscribe((res: any) => {
      this.itemGroupOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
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
    this.orgService.getItemSubGroup(params).subscribe((res: any) => {
      this.itemSubGroupOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }
  onItemStatusDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.gsrnBasis}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'Item Status' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.itemStatusOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }
  onItemDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.item}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.itemOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }
  onGSRNDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.gsrnBasis}`;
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
    const endpoint = `${environment.baseUrl}${this.endpoints.store}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'storeName',
      { sortBy: 'storeName', sortOrder: 'asc' }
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
    const endpoint = `${environment.baseUrl}${this.endpoints.branch}`;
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

  onItemNatureDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.itemNature}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'ItemNature' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.itemNatureOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }
  onVendorDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.vendor}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc' }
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
    const endpoint = `${environment.baseUrl}${this.endpoints.po}`;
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

  editGsrnDetail(index: number) {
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
      remarks: detail.remarks
    });
    this.gsrnDetailsEditIndex = index;
    this.updateSrNoForGSRNDetails();
  }

  updateGsrnDetail() {
    if (this.gsrnDetailsInputForm.valid && this.gsrnDetailsEditIndex !== null) {
      this.gsrnDetails.at(this.gsrnDetailsEditIndex).patchValue(this.gsrnDetailsInputForm.value);
      this.gsrnDetailsInputForm.reset();
      this.gsrnDetailsEditIndex = null;
      this.updateSrNoForGSRNDetails();
    }
  }
  cancelGsrnDetailEdit() {
    this.gsrnDetailsInputForm.reset();
    this.gsrnDetailsEditIndex = null;
  }

  deleteGsrnDetail(index: number) {
    this.gsrnDetails.removeAt(index);
    if (this.gsrnDetailsEditIndex === index) {
      this.gsrnDetailsInputForm.reset();
      this.gsrnDetailsEditIndex = null;
    }
    this.updateSrNoForGSRNDetails();
  }

  addGsrnDetail() {
    if (this.gsrnDetailsInputForm.valid) {
      this.gsrnDetails.push(this.fb.group({
        srNo: this.gsrnDetailsInputForm.value.srNo,
        itemId: this.gsrnDetailsInputForm.value.itemId,
        itemCode: this.gsrnDetailsInputForm.value.itemCode,
        itemSubGroupId: this.gsrnDetailsInputForm.value.itemSubGroupId,
        itemDescription: this.gsrnDetailsInputForm.value.itemDescription,
        make: this.gsrnDetailsInputForm.value.make,
        poUom: this.gsrnDetailsInputForm.value.poUom,
        poQuantity: this.gsrnDetailsInputForm.value.poQuantity,
        receivedQty: this.gsrnDetailsInputForm.value.receivedQty,
        balanceQty: this.gsrnDetailsInputForm.value.balanceQty,
        gsrnQty: this.gsrnDetailsInputForm.value.gsrnQty,
        gsrnUom: this.gsrnDetailsInputForm.value.gsrnUom,
        gsrnRate: this.gsrnDetailsInputForm.value.gsrnRate,
        amount: this.gsrnDetailsInputForm.value.amount,
        itemStatusId: this.gsrnDetailsInputForm.value.itemStatusId,
        remarks: this.gsrnDetailsInputForm.value.remarks
      }));
      this.gsrnDetailsInputForm.reset();
      this.updateSrNoForGSRNDetails();
    }
  }

  calculateAmount() {
    const gsrnQty = this.gsrnDetailsInputForm.get('gsrnQty')?.value || 0;
    const gsrnRate = this.gsrnDetailsInputForm.get('gsrnRate')?.value || 0;
    const amount = gsrnQty * gsrnRate;
    this.gsrnDetailsInputForm.patchValue({ amount });
  }

  calcBalanceQty() {
    const poQuantity = this.gsrnDetailsInputForm.get('poQuantity')?.value || 0;
    const receivedQty = this.gsrnDetailsInputForm.get('receivedQty')?.value || 0;
    const balanceQty = poQuantity - receivedQty;
    this.gsrnDetailsInputForm.patchValue({ balanceQty });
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
        make: data.oem?.nameCode ?? '',
        poUom: data.uom?.codeValue ?? '',
      });
    }
  }

  onSubmitGsrn(isSubmit: boolean = false) {
    if (!this.gsrnForm.valid) return;
    let gsrnDetails: any[] = [];
    if (this.gsrnForm.get('isPo')?.value) {
      // For PO mode, collect from poDetailsTable
      gsrnDetails = this.poDetailsTable.getRawValue();
      if (!gsrnDetails.length || !this.poDetailsTable.controls.every(ctrl => ctrl.valid)) return;
    } else {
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
        this.utilityService.openSnackBar(res?.message);
        this.route.navigate(['/procurement/gsrn']);
      },
      error: (err: any) => {
        this.utilityService.openSnackBar(err?.error?.message);
      }
    });
  }

  fetchAndPatchGsrn(id: string) {
    const include = {
      include: {
        gsrnDetails: {
          include: {
            item: { select: { nameCode: true } },
            itemSubGroup: { select: { nameCode: true } },
            itemStatus: { select: { codeValue: true } }
          }
        },
        vendor: { select: { nameCode: true } },
        itemNature: { select: { codeValue: true } },
        branch: { select: { nameCode: true } },
        store: { select: { storeName: true } },
        gsrnBasis: { select: { codeValue: true } },
        po: { select: { poNumber: true, PODetails: true, vendorId: true, itemGroupId: true, branchId: true, deliveryStoreId: true, itemNatureId: true } }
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
        itemNatureId: data.itemNatureId ?? null,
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
        this.poDetailsTable.clear();
        data.po.PODetails.forEach((row: any, idx: number) => {
          const gsrnRow = gsrnDetailsMap[row.itemId] || {};
          console.log('Patching PO Detail Row:', { row, gsrnRow });
          this.poDetailsTable.push(this.fb.group({
            srNo: [{ value: row.srNumber, disabled: true }],
            itemId: [{ value: row.itemId, disabled: true }],
            item: row.item ?? gsrnRow.item ?? null,
            itemSubGroupId: [{ value: row.itemSubGroupId, disabled: true }],
            itemCode: [{ value: row.itemCode, disabled: true }],
            itemDescription: [{ value: row.itemName, disabled: true }],
            make: [{ value: row.make, disabled: true }],
            poUom: [{ value: row.Uom, disabled: true }],
            poQuantity: [{ value: row.orderedQuantity, disabled: true }],
            receivedQty: [{ value: gsrnRow.receivedQty ?? null, disabled: false }],
            balanceQty: [{ value: gsrnRow.balanceQty, disabled: true }],
            gsrnQty: [{ value: gsrnRow?.gsrnQty ?? 0, disabled: true }],
            gsrnUom: [{ value: row.Uom, disabled: true }],
            gsrnRate: [gsrnRow.gsrnRate ?? row.unitRate, [Validators.required, Validators.min(0)]],
            amount: [{ value: gsrnRow.amount ?? row.totalAmount, disabled: true }],
            itemStatusId: [gsrnRow.itemStatusId ?? null, Validators.required],
            remarks: [gsrnRow.remarks ?? '']
          }));
        });
      } else {
        this.gsrnDetails.clear();
        (data.gsrnDetails || []).forEach((row: any, idx: number) => {
          this.gsrnDetails.push(this.fb.group({
            srNo: idx + 1,
            itemId: row.itemId ?? null,
            itemCode: row.itemCode ?? '',
            item: row.item ?? null,
            itemSubGroup: row.itemSubGroup ?? null,
            itemStatus: row.itemStatus ?? null,
            itemSubGroupId: row.itemSubGroupId ?? null,
            itemDescription: row.itemDescription ?? '',
            make: row.make ?? '',
            poUom: row.poUom ?? '',
            poQuantity: row.poQuantity ?? null,
            receivedQty: row.receivedQty ?? null,
            balanceQty: row.balanceQty ?? null,
            gsrnQty: row.gsrnQty ?? null,
            gsrnUom: row.gsrnUom ?? '',
            gsrnRate: row.gsrnRate ?? null,
            amount: row.amount ?? null,
            itemStatusId: row.itemStatusId ?? null,
            remarks: row.remarks ?? ''
          }));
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