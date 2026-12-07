import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AccountService } from '../../account.service';
import { OperationService } from '@/pages/masterData/operation/operation.service';
import { VendorFormComponent } from './vendor-form.component';

describe('VendorFormComponent', () => {
  let component: VendorFormComponent;
  let fixture: ComponentFixture<VendorFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VendorFormComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(VendorFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default autoCodeGenerated true', () => {
    expect(component.form.get('autoCodeGenerated')?.value).toBeTrue();
  });

  it('should build branchForm with gstNo control', () => {
    expect(component.branchForm.get('gstNo')).toBeDefined();
  });

  it('should sync GST prefix with State Code and PAN', () => {
    const synced = component.syncGstPan('07', 'ABCDE1234F', '07OLDPA1234F1Z5');
    expect(synced).toBe('07ABCDE1234F1Z5');
  });

  it('should validate GST against pattern with Z as 14th character', () => {
    const gstCtrl = component.branchForm.get('gstNo');
    gstCtrl?.setValue('07ABCDE1234F1Z5');
    expect(gstCtrl?.valid).toBeTrue();

    gstCtrl?.setValue('07ABCDE1234F1A5'); // Invalid 14th char (not Z)
    expect(gstCtrl?.invalid).toBeTrue();
  });

  it('should update open branch GST and saved table rows when PAN changes', () => {
    component.vendorBranchesList = [
      {
        branchName: 'Branch 1',
        email: 'b1@example.com',
        mobile: '9876543210',
        stateId: 's1',
        stateCode: '07',
        gstNo: '07OLDPA1234F1Z5',
        gstVerified: false
      }
    ];

    component.form.get('panNo')?.setValue('ABCDE1234F');

    expect(component.vendorBranchesList[0].gstNo).toBe('07ABCDE1234F1Z5');
  });

  it('should have returnUrl configured as /masterData/account/vendor', () => {
    expect(component.returnUrl).toBe('/masterData/account/vendor');
  });

  it('should navigate to /masterData/account/vendor on cancel', () => {
    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate');
    component.onCancel();
    expect(navigateSpy).toHaveBeenCalledWith(['/masterData/account/vendor']);
  });

  it('should default showSubmitButton to true', () => {
    expect(component.showSubmitButton).toBeTrue();
  });

  it('should include submit: true in payload when submitting vendor', () => {
    const accountService = TestBed.inject(AccountService);
    const addSpy = spyOn(accountService, 'addVendor').and.returnValue(of({ data: { id: 'v1' } }));
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate');

    component.form.patchValue({
      name: 'Test Vendor',
      contactPerson: 'Ravi Kumar',
      mobile: '9876543210',
      email: 'vendor@example.com',
      vendorTypes: ['vt1'],
      paymentTermId: 'pt1',
      roleId: 'r1',
      associatedBranches: ['b1'],
      address1: '123 Test St',
      countryId: 'c1',
      stateId: 's1',
      cityId: 'ct1',
      postalCodeId: 'p1',
      panNo: 'ABCDE1234F',
      tanNo: 'ABCD12345E'
    });

    component.bankDetailsList = [
      {
        bankNameId: 'bn1',
        ifscCode: 'SBIN0001234',
        accountNumber: '123456789012',
        branchName: 'Main Branch'
      }
    ];

    component.onSubmit(true);

    expect(addSpy).toHaveBeenCalled();
    const payload = addSpy.calls.mostRecent().args[0];
    expect(payload.submit).toBeTrue();
  });

  it('should not include submit in payload when saving without submit flag', () => {
    const accountService = TestBed.inject(AccountService);
    const addSpy = spyOn(accountService, 'addVendor').and.returnValue(of({ data: { id: 'v1' } }));
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate');

    component.form.patchValue({
      name: 'Test Vendor',
      contactPerson: 'Ravi Kumar',
      mobile: '9876543210',
      email: 'vendor@example.com',
      vendorTypes: ['vt1'],
      paymentTermId: 'pt1',
      roleId: 'r1',
      associatedBranches: ['b1'],
      address1: '123 Test St',
      countryId: 'c1',
      stateId: 's1',
      cityId: 'ct1',
      postalCodeId: 'p1',
      panNo: 'ABCDE1234F',
      tanNo: 'ABCD12345E'
    });

    component.bankDetailsList = [
      {
        bankNameId: 'bn1',
        ifscCode: 'SBIN0001234',
        accountNumber: '123456789012',
        branchName: 'Main Branch'
      }
    ];

    component.onSubmit(false);

    expect(addSpy).toHaveBeenCalled();
    const payload = addSpy.calls.mostRecent().args[0];
    expect(payload.submit).toBeUndefined();
  });

  it('should update selectedCountryData and statePayload on onMobileCountrySelect', () => {
    component.onMobileCountrySelect({
      id: 'c123',
      name: 'India',
      code: 'IN',
      label: 'India (IN)'
    });

    expect(component.selectedCountryData).toEqual({
      id: 'c123',
      nameCode: 'India (IN)'
    });
    expect(component.form.get('countryId')?.value).toBe('c123');
    expect(component.statePayload.filters).toEqual({ countryId: { equals: 'c123' } });
  });

  it('should update selectedCountryData on onCountryOptionSelect', () => {
    const option = { id: 'c456', nameCode: 'United States (US)' };
    component.onCountryOptionSelect(option);
    expect(component.selectedCountryData).toBe(option);
  });

  it('should fetch and set country label via loadCountryLabel using OperationService', () => {
    const operationService = TestBed.inject(OperationService);
    spyOn(operationService, 'getCountry').and.returnValue(of({
      data: {
        data: [{ id: 'c789', nameCode: 'Canada (CA)', name: 'Canada', code: 'CA' }]
      }
    }));

    component.form.get('countryId')?.setValue('c789');

    expect(component.selectedCountryData).toEqual({
      id: 'c789',
      nameCode: 'Canada (CA)'
    });
  });

  it('should load vendor in view-only modal mode from inputs and emit cancelled on onCancel', () => {
    const accountService = TestBed.inject(AccountService);
    const detailSpy = spyOn(accountService, 'detailVendor').and.returnValue(of({
      data: {
        id: 'vendor-123',
        name: 'Acme Logistics',
        contactPerson: 'Alice',
        mobile: '9876543210',
        email: 'alice@acme.com'
      }
    }));
    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate');

    const modalFixture = TestBed.createComponent(VendorFormComponent);
    const modalComponent = modalFixture.componentInstance;
    modalComponent.editId = 'vendor-123';
    modalComponent.vendorId = 'vendor-123';
    modalComponent.viewOnly = true;
    modalComponent.isReadOnly = true;
    modalComponent.isModal = true;
    modalComponent.showActions = false;

    const cancelledSpy = spyOn(modalComponent.cancelled, 'emit');
    modalFixture.detectChanges();

    expect(detailSpy).toHaveBeenCalledWith('vendor-123', jasmine.any(Object));
    expect(modalComponent.isViewMode).toBeTrue();
    expect(modalComponent.isEditMode).toBeTrue();
    expect(modalComponent.form.disabled).toBeTrue();
    expect(modalComponent.form.get('name')?.value).toBe('Acme Logistics');

    modalComponent.onCancel();
    expect(cancelledSpy).toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('should hide tdsPercentage dropdown when tdsApplicable is false and show when true', () => {
    expect(component.tdsPercentagePayload).toEqual({
      filters: { codeType: 'TdsPercentage' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    });
    expect(component.form.get('tdsApplicable')?.value).toBeFalse();
    expect(fixture.nativeElement.querySelector('app-lazy-dropdown[formControlName="tdsPercentage"]')).toBeNull();

    component.form.get('tdsApplicable')?.setValue(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-lazy-dropdown[formControlName="tdsPercentage"]')).toBeTruthy();

    component.selectedTdsPercentageData = { codeValue: '1%' };
    component.form.get('tdsPercentage')?.setValue('1%');
    component.form.get('tdsApplicable')?.setValue(false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-lazy-dropdown[formControlName="tdsPercentage"]')).toBeNull();
    expect(component.form.get('tdsPercentage')?.value).toBeNull();
    expect(component.selectedTdsPercentageData).toBeNull();
  });

  it('should hydrate tdsPercentage in edit mode when tdsApplicable is true', () => {
    const accountService = TestBed.inject(AccountService);
    spyOn(accountService, 'detailVendor').and.returnValue(of({
      data: {
        id: 'vendor-456',
        name: 'TDS Test Vendor',
        tdsApplicable: true,
        tdsPercentage: '2%'
      }
    }));

    const editFixture = TestBed.createComponent(VendorFormComponent);
    const editComponent = editFixture.componentInstance;
    editComponent.editId = 'vendor-456';
    editFixture.detectChanges();

    expect(editComponent.form.get('tdsApplicable')?.value).toBeTrue();
    expect(editComponent.form.get('tdsPercentage')?.value).toBe('2%');
    expect(editComponent.selectedTdsPercentageData).toEqual({ codeValue: '2%' });
  });
});
