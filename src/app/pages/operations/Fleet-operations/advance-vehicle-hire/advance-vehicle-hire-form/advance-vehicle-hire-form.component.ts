import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FormBuilder, FormGroup, FormArray, AbstractControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { DialogModule } from 'primeng/dialog';
import { TabsModule } from 'primeng/tabs';

import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import {
  AdvanceVehicleHireService,
  AdvanceVehicleHireModel,
  AdditionChargeRow,
  DeductionChargeRow
} from '../advance-vehicle-hire.service';

type FormSectionKey = 'tripDetails' | 'advanceHireDetails' | 'additionalCharges' | 'payeeDetails';
type ChargesViewMode = 'side' | 'list';
type FormViewMode = 'tabs' | 'list';

interface BankAccountOption {
  id: string;
  label: string;
  accountNumber: string;
  bankName: string;
  ifscCode: string;
  branchName: string;
}

interface TripSummaryView {
  tripNumber: string;
  tripDate: string | Date | null;
  vendorCodeName: string;
  panNo: string;
  branch: string;
  vehicleNo: string;
  customer: string;
  route: string;
  routeKm: string | number | null;
  lorryHireAcNo: string;
  freightDealAmount: number | null;
  commissionAmount: number | null;
  tdsAmount: number | null;
  ath: number | null;
  bth: number | null;
  additionalCharges: number | null;
  deductions: number | null;
  payableAmount: number | null;
  amountPaid: number | null;
  amountToBePaid: number | null;
  hireSlipNo: string;
  dealDate: string | Date | null;
  dealStatus: string;
  statusUpdatedBy: string;
  statusUpdatedOn: string | Date | null;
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
    DialogModule,
    TabsModule,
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
  private sanitizer = inject(DomSanitizer);
  readonly service = inject(AdvanceVehicleHireService);
  private utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private destroy$ = new Subject<void>();
  private tripDetailCancel$ = new Subject<void>();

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
  bankAccountOptions: BankAccountOption[] = [];

  // Cached summary values for Additional Charges
  totalAddition = 0;
  totalDeduction = 0;
  netCharges = 0;
  chargesViewMode: ChargesViewMode = 'side';
  formViewMode: FormViewMode = 'list';
  activeTab: FormSectionKey = 'tripDetails';

  // Vendor documents popup viewer state
  vendorDocsDialogVisible = false;
  activeVendorDoc: any = null;
  activeVendorDocUrl = '';
  activeVendorDocSafeUrl: SafeResourceUrl | null = null;
  activeVendorDocKind: 'image' | 'pdf' | 'embed' | 'other' = 'other';

  collapsedSections: Record<FormSectionKey, boolean> = {
    tripDetails: false,
    advanceHireDetails: false,
    additionalCharges: false,
    payeeDetails: false
  };

