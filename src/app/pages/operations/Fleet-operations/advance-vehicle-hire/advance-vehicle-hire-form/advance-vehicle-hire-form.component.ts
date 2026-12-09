import { Component, OnInit, OnDestroy, OnChanges, SimpleChanges, Input, inject, ChangeDetectorRef, ViewEncapsulation } from '@angular/core';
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
  ChargeRow,
  DeductionRow
} from '../advance-vehicle-hire.service';

type FormSectionKey = 'tripDetails' | 'previousPayments' | 'chargesAndDeductions' | 'bankDetails';
type TabSectionKey = 'chargesAndDeductions' | 'paymentHistory' | 'bankDetails';
type FormViewMode = 'tabs' | 'list';

interface BankAccountOption {
  id: string;
  label: string;
  accountNumber: string;
  bankName: string;
  ifscCode: string;
  branchName: string;
}

interface PreviousPaymentLineView {
  id: string;
  paymentMode: string;
  bankAccountId: string | null;
  bankAccountLabel: string;
  bankIfscCode: string;
  paymentDate: string | Date | null;
  amount: number;
  referenceNumber: string;
  remark: string;
  paidBy: string;
  bankAccount?: any;
}

interface PreviousPaymentBatchView {
  id: string;
  dealNumber: string;
  paymentDate: string | Date | null;
  totalPaidAmount: number;
  remark: string;
  createdBy: string;
  createdAt: string | Date | null;
  items: PreviousPaymentLineView[];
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
  freightDealAmount: number | null;
  tdsAmount: number | null;
  additionalCharges: number | null;
  deductions: number | null;
  payableAmount: number | null;
  approvedAmount: number;
  amountPaid: number;
  amountToBePaid: number;
  hireSlipNo: string;
  dealDate: string | Date | null;
  dealStatus: string;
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
export class AdvanceVehicleHireFormComponent implements OnInit, OnDestroy, OnChanges {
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
  private editingRows = new Set<AbstractControl>();

  @Input() editId: string | null = null;
  @Input() tripId: string | null = null;
  @Input() isViewMode = false;
  @Input() viewOnly = false;
  @Input() showActions = true;

  form!: FormGroup;
  isEditMode = false;
  isSubmitting = false;
  formSubmitted = false;
  recordId: string | null = null;
  returnUrl: string = '/operations/fleet-operations/advance-vehicle-hire';

  // Selected Option caches for Lazy Dropdowns
  selectedVendorOption: any = null;
  selectedTripOption: any = null;
  private dealRecordData: any = null;
  bankAccountOptions: BankAccountOption[] = [];
  previousPaymentBatches: PreviousPaymentBatchView[] = [];
  previousPaymentItems: PreviousPaymentLineView[] = [];

  // Cached summary values for Charges & Deductions
  totalCharges = 0;
  totalDeduction = 0;
  netCharges = 0;
  formViewMode: FormViewMode = 'tabs';
  activeTab: TabSectionKey = 'chargesAndDeductions';

  // Vendor documents popup viewer state
  vendorDocsDialogVisible = false;
  activeVendorDoc: any = null;
  activeVendorDocUrl = '';
  activeVendorDocSafeUrl: SafeResourceUrl | null = null;
  activeVendorDocKind: 'image' | 'pdf' | 'embed' | 'other' = 'other';

  collapsedSections: Record<FormSectionKey, boolean> = {
    tripDetails: false,
    previousPayments: false,
    chargesAndDeductions: false,
    bankDetails: false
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

  readonly chargeItemPayload = {
    limit: 20,
    filters: {
      goodsService: { codeValue: 'Services' },
      itemType: { codeValue: 'Service' }
    },
    select: {
      id: true,
      itemName: true,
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

  get chargesArray(): FormArray {
    return this.form.get('charges') as FormArray;
  }

  get deductionsArray(): FormArray {
    return this.form.get('deductions') as FormArray;
  }

  get bankDetailsGroup(): FormGroup {
    return this.form.get('bankDetails') as FormGroup;
  }

  get totalPreviousPaidAmount(): number {
    if (this.previousPaymentItems.length > 0) {
      return this.roundAmount(
        this.previousPaymentItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
      );
    }
    if (this.previousPaymentBatches.length > 0) {
      return this.roundAmount(
        this.previousPaymentBatches.reduce((sum, batch) => sum + (Number(batch.totalPaidAmount) || 0), 0)
      );
    }
    return this.roundAmount(Number(this.form?.getRawValue()?.paidAmount ?? this.dealRecordData?.paidAmount ?? 0) || 0);
  }

  get hasPaymentHistory(): boolean {
    const paidAmount =
      Number(this.form?.getRawValue()?.paidAmount ?? this.dealRecordData?.paidAmount ?? 0) || 0;
    return this.previousPaymentItems.length > 0 || this.previousPaymentBatches.length > 0 || paidAmount > 0;
  }

  get isFormReadOnly(): boolean {
    return this.isViewMode || this.hasPaymentHistory;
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

    const freightDealAmount = trip?.finalBidAmount ?? trip?.freightAmount ?? trip?.dealAmount ?? trip?.hireAmount ?? null;
    const tdsAmount = trip?.tdsAmount ?? null;
    const additionalCharges =
      trip?.additionalChargesAmount ??
      (typeof trip?.additionalCharges === 'number' ? trip.additionalCharges : null);
    const deductions =
      trip?.deductionsAmount ??
      trip?.deductionAmount ??
      (typeof trip?.deductions === 'number' ? trip.deductions : null);
    const payableAmount = trip?.payableAmount ?? null;
    const approvedAmountVal = Number(this.dealRecordData?.approvedAmount ?? trip?.tripDeal?.approvedAmount ?? 0) || 0;
    const amountPaidVal = this.roundAmount(
      Number(
        formRaw.paidAmount ??
        this.dealRecordData?.paidAmount ??
        this.dealRecordData?.amountPaid ??
        trip?.tripDeal?.paidAmount ??
        trip?.paidAmount ??
        trip?.amountPaid ??
        trip?.totalPaidAmount ??
        0
      ) || 0
    );
    const finalDealAmt = Number(formRaw.finalDealAmount) || 0;
    const amountToBePaidVal =
      formRaw.balanceAmount !== undefined && formRaw.balanceAmount !== null
        ? this.roundAmount(Number(formRaw.balanceAmount) || 0)
        : (this.dealRecordData?.balanceAmount !== undefined && this.dealRecordData?.balanceAmount !== null
          ? this.roundAmount(Number(this.dealRecordData.balanceAmount) || 0)
          : this.roundAmount(finalDealAmt - amountPaidVal));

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
      freightDealAmount: freightDealAmount != null ? Number(freightDealAmount) : null,
      tdsAmount: tdsAmount != null ? Number(tdsAmount) : null,
      additionalCharges: additionalCharges != null ? Number(additionalCharges) : null,
      deductions: deductions != null ? Number(deductions) : null,
      payableAmount: payableAmount != null ? Number(payableAmount) : null,
      approvedAmount: this.roundAmount(approvedAmountVal),
      amountPaid: this.roundAmount(amountPaidVal),
      amountToBePaid: amountToBePaidVal,
      hireSlipNo: this.dealRecordData?.dealNumber ?? this.dealRecordData?.hireSlipNo ?? trip?.hireSlipNo ?? trip?.hireSlipNumber ?? '',
      dealDate: this.dealRecordData?.dealDate ?? this.dealRecordData?.createdAt ?? trip?.dealDate ?? null,
      dealStatus: this.dealRecordData?.status?.codeValue ?? this.dealRecordData?.dealStatus ?? trip?.dealStatus ?? ''
    };
  }

  ngOnInit(): void {
    this.initForm();
    this.resolveRouteParams();
  }

  ngOnChanges(changes: SimpleChanges): void {
    const viewChanged =
      (changes['isViewMode'] && !changes['isViewMode'].firstChange) ||
      (changes['viewOnly'] && !changes['viewOnly'].firstChange);

    if (viewChanged) {
      this.isViewMode = Boolean(this.isViewMode || this.viewOnly);
      if (this.form) {
        this.syncFormReadOnlyState();
        this.cdr.markForCheck();
      }
    }

    if (changes['editId'] && !changes['editId'].firstChange) {
      const nextId = changes['editId'].currentValue || null;
      const nextTripId = changes['tripId']?.currentValue || this.tripId || null;
      if (nextId && nextId !== this.recordId) {
        this.recordId = nextId;
        this.loadExistingDeal(nextId, nextTripId);
      }
    } else if (changes['tripId'] && !changes['tripId'].firstChange) {
      const nextTripId = changes['tripId'].currentValue || null;
      if (nextTripId) {
        this.loadTripDealFromTrip(nextTripId);
      }
    }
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
      tripId: [null, Validators.required],
      voucherDate: [new Date(), Validators.required],

      freight: [0, [Validators.min(0)]],
      totalCharges: [{ value: 0, disabled: true }],
      totalDeduction: [{ value: 0, disabled: true }],
      totalDealAmount: [{ value: 0, disabled: true }],

      tdsPercentage: [{ value: null, disabled: true }, [Validators.min(0), Validators.max(100)]],
      tdsAmount: [{ value: 0, disabled: true }],
      finalDealAmount: [{ value: 0, disabled: true }],
      paidAmount: [{ value: 0, disabled: true }],
      balanceAmount: [{ value: 0, disabled: true }],

      remarks: [''],

      charges: this.fb.array([]),
      deductions: this.fb.array([]),

      bankDetails: this.fb.group({
        bankAccountId: [null],
        beneficiaryName: [{ value: '', disabled: true }],
        bankAccountNo: [{ value: '', disabled: true }],
        bankName: [{ value: '', disabled: true }],
        ifscCode: [{ value: '', disabled: true }]
      }),

      dueDate: [null]
    });

    this.chargesArray.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.recalculateDealTotals());

