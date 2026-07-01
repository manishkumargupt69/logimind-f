import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ElementRef,
  ViewChild,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { PrintPreviewService, PrintConfig } from '@/shared/services/print-preview.service';

/**
 * Self-contained Print Preview modal.
 *
 * Hand it a `PrintConfig` + the selected `row` object, open it, and the
 * component handles everything: ID resolution, API fetch, loading state,
 * iframe preview, Print dialog, and file Download.
 *
 * ── Minimal usage (inside any component) ────────────────────────────────────
 *
 * ```ts
 * // component.ts
 * showPreview = false;
 * printConfig: PrintConfig = {
 *   endPoint: apiEndPoint.jobSheet.print,
 *   print: true,
 *   download: true,
 * };
 * ```
 *
 * ```html
 * <!-- component.html -->
 * <button (click)="showPreview = true">Preview</button>
 *
 * <app-print-preview-modal
 *   [(visible)]="showPreview"
 *   [config]="printConfig"
 *   [row]="selectedRow">
 * </app-print-preview-modal>
 * ```
 *
 * ── With idResolver ──────────────────────────────────────────────────────────
 *
 * ```ts
 * printConfig: PrintConfig = {
 *   endPoint: apiEndPoint.jobSheet.print,
 *   print: true,
 *   download: false,
 *   idResolver: async (row) => row.jobSheetNo,
 * };
 * ```
 *
 * ── Without a row (full URL already in endPoint) ─────────────────────────────
 *
 * ```ts
 * printConfig: PrintConfig = {
 *   endPoint: apiEndPoint.report.monthly,  // already the full URL
 *   print: true,
 *   appendId: false,                       // skip appending any ID
 * };
 * ```
 */
@Component({
  selector: 'app-print-preview-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    DialogModule,
    ButtonModule,
    TooltipModule,
    ProgressSpinnerModule,
  ],
  template: `
    <p-dialog
      [header]="config?.dialogHeader ?? 'Print Preview'"
      [(visible)]="visible"
      (visibleChange)="onDialogVisibleChange($event)"
      [modal]="true"
      [maximizable]="true"
      [resizable]="true"
      [style]="{ width: '900px', maxWidth: '98vw' }"
      [contentStyle]="{ padding: '0', overflow: 'hidden' }"
      styleClass="print-preview-dialog"
      [draggable]="true"
    >
      <!-- ── Body ── -->
      <div class="print-preview-body">

        <!-- Loading -->
        <div *ngIf="loading" class="print-preview-loader">
          <p-progressSpinner
            styleClass="print-preview-spinner"
            strokeWidth="4"
            animationDuration=".8s"
          ></p-progressSpinner>
          <span class="print-preview-loader-text">Loading preview…</span>
        </div>

        <!-- Preview iframe -->
        <iframe
          *ngIf="!loading && htmlContent"
          #previewFrame
          class="print-preview-iframe"
          sandbox="allow-same-origin allow-scripts"
          title="Document preview"
        ></iframe>

        <!-- Empty / error state -->
        <div *ngIf="!loading && !htmlContent" class="print-preview-empty">
          <i class="pi pi-file-excel print-preview-empty-icon"></i>
          <p>No preview available.</p>
        </div>

      </div>

      <!-- ── Footer ── -->
      <ng-template pTemplate="footer">
        <div class="print-preview-footer">

          <button
            *ngIf="config?.print"
            pButton
            type="button"
            icon="pi pi-print"
            label="Print"
            class="p-button-sm p-button-primary print-preview-btn"
            pTooltip="Send to printer"
            tooltipPosition="top"
            [disabled]="loading || !htmlContent"
            (click)="doPrint()"
          ></button>

          <button
            *ngIf="config?.download"
            pButton
            type="button"
            icon="pi pi-download"
            label="Download"
            class="p-button-sm p-button-outlined print-preview-btn"
            pTooltip="Download as HTML file"
            tooltipPosition="top"
            [disabled]="loading || !htmlContent"
            (click)="doDownload()"
          ></button>

          <button
            pButton
            type="button"
            icon="pi pi-times"
            label="Close"
            class="p-button-sm p-button-text print-preview-btn"
            (click)="close()"
          ></button>

        </div>
      </ng-template>
    </p-dialog>
  `,
  styles: [`
    :host ::ng-deep .print-preview-dialog .p-dialog-content {
      padding: 0 !important;
      overflow: hidden !important;
      height: 70vh;
    }

    :host ::ng-deep .print-preview-dialog .p-dialog-header {
      padding: 0.85rem 1.25rem;
      border-bottom: 1px solid var(--surface-border, #e2e8f0);
    }

    .print-preview-body {
      display: flex;
      flex-direction: column;
      height: 70vh;
      background: #f8fafc;
      overflow: hidden;
    }

    /* Loading */
    .print-preview-loader {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      height: 100%;
    }

    :host ::ng-deep .print-preview-spinner {
      width: 48px !important;
      height: 48px !important;
    }

    .print-preview-loader-text {
      font-size: 0.9rem;
      color: #64748b;
    }

    /* iframe */
    .print-preview-iframe {
      flex: 1 1 auto;
      width: 100%;
      height: 100%;
      border: none;
      background: #fff;
    }

    /* Empty */
    .print-preview-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      height: 100%;
      color: #94a3b8;
    }

    .print-preview-empty-icon {
      font-size: 3rem;
      opacity: 0.4;
    }

    /* Footer */
    .print-preview-footer {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 0;
    }
  `],
})
export class PrintPreviewModalComponent implements OnChanges {
  private printService = inject(PrintPreviewService);
  private cdr = inject(ChangeDetectorRef);

