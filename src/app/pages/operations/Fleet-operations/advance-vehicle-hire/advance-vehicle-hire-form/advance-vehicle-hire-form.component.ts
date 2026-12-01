import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';

import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { AdvanceVehicleHireService, AdvanceVehicleHireModel, AdditionalChargeItem } from '../advance-vehicle-hire.service';

interface BankAccountOption {
  id: string;
  label: string;
  accountNumber: string;
  bankName: string;
  ifscCode: string;
  branchName: string;
}

@Component({
  selector: 'app-advance-vehicle-hire-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    InputNumberModule,
    DatePickerModule,
    SelectModule,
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
  formSubmitted = false;
  recordId: string | null = null;
  returnUrl: string = '/operations/fleet-operations/advance-vehicle-hire';

  // Selected Option caches for Lazy Dropdowns
  selectedPaymentToVendorOption: any = null;
  selectedTripOption: any = null;
  selectedTypeOption: any = null;
  bankAccountOptions: BankAccountOption[] = [];

  // Cached summary values for Additional Charges
  totalAddition = 0;
  totalDeduction = 0;
  netCharges = 0;

  // Payloads for lazy dropdowns
  readonly vendorPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    limit: 100,
    filters:{
      vendorTypes:{
          some: {
              type: {
                  codeValue: {
                      in: [
                          "Market Vehicle",
                          "Transporter",
                          "Contracted",
                          "Dedicated"
                      ]
                  }
              }
          }
      }
    },
    select: {
      id: true,
      nameCode: true,
      name: true,
      code: true,
      panNo: true,
      bankDetails: {
        select: {
          id: true,
          vendorId: true,
          bankNameId: true,
          accountNumber: true,
          ifscCode: true,
          branchName: true,
          bankName: { select: { codeValue: true } }
        }
      }
    }
  };
  private readonly tripBaseSelect = {
    id: true,
    tripNumber: true,
    startDate: true,
    tripPlanStartDate: true,
    createdAt: true,
    vehicleNumber: true,
    vendor: {
      include: {
        bankDetails: {
          include: {
            bankName: { select: { codeValue: true } }
          }
        }
      }
    },
    vehicle: { select: { id: true, vehicleNumber: true } },
    tripSheet: {
      select: {
        fromDate: true,
        vehicle: { select: { id: true, vehicleNumber: true } }
      }
    }
  };

  readonly tripPayload: any = {
    sortBy: 'createdAt',
    sortOrder: 'desc',
    limit: 50,
    filters: {
      ownershipType:{in: ['Market', 'Contracted', 'Dedicated']},
      isCancelled: { equals: false },
      vehicleNumber: { not: null }
    },
    select: this.tripBaseSelect
  };
  readonly advanceTypePayload = { filters: { codeType: { equals: 'AdvanceType' } }, sortBy: 'codeValue', sortOrder: 'asc' };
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
      voucherNo: [{ value: '', disabled: true }],
      voucherDate: [new Date(), Validators.required],
      tripId: [null, Validators.required],
      tripDate: [{ value: null, disabled: true }, Validators.required],
      vehicleNo: [{ value: '', disabled: true }, Validators.required],
      remarks: [''],

      totalAdvance: [null, [Validators.min(0)]],
      tdsPercent: [null, [Validators.min(0), Validators.max(100)]],
      totalTdsAmount: [{ value: null, disabled: true }],
      advanceTdsAmount: [null, [Validators.min(0)]],
      balanceTdsAmount: [{ value: null, disabled: true }],
      paidAdvance: [null, [Validators.min(0)]],
      advanceAmount: [null, [Validators.min(0)]],
      paymentToId: [null],
      bankAccountId: [null],
      typeId: [null],

      additionalCharges: this.fb.array([]),

      // Payee Details - readonly by default
      panCardForPayee: [{ value: '', disabled: true }],
      beneficiaryName: [{ value: '', disabled: true }],
      bankAccountNo: [{ value: '', disabled: true }],
      bankName: [{ value: '', disabled: true }],
      ifscCode: [{ value: '', disabled: true }],
      dueDate: [{ value: null, disabled: true }],
      payeeAmount: [{ value: null, disabled: true }]
    });

    // Clear Payee Details and bank accounts if paymentToId (vendor) is cleared
    this.form.get('paymentToId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((vendorId: string | null) => {
        if (!vendorId) {
          this.selectedPaymentToVendorOption = null;
          this.applyVendorDetails(null);
        }
      });

    // Add initial charge row
    this.addChargeRow();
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
    const paymentToVendorId = data.paymentToId || data.vendorId || null;
    const paymentToVendorName = data.paymentToName || data.vendorName || '';

    this.form.patchValue({
      id: data.id,
      voucherNo: data.voucherNo || '',
      voucherDate: data.voucherDate ? new Date(data.voucherDate) : new Date(),
      tripId: data.tripId,
      tripDate: data.tripDate ? new Date(data.tripDate) : null,
      vehicleNo: data.vehicleNo || '',
      remarks: data.remarks || '',

      totalAdvance: data.totalAdvance ?? 0,
      tdsPercent: data.tdsPercent ?? 0,
      totalTdsAmount: data.totalTdsAmount ?? 0,
      advanceTdsAmount: data.advanceTdsAmount ?? 0,
      balanceTdsAmount: data.balanceTdsAmount ?? 0,
      paidAdvance: data.paidAdvance ?? 0,
      advanceAmount: data.advanceAmount ?? 0,
      paymentToId: paymentToVendorId,
      bankAccountId: data.bankAccountId || (data.bankAccountNo ? data.bankAccountNo : null),
      typeId: data.typeId,

      panCardForPayee: data.panCardForPayee || '',
      beneficiaryName: data.beneficiaryName || '',
      bankAccountNo: data.bankAccountNo || '',
      bankName: data.bankName || '',
      ifscCode: data.ifscCode || '',
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      payeeAmount: data.payeeAmount ?? data.advanceAmount ?? 0
    });

    const rowVendor = (data as any).vendor;
    if (rowVendor?.bankDetails?.length) {
      this.applyVendorDetails(rowVendor, data.bankAccountId || null);
    } else if (data.bankAccountNo || data.bankAccountId) {
      const bankOptId = data.bankAccountId || data.bankAccountNo || '';
      const label = data.bankName
        ? `${data.bankAccountNo || ''} (${data.bankName})`
        : (data.bankAccountNo || '');
      this.bankAccountOptions = [{
        id: bankOptId,
        label,
        accountNumber: data.bankAccountNo || '',
        bankName: data.bankName || '',
        ifscCode: data.ifscCode || '',
        branchName: ''
      }];
    }

    if (paymentToVendorName || paymentToVendorId) {
      this.selectedPaymentToVendorOption = rowVendor
        ? { ...rowVendor, nameCode: rowVendor.nameCode || paymentToVendorName }
        : { id: paymentToVendorId, nameCode: paymentToVendorName };
    }
    if (data.tripNumber) {
      this.selectedTripOption = { id: data.tripId, tripNumber: data.tripNumber };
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
      additionId: [item?.additionId || null],
      additionAmount: [item?.additionAmount ?? null],
      deductionId: [item?.deductionId || null],
      deductionAmount: [item?.deductionAmount ?? null]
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
    const num = val !== null && val !== undefined && val !== '' ? Number(val) : null;
    this.form.patchValue({ payeeAmount: num }, { emitEvent: false });
    this.cdr.markForCheck();
  }

  private buildBankAccountOptions(bankDetails: any[]): BankAccountOption[] {
    if (!Array.isArray(bankDetails)) return [];
    return bankDetails
      .filter((b: any) => b && (b.id || b.accountNumber))
      .map((b: any) => {
        const accountNumber = b.accountNumber || '';
        const bankName =
          b.bankName?.codeValue ||
          b.bankNameLabel ||
          (typeof b.bankName === 'string' ? b.bankName : '') ||
          '';
        const branchName = b.branchName || '';
        const suffix = bankName || branchName;
        const label = suffix ? `${accountNumber} (${suffix})` : accountNumber;
        return {
          id: b.id || accountNumber,
          label,
          accountNumber,
          bankName,
          ifscCode: b.ifscCode || '',
          branchName
        };
      });
  }

  private applyBankDetailToPayee(bank: BankAccountOption | null): void {
    this.form.patchValue({
      bankAccountId: bank?.id || null,
      bankAccountNo: bank?.accountNumber || '',
      bankName: bank?.bankName || '',
      ifscCode: bank?.ifscCode || ''
    }, { emitEvent: false });
  }

  private applyVendorDetails(vendor: any, preferredBankId?: string | null): void {
    if (!vendor) {
      this.bankAccountOptions = [];
      this.form.patchValue({
        panCardForPayee: '',
        beneficiaryName: '',
        bankAccountId: null,
        bankAccountNo: '',
        bankName: '',
        ifscCode: ''
      }, { emitEvent: false });
      return;
    }

    this.bankAccountOptions = this.buildBankAccountOptions(vendor.bankDetails || []);
    const selectedBank =
      (preferredBankId ? this.bankAccountOptions.find(opt => opt.id === preferredBankId) : null) ||
      this.bankAccountOptions[0] ||
      null;

    this.form.patchValue({
      panCardForPayee: vendor.panNo || vendor.panCardNo || '',
      beneficiaryName: vendor.name || '',
      bankAccountId: selectedBank?.id || null,
      bankAccountNo: selectedBank?.accountNumber || vendor.accountNumber || '',
      bankName: selectedBank?.bankName || (typeof vendor.bankName === 'string' ? vendor.bankName : '') || '',
      ifscCode: selectedBank?.ifscCode || vendor.ifscCode || ''
    }, { emitEvent: false });
  }

  onBankAccountSelect(bankId: string | null): void {
    const selectedBank = bankId
      ? this.bankAccountOptions.find(opt => opt.id === bankId) || null
      : null;
    this.applyBankDetailToPayee(selectedBank);
    this.cdr.markForCheck();
  }

  onPaymentToVendorSelect(vendor: any): void {
    this.selectedPaymentToVendorOption = vendor || null;
    this.applyVendorDetails(vendor);
    this.cdr.markForCheck();
  }

  onTripSelect(trip: any): void {
    this.selectedTripOption = trip || null;
    if (trip) {
      const tripDateVal =
        trip.tripDate ||
        trip.startDate ||
        trip.tripPlanStartDate ||
        trip.tripSheet?.fromDate ||
        trip.createdAt;
      const vehicleNoVal =
        trip.vehicleNumber ||
        trip.vehicle?.vehicleNumber ||
        trip.tripSheet?.vehicle?.vehicleNumber ||
        '';
      this.form.patchValue({
        tripDate: tripDateVal ? new Date(tripDateVal) : null,
        vehicleNo: vehicleNoVal
      });

      if (trip.vendor?.id) {
        const mappedVendor = {
          ...trip.vendor,
          nameCode: trip.vendor.nameCode || trip.vendor.name || trip.vendor.code || trip.vendor.id
        };
        this.selectedPaymentToVendorOption = mappedVendor;
        this.form.patchValue({ paymentToId: mappedVendor.id }, { emitEvent: false });
        this.applyVendorDetails(mappedVendor);
      }
    } else {
      this.form.patchValue({ tripDate: null, vehicleNo: '' });
    }
    this.cdr.markForCheck();
  }

  /**
   * Save Advance (isSaveAndPay = false) OR Save & Pay (isSaveAndPay = true)
   * Prompt: "for save and save and pay use api for now dummy same api but in payload key based differenciate now"
   */
  onSubmit(isSaveAndPay: boolean = false): void {
    this.formSubmitted = true;
    const formRaw = this.form.getRawValue();
    const isTripFieldsMissing =
      !formRaw.tripId ||
      !formRaw.tripDate ||
      !String(formRaw.vehicleNo || '').trim();

    if (this.form.invalid || isTripFieldsMissing) {
      this.form.markAllAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.fillRequiredFields', 'Please fill all required fields.'));
      this.cdr.markForCheck();
      return;
    }

    this.isSubmitting = true;
    const paymentToVendorName =
      this.selectedPaymentToVendorOption?.nameCode ||
      this.selectedPaymentToVendorOption?.vendorName ||
      '';

    const payload: AdvanceVehicleHireModel = {
      ...formRaw,
      totalAdvance: Number(formRaw.totalAdvance) || 0,
      tdsPercent: Number(formRaw.tdsPercent) || 0,
      totalTdsAmount: Number(formRaw.totalTdsAmount) || 0,
      advanceTdsAmount: Number(formRaw.advanceTdsAmount) || 0,
      balanceTdsAmount: Number(formRaw.balanceTdsAmount) || 0,
      paidAdvance: Number(formRaw.paidAdvance) || 0,
      advanceAmount: Number(formRaw.advanceAmount) || 0,
      payeeAmount: Number(formRaw.payeeAmount ?? formRaw.advanceAmount) || 0,
      additionalCharges: (formRaw.additionalCharges || []).map((ch: any) => ({
        ...ch,
        additionAmount: Number(ch.additionAmount) || 0,
        deductionAmount: Number(ch.deductionAmount) || 0
      })),
      vendorId: formRaw.paymentToId,
      vendorName: paymentToVendorName,
      paymentToName: paymentToVendorName,
      totalAddition: this.totalAddition,
      totalDeduction: this.totalDeduction,
      netCharges: this.netCharges,
      tripNumber: this.selectedTripOption?.tripNumber || this.form.get('tripId')?.value,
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
