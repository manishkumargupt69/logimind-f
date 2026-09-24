import {
  Component, EventEmitter, Output, ChangeDetectionStrategy,
  ChangeDetectorRef, inject, signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { ExternalJobSheetService } from '../external-job-sheet.service';
import type { ExternalJobSheetPayload } from '../external-js.interfaces';
import { forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

export type ProcessingStage = 'idle' | 'parsing' | 'resolving' | 'done' | 'error';

@Component({
  selector: 'app-ext-js-pdf-upload-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, primeNgModules],
  templateUrl: './pdf-upload-modal.component.html',
})
export class ExtJsPdfUploadModalComponent {
  private cdr    = inject(ChangeDetectorRef);
  private service = inject(ExternalJobSheetService);
  private utility = inject(UtilityService);
  private ts     = inject(TranslationService);
  readonly t     = this.ts.translate.bind(this.ts);

  /** Emits the fully resolved prefill payload so the parent can open the form */
  @Output() prefillReady = new EventEmitter<ExternalJobSheetPayload>();
  /** Emits when user closes/cancels the modal */
  @Output() closed       = new EventEmitter<void>();

  visible       = false;
  selectedFile: File | null = null;

  readonly stage     = signal<ProcessingStage>('idle');
  readonly stageMsg  = signal<string>('');
  readonly errorMsg  = signal<string>('');

  // ── Public API (called by parent) ─────────────────────────────────────────
  open(): void {
    this.selectedFile = null;
    this.stage.set('idle');
    this.stageMsg.set('');
    this.errorMsg.set('');
    this.visible = true;
    this.cdr.markForCheck();
  }

  close(): void {
    this.visible = false;
    this.cdr.markForCheck();
    this.closed.emit();
  }

  // ── File Selection ────────────────────────────────────────────────────────
  onFileSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file  = input?.files?.[0] ?? null;
    if (file && file.type !== 'application/pdf') {
      this.utility.showWarn(this.t('errorMessages.pdfOnly', 'Please select a valid PDF file.'));
      return;
    }
    this.selectedFile = file;
    this.errorMsg.set('');
    this.cdr.markForCheck();
  }

  // ── Upload & Process ──────────────────────────────────────────────────────
  processUpload(): void {
    if (!this.selectedFile) {
      this.utility.showWarn(this.t('errorMessages.noFileSelected', 'Please select a PDF file first.'));
      return;
    }

    const formData = new FormData();
    formData.append('file', this.selectedFile);

    // Stage 1: Parse PDF
    this.stage.set('parsing');
    this.stageMsg.set(this.t('info.parsePdf', 'Extracting data from PDF…'));
    this.cdr.markForCheck();

    this.service.parsePdf(formData).pipe(
      switchMap((res: any) => {
        const extracted: ExternalJobSheetPayload = res?.data ?? res ?? {};

        // Stage 2: Resolve IDs from extracted text
        this.stage.set('resolving');
        this.stageMsg.set(this.t('info.resolveIds', 'Looking up vendor, vehicle and service type…'));
        this.cdr.markForCheck();

        const vendorQuery    = (extracted.vendor_name || (extracted as any).vandor_name || extracted.vendor_gstin || (extracted as any).vandor_gstin || '').trim();
        const vehicleRegNo   = extracted.vehicle_registration_no?.trim() || '';
        const serviceTypeStr = extracted.serviceType?.trim() || '';

        const vendor$ = vendorQuery
          ? this.service.searchVendor(vendorQuery).pipe(catchError(() => of(null)))
          : of(null);

        const vehicle$  = vehicleRegNo
          ? this.service.searchVehicleByRegNo(vehicleRegNo).pipe(catchError(() => of(null)))
          : of(null);

        const svcType$  = serviceTypeStr
          ? this.service.searchServiceTypeByValue(serviceTypeStr).pipe(catchError(() => of(null)))
          : of(null);

        return forkJoin({ vendor: vendor$, vehicle: vehicle$, svcType: svcType$ }).pipe(
          map(({ vendor, vehicle, svcType }) => {
            const vendorRecord    = vendor?.data?.data?.[0] ?? null;
            const vehicleRecord   = vehicle?.data?.data?.[0] ?? null;
            const svcTypeRecord   = svcType?.data?.data?.[0]  ?? null;

            const vName    = vendorRecord?.nameCode || extracted.vendor_name || (extracted as any).vandor_name || '';
            const vAddress = vendorRecord?.address  || extracted.vendor_address || (extracted as any).vandor_address || '';
            const vPhone   = vendorRecord?.phone    || extracted.vendor_phone   || (extracted as any).vandor_phone   || '';
            const vEmail   = vendorRecord?.email    || extracted.vendor_email   || (extracted as any).vandor_email   || '';
            const vGstin   = vendorRecord?.gstin    || extracted.vendor_gstin   || (extracted as any).vandor_gstin   || '';
            const vState   = vendorRecord?.state    || extracted.vendor_state   || (extracted as any).vandor_state   || '';

            return {
              ...extracted,
              vendorId:       vendorRecord?.id ?? extracted.vendorId ?? null,
              vendor_name:    vName,
              vandor_name:    vName,
              vendor_address: vAddress,
              vandor_address: vAddress,
              vendor_phone:   vPhone,
              vandor_phone:   vPhone,
              vendor_email:   vEmail,
              vandor_email:   vEmail,
              vendor_gstin:   vGstin,
              vandor_gstin:   vGstin,
              vendor_state:   vState,
              vandor_state:   vState,
              vehicleId:      vehicleRecord?.id ?? extracted.vehicleId ?? null,
              serviceTypeId:  svcTypeRecord?.id ?? extracted.serviceTypeId ?? null,
            } as ExternalJobSheetPayload;
          })
        );
      }),
      catchError((err) => {
        console.error('[PDF Upload] Error', err);
        this.stage.set('error');
        this.errorMsg.set(this.t('errorMessages.pdfParseFailed', 'Failed to parse PDF. Please try again or fill the form manually.'));
        this.cdr.markForCheck();
        throw err;
      })
    ).subscribe({
      next: (payload) => {
        this.stage.set('done');
        this.stageMsg.set(this.t('info.pdfProcessed', 'Data extracted successfully! Opening form…'));
        this.cdr.markForCheck();

        setTimeout(() => {
          this.visible = false;
          this.cdr.markForCheck();
          this.prefillReady.emit(payload);
        }, 900);
      },
      error: () => { /* handled above */ }
    });
  }

  // ── Getters ───────────────────────────────────────────────────────────────
  get isProcessing(): boolean {
    const s = this.stage();
    return s === 'parsing' || s === 'resolving';
  }

  get stageIcon(): string {
    switch (this.stage()) {
      case 'parsing':   return 'pi pi-spin pi-spinner';
      case 'resolving': return 'pi pi-spin pi-spinner';
      case 'done':      return 'pi pi-check-circle text-green-500';
      case 'error':     return 'pi pi-times-circle text-red-500';
      default:          return 'pi pi-cloud-upload';
    }
  }
}
