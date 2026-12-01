import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DatePickerModule } from 'primeng/datepicker';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';

import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { AdvanceVehicleHireService, AdvanceVehicleHireModel, AdditionalChargeItem } from '../advance-vehicle-hire.service';

@Component({
  selector: 'app-advance-vehicle-hire-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    InputNumberModule,
    DatePickerModule,
    TextareaModule,
    ButtonModule,
    TooltipModule,
    LazyDropdownComponent
  ],
  templateUrl: './advance-vehicle-hire-form.component.html',
  styleUrl: './advance-vehicle-hire-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class AdvanceVehicleHireFormComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);
  readonly service = inject(AdvanceVehicleHireService);
  private utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private destroy$ = new Subject<void>();

  form!: FormGroup;
  isEditMode = false;
  isViewMode = false;
  isSubmitting = false;
  recordId: string | null = null;
  returnUrl: string = '/operations/fleet-operations/advance-vehicle-hire';

  // Selected Option caches for Lazy Dropdowns
  selectedVendorOption: any = null;
  selectedVendorTypeOption: any = null;
  selectedTripOption: any = null;
  selectedAccountLedgerOption: any = null;
  selectedTypeOption: any = null;

  // Cached summary values for Additional Charges
  totalAddition = 0;
  totalDeduction = 0;
  netCharges = 0;

  // Payloads for lazy dropdowns
  readonly vendorPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    limit: 100,
    select: {
      id: true,
      nameCode: true,
      code: true
    }
  };
  readonly vendorTypePayload = { filters: { codeType: { equals: 'VendorType' } }, sortBy: 'codeValue', sortOrder: 'asc' };
  tripPayload: any = { sortBy: 'createdAt', sortOrder: 'desc', limit: 50 };
  readonly accountLedgerPayload = { sortBy: 'accountLedgerName', sortOrder: 'asc', limit: 100, select: { id: true, accountLedgerName: true } };
  readonly advanceTypePayload = { filters: { codeType: { equals: 'AdvanceType' } }, sortBy: 'codeValue', sortOrder: 'asc' };
  readonly chargeTypePayload = { filters: { codeType: { equals: 'ChargeType' } }, sortBy: 'codeValue', sortOrder: 'asc' };
  readonly additionPayload = { filters: { codeType: { equals: 'AdditionCharges' } }, sortBy: 'codeValue', sortOrder: 'asc' };
  readonly deductionPayload = { filters: { codeType: { equals: 'DeductionCharges' } }, sortBy: 'codeValue', sortOrder: 'asc' };

  vendorTransform = (res: any): any[] => {
    const items = res?.data?.data || res?.data || res || [];
    if (!Array.isArray(items)) return [];
    return items.map((item: any) => ({
      ...item,
      nameCode: item.nameCode || item.vendorName || item.name || item.code || item.id,
      code: item.code || item.vendorCode || ''
    }));
  };

  get chargesArray(): FormArray {
    return this.form.get('additionalCharges') as FormArray;
  }

  ngOnInit(): void {
    this.initForm();
    this.resolveRouteParams();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.form = this.fb.group({
      id: [null],
      voucherNo: [{ value: 'System Generated', disabled: true }],
      voucherDate: [new Date(), Validators.required],
      vendorId: [null, Validators.required],
      vendorCode: [{ value: '', disabled: true }],
      vendorTypeId: [null],
      tripId: [null],
      tripDate: [new Date()],
      remarks: [''],

      totalAdvance: [10000, [Validators.min(0)]],
      tdsPercent: [0, [Validators.min(0), Validators.max(100)]],
      totalTdsAmount: [{ value: 0, disabled: true }],
      advanceTdsAmount: [0, [Validators.min(0)]],
      balanceTdsAmount: [{ value: 0, disabled: true }],
      paidAdvance: [0, [Validators.min(0)]],
      advanceAmount: [10000, [Validators.required, Validators.min(0)]],
      paymentToId: [null, Validators.required],
      typeId: [null],

      additionalCharges: this.fb.array([]),

      // Payee Details - readonly by default
      panCardForPayee: [{ value: '', disabled: true }],
      beneficiaryName: [{ value: '', disabled: true }],
      bankAccountNo: [{ value: '', disabled: true }],
      bankName: [{ value: '', disabled: true }],
      ifscCode: [{ value: '', disabled: true }],
      dueDate: [{ value: new Date(), disabled: true }],
      payeeAmount: [{ value: 10000, disabled: true }]
    });

    // Watch vendorId changes to dynamically update trip dropdown payload
    this.form.get('vendorId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((vendorId: string | null) => {
        if (!vendorId) {
          this.form.patchValue({
            vendorCode: '',
            tripId: null,
            tripDate: null
          }, { emitEvent: false });
          this.selectedTripOption = null;
        }
        this.updateTripPayload(vendorId);
      });

    // Add initial charge row as shown in the screenshot
    this.addChargeRow();

    this.onAdvanceCalcChange();
  }

  updateTripPayload(vendorId?: string | null): void {
    const payload: any = {
      sortBy: 'createdAt',
      sortOrder: 'desc',
      limit: 50
    };
    if (vendorId) {
      payload.vendorId = vendorId;
      payload.filters = {
        vendorId: { equals: vendorId }
      };
    }
    this.tripPayload = payload;
    this.cdr.markForCheck();
  }

  private resolveRouteParams(): void {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const mode = params['mode'];
      this.isViewMode = mode === 'view';
      this.isEditMode = mode === 'edit';
      this.recordId = params['id'] || null;
      if (params['returnUrl']) {
        this.returnUrl = params['returnUrl'];
      }

      const state = window.history.state;
      if (state && state.row) {
        this.populateForm(state.row);
      } else if (this.recordId) {
        this.service.getAdvanceVehicleHireById(this.recordId)
          .pipe(takeUntil(this.destroy$))
          .subscribe((res: any) => {
            const data = res?.data?.data || null;
            if (data) {
              this.populateForm(data);
            }
          });
      }

      if (this.isViewMode) {
        this.form.disable({ emitEvent: false });
      }
    });
  }

  private populateForm(data: AdvanceVehicleHireModel): void {
    this.form.patchValue({
      id: data.id,
      voucherNo: data.voucherNo || 'VCH-2026-0001',
      voucherDate: data.voucherDate ? new Date(data.voucherDate) : new Date(),
      vendorId: data.vendorId,
      vendorCode: data.vendorCode,
      vendorTypeId: data.vendorTypeId,
      tripId: data.tripId,
      tripDate: data.tripDate ? new Date(data.tripDate) : new Date(),
      remarks: data.remarks || '',

      totalAdvance: data.totalAdvance ?? 0,
      tdsPercent: data.tdsPercent ?? 0,
      totalTdsAmount: data.totalTdsAmount ?? 0,
      advanceTdsAmount: data.advanceTdsAmount ?? 0,
      balanceTdsAmount: data.balanceTdsAmount ?? 0,
      paidAdvance: data.paidAdvance ?? 0,
      advanceAmount: data.advanceAmount ?? 0,
      paymentToId: data.paymentToId,
      typeId: data.typeId,

      panCardForPayee: data.panCardForPayee || '',
      beneficiaryName: data.beneficiaryName || '',
      bankAccountNo: data.bankAccountNo || '',
      bankName: data.bankName || '',
      ifscCode: data.ifscCode || '',
      dueDate: data.dueDate ? new Date(data.dueDate) : new Date(),
      payeeAmount: data.payeeAmount ?? data.advanceAmount ?? 0
    });

    if (data.vendorName || data.vendorId) {
      this.selectedVendorOption = { id: data.vendorId, nameCode: data.vendorName || data.vendorCode };
      this.updateTripPayload(data.vendorId || null);
    }
    if (data.vendorTypeName) {
      this.selectedVendorTypeOption = { id: data.vendorTypeId, codeValue: data.vendorTypeName };
    }
    if (data.tripNumber) {
      this.selectedTripOption = { id: data.tripId, tripNumber: data.tripNumber };
    }
    if (data.paymentToName) {
      this.selectedAccountLedgerOption = { id: data.paymentToId, accountLedgerName: data.paymentToName };
    }
    if (data.typeName) {
      this.selectedTypeOption = { id: data.typeId, codeValue: data.typeName };
    }

    // Populate Additional Charges
    this.chargesArray.clear();
    if (data.additionalCharges && data.additionalCharges.length > 0) {
      data.additionalCharges.forEach(ch => this.addChargeRow(ch));
    } else {
      this.addChargeRow();
    }

    this.calculateChargesTotals();
    this.onAdvanceCalcChange();
    this.cdr.markForCheck();
  }

  addChargeRow(item?: AdditionalChargeItem): void {
    const group = this.fb.group({
      id: [item?.id || null],
      chargeTypeId: [item?.chargeTypeId || null],
      additionId: [item?.additionId || null],
      additionAmount: [item?.additionAmount ?? 0],
      deductionId: [item?.deductionId || null],
      deductionAmount: [item?.deductionAmount ?? 0]
    });

    if (this.isViewMode) {
      group.disable({ emitEvent: false });
    }

    this.chargesArray.push(group);
    this.calculateChargesTotals();
  }

  removeChargeRow(index: number): void {
    this.chargesArray.removeAt(index);
    this.calculateChargesTotals();
  }

  calculateChargesTotals(): void {
    let addSum = 0;
    let dedSum = 0;

    this.chargesArray.controls.forEach(ctrl => {
      const val = ctrl.value;
      addSum += Number(val.additionAmount) || 0;
      dedSum += Number(val.deductionAmount) || 0;
    });

    this.totalAddition = addSum;
    this.totalDeduction = dedSum;
    this.netCharges = addSum - dedSum;
    this.cdr.markForCheck();
  }

  onAdvanceCalcChange(): void {
    const formVal = this.form.getRawValue();
    const totalAdv = Number(formVal.totalAdvance) || 0;
    const tdsPct = Number(formVal.tdsPercent) || 0;
    const advTds = Number(formVal.advanceTdsAmount) || 0;

    const totalTds = (totalAdv * tdsPct) / 100;
    const balTds = Math.max(0, totalTds - advTds);

    this.form.patchValue({
      totalTdsAmount: totalTds,
      balanceTdsAmount: balTds
    }, { emitEvent: false });

    this.cdr.markForCheck();
  }

  onAdvanceAmountChange(val: any): void {
    const num = Number(val) || 0;
    this.form.patchValue({ payeeAmount: num }, { emitEvent: false });
    this.cdr.markForCheck();
  }

  onVendorSelect(vendor: any): void {
    this.selectedVendorOption = vendor || null;
    const vendorId = vendor?.id || this.form.get('vendorId')?.value || null;

    // Reset trip selection if vendor changes
    if (this.form.get('tripId')?.value) {
      this.form.patchValue({ tripId: null, tripDate: null }, { emitEvent: false });
      this.selectedTripOption = null;
    }

    this.updateTripPayload(vendorId);

    if (vendor) {
      this.form.patchValue({
        vendorCode: vendor.code || vendor.vendorCode || vendor.nameCode || '',
        panCardForPayee: vendor.panNo || vendor.panCardNo || 'AABCD1234F',
        beneficiaryName: vendor.beneficiaryName || vendor.vendorName || vendor.nameCode || '',
        bankAccountNo: vendor.accountNumber || vendor.bankDetails?.[0]?.accountNumber || '20571132000324',
        bankName: vendor.bankName || vendor.bankDetails?.[0]?.bankName || 'KOTAK MAHINDRA BANK',
        ifscCode: vendor.ifscCode || vendor.bankDetails?.[0]?.ifscCode || 'KKBK0001400'
      });
    } else {
      this.form.patchValue({
        vendorCode: '',
        panCardForPayee: '',
        beneficiaryName: '',
        bankAccountNo: '',
        bankName: '',
        ifscCode: ''
      });
    }
    this.cdr.markForCheck();
  }

  onTripSelect(trip: any): void {
    this.selectedTripOption = trip || null;
    if (trip && trip.tripDate) {
      this.form.patchValue({
        tripDate: new Date(trip.tripDate)
      });
    }
    this.cdr.markForCheck();
  }

  onAccountLedgerSelect(ledger: any): void {
    this.selectedAccountLedgerOption = ledger || null;
    if (ledger) {
      this.form.patchValue({
        beneficiaryName: ledger.accountLedgerName || ''
      });
    }
    this.cdr.markForCheck();
  }

  /**
   * Save Advance (isSaveAndPay = false) OR Save & Pay (isSaveAndPay = true)
   * Prompt: "for save and save and pay use api for now dummy same api but in payload key based differenciate now"
   */
  onSubmit(isSaveAndPay: boolean = false): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.fillRequiredFields', 'Please fill all required fields.'));
      return;
    }

    this.isSubmitting = true;
    const formRaw = this.form.getRawValue();

    const payload: AdvanceVehicleHireModel = {
      ...formRaw,
      totalAddition: this.totalAddition,
      totalDeduction: this.totalDeduction,
      netCharges: this.netCharges,
      vendorName: this.selectedVendorOption?.nameCode || this.selectedVendorOption?.vendorName || this.form.get('vendorId')?.value,
      tripNumber: this.selectedTripOption?.tripNumber || this.form.get('tripId')?.value,
      paymentToName: this.selectedAccountLedgerOption?.accountLedgerName || '',
      typeName: this.selectedTypeOption?.codeValue || '',
      action: isSaveAndPay ? 'SAVE_AND_PAY' : 'SAVE',
      paymentStatus: isSaveAndPay ? 'PAID' : 'SAVED',
      isSaveAndPay: isSaveAndPay
    };

    this.service.saveAdvanceVehicleHire(payload, isSaveAndPay)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.isSubmitting = false;
          const msg = isSaveAndPay
            ? this.t('dialogs.advanceVehicleHirePaid', 'Advance Vehicle Hire saved and payment initiated successfully.')
            : this.t('dialogs.advanceVehicleHireSaved', 'Advance Vehicle Hire saved successfully.');
          this.utilityService.showSuccess(msg);
          this.router.navigate([this.returnUrl]);
        },
        error: () => {
          this.isSubmitting = false;
          this.utilityService.showError(this.t('errorMessages.saveFailed', 'Failed to save Advance Vehicle Hire.'));
        }
      });
  }

  onCancel(): void {
    this.router.navigate([this.returnUrl]);
  }
}