  // ── Inputs ───────────────────────────────────────────────────────────────

  /**
   * Full print configuration: endpoint, idResolver, which buttons to show, etc.
   * When this or `row` changes while the dialog is open the preview is refreshed.
   */
  @Input() config?: PrintConfig;

  /**
   * The selected data row. The component will derive the ID from
   * `config.idResolver(row)` → falls back to `row?.id`.
   * Pass `null` when the endpoint already includes the full path
   * and `config.appendId` is false.
   */
  @Input() row?: any;

  /** Controls dialog open/close (two-way bindable with `[(visible)]`). */
  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();

  // ── Internal state ───────────────────────────────────────────────────────

  loading = false;
  htmlContent = '';

  @ViewChild('previewFrame') private previewFrame?: ElementRef<HTMLIFrameElement>;

  // ── Lifecycle ────────────────────────────────────────────────────────────

  ngOnChanges(changes: SimpleChanges): void {
    const visibleOpened =
      changes['visible'] &&
      changes['visible'].currentValue === true &&
      changes['visible'].previousValue !== true;

    const configChanged = changes['config'] && !changes['config'].firstChange;
    const rowChanged    = changes['row']    && !changes['row'].firstChange;

    // Fetch whenever the dialog is newly opened OR config/row updates while open
    if (visibleOpened || ((configChanged || rowChanged) && this.visible)) {
      this.fetchPreview();
    }
  }

  // ── Public helpers (can be called imperatively if needed) ─────────────────

  doPrint(): void {
    if (this.htmlContent) {
      this.printService.printHtml(this.htmlContent);
    }
  }

  doDownload(): void {
    if (this.htmlContent) {
      this.printService.downloadHtml(this.htmlContent);
    }
  }

  close(): void {
    this.visible = false;
    this.visibleChange.emit(false);
  }

  onDialogVisibleChange(isOpen: boolean): void {
    this.visible = isOpen;
    this.visibleChange.emit(isOpen);
    // Clean up state when dialog is dismissed via the X button
    if (!isOpen) {
      this.htmlContent = '';
      this.loading = false;
    }
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private async fetchPreview(): Promise<void> {
    if (!this.config) return;

    this.loading = true;
    this.htmlContent = '';
    this.cdr.markForCheck();

    const endpoint = await this.resolveEndpoint();
    const html = await this.printService.fetchHtml(endpoint, this.config.payload);

    this.loading = false;
    this.htmlContent = html ?? '';
    this.cdr.markForCheck();

    // Write into the iframe on the next tick (DOM must render the <iframe> first)
    if (this.htmlContent) {
      setTimeout(() => this.writeToIframe(), 0);
    }
  }

  private async resolveEndpoint(): Promise<string> {
    const cfg = this.config!;

    // If caller explicitly said not to append an ID, use the endPoint as-is
    if (cfg.appendId === false) {
      return cfg.endPoint;
    }

    const row = this.row;
    if (!row) return cfg.endPoint;

    const resolvedId = cfg.idResolver
      ? await Promise.resolve(cfg.idResolver(row))
      : (Array.isArray(row) ? row[0]?.id : row?.id);

    return resolvedId != null
      ? `${cfg.endPoint}/${resolvedId}`
      : cfg.endPoint;
  }

  private writeToIframe(): void {
    const iframe = this.previewFrame?.nativeElement;
    if (!iframe) return;
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(this.htmlContent);
    doc.close();
    this.cdr.markForCheck();
  }
}