  private readonly tripInclude = {
    vendor: {
      select: {
        id: true,
        code: true,
        name: true,
        nameCode: true,
        panNo: true,
        documents: true,
        tdsPercentage: true,
        bankDetails: {
          include: {
            bankName: { select: { codeValue: true } }
          }
        }
      }
    },
    vehicle: { select: { id: true, vehicleNumber: true } },
    branch: { select: { id: true, branchName: true, branchCode: true } },
    status: { select: { codeValue: true } },
    bookingJobs: true,
    tripSheet: {
      select: {
        fromDate: true,
        vehicle: { select: { id: true, vehicleNumber: true } }
      }
    },
    vehicleInfos: {
      select: {
        driverName: true,
        driverCode: true,
        vehicleNumber: true,
        lastResponseDate: true,
        askingPrice: true,
        remarks: true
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
    select: {
      id: true,
      tripNumber: true
    }
  };

  readonly additionItemPayload = {
    limit: 20,
    filters: {
      goodsService: { codeValue: 'Services' },
      itemType: { codeValue: 'Service' }
    },
    select: {
      id: true,
      nameCode: true
    },
    sortBy: 'nameCode',
    sortOrder: 'asc'
  };

  readonly deductionSlaPayload = {
    filters: {
      slaCategory: {
        codeValue: {
          in: ['Transit', 'Cargo Safety', 'Pickup', 'Safety']
        }
      }
    },
    include: {
      serviceLevel: {
        select: {
          id: true,
          codeValue: true
        }
      },
      KPI: {
        select: {
          id: true,
          codeValue: true
        }
      }
    },
    sortBy: 'createdAt',
    sortOrder: 'asc',
    page: 1,
    limit: 500
  };

  deductionSlaTransform = (res: any): any[] => {
    const items = res?.data?.data || res?.data || res || [];
    if (!Array.isArray(items)) return [];
    return items.map((item: any) => {
      const kpiLabel = item?.KPI?.codeValue || '';
      const serviceLevelLabel = item?.serviceLevel?.codeValue || '';
      const displayLabel =
        item?.nameCode ||
        item?.name ||
        [kpiLabel, serviceLevelLabel].filter(Boolean).join(' - ') ||
        item?.id;
      return {
        ...item,
        displayLabel
      };
    });
  };

  get additionChargesArray(): FormArray {
    return this.form.get('additionCharges') as FormArray;
  }

  get deductionChargesArray(): FormArray {
    return this.form.get('deductionCharges') as FormArray;
  }

  get tripSummary(): TripSummaryView | null {
    const trip = this.selectedTripOption;
    const formRaw = this.form?.getRawValue() || {};
    if (!trip && !formRaw.tripId) {
      return null;
    }

    const vendor = trip?.vendor || null;
    const vendorCodeName =
      vendor?.nameCode ||
      (vendor?.name && vendor?.code ? `${vendor.name} (${vendor.code})` : vendor?.name || vendor?.code) ||
      '';
    const panNo = vendor?.panNo ?? vendor?.panCardNo ?? '';

    const branchObj = trip?.branch;
    const branch = branchObj?.branchName
      ? (branchObj.branchCode ? `${branchObj.branchName} (${branchObj.branchCode})` : branchObj.branchName)
      : (trip?.branchName ?? '');

    const vehicleNo =
      trip?.vehicleNumber ??
      trip?.vehicle?.vehicleNumber ??
      trip?.tripSheet?.vehicle?.vehicleNumber ??
      '';

    const jobs = Array.isArray(trip?.bookingJobs) ? trip.bookingJobs : [];
    const customerList = Array.from(
      new Set(
        jobs
          .map((j: any) => j?.customerName || j?.customer?.nameCode || j?.customer?.name || j?.clientName || j?.consignorName || '')
          .filter((val: string) => Boolean(val && String(val).trim()))
      )
    );
    const customer = customerList.length
      ? customerList.join(', ')
      : (trip?.customer?.nameCode ?? trip?.customerName ?? '');

    const route =
      trip?.routeName ??
      (trip?.source && trip?.destination
        ? `${trip.source}${trip?.via ? ' to ' + trip.via : ''} to ${trip.destination}`
        : (trip?.source || trip?.destination || ''));

    const routeKm = trip?.routeKm ?? trip?.routeKms ?? null;
    const lorryHireAcNo = trip?.lorryHireAccountNo ?? trip?.lorryHireAcNo ?? '';

    const freightDealAmount = trip?.finalBidAmount ?? trip?.freightAmount ?? trip?.dealAmount ?? trip?.hireAmount ?? null;
    const commissionAmount = trip?.commissionAmount ?? null;
    const tdsAmount = trip?.tdsAmount ?? null;
    const ath = trip?.athAmount ?? trip?.ath ?? null;
    const bth = trip?.bthAmount ?? trip?.bth ?? null;
    const additionalCharges =
      trip?.additionalChargesAmount ??
      (typeof trip?.additionalCharges === 'number' ? trip.additionalCharges : null);
    const deductions =
      trip?.deductionsAmount ??
      trip?.deductionAmount ??
      (typeof trip?.deductions === 'number' ? trip.deductions : null);
    const payableAmount = trip?.payableAmount ?? null;
    const amountPaid = trip?.amountPaid ?? null;
    const amountToBePaid = trip?.amountToBePaid ?? null;

    const tripDate =
      trip?.tripDate ??
      trip?.startDate ??
      trip?.tripPlanStartDate ??
      trip?.tripSheet?.fromDate ??
      null;

    return {
      tripNumber: trip?.tripNumber ?? '',
      tripDate,
      vendorCodeName,
      panNo,
      branch,
      vehicleNo,
      customer,
      route,
      routeKm,
      lorryHireAcNo,
      freightDealAmount: freightDealAmount != null ? Number(freightDealAmount) : null,
      commissionAmount: commissionAmount != null ? Number(commissionAmount) : null,
      tdsAmount: tdsAmount != null ? Number(tdsAmount) : null,
      ath: ath != null ? Number(ath) : null,
      bth: bth != null ? Number(bth) : null,
      additionalCharges: additionalCharges != null ? Number(additionalCharges) : null,
      deductions: deductions != null ? Number(deductions) : null,
      payableAmount: payableAmount != null ? Number(payableAmount) : null,
      amountPaid: amountPaid != null ? Number(amountPaid) : null,
      amountToBePaid: amountToBePaid != null ? Number(amountToBePaid) : null,
      hireSlipNo: trip?.hireSlipNo ?? trip?.hireSlipNumber ?? '',
      dealDate: trip?.dealDate ?? null,
      dealStatus: trip?.dealStatus ?? '',
      statusUpdatedBy: trip?.statusUpdatedBy ?? '',
      statusUpdatedOn: trip?.statusUpdatedOn ?? null
    };
  }

  ngOnInit(): void {
    this.initForm();
    this.resolveRouteParams();
  }

  ngOnDestroy(): void {
    this.tripDetailCancel$.next();
    this.tripDetailCancel$.complete();
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.form = this.fb.group({
      id: [null],
      voucherNo: [{ value: '', disabled: true }],
      voucherDate: [new Date(), Validators.required],
      tripId: [null, Validators.required],
      tripDate: [{ value: null, disabled: true }],
      vehicleNo: [{ value: '', disabled: true }],
      remarks: [''],

      totalAdvance: [null, [Validators.min(0)]],
      tdsPercent: [{ value: null, disabled: true }, [Validators.min(0), Validators.max(100)]],
      totalTdsAmount: [{ value: null, disabled: true }],
      advanceTdsAmount: [null, [Validators.min(0)]],
      balanceTdsAmount: [{ value: null, disabled: true }],
      paidAdvance: [null, [Validators.min(0)]],
      advanceAmount: [null, [Validators.min(0)]],
      paymentToId: [null],
      bankAccountId: [null],

      additionCharges: this.fb.array([]),
      deductionCharges: this.fb.array([]),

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

    this.additionChargesArray.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.calculateChargesTotals());

    this.deductionChargesArray.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.calculateChargesTotals());

    this.form.get('paidAdvance')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.cdr.markForCheck());

    // Add initial rows for Addition & Deduction tables
    this.addAdditionRow();
    this.addDeductionRow();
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
      this.applyVendorDetails(rowVendor, data.bankAccountId || null, false);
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
    const rowTrip = (data as any).trip;
    if (rowTrip) {
      this.selectedTripOption = rowTrip;
    } else if (data.tripNumber || data.tripId) {
      this.selectedTripOption = {
        id: data.tripId,
        tripNumber: data.tripNumber,
        startDate: data.tripDate,
        vehicleNumber: data.vehicleNo,
        vendor: rowVendor
      };
      if (data.tripId) {
        this.fetchAndApplyTripDetail(data.tripId, false);
      }
    }

    // Populate Separate Addition & Deduction Charges
    this.additionChargesArray.clear();
    const additionRows: AdditionChargeRow[] =
      data.additionCharges?.length
        ? data.additionCharges
        : (data.additionalCharges || [])
            .filter(ch => ch.additionId || ch.additionAmount)
            .map(ch => ({ id: ch.id, additionId: ch.additionId, amount: ch.additionAmount }));
    if (additionRows.length) {
      additionRows.forEach(item => this.addAdditionRow(item));
    } else {
      this.addAdditionRow();
    }

    this.deductionChargesArray.clear();
    const deductionRows: DeductionChargeRow[] =
      data.deductionCharges?.length
        ? data.deductionCharges
        : (data.additionalCharges || [])
            .filter(ch => ch.deductionId || ch.deductionAmount)
            .map(ch => ({ id: ch.id, deductionId: ch.deductionId, amount: ch.deductionAmount }));
    if (deductionRows.length) {
      deductionRows.forEach(item => this.addDeductionRow(item));
    } else {
      this.addDeductionRow();
    }

    this.calculateChargesTotals();
    this.onAdvanceCalcChange();
    this.cdr.markForCheck();
  }

  addAdditionRow(item?: AdditionChargeRow): void {
    const group = this.fb.group({
      id: [item?.id || null],
      additionId: [item?.additionId || null],
      additionName: [item?.additionName || ''],
      amount: [item?.amount ?? null],
      remark: [item?.remark || '']
    });

    if (this.isViewMode) {
      group.disable({ emitEvent: false });
    }

    this.additionChargesArray.push(group);
    this.calculateChargesTotals();
  }

  removeAdditionRow(index: number): void {
    this.additionChargesArray.removeAt(index);
    this.calculateChargesTotals();
  }

  onAdditionSelect(index: number, option: any): void {
    const row = this.additionChargesArray.at(index);
    row?.patchValue({ additionName: option?.nameCode || '' }, { emitEvent: false });
    this.cdr.markForCheck();
  }

  getAdditionSelectedOption(ctrl: any): any {
    const val = ctrl?.getRawValue ? ctrl.getRawValue() : ctrl?.value;
    if (val?.additionId && val?.additionName) {
      return { id: val.additionId, nameCode: val.additionName };
    }
    return null;
  }

  addDeductionRow(item?: DeductionChargeRow): void {
    const group = this.fb.group({
      id: [item?.id || null],
      deductionId: [item?.deductionId || null],
      deductionName: [item?.deductionName || ''],
      amount: [item?.amount ?? null],
      remark: [item?.remark || '']
    });

    if (this.isViewMode) {
      group.disable({ emitEvent: false });
    }

    this.deductionChargesArray.push(group);
    this.calculateChargesTotals();
  }

  removeDeductionRow(index: number): void {
    this.deductionChargesArray.removeAt(index);
    this.calculateChargesTotals();
  }

  onDeductionSelect(index: number, option: any): void {
    const row = this.deductionChargesArray.at(index);
    row?.patchValue({ deductionName: option?.displayLabel || '' }, { emitEvent: false });
    this.cdr.markForCheck();
  }

  onChargeAmountInput(row: AbstractControl, value: any): void {
    const num = value !== null && value !== undefined && value !== '' ? Number(value) : null;
    row.get('amount')?.setValue(num, { emitEvent: false });
    this.calculateChargesTotals();
  }

  getDeductionSelectedOption(ctrl: any): any {
    const val = ctrl?.getRawValue ? ctrl.getRawValue() : ctrl?.value;
    if (val?.deductionId && val?.deductionName) {
      return { id: val.deductionId, displayLabel: val.deductionName };
    }
    return null;
  }

  calculateChargesTotals(): void {
    let addSum = 0;
    let dedSum = 0;

    this.additionChargesArray.controls.forEach(ctrl => {
      const val = ctrl.getRawValue ? ctrl.getRawValue() : ctrl.value;
      addSum += Number(val.amount) || 0;
    });

    this.deductionChargesArray.controls.forEach(ctrl => {
      const val = ctrl.getRawValue ? ctrl.getRawValue() : ctrl.value;
      dedSum += Number(val.amount) || 0;
    });

    this.totalAddition = addSum;
    this.totalDeduction = dedSum;
    this.netCharges = addSum - dedSum;
    this.cdr.markForCheck();
  }

  onAdvanceFieldInput(field: 'totalAdvance' | 'advanceTdsAmount', value: any): void {
    const num = value !== null && value !== undefined && value !== '' ? Number(value) : null;
    this.form.get(field)?.setValue(num, { emitEvent: false });
    this.onAdvanceCalcChange();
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

  private applyVendorDetails(vendor: any, preferredBankId?: string | null, overrideTds: boolean = true): void {
    if (!vendor) {
      this.bankAccountOptions = [];
      this.form.patchValue({
        panCardForPayee: '',
        beneficiaryName: '',
        bankAccountId: null,
        bankAccountNo: '',
        bankName: '',
        ifscCode: '',
        ...(overrideTds ? { tdsPercent: null } : {})
      }, { emitEvent: false });
      this.onAdvanceCalcChange();
      return;
    }

    this.bankAccountOptions = this.buildBankAccountOptions(vendor.bankDetails || []);
    const selectedBank =
      (preferredBankId ? this.bankAccountOptions.find(opt => opt.id === preferredBankId) : null) ||
      this.bankAccountOptions[0] ||
      null;
    const vendorTdsPct = vendor?.tdsPercentage != null && vendor?.tdsPercentage !== ''
      ? Number(vendor.tdsPercentage)
      : null;

    this.form.patchValue({
      panCardForPayee: vendor.panNo || vendor.panCardNo || '',
      beneficiaryName: vendor.name || '',
      bankAccountId: selectedBank?.id || null,
      bankAccountNo: selectedBank?.accountNumber || vendor.accountNumber || '',
      bankName: selectedBank?.bankName || (typeof vendor.bankName === 'string' ? vendor.bankName : '') || '',
      ifscCode: selectedBank?.ifscCode || vendor.ifscCode || '',
      ...(overrideTds || vendorTdsPct !== null ? { tdsPercent: vendorTdsPct } : {})
    }, { emitEvent: false });
    this.onAdvanceCalcChange();
  }

  onBankAccountSelect(bankId: string | null): void {
    const selectedBank = bankId
      ? this.bankAccountOptions.find(opt => opt.id === bankId) || null
      : null;
    this.applyBankDetailToPayee(selectedBank);
    this.cdr.markForCheck();
  }

  onTripSelect(trip: any): void {
    this.tripDetailCancel$.next();
    this.selectedTripOption = trip || null;

    if (!trip?.id) {
      this.selectedPaymentToVendorOption = null;
      this.form.patchValue({ tripDate: null, vehicleNo: '', paymentToId: null }, { emitEvent: false });
      this.applyVendorDetails(null);
      this.cdr.markForCheck();
      return;
    }

    this.fetchAndApplyTripDetail(trip.id, true, trip);
  }

  private fetchAndApplyTripDetail(tripId: string, updateFormFields: boolean = true, fallbackTrip?: any): void {
    this.tripDetailCancel$.next();
    const detailPayload = {
      filters: { id: tripId },
      include: this.tripInclude
    };

    this.service.getTripDetail(tripId, detailPayload)
      .pipe(
        takeUntil(this.tripDetailCancel$),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (res: any) => {
          const tripDetail = res?.data?.data || res?.data || fallbackTrip || null;
          if (!tripDetail) {
            this.cdr.markForCheck();
            return;
          }
          this.applyTripDetailData(tripDetail, updateFormFields);
        },
        error: () => {
          if (updateFormFields && fallbackTrip) {
            this.applyTripDetailData(fallbackTrip, true);
          }
          this.utilityService.showError(this.t('errorMessages.loadTripDetailsFailed', 'Failed to load trip details.'));
          this.cdr.markForCheck();
        }
      });
  }

  private applyTripDetailData(trip: any, updateFormFields: boolean = true): void {
    this.selectedTripOption = trip || null;
    if (!updateFormFields || !trip) {
      this.cdr.markForCheck();
      return;
    }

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
    } else {
      this.selectedPaymentToVendorOption = null;
      this.form.patchValue({ paymentToId: null }, { emitEvent: false });
      this.applyVendorDetails(null);
    }
    this.cdr.markForCheck();
  }

