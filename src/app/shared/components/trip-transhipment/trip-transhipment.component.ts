import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { VEHICLE_ENDPOINTS, DRIVER_MASTER_ENDPOINTS, QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';
import { TripTranshipmentService } from './trip-transhipment.service';

@Component({
  selector: 'app-trip-transhipment',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DialogModule,
    ButtonModule,
    DatePickerModule,
    InputTextModule,
    LazyDropdownComponent
  ],
  templateUrl: './trip-transhipment.component.html',
  styleUrl: './trip-transhipment.component.scss'
})
export class TripTranshipmentComponent {
  private fb = inject(FormBuilder);
  private translationService = inject(TranslationService);
  private utilityService = inject(UtilityService);
  private transhipmentService = inject(TripTranshipmentService);

  @Input() tripId: string | null = null;
  tripNumber: string | null = null;
  @Output() onTranshipmentComplete = new EventEmitter<any>();

  visible: boolean = false;
  loading: boolean = false;
  form: FormGroup;
  maxDate: Date = new Date();
  
  vehicleEndpoint = VEHICLE_ENDPOINTS.GET_ALL;
  driverEndpoint = DRIVER_MASTER_ENDPOINTS.GET_ALL;
  reasonEndpoint = QUICK_CODE_ENDPOINTS.GET_ALL;

  vehiclePayload = {
    filters: {
      ownershipType: 'Own',
      vehicleStatus:{codeValue: { in: ['DNA', 'Available'] }}
    },
    select:{
      id: 1,
      vehicleNumber: 1,
      driverId: 1,
      driverName: 1,
      ownershipType: 1
    },
    sortBy: 'vehicleNumber',
    sortOrder: 'asc'
  };

  driverPayload = {
    filters: {},
    sortBy: 'name',
    sortOrder: 'asc'
  };

  reasonPayload = {
    filters: {
      codeType: 'transhipmentReason'
    },
    sortBy: 'codeValue',
    sortOrder: 'asc'
  };

  selectedDriverData: any = null;

  constructor() {
    this.form = this.fb.group({
      vehicleId: [null, Validators.required],
      driverId: [null, Validators.required],
      reason: [null, Validators.required],
      transhipmentDateTime: [new Date(), Validators.required],
      remarks: [null]
    });
  }

  t(key: string, fallback: string): string {
    return this.translationService.translate(key, fallback);
  }

  open(tripId: string, tripNumber?: string) {
    this.tripId = tripId;
    this.tripNumber = tripNumber || null;
    this.form.reset({
      transhipmentDateTime: new Date()
    });
    this.selectedDriverData = null;
    this.updateMaxDate();
    this.visible = true;
  }

  close() {
    this.visible = false;
  }

  updateMaxDate() {
    this.maxDate = new Date();
  }

  onVehicleSelect(vehicleData: any) {
    if (vehicleData && vehicleData.driverId) {
      // Assuming vehicleData returns driver object or ID. 
      // If driver details are populated on vehicle:
      this.selectedDriverData = vehicleData.driverDetails || { id: vehicleData.driverId, name: vehicleData.driverName };
      this.form.patchValue({ driverId: vehicleData.driverId });
    } else {
      this.selectedDriverData = null;
      this.form.patchValue({ driverId: null });
    }
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (!this.tripId) {
      this.utilityService.showError(this.t('errorMessages.tripIdMissing', 'Trip ID is missing.'));
      return;
    }

    const formValue = this.form.value;
    const payload = {
      tripId: this.tripId,
      vehicleId: formValue.vehicleId,
      driverId: formValue.driverId,
      reason: formValue.reason,
      transhipmentDateTime: formValue.transhipmentDateTime,
      remarks: formValue.remarks
    };

    this.loading = true;
    this.transhipmentService.submitTranshipment(payload).subscribe({
      next: (res: any) => {
        this.loading = false;
        this.utilityService.showSuccess(this.t('successMessages.transhipmentSuccess', 'Trip transhipment submitted successfully.'));
        this.onTranshipmentComplete.emit(res);
        this.close();
      },
      error: (err) => {
        this.loading = false;
        this.utilityService.showError(this.t('errorMessages.transhipmentError', 'Error submitting trip transhipment.'));
      }
    });
  }
}
