import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router, ActivatedRoute } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { By } from '@angular/platform-browser';

import { BalanceVehicleHireFormComponent } from './balance-vehicle-hire-form.component';
import { BalanceVehicleHireService } from '../balance-vehicle-hire.service';
import { UtilityService } from '@/layout/service/utility.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';

describe('BalanceVehicleHireFormComponent', () => {
  let component: BalanceVehicleHireFormComponent;
  let fixture: ComponentFixture<BalanceVehicleHireFormComponent>;
  let mockService: jasmine.SpyObj<BalanceVehicleHireService>;
  let mockUtilityService: jasmine.SpyObj<UtilityService>;
  let router: Router;
  let queryParams$: BehaviorSubject<Record<string, any>>;

  const sampleTripResponse = {
    status: 'success',
    data: {
      data: {
        id: 'trip-1',
        tripNumber: 'TRIP20260215A',
        finalBidAmount: 1000,
        vendor: {
          id: 'vendor-1',
          name: 'Market vendor 1',
          code: 'VEND-036',
          nameCode: 'Market vendor 1 (VEND-036)',
          tdsPercentage: 5,
          bankDetails: [
            {
              id: 'BANK_ACCOUNT_1_UUID',
              accountNumber: '87686867676767',
              ifscCode: 'SBIN0001234',
              branchName: 'KAPASHERA',
              bankName: { codeValue: 'HDFC BANK' }
            }
          ]
        },
        tripDeal: {
          id: 'DEAL_UUID',
          dealNumber: 'HIRE04122026001',
          dueDate: '2026-12-09 05:30:00',
          tripId: 'trip-1',
          freight: 1000,
          totalCharges: 150,
          totalDeduction: 100,
          totalDealAmount: 1050,
          tdsPercentage: 5,
          tdsAmount: 5,
          finalDealAmount: 1045,
          approvedAmount: 1045,
          paidAmount: 0,
          balanceAmount: 1045,
          status: { codeValue: 'Approved' }
        }
      }
    }
  };

  beforeEach(async () => {
    mockService = jasmine.createSpyObj<BalanceVehicleHireService>(
      'BalanceVehicleHireService',
      ['getTripDetail', 'getBalanceVehicleHireList', 'saveBalanceVehicleHire'],
      {
        dropdownEndpoints: {
          vendor: 'vendor/search',
          trip: 'trip/search',
          quickCode: 'quick/search',
          balanceVehicleHire: 'tripDeal/search-tripDeal'
        }
      }
    );
    mockService.getTripDetail.and.returnValue(of(sampleTripResponse));
    mockService.saveBalanceVehicleHire.and.returnValue(of({ status: 'success' }));

    mockUtilityService = jasmine.createSpyObj<UtilityService>('UtilityService', [
      'showSuccess',
      'showWarn',
      'showError'
    ]);

    queryParams$ = new BehaviorSubject<Record<string, any>>({});

    await TestBed.configureTestingModule({
      imports: [BalanceVehicleHireFormComponent],
      providers: [
        provideHttpClient(),
        provideNoopAnimations(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParams: queryParams$.asObservable() } },
        { provide: BalanceVehicleHireService, useValue: mockService },
        { provide: UtilityService, useValue: mockUtilityService }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));

    fixture = TestBed.createComponent(BalanceVehicleHireFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load tripDeal details including dueDate, hide row paymentDate, and redirect after add', () => {
    component.onTripSelect({ id: 'trip-1', tripNumber: 'TRIP20260215A' });

    expect(component.tripSummary?.hireSlipNo).toBe('HIRE04122026001');
    expect(component.tripSummary?.dueDate).toBe('2026-12-09 05:30:00');
    expect(component.bankAccountOptions.length).toBe(1);
    expect(component.availableMaxBalance).toBe(1045);
    expect(component.paymentsArray.at(0).get('paymentDate')).toBeNull();

    component.paymentsArray.at(0).patchValue({
      amount: 600,
      referenceNumber: 'UTR123456789',
      remark: 'Payment through HDFC Bank'
    });
    component.onPaymentModeSelect(0, { codeValue: 'Net Banking' });

    expect(component.isNetBankingMode(component.paymentsArray.at(0))).toBeTrue();
    expect(component.paymentsArray.at(0).get('bankAccountId')?.value).toBe('BANK_ACCOUNT_1_UUID');
    expect(component.totalPaidAmount).toBe(600);
    expect(component.tripSummary?.amountPaid).toBe(600);
    expect(component.tripSummary?.amountToBePaid).toBe(445);

    component.addPaymentRow();
    component.onPaymentModeSelect(1, { codeValue: 'UPI' });
    component.paymentsArray.at(1).patchValue({
      amount: 300,
      referenceNumber: 'UPI_TRANSACTION_ID',
      remark: 'Payment through UPI'
    });
    expect(component.isNetBankingMode(component.paymentsArray.at(1))).toBeFalse();
    expect(component.paymentsArray.at(1).get('bankAccountId')?.value).toBeNull();

    component.addPaymentRow();
    component.onPaymentModeSelect(2, { codeValue: 'Cash' });
    component.paymentsArray.at(2).patchValue({
      amount: 100,
      referenceNumber: '',
      remark: 'Cash payment'
    });
    expect(component.isNetBankingMode(component.paymentsArray.at(2))).toBeFalse();

    component.addPaymentRow();
    component.onPaymentModeSelect(3, { codeValue: 'Credit Card' });
    component.paymentsArray.at(3).patchValue({
      amount: 45,
      referenceNumber: 'CC_TXN_1',
      remark: 'Card payment'
    });
    expect(component.isNetBankingMode(component.paymentsArray.at(3))).toBeFalse();
    expect(component.paymentsArray.at(3).get('bankAccountId')?.value).toBeNull();
    expect(component.totalPaidAmount).toBe(1045);
    expect(component.tripSummary?.amountToBePaid).toBe(0);

    component.form.patchValue({ paymentDate: new Date(2026, 11, 5) });
    component.onSubmit();

    expect(mockService.saveBalanceVehicleHire).toHaveBeenCalledTimes(1);
    expect(mockService.saveBalanceVehicleHire.calls.mostRecent().args[0]).toEqual({
      dealId: 'DEAL_UUID',
      dealNumber: 'HIRE04122026001',
      paymentDate: '2026-12-05',
      totalPaidAmount: 1045,
      payments: [
        {
          paymentMode: 'Net Banking',
          bankAccountId: 'BANK_ACCOUNT_1_UUID',
          paymentDate: '2026-12-05',
          amount: 600,
          referenceNumber: 'UTR123456789',
          remark: 'Payment through HDFC Bank'
        },
        {
          paymentMode: 'UPI',
          bankAccountId: null,
          paymentDate: '2026-12-05',
          amount: 300,
          referenceNumber: 'UPI_TRANSACTION_ID',
          remark: 'Payment through UPI'
        },
        {
          paymentMode: 'Cash',
          bankAccountId: null,
          paymentDate: '2026-12-05',
          amount: 100,
          referenceNumber: null,
          remark: 'Cash payment'
        },
        {
          paymentMode: 'Credit Card',
          bankAccountId: null,
          paymentDate: '2026-12-05',
          amount: 45,
          referenceNumber: 'CC_TXN_1',
          remark: 'Card payment'
        }
      ],
      remark: 'Payment against trip deal HIRE04122026001'
    });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/operations/fleet-operations/balance-vehicle-hire');
  });

  it('should prevent saving when totalPaidAmount exceeds available balance', () => {
    component.onTripSelect({ id: 'trip-1', tripNumber: 'TRIP20260215A' });
    component.onPaymentModeSelect(0, { codeValue: 'Cash' });
    component.paymentsArray.at(0).patchValue({
      amount: 1200,
      remark: 'Excess'
    });

    expect(component.isOverBalance).toBeTrue();
    component.onSubmit();

    expect(mockUtilityService.showWarn).toHaveBeenCalled();
    expect(mockService.saveBalanceVehicleHire).not.toHaveBeenCalled();
  });

  it('should patch nested tripDeal.payments in view mode and populate previous payment history in add mode', () => {
    const dealWithPaymentsResponse = {
      status: 'success',
      data: {
        data: {
          id: 'b2d3ca34-476b-40da-b658-68fc88e9ca1e',
          tripNumber: 'TRIP20260215A',
          vendor: {
            id: '1318b1be-4dd3-4357-9f72-9ec1a05ca392',
            name: 'Market vendor 1',
            code: 'VEND-036',
            bankDetails: [
              {
                id: '23860c01-e097-492b-a849-87f7178639bc',
                accountNumber: '87686867676767',
                ifscCode: 'SBIN0001234',
                branchName: 'KAPASHERA',
                bankName: { codeValue: 'STATE BANK OF INDIA' }
              }
            ]
          },
          tripDeal: {
            id: '29ef3712-0bb3-4a37-b777-0357b815635c',
            dealNumber: 'HIRE04122026002',
            voucherDate: '2026-12-04 00:00:00',
            dueDate: '2026-12-09 00:00:00',
            tripId: 'b2d3ca34-476b-40da-b658-68fc88e9ca1e',
            freight: 1000,
            totalCharges: 150,
            totalDeduction: 100,
            totalDealAmount: 1050,
            tdsPercentage: 5,
            tdsAmount: 52.5,
            finalDealAmount: 997.5,
            approvedAmount: 800,
            paidAmount: 200,
            balanceAmount: 600,
            remarks: 'Top level remark',
            status: { codeValue: 'Approved' },
            payments: [
              {
                id: '4b558e63-38ee-4f99-9c15-1eb5a625134b',
                dealId: '29ef3712-0bb3-4a37-b777-0357b815635c',
                dealNumber: 'HIRE04122026002',
                paymentDate: '2026-12-05 05:30:00',
                totalPaidAmount: 200,
                remark: 'Payment against trip deal HIRE04122026002',
                createdBy: 'Santosh Bhatt',
                createdAt: '2026-12-05 12:23:20',
                payments: [
                  {
                    id: '8f1f5186-d420-4795-880f-63f0e4b8e1ae',
                    tripDealPaymentId: '4b558e63-38ee-4f99-9c15-1eb5a625134b',
                    bankAccountId: 'fe9a39a2-28c5-4efc-b01f-3bf014f1310a',
                    paymentDate: '2026-12-05 05:30:00',
                    amount: 200,
                    paymentMode: 'NET_BANKING',
                    referenceNumber: 'okk',
                    remark: 'ojdjjd',
                    bankAccount: {
                      id: 'fe9a39a2-28c5-4efc-b01f-3bf014f1310a',
                      accountNumber: '83784647565656',
                      ifscCode: 'SBIN0001232',
                      branchName: 'Delhi',
                      bankName: {
                        id: '55de07d9-b421-411b-8469-c1caca3e37e3',
                        codeValue: 'ABN AMRO BANK'
                      }
                    }
                  }
                ]
              }
            ]
          }
        }
      }
    };

    mockService.getTripDetail.and.returnValue(of(dealWithPaymentsResponse));

    // Add mode: populates Previous Payment History single flat table while keeping available balance at 600
    component.onTripSelect({ id: 'b2d3ca34-476b-40da-b658-68fc88e9ca1e', tripNumber: 'TRIP20260215A' });
    expect(component.previousPaymentItems.length).toBe(1);
    expect(component.previousPaymentItems[0].amount).toBe(200);
    expect(component.previousPaymentItems[0].paymentMode).toBe('NET_BANKING');
    expect(component.previousPaymentItems[0].bankAccountLabel).toContain('83784647565656');
    expect(component.previousPaymentItems[0].paidBy).toBe('Santosh Bhatt');
    expect(component.totalPreviousPaidAmount).toBe(200);
    expect(component.availableMaxBalance).toBe(600);
    expect(component.isSectionCollapsed('previousPayments')).toBeFalse();
    component.toggleSection('previousPayments');
    expect(component.isSectionCollapsed('previousPayments')).toBeTrue();

    // View mode: shows single Previous Payment History table and hides editable Payment Details section
    component.isViewMode = true;
    component.onTripSelect({ id: 'b2d3ca34-476b-40da-b658-68fc88e9ca1e', tripNumber: 'TRIP20260215A' });
    expect(component.paymentsArray.length).toBe(0);
    expect(component.previousPaymentItems.length).toBe(1);
    expect(component.totalPreviousPaidAmount).toBe(200);
    expect(component.tripSummary?.approvedAmount).toBe(800);
    expect(component.tripSummary?.amountPaid).toBe(200);
    expect(component.tripSummary?.amountToBePaid).toBe(600);
  });

  it('should support per-row edit and tick confirmation on payment rows', () => {
    component.onTripSelect({ id: 'trip-1', tripNumber: 'TRIP20260215A' });
    const row = component.paymentsArray.at(0);
    expect(component.isRowEditing(row)).toBeTrue();

    component.onPaymentModeSelect(0, { codeValue: 'Cash' });
    row.patchValue({ amount: 250, remark: 'Partial cash' });
    component.confirmPaymentRow(0);
    expect(component.isRowEditing(row)).toBeFalse();

    component.editPaymentRow(row);
    expect(component.isRowEditing(row)).toBeTrue();
  });

  it('should keep trip dropdown editable in simple add mode and readonly when trip is prefilled from list selection', () => {
    expect(component.isTripReadonly).toBeFalse();
    const tripDropdownDebug = fixture.debugElement.query(By.css('#tripId'));
    const tripDropdown = tripDropdownDebug.componentInstance as LazyDropdownComponent;
    expect(tripDropdown.readonly).toBeFalse();

    queryParams$.next({
      mode: 'add',
      id: 'DEAL_UUID',
      tripId: 'trip-1',
      lockTrip: 'true'
    });
    fixture.detectChanges();

    expect(component.isViewMode).toBeFalse();
    expect(component.isTripReadonly).toBeTrue();
    expect(component.form.get('tripId')?.value).toBe('trip-1');
    expect(tripDropdown.readonly).toBeTrue();
    expect(tripDropdown.disabled).toBeFalse();
  });

  it('should display server error message as-is when saving balance vehicle hire fails', () => {
    component.onTripSelect({ id: 'trip-1', tripNumber: 'TRIP20260215A' });
    component.onPaymentModeSelect(0, { codeValue: 'Cash' });
    component.paymentsArray.at(0).patchValue({
      amount: 500,
      remark: 'Partial payment'
    });
    component.form.patchValue({ paymentDate: new Date(2026, 11, 5) });

    mockService.saveBalanceVehicleHire.and.returnValue(
      throwError(() => ({ error: { message: 'Payment exceeds approved trip deal balance' } }))
    );
    component.onSubmit();
    expect(component.isSubmitting).toBeFalse();
    expect(mockUtilityService.showError).toHaveBeenCalledWith('Payment exceeds approved trip deal balance');

    mockService.saveBalanceVehicleHire.and.returnValue(
      of({ status: 'error', message: 'Duplicate reference number' })
    );
    component.onSubmit();
    expect(component.isSubmitting).toBeFalse();
    expect(mockUtilityService.showError).toHaveBeenCalledWith('Duplicate reference number');
    expect(router.navigateByUrl).not.toHaveBeenCalled();

    mockService.saveBalanceVehicleHire.and.returnValue(
      of({ status: 'success', message: 'Balance payment recorded successfully on server' })
    );
    component.onSubmit();
    expect(mockUtilityService.showSuccess).toHaveBeenCalledWith('Balance payment recorded successfully on server');
  });

  it('should support tab view and list view switching for payment details and previous payment history', () => {
    expect(component.formViewMode).toBe('tabs');
    expect(component.activeTab).toBe('paymentDetails');
    expect(fixture.nativeElement.querySelectorAll('p-tab').length).toBe(2);

    component.onTripSelect({ id: 'trip-1', tripNumber: 'TRIP20260215A' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('p-tab').length).toBe(2);

    component.onTabChange('previousPayments');
    fixture.detectChanges();
    expect(component.activeTab).toBe('previousPayments');

    component.toggleFormViewMode();
    fixture.detectChanges();
    expect(component.formViewMode).toBe('list');
    expect(fixture.nativeElement.querySelectorAll('p-tab').length).toBe(0);

    component.toggleFormViewMode();
    fixture.detectChanges();
    expect(component.formViewMode).toBe('tabs');
  });
});
