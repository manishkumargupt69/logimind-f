import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { CustomerFormComponent } from './customer-form.component';
import { CreditControlService } from '../../credit-control.service';

describe('CustomerFormComponent', () => {
  let component: CustomerFormComponent;
  let fixture: ComponentFixture<CustomerFormComponent>;
  let creditControlServiceSpy: jasmine.SpyObj<CreditControlService>;

  beforeEach(async () => {
    creditControlServiceSpy = jasmine.createSpyObj<CreditControlService>(
      'CreditControlService',
      ['getCustomerDetail', 'getCustomerDocumentTypes', 'addCustomer', 'updateCustomer'],
      {
        customerDropdownEndpoints: {
          quickCode: 'quick/search-generalCode',
          customerGroup: 'customerGroup/search-customerGroup',
          user: 'user/search-user',
          country: 'country/search-country',
          state: 'state/search-state',
          city: 'city/search-city',
          postalCode: 'postalCode/search-postalCode'
        }
      }
    );

    creditControlServiceSpy.getCustomerDocumentTypes.and.returnValue(
      of({
        data: {
          data: [{ id: 'dt-1', category: ['PAN Card', 'GST Certificate'] }]
        }
      })
    );
    creditControlServiceSpy.addCustomer.and.returnValue(of({ status: 'success' }));
    creditControlServiceSpy.updateCustomer.and.returnValue(of({ status: 'success' }));

    await TestBed.configureTestingModule({
      imports: [CustomerFormComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideRouter([]),
        MessageService,
        { provide: CreditControlService, useValue: creditControlServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CustomerFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should validate required customer fields on submit', () => {
    component.onSubmit();
    expect(component.customerForm.invalid).toBeTrue();
    expect(creditControlServiceSpy.addCustomer).not.toHaveBeenCalled();
  });

  it('should toggle code required validator based on autoCodeGenerated', () => {
    const codeCtrl = component.customerForm.get('code');
    expect(codeCtrl?.hasError('required')).toBeFalse();

    component.customerForm.get('autoCodeGenerated')?.setValue(false);
    expect(codeCtrl?.hasError('required')).toBeTrue();

    component.customerForm.get('autoCodeGenerated')?.setValue(true);
    expect(codeCtrl?.hasError('required')).toBeFalse();
  });

  it('should add and remove contact rows and prevent duplicate contacts', () => {
    component.contactRowForm.setValue({
      id: null,
      name: 'Alice',
      phone: '9876543210',
      email: 'alice@example.com',
      role: 'Manager'
    });
    component.saveContactRow();
    expect(component.contactsTableRows().length).toBe(1);

    component.contactRowForm.setValue({
      id: null,
      name: 'Alice',
      phone: '9876543211',
      email: 'alice2@example.com',
      role: 'Lead'
    });
    component.saveContactRow();
    expect(component.contactsTableRows().length).toBe(1);

    component.deleteContactRow(0);
    expect(component.contactsTableRows().length).toBe(0);
  });

  it('should auto-prefix GST number when valid PAN and stateCode are present', () => {
    component.customerForm.get('panNo')?.setValue('ABCDE1234F');
    component.onGstStateSelect({ id: 'state-1', nameCode: 'Haryana', stateCode: '06' });

    expect(component.gstRowForm.get('gstNo')?.value).toBe('06ABCDE1234F');
  });

  it('should add, edit, and reset customerAddress cascading fields', () => {
    component.onAddressTypeSelect({ id: 'type-1', codeValue: 'Billing' });
    component.onAddressCountrySelect({ id: 'country-1', nameCode: 'India (IN)' });
    component.onAddressStateSelect({ id: 'state-1', nameCode: 'Haryana (HR)' });
    component.onAddressCitySelect({ id: 'city-1', name: 'Gurugram' });
    component.onAddressPostalCodeSelect({ id: 'pin-1', code: '122001' });
    component.addressRowForm.patchValue({ address1: '123 Cyber Hub', address2: 'Tower B' });

    component.saveAddressRow();
    expect(component.customerAddressTableRows().length).toBe(1);
    expect(component.customerAddressTableRows()[0].postalCodeValue).toBe('122001');

    component.editAddressRow(0);
    expect(component.editingAddressIndex()).toBe(0);
    expect(component.addressRowForm.get('cityId')?.value).toBe('city-1');
    expect(component.activeTabularTabIndex).toBe(2);
  });

  it('should switch between tabs and toggle tabular view mode', () => {
    expect(component.tabularViewMode()).toBe('tabs');
    component.onTabularTabChange({ index: 1 });
    expect(component.activeTabularTabIndex).toBe(1);

    component.toggleTabularViewMode();
    expect(component.tabularViewMode()).toBe('list');
    component.toggleTabularViewMode();
    expect(component.tabularViewMode()).toBe('tabs');
  });

  it('should submit FormData payload when form is valid', () => {
    component.customerForm.patchValue({
      autoCodeGenerated: true,
      name: 'Acme Logistics',
      mobile: '9876543210',
      email: 'contact@acme.com',
      companyTypeId: 'ct-1',
      customerGroupId: 'cg-1',
      categoryId: 'cat-1',
      panNo: 'ABCDE1234F',
      tanNo: 'AAAA99999A',
      LOBId: 'lob-1',
      salesPersonId: 'sp-1',
      accountManagerId: 'am-1',
      website: 'https://www.acmelogistics.com',
      creditLimit: '50,000',
      address1: '123 Main St',
      countryId: 'country-1',
      stateId: 'state-1',
      cityId: 'city-1',
      postalCodeId: 'pin-1',
      cin: 'L12345MH2020PLC123456'
    });

    component.onSubmit();
    expect(creditControlServiceSpy.addCustomer).toHaveBeenCalledTimes(1);
    const submittedFormData = creditControlServiceSpy.addCustomer.calls.mostRecent().args[0];
    expect(submittedFormData instanceof FormData).toBeTrue();
    const parsedData = JSON.parse(String(submittedFormData.get('data')));
    expect(parsedData.creditLimit).toBe(50000);
    expect(parsedData.cin).toBe('L12345MH2020PLC123456');
  });

  it('should load customer document type categories and include files + filesMeta in FormData', () => {
    expect(creditControlServiceSpy.getCustomerDocumentTypes).toHaveBeenCalledTimes(1);
    expect(component.documentTypeOptionsConfig.staticOptions).toEqual([
      { label: 'PAN Card', value: 'PAN Card' },
      { label: 'GST Certificate', value: 'GST Certificate' }
    ]);

    const mockFile = new File(['dummy content'], 'pan.pdf', { type: 'application/pdf' });
    component.onFilesChange([
      {
        id: 'file-123',
        name: 'pan.pdf',
        size: mockFile.size,
        type: 'application/pdf',
        lastModified: mockFile.lastModified,
        objectURL: 'blob:pan-123',
        originalFile: mockFile,
        documentType: 'PAN Card',
        documentNumber: 'ABCDE1234F',
        description: 'Company PAN'
      }
    ]);

    component.customerId = 'cust-1';
    component.displayDocumentArray = [
      {
        id: 'existing-1',
        name: 'existing.pdf',
        size: 100,
        type: 'application/pdf',
        lastModified: 1,
        objectURL: '',
        originalFile: null,
        attachmentUrl: 'https://example.com/existing.pdf'
      }
    ];
    component.onFileDelete('existing-1');
    expect(component.displayDocumentArray.length).toBe(1);
    expect(component.uploadedFiles.length).toBe(1);

    component.customerForm.patchValue({
      autoCodeGenerated: true,
      name: 'Acme Logistics',
      mobile: '9876543210',
      email: 'contact@acme.com',
      companyTypeId: 'ct-1',
      customerGroupId: 'cg-1',
      categoryId: 'cat-1',
      panNo: 'ABCDE1234F',
      tanNo: 'AAAA99999A',
      LOBId: 'lob-1',
      salesPersonId: 'sp-1',
      accountManagerId: 'am-1',
      website: 'https://www.acmelogistics.com',
      address1: '123 Main St',
      countryId: 'country-1',
      stateId: 'state-1',
      cityId: 'city-1',
      postalCodeId: 'pin-1',
      cin: 'L12345MH2020PLC123456'
    });

    component.onSubmit();
    expect(creditControlServiceSpy.updateCustomer).toHaveBeenCalledTimes(1);
    const updatedFormData = creditControlServiceSpy.updateCustomer.calls.mostRecent().args[1];
    const parsedData = JSON.parse(String(updatedFormData.get('data')));
    expect(parsedData.id).toBeUndefined();
    expect(parsedData.code).toBeUndefined();
    expect(updatedFormData.getAll('files').length).toBe(1);
    const meta = JSON.parse(String(updatedFormData.get('filesMeta')));
    expect(meta.uniqueId).toBe('file-123');
    expect(meta.documentType).toBe('PAN Card');
    expect(meta.objectURL).toBe('blob:pan-123');
    expect(meta.objectUrl).toBe('blob:pan-123');
  });
});
