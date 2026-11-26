import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, OnInit, OnChanges, SimpleChanges, ChangeDetectorRef, ViewChild, TemplateRef, AfterViewInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray, FormGroup } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
import type { DropdownOption } from '../../job-sheet.interfaces';
import { JobSheetFacadeService } from '../../job-sheet-facade.service';
import { STOCK_STATUS_ENDPOINTS, INVENTORY_STATUS_ENDPOINTS, ITEM_SUB_GROUP_ENDPOINTS, ITEM_ENDPOINTS } from '@/apiEndPoint';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

@Component({
  selector: 'app-step6-material',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules, LazyDropdownComponent, SortableFilterTableComponent],
  templateUrl: './step6-material.component.html'
})
export class Step6MaterialComponent implements OnInit, OnChanges, AfterViewInit {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private facade = inject(JobSheetFacadeService);
  private cdr = inject(ChangeDetectorRef);

  selectedItemGroupData: any = null;
  selectedItemSubGroupData: any = null;
  selectedItemData: any = null;
  selectedStockStatusData: any = null;
  selectedInventoryStatusData: any = null;

  itemSubGroupEndpoint = ITEM_SUB_GROUP_ENDPOINTS.GET_ALL;
  itemEndpoint = ITEM_ENDPOINTS.GET_ALL;
  stockStatusEndpoint = STOCK_STATUS_ENDPOINTS.GET_ALL;
  inventoryStatusEndpoint = INVENTORY_STATUS_ENDPOINTS.GET_ALL;

  stockStatusPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true, status: true, code: true }
  };

  inventoryStatusPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true, status: true, code: true }
  };

  get itemSubGroupPayload() {
    const igId = this.materialForm?.get('itemGroupId')?.value;
    return {
      page: 1, limit: 100, sortBy: 'nameCode', sortOrder: 'asc',
      select: { id: true, nameCode: true, itemSubGroupName: true },
      filters: igId ? { itemGroupId: { equals: igId } } : {}
    };
  }

  get itemPayload() {
    const isgId = this.materialForm?.get('itemSubGroupId')?.value;
    return {
      page: 1, limit: 100, sortBy: 'nameCode', sortOrder: 'asc',
      select: {
        id: true, nameCode: true, itemName: true, itemCode: true, uom: true,
        "make": {
          "select": {
            "nameCode": true
          }
        },
        "model": {
          "select": {
            "modelName": true
          }
        }
      },
      filters: {
        ...(isgId ? { itemSubGroupId: { equals: isgId } } : {}),
        goodsService: { codeValue: 'Goods' }
      }
    };
  }

  itemSubGroupResponseTransform = (res: any) => {
    const data = res?.data?.data || [];
    return data.map((item: any) => ({
      label: item.nameCode || item.codeValue || 'Unknown Sub Group',
      value: item.id
    }));
  };

  itemResponseTransform = (res: any) => {
    const data = res?.data?.data || [];
    return data.map((item: any) => ({
      label: item.nameCode || item.itemName || item.itemCode || 'Unknown Item',
      value: item.id,
      fullData: item
    }));
  };

  stockStatusResponseTransform = (res: any) => {
    const data = res?.data?.data || res?.data || [];
    return data.map((item: any) => ({
      label: item.nameCode || item.status || item.code || 'Unknown Stock Status',
      value: item.id,
      nameCode: item.nameCode || item.status || item.code || 'Unknown Stock Status',
      code: item.code || item.codeValue || item.status || '',
      fullData: item
    }));
  };

  inventoryStatusResponseTransform = (res: any) => {
    const data = res?.data?.data || res?.data || [];
    return data.map((item: any) => ({
      label: item.nameCode || item.status || item.code || 'Unknown Inventory Status',
      value: item.id,
      nameCode: item.nameCode || item.status || item.code || 'Unknown Inventory Status',
      code: item.code || item.codeValue || item.status || '',
      fullData: item
    }));
  };

  onLocalItemSubGroupChange(event: any): void {
    this.selectedItemSubGroupData = event;
    this.selectedItemData = null;
    if (this.materialForm) {
      if (event) {
        const id = event.value !== undefined ? event.value : (event.id ?? event);
        const name = event.label || event.nameCode || event.itemSubGroupName || '';
        this.materialForm.patchValue({
          itemSubGroupId: id,
          itemSubGroupName: name
        }, { emitEvent: false });
      } else {
        this.materialForm.patchValue({
          itemSubGroupId: null,
          itemSubGroupName: ''
        }, { emitEvent: false });
      }
    }
    this.itemSubGroupChange.emit(event);
  }

  onLocalItemChange(event: any): void {
    this.selectedItemData = event;
    if (this.materialForm) {
      if (event) {
        const id = event.value !== undefined ? event.value : (event.id ?? event);
        const name = event.label || event.nameCode || event.itemName || '';
        this.materialForm.patchValue({
          itemCode: id,
          itemName: name
        }, { emitEvent: false });
      } else {
        this.materialForm.patchValue({
          itemCode: null,
          itemName: ''
        }, { emitEvent: false });
      }
    }
    this.itemChange.emit(event);
  }

  onLocalStockStatusChange(event: any): void {
    this.selectedStockStatusData = event;
    if (this.materialForm) {
      if (event) {
        const id = event.value !== undefined ? event.value : (event.id ?? event);
        const name = event.label || event.nameCode || event.status || '';
        this.materialForm.patchValue({
          stockStatusId: id,
          stockStatusName: name
        }, { emitEvent: false });
      } else {
        this.materialForm.patchValue({
          stockStatusId: null,
          stockStatusName: ''
        }, { emitEvent: false });
      }
    }
    this.stockStatusChange.emit(event);
  }

  onLocalInventoryStatusChange(event: any): void {
    this.selectedInventoryStatusData = event;
    if (this.materialForm) {
      if (event) {
        const id = event.value !== undefined ? event.value : (event.id ?? event);
        const name = event.label || event.nameCode || event.status || '';
        this.materialForm.patchValue({
          inventoryStatusId: id,
          inventoryStatusName: name
        }, { emitEvent: false });
      } else {
        this.materialForm.patchValue({
          inventoryStatusId: null,
          inventoryStatusName: ''
        }, { emitEvent: false });
      }
    }
    this.inventoryStatusChange.emit(event);
  }



  @Input({ required: true }) formArray!: FormArray;
  @Input({ required: true }) materialForm!: FormGroup;
  @Input() storeIdHasValue = false;
  @Input() materialItemSubGroupOptions: DropdownOption[] = [];
  @Input() materialItemOptions: DropdownOption[] = [];
  @Input() uomOptions: DropdownOption[] = [];
  @Input() selectedPreventiveMaintenances: any[] = [];
  @Input() showMaterialFormPanel = false;
  @Input() editingMaterialIndex: number | null = null;
  @Input() materialLoading = false;
  @Input() isReadOnly = false;
  @Input() materialIssueDetails: Map<string, any> = new Map();

  // Pricing Dialog State
  pricingDialogVisible = false;
  selectedPricingLotDetails: any[] = [];
  selectedPricingTotalAmount = 0;
  selectedPricingMaterialName = '';

  @ViewChild('lineNoCol', { static: false }) lineNoCol!: TemplateRef<any>;
  @ViewChild('itemSubGroupCol', { static: false }) itemSubGroupCol!: TemplateRef<any>;
  @ViewChild('itemNameCol', { static: false }) itemNameCol!: TemplateRef<any>;
  @ViewChild('inventoryStatusCol', { static: false }) inventoryStatusCol!: TemplateRef<any>;
  @ViewChild('makeCol', { static: false }) makeCol!: TemplateRef<any>;
  @ViewChild('modelCol', { static: false }) modelCol!: TemplateRef<any>;
  @ViewChild('requiredQtyCol', { static: false }) requiredQtyCol!: TemplateRef<any>;
  @ViewChild('issuedQtyCol', { static: false }) issuedQtyCol!: TemplateRef<any>;
  @ViewChild('balanceQtyCol', { static: false }) balanceQtyCol!: TemplateRef<any>;
  @ViewChild('returnedQtyCol', { static: false }) returnedQtyCol!: TemplateRef<any>;
  @ViewChild('consumedQtyCol', { static: false }) consumedQtyCol!: TemplateRef<any>;
  @ViewChild('toBeReturnedQtyCol', { static: false }) toBeReturnedQtyCol!: TemplateRef<any>;
  @ViewChild('totalAmountCol', { static: false }) totalAmountCol!: TemplateRef<any>;
  @ViewChild('statusCol', { static: false }) statusCol!: TemplateRef<any>;
  @ViewChild('issueHistoryCol', { static: false }) issueHistoryCol!: TemplateRef<any>;
  @ViewChild('remarksCol', { static: false }) remarksCol!: TemplateRef<any>;
  @ViewChild('materialActions', { static: false }) materialActions!: TemplateRef<any>;

  @ViewChild('historyLineNoCol', { static: false }) historyLineNoCol!: TemplateRef<any>;
  @ViewChild('historyLotNoCol', { static: false }) historyLotNoCol!: TemplateRef<any>;
  @ViewChild('historyIssueQtyCol', { static: false }) historyIssueQtyCol!: TemplateRef<any>;
  @ViewChild('historyIssuedByCol', { static: false }) historyIssuedByCol!: TemplateRef<any>;
  @ViewChild('historyIssuedAtCol', { static: false }) historyIssuedAtCol!: TemplateRef<any>;
  @ViewChild('historyRemarksCol', { static: false }) historyRemarksCol!: TemplateRef<any>;

  materialsCellTemplates: { [key: string]: TemplateRef<any> } = {};
  issueHistoryCellTemplates: { [key: string]: TemplateRef<any> } = {};

  readonly issueHistoryColumns: SortableFilterColumn[] = [
    { key: 'lineNo', header: '#', sortable: false, filterable: false, minWidth: '3.5rem', align: 'center' },
    { key: 'lotNo', header: this.t('label.lotNo', 'Lot No'), minWidth: '9rem' },
    { key: 'issueQty', header: this.t('label.issueQty', 'Issue Qty'), minWidth: '7rem', align: 'center' },
    { key: 'issuedBy', header: this.t('label.issuedBy', 'Issued By'), minWidth: '10rem' },
    { key: 'issuedAt', header: this.t('label.issuedAt', 'Issued At'), minWidth: '11rem', align: 'center' },
    { key: 'remarks', header: this.t('label.remarks', 'Remarks'), minWidth: '11rem' }
  ];

  readonly materialTableColumns: SortableFilterColumn[] = [
    { key: 'lineNo', header: '#', sortable: false, filterable: false, minWidth: '3.5rem', align: 'center' },
    { key: 'itemSubGroupName', header: this.t('label.itemSubGroup', 'Item Sub Group'), minWidth: '11rem' },
    { key: 'itemName', header: this.t('label.itemCode', 'Item'), minWidth: '12rem' },
    { key: 'inventoryStatusName', header: this.t('label.inventoryStatus', 'Inventory Status'), minWidth: '11rem' },
    { key: 'make', header: this.t('label.make', 'Make'), minWidth: '8rem', align: 'center' },
    { key: 'model', header: this.t('label.model', 'Model'), minWidth: '8rem', align: 'center' },
    { key: 'availableQty', header: this.t('label.availableQty', 'Available Qty'), minWidth: '7rem', align: 'center' },
    { key: 'requiredQty', header: this.t('label.requiredQty', 'Required Qty'), minWidth: '7rem', align: 'center' },
    { key: 'approvedQty', header: this.t('label.approvedQty', 'Approved Qty'), minWidth: '7rem', align: 'center' },
    { key: 'issuedQty', header: this.t('label.issuedQty', 'Issued Qty'), minWidth: '7rem', align: 'center' },
    { key: 'balanceQty', header: this.t('label.issuePending', 'Issue Pending'), minWidth: '7rem', align: 'center' },
    { key: 'returnedQty', header: this.t('label.returnedQty', 'Returned Qty'), minWidth: '7rem', align: 'center' },
    { key: 'consumedQty', header: this.t('label.consumedQty', 'Consumed Qty'), minWidth: '7rem', align: 'center' },
    { key: 'toBeReturnedQty', header: this.t('label.toBeReturned', 'To Be Returned'), minWidth: '7rem', align: 'center' },
    { key: 'totalAmount', header: this.t('label.totalAmount', 'Total Amount'), minWidth: '8rem', align: 'center' },
    { key: 'status', header: this.t('label.status', 'Status'), minWidth: '8rem', align: 'center' },
    { key: 'issueHistory', header: this.t('label.issueHistory', 'Issue History'), minWidth: '8rem', align: 'center', sortable: false, filterable: false },
    { key: 'remarks', header: this.t('label.remarks', 'Remarks'), minWidth: '11rem' }
  ];

  ngAfterViewInit(): void {
    this.materialsCellTemplates = {
      lineNo: this.lineNoCol,
      itemSubGroupName: this.itemSubGroupCol,
      itemName: this.itemNameCol,
      inventoryStatusName: this.inventoryStatusCol,
      make: this.makeCol,
      model: this.modelCol,
      requiredQty: this.requiredQtyCol,
      issuedQty: this.issuedQtyCol,
      balanceQty: this.balanceQtyCol,
      returnedQty: this.returnedQtyCol,
      consumedQty: this.consumedQtyCol,
      toBeReturnedQty: this.toBeReturnedQtyCol,
      totalAmount: this.totalAmountCol,
      status: this.statusCol,
      issueHistory: this.issueHistoryCol,
      remarks: this.remarksCol
    };
    this.issueHistoryCellTemplates = {
      lineNo: this.historyLineNoCol,
      lotNo: this.historyLotNoCol,
      issueQty: this.historyIssueQtyCol,
      issuedBy: this.historyIssuedByCol,
      issuedAt: this.historyIssuedAtCol,
      remarks: this.historyRemarksCol
    };
    this.cdr.markForCheck();
  }

  get materialTableData(): any[] {
    if (!this.formArray || !this.formArray.controls) return [];
    return this.formArray.controls.map((ctrl, index) => {
      const issueData = this.getMaterialIssueData(ctrl);
      const getCtrlVal = (field: string) => {
        if (!ctrl) return undefined;
        if (typeof ctrl.get === 'function') {
          const c = ctrl.get(field);
          if (c !== null && c !== undefined) return c.value;
        }
        if (typeof ctrl.getRawValue === 'function') {
          const raw = ctrl.getRawValue();
          if (raw && raw[field] !== undefined) return raw[field];
        }
        return (ctrl as any)?.[field];
      };

      const availableQty = Number(getCtrlVal('availableQty')) || 0;
      const requiredQty = Number(getCtrlVal('requiredQty')) || 0;
      const approvedQty = Number(getCtrlVal('approvedQty')) || 0;

      const rawIssued = issueData?.issuedQty ?? issueData?.issueQty ?? getCtrlVal('issuedQty');
      const issuedQty = (rawIssued !== undefined && rawIssued !== null && !isNaN(Number(rawIssued)) && rawIssued !== '')
        ? Number(rawIssued)
        : 0;

      const rawConsumed = issueData?.consumedQty ?? getCtrlVal('consumedQty');
      const consumedQty = (rawConsumed !== undefined && rawConsumed !== null && !isNaN(Number(rawConsumed)) && rawConsumed !== '')
        ? Number(rawConsumed)
        : 0;

      const rawReturned = issueData?.returnedQty ?? issueData?.returnQty ?? getCtrlVal('returnedQty') ?? getCtrlVal('returnQty');
      const returnedQty = (rawReturned !== undefined && rawReturned !== null && !isNaN(Number(rawReturned)) && rawReturned !== '')
        ? Number(rawReturned)
        : 0;

      const rawPending = issueData?.balanceQty ?? issueData?.pendingQty ?? getCtrlVal('pendingQty') ?? getCtrlVal('balanceQty');
      let balanceQty = 0;
      if (rawPending !== undefined && rawPending !== null && !isNaN(Number(rawPending)) && rawPending !== '') {
        balanceQty = Number(rawPending);
      } else {
        const approvedOrReq = approvedQty > 0 ? approvedQty : requiredQty;
        balanceQty = Math.max(0, approvedOrReq - issuedQty);
      }

      const rawToBeReturned = issueData?.toBeReturnedQty ?? getCtrlVal('toBeReturnedQty');
      let toBeReturnedQty = 0;
      if (rawToBeReturned !== undefined && rawToBeReturned !== null && !isNaN(Number(rawToBeReturned)) && rawToBeReturned !== '') {
        toBeReturnedQty = Number(rawToBeReturned);
      } else {
        toBeReturnedQty = Math.max(0, Number((issuedQty - consumedQty - returnedQty).toFixed(4)));
      }

      return {
        index,
        ctrl,
        id: getCtrlVal('id'),
        itemSubGroupName: getCtrlVal('itemSubGroupName') || '',
        itemName: getCtrlVal('itemName') || '',
        inventoryStatusName: getCtrlVal('inventoryStatusName') || '',
        make: getCtrlVal('make') || '',
        model: getCtrlVal('model') || '',
        availableQty,
        requiredQty,
        approvedQty,
        issuedQty,
        balanceQty,
        pendingQty: balanceQty,
        returnedQty,
        consumedQty,
        toBeReturnedQty,
        totalAmount: this.getMaterialTotalAmount(ctrl),
        status: getCtrlVal('approvalStatus') || getCtrlVal('status') || '-',
        remarks: getCtrlVal('remarks') || '',
        issueData
      };
    });
  }

  isMaterialIssued(row: any): boolean {
    const issuedQty = Number(row?.issuedQty ?? row?.ctrl?.get?.('issuedQty')?.value) || 0;
    return issuedQty > 0;
  }

  onEditMaterial(row: any, origIdx: number): void {
    if (this.isReadOnly || this.isMaterialIssued(row)) return;
    this.openEditMaterial.emit(origIdx);
  }

  onRemoveMaterial(row: any, origIdx: number): void {
    if (this.isReadOnly || this.isMaterialIssued(row)) return;
    this.removeMaterial.emit(origIdx);
  }

  getMaterialIssueData(ctrl: any): any {
    if (!ctrl || !this.materialIssueDetails) return {};
    const getVal = (field: string) => {
      if (typeof ctrl.get === 'function') {
        const c = ctrl.get(field);
        if (c !== null && c !== undefined) return c.value;
      }
      return (ctrl as any)?.[field];
    };
    const id = getVal('id');
    const itemId = getVal('itemCode') || getVal('itemId');
    const mrDetailId = getVal('mrDetailId');
    const materialRequestId = getVal('materialRequestId');

    return (itemId ? this.materialIssueDetails.get(itemId) : null) ||
           (id ? this.materialIssueDetails.get(id) : null) ||
           (mrDetailId ? this.materialIssueDetails.get(mrDetailId) : null) ||
           (materialRequestId ? this.materialIssueDetails.get(materialRequestId) : null) ||
           {};
  }

  getMaterialTotalAmount(ctrl: any): number {
    const issueData = this.getMaterialIssueData(ctrl);

    if (issueData && issueData.totalAmount !== undefined && issueData.totalAmount !== null && Number(issueData.totalAmount) > 0) {
      return Number(issueData.totalAmount);
    }

    const getVal = (field: string) => {
      if (ctrl && typeof ctrl.get === 'function') {
        const c = ctrl.get(field);
        if (c !== null && c !== undefined) return c.value;
      }
      return (ctrl as any)?.[field];
    };

    let singleValue = Number(getVal('singleValue')) || 0;
    const approxTotal = Number(getVal('approxTotalAmount')) || 0;

    const approvedQty = getVal('approvedQty');
    const requiredQty = getVal('requiredQty') || 0;

    let effectiveQty = 0;
    if (approvedQty !== null && approvedQty !== undefined && approvedQty !== '' && Number(approvedQty) > 0) {
      effectiveQty = Number(approvedQty);
    } else {
      effectiveQty = Number(requiredQty) || 0;
    }

    if (!singleValue && approxTotal > 0 && effectiveQty > 0) {
      singleValue = approxTotal / effectiveQty;
    }

    const calcTotal = (singleValue || 0) * (effectiveQty || 0);
    return calcTotal > 0 ? calcTotal : (approxTotal > 0 ? approxTotal : 0);
  }

  onOpenPricingDialog(ctrl: any): void {
    const data = this.getMaterialIssueData(ctrl);
    this.selectedPricingLotDetails = data.issueLotDetails || [];
    this.selectedPricingTotalAmount = this.getMaterialTotalAmount(ctrl);
    this.selectedPricingMaterialName = ctrl.get('itemName')?.value || '';
    this.pricingDialogVisible = true;
  }

  // Issue History Dialog
  @Input() issueHistoryDialogVisible = false;
  @Input() issueHistoryLoading = false;
  @Input() issueHistoryLoadingId: string | null = null;
  @Input() selectedItemHistory: Array<{ issueQty: number; issuedBy: string; remarks: string; issuedAt: string; lotNo?: string }> = [];
  @Input() selectedItemHistoryLabel = '';
  @Input() selectedItemTotalRequired = 0;
  @Input() selectedItemTotalIssued = 0;

  @Output() openAddMaterial = new EventEmitter<void>();
  @Output() openEditMaterial = new EventEmitter<number>();
  @Output() closeMaterial = new EventEmitter<void>();
  @Output() saveMaterial = new EventEmitter<void>();
  @Output() itemGroupChange = new EventEmitter<void>();
  @Output() itemSubGroupChange = new EventEmitter<any>();
  @Output() itemChange = new EventEmitter<any>();
  @Output() stockStatusChange = new EventEmitter<any>();
  @Output() inventoryStatusChange = new EventEmitter<any>();
  @Output() removeMaterial = new EventEmitter<number>();
  @Output() openIssueHistory = new EventEmitter<number>();
  @Output() issueHistoryDialogVisibleChange = new EventEmitter<boolean>();

  defaultItemGroupId: string | null = null;
  itemGroupName = '';

  ngOnInit(): void {
    this.loadItemGroupParam();
  }

  loadItemGroupParam(): void {
    if (this.defaultItemGroupId) {
      if (this.showMaterialFormPanel && this.editingMaterialIndex === null && !this.materialForm?.get('itemGroupId')?.value) {
        this.materialForm.get('itemGroupId')?.setValue(this.defaultItemGroupId);
        this.materialForm.get('itemGroupName')?.setValue(this.itemGroupName, { emitEvent: false });
        this.materialForm.get('itemSubGroupId')?.enable();
        this.itemGroupChange.emit();
      }
      if (this.showMaterialFormPanel) {
        this.syncSelectedOptionDataFromForm();
      }
      return;
    }
    this.facade.getProcessLevel('Fleet-Maintenance-Item-Group').subscribe({
      next: (res: any) => {
        const data = res?.data?.data || res?.data || [];
        this.itemGroupName = data[0]?.parameterValue || 'Fleet Maintenance';
        this.loadDefaultItemGroup();
      },
      error: () => {
        this.itemGroupName = 'Fleet Maintenance';
        this.loadDefaultItemGroup();
      }
    });
  }

  private loadDefaultItemGroup(): void {
    const igPayload = {
      page: 1,
      limit: 1,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      filters: { nameCode: { contains: this.itemGroupName } }
    };
    this.facade.searchItemGroups(igPayload).subscribe({
      next: (igRes: any) => {
        const itemGroup = igRes?.data?.data?.[0] || igRes?.data?.[0];
        const itemGroupId = itemGroup?.id;
        if (itemGroupId) {
          this.defaultItemGroupId = itemGroupId;
          this.itemGroupName = itemGroup?.nameCode || this.itemGroupName;

          if (this.showMaterialFormPanel && this.editingMaterialIndex === null && !this.materialForm.get('itemGroupId')?.value) {
            this.materialForm.get('itemGroupId')?.setValue(this.defaultItemGroupId);
            this.materialForm.get('itemGroupName')?.setValue(this.itemGroupName, { emitEvent: false });
            this.selectedItemGroupData = { value: this.defaultItemGroupId, label: this.itemGroupName || this.defaultItemGroupId };
            this.materialForm.get('itemSubGroupId')?.enable();
            this.itemGroupChange.emit();
          }
          this.cdr.markForCheck();
        }
      }
    });
  }

  syncSelectedOptionDataFromForm(): void {
    const fallbackCtrl = this.editingMaterialIndex !== null && this.formArray
      ? this.formArray.at(this.editingMaterialIndex)
      : null;

    const getOptionFromForm = (idField: string, nameField: string, defaultLabel = ''): { value: any; label: string } | null => {
      const id = this.materialForm?.get(idField)?.value;
      if (id === null || id === undefined || id === '') {
        return null;
      }
      let name = this.materialForm?.get(nameField)?.value;
      if ((!name || String(name).trim() === '') && fallbackCtrl && fallbackCtrl.get(idField)?.value === id) {
        name = fallbackCtrl.get(nameField)?.value;
      }
      if ((!name || String(name).trim() === '') && defaultLabel) {
        name = defaultLabel;
      }
      return {
        value: id,
        label: (name !== null && name !== undefined && String(name).trim() !== '') ? String(name) : String(id)
      };
    };

    this.selectedItemGroupData = getOptionFromForm('itemGroupId', 'itemGroupName', this.itemGroupName);
    this.selectedItemSubGroupData = getOptionFromForm('itemSubGroupId', 'itemSubGroupName');
    this.selectedItemData = getOptionFromForm('itemCode', 'itemName');
    this.selectedStockStatusData = getOptionFromForm('stockStatusId', 'stockStatusName');
    this.selectedInventoryStatusData = getOptionFromForm('inventoryStatusId', 'inventoryStatusName');
  }

  private clearSelectedOptionData(): void {
    this.selectedItemGroupData = null;
    this.selectedItemSubGroupData = null;
    this.selectedItemData = null;
    this.selectedStockStatusData = null;
    this.selectedInventoryStatusData = null;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['editingMaterialIndex'] || changes['showMaterialFormPanel'] || changes['materialForm']) {
      if (this.showMaterialFormPanel) {
        this.syncSelectedOptionDataFromForm();
        if (this.editingMaterialIndex === null && this.defaultItemGroupId && !this.materialForm?.get('itemGroupId')?.value) {
          this.materialForm.get('itemGroupId')?.setValue(this.defaultItemGroupId);
          this.materialForm.get('itemGroupName')?.setValue(this.itemGroupName, { emitEvent: false });
          this.selectedItemGroupData = { value: this.defaultItemGroupId, label: this.itemGroupName || this.defaultItemGroupId };
          this.materialForm.get('itemSubGroupId')?.enable();
          this.itemGroupChange.emit();
        }
      } else {
        this.clearSelectedOptionData();
      }
    }
  }
}