    this.deductionsArray.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.recalculateDealTotals());

    this.form.get('freight')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.recalculateDealTotals());

    this.form.get('tdsPercentage')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.recalculateDealTotals());
  }

  private resolveRouteParams(): void {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const mode = params['mode'];
      const hasInputView = Boolean(this.isViewMode || this.viewOnly);
      this.isViewMode = mode === 'view' || hasInputView;
      this.isEditMode = !this.isViewMode && mode === 'edit';
      this.recordId = params['id'] || this.editId || null;
      if (params['returnUrl']) {
        this.returnUrl = params['returnUrl'];
      }

      const state = window.history.state;
      const stateRow = !this.editId && state && state.row ? state.row : null;
      const resolvedTripId =
        params['tripId'] ||
        this.tripId ||
        stateRow?.tripId ||
        stateRow?.trip?.id ||
        null;

      if (resolvedTripId) {
        this.loadTripDealFromTrip(resolvedTripId, stateRow);
      } else if (this.recordId) {
        this.loadExistingDeal(this.recordId, null, stateRow);
      } else if (stateRow) {
        this.populateForm(stateRow);
      }

      this.syncFormReadOnlyState();
    });
  }

  private loadExistingDeal(dealId: string | null, tripId: string | null, fallbackDeal?: any): void {
    if (tripId) {
      this.loadTripDealFromTrip(tripId, fallbackDeal);
      return;
    }

    if (!dealId) {
      if (fallbackDeal) {
        this.populateForm(fallbackDeal);
      }
      return;
    }

    this.service.getAdvanceVehicleHireList({
      filters: { id: { in: [dealId] } },
      page: 1,
      limit: 1
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const list = Array.isArray(res?.data?.data)
            ? res.data.data
            : (Array.isArray(res?.data) ? res.data : []);
          const matchedDeal = list[0] || fallbackDeal || null;
          const resolvedTripId = matchedDeal?.tripId || matchedDeal?.trip?.id || null;
          if (resolvedTripId) {
            this.loadTripDealFromTrip(resolvedTripId, matchedDeal);
          } else if (matchedDeal) {
            this.populateForm(matchedDeal);
          }
        },
        error: () => {
          if (fallbackDeal) {
            this.populateForm(fallbackDeal);
          }
        }
      });
  }

  private loadTripDealFromTrip(tripId: string, fallbackDeal?: any): void {
    this.fetchAndApplyTripDetail(tripId, true, undefined, fallbackDeal);
  }

  private populateForm(data: any): void {
    this.dealRecordData = data || null;
    if (data?.id && !this.recordId) {
      this.recordId = data.id;
    }
    const bankInfo = data.bankDetails || {};
    const bankAcc = data.bankAccount || {};
    const bankAccountId =
      bankInfo.bankAccountId ||
      data.bankAccountId ||
      bankAcc.id ||
      bankInfo.bankAccountNo ||
      data.bankAccountNo ||
      bankAcc.accountNumber ||
      null;
    const beneficiaryName =
      bankInfo.beneficiaryName ||
      data.beneficiaryName ||
      bankAcc.beneficiaryName ||
      data.vendor?.name ||
      data.trip?.vendor?.name ||
      '';
    const bankAccountNo =
      bankInfo.bankAccountNo ||
      data.bankAccountNo ||
      bankAcc.accountNumber ||
      '';
    const bankName =
      bankInfo.bankName ||
      data.bankName ||
      bankAcc.bankName?.codeValue ||
      (typeof bankAcc.bankName === 'string' ? bankAcc.bankName : '') ||
      '';
    const ifscCode =
      bankInfo.ifscCode ||
      data.ifscCode ||
      bankAcc.ifscCode ||
      '';

    const paidAmountVal = this.roundAmount(
      Number(
        data.paidAmount ??
        data.amountPaid ??
        data.trip?.paidAmount ??
        data.trip?.amountPaid ??
        data.trip?.totalPaidAmount ??
        0
      ) || 0
    );
    const finalDealVal = this.roundAmount(
      Number(data.finalDealAmount ?? data.payeeAmount ?? 0) || 0
    );
    const balanceAmountVal =
      data.balanceAmount !== undefined && data.balanceAmount !== null
        ? this.roundAmount(Number(data.balanceAmount) || 0)
        : this.roundAmount(finalDealVal - paidAmountVal);

    this.form.patchValue({
      id: data.id || null,
      voucherNo: data.voucherNo || '',
      tripId: data.tripId || data.trip?.id || null,
      voucherDate: data.voucherDate ? new Date(data.voucherDate) : new Date(),

      freight: data.freight ?? data.totalAdvance ?? null,
      totalCharges: data.totalCharges ?? data.totalAddition ?? 0,
      totalDeduction: data.totalDeduction ?? 0,
      totalDealAmount: data.totalDealAmount ?? 0,

      tdsPercentage: data.tdsPercentage ?? data.tdsPercent ?? null,
      tdsAmount: data.tdsAmount ?? data.totalTdsAmount ?? 0,
      finalDealAmount: finalDealVal,
      paidAmount: paidAmountVal,
      balanceAmount: balanceAmountVal,

      remarks: data.remarks || '',
      bankDetails: {
        bankAccountId,
        beneficiaryName,
        bankAccountNo,
        bankName,
        ifscCode
      },
      dueDate: data.dueDate ? new Date(data.dueDate) : null
    }, { emitEvent: false });

    const rowVendor = data.vendor || data.trip?.vendor;
    if (rowVendor?.bankDetails?.length) {
      this.applyVendorDetails(rowVendor, bankAccountId, false);
    } else if (bankAccountNo || bankAccountId) {
      const bankOptId = bankAccountId || bankAccountNo || '';
      const label = bankName
        ? `${bankAccountNo || ''} (${bankName})`
        : (bankAccountNo || '');
      this.bankAccountOptions = [{
        id: bankOptId,
        label,
        accountNumber: bankAccountNo,
        bankName,
        ifscCode,
        branchName: ''
      }];
    }

    const vendorId = data.vendorId || data.paymentToId || rowVendor?.id || null;
    const vendorName = data.vendorName || data.paymentToName || rowVendor?.nameCode || rowVendor?.name || '';
    if (vendorName || vendorId) {
      this.selectedVendorOption = rowVendor
        ? { ...rowVendor, nameCode: rowVendor.nameCode || vendorName }
        : { id: vendorId, nameCode: vendorName };
    }

    const rowTrip = data.trip;
    const tripId = data.tripId || rowTrip?.id;
    if (rowTrip) {
      this.selectedTripOption = rowTrip;
    } else if (data.tripNumber || tripId) {
      this.selectedTripOption = {
        id: tripId,
        tripNumber: data.tripNumber,
        startDate: data.tripDate,
        vehicleNumber: data.vehicleNo,
        vendor: rowVendor
      };
    }
    if (tripId && !rowTrip?.vendor) {
      this.fetchAndApplyTripDetail(tripId, false);
    }

    const rawPayments: any[] =
      Array.isArray(data.payments) && data.payments.length > 0
        ? data.payments
        : Array.isArray(data.tripDeal?.payments) && data.tripDeal.payments.length > 0
          ? data.tripDeal.payments
          : Array.isArray(data.trip?.tripDeal?.payments) && data.trip.tripDeal.payments.length > 0
            ? data.trip.tripDeal.payments
            : Array.isArray(data.trip?.payments)
              ? data.trip.payments
              : [];
    const history = this.extractPaymentHistory(rawPayments);
    this.previousPaymentBatches = history.batches;
    this.previousPaymentItems = history.flatItems;
    if (this.previousPaymentItems.length === 0 && this.activeTab === 'paymentHistory') {
      this.activeTab = 'chargesAndDeductions';
    }

    this.editingRows.clear();

    // Populate Charges & Deductions arrays (supports both new and legacy payloads)
    this.chargesArray.clear({ emitEvent: false });
    const chargeRows: ChargeRow[] = Array.isArray(data.charges) && data.charges.length
      ? data.charges.map((ch: any) => ({
        id: ch.id,
        itemId: ch.itemId ?? ch.additionId ?? null,
        itemName: ch.item?.itemName ?? ch.itemName ?? ch.additionName ?? ch.item?.nameCode ?? '',
        amount: ch.amount ?? 0,
        remark: ch.remark || ''
      }))
      : (Array.isArray(data.additionCharges) ? data.additionCharges : [])
        .filter((ch: any) => ch.additionId || Number(ch.amount) > 0 || String(ch.remark || '').trim())
        .map((ch: any) => ({
          id: ch.id,
          itemId: ch.additionId ?? null,
          itemName: ch.item?.itemName ?? ch.additionName ?? '',
          amount: ch.amount ?? 0,
          remark: ch.remark || ''
        }));
    chargeRows.forEach(item => this.addChargeRow(item, false));

    this.deductionsArray.clear({ emitEvent: false });
    const deductionRows: DeductionRow[] = Array.isArray(data.deductions) && data.deductions.length
      ? data.deductions.map((d: any) => ({
        id: d.id,
        slaMasterId: d.slaMasterId ?? d.deductionId ?? null,
        slaMasterName:
          d.slaMaster?.KPI?.codeValue ??
          d.slaMasterName ??
          d.deductionName ??
          d.slaMaster?.nameCode ??
          '',
        amount: d.amount ?? 0,
        remark: d.remark || ''
      }))
      : (Array.isArray(data.deductionCharges) ? data.deductionCharges : [])
        .filter((d: any) => d.deductionId || Number(d.amount) > 0 || String(d.remark || '').trim())
        .map((d: any) => ({
          id: d.id,
          slaMasterId: d.deductionId ?? null,
          slaMasterName: d.slaMaster?.KPI?.codeValue ?? d.deductionName ?? '',
          amount: d.amount ?? 0,
          remark: d.remark || ''
        }));
    deductionRows.forEach(item => this.addDeductionRow(item, false));

    this.recalculateDealTotals(true);

    this.syncFormReadOnlyState();
    this.cdr.markForCheck();
  }

  addChargeRow(item?: ChargeRow, startEditing: boolean = true): void {
    const group = this.fb.group({
      id: [item?.id || null],
      itemId: [item?.itemId || null, Validators.required],
      itemName: [item?.itemName || ''],
      amount: [item?.amount ?? null, [Validators.required, Validators.min(0.01)]],
      remark: [item?.remark || '']
    });

    if (this.isFormReadOnly) {
      group.disable({ emitEvent: false });
    } else if (startEditing) {
      this.editingRows.add(group);
    }

    this.chargesArray.push(group);
    this.recalculateDealTotals();
  }

  removeChargeRow(index: number): void {
    const row = this.chargesArray.at(index);
    if (row) {
      this.editingRows.delete(row);
    }
    this.chargesArray.removeAt(index);
    this.recalculateDealTotals();
  }

  onChargeItemSelect(index: number, option: any): void {
    const row = this.chargesArray.at(index);
    const selectedId = option?.id ?? row?.get('itemId')?.value ?? null;

    if (selectedId && this.isDuplicateRowId(this.chargesArray, 'itemId', selectedId, index)) {
      row?.patchValue({ itemId: null, itemName: '' });
      this.utilityService.showWarn(
        this.t('errorMessages.duplicateChargeItem', 'Duplicate charge item is not allowed.')
      );
      this.cdr.markForCheck();
      return;
    }

    const itemName = option?.itemName || option?.nameCode || '';
    row?.patchValue({ itemName }, { emitEvent: false });
    this.cdr.markForCheck();
  }

  private readonly chargeOptionCache = new WeakMap<AbstractControl, { id: string; itemName: string; nameCode: string }>();

  getChargeSelectedOption(ctrl: any): any {
    const val = ctrl?.getRawValue ? ctrl.getRawValue() : ctrl?.value;
    if (!val?.itemId || !val?.itemName) {
      if (ctrl) this.chargeOptionCache.delete(ctrl);
      return null;
    }
    const id = String(val.itemId);
    const itemName = String(val.itemName);
    const cached = this.chargeOptionCache.get(ctrl);
    if (cached && cached.id === id && cached.itemName === itemName) {
      return cached;
    }
    const next = { id, itemName, nameCode: itemName };
    this.chargeOptionCache.set(ctrl, next);
    return next;
  }

  addDeductionRow(item?: DeductionRow, startEditing: boolean = true): void {
    const group = this.fb.group({
      id: [item?.id || null],
      slaMasterId: [item?.slaMasterId || null, Validators.required],
      slaMasterName: [item?.slaMasterName || ''],
      amount: [item?.amount ?? null, [Validators.required, Validators.min(0.01)]],
      remark: [item?.remark || '']
    });

    if (this.isFormReadOnly) {
      group.disable({ emitEvent: false });
    } else if (startEditing) {
      this.editingRows.add(group);
    }

    this.deductionsArray.push(group);
    this.recalculateDealTotals();
  }

  removeDeductionRow(index: number): void {
    const row = this.deductionsArray.at(index);
    if (row) {
      this.editingRows.delete(row);
    }
    this.deductionsArray.removeAt(index);
    this.recalculateDealTotals();
  }

  onDeductionSelect(index: number, option: any): void {
    const row = this.deductionsArray.at(index);
    const selectedId = option?.id ?? row?.get('slaMasterId')?.value ?? null;

    if (selectedId && this.isDuplicateRowId(this.deductionsArray, 'slaMasterId', selectedId, index)) {
      row?.patchValue({ slaMasterId: null, slaMasterName: '' });
      this.utilityService.showWarn(
        this.t('errorMessages.duplicateDeduction', 'Duplicate deduction is not allowed.')
      );
      this.cdr.markForCheck();
      return;
    }

    const slaMasterName =
      option?.KPI?.codeValue ||
      option?.nameCode ||
      option?.name ||
      option?.displayLabel ||
      '';
    row?.patchValue({ slaMasterName }, { emitEvent: false });
    this.cdr.markForCheck();
  }

  private isDuplicateRowId(
    array: FormArray,
    idField: string,
    candidateId: string,
    excludeIndex: number
  ): boolean {
    const target = String(candidateId).trim();
    if (!target) return false;
    return array.controls.some((ctrl, idx) => {
      if (idx === excludeIndex) return false;
      const val = ctrl.getRawValue ? ctrl.getRawValue() : ctrl.value;
      const existing = val?.[idField];
      return existing != null && String(existing).trim() === target;
    });
  }

  private hasDuplicateRowIds(array: FormArray, idField: string): boolean {
    const seen = new Set<string>();
    for (const ctrl of array.controls) {
      const val = ctrl.getRawValue ? ctrl.getRawValue() : ctrl.value;
      const id = val?.[idField];
      if (id != null && String(id).trim() !== '') {
        const key = String(id).trim();
        if (seen.has(key)) return true;
        seen.add(key);
      }
    }
    return false;
  }

  isDuplicateChargeRow(index: number): boolean {
    const row = this.chargesArray.at(index);
    const id = row?.get('itemId')?.value;
    return Boolean(id && this.isDuplicateRowId(this.chargesArray, 'itemId', id, index));
  }

  isDuplicateDeductionRow(index: number): boolean {
    const row = this.deductionsArray.at(index);
    const id = row?.get('slaMasterId')?.value;
    return Boolean(id && this.isDuplicateRowId(this.deductionsArray, 'slaMasterId', id, index));
  }

  isRowEditing(row: AbstractControl): boolean {
    return !this.isFormReadOnly && this.editingRows.has(row);
  }

  editRow(row: AbstractControl): void {
    if (this.isFormReadOnly) return;
    this.editingRows.add(row);
    this.cdr.markForCheck();
  }

  confirmChargeRow(index: number): void {
    this.confirmRow(
      this.chargesArray,
      index,
      'itemId',
      'errorMessages.duplicateChargeItem',
      'Duplicate charge item is not allowed.',
      'errorMessages.chargeRowMandatory',
      'Please select Charge Item and enter Amount, or delete the incomplete charge row.'
    );
  }

  confirmDeductionRow(index: number): void {
    this.confirmRow(
      this.deductionsArray,
      index,
      'slaMasterId',
      'errorMessages.duplicateDeduction',
      'Duplicate deduction is not allowed.',
      'errorMessages.deductionRowMandatory',
      'Please select Deduction and enter Amount, or delete the incomplete deduction row.'
    );
  }

  private confirmRow(
    array: FormArray,
    index: number,
    idField: string,
    duplicateKey: string,
    duplicateFallback: string,
    mandatoryKey: string,
    mandatoryFallback: string
  ): void {
    const row = array.at(index);
    if (!row) return;
    const val = row.getRawValue ? row.getRawValue() : row.value;
    const id = val?.[idField];
    const hasId = Boolean(id && String(id).trim() !== '');

    if (hasId && this.isDuplicateRowId(array, idField, String(id), index)) {
      row.get(idField)?.markAsTouched();
      this.utilityService.showWarn(this.t(duplicateKey, duplicateFallback));
      this.cdr.markForCheck();
      return;
    }

    if (!hasId || this.isAmountMissingValue(val?.amount)) {
      row.get(idField)?.markAsTouched();
      row.get('amount')?.markAsTouched();
      this.utilityService.showWarn(this.t(mandatoryKey, mandatoryFallback));
      this.cdr.markForCheck();
      return;
    }

    this.editingRows.delete(row);
    this.recalculateDealTotals();
  }

  private isAmountMissingValue(amount: any): boolean {
    return amount === null || amount === undefined || String(amount).trim() === '' || Number(amount) <= 0;
  }

  private isRowIncomplete(ctrl: AbstractControl, idField: string): boolean {
    const val = ctrl.getRawValue ? ctrl.getRawValue() : ctrl.value;
    const id = val?.[idField];
    const hasId = Boolean(id && String(id).trim() !== '');
    return !hasId || this.isAmountMissingValue(val?.amount);
  }

  private hasIncompleteRows(array: FormArray, idField: string): boolean {
    let incomplete = false;
    array.controls.forEach(ctrl => {
      if (this.isRowIncomplete(ctrl, idField)) {
        ctrl.get(idField)?.markAsTouched();
        ctrl.get('amount')?.markAsTouched();
        this.editingRows.add(ctrl);
        incomplete = true;
      }
    });
    return incomplete;
  }

  isChargeTypeMissing(index: number): boolean {
    const row = this.chargesArray.at(index);
    if (!row) return false;
    const ctrl = row.get('itemId');
    const val = ctrl?.value;
    return Boolean((ctrl?.touched || this.formSubmitted) && (!val || String(val).trim() === ''));
  }

  isDeductionTypeMissing(index: number): boolean {
    const row = this.deductionsArray.at(index);
    if (!row) return false;
    const ctrl = row.get('slaMasterId');
    const val = ctrl?.value;
    return Boolean((ctrl?.touched || this.formSubmitted) && (!val || String(val).trim() === ''));
  }

  isChargeAmountMissing(index: number): boolean {
    const row = this.chargesArray.at(index);
    if (!row) return false;
    const amountCtrl = row.get('amount');
    return Boolean((amountCtrl?.touched || this.formSubmitted) && this.isAmountMissingValue(amountCtrl?.value));
  }

  isDeductionAmountMissing(index: number): boolean {
    const row = this.deductionsArray.at(index);
    if (!row) return false;
    const amountCtrl = row.get('amount');
    return Boolean((amountCtrl?.touched || this.formSubmitted) && this.isAmountMissingValue(amountCtrl?.value));
  }

  onChargeAmountInput(row: AbstractControl, value: any): void {
    const num = value !== null && value !== undefined && value !== '' ? Number(value) : null;
    row.get('amount')?.setValue(num, { emitEvent: false });
    this.recalculateDealTotals();
  }

  private readonly deductionOptionCache = new WeakMap<
    AbstractControl,
    { id: string; displayLabel: string; KPI: { codeValue: string } }
  >();

  getDeductionSelectedOption(ctrl: any): any {
    const val = ctrl?.getRawValue ? ctrl.getRawValue() : ctrl?.value;
    if (!val?.slaMasterId || !val?.slaMasterName) {
      if (ctrl) this.deductionOptionCache.delete(ctrl);
      return null;
    }
    const id = String(val.slaMasterId);
    const label = String(val.slaMasterName);
    const cached = this.deductionOptionCache.get(ctrl);
    if (cached && cached.id === id && cached.displayLabel === label) {
      return cached;
    }
    const next = {
      id,
      displayLabel: label,
      KPI: { codeValue: label }
    };
    this.deductionOptionCache.set(ctrl, next);
    return next;
  }

  onDealFieldInput(field: 'freight' | 'tdsPercentage', value: any): void {
    const num = value !== null && value !== undefined && value !== '' ? Number(value) : null;
    this.form.get(field)?.setValue(num, { emitEvent: false });
    this.recalculateDealTotals();
  }

  recalculateDealTotals(preserveDirectBalance: boolean = false): void {
    let chargesSum = 0;
    let deductionSum = 0;

    this.chargesArray.controls.forEach(ctrl => {
      const val = ctrl.getRawValue ? ctrl.getRawValue() : ctrl.value;
      chargesSum += Number(val.amount) || 0;
    });

    this.deductionsArray.controls.forEach(ctrl => {
      const val = ctrl.getRawValue ? ctrl.getRawValue() : ctrl.value;
      deductionSum += Number(val.amount) || 0;
    });

    const totalCharges = this.roundAmount(chargesSum);
    const totalDeduction = this.roundAmount(deductionSum);
    const netCharges = this.roundAmount(totalCharges - totalDeduction);

    const formRaw = this.form.getRawValue();
    const freight = Number(formRaw.freight) || 0;
    const totalDealAmount = this.roundAmount(freight + totalCharges - totalDeduction);
    const tdsPct = Number(formRaw.tdsPercentage) || 0;
    const tdsAmount = this.roundAmount((Math.max(0, totalDealAmount) * tdsPct) / 100);
    const finalDealAmount = this.roundAmount(totalDealAmount - tdsAmount);
    const paidAmount = this.roundAmount(Number(formRaw.paidAmount) || 0);
    const hasDirectBalance =
      preserveDirectBalance &&
      this.dealRecordData?.balanceAmount !== undefined &&
      this.dealRecordData?.balanceAmount !== null;
    const balanceAmount = hasDirectBalance
      ? this.roundAmount(Number(this.dealRecordData.balanceAmount) || 0)
      : this.roundAmount(finalDealAmount - paidAmount);

    this.totalCharges = totalCharges;
    this.totalDeduction = totalDeduction;
    this.netCharges = netCharges;

    this.form.patchValue({
      totalCharges,
      totalDeduction,
      totalDealAmount,
      tdsAmount,
      finalDealAmount,
      paidAmount,
      balanceAmount
    }, { emitEvent: false });

    this.cdr.markForCheck();
  }

  private roundAmount(value: number): number {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  private toApiDateTimeString(val: Date | string | null | undefined): string | null {
    if (!val) return null;
    const d = val instanceof Date ? val : new Date(val);
    if (isNaN(d.getTime())) return null;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} 00:00:00`;
  }

  private parseApiDate(val: Date | string | null | undefined): Date | null {
    if (!val) return null;
    if (val instanceof Date) {
      return isNaN(val.getTime()) ? null : val;
    }
    const raw = String(val).trim();
    if (!raw) return null;
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if (dateOnlyMatch) {
      return new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]));
    }
    const normalized = raw.includes(' ') && !raw.includes('T') ? raw.replace(' ', 'T') : raw;
    const parsed = new Date(normalized);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  isNetBankingModeValue(mode: unknown): boolean {
    const compact = String(mode || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
    return compact === 'netbanking' || compact === 'banktransfer' || compact === 'bank';
  }

  private mapBankAccountOption(b: any): BankAccountOption {
    const accountNumber = b?.accountNumber || '';
    const bankName =
      b?.bankName?.codeValue ||
      b?.bankNameLabel ||
      (typeof b?.bankName === 'string' ? b.bankName : '') ||
      '';
    const branchName = b?.branchName || '';
    const suffix = bankName || branchName;
    const label = suffix ? `${accountNumber} (${suffix})` : accountNumber;
    return {
      id: b?.id || accountNumber,
      label,
      accountNumber,
      bankName,
      ifscCode: b?.ifscCode || '',
      branchName
    };
  }

  private buildBankAccountOptions(bankDetails: any[]): BankAccountOption[] {
    if (!Array.isArray(bankDetails)) return [];
    return bankDetails
      .filter((b: any) => b && (b.id || b.accountNumber))
      .map((b: any) => this.mapBankAccountOption(b));
  }

  private extractPaymentHistory(rawPayments: any[]): {
    batches: PreviousPaymentBatchView[];
    flatItems: PreviousPaymentLineView[];
  } {
    const batches: PreviousPaymentBatchView[] = [];
    const flatItems: PreviousPaymentLineView[] = [];

    if (!Array.isArray(rawPayments) || rawPayments.length === 0) {
      return { batches, flatItems };
    }

    rawPayments.forEach((entry: any, batchIndex: number) => {
      if (!entry) return;

      const mapChildLine = (child: any, fallbackDate: any, batchRemark?: string, createdBy?: string): PreviousPaymentLineView => {
        const mappedFromChild = child?.bankAccount ? this.mapBankAccountOption(child.bankAccount) : null;
        const bankAccountId = child?.bankAccountId || child?.bankAccount?.id || null;
        const matchedOpt =
          mappedFromChild ||
          (bankAccountId ? this.bankAccountOptions.find(opt => opt.id === bankAccountId) || null : null);
        const paymentMode = String(child?.paymentMode || child?.mode || '').trim();
        return {
          id: child?.id || '',
          paymentMode,
          bankAccountId,
          bankAccountLabel: matchedOpt?.label || '',
          bankIfscCode: matchedOpt?.ifscCode || child?.bankAccount?.ifscCode || '',
          paymentDate: this.parseApiDate(child?.paymentDate ?? fallbackDate ?? null) || child?.paymentDate || fallbackDate || null,
          amount: this.roundAmount(Number(child?.amount) || 0),
          referenceNumber: child?.referenceNumber ? String(child.referenceNumber) : '',
          remark: String(child?.remark || batchRemark || '').trim(),
          paidBy: String(child?.createdBy || createdBy || '').trim(),
          bankAccount: child?.bankAccount || null
        };
      };

      if (Array.isArray(entry.payments)) {
        const batchRemark = String(entry.remark || '').trim();
        const batchCreatedBy = String(entry.createdBy || '').trim();
        const items = entry.payments
          .filter((c: any) => Boolean(c))
          .map((c: any) => mapChildLine(c, entry.paymentDate, batchRemark, batchCreatedBy));
        const itemsSum = this.roundAmount(items.reduce((sum: number, item: PreviousPaymentLineView) => sum + item.amount, 0));
        batches.push({
          id: entry.id || `batch-${batchIndex + 1}`,
          dealNumber: entry.dealNumber || '',
          paymentDate: this.parseApiDate(entry.paymentDate ?? null) || entry.paymentDate || null,
          totalPaidAmount: this.roundAmount(Number(entry.totalPaidAmount ?? itemsSum) || itemsSum),
          remark: batchRemark,
          createdBy: batchCreatedBy,
          createdAt: this.parseApiDate(entry.createdAt ?? null) || entry.createdAt || null,
          items
        });
        flatItems.push(...items);
        return;
      }

      const singleItem = mapChildLine(entry, entry.paymentDate, String(entry.remark || ''), String(entry.createdBy || ''));
      batches.push({
        id: entry.id || `batch-${batchIndex + 1}`,
        dealNumber: entry.dealNumber || '',
        paymentDate: singleItem.paymentDate,
        totalPaidAmount: singleItem.amount,
        remark: singleItem.remark,
        createdBy: String(entry.createdBy || '').trim(),
        createdAt: this.parseApiDate(entry.createdAt ?? null) || entry.createdAt || null,
        items: [singleItem]
      });
      flatItems.push(singleItem);
    });

    return { batches, flatItems };
  }

  private syncFormReadOnlyState(): void {
    if (!this.form) return;

    if (this.isFormReadOnly) {
      this.editingRows.clear();
      this.form.disable({ emitEvent: false });
      return;
    }

    const editableControls = ['id', 'tripId', 'voucherDate', 'freight', 'remarks', 'dueDate'];
    editableControls.forEach(name => {
      this.form.get(name)?.enable({ emitEvent: false });
    });
    this.bankDetailsGroup?.get('bankAccountId')?.enable({ emitEvent: false });
    this.chargesArray.enable({ emitEvent: false });
    this.deductionsArray.enable({ emitEvent: false });
  }

  private applyBankDetailToGroup(bank: BankAccountOption | null): void {
    this.bankDetailsGroup.patchValue({
      bankAccountId: bank?.id || null,
      bankAccountNo: bank?.accountNumber || '',
      bankName: bank?.bankName || '',
      ifscCode: bank?.ifscCode || ''
    }, { emitEvent: false });
  }

  private applyVendorDetails(vendor: any, preferredBankId?: string | null, overrideTds: boolean = true): void {
    if (!vendor) {
      this.bankAccountOptions = [];
      this.bankDetailsGroup.patchValue({
        bankAccountId: null,
        beneficiaryName: '',
        bankAccountNo: '',
        bankName: '',
        ifscCode: ''
      }, { emitEvent: false });
      if (overrideTds) {
        this.form.patchValue({ tdsPercentage: null }, { emitEvent: false });
      }
      this.recalculateDealTotals();
      return;
    }

    this.bankAccountOptions = this.buildBankAccountOptions(vendor.bankDetails || []);
    const selectedBank =
      (preferredBankId ? this.bankAccountOptions.find(opt => opt.id === preferredBankId) : null) ||
      this.bankAccountOptions[0] ||
      null;

    const rawTdsPct = typeof vendor?.tdsPercentage === 'object' && vendor?.tdsPercentage !== null
      ? vendor.tdsPercentage.codeValue
      : vendor?.tdsPercentage;
    const vendorTdsPct = rawTdsPct != null && rawTdsPct !== '' && !isNaN(Number(rawTdsPct))
      ? Number(rawTdsPct)
      : null;

    this.bankDetailsGroup.patchValue({
      bankAccountId: selectedBank?.id || null,
      beneficiaryName: vendor.name || '',
      bankAccountNo: selectedBank?.accountNumber || vendor.accountNumber || '',
      bankName: selectedBank?.bankName || (typeof vendor.bankName === 'string' ? vendor.bankName : '') || '',
      ifscCode: selectedBank?.ifscCode || vendor.ifscCode || ''
    }, { emitEvent: false });

    if (overrideTds || (this.form.get('tdsPercentage')?.value == null && vendorTdsPct !== null)) {
      this.form.patchValue({ tdsPercentage: vendorTdsPct }, { emitEvent: false });
    }
    this.recalculateDealTotals();
  }

  onBankAccountSelect(bankId: string | null): void {
    const selectedBank = bankId
      ? this.bankAccountOptions.find(opt => opt.id === bankId) || null
      : null;
    this.applyBankDetailToGroup(selectedBank);
    this.cdr.markForCheck();
  }

  onTripSelect(trip: any): void {
    this.tripDetailCancel$.next();
    this.selectedTripOption = trip || null;

    if (!trip?.id) {
      this.dealRecordData = null;
      this.selectedVendorOption = null;
      this.previousPaymentBatches = [];
      this.previousPaymentItems = [];
      if (this.activeTab === 'paymentHistory') {
        this.activeTab = 'chargesAndDeductions';
      }
      this.form.patchValue({ freight: 0, paidAmount: 0, balanceAmount: 0 }, { emitEvent: false });
      this.applyVendorDetails(null);
      this.syncFormReadOnlyState();
      this.cdr.markForCheck();
      return;
    }

    this.fetchAndApplyTripDetail(trip.id, true, trip);
  }

  private fetchAndApplyTripDetail(
    tripId: string,
    updateFormFields: boolean = true,
    fallbackTrip?: any,
    fallbackDeal?: any
  ): void {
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
            if (fallbackDeal) {
              this.populateForm(fallbackDeal);
            }
            this.cdr.markForCheck();
            return;
          }

          const tripDealObj = tripDetail?.tripDeal || null;
          const existingDeal = updateFormFields ? (tripDealObj || fallbackDeal || null) : null;
          if (existingDeal && (existingDeal.id || existingDeal.dealNumber || existingDeal.tripId)) {
            if (!this.isViewMode) {
              this.isEditMode = true;
            }
            this.recordId = existingDeal.id || this.recordId;
            this.populateForm({
              ...existingDeal,
              tripId: existingDeal.tripId || tripDetail.id,
              trip: tripDetail,
              vendor: tripDetail.vendor || existingDeal.vendor
            });
            return;
          }

          this.applyTripDetailData(tripDetail, updateFormFields);
        },
        error: (err: any) => {
          if (fallbackDeal) {
            this.populateForm(fallbackDeal);
          } else if (updateFormFields && fallbackTrip) {
            this.applyTripDetailData(fallbackTrip, true);
          }
          this.utilityService.showError(
            this.getServerErrorMessage(err, this.t('errorMessages.loadTripDetailsFailed', 'Failed to load trip details.'))
          );
          this.cdr.markForCheck();
        }
      });
  }

  private applyTripDetailData(trip: any, updateFormFields: boolean = true): void {
    this.selectedTripOption = trip || null;
    if (!trip) {
      this.cdr.markForCheck();
      return;
    }

    if (!updateFormFields) {
      if (trip.vendor?.bankDetails?.length) {
        const vendorOpts = this.buildBankAccountOptions(trip.vendor.bankDetails);
        if (vendorOpts.length) {
          this.bankAccountOptions = vendorOpts;
        }
      }
      this.cdr.markForCheck();
      return;
    }

    const freightVal = trip?.finalBidAmount ?? trip?.freightAmount ?? trip?.dealAmount ?? trip?.hireAmount ?? null;
    const tripPaidAmount = this.roundAmount(
      Number(trip?.paidAmount ?? trip?.amountPaid ?? trip?.totalPaidAmount ?? 0) || 0
    );
    this.form.patchValue({
      freight: freightVal != null ? Number(freightVal) : 0,
      paidAmount: tripPaidAmount
    }, { emitEvent: false });

    if (trip.vendor?.id) {
      const mappedVendor = {
        ...trip.vendor,
        nameCode: trip.vendor.nameCode || trip.vendor.name || trip.vendor.code || trip.vendor.id
      };
      this.selectedVendorOption = mappedVendor;
      this.applyVendorDetails(mappedVendor);
    } else {
      this.selectedVendorOption = null;
      this.applyVendorDetails(null);
    }

    const rawPayments: any[] = Array.isArray(trip.payments) ? trip.payments : [];
    const history = this.extractPaymentHistory(rawPayments);
    this.previousPaymentBatches = history.batches;
    this.previousPaymentItems = history.flatItems;
    if (this.previousPaymentItems.length === 0 && this.activeTab === 'paymentHistory') {
      this.activeTab = 'chargesAndDeductions';
    }

    this.syncFormReadOnlyState();
    this.cdr.markForCheck();
  }

  toggleSection(section: FormSectionKey): void {
    this.collapsedSections[section] = !this.collapsedSections[section];
    this.cdr.markForCheck();
  }

  onHorizontalWheelScroll(event: WheelEvent): void {
    const el = event.currentTarget as HTMLElement | null;
    if (!el || el.scrollWidth <= el.clientWidth) {
      return;
    }
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (delta !== 0) {
      el.scrollLeft += delta;
      event.preventDefault();
    }
  }

  isSectionCollapsed(section: FormSectionKey): boolean {
    return this.collapsedSections[section];
  }

  toggleFormViewMode(event?: Event): void {
    event?.stopPropagation();
    this.formViewMode = this.formViewMode === 'tabs' ? 'list' : 'tabs';
    this.cdr.markForCheck();
  }

  onTabChange(tab: string | number | undefined): void {
    if (tab === 'chargesAndDeductions' || tab === 'paymentHistory' || tab === 'bankDetails') {
      this.activeTab = tab;
      this.cdr.markForCheck();
    }
  }

  get vendorDocuments(): any[] {
    const docs =
      this.selectedTripOption?.vendor?.documents ||
      this.selectedVendorOption?.documents ||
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

  onSubmit(isSubmit: boolean = false): void {
    if (this.isFormReadOnly) {
      if (this.hasPaymentHistory) {
        this.utilityService.showWarn(
          this.t(
            'errorMessages.cannotModifyPaidDeal',
            'Cannot save or submit because payment has already been recorded.'
          )
        );
      }
      return;
    }

    this.formSubmitted = true;
    this.recalculateDealTotals();
    const formRaw = this.form.getRawValue();

    if (this.hasDuplicateRowIds(this.chargesArray, 'itemId')) {
      this.collapsedSections.chargesAndDeductions = false;
      if (this.formViewMode === 'tabs') {
        this.activeTab = 'chargesAndDeductions';
      }
      this.utilityService.showWarn(
        this.t('errorMessages.duplicateChargeItem', 'Duplicate charge item is not allowed.')
      );
      this.cdr.markForCheck();
      return;
    }

    if (this.hasIncompleteRows(this.chargesArray, 'itemId')) {
      this.collapsedSections.chargesAndDeductions = false;
      if (this.formViewMode === 'tabs') {
        this.activeTab = 'chargesAndDeductions';
      }
      this.utilityService.showWarn(
        this.t(
          'errorMessages.chargeRowMandatory',
          'Please select Charge Item and enter Amount, or delete the incomplete charge row.'
        )
      );
      this.cdr.markForCheck();
      return;
    }

    if (this.hasDuplicateRowIds(this.deductionsArray, 'slaMasterId')) {
      this.collapsedSections.chargesAndDeductions = false;
      if (this.formViewMode === 'tabs') {
        this.activeTab = 'chargesAndDeductions';
      }
      this.utilityService.showWarn(
        this.t('errorMessages.duplicateDeduction', 'Duplicate deduction is not allowed.')
      );
      this.cdr.markForCheck();
      return;
    }

    if (this.hasIncompleteRows(this.deductionsArray, 'slaMasterId')) {
      this.collapsedSections.chargesAndDeductions = false;
      if (this.formViewMode === 'tabs') {
        this.activeTab = 'chargesAndDeductions';
      }
      this.utilityService.showWarn(
        this.t(
          'errorMessages.deductionRowMandatory',
          'Please select Deduction and enter Amount, or delete the incomplete deduction row.'
        )
      );
      this.cdr.markForCheck();
      return;
    }

    if (this.form.invalid || !formRaw.tripId) {
      this.form.markAllAsTouched();
      if (!formRaw.tripId || this.form.get('tripId')?.invalid) {
        this.collapsedSections.tripDetails = false;
      }
      if (this.form.get('voucherDate')?.invalid || this.form.invalid) {
        this.collapsedSections.bankDetails = false;
      }
      if (this.formViewMode === 'tabs' && this.form.get('voucherDate')?.invalid) {
        this.activeTab = 'bankDetails';
      }
      this.utilityService.showWarn(this.t('errorMessages.fillRequiredFields', 'Please fill all required fields.'));
      this.cdr.markForCheck();
      return;
    }

    this.isSubmitting = true;
    const bankRaw = formRaw.bankDetails || {};
    const recordId = formRaw.id || this.recordId || null;

    const payload: AdvanceVehicleHireModel = {
      tripId: formRaw.tripId,
      voucherDate: this.toApiDateTimeString(formRaw.voucherDate) || this.toApiDateTimeString(new Date()) || '',

      freight: this.roundAmount(Number(formRaw.freight) || 0),
      totalCharges: this.roundAmount(Number(formRaw.totalCharges) || 0),
      totalDeduction: this.roundAmount(Number(formRaw.totalDeduction) || 0),
      totalDealAmount: this.roundAmount(Number(formRaw.totalDealAmount) || 0),

      tdsPercentage: this.roundAmount(Number(formRaw.tdsPercentage) || 0),
      tdsAmount: this.roundAmount(Number(formRaw.tdsAmount) || 0),
      finalDealAmount: this.roundAmount(Number(formRaw.finalDealAmount) || 0),
      paidAmount: this.roundAmount(Number(formRaw.paidAmount) || 0),
      balanceAmount: this.roundAmount(Number(formRaw.balanceAmount) || 0),

      remarks: String(formRaw.remarks || '').trim(),

      charges: (formRaw.charges || [])
        .filter((ch: any) => ch.itemId || Number(ch.amount) > 0 || String(ch.remark || '').trim())
        .map((ch: any) => ({
          itemId: ch.itemId || null,
          itemName: String(ch.itemName || '').trim(),
          amount: this.roundAmount(Number(ch.amount) || 0),
          remark: String(ch.remark || '').trim()
        })),

      deductions: (formRaw.deductions || [])
        .filter((d: any) => d.slaMasterId || Number(d.amount) > 0 || String(d.remark || '').trim())
        .map((d: any) => ({
          slaMasterId: d.slaMasterId || null,
          slaMasterName: String(d.slaMasterName || '').trim(),
          amount: this.roundAmount(Number(d.amount) || 0),
          remark: String(d.remark || '').trim()
        })),

      bankDetails: {
        bankAccountId: bankRaw.bankAccountId || null,
        beneficiaryName: String(bankRaw.beneficiaryName || '').trim(),
        bankAccountNo: String(bankRaw.bankAccountNo || '').trim(),
        bankName: String(bankRaw.bankName || '').trim(),
        ifscCode: String(bankRaw.ifscCode || '').trim()
      },

      dueDate: this.toApiDateTimeString(formRaw.dueDate),
      submit: isSubmit
    };

    this.service.saveAdvanceVehicleHire(payload, recordId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.isSubmitting = false;
          if (res?.status === 'error') {
            this.utilityService.showError(
              this.getServerErrorMessage(res, this.t('errorMessages.saveFailed', 'Failed to save Advance Vehicle Hire.'))
            );
            this.cdr.markForCheck();
            return;
          }
          const fallbackMsg = isSubmit
            ? this.t('dialogs.vendorDealSubmitted', 'Vendor deal submitted successfully.')
            : (this.isEditMode
              ? this.t('dialogs.vendorDealUpdated', 'Vendor deal updated successfully.')
              : this.t('dialogs.vendorDealSaved', 'Vendor deal saved successfully.'));
          const serverMessage = this.getServerSuccessMessage(res);
          this.utilityService.showSuccess(serverMessage || fallbackMsg);
          this.router.navigateByUrl(this.returnUrl || '/operations/fleet-operations/advance-vehicle-hire');
        },
        error: (err: any) => {
          this.isSubmitting = false;
          this.utilityService.showError(
            this.getServerErrorMessage(err, this.t('errorMessages.saveFailed', 'Failed to save Advance Vehicle Hire.'))
          );
          this.cdr.markForCheck();
        }
      });
  }

  private getServerSuccessMessage(res: any): string {
    const directMessage = Array.isArray(res?.message)
      ? res.message.join(', ')
      : res?.message;
    if (typeof directMessage === 'string' && directMessage.trim()) {
      return directMessage.trim();
    }

    const dataMessage = Array.isArray(res?.data?.message)
      ? res.data.message.join(', ')
      : res?.data?.message;
    if (typeof dataMessage === 'string' && dataMessage.trim()) {
      return dataMessage.trim();
    }

    return '';
  }

  private getServerErrorMessage(err: any, fallback: string): string {
    const bodyMessage = Array.isArray(err?.error?.message)
      ? err.error.message.join(', ')
      : err?.error?.message;
    if (typeof bodyMessage === 'string' && bodyMessage.trim()) {
      return bodyMessage.trim();
    }

    if (typeof err?.error?.error === 'string' && err.error.error.trim()) {
      return err.error.error.trim();
    }

    if (typeof err?.error === 'string' && err.error.trim()) {
      return err.error.trim();
    }

    const directMessage = Array.isArray(err?.message)
      ? err.message.join(', ')
      : err?.message;
    if (typeof directMessage === 'string' && directMessage.trim()) {
      return directMessage.trim();
    }

    return fallback;
  }

  onCancel(): void {
    this.router.navigateByUrl(this.returnUrl || '/operations/fleet-operations/advance-vehicle-hire');
  }
}
