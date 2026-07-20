import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { TableModule } from 'primeng/table';
import { TabsModule } from 'primeng/tabs';
import { TooltipModule } from 'primeng/tooltip';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { BookingService } from '@/pages/booking-request/services/booking.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { ITEM_ENDPOINTS, LOCATION_ENDPOINTS } from '@/apiEndPoint';
import {
  BookingArticle,
  BookingJobRow,
  EditablePackingMaterialRow,
  UniquePackingMaterial
} from './non-transport-job-execution.models';

@Component({
  selector: 'app-issue-packing-material-execution',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    DialogModule,
    InputNumberModule,
    TableModule,
    TabsModule,
    TooltipModule,
    LazyDropdownComponent
  ],
  templateUrl: './issue-packing-material-execution.component.html'
})
export class IssuePackingMaterialExecutionComponent implements OnChanges {
  private bookingService = inject(BookingService);
  private utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() visible = false;
  @Input() selectedPlanningRow: BookingJobRow | null = null;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() closed = new EventEmitter<void>();

  activeTab = '0';
  isGeneratingIssueSlip = false;
  isSavingIssueSlip = false;
  existingIssueSlipId: string | null = null;

  // Issue location (editable)
  issueLocationId: string | null = null;
  issueLocationOptionData: any = null;
  readonly locationEndpoint = LOCATION_ENDPOINTS.GET_ALL;
  readonly locationPayload = {
    page: 1,
    limit: 100,
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true }
  };
  readonly locationResponseTransform = (res: any): any[] => {
    const data = res?.data?.data || [];
    return data.map((loc: any) => ({
      label: loc.nameCode || '',
      value: loc.id,
      fullData: loc
    }));
  };

  // Item master dropdown
  readonly itemEndpoint = ITEM_ENDPOINTS.GET_ALL;
  readonly itemPayload = {
    page: 1,
    limit: 100,
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: {
      id: true,
      nameCode: true,
      itemName: true,
      itemCode: true,
      uom: true,
    }
  };
  readonly itemResponseTransform = (res: any): any[] => {
    const data = res?.data?.data || [];
    return data.map((item: any) => ({
      label: item.nameCode || item.itemName || '',
      value: item.id,
      fullData: item
    }));
  };

  // Editable packing material rows
  editablePackingMaterials: EditablePackingMaterialRow[] = [];

  // Article detail popup (packing materials inside an article)
  articleDetailVisible = false;
  selectedArticleForDetail: BookingArticle | null = null;

  // Packing material source popup (which articles contain a given packing material)
  pmSourceVisible = false;
  pmSourceTitle = '';
  pmSourceRows: { articleName: string; requiredQty: number }[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['visible']?.currentValue === true ||
      (this.visible && changes['selectedPlanningRow']?.currentValue != null)
    ) {
      this.initializeFromRow();
    }
  }

  private initializeFromRow(): void {
    const servingBranch =
      this.selectedPlanningRow?.bookingRequest?.servingBranch ||
      this.selectedPlanningRow?.bookingRequest?.bookingBranch;
    this.issueLocationId = servingBranch?.id ?? null;
    this.issueLocationOptionData = servingBranch?.id
      ? { label: servingBranch.nameCode || '', value: servingBranch.id }
      : null;

    this.editablePackingMaterials = this.buildEditableRows();
    this.existingIssueSlipId = null;
    this.activeTab = '0';
    this.articleDetailVisible = false;
    this.pmSourceVisible = false;
  }

  private buildEditableRows(): EditablePackingMaterialRow[] {
    const uniqueMap = new Map<string, EditablePackingMaterialRow>();
    const articles = this.selectedPlanningRow?.bookingRequest?.articles || [];

    articles.forEach((article) => {
      const pms = article?.article?.packingMaterials || [];
      pms.forEach((pm) => {
        const itemId = pm?.item?.id ?? null;
        const itemNameCode = pm?.item?.nameCode || '-';
        const itemCode = pm?.item?.itemCode || '';
        const itemName = pm?.item?.itemName || itemNameCode;
        const uom = pm?.requiredUom || '-';
        const key = `${itemNameCode}__${uom}`;
        const requiredQty = Number(pm?.requiredQty || 0);

        const existing = uniqueMap.get(key);
        if (existing) {
          existing.requiredQty += requiredQty;
          existing.allocatedQty += requiredQty;
        } else {
          uniqueMap.set(key, {
            itemId,
            itemCode,
            itemName,
            itemNameCode,
            uom,
            requiredQty,
            allocatedQty: requiredQty,
            selectedItemOption: itemId ? { label: itemNameCode, value: itemId } : null
          });
        }
      });
    });

    return Array.from(uniqueMap.values());
  }

  close(): void {
    this.visible = false;
    this.visibleChange.emit(false);
    this.closed.emit();
  }

  printDialog(): void {
    window.print();
  }

  getArticlesList(): BookingArticle[] {
    return this.selectedPlanningRow?.bookingRequest?.articles || [];
  }

  getInstructions(): string {
    const orderInstructions = this.selectedPlanningRow?.bookingRequest?.instructions || [];
    const jobInstructions = this.selectedPlanningRow?.jobInstructions || [];
    const values = [
      ...orderInstructions.map((item) => item.description || item.instructionName || ''),
      ...jobInstructions.map((item) => item.description || item.instruction?.nameCode || '')
    ].filter(Boolean);
    return values.length ? values.join(', ') : '-';
  }

  onIssueLocationSelect(event: any): void {
    this.issueLocationId = event?.value ?? null;
    this.issueLocationOptionData = event;
  }

  onIssueLocationValueChange(value: string | null): void {
    this.issueLocationId = value;
    if (!value) {
      this.issueLocationOptionData = null;
    }
  }

  addPackingMaterialRow(): void {
    this.editablePackingMaterials = [
      ...this.editablePackingMaterials,
      {
        itemId: null,
        itemCode: '',
        itemName: '',
        itemNameCode: '',
        uom: '',
        requiredQty: 0,
        allocatedQty: 0,
        selectedItemOption: null
      }
    ];
  }

  removePackingMaterialRow(index: number): void {
    this.editablePackingMaterials = this.editablePackingMaterials.filter((_, i) => i !== index);
  }

  onItemSelect(index: number, event: any): void {
    const item = event?.fullData || event;
    const row = { ...this.editablePackingMaterials[index] };
    row.itemId = item?.id ?? null;
    row.itemCode = item?.itemCode ?? '';
    row.itemName = item?.itemName ?? item?.nameCode ?? '';
    row.itemNameCode = item?.nameCode ?? '';
    row.selectedItemOption = event;
    if (item?.uom) {
      row.uom =
        typeof item.uom === 'object'
          ? item.uom.codeValue || ''
          : String(item.uom);
    }
    this.editablePackingMaterials = this.editablePackingMaterials.map((r, i) =>
      i === index ? row : r
    );
  }

  onItemValueChange(index: number, value: string | null): void {
    if (!value) {
      const row = { ...this.editablePackingMaterials[index] };
      row.itemId = null;
      row.itemCode = '';
      row.itemName = '';
      row.itemNameCode = '';
      row.uom = '';
      row.selectedItemOption = null;
      this.editablePackingMaterials = this.editablePackingMaterials.map((r, i) =>
        i === index ? row : r
      );
    }
  }

  openArticleDetail(article: BookingArticle): void {
    this.selectedArticleForDetail = article;
    this.articleDetailVisible = true;
  }

  openPmSourceView(row: EditablePackingMaterialRow): void {
    const articles = this.selectedPlanningRow?.bookingRequest?.articles || [];
    const sources: { articleName: string; requiredQty: number }[] = [];

    articles.forEach((article) => {
      const pms = article?.article?.packingMaterials || [];
      pms.forEach((pm) => {
        if ((pm?.item?.nameCode || '-') === row.itemNameCode) {
          sources.push({
            articleName: article.articleName || '-',
            requiredQty: Number(pm?.requiredQty || 0)
          });
        }
      });
    });

    this.pmSourceTitle = row.itemNameCode || row.itemName;
    this.pmSourceRows = sources;
    this.pmSourceVisible = true;
  }

  get hasValidRows(): boolean {
    return this.editablePackingMaterials.some((r) => !!r.itemId);
  }

  private buildPayload(submit: boolean): object {
    return {
      bookingRequestId: this.selectedPlanningRow?.bookingRequest?.id ?? '',
      issueLocationId: this.issueLocationId ?? '',
      submit,
      details: this.editablePackingMaterials
        .filter((r) => !!r.itemId)
        .map((r) => ({
          itemId: r.itemId,
          itemCode: r.itemCode,
          itemName: r.itemName,
          requiredQty: r.requiredQty,
          allocatedQty: r.allocatedQty,
          uom: r.uom
        }))
    };
  }

  saveIssueSlip(): void {
    if (!this.selectedPlanningRow?.bookingRequest?.id) {
      this.utilityService.showWarn(this.t('errorMessages.noDataFound', 'No data found'));
      return;
    }

    this.isSavingIssueSlip = true;
    const action$ = this.existingIssueSlipId
      ? this.bookingService.updatePackingMaterialIssue(
          this.existingIssueSlipId,
          this.buildPayload(false)
        )
      : this.bookingService.addPackingMaterialIssue(this.buildPayload(false));

    action$.subscribe({
      next: (res: any) => {
        this.isSavingIssueSlip = false;
        if (!this.existingIssueSlipId && res?.data?.id) {
          this.existingIssueSlipId = res.data.id;
        }
        this.utilityService.showSuccess(
          this.t('success.issueSlipSaved', 'Issue slip saved successfully.')
        );
      },
      error: () => {
        this.isSavingIssueSlip = false;
      }
    });
  }

  generateIssueSlip(): void {
    if (!this.selectedPlanningRow?.bookingRequest?.id) {
      this.utilityService.showWarn(this.t('errorMessages.noDataFound', 'No data found'));
      return;
    }

    this.isGeneratingIssueSlip = true;
    const action$ = this.existingIssueSlipId
      ? this.bookingService.updatePackingMaterialIssue(
          this.existingIssueSlipId,
          this.buildPayload(true)
        )
      : this.bookingService.addPackingMaterialIssue(this.buildPayload(true));

    action$.subscribe({
      next: () => {
        this.isGeneratingIssueSlip = false;
        this.utilityService.showSuccess(
          this.t('success.issueSlipGenerated', 'Issue slip generated successfully.')
        );
        this.close();
      },
      error: () => {
        this.isGeneratingIssueSlip = false;
      }
    });
  }

  get uniquePackingMaterials(): UniquePackingMaterial[] {
    return this.editablePackingMaterials.map((r) => ({
      itemNameCode: r.itemNameCode || r.itemName,
      requiredUom: r.uom,
      stockedUom: r.uom,
      requiredQty: r.requiredQty,
      stockedQty: 0
    }));
  }
}

