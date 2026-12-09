import {
  Component,
  OnInit,
  OnDestroy,
  OnChanges,
  SimpleChanges,
  Input,
  inject,
  ChangeDetectorRef,
  ViewEncapsulation
} from '@angular/core';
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
  BalanceVehicleHireService,
  BalanceVehicleHireModel,
  BalancePaymentItem
} from '../balance-vehicle-hire.service';

type FormSectionKey = 'tripDetails' | 'previousPayments' | 'paymentDetails';
type TabSectionKey = 'paymentDetails' | 'previousPayments';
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
  freightDealAmount: number;
  tdsPercentage: number;
  tdsAmount: number;
  additionalCharges: number;
  deductions: number;
  totalDealAmount: number;
  payableAmount: number;
  approvedAmount: number;
  amountPaid: number;
  amountToBePaid: number;
  hireSlipNo: string;
  dealDate: string | Date | null;
  dueDate: string | Date | null;
  dealStatus: string;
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
    DialogModule,
    TabsModule,
    LazyDropdownComponent
  ],
  templateUrl: './balance-vehicle-hire-form.component.html',
  styleUrl: './balance-vehicle-hire-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class BalanceVehicleHireFormComponent implements OnInit, OnDestroy, OnChanges {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);
  private sanitizer = inject(DomSanitizer);
  readonly service = inject(BalanceVehicleHireService);
  private utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private destroy$ = new Subject<void>();
  private tripDetailCancel$ = new Subject<void>();

  @Input() editId: string | null = null;
  @Input() tripId: string | null = null;
  @Input() isViewMode = false;
  @Input() viewOnly = false;
  @Input() showActions = true;

  form!: FormGroup;
  isSubmitting = false;
  formSubmitted = false;
  isTripReadonly = false;
  recordId: string | null = null;
  returnUrl: string = '/operations/fleet-operations/balance-vehicle-hire';

  // Selected Option caches for Lazy Dropdowns
  selectedVendorOption: any = null;
  selectedTripOption: any = null;
  private dealRecordData: any = null;
  bankAccountOptions: BankAccountOption[] = [];
  previousPaymentBatches: PreviousPaymentBatchView[] = [];
  previousPaymentItems: PreviousPaymentLineView[] = [];
  private editingRows = new Set<AbstractControl>();

  // Balance & dynamic payment totals
  basePaidBeforeTable = 0;
  availableMaxBalance = 0;
  totalPaidAmount = 0;
  dynamicPaidAmount = 0;
  dynamicBalanceAmount = 0;
  isOverBalance = false;
  private remarkManuallyEdited = false;
  formViewMode: FormViewMode = 'tabs';
  activeTab: TabSectionKey = 'paymentDetails';

  // Vendor documents popup viewer state
  vendorDocsDialogVisible = false;
  activeVendorDoc: any = null;
  activeVendorDocUrl = '';
  activeVendorDocSafeUrl: SafeResourceUrl | null = null;
  activeVendorDocKind: 'image' | 'pdf' | 'embed' | 'other' = 'other';

  collapsedSections: Record<FormSectionKey, boolean> = {
    tripDetails: false,
    previousPayments: false,
    paymentDetails: false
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
      tripNumber: true,
      startDate: true,
      tripPlanStartDate: true,
      createdAt: true,
      vehicleNumber: true
    }
  };

  readonly paymentModePayload = {
    filters: { codeType: { in: ['paymentMode', 'PaymentMode'] } },
    sortBy: 'codeValue',
    sortOrder: 'asc',
    select: {
      id: true,
      codeValue: true
    }
  };

  paymentModeTransform = (res: any): any[] => {
    const items = res?.data?.data || res?.data || res || [];
    if (!Array.isArray(items)) return [];
    return items.map((item: any) => ({
      ...item,
      codeValue: item?.codeValue || item?.name || ''
    }));
  };

  get paymentsArray(): FormArray {
    return this.form.get('payments') as FormArray;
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
    return this.roundAmount(this.basePaidBeforeTable);
  }

  get tripSummary(): TripSummaryView | null {
    const trip = this.selectedTripOption;
    const formRaw = this.form?.getRawValue() || {};
    if (!trip && !formRaw.tripId) {
      return null;
    }

    const deal = this.dealRecordData || trip?.tripDeal || null;
    const vendor = trip?.vendor || deal?.vendor || this.selectedVendorOption || null;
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

    const freightDealAmount = this.roundAmount(
      Number(deal?.freight ?? trip?.finalBidAmount ?? trip?.freightAmount ?? trip?.dealAmount ?? trip?.hireAmount ?? 0) || 0
    );
    const additionalCharges = this.roundAmount(
      Number(deal?.totalCharges ?? trip?.additionalChargesAmount ?? (typeof trip?.additionalCharges === 'number' ? trip.additionalCharges : 0)) || 0
    );
    const deductions = this.roundAmount(
      Number(deal?.totalDeduction ?? trip?.deductionsAmount ?? trip?.deductionAmount ?? (typeof trip?.deductions === 'number' ? trip.deductions : 0)) || 0
    );
    const totalDealAmount = this.roundAmount(
      Number(deal?.totalDealAmount ?? freightDealAmount + additionalCharges - deductions) || 0
    );

    const rawVendorTds = typeof vendor?.tdsPercentage === 'object' && vendor?.tdsPercentage !== null
      ? vendor.tdsPercentage.codeValue
      : vendor?.tdsPercentage;
    const tdsPercentage = this.roundAmount(
      Number(deal?.tdsPercentage ?? deal?.tdsPercent ?? rawVendorTds ?? 0) || 0
    );
    const tdsAmount = this.roundAmount(
      Number(deal?.tdsAmount ?? (Math.max(0, totalDealAmount) * tdsPercentage) / 100) || 0
    );
    const payableAmount = this.roundAmount(
      Number(deal?.finalDealAmount ?? deal?.payeeAmount ?? trip?.payableAmount ?? totalDealAmount - tdsAmount) || 0
    );
    const approvedAmount = this.roundAmount(Number(deal?.approvedAmount ?? 0) || 0);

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
      freightDealAmount,
      tdsPercentage,
      tdsAmount,
      additionalCharges,
      deductions,
      totalDealAmount,
      payableAmount,
      approvedAmount,
      amountPaid: this.dynamicPaidAmount,
      amountToBePaid: this.dynamicBalanceAmount,
      hireSlipNo: deal?.dealNumber ?? deal?.hireSlipNo ?? trip?.hireSlipNo ?? trip?.hireSlipNumber ?? '',
      dealDate: deal?.dealDate ?? deal?.createdAt ?? trip?.dealDate ?? null,
      dueDate: deal?.dueDate ?? trip?.dueDate ?? null,
      dealStatus: deal?.status?.codeValue ?? deal?.dealStatus ?? trip?.dealStatus ?? ''
    };
  }

  get vendorDocuments(): any[] {
    const docs =
      this.selectedTripOption?.vendor?.documents ||
      this.dealRecordData?.vendor?.documents ||
      this.selectedVendorOption?.documents ||
      [];
    return Array.isArray(docs) ? docs.filter((d: any) => Boolean(d)) : [];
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
        if (this.isViewMode) {
          this.form.disable({ emitEvent: false });
          if (this.tripSummary || this.previousPaymentItems.length > 0) {
            this.activeTab = 'previousPayments';
          }
        } else {
          this.form.enable({ emitEvent: false });
        }
        this.cdr.markForCheck();
      }
    }

    if (changes['editId'] && !changes['editId'].firstChange) {
      const nextId = changes['editId'].currentValue || null;
      const nextTripId = changes['tripId']?.currentValue || this.tripId || null;
      if (nextId && nextId !== this.recordId) {
        this.isTripReadonly = true;
        this.recordId = nextId;
        this.loadExistingRecord(nextId, nextTripId);
      }
    } else if (changes['tripId'] && !changes['tripId'].firstChange) {
      const nextTripId = changes['tripId'].currentValue || null;
      if (nextTripId) {
        this.isTripReadonly = true;
        this.fetchAndApplyTripDetail(nextTripId);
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
      tripId: [null, Validators.required],
      dealId: [null],
      dealNumber: [''],
      paymentDate: [new Date(), Validators.required],
      remark: [''],
      payments: this.fb.array([])
    });

    this.paymentsArray.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.recalculatePaymentTotals());

    if (!this.isViewMode) {
      this.addPaymentRow();
    }
  }

  private resolveRouteParams(): void {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const mode = params['mode'];
      const hasInputView = Boolean(this.isViewMode || this.viewOnly);
      this.isViewMode = mode === 'view' || hasInputView;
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
      const lockTripParam = params['lockTrip'] === 'true' || params['lockTrip'] === true;
      const stateLockTrip = Boolean(state && state.lockTrip);
      this.isTripReadonly = Boolean(
        lockTripParam ||
        stateLockTrip ||
        mode === 'edit' ||
        resolvedTripId ||
        this.recordId
      );

      if (resolvedTripId) {
        this.fetchAndApplyTripDetail(resolvedTripId, stateRow);
      } else if (this.recordId) {
        this.loadExistingRecord(this.recordId, null, stateRow);
      } else if (stateRow) {
        this.populateForm(stateRow);
      }

      if (this.isViewMode) {
        this.form.disable({ emitEvent: false });
        this.activeTab = 'previousPayments';
        this.cdr.markForCheck();
      }
    });
  }

  private loadExistingRecord(dealId: string | null, tripId: string | null, fallbackData?: any): void {
    if (tripId) {
      this.fetchAndApplyTripDetail(tripId, fallbackData);
      return;
    }
    if (!dealId) {
      if (fallbackData) {
        this.populateForm(fallbackData);
      }
      return;
    }

    this.service.getBalanceVehicleHireList({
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
          const matchedDeal = list[0] || fallbackData || null;
          const resolvedTripId = matchedDeal?.tripId || matchedDeal?.trip?.id || null;
          if (resolvedTripId) {
            this.fetchAndApplyTripDetail(resolvedTripId, matchedDeal);
          } else if (matchedDeal) {
            this.populateForm(matchedDeal);
          }
        },
        error: () => {
          if (fallbackData) {
            this.populateForm(fallbackData);
          }
        }
      });
  }

  onTripSelect(trip: any): void {
    this.tripDetailCancel$.next();
    this.selectedTripOption = trip || null;

    if (!trip?.id) {
      this.dealRecordData = null;
      this.selectedVendorOption = null;
      this.bankAccountOptions = [];
      this.previousPaymentBatches = [];
      this.previousPaymentItems = [];
      this.basePaidBeforeTable = 0;
      this.availableMaxBalance = 0;
      this.form.patchValue({
        dealId: null,
        dealNumber: '',
        ...(this.remarkManuallyEdited ? {} : { remark: '' })
      }, { emitEvent: false });
      this.paymentsArray.controls.forEach(ctrl => ctrl.patchValue({ bankAccountId: null }, { emitEvent: false }));
      if (!this.isViewMode && this.activeTab === 'previousPayments') {
        this.activeTab = 'paymentDetails';
      }
      this.recalculatePaymentTotals();
      return;
    }

    this.fetchAndApplyTripDetail(trip.id, undefined, trip);
  }

  private fetchAndApplyTripDetail(tripId: string, fallbackDeal?: any, fallbackTrip?: any): void {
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

          const dealObj = tripDetail?.tripDeal || fallbackDeal || null;
          if (dealObj) {
            this.populateForm({
              ...dealObj,
              tripId: dealObj.tripId || tripDetail.id,
              trip: tripDetail,
              vendor: tripDetail.vendor || dealObj.vendor
            });
          } else {
            this.applyTripWithoutDeal(tripDetail);
          }
        },
        error: (err: any) => {
          if (fallbackDeal) {
            this.populateForm(fallbackDeal);
          } else if (fallbackTrip) {
            this.applyTripWithoutDeal(fallbackTrip);
          }
          this.utilityService.showError(
            this.getServerErrorMessage(err, this.t('errorMessages.loadTripDetailsFailed', 'Failed to load trip details.'))
          );
          this.cdr.markForCheck();
        }
      });
  }

  private applyTripWithoutDeal(trip: any): void {
    this.dealRecordData = null;
    this.previousPaymentBatches = [];
    this.previousPaymentItems = [];
    this.selectedTripOption = trip || null;
    this.applyVendorContext(trip?.vendor || null);

    const dealAmount = this.roundAmount(
      Number(trip?.finalBidAmount ?? trip?.freightAmount ?? trip?.dealAmount ?? trip?.hireAmount ?? 0) || 0
    );
    const paidAmount = this.roundAmount(
      Number(trip?.paidAmount ?? trip?.amountPaid ?? trip?.totalPaidAmount ?? 0) || 0
    );

    this.basePaidBeforeTable = paidAmount;
    this.availableMaxBalance = this.roundAmount(dealAmount - paidAmount);

    this.form.patchValue({
      tripId: trip?.id || null,
      dealId: null,
      dealNumber: ''
    }, { emitEvent: false });

    this.recalculatePaymentTotals();
  }

  private populateForm(data: any): void {
    this.dealRecordData = data || null;
    const trip = data?.trip || this.selectedTripOption || null;
    if (trip) {
      this.selectedTripOption = trip;
    } else if (data?.tripId || data?.tripNumber) {
      this.selectedTripOption = {
        id: data.tripId,
        tripNumber: data.tripNumber,
        startDate: data.tripDate,
        vehicleNumber: data.vehicleNo,
        vendor: data.vendor
      };
    }

    const vendor = data?.vendor || trip?.vendor || null;
    this.applyVendorContext(vendor);

    const dealId = data?.dealId || data?.id || null;
    const dealNumber = data?.dealNumber || data?.hireSlipNo || '';
    if (data?.id && !this.recordId) {
      this.recordId = data.id;
    }

    const rawPayments: any[] = Array.isArray(data?.payments)
      ? data.payments
      : (Array.isArray(data?.tripDeal?.payments) ? data.tripDeal.payments : []);
    const history = this.extractPaymentHistory(rawPayments);
    this.previousPaymentBatches = history.batches;
    this.previousPaymentItems = history.flatItems;

    const serverPaidAmount = this.roundAmount(
      Number(
        data?.paidAmount ??
        data?.amountPaid ??
        trip?.paidAmount ??
        trip?.amountPaid ??
        trip?.totalPaidAmount ??
        0
      ) || 0
    );
    const finalDealVal = this.roundAmount(
      Number(data?.finalDealAmount ?? data?.payeeAmount ?? trip?.payableAmount ?? 0) || 0
    );
    const approvedDealVal = this.roundAmount(Number(data?.approvedAmount ?? 0) || 0);
    const fallbackCap = approvedDealVal > 0 ? approvedDealVal : finalDealVal;
    const serverBalanceAmount =
      data?.balanceAmount !== undefined && data?.balanceAmount !== null
        ? this.roundAmount(Number(data.balanceAmount) || 0)
        : this.roundAmount(fallbackCap - serverPaidAmount);

    const latestBatch = history.batches.length > 0 ? history.batches[history.batches.length - 1] : null;
    this.basePaidBeforeTable = serverPaidAmount;
    this.availableMaxBalance = serverBalanceAmount;

    const defaultRemark = dealNumber ? `Payment against trip deal ${dealNumber}` : '';
    const resolvedViewRemark =
      latestBatch?.remark ||
      data?.paymentRemark ||
      data?.balanceRemark ||
      data?.remark ||
      data?.remarks ||
      '';
    const resolvedAddRemark =
      data?.paymentRemark ||
      data?.balanceRemark ||
      defaultRemark;
    const nextRemark = this.isViewMode
      ? resolvedViewRemark
      : (this.remarkManuallyEdited ? this.form.get('remark')?.value : resolvedAddRemark);

    const resolvedViewPaymentDate =
      this.parseApiDate(latestBatch?.paymentDate ?? data?.paymentDate ?? null) ||
      this.form.get('paymentDate')?.value ||
      new Date();
    const resolvedAddPaymentDate =
      this.parseApiDate(this.form.get('paymentDate')?.value) || new Date();

    this.form.patchValue({
      tripId: data?.tripId || trip?.id || null,
      dealId,
      dealNumber,
      paymentDate: this.isViewMode ? resolvedViewPaymentDate : resolvedAddPaymentDate,
      remark: nextRemark
    }, { emitEvent: false });

    if (this.isViewMode) {
      this.paymentsArray.clear({ emitEvent: false });
      this.editingRows.clear();
    } else if (this.paymentsArray.length === 0) {
      this.addPaymentRow();
    }

    this.recalculatePaymentTotals();

    if (this.isViewMode) {
      this.form.disable({ emitEvent: false });
      this.activeTab = 'previousPayments';
    } else if (this.activeTab === 'previousPayments' && !this.tripSummary && this.previousPaymentItems.length === 0) {
      this.activeTab = 'paymentDetails';
    }
    this.cdr.markForCheck();
  }

  private applyVendorContext(vendor: any): void {
    if (!vendor) {
      this.selectedVendorOption = null;
      this.bankAccountOptions = [];
      return;
    }

    this.selectedVendorOption = {
      ...vendor,
      nameCode: vendor.nameCode || vendor.name || vendor.code || vendor.id
    };
    this.bankAccountOptions = this.buildBankAccountOptions(vendor.bankDetails || []);
  }

  private buildBankAccountOptions(bankDetails: any[]): BankAccountOption[] {
    if (!Array.isArray(bankDetails)) return [];
    return bankDetails
      .filter((b: any) => Boolean(b))
      .map((b: any) => this.mapBankAccountOption(b));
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

  private ensureBankAccountOption(bankAccount: any): BankAccountOption | null {
    if (!bankAccount) return null;
    const mapped = this.mapBankAccountOption(bankAccount);
    if (!mapped.id) return null;
    const existing = this.bankAccountOptions.find(opt => opt.id === mapped.id);
    if (existing) {
      return existing;
    }
    this.bankAccountOptions = [...this.bankAccountOptions, mapped];
    return mapped;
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
        const ensOption = this.ensureBankAccountOption(child?.bankAccount);
        const bankAccountId = child?.bankAccountId || child?.bankAccount?.id || null;
        const matchedOpt =
          ensOption ||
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

  addPaymentRow(item?: Partial<BalancePaymentItem>, startEditing: boolean = true): void {
    const rawMode = String(item?.paymentMode || '').trim();

    const group = this.fb.group({
      id: [item?.id || null],
      paymentMode: [rawMode || null, Validators.required],
      bankAccountId: [this.isNetBankingModeValue(rawMode) ? (item?.bankAccountId || null) : null],
      amount: [item?.amount ?? null, [Validators.required, Validators.min(0.01)]],
      referenceNumber: [item?.referenceNumber ?? ''],
      remark: [item?.remark || '']
    });

    if (this.isViewMode) {
      group.disable({ emitEvent: false });
    } else if (startEditing) {
      this.editingRows.add(group);
    }

    this.paymentsArray.push(group);
    this.recalculatePaymentTotals();
  }

  removePaymentRow(index: number): void {
    const row = this.paymentsArray.at(index);
    if (row) {
      this.editingRows.delete(row);
    }
    this.paymentsArray.removeAt(index);
    this.recalculatePaymentTotals();
  }

  isRowEditing(row: AbstractControl): boolean {
    return !this.isViewMode && this.editingRows.has(row);
  }

  editPaymentRow(row: AbstractControl): void {
    if (this.isViewMode) return;
    this.editingRows.add(row);
    this.cdr.markForCheck();
  }

  confirmPaymentRow(index: number): void {
    const row = this.paymentsArray.at(index);
    if (!row) return;
    const val = row.getRawValue ? row.getRawValue() : row.value;
    const mode = String(val?.paymentMode || '').trim();
    const amt = Number(val?.amount) || 0;

    if (!mode || amt <= 0) {
      row.get('paymentMode')?.markAsTouched();
      row.get('amount')?.markAsTouched();
      this.utilityService.showWarn(
        this.t(
          'errorMessages.paymentRowMandatory',
          'Please select Payment Mode and enter Amount greater than 0 for all payment rows.'
        )
      );
      this.cdr.markForCheck();
      return;
    }

    if (this.isNetBankingModeValue(mode) && !val?.bankAccountId) {
      row.get('bankAccountId')?.markAsTouched();
      this.utilityService.showWarn(
        this.t('errorMessages.bankAccountRequiredForNetBanking', 'Bank Account is required when Payment Mode is Net Banking.')
      );
      this.cdr.markForCheck();
      return;
    }

    this.editingRows.delete(row);
    this.recalculatePaymentTotals();
  }

  onPaymentModeSelect(index: number, option: any): void {
    const row = this.paymentsArray.at(index);
    if (!row) return;

    const selectedMode = String(
      option?.codeValue || option?.name || (typeof option === 'string' ? option : '') || ''
    ).trim();

    row.patchValue({
      paymentMode: selectedMode || null,
      bankAccountId: this.isNetBankingModeValue(selectedMode)
        ? (row.get('bankAccountId')?.value || this.bankAccountOptions[0]?.id || null)
        : null
    });
    this.cdr.markForCheck();
  }

  onPaymentModeValueChange(index: number, value: unknown): void {
    if (!value) {
      const row = this.paymentsArray.at(index);
      if (row && row.get('bankAccountId')?.value !== null) {
        row.patchValue({ bankAccountId: null });
        this.cdr.markForCheck();
      }
    }
  }

  private readonly paymentModeOptionCache = new WeakMap<AbstractControl, { codeValue: string }>();

  getPaymentModeSelectedOption(ctrl: AbstractControl): { codeValue: string } | null {
    const val = ctrl?.getRawValue ? ctrl.getRawValue() : ctrl?.value;
    const mode = String(val?.paymentMode || '').trim();
    if (!mode) {
      this.paymentModeOptionCache.delete(ctrl);
      return null;
    }
    const cached = this.paymentModeOptionCache.get(ctrl);
    if (cached && cached.codeValue === mode) {
      return cached;
    }
    const next = { codeValue: mode };
    this.paymentModeOptionCache.set(ctrl, next);
    return next;
  }

  isNetBankingMode(ctrl: AbstractControl): boolean {
    const val = ctrl?.getRawValue ? ctrl.getRawValue() : ctrl?.value;
    return this.isNetBankingModeValue(val?.paymentMode);
  }

  isNetBankingModeValue(mode: unknown): boolean {
    const compact = String(mode || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
    return compact === 'netbanking' || compact === 'banktransfer' || compact === 'bank';
  }

  onPaymentAmountInput(row: AbstractControl, value: any): void {
    const num = value !== null && value !== undefined && value !== '' ? Number(value) : null;
    row.get('amount')?.setValue(num, { emitEvent: false });
    this.recalculatePaymentTotals();
  }

  onRemarkInput(): void {
    this.remarkManuallyEdited = true;
  }

  recalculatePaymentTotals(): void {
    let sum = 0;
    this.paymentsArray.controls.forEach(ctrl => {
      const val = ctrl.getRawValue ? ctrl.getRawValue() : ctrl.value;
      sum += Number(val?.amount) || 0;
    });

    this.totalPaidAmount = this.roundAmount(sum);
    this.dynamicPaidAmount = this.roundAmount(this.basePaidBeforeTable + this.totalPaidAmount);
    this.dynamicBalanceAmount = this.roundAmount(this.availableMaxBalance - this.totalPaidAmount);
    this.isOverBalance = this.totalPaidAmount > this.availableMaxBalance + 0.0001;
    this.cdr.markForCheck();
  }

  private roundAmount(value: number): number {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  private toApiDateString(val: Date | string | null | undefined): string | null {
    if (!val) return null;
    const d = val instanceof Date ? val : new Date(val);
    if (isNaN(d.getTime())) return null;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  toggleSection(section: FormSectionKey): void {
    this.collapsedSections[section] = !this.collapsedSections[section];
    this.cdr.markForCheck();
  }

  isSectionCollapsed(section: FormSectionKey): boolean {
    return Boolean(this.collapsedSections[section]);
  }

  toggleFormViewMode(event?: Event): void {
    event?.stopPropagation();
    this.formViewMode = this.formViewMode === 'tabs' ? 'list' : 'tabs';
    this.cdr.markForCheck();
  }

  onTabChange(tab: string | number | undefined): void {
    if (tab === 'paymentDetails' || tab === 'previousPayments') {
      this.activeTab = tab;
      this.cdr.markForCheck();
    }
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

  onSubmit(): void {
    this.formSubmitted = true;
    this.recalculatePaymentTotals();
    const formRaw = this.form.getRawValue();

    if (this.form.get('tripId')?.invalid || !formRaw.tripId || this.form.get('paymentDate')?.invalid) {
      this.form.markAllAsTouched();
      this.collapsedSections.tripDetails = false;
      this.collapsedSections.paymentDetails = false;
      if (this.formViewMode === 'tabs' && this.form.get('paymentDate')?.invalid) {
        this.activeTab = 'paymentDetails';
      }
      this.utilityService.showWarn(this.t('errorMessages.fillRequiredFields', 'Please fill all required fields.'));
      this.cdr.markForCheck();
      return;
    }

    const dealId = formRaw.dealId || this.dealRecordData?.id || '';
    if (!dealId) {
      this.collapsedSections.tripDetails = false;
      this.utilityService.showWarn(
        this.t('errorMessages.tripDealRequired', 'Selected trip does not have an active trip deal.')
      );
      this.cdr.markForCheck();
      return;
    }

    if (!this.paymentsArray.length) {
      this.collapsedSections.paymentDetails = false;
      if (this.formViewMode === 'tabs') {
        this.activeTab = 'paymentDetails';
      }
      this.utilityService.showWarn(this.t('errorMessages.noPaymentsAdded', 'Please add at least one payment row.'));
      this.cdr.markForCheck();
      return;
    }

    for (const ctrl of this.paymentsArray.controls) {
      const val = ctrl.getRawValue ? ctrl.getRawValue() : ctrl.value;
      const mode = String(val?.paymentMode || '').trim();
      const amt = Number(val?.amount) || 0;
      if (!mode || amt <= 0) {
        ctrl.markAllAsTouched();
        this.editingRows.add(ctrl);
        this.collapsedSections.paymentDetails = false;
        if (this.formViewMode === 'tabs') {
          this.activeTab = 'paymentDetails';
        }
        this.utilityService.showWarn(
          this.t(
            'errorMessages.paymentRowMandatory',
            'Please select Payment Mode and enter Amount greater than 0 for all payment rows.'
          )
        );
        this.cdr.markForCheck();
        return;
      }

      if (this.isNetBankingModeValue(mode) && !val?.bankAccountId) {
        ctrl.get('bankAccountId')?.markAsTouched();
        this.editingRows.add(ctrl);
        this.collapsedSections.paymentDetails = false;
        if (this.formViewMode === 'tabs') {
          this.activeTab = 'paymentDetails';
        }
        this.utilityService.showWarn(
          this.t('errorMessages.bankAccountRequiredForNetBanking', 'Bank Account is required when Payment Mode is Net Banking.')
        );
        this.cdr.markForCheck();
        return;
      }
    }

    if (this.isOverBalance) {
      this.collapsedSections.paymentDetails = false;
      if (this.formViewMode === 'tabs') {
        this.activeTab = 'paymentDetails';
      }
      this.utilityService.showWarn(
        this.t('errorMessages.paymentExceedsBalance', 'Total paid amount cannot exceed the available balance amount.')
      );
      this.cdr.markForCheck();
      return;
    }

    this.isSubmitting = true;
    const headerPaymentDate =
      this.toApiDateString(formRaw.paymentDate) || this.toApiDateString(new Date()) || '';
    const dealNumber = String(formRaw.dealNumber || this.dealRecordData?.dealNumber || '').trim();

    const payments: BalancePaymentItem[] = (formRaw.payments || []).map((p: any) => {
      const mode = String(p.paymentMode || '').trim();
      const isNetBanking = this.isNetBankingModeValue(mode);
      const ref = String(p.referenceNumber || '').trim();
      return {
        paymentMode: mode,
        bankAccountId: isNetBanking ? (p.bankAccountId || null) : null,
        paymentDate: headerPaymentDate,
        amount: this.roundAmount(Number(p.amount) || 0),
        referenceNumber: ref || null,
        remark: String(p.remark || '').trim()
      };
    });

    const payload: BalanceVehicleHireModel = {
      dealId,
      dealNumber,
      paymentDate: headerPaymentDate,
      totalPaidAmount: this.totalPaidAmount,
      payments,
      remark: String(formRaw.remark || '').trim()
    };

    this.service.saveBalanceVehicleHire(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.isSubmitting = false;
          if (res?.status === 'error') {
            this.utilityService.showError(
              this.getServerErrorMessage(res, this.t('errorMessages.saveFailed', 'Failed to save Balance Vehicle Hire.'))
            );
            this.cdr.markForCheck();
            return;
          }
          const serverMessage = this.getServerSuccessMessage(res);
          this.utilityService.showSuccess(
            serverMessage || this.t('dialogs.balanceVehicleHireSaved', 'Balance Vehicle Hire saved successfully')
          );
          this.router.navigateByUrl(this.returnUrl || '/operations/fleet-operations/balance-vehicle-hire');
        },
        error: (err: any) => {
          this.isSubmitting = false;
          this.utilityService.showError(
            this.getServerErrorMessage(err, this.t('errorMessages.saveFailed', 'Failed to save Balance Vehicle Hire.'))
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
    this.router.navigateByUrl(this.returnUrl || '/operations/fleet-operations/balance-vehicle-hire');
  }
}
