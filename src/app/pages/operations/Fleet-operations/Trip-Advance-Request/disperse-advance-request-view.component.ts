import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';

import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { TripAdvanceRequestService } from './trip-advance-request.service';

@Component({
  selector: 'app-disburse-advance-request-view',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    TextareaModule
  ],
  templateUrl: './disburse-advance-request-view.component.html'
})
export class DisburseAdvanceRequestViewComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private utilityService = inject(UtilityService);
  private tripAdvanceRequestService = inject(TripAdvanceRequestService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  recordId: string | null = null;
  viewForm!: FormGroup;
  isSubmitting = false;

  ngOnInit(): void {
    this.initForm();
    const state = window.history.state;
    if (state?.row?.id) {
      this.recordId = state.row.id;
      this.loadDetail(this.recordId!);
    } else {
      this.onCancel();
    }
  }

  private initForm(): void {
    this.viewForm = this.fb.group({
      advanceRequestNo: [''],
      vehicleNumber: [''],
      tripNumber: [''],
      driverName: [''],
      advanceAmount: [null],
      advancePurpose: [''],
      status: [''],
      remarks: ['']
    });
    // Strictly read-only form
    this.viewForm.disable();
  }

  private loadDetail(id: string): void {
    const payload = {
      include: {
        vehicle: true,
        advancePurpose: true,
        advanceType: true,
        hsdSource: true,
        fuelVendor: true
      }
    };
    this.tripAdvanceRequestService.detailTripAdvance(id, payload).subscribe({
      next: (res: any) => {
        const data = res?.data?.data || res?.data || {};
        this.viewForm.patchValue({
          advanceRequestNo: data.advanceRequestNo || '',
          vehicleNumber: data.vehicleNumber || data.vehicle?.vehicleNumber || '',
          tripNumber: data.tripNumber || '',
          driverName: data.driverName || '',
          advanceAmount: data.advanceAmount || null,
          advancePurpose: data.advancePurpose?.subAdvType || data.advancePurpose?.name || data.advancePurpose?.codeValue || data.advancePurposeId || '',
          status: data.status || '',
          remarks: data.remarks || ''
        }, { emitEvent: false });
      }
    });
  }

  updateStatus(status: string): void {
    if (!this.recordId) return;
    this.isSubmitting = true;
    
    this.tripAdvanceRequestService.updateAdvanceRequestStatus({ ids: [this.recordId], status }).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.statusUpdated', 'Status updated successfully.'));
        this.isSubmitting = false;
        this.onCancel();
      },
      error: () => {
        this.utilityService.showError(this.t('errorMessages.failedToUpdateStatus', 'Failed to update status.'));
        this.isSubmitting = false;
      }
    });
  }

  processDisbursement(type: string): void {
    if (!this.recordId) return;
    this.isSubmitting = true;

    this.tripAdvanceRequestService.processDisbursement({ id: this.recordId, type }).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.disbursementProcessed', 'Disbursement processed successfully.'));
        this.isSubmitting = false;
        this.onCancel();
      },
      error: () => {
        this.utilityService.showError(this.t('errorMessages.failedToProcessDisbursement', 'Failed to process disbursement.'));
        this.isSubmitting = false;
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/operations/fleet-operations/trip-advance-request/disburse-advance-request']);
  }
}
