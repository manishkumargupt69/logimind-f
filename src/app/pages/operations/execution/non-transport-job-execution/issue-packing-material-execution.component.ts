import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { MenuModule } from 'primeng/menu';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { BookingService } from '@/pages/booking-request/services/booking.service';
import { BookingArticle, BookingJobRow, IssueSlipMenuItem, UniquePackingMaterial } from './non-transport-job-execution.models';

@Component({
  selector: 'app-issue-packing-material-execution',
  standalone: true,
  imports: [CommonModule, ButtonModule, DialogModule, MenuModule, TableModule, TooltipModule],
  templateUrl: './issue-packing-material-execution.component.html'
})
export class IssuePackingMaterialExecutionComponent {
  private bookingService = inject(BookingService);
  private utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() visible = false;
  @Input() selectedPlanningRow: BookingJobRow | null = null;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() closed = new EventEmitter<void>();

  isIssueSlipGenerated = false;
  isGeneratingIssueSlip = false;
  isSavingIssueSlip = false;
  readonly issueSlipActionItems: IssueSlipMenuItem[] = [
    {
      label: this.t('buttons.print', 'Print'),
      icon: 'pi pi-print',
      command: () => this.printIssueSlip()
    },
    {
      label: this.t('buttons.savePdf', 'Save PDF'),
      icon: 'pi pi-file-pdf',
      command: () => this.saveIssueSlipAsPdf()
    }
  ];

  close(): void {
    this.visible = false;
    this.isIssueSlipGenerated = false;
    this.visibleChange.emit(false);
    this.closed.emit();
  }

  printDialog(): void {
    window.print();
  }

  getArticlesList(): BookingArticle[] {
    return this.selectedPlanningRow?.bookingRequest?.articles || [];
  }

  get uniquePackingMaterials(): UniquePackingMaterial[] {
    return this.buildUniquePackingMaterials();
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

  getServingBranch(): string {
    return this.selectedPlanningRow?.bookingRequest?.servingBranch?.nameCode
      || this.selectedPlanningRow?.bookingRequest?.bookingBranch?.nameCode
      || '-';
  }

  generateIssueSlip(): void {
    if (!this.selectedPlanningRow?.id) {
      this.utilityService.showWarn(this.t('errorMessages.noDataFound', 'No data found'));
      return;
    }

    const payload = {
      generateIssueSlip: true,
      bookingJobId: this.selectedPlanningRow.id,
      packingMaterials: this.uniquePackingMaterials,
      generatedAt: new Date().toISOString()
    };

    this.isGeneratingIssueSlip = true;
    this.bookingService.submitIssueSlip(this.selectedPlanningRow.id, payload).subscribe({
      next: () => {
        this.isGeneratingIssueSlip = false;
        this.isIssueSlipGenerated = true;
        this.utilityService.showSuccess(this.t('success.issueSlipGenerated', 'Issue slip generated successfully.'));
      },
      error: () => {
        this.isGeneratingIssueSlip = false;
      }
    });
  }

  saveIssueSlip(): void {
    if (!this.selectedPlanningRow?.id) {
      this.utilityService.showWarn(this.t('errorMessages.noDataFound', 'No data found'));
      return;
    }

    const payload = {
      bookingJobId: this.selectedPlanningRow.id,
      packingMaterials: this.uniquePackingMaterials,
      savedAt: new Date().toISOString()
    };

    this.isSavingIssueSlip = true;
    this.bookingService.saveIssueSlip(this.selectedPlanningRow.id, payload).subscribe({
      next: () => {
        this.isSavingIssueSlip = false;
        this.utilityService.showSuccess(this.t('success.issueSlipSaved', 'Issue slip saved successfully.'));
      },
      error: () => {
        this.isSavingIssueSlip = false;
      }
    });
  }

  printIssueSlip(): void {
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) {
      this.utilityService.showWarn(this.t('errorMessages.popupBlocked', 'Popup blocked. Please allow popups to print.'));
      return;
    }

    printWindow.document.write(this.buildIssueSlipPrintHtml());
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  }

  saveIssueSlipAsPdf(): void {
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    pdf.setFontSize(14);
    pdf.text(this.t('label.issueSlip', 'Issue Slip'), 40, 40);

    autoTable(pdf, {
      startY: 60,
      head: [[
        this.t('label.item', 'Item'),
        this.t('label.requiredUom', 'Required UOM'),
        this.t('label.requiredQty', 'Required Qty'),
        this.t('label.stockedUom', 'Stocked UOM'),
        this.t('label.stockedQty', 'Stocked Qty')
      ]],
      body: this.uniquePackingMaterials.map((row) => [
        row.itemNameCode,
        row.requiredUom,
        row.requiredQty,
        row.stockedUom,
        row.stockedQty
      ])
    });

    const fileSuffix = this.selectedPlanningRow?.id || 'issue-slip';
    pdf.save(`issue-slip-${fileSuffix}.pdf`);
  }

  private buildUniquePackingMaterials(): UniquePackingMaterial[] {
    const uniqueMap = new Map<string, UniquePackingMaterial>();
    const articles = this.selectedPlanningRow?.bookingRequest?.articles || [];

    articles.forEach((article) => {
      const packingMaterials = article?.article?.packingMaterials || [];
      packingMaterials.forEach((material) => {
        const itemNameCode = material?.item?.nameCode || '-';
        const requiredUom = material?.requiredUom || '-';
        const stockedUom = material?.stockedUom || '-';
        const key = `${itemNameCode}__${requiredUom}__${stockedUom}`;
        const requiredQty = Number(material?.requiredQty || 0);
        const stockedQty = Number(material?.stockedQty || 0);
        const existing = uniqueMap.get(key);

        if (existing) {
          existing.requiredQty += requiredQty;
          existing.stockedQty += stockedQty;
          return;
        }

        uniqueMap.set(key, { itemNameCode, requiredUom, stockedUom, requiredQty, stockedQty });
      });
    });

    return Array.from(uniqueMap.values());
  }

  private buildIssueSlipPrintHtml(): string {
    const generatedAt = new Date().toLocaleString();
    const rows = this.uniquePackingMaterials.map((row) => `
      <tr>
        <td>${this.escapeHtml(row.itemNameCode)}</td>
        <td>${this.escapeHtml(row.requiredUom)}</td>
        <td>${row.requiredQty}</td>
        <td>${this.escapeHtml(row.stockedUom)}</td>
        <td>${row.stockedQty}</td>
      </tr>
    `).join('');

    return `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${this.t('label.issueSlip', 'Issue Slip')}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h2 { margin: 0 0 8px 0; }
            .meta { margin-bottom: 12px; color: #334155; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
            th { background: #f1f5f9; }
          </style>
        </head>
        <body>
          <h2>${this.t('label.issueSlip', 'Issue Slip')}</h2>
          <div class="meta">${this.t('label.generatedAt', 'Generated At')}: ${generatedAt}</div>
          <table>
            <thead>
              <tr>
                <th>${this.t('label.item', 'Item')}</th>
                <th>${this.t('label.requiredUom', 'Required UOM')}</th>
                <th>${this.t('label.requiredQty', 'Required Qty')}</th>
                <th>${this.t('label.stockedUom', 'Stocked UOM')}</th>
                <th>${this.t('label.stockedQty', 'Stocked Qty')}</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </body>
      </html>
    `;
  }

  private escapeHtml(value: string): string {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }
}
