import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, OnInit, OnChanges, SimpleChanges, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray, FormGroup } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
import type { DropdownOption } from '../../job-sheet.interfaces';
import { JobSheetFacadeService } from '../../job-sheet-facade.service';
import { STOCK_STATUS_ENDPOINTS, INVENTORY_STATUS_ENDPOINTS } from '@/apiEndPoint';
import { ApiClientService } from '@/core/api/api-client.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';

@Component({
  selector: 'app-step6-material',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules, LazyDropdownComponent],
  templateUrl: './step6-material.component.html'
})
export class Step6MaterialComponent implements OnInit, OnChanges {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private facade = inject(JobSheetFacadeService);
  private apiClient = inject(ApiClientService);
  private cdr = inject(ChangeDetectorRef);

  selectedItemGroupData: any = null;
  selectedItemSubGroupData: any = null;
  selectedItemData: any = null;
  selectedStockStatusData: any = null;
  selectedInventoryStatusData: any = null;

  itemGroupEndpoint = 'itemGroup/search-itemGroup';
  itemSubGroupEndpoint = 'itemSubGroup/search-itemSubGroup';
  itemEndpoint = 'item/search-item';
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

  get itemGroupPayload() {
    return {
      page: 1, limit: 100, sortBy: 'nameCode', sortOrder: 'asc',
      select: {
        id: true, nameCode: true, itemGroupName: true,

      }
    };
  }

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
      filters: isgId ? { itemSubGroupId: { equals: isgId } } : {}
    };
  }

  itemGroupResponseTransform = (res: any) => {
    const data = res?.data?.data || [];
    return data.map((item: any) => ({
      label: item.nameCode || item.itemGroupName || 'Unknown Group',
      value: item.id
    }));
  };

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
    const data = res?.data?.data || [];
    return data.map((item: any) => ({
      label: item.nameCode || item.status || item.code || 'Unknown Stock Status',
      value: item.id,
      fullData: item
    }));
  };

  inventoryStatusResponseTransform = (res: any) => {
    const data = res?.data?.data || res?.data || [];
    const options = data.map((item: any) => ({
      label: item.nameCode || item.status || item.code || 'Unknown Inventory Status',
      value: item.id,
      nameCode: item.nameCode || item.status || item.code || 'Unknown Inventory Status',
      code: item.code || item.codeValue || item.status || '',
      fullData: item
    }));

    if (this.materialForm && options.length > 0) {
      const currentVal = this.materialForm.get('inventoryStatusId')?.value;
      let matchedOpt = options.find((o: any) => o.value === currentVal);

      if (!matchedOpt) {
        matchedOpt = options.find((o: any) =>
          (o.code && String(o.code).toUpperCase() === 'NEW') ||
          (o.label && String(o.label).toUpperCase().includes('NEW'))
        ) || options[0];

        if (matchedOpt) {
          this.materialForm.patchValue({
            inventoryStatusId: matchedOpt.value,
            inventoryStatusName: matchedOpt.label
          }, { emitEvent: false });
        }
      }

      if (matchedOpt) {
        this.selectedInventoryStatusData = matchedOpt;
        this.inventoryStatusChange.emit(matchedOpt);
      }
    }

    return options;
  };

  onLocalItemGroupChange(event: any): void {
    this.selectedItemGroupData = event;
    this.itemGroupChange.emit();
  }

  onLocalItemSubGroupChange(event: any): void {
    this.selectedItemSubGroupData = event;
    this.itemSubGroupChange.emit();
  }

  onLocalItemChange(event: any): void {
    this.selectedItemData = event;
    this.itemChange.emit(event);
  }

  onLocalStockStatusChange(event: any): void {
    this.selectedStockStatusData = event;
    this.stockStatusChange.emit(event);
  }

  onLocalInventoryStatusChange(event: any): void {
    this.selectedInventoryStatusData = event;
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

  getMaterialIssueData(ctrl: any): any {
    const id = ctrl.get('id')?.value;
    const itemId = ctrl.get('itemCode')?.value;
    return this.materialIssueDetails.get(itemId) || this.materialIssueDetails.get(id) || {};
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
      return ctrl?.[field];
    };

    let singleValue = Number(getVal('singleValue')) || 0;
    const approxTotal = Number(getVal('approxTotalAmount')) || Number(getVal('totalValue')) || Number(issueData?.totalValue) || Number(getVal('totalAmount')) || 0;

    if (!singleValue && approxTotal > 0) {
      const stockQty = Number(getVal('availableQty')) || Number(getVal('stockQty')) || Number(issueData?.stockQty) || 0;
      singleValue = stockQty > 0 ? (approxTotal / stockQty) : approxTotal;
    }

    const approvedQty = getVal('approvedQty');
    const requiredQty = getVal('requiredQty') || 0;

    let effectiveQty = 0;
    if (approvedQty !== null && approvedQty !== undefined && approvedQty !== '' && Number(approvedQty) > 0) {
      effectiveQty = Number(approvedQty);
    } else {
      effectiveQty = Number(requiredQty) || 0;
    }

    const calcTotal = (singleValue || 0) * (effectiveQty || 0);
    return calcTotal > 0 ? calcTotal : approxTotal;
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
  @Input() selectedItemHistory: Array<{ issueQty: number; issuedBy: string; remarks: string; issuedAt: string }> = [];
  @Input() selectedItemHistoryLabel = '';
  @Input() selectedItemTotalRequired = 0;
  @Input() selectedItemTotalIssued = 0;

  @Output() openAddMaterial = new EventEmitter<void>();
  @Output() openEditMaterial = new EventEmitter<number>();
  @Output() closeMaterial = new EventEmitter<void>();
  @Output() saveMaterial = new EventEmitter<void>();
  @Output() itemGroupChange = new EventEmitter<void>();
  @Output() itemSubGroupChange = new EventEmitter<void>();
  @Output() itemChange = new EventEmitter<any>();
  @Output() stockStatusChange = new EventEmitter<any>();
  @Output() inventoryStatusChange = new EventEmitter<any>();
  @Output() removeMaterial = new EventEmitter<number>();
  @Output() openIssueHistory = new EventEmitter<number>();
  @Output() issueHistoryDialogVisibleChange = new EventEmitter<boolean>();

  defaultItemGroupId: string | null = null;
  itemGroupName = '';

  ngOnInit(): void {
    if (!this.isReadOnly) {
      this.loadItemGroupParam();
      this.loadDefaultInventoryStatus();
    }
  }

  loadDefaultInventoryStatus(): void {
    const payload = {
      ...this.inventoryStatusPayload,
      filters: { code: 'NEW' }
    };
    this.apiClient.post<any>(this.inventoryStatusEndpoint, payload).subscribe({
      next: (res) => {
        const data = res?.data?.data || res?.data || [];
        const options = data.map((item: any) => ({
          label: item.nameCode || item.status || item.code || 'Unknown Inventory Status',
          value: item.id,
          nameCode: item.nameCode || item.status || item.code || 'Unknown Inventory Status',
          code: item.code || item.codeValue || item.status || '',
          fullData: item
        }));

        if (options.length > 0) {
          const currentVal = this.materialForm?.get('inventoryStatusId')?.value;
          let matchedOpt = options.find((o: any) => o.value === currentVal);
          if (!matchedOpt) {
            matchedOpt = options.find((o: any) =>
              (o.code && String(o.code).toUpperCase() === 'NEW') ||
              (o.label && String(o.label).toUpperCase().includes('NEW'))
            ) || options[0];
          }

          if (matchedOpt && this.materialForm) {
            this.materialForm.patchValue({
              inventoryStatusId: matchedOpt.value,
              inventoryStatusName: matchedOpt.nameCode || matchedOpt.label
            });
            this.selectedInventoryStatusData = matchedOpt;
            this.inventoryStatusChange.emit(matchedOpt);
            this.cdr.markForCheck();
          }
        }
      }
    });
  }

  private loadItemGroupParam(): void {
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
            this.materialForm.get('itemSubGroupId')?.enable();
            this.itemGroupChange.emit();
          }
          this.cdr.markForCheck();
        }
      }
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['editingMaterialIndex'] || changes['showMaterialFormPanel']) {
      if (this.editingMaterialIndex !== null && this.formArray) {
        const ctrl = this.formArray.at(this.editingMaterialIndex);
        if (ctrl) {
          this.selectedItemGroupData = {
            value: ctrl.get('itemGroupId')?.value,
            label: ctrl.get('itemGroupName')?.value || ctrl.get('itemGroupId')?.value
          };
          this.selectedItemSubGroupData = {
            value: ctrl.get('itemSubGroupId')?.value,
            label: ctrl.get('itemSubGroupName')?.value || ctrl.get('itemSubGroupId')?.value
          };
          this.selectedItemData = {
            value: ctrl.get('itemCode')?.value,
            label: ctrl.get('itemName')?.value || ctrl.get('itemCode')?.value
          };
          this.selectedStockStatusData = {
            value: ctrl.get('stockStatusId')?.value,
            label: ctrl.get('stockStatusName')?.value || ctrl.get('stockStatusId')?.value
          };
          this.selectedInventoryStatusData = {
            value: ctrl.get('inventoryStatusId')?.value,
            label: ctrl.get('inventoryStatusName')?.value || ctrl.get('inventoryStatusId')?.value
          };
        }
      } else if (this.showMaterialFormPanel && this.editingMaterialIndex === null) {
        if (this.defaultItemGroupId) {
          this.materialForm.get('itemGroupId')?.setValue(this.defaultItemGroupId);
          this.materialForm.get('itemSubGroupId')?.enable();
          this.itemGroupChange.emit();
        }
      } else if (!this.materialForm?.get('itemGroupId')?.value) {
        this.selectedItemGroupData = null;
        this.selectedItemSubGroupData = null;
        this.selectedItemData = null;
        this.selectedStockStatusData = null;
        this.selectedInventoryStatusData = null;
      }
    }
  }
}
