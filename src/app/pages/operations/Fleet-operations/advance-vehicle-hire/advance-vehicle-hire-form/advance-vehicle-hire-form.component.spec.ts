import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';

import { AdvanceVehicleHireFormComponent } from './advance-vehicle-hire-form.component';
import { AdvanceVehicleHireService } from '../advance-vehicle-hire.service';
import { UtilityService } from '@/layout/service/utility.service';

describe('AdvanceVehicleHireFormComponent', () => {
  let component: AdvanceVehicleHireFormComponent;
  let fixture: ComponentFixture<AdvanceVehicleHireFormComponent>;
  let mockService: jasmine.SpyObj<AdvanceVehicleHireService>;
  let mockUtilityService: jasmine.SpyObj<UtilityService>;
  let router: Router;

  beforeEach(async () => {
    mockService = jasmine.createSpyObj<AdvanceVehicleHireService>(
      'AdvanceVehicleHireService',
      ['getTripDetail', 'getAdvanceVehicleHireList', 'saveAdvanceVehicleHire'],
      {
        dropdownEndpoints: {
          vendor: 'vendor/search',
          trip: 'trip/search',
          accountLedger: 'ledger/search',
          quickCode: 'quick/search',
          item: 'item/search',
          slaMaster: 'sla/search',
          advanceVehicleHire: 'advanceVehicleHire/search'
        }
      }
    );
    mockService.saveAdvanceVehicleHire.and.returnValue(of({ status: 'success' }));

    mockUtilityService = jasmine.createSpyObj<UtilityService>('UtilityService', [
      'showSuccess',
      'showWarn',
      'showError'
    ]);

    await TestBed.configureTestingModule({
      imports: [AdvanceVehicleHireFormComponent],
      providers: [
        provideHttpClient(),
        provideNoopAnimations(),
        provideRouter([]),
        MessageService,
        { provide: AdvanceVehicleHireService, useValue: mockService },
        { provide: UtilityService, useValue: mockUtilityService }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));

    fixture = TestBed.createComponent(AdvanceVehicleHireFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should expose vendor deal control keys matching the submit payload', () => {
    const raw = component.form.getRawValue();
    expect('tripId' in raw).toBeTrue();
    expect('voucherDate' in raw).toBeTrue();
    expect('freight' in raw).toBeTrue();
    expect('totalCharges' in raw).toBeTrue();
    expect('totalDeduction' in raw).toBeTrue();
    expect('totalDealAmount' in raw).toBeTrue();
    expect('tdsPercentage' in raw).toBeTrue();
    expect('tdsAmount' in raw).toBeTrue();
    expect('finalDealAmount' in raw).toBeTrue();
    expect('paidAmount' in raw).toBeTrue();
    expect('balanceAmount' in raw).toBeTrue();
    expect('remarks' in raw).toBeTrue();
    expect(Array.isArray(raw.charges)).toBeTrue();
    expect(Array.isArray(raw.deductions)).toBeTrue();
    expect(raw.bankDetails).toEqual(
      jasmine.objectContaining({
        bankAccountId: null,
        beneficiaryName: '',
        bankAccountNo: '',
        bankName: '',
        ifscCode: ''
      })
    );
    expect('dueDate' in raw).toBeTrue();
  });

  it('should compute totalCharges, totalDeduction, totalDealAmount, tdsAmount, and finalDealAmount accurately', () => {
    component.form.patchValue({
      freight: 1000,
      tdsPercentage: 5
    });

    component.addChargeRow({
      itemId: '32be3b92-5059-44c3-a06b-9e729964b3e2',
      itemName: 'Loading',
      amount: 150,
      remark: 'OK'
    });

    component.addDeductionRow({
      slaMasterId: '029799ad-6b78-4d29-a8c0-83a0a738b1f9',
      slaMasterName: 'Delay',
      amount: 100,
      remark: 'OK'
    });

    const raw = component.form.getRawValue();
    expect(raw.totalCharges).toBe(150);
    expect(raw.totalDeduction).toBe(100);
    expect(raw.totalDealAmount).toBe(1050);
    expect(raw.tdsAmount).toBe(52.5);
    expect(raw.finalDealAmount).toBe(997.5);
    expect(raw.paidAmount).toBe(0);
    expect(raw.balanceAmount).toBe(997.5);
  });

  it('should submit the exact vendor deal payload with submit: false on Save and submit: true on Submit', () => {
    component.form.patchValue({
      tripId: 'b2d3ca34-476b-40da-b658-68fc88e9ca1e',
      voucherDate: new Date(2026, 11, 4),
      freight: 1000,
      tdsPercentage: 5,
      remarks: 'Top level remark',
      bankDetails: {
        bankAccountId: '23860c01-e097-492b-a849-87f7178639bc',
        beneficiaryName: 'Market vendor 1',
        bankAccountNo: '87686867676767',
        bankName: 'STATE BANK OF INDIA',
        ifscCode: 'SBIN0001234'
      },
      dueDate: new Date(2026, 11, 9)
    });

    component.addChargeRow({
      itemId: '32be3b92-5059-44c3-a06b-9e729964b3e2',
      itemName: 'Loading',
      amount: 150,
      remark: 'OK'
    });

    component.addDeductionRow({
      slaMasterId: '029799ad-6b78-4d29-a8c0-83a0a738b1f9',
      slaMasterName: 'Delay',
      amount: 100,
      remark: 'OK'
    });

    const baseExpectedPayload = {
      tripId: 'b2d3ca34-476b-40da-b658-68fc88e9ca1e',
      voucherDate: '2026-12-04 00:00:00',
      freight: 1000,
      totalCharges: 150,
      totalDeduction: 100,
      totalDealAmount: 1050,
      tdsPercentage: 5,
      tdsAmount: 52.5,
      finalDealAmount: 997.5,
      paidAmount: 0,
      balanceAmount: 997.5,
      remarks: 'Top level remark',
      charges: [
        {
          itemId: '32be3b92-5059-44c3-a06b-9e729964b3e2',
          itemName: 'Loading',
          amount: 150,
          remark: 'OK'
        }
      ],
      deductions: [
        {
          slaMasterId: '029799ad-6b78-4d29-a8c0-83a0a738b1f9',
          slaMasterName: 'Delay',
          amount: 100,
          remark: 'OK'
        }
      ],
      bankDetails: {
        bankAccountId: '23860c01-e097-492b-a849-87f7178639bc',
        beneficiaryName: 'Market vendor 1',
        bankAccountNo: '87686867676767',
        bankName: 'STATE BANK OF INDIA',
        ifscCode: 'SBIN0001234'
      },
      dueDate: '2026-12-09 00:00:00'
    };

    component.onSubmit(false);
    expect(mockService.saveAdvanceVehicleHire).toHaveBeenCalledTimes(1);
    expect(mockService.saveAdvanceVehicleHire.calls.mostRecent().args[0]).toEqual({
      ...baseExpectedPayload,
      submit: false
    });

    component.onSubmit(true);
    expect(mockService.saveAdvanceVehicleHire).toHaveBeenCalledTimes(2);
    expect(mockService.saveAdvanceVehicleHire.calls.mostRecent().args[0]).toEqual({
      ...baseExpectedPayload,
      submit: true
    });
    expect(router.navigateByUrl).toHaveBeenCalledTimes(2);
  });

  it('should warn and clear duplicate charge item or deduction selection', () => {
    component.addChargeRow({
      itemId: 'item-1',
      itemName: 'Loading',
      amount: 100
    });
    component.addChargeRow();
    component.chargesArray.at(1).patchValue({ itemId: 'item-1' });
    component.onChargeItemSelect(1, { id: 'item-1', itemName: 'Loading' });

    expect(mockUtilityService.showWarn).toHaveBeenCalled();
    expect(component.chargesArray.at(1).get('itemId')?.value).toBeNull();

    component.addDeductionRow({
      slaMasterId: 'sla-1',
      slaMasterName: 'Delay',
      amount: 50
    });
    component.addDeductionRow();
    component.deductionsArray.at(1).patchValue({ slaMasterId: 'sla-1' });
    component.onDeductionSelect(1, { id: 'sla-1', KPI: { codeValue: 'Delay' } });

    expect(mockUtilityService.showWarn).toHaveBeenCalledTimes(2);
    expect(component.deductionsArray.at(1).get('slaMasterId')?.value).toBeNull();
  });

  it('should block saving and warn if duplicate charges or deductions exist on submit', () => {
    component.form.patchValue({
      tripId: 'trip-1',
      voucherDate: new Date(2026, 11, 4)
    });
    component.addChargeRow({ itemId: 'item-1', itemName: 'Loading', amount: 100 });
    component.addChargeRow({ itemId: 'item-1', itemName: 'Loading', amount: 200 });

    component.onSubmit(false);
    expect(mockUtilityService.showWarn).toHaveBeenCalled();
    expect(mockService.saveAdvanceVehicleHire).not.toHaveBeenCalled();
  });

  it('should block saving and warn when added charge or deduction row has missing type or amount', () => {
    component.form.patchValue({
      tripId: 'trip-1',
      voucherDate: new Date(2026, 11, 4)
    });
    component.addChargeRow();

    component.onSubmit(false);
    expect(mockUtilityService.showWarn).toHaveBeenCalled();
    expect(mockService.saveAdvanceVehicleHire).not.toHaveBeenCalled();

    component.chargesArray.at(0).patchValue({ itemId: 'item-1', itemName: 'Loading', amount: 150 });
    component.addDeductionRow({ slaMasterId: 'sla-1', slaMasterName: 'Delay', amount: 0 });

    component.onSubmit(true);
    expect(mockUtilityService.showWarn).toHaveBeenCalledTimes(2);
    expect(mockService.saveAdvanceVehicleHire).not.toHaveBeenCalled();

    component.removeDeductionRow(0);
    component.confirmChargeRow(0);
    expect(component.isRowEditing(component.chargesArray.at(0))).toBeFalse();

    component.editRow(component.chargesArray.at(0));
    expect(component.isRowEditing(component.chargesArray.at(0))).toBeTrue();
  });

  it('should patch hireSlipNo from dealNumber in tripSummary when populating edit/view data', () => {
    (component as any).populateForm({
      id: '29ef3712-0bb3-4a37-b777-0357b815635c',
      dealNumber: 'HIRE04122026002',
      tripId: 'b2d3ca34-476b-40da-b658-68fc88e9ca1e',
      voucherDate: '2026-12-04 00:00:00',
      dueDate: '2026-12-09 00:00:00',
      freight: 1000,
      totalCharges: 150,
      totalDeduction: 100,
      totalDealAmount: 1050,
      tdsPercentage: 5,
      tdsAmount: 52.5,
      finalDealAmount: 997.5,
      createdAt: '2026-12-04 19:36:39',
      status: { codeValue: 'Draft' },
      trip: {
        id: 'b2d3ca34-476b-40da-b658-68fc88e9ca1e',
        tripNumber: 'TRIP20260215A'
      },
      charges: [],
      deductions: []
    });

    expect(component.tripSummary?.hireSlipNo).toBe('HIRE04122026002');
    expect(component.tripSummary?.dealStatus).toBe('Draft');
  });

  it('should patch edit/view form from tripDetail.tripDeal using only getTripDetail', () => {
    mockService.getTripDetail.and.returnValue(of({
      status: 'success',
      data: {
        data: {
          id: 'b2d3ca34-476b-40da-b658-68fc88e9ca1e',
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
            voucherDate: '2026-12-04 05:30:00',
            dueDate: '2026-12-09 05:30:00',
            tripId: 'b2d3ca34-476b-40da-b658-68fc88e9ca1e',
            freight: 1000,
            totalCharges: 150,
            totalDeduction: 100,
            totalDealAmount: 1050,
            tdsPercentage: 5,
            tdsAmount: 52.5,
            finalDealAmount: 997.5,
            approvedAmount: 850,
            paidAmount: 250,
            balanceAmount: 747.5,
            remarks: 'Top level remark',
            bankAccountId: '23860c01-e097-492b-a849-87f7178639bc',
            beneficiaryName: 'Market vendor 1',
            bankAccountNo: '87686867676767',
            bankName: 'STATE BANK OF INDIA',
            ifscCode: 'SBIN0001234',
            createdAt: '2026-12-04 19:36:39',
            status: { codeValue: 'Submitted' },
            charges: [
              {
                itemId: 'item-1',
                itemName: 'Loading',
                amount: 150,
                remark: 'OK'
              }
            ],
            deductions: [
              {
                slaMasterId: 'sla-1',
                slaMasterName: 'Delay',
                amount: 100,
                remark: 'OK'
              }
            ]
          }
        }
      }
    }));

    (component as any).loadTripDealFromTrip('b2d3ca34-476b-40da-b658-68fc88e9ca1e');

    expect(mockService.getTripDetail).toHaveBeenCalledTimes(1);
    expect(component.recordId).toBe('29ef3712-0bb3-4a37-b777-0357b815635c');
    expect(component.tripSummary?.hireSlipNo).toBe('HIRE04122026002');
    expect(component.tripSummary?.dealStatus).toBe('Submitted');
    expect(component.tripSummary?.approvedAmount).toBe(850);
    expect(component.tripSummary?.amountPaid).toBe(250);
    expect(component.tripSummary?.amountToBePaid).toBe(747.5);
    expect(component.chargesArray.length).toBe(1);
    expect(component.deductionsArray.length).toBe(1);
    expect(component.form.getRawValue().finalDealAmount).toBe(997.5);
    expect(component.form.getRawValue().paidAmount).toBe(250);
    expect(component.form.getRawValue().balanceAmount).toBe(747.5);
  });

  it('should switch add form to edit mode when selected trip detail already has a tripDeal', () => {
    mockService.getTripDetail.and.returnValue(of({
      status: 'success',
      data: {
        data: {
          id: 'trip-with-deal',
          tripNumber: 'TRIP20260215A',
          finalBidAmount: 1000,
          vendor: {
            id: 'vendor-1',
            name: 'Market vendor 1',
            code: 'VEND-036',
            nameCode: 'Market vendor 1 (VEND-036)',
            tdsPercentage: 5,
            bankDetails: []
          },
          tripDeal: {
            id: 'deal-existing-1',
            dealNumber: 'HIRE04122026002',
            voucherDate: '2026-12-04 05:30:00',
            dueDate: '2026-12-09 05:30:00',
            tripId: 'trip-with-deal',
            freight: 1000,
            totalCharges: 0,
            totalDeduction: 0,
            totalDealAmount: 1000,
            tdsPercentage: 5,
            tdsAmount: 50,
            finalDealAmount: 950,
            remarks: 'Existing deal',
            status: { codeValue: 'Draft' },
            charges: [],
            deductions: []
          }
        }
      }
    }));

    expect(component.isEditMode).toBeFalse();
    component.form.patchValue({ tripId: 'trip-with-deal' });
    component.onTripSelect({ id: 'trip-with-deal', tripNumber: 'TRIP20260215A' });

    expect(component.isEditMode).toBeTrue();
    expect(component.recordId).toBe('deal-existing-1');
    expect(component.tripSummary?.hireSlipNo).toBe('HIRE04122026002');
    expect(component.form.get('remarks')?.value).toBe('Existing deal');
  });

  it('should show payment history, hide Save/Submit buttons, and block save/submit when payment history exists in add or edit mode', () => {
    const dealWithPayments = {
      status: 'success',
      data: {
        data: {
          id: 'trip-paid-1',
          tripNumber: 'TRIP20260215P',
          finalBidAmount: 1000,
          vendor: {
            id: 'vendor-1',
            name: 'Market vendor 1',
            code: 'VEND-036',
            nameCode: 'Market vendor 1 (VEND-036)',
            tdsPercentage: 5,
            bankDetails: []
          },
          tripDeal: {
            id: 'deal-paid-1',
            dealNumber: 'HIRE04122026009',
            voucherDate: '2026-12-04 00:00:00',
            dueDate: '2026-12-09 00:00:00',
            tripId: 'trip-paid-1',
            freight: 1000,
            totalCharges: 0,
            totalDeduction: 0,
            totalDealAmount: 1000,
            tdsPercentage: 5,
            tdsAmount: 50,
            finalDealAmount: 950,
            approvedAmount: 950,
            paidAmount: 200,
            balanceAmount: 750,
            status: { codeValue: 'Approved' },
            charges: [],
            deductions: [],
            payments: [
              {
                id: 'batch-1',
                dealId: 'deal-paid-1',
                dealNumber: 'HIRE04122026009',
                paymentDate: '2026-12-05 05:30:00',
                totalPaidAmount: 200,
                remark: 'Advance batch',
                createdBy: 'Santosh Bhatt',
                createdAt: '2026-12-05 12:23:20',
                payments: [
                  {
                    id: 'pay-line-1',
                    bankAccountId: 'bank-1',
                    paymentDate: '2026-12-05 05:30:00',
                    amount: 200,
                    paymentMode: 'NET_BANKING',
                    referenceNumber: 'UTR999',
                    remark: 'Partial payment',
                    bankAccount: {
                      id: 'bank-1',
                      accountNumber: '83784647565656',
                      ifscCode: 'SBIN0001232',
                      branchName: 'Delhi',
                      bankName: { codeValue: 'ABN AMRO BANK' }
                    }
                  }
                ]
              }
            ]
          }
        }
      }
    };

    mockService.getTripDetail.and.returnValue(of(dealWithPayments));

    // Initially in Add mode with no payment history: Save and Submit buttons are visible
    fixture.detectChanges();
    expect(component.hasPaymentHistory).toBeFalse();
    expect(fixture.nativeElement.querySelectorAll('.sticky-actions-right button').length).toBe(2);

    // Selecting a trip with payment history in Add mode
    component.form.patchValue({ tripId: 'trip-paid-1' });
    component.onTripSelect({ id: 'trip-paid-1', tripNumber: 'TRIP20260215P' });
    fixture.detectChanges();

    expect(component.previousPaymentItems.length).toBe(1);
    expect(component.previousPaymentItems[0].bankAccountLabel).toContain('83784647565656');
    expect(component.previousPaymentItems[0].paidBy).toBe('Santosh Bhatt');
    expect(component.totalPreviousPaidAmount).toBe(200);
    expect(component.hasPaymentHistory).toBeTrue();
    expect(component.isFormReadOnly).toBeTrue();
    expect(component.form.disabled).toBeTrue();
    expect(fixture.nativeElement.querySelectorAll('p-tab').length).toBe(3);
    component.onTabChange('paymentHistory');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.payment-history-table')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.sticky-actions-right')).toBeNull();

    // Also verify in explicit Edit mode (List View)
    component.isEditMode = true;
    component.isViewMode = false;
    component.formViewMode = 'list';
    (component as any).loadTripDealFromTrip('trip-paid-1');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.payment-history-table')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.sticky-actions-right')).toBeNull();

    // Direct Save and Submit calls must be blocked
    component.onSubmit(false);
    component.onSubmit(true);
    expect(mockUtilityService.showWarn).toHaveBeenCalledTimes(2);
    expect(mockService.saveAdvanceVehicleHire).not.toHaveBeenCalled();

    // Clearing trip selection restores editable state
    component.isEditMode = false;
    component.onTripSelect(null);
    fixture.detectChanges();
    expect(component.hasPaymentHistory).toBeFalse();
    expect(component.isFormReadOnly).toBeFalse();
    expect(fixture.nativeElement.querySelector('.payment-history-table')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.sticky-actions-right button').length).toBe(2);
  });

  it('should prefill charge itemName from item.itemName and deduction slaMasterName from slaMaster.KPI.codeValue in edit and view mode', () => {
    const dealPayload = {
      id: '29ef3712-0bb3-4a37-b777-0357b815635c',
      dealNumber: 'HIRE04122026002',
      tripId: 'b2d3ca34-476b-40da-b658-68fc88e9ca1e',
      voucherDate: '2026-12-04 00:00:00',
      freight: 1000,
      charges: [
        {
          id: 'bdf65f91-f20c-4a37-8094-2ca5b5d700de',
          itemId: '32be3b92-5059-44c3-a06b-9e729964b3e2',
          itemName: 'Loading',
          amount: 150,
          remark: 'OK',
          item: {
            id: '32be3b92-5059-44c3-a06b-9e729964b3e2',
            itemCode: 'HHGPACKING001',
            itemName: 'CartonBoxSmallCorSheet001',
            nameCode: 'CartonBoxSmallCorSheet001 (ITEM10000)'
          }
        }
      ],
      deductions: [
        {
          id: 'fd35c731-f9ea-41c0-b0b8-3dc0c374ff71',
          slaMasterId: '029799ad-6b78-4d29-a8c0-83a0a738b1f9',
          slaMasterName: 'Delay',
          amount: 100,
          remark: 'OK',
          slaMaster: {
            id: '029799ad-6b78-4d29-a8c0-83a0a738b1f9',
            KPI: {
              id: '6d085c9c-5a7a-482c-b89c-a4ea6c723fda',
              codeValue: 'Accidents Per Million Km'
            }
          }
        }
      ]
    };

    component.isEditMode = true;
    component.isViewMode = false;
    (component as any).populateForm(dealPayload);
    expect(component.getChargeSelectedOption(component.chargesArray.at(0))).toEqual({
      id: '32be3b92-5059-44c3-a06b-9e729964b3e2',
      itemName: 'CartonBoxSmallCorSheet001',
      nameCode: 'CartonBoxSmallCorSheet001'
    });
    expect(component.getDeductionSelectedOption(component.deductionsArray.at(0))).toEqual({
      id: '029799ad-6b78-4d29-a8c0-83a0a738b1f9',
      displayLabel: 'Accidents Per Million Km',
      KPI: { codeValue: 'Accidents Per Million Km' }
    });

    component.isEditMode = false;
    component.isViewMode = true;
    (component as any).populateForm(dealPayload);
    expect(component.chargesArray.at(0).get('itemName')?.value).toBe('CartonBoxSmallCorSheet001');
    expect(component.deductionsArray.at(0).get('slaMasterName')?.value).toBe('Accidents Per Million Km');
  });

  it('should display server error message as-is on save, edit, and submit failures', () => {
    component.form.patchValue({
      tripId: 'trip-1',
      voucherDate: new Date(2026, 11, 4),
      freight: 1000
    });

    mockService.saveAdvanceVehicleHire.and.returnValue(
      throwError(() => ({ error: { message: 'Deal already approved for this trip' } }))
    );
    component.onSubmit(false);
    expect(component.isSubmitting).toBeFalse();
    expect(mockUtilityService.showError).toHaveBeenCalledWith('Deal already approved for this trip');

    component.isEditMode = true;
    mockService.saveAdvanceVehicleHire.and.returnValue(
      throwError(() => ({ error: { message: ['freight invalid', 'dueDate required'] } }))
    );
    component.onSubmit(false);
    expect(component.isSubmitting).toBeFalse();
    expect(mockUtilityService.showError).toHaveBeenCalledWith('freight invalid, dueDate required');

    mockService.saveAdvanceVehicleHire.and.returnValue(
      throwError(() => ({ error: { error: 'Trip deal cannot be submitted without bank details' } }))
    );
    component.onSubmit(true);
    expect(component.isSubmitting).toBeFalse();
    expect(mockUtilityService.showError).toHaveBeenCalledWith('Trip deal cannot be submitted without bank details');

    mockService.saveAdvanceVehicleHire.and.returnValue(
      throwError(() => ({
        error: {
          status: 'error',
          message:
            '[generateApprovalFlow - Approval] No approval workflow found for this document type. Please configure the workflow first.'
        }
      }))
    );
    component.onSubmit(true);
    expect(component.isSubmitting).toBeFalse();
    expect(mockUtilityService.showError).toHaveBeenCalledWith(
      '[generateApprovalFlow - Approval] No approval workflow found for this document type. Please configure the workflow first.'
    );

    mockService.saveAdvanceVehicleHire.and.returnValue(
      of({ status: 'error', message: 'Server rejected submission' })
    );
    component.onSubmit(true);
    expect(component.isSubmitting).toBeFalse();
    expect(mockUtilityService.showError).toHaveBeenCalledWith('Server rejected submission');
    expect(router.navigateByUrl).not.toHaveBeenCalled();

    mockService.saveAdvanceVehicleHire.and.returnValue(
      of({ status: 'success', message: 'Trip deal saved in draft from server' })
    );
    component.onSubmit(false);
    expect(mockUtilityService.showSuccess).toHaveBeenCalledWith('Trip deal saved in draft from server');

    mockService.saveAdvanceVehicleHire.and.returnValue(
      of({ status: 'success', message: 'Trip deal submitted for approval from server' })
    );
    component.onSubmit(true);
    expect(mockUtilityService.showSuccess).toHaveBeenCalledWith('Trip deal submitted for approval from server');
  });
});
