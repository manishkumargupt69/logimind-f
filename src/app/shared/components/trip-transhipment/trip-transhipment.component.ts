import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { CheckboxModule } from 'primeng/checkbox';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { VEHICLE_ENDPOINTS, DRIVER_MASTER_ENDPOINTS, QUICK_CODE_ENDPOINTS, CITY_ENDPOINTS } from '@/apiEndPoint';
import { TripTranshipmentService } from './trip-transhipment.service';

@Component({
  selector: 'app-trip-transhipment',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    DialogModule,
    ButtonModule,
    DatePickerModule,
    InputTextModule,
    CheckboxModule,
    SortableFilterTableComponent,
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
  
  balanceGhus: any[] = [];
  shiftedGhus: any[] = [];
  selectedBalanceGhus: any[] = [];
  selectedShiftedGhus: any[] = [];
  toLocation: string | null = null;

  tableColumns: SortableFilterColumn[] = [
    { key: 'select', header: '', sortable: false, filterable: false, minWidth: '40px', type: 'checkbox', showHeaderCheckbox: true, align: 'center' },
    { key: 'ghuSl', header: 'GHU SL', sortable: true, filterable: true, minWidth: '100px' },
    { key: 'ghuName', header: 'Name', sortable: true, filterable: true, minWidth: '150px' },
    { key: 'cnNumber', header: 'CN Number', sortable: true, filterable: true, minWidth: '120px' }
  ];

  balanceHeaderChecked = false;
  shiftedHeaderChecked = false;
  
  cityEndpoint = CITY_ENDPOINTS.GET_ALL;
  vehicleEndpoint = VEHICLE_ENDPOINTS.GET_ALL;
  driverEndpoint = DRIVER_MASTER_ENDPOINTS.GET_ALL;
  reasonEndpoint = QUICK_CODE_ENDPOINTS.GET_ALL;

  cityPayload = {
    filters: {},
    select: { id: 1, name: 1 },
    sortBy: 'name',
    sortOrder: 'asc'
  };

  vehiclePayload = {
    filters: {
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
      fromCityId: [null, Validators.required],
      toCityId: [null, Validators.required],
      km: [null, [Validators.required, Validators.min(0)]],
      vehicleId: [null, Validators.required],
      driverId: [null, Validators.required],
      reason: [null, Validators.required],
      transhipmentDateTime: [new Date(), [Validators.required, this.futureDateValidator()]],
      remarks: [null]
    });
  }

  futureDateValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const selectedTime = new Date(control.value).getTime();
      const now = new Date().getTime();
      // Add a 1 minute buffer (60000ms) since the UI doesn't allow selecting seconds
      return selectedTime > now + 60000 ? { futureDate: true } : null;
    };
  }

  t(key: string, fallback: string): string {
    return this.translationService.translate(key, fallback);
  }

  open(tripId: string, tripNumber?: string, balanceGhus?: any[], toLocation?: string, toCityId?: string, currentTravelledDistance?: number) {
    this.tripId = tripId;
    this.tripNumber = tripNumber || null;
    this.balanceGhus = balanceGhus ? [...balanceGhus] : [];
    this.shiftedGhus = [];
    this.selectedBalanceGhus = [];
    this.selectedShiftedGhus = [];
    this.toLocation = toLocation || null;
    this.selectedDriverData = null;
    
    this.updateMaxDate();
    
    const now = new Date();
    now.setSeconds(0, 0);

    const kmValue = currentTravelledDistance !== undefined && currentTravelledDistance !== null
      ? Number((currentTravelledDistance / 1000).toFixed(2))
      : null;

    this.form.reset({
      fromCityId: null,
      toCityId: toCityId || null,
      km: kmValue,
      vehicleId: null,
      driverId: null,
      reason: null,
      transhipmentDateTime: now,
      remarks: null
    });
    
    this.initForm();
  }

  close() {
    this.visible = false;
  }

  initForm() {
    this.visible = true;
  }

  updateMaxDate() {
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    this.maxDate = endOfDay;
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

  moveToShifted() {
    if (!this.selectedBalanceGhus.length) return;
    this.shiftedGhus = [...this.shiftedGhus, ...this.selectedBalanceGhus];
    this.balanceGhus = this.balanceGhus.filter(g => !this.selectedBalanceGhus.includes(g));
    this.selectedBalanceGhus = [];
    this.updateHeaderCheckboxes();
  }

  moveToBalance() {
    if (!this.selectedShiftedGhus.length) return;
    this.balanceGhus = [...this.balanceGhus, ...this.selectedShiftedGhus];
    this.shiftedGhus = this.shiftedGhus.filter(g => !this.selectedShiftedGhus.includes(g));
    this.selectedShiftedGhus = [];
    this.updateHeaderCheckboxes();
  }

  moveAllToShifted() {
    if (!this.balanceGhus.length) return;
    this.shiftedGhus = [...this.shiftedGhus, ...this.balanceGhus];
    this.balanceGhus = [];
    this.selectedBalanceGhus = [];
    this.updateHeaderCheckboxes();
  }

  moveAllToBalance() {
    if (!this.shiftedGhus.length) return;
    this.balanceGhus = [...this.balanceGhus, ...this.shiftedGhus];
    this.shiftedGhus = [];
    this.selectedShiftedGhus = [];
    this.updateHeaderCheckboxes();
  }

  updateHeaderCheckboxes() {
    this.balanceHeaderChecked = this.selectedBalanceGhus.length === this.balanceGhus.length && this.balanceGhus.length > 0;
    this.shiftedHeaderChecked = this.selectedShiftedGhus.length === this.shiftedGhus.length && this.shiftedGhus.length > 0;
  }

  toggleAllBalance(checked: boolean) {
    this.balanceHeaderChecked = checked;
    if (checked) {
      this.selectedBalanceGhus = [...this.balanceGhus];
    } else {
      this.selectedBalanceGhus = [];
    }
  }

  toggleAllShifted(checked: boolean) {
    this.shiftedHeaderChecked = checked;
    if (checked) {
      this.selectedShiftedGhus = [...this.shiftedGhus];
    } else {
      this.selectedShiftedGhus = [];
    }
  }

  toggleBalanceRow(row: any) {
    if (!row || !row.ghuSl) return;
    const idx = this.selectedBalanceGhus.findIndex(g => g && g.ghuSl === row.ghuSl);
    if (idx >= 0) {
      this.selectedBalanceGhus = this.selectedBalanceGhus.filter(g => g && g.ghuSl !== row.ghuSl);
    } else {
      this.selectedBalanceGhus = [...this.selectedBalanceGhus, row];
    }
    this.updateHeaderCheckboxes();
  }

  isBalanceSelected(row: any) {
    if (!row || !row.ghuSl) return false;
    return this.selectedBalanceGhus.some(g => g && g.ghuSl === row.ghuSl);
  }

  toggleShiftedRow(row: any) {
    if (!row || !row.ghuSl) return;
    const idx = this.selectedShiftedGhus.findIndex(g => g && g.ghuSl === row.ghuSl);
    if (idx >= 0) {
      this.selectedShiftedGhus = this.selectedShiftedGhus.filter(g => g && g.ghuSl !== row.ghuSl);
    } else {
      this.selectedShiftedGhus = [...this.selectedShiftedGhus, row];
    }
    this.updateHeaderCheckboxes();
  }

  isShiftedSelected(row: any) {
    if (!row || !row.ghuSl) return false;
    return this.selectedShiftedGhus.some(g => g && g.ghuSl === row.ghuSl);
  }

  onSubmit() {
    this.form.get('transhipmentDateTime')?.updateValueAndValidity();
    
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (!this.tripId) {
      this.utilityService.showError(this.t('errorMessages.tripIdMissing', 'Trip ID is missing.'));
      return;
    }

    const formValue = this.form.getRawValue();
    const payload = {
      tripId: this.tripId,
      fromCityId: formValue.fromCityId,
      toCityId: formValue.toCityId,
      km: formValue.km,
      vehicleId: formValue.vehicleId,
      driverId: formValue.driverId,
      reason: formValue.reason,
      transhipmentDateTime: formValue.transhipmentDateTime,
      remarks: formValue.remarks,
      shiftedGhus: this.shiftedGhus.map(g => ({
        cnNumber: g.cnNumber,
        ghuSl: g.ghuSl,
        ghuName: g.ghuName
      }))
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
