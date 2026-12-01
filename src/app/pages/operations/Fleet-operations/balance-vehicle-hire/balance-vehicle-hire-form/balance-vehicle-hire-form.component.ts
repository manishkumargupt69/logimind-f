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
import {
  BalanceVehicleHireService,
  BalanceVehicleHireModel,
  ChargesBreakupItem
} from '../balance-vehicle-hire.service';

interface BankAccountOption {
  id: string;
  label: string;
  accountNumber: string;
  bankName: string;
  ifscCode: string;
  branchName: string;
}

@Component({
  selector: 'app-balance-vehicle-hire-form',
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
  templateUrl: './balance-vehicle-hire-form.component.html',
  styleUrl: './balance-vehicle-hire-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class BalanceVehicleHireFormComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);
  readonly service = inject(BalanceVehicleHireService);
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
  returnUrl: string = '/operations/fleet-operations/balance-vehicle-hire';

  // Selected Option caches for Lazy Dropdowns
  selectedPaymentToVendorOption: any = null;
  selectedTripOption: any = null;
  selectedTypeOption: any = null;
  bankAccountOptions: BankAccountOption[] = [];

  // Cached totals for Charges Breakup table
  breakupTotals = {
    loading: 0,
    unloading: 0,
    incentive: 0,
    detention: 0,
    advance: 0,
    balance: 0
  };

  // Payloads for lazy dropdowns (matching Advance Vehicle Hire)
  readonly vendorPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    limit: 100,
    filters: {
      vendorTypes: {
        some: {
          type: {
            codeValue: {
              in: ['Market Vehicle', 'Transporter', 'Contracted', 'Dedicated']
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
      ownershipType: { in: ['Market', 'Contracted', 'Dedicated'] },
      isCancelled: { equals: false },
      vehicleNumber: { not: null }
    },
    select: this.tripBaseSelect
  };

  readonly advanceTypePayload = {
    filters: { codeType: { equals: 'AdvanceType' } },
    sortBy: 'codeValue',
    sortOrder: 'asc'
  };

  vendorTransform = (res: any): any[] => {
    const items = res?.data?.data || res?.data || res || [];
    if (!Array.isArray(items)) return [];
    return items.map((item: any) => ({
      ...item,
      nameCode: item.nameCode || item.vendorName || item.name || item.code || item.id,
      code: item.code || item.vendorCode || ''
    }));
  };

  get chargesBreakupArray(): FormArray {
    return this.form.get('chargesBreakup') as FormArray;
  }

  get payNowGroup(): FormGroup {
    return this.form.get('payNow') as FormGroup;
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

      balanceAmount: [null, [Validators.min(0)]],
      tdsOnCharges: [null, [Validators.min(0)]],
      tdsPercent: [null, [Validators.min(0), Validators.max(100)]],
      totalTdsAmount: [{ value: null, disabled: true }],
      advanceTdsAmount: [null, [Validators.min(0)]],
      balanceTdsAmount: [{ value: null, disabled: true }],
      paymentToId: [null],
      bankAccountId: [null],
      typeId: [null],

      chargesBreakup: this.fb.array([]),

      payNow: this.fb.group({
        incentiveCharges: [null, [Validators.min(0)]],
        handlingCharges: [null, [Validators.min(0)]],
        handlingLoading: [null, [Validators.min(0)]],
        handlingUnloading: [null, [Validators.min(0)]],
        detentionCharges: [null, [Validators.min(0)]],
        penaltyCharges: [null, [Validators.min(0)]],
        claimCharges: [null, [Validators.min(0)]],
        deductionsCharges: [null, [Validators.min(0)]],
        particularsTotal: [{ value: null, disabled: true }],
        advanceDieselAmount: [null, [Validators.min(0)]],
        actualDieselAmount: [null, [Validators.min(0)]],
        dieselRate: [null, [Validators.min(0)]],
        dieselLitre: [null, [Validators.min(0)]],
        adjustedDieselAmount: [null, [Validators.min(0)]],
        discountOnDieselAmount: [null, [Validators.min(0)]],
        dieselTotal: [{ value: null, disabled: true }]
      }),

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

    // Initial blank Charges Breakup row
    this.addBreakupRow();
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
        this.service.getBalanceVehicleHireById(this.recordId)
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

  private populateForm(data: BalanceVehicleHireModel): void {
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

      balanceAmount: data.balanceAmount ?? null,
      tdsOnCharges: data.tdsOnCharges ?? null,
      tdsPercent: data.tdsPercent ?? null,
      totalTdsAmount: data.totalTdsAmount ?? null,
      advanceTdsAmount: data.advanceTdsAmount ?? null,
      balanceTdsAmount: data.balanceTdsAmount ?? null,
      paymentToId: paymentToVendorId,
      bankAccountId: data.bankAccountId || (data.bankAccountNo ? data.bankAccountNo : null),
      typeId: data.typeId,

      payNow: {
        incentiveCharges: data.payNow?.incentiveCharges ?? null,
        handlingCharges: data.payNow?.handlingCharges ?? null,
        handlingLoading: data.payNow?.handlingLoading ?? null,
        handlingUnloading: data.payNow?.handlingUnloading ?? null,
        detentionCharges: data.payNow?.detentionCharges ?? null,
        penaltyCharges: data.payNow?.penaltyCharges ?? null,
        claimCharges: data.payNow?.claimCharges ?? null,
        deductionsCharges: data.payNow?.deductionsCharges ?? null,
        particularsTotal: data.payNow?.particularsTotal ?? null,
        advanceDieselAmount: data.payNow?.advanceDieselAmount ?? null,
        actualDieselAmount: data.payNow?.actualDieselAmount ?? null,
        dieselRate: data.payNow?.dieselRate ?? null,
        dieselLitre: data.payNow?.dieselLitre ?? null,
        adjustedDieselAmount: data.payNow?.adjustedDieselAmount ?? null,
        discountOnDieselAmount: data.payNow?.discountOnDieselAmount ?? null,
        dieselTotal: data.payNow?.dieselTotal ?? null
      },

      panCardForPayee: data.panCardForPayee || '',
      beneficiaryName: data.beneficiaryName || '',
      bankAccountNo: data.bankAccountNo || '',
      bankName: data.bankName || '',
      ifscCode: data.ifscCode || '',
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      payeeAmount: data.payeeAmount ?? data.balanceAmount ?? null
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

    // Populate Charges Breakup
    this.chargesBreakupArray.clear();
    if (data.chargesBreakup && data.chargesBreakup.length > 0) {
      data.chargesBreakup.forEach(item => this.addBreakupRow(item));
    } else {
      this.addBreakupRow();
    }

    this.calculateBreakupTotals();
    this.onTdsCalcChange();
    this.onPayNowCalcChange();
    this.cdr.markForCheck();
  }

  addBreakupRow(item?: ChargesBreakupItem): void {
    const group = this.fb.group({
      id: [item?.id || null],
      gcNo: [item?.gcNo || ''],
      clientName: [item?.clientName || ''],
      fromCity: [item?.fromCity || ''],
      toCity: [item?.toCity || ''],
      loadLocation: [item?.loadLocation || ''],
      offLoadLocation: [item?.offLoadLocation || ''],
      travelDistance: [item?.travelDistance ?? null],
      gcTotal: [item?.gcTotal ?? null],
      loading: [item?.loading ?? null],
      unloading: [item?.unloading ?? null],
      incentive: [item?.incentive ?? null],
      detention: [item?.detention ?? null],
      advance: [item?.advance ?? null],
      balance: [item?.balance ?? null]
    });

    if (this.isViewMode) {
      group.disable({ emitEvent: false });
    }

    this.chargesBreakupArray.push(group);
    this.calculateBreakupTotals();
  }

  removeBreakupRow(index: number): void {
    this.chargesBreakupArray.removeAt(index);
    this.calculateBreakupTotals();
  }

  calculateBreakupTotals(): void {
    const totals = {
      loading: 0,
      unloading: 0,
      incentive: 0,
      detention: 0,
      advance: 0,
      balance: 0
    };

    this.chargesBreakupArray.controls.forEach(ctrl => {
      const val = ctrl.getRawValue();
      totals.loading += Number(val.loading) || 0;
      totals.unloading += Number(val.unloading) || 0;
      totals.incentive += Number(val.incentive) || 0;
      totals.detention += Number(val.detention) || 0;
      totals.advance += Number(val.advance) || 0;
      totals.balance += Number(val.balance) || 0;
    });

    this.breakupTotals = totals;
    this.cdr.markForCheck();
  }

  onTdsCalcChange(): void {
    const formVal = this.form.getRawValue();
    const balAmt = Number(formVal.balanceAmount) || 0;
    const tdsOnCharges = Number(formVal.tdsOnCharges) || 0;
    const tdsPct = Number(formVal.tdsPercent) || 0;
    const advTds = Number(formVal.advanceTdsAmount) || 0;

    const totalTds = (balAmt * tdsPct) / 100 + tdsOnCharges;
    const balTds = Math.max(0, totalTds - advTds);

    this.form.patchValue({
      totalTdsAmount: totalTds,
      balanceTdsAmount: balTds
    }, { emitEvent: false });

    this.cdr.markForCheck();
  }

  onBalanceAmountChange(val: any): void {
    const num = val !== null && val !== undefined && val !== '' ? Number(val) : null;
    this.form.patchValue({ payeeAmount: num }, { emitEvent: false });
    this.onTdsCalcChange();
  }

  onHandlingBreakdownChange(): void {
    const payVal = this.payNowGroup.getRawValue();
    const loading = Number(payVal.handlingLoading) || 0;
    const unloading = Number(payVal.handlingUnloading) || 0;
    this.payNowGroup.patchValue({
      handlingCharges: loading + unloading
    }, { emitEvent: false });
    this.onPayNowCalcChange();
  }

  onPayNowCalcChange(): void {
    const payVal = this.payNowGroup.getRawValue();
    const additions =
      (Number(payVal.incentiveCharges) || 0) +
      (Number(payVal.handlingCharges) || 0) +
      (Number(payVal.detentionCharges) || 0);
    const deductions =
      (Number(payVal.penaltyCharges) || 0) +
      (Number(payVal.claimCharges) || 0) +
      (Number(payVal.deductionsCharges) || 0);
    const particularsTotal = additions - deductions;

    const dieselTotal =
      (Number(payVal.adjustedDieselAmount) || 0) +
      (Number(payVal.discountOnDieselAmount) || 0);

    this.payNowGroup.patchValue({
      particularsTotal,
      dieselTotal
    }, { emitEvent: false });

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

    const payNowRaw = formRaw.payNow || {};
    const payload: BalanceVehicleHireModel = {
      ...formRaw,
      balanceAmount: Number(formRaw.balanceAmount) || 0,
      tdsOnCharges: Number(formRaw.tdsOnCharges) || 0,
      tdsPercent: Number(formRaw.tdsPercent) || 0,
      totalTdsAmount: Number(formRaw.totalTdsAmount) || 0,
      advanceTdsAmount: Number(formRaw.advanceTdsAmount) || 0,
      balanceTdsAmount: Number(formRaw.balanceTdsAmount) || 0,
      payeeAmount: Number(formRaw.payeeAmount ?? formRaw.balanceAmount) || 0,
      chargesBreakup: (formRaw.chargesBreakup || []).map((item: any) => ({
        ...item,
        travelDistance: Number(item.travelDistance) || 0,
        gcTotal: Number(item.gcTotal) || 0,
        loading: Number(item.loading) || 0,
        unloading: Number(item.unloading) || 0,
        incentive: Number(item.incentive) || 0,
        detention: Number(item.detention) || 0,
        advance: Number(item.advance) || 0,
        balance: Number(item.balance) || 0
      })),
      payNow: {
        incentiveCharges: Number(payNowRaw.incentiveCharges) || 0,
        handlingCharges: Number(payNowRaw.handlingCharges) || 0,
        handlingLoading: Number(payNowRaw.handlingLoading) || 0,
        handlingUnloading: Number(payNowRaw.handlingUnloading) || 0,
        detentionCharges: Number(payNowRaw.detentionCharges) || 0,
        penaltyCharges: Number(payNowRaw.penaltyCharges) || 0,
        claimCharges: Number(payNowRaw.claimCharges) || 0,
        deductionsCharges: Number(payNowRaw.deductionsCharges) || 0,
        particularsTotal: Number(payNowRaw.particularsTotal) || 0,
        advanceDieselAmount: Number(payNowRaw.advanceDieselAmount) || 0,
        actualDieselAmount: Number(payNowRaw.actualDieselAmount) || 0,
        dieselRate: Number(payNowRaw.dieselRate) || 0,
        dieselLitre: Number(payNowRaw.dieselLitre) || 0,
        adjustedDieselAmount: Number(payNowRaw.adjustedDieselAmount) || 0,
        discountOnDieselAmount: Number(payNowRaw.discountOnDieselAmount) || 0,
        dieselTotal: Number(payNowRaw.dieselTotal) || 0
      },
      vendorId: formRaw.paymentToId,
      vendorName: paymentToVendorName,
      paymentToName: paymentToVendorName,
      tripNumber: this.selectedTripOption?.tripNumber || this.form.get('tripId')?.value,
      typeName: this.selectedTypeOption?.codeValue || '',
      recordType: 'BALANCE',
      action: isSaveAndPay ? 'SAVE_AND_PAY' : 'SAVE',
      paymentStatus: isSaveAndPay ? 'PAID' : 'SAVED',
      isSaveAndPay: isSaveAndPay
    };

    this.service.saveBalanceVehicleHire(payload, isSaveAndPay)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          const msg = isSaveAndPay
            ? this.t('dialogs.balanceVehicleHirePaid', 'Balance Vehicle Hire saved and payment initiated successfully.')
            : this.t('dialogs.balanceVehicleHireSaved', 'Balance Vehicle Hire saved successfully.');
          this.utilityService.showSuccess(msg);
          this.router.navigate([this.returnUrl]);
        },
        error: () => {
          this.isSubmitting = false;
          this.utilityService.showError(this.t('errorMessages.saveFailed', 'Failed to save Balance Vehicle Hire.'));
        }
      });
  }

  onCancel(): void {
    this.router.navigate([this.returnUrl]);
  }
}