  /**
   * Save Advance (isSaveAndPay = false) OR Save & Pay (isSaveAndPay = true)
   * Prompt: "for save and save and pay use api for now dummy same api but in payload key based differenciate now"
   */
  toggleSection(section: FormSectionKey): void {
    this.collapsedSections[section] = !this.collapsedSections[section];
    this.cdr.markForCheck();
  }

  isSectionCollapsed(section: FormSectionKey): boolean {
    return this.collapsedSections[section];
  }

  toggleChargesViewMode(event?: Event): void {
    event?.stopPropagation();
    this.chargesViewMode = this.chargesViewMode === 'side' ? 'list' : 'side';
    this.cdr.markForCheck();
  }

  toggleFormViewMode(): void {
    this.formViewMode = this.formViewMode === 'tabs' ? 'list' : 'tabs';
    this.cdr.markForCheck();
  }

  onTabChange(tab: string | number | undefined): void {
    if (
      tab === 'tripDetails' ||
      tab === 'advanceHireDetails' ||
      tab === 'additionalCharges' ||
      tab === 'payeeDetails'
    ) {
      this.activeTab = tab;
      this.cdr.markForCheck();
    }
  }

  get vendorDocuments(): any[] {
    const docs =
      this.selectedTripOption?.vendor?.documents ||
      this.selectedPaymentToVendorOption?.documents ||
      [];
    return Array.isArray(docs) ? docs.filter((d: any) => Boolean(d)) : [];
  }

