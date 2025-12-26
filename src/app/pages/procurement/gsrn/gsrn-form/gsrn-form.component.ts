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
    // this.gsrnForm.get('itemNatureId')?.valueChanges.subscribe(() => {
    //   this.loadItemOptions();
    //   this.gsrnForm.get('itemId')?.setValue(null);
    // });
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
    this.gsrnForm.get('isPo')?.valueChanges.subscribe((isPoValue) => {
      if (isPoValue === false) {
        this.gsrnDetailsInputForm.patchValue({
          poQuantity: 0,
          receivedQty: 0,
          balanceQty: 0
        });
      }
    });
    this.gsrnForm.get('poId')?.valueChanges.subscribe((poId) => {
      if (this.gsrnForm.get('isPo')?.value && poId) {
        const selected = this.poOptions.find(po => po.value === poId);
        if (selected && selected.fullData && selected.fullData.PODetails) {
          this.selectedPo = selected.fullData;
          this.setGsrnDetailsFromPo(selected.fullData.PODetails);
          if ( selected.fullData.itemNature.codeValue) {
            const matchedNature = this.itemNatureOptions.find(
              (opt: any) => opt.label === selected.fullData.itemNature.codeValue
            );
            if (matchedNature) {
              this.gsrnForm.patchValue({ itemNatureId: matchedNature.value });
            }
          }
        }
      } else {
        this.selectedPo = null;
        this.gsrnDetails.clear();
      }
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
  poOptions: any[] = [];
  vendorOptions: any[] = [];
  itemGroupOptions: any[] = [];
  itemSubGroupOptions: any[] = [];
  itemNatureOptions: any[] = [];
  branchOptions: any[] = [];
  storeOptions: any[] = [];
  gsrnBasisOptions: any[] = [];
  itemStatusOptions: any[] = [];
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
  selectedPo: any = null;
  // Helper to set gsrnDetails from PODetails
  private setGsrnDetailsFromPo(poDetails: any[]) {
    this.gsrnDetails.clear();
    poDetails.forEach((detail: any, idx: number) => {
      this.gsrnDetails.push(this.fb.group({
        srNo: idx + 1,
        itemId: detail.itemId ?? null,
        itemCode: detail.itemCode ?? '',
        item: detail.item ?? null,
        itemSubGroup: detail.itemSubGroup ?? null,
        itemStatus: detail.itemStatus ?? null,
        itemSubGroupId: detail.itemSubGroupId ?? null,
        itemDescription: detail.itemName ?? '',
        make: detail.make ?? '',
        poUom: detail.Uom ?? '',
        poQuantity: detail.orderedQuantity ?? 0,
        receivedQty: detail.receivedQuantity ?? null,
        balanceQty: (detail.orderedQuantity ?? 0) - (detail.receivedQuantity ?? 0),
        gsrnQty: 0,
        gsrnUom: detail.Uom ?? '',
        gsrnRate: detail.unitRate ?? 0,
        amount: detail.amountWithoutTax ?? 0,
        itemStatusId: '',
        remarks: ''
      }));
    });
  }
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
      itemSubGroupId: [null,Validators.required],
      itemCode: [''],
      itemDescription: [''],
      make: [''],
      poUom: [''],
      poQuantity: [0],
      receivedQty: [0],
      balanceQty: [0],
      gsrnQty: [null, [Validators.min(0)]],
      gsrnUom: [''],
      gsrnRate: [null, [Validators.required, Validators.min(0)]],
      amount: [null, [Validators.required, Validators.min(0)]],
      itemStatusId: [null, Validators.required],
      remarks: ['']
    });
  }

  onPoOptionChange(event: any) {
    if (event.value === true) {
      this.loadPoOptions();
    }
  }

  loadPoOptions() {
    this.process_service.getPo({
      sortBy: 'poNumber',
      sortOrder: 'asc',
      include: {
        PODetails: { include: { 
          lineStatus: { select: { codeValue: true } },
          item: { select: { nameCode: true } },
          itemSubGroup: { select: { nameCode: true } },
       } },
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
    const itemSubGroupId = this.gsrnDetailsInputForm?.get('itemSubGroupId')?.value;
    const itemNatureId = this.gsrnForm?.get('itemNatureId')?.value;
    const filters: any = {};
    if (itemSubGroupId) filters.itemSubGroupId = itemSubGroupId;
    if (itemNatureId) {
      // Find the selected codeValue from itemNatureOptions
      const selectedNature = this.itemNatureOptions.find((n: any) => n.value === itemNatureId);
      if (selectedNature && selectedNature.label) {
        filters.goodsService = { codeValue: selectedNature.label };
      }
    }
    const params: any = {
      include: { uom: { select: { codeValue: true } }, oem: { select: { nameCode: true } },goodsService: { select: { codeValue: true } } },
      sortBy: 'nameCode',
      sortOrder: 'asc'
    };
    if (Object.keys(filters).length > 0) params.filters = filters;
    this.itemService.getItem(params).subscribe((res: any) => {
      this.itemOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id,
        fullData: item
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
      this.gsrnDetailsInputForm.patchValue({
        poQuantity: 0,
        receivedQty: 0,
        balanceQty: 0
      });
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
    if (!this.gsrnForm.valid || this.gsrnDetails.length === 0) return;
    const formValue = this.gsrnForm.getRawValue();
    const gsrnDetails = formValue.gsrnDetails || [];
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
        po: { select: { poNumber: true } }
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
      // Patch gsrnDetails table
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
}