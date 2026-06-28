import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, OnInit, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray, FormGroup } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
import type { DropdownOption } from '../../job-sheet.interfaces';
import { JobSheetFacadeService } from '../../job-sheet-facade.service';

@Component({
  selector: 'app-step6-material',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules],
  templateUrl: './step6-material.component.html'
})
export class Step6MaterialComponent implements OnInit {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private facade = inject(JobSheetFacadeService);
  private cdr = inject(ChangeDetectorRef);

  materialItemGroupOptions: DropdownOption[] = [];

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
    this.facade.getItemGroups().subscribe({
      next: (res) => {
        const arr = res?.data?.data || [];
        this.materialItemGroupOptions = arr.map((ig: any) => ({
          label: ig.nameCode || ig.itemGroupName || 'Unknown Group',
          value: ig.id
        }));
        this.cdr.markForCheck();
      }
    });
  }
}