  openVendorDocumentsDialog(): void {
    const docs = this.vendorDocuments;
    if (!docs.length) {
      this.utilityService.showWarn(this.t('info.noDocumentsFound', 'No documents found.'));
      return;
    }
    this.vendorDocsDialogVisible = true;
    this.selectVendorDoc(docs[0]);
    this.cdr.markForCheck();
  }

  closeVendorDocumentsDialog(): void {
    this.vendorDocsDialogVisible = false;
    this.activeVendorDoc = null;
    this.activeVendorDocUrl = '';
    this.activeVendorDocSafeUrl = null;
    this.activeVendorDocKind = 'other';
    this.cdr.markForCheck();
  }

  selectVendorDoc(doc: any): void {
    this.activeVendorDoc = doc || null;
    const url = doc?.signedUrl || '';
    this.activeVendorDocUrl = url;
    this.activeVendorDocKind = this.resolveVendorDocKind(doc, url);
    this.activeVendorDocSafeUrl =
      url && (this.activeVendorDocKind === 'pdf' || this.activeVendorDocKind === 'embed')
        ? this.sanitizer.bypassSecurityTrustResourceUrl(url)
        : null;
    this.cdr.markForCheck();
  }

  private getDocExtension(doc: any, url: string): string {
    const candidates = [
      url.split('?')[0].split('#')[0],
      String(doc?.attachmentUrl || '').split('?')[0].split('#')[0],
      String(doc?.documentNumber || '')
    ];
    for (const candidate of candidates) {
      const dotIdx = candidate.lastIndexOf('.');
      if (dotIdx !== -1 && dotIdx < candidate.length - 1) {
        return candidate.slice(dotIdx + 1).toLowerCase();
      }
    }
    return '';
  }

