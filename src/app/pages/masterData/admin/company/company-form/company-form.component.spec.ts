import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { CompanyFormComponent } from './company-form.component';
import { AdminService } from '../../admin.service';

describe('CompanyFormComponent', () => {
  let component: CompanyFormComponent;
  let fixture: ComponentFixture<CompanyFormComponent>;
  let adminServiceSpy: jasmine.SpyObj<AdminService>;

  beforeEach(async () => {
    adminServiceSpy = jasmine.createSpyObj<AdminService>(
      'AdminService',
      ['getCompanyDetail', 'addCompany', 'updateCompany'],
      {
        companyDropdownEndpoints: {
          state: 'state/search-state',
          city: 'city/search-city',
          postalCode: 'postalCode/search-postalCode'
        }
      }
    );

    adminServiceSpy.addCompany.and.returnValue(of({ status: 'success' }));
    adminServiceSpy.updateCompany.and.returnValue(of({ status: 'success' }));

    await TestBed.configureTestingModule({
      imports: [CompanyFormComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideRouter([]),
        MessageService,
        { provide: AdminService, useValue: adminServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CompanyFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should validate required company fields on submit', () => {
    component.onSubmit();
    expect(component.companyForm.invalid).toBeTrue();
    expect(adminServiceSpy.addCompany).not.toHaveBeenCalled();
  });

  it('should auto-prefix GST number when valid PAN and stateCode are present', () => {
    component.companyForm.get('panNo')?.setValue('ABCDE1234F');
    component.onGstStateSelect({ id: 'state-1', nameCode: 'Haryana', stateCode: '06' });

    expect(component.gstRowForm.get('gstNo')?.value).toBe('06ABCDE1234F');
  });
});
