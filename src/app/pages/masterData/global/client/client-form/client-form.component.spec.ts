import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ClientFormComponent } from './client-form.component';
import { GlobalService } from '../../global.service';
import { UtilityService } from '@/layout/service/utility.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';

describe('ClientFormComponent', () => {
  let component: ClientFormComponent;
  let fixture: ComponentFixture<ClientFormComponent>;

  const mockGlobalService = {
    getClientDetail: jasmine.createSpy('getClientDetail').and.returnValue(of({ data: { data: {} } })),
    addClient: jasmine.createSpy('addClient').and.returnValue(of({ status: 'success' })),
    updateClient: jasmine.createSpy('updateClient').and.returnValue(of({ status: 'success' }))
  };

  const mockUtilityService = {
    showSuccess: jasmine.createSpy('showSuccess'),
    showError: jasmine.createSpy('showError'),
    showWarn: jasmine.createSpy('showWarn')
  };

  const mockCommonFunctionService = {
    getCurrentUserClientId: jasmine.createSpy('getCurrentUserClientId').and.returnValue(1001)
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientFormComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: GlobalService, useValue: mockGlobalService },
        { provide: UtilityService, useValue: mockUtilityService },
        { provide: CommonFunctionService, useValue: mockCommonFunctionService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ClientFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should mark all controls touched when submitting invalid form', () => {
    component.onSubmit();
    expect(component.form.invalid).toBeTrue();
    expect(component.form.get('name')?.touched).toBeTrue();
    expect(component.form.get('panNo')?.touched).toBeTrue();
  });

  it('should enforce gstNo prefix from selected stateCode and panNo', () => {
    component.onStateSelected({ id: 'state-1', nameCode: 'Delhi', stateCode: '07' });
    component.form.patchValue({ stateId: 'state-1', panNo: 'ABCDE1234F', gstNo: '1Z5' });
    expect(component.form.get('gstNo')?.value).toBe('07ABCDE1234F1Z5');
  });
});