  private resolveVendorDocKind(doc: any, url: string): 'image' | 'pdf' | 'embed' | 'other' {
    if (!url) return 'other';
    const ext = this.getDocExtension(doc, url);
    const docType = String(doc?.documentType || '').toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(ext) || docType === 'image') {
      return 'image';
    }
    if (ext === 'pdf' || docType === 'pdf') {
      return 'pdf';
    }
    if (['txt', 'csv', 'xml', 'json', 'html', 'htm'].includes(ext)) {
      return 'embed';
    }
    return 'other';
  }

  getDocBadgeIcon(doc: any): string {
    const ext = this.getDocExtension(doc, doc?.signedUrl || '');
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(ext)) return 'pi-image';
    if (ext === 'pdf') return 'pi-file-pdf';
    if (['xls', 'xlsx', 'csv'].includes(ext)) return 'pi-file-excel';
    if (['doc', 'docx'].includes(ext)) return 'pi-file-word';
    return 'pi-file';
  }

  getVendorDocFileName(doc: any): string {
    const pathSource = String(doc?.attachmentUrl || doc?.signedUrl || '');
    const cleanPath = pathSource.split('?')[0].split('#')[0];
    const lastSegment = cleanPath.split('/').pop();
    if (lastSegment) {
      return lastSegment;
    }
    return doc?.documentNumber || doc?.documentType || 'document';
  }

  openVendorDocInNewTab(doc: any): void {
    const url = doc?.signedUrl || '';
    if (!url) {
      this.utilityService.showWarn(this.t('info.noPreviewAvailable', 'No preview available.'));
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  downloadVendorDoc(doc: any): void {
    const url = doc?.signedUrl || '';
    if (!url) {
      this.utilityService.showWarn(this.t('info.noPreviewAvailable', 'No preview available.'));
      return;
    }
    const fileName = this.getVendorDocFileName(doc);
    fetch(url)
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch document');
        return res.blob();
      })
      .then(blob => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      })
      .catch(() => {
        window.open(url, '_blank', 'noopener,noreferrer');
      });
  }

  onSubmit(isSaveAndPay: boolean = false): void {
    this.formSubmitted = true;
    const formRaw = this.form.getRawValue();

    if (this.form.invalid || !formRaw.tripId) {
      this.form.markAllAsTouched();
      if (!formRaw.tripId) {
        this.collapsedSections.tripDetails = false;
      }
      if (this.form.get('voucherDate')?.invalid || this.form.invalid) {
        this.collapsedSections.advanceHireDetails = false;
      }
      if (this.formViewMode === 'tabs') {
        if (!formRaw.tripId || this.form.get('tripId')?.invalid) {
          this.activeTab = 'tripDetails';
        } else if (
          ['voucherDate', 'totalAdvance', 'tdsPercent', 'advanceTdsAmount', 'paidAdvance', 'advanceAmount'].some(
            ctrl => this.form.get(ctrl)?.invalid
          )
        ) {
          this.activeTab = 'advanceHireDetails';
        }
      }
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
      additionCharges: (formRaw.additionCharges || [])
        .filter((ch: any) => ch.additionId || Number(ch.amount) > 0 || String(ch.remark || '').trim())
        .map((ch: any) => ({
          ...ch,
          amount: Number(ch.amount) || 0,
          remark: String(ch.remark || '').trim()
        })),
      deductionCharges: (formRaw.deductionCharges || [])
        .filter((ch: any) => ch.deductionId || Number(ch.amount) > 0 || String(ch.remark || '').trim())
        .map((ch: any) => ({
          ...ch,
          amount: Number(ch.amount) || 0,
          remark: String(ch.remark || '').trim()
        })),
      vendorId: formRaw.paymentToId,
      vendorName: paymentToVendorName,
      paymentToName: paymentToVendorName,
      totalAddition: this.totalAddition,
      totalDeduction: this.totalDeduction,
      netCharges: this.netCharges,
      tripNumber: this.selectedTripOption?.tripNumber || this.form.get('tripId')?.value,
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
