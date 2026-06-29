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

import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { environment } from 'src/environment/environment';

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
  private cdr = inject(ChangeDetectorRef);

  selectedItemGroupData: any = null;
  selectedItemSubGroupData: any = null;
  selectedItemData: any = null;

  itemGroupEndpoint = environment.baseUrls.api + 'itemGroup/search-itemGroup';
  itemSubGroupEndpoint = environment.baseUrls.api + 'itemSubGroup/search-itemSubGroup';
  itemEndpoint = environment.baseUrls.api + 'item/search-item';

  get itemGroupPayload() {
    return {
      page: 1, limit: 100, sortBy: 'nameCode', sortOrder: 'asc',
      select: { id: true, nameCode: true, itemGroupName: true }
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
      select: { id: true, nameCode: true, itemName: true, itemCode: true },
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
      value: item.id
    }));
  };

  onLocalItemGroupChange(event: any): void {
    this.selectedItemGroupData = event.data;
    this.itemGroupChange.emit();
  }

  onLocalItemSubGroupChange(event: any): void {
    this.selectedItemSubGroupData = event.data;
    this.itemSubGroupChange.emit();
  }

  onLocalItemChange(event: any): void {
    this.selectedItemData = event.data;
    this.itemChange.emit();
  }

  get preventiveWorkItemOptions(): DropdownOption[] {
    const list: DropdownOption[] = [];
    const seen = new Set<string>();
    if (this.selectedPreventiveMaintenances) {
      this.selectedPreventiveMaintenances.forEach(pm => {
        if (pm.workItemId && !seen.has(pm.workItemId)) {
          seen.add(pm.workItemId);
          list.push({
            label: pm.workItemName || 'Unknown Work Item',
            value: pm.workItemId
          });
        }
      });
    }
    return list;
  }

  getWorkItemName(workItemId: string | null | undefined): string {
    if (!workItemId) return '';
    const found = this.selectedPreventiveMaintenances?.find(pm => pm.workItemId === workItemId);
    return found ? (found.workItemName || '') : '';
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

  onOpenPricingDialog(ctrl: any): void {
    const data = this.getMaterialIssueData(ctrl);
    this.selectedPricingLotDetails = data.issueLotDetails || [];
    this.selectedPricingTotalAmount = data.totalAmount || 0;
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
  @Output() itemChange = new EventEmitter<void>();
  @Output() removeMaterial = new EventEmitter<number>();
  @Output() openIssueHistory = new EventEmitter<number>();
  @Output() issueHistoryDialogVisibleChange = new EventEmitter<boolean>();

  ngOnInit(): void {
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
        }
      } else if (!this.materialForm?.get('itemGroupId')?.value) {
        this.selectedItemGroupData = null;
        this.selectedItemSubGroupData = null;
        this.selectedItemData = null;
      }
    }
  }
}
