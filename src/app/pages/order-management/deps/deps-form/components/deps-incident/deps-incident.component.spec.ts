import { SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { OrderManagementService } from '../../../../order-management.service';
import { DepsIncidentComponent } from './deps-incident.component';
import { buildDepsIncidentFormGroup } from './deps-incident-form.helper';

describe('DepsIncidentComponent', () => {
  let component: DepsIncidentComponent;
  let fixture: ComponentFixture<DepsIncidentComponent>;
  let orderServiceSpy: jasmine.SpyObj<OrderManagementService>;
  let utilityServiceSpy: jasmine.SpyObj<UtilityService>;

  const sampleResponse = {
    status: 'success',
    message: 'Data loaded',
    data: {
      data: [
        {
          id: 'c67bb3a2-56d5-4734-a70f-00d2c3212510',
          depsCaseNumber: 'DEPS035',
          consignorName: 'AMAZON PAPYRUS CHEMICALS PVT. LTD. - New Delhi GPO - 110001',
          consigneeName: 'AMAZON PAPYRUS CHEMICALS PVT. LTD. - Gurgaon - 122001',
          incidents: [
            {
              id: 'other-incident-id',
              depsIncidentNumber: 'INC055',
              depsType: 'Damage',
              incidentPkgQty: 1,
              packageNumbers: ['PKG1']
            },
            {
              id: '4c0c824a-eac3-4787-a425-f710b57c865a',
              depsCaseId: 'c67bb3a2-56d5-4734-a70f-00d2c3212510',
              depsIncidentNumber: 'INC056',
              depsIncidentStatusId: 'b632195a-e56c-4828-865e-20667cddaa99',
              incidentLocation: 'Trip',
              incidentEvent: 'Unloading',
              incidentDateTime: '2026-12-08 16:22:09',
              incidentReportingDateTime: '2026-12-08 17:08:39',
              incidentDescription: 'Automatic Excess detected during Unload event (Expected: 3, Unloaded: 5)',
              incidentReportedBy: 'Internal',
              incidentClaimAmount: 0,
              depsType: 'Excess',
              depsReasonId: null,
              incidentPkgQty: 2,
              packageNumbers: ['MY178', 'MY179'],
              cnInvoiceQty: null,
              cnInvoiceValue: null,
              sealStatus: null
            }
          ],
          bookingRequest: { bookingNo: 'BR08120012' },
          cn: { gcNumber: 'CN56' },
          depsCaseStatus: { codeValue: 'Open' },
          bookingBranch: { nameCode: 'Gurgaon (GGN)' },
          deliveryBranch: { nameCode: 'Gurugram (GGN)' },
          customer: { nameCode: 'AMAZON PAPYRUS CHEMICALS PVT. LTD. (C6774)' },
          consignor: { nameCode: 'AMAZON PAPYRUS CHEMICALS PVT. LTD. - New Delhi GPO - 110001 (SHIP006)' },
          consignee: { nameCode: 'AMAZON PAPYRUS CHEMICALS PVT. LTD. - Gurgaon - 122001 (SHIP009)' }
        }
      ],
      totalRecords: 1,
      totalPages: 1,
      currentPage: 1
    }
  };

  beforeEach(async () => {
    orderServiceSpy = jasmine.createSpyObj('OrderManagementService', ['getDeps']);
    utilityServiceSpy = jasmine.createSpyObj('UtilityService', ['showError']);

    await TestBed.configureTestingModule({
      imports: [DepsIncidentComponent],
      providers: [
        provideNoopAnimations(),
        { provide: OrderManagementService, useValue: orderServiceSpy },
        { provide: UtilityService, useValue: utilityServiceSpy },
        {
          provide: TranslationService,
          useValue: { translate: (_key: string, fallback?: string) => fallback || _key }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DepsIncidentComponent);
    component = fixture.componentInstance;
  });

  it('should query search-deps by incidentId and populate matching incident form in read-only mode', () => {
    const incidentId = '4c0c824a-eac3-4787-a425-f710b57c865a';
    orderServiceSpy.getDeps.and.returnValue(of(sampleResponse));

    component.incidentId = incidentId;
    component.isReadOnly = true;
    component.ngOnChanges({
      incidentId: new SimpleChange(null, incidentId, true)
    });
    fixture.detectChanges();

    expect(orderServiceSpy.getDeps).toHaveBeenCalledWith({
      page: 1,
      limit: 25,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      filters: {
        incidents: {
          some: {
            id: incidentId
          }
        }
      },
      include: {
        incidents: true,
        bookingRequest: { select: { bookingNo: true } },
        cn: { select: { gcNumber: true } },
        depsCaseStatus: { select: { codeValue: true } },
        bookingBranch: { select: { nameCode: true } },
        deliveryBranch: { select: { nameCode: true } },
        customer: { select: { nameCode: true } },
        consignor: { select: { nameCode: true } },
        consignee: { select: { nameCode: true } }
      }
    });

    expect(component.caseSummary?.depsCaseNumber).toBe('DEPS035');
    expect(component.caseSummary?.cnNumber).toBe('CN56');
    expect(component.caseSummary?.bookingNo).toBe('BR08120012');
    expect(component.activeForm).toBeTruthy();
    expect(component.activeForm?.disabled).toBeTrue();
    expect(component.activeForm?.get('depsIncidentNumber')?.value).toBe('INC056');
    expect(component.activeForm?.get('depsType')?.value).toBe('Excess');
    expect(component.activeForm?.get('incidentPkgQty')?.value).toBe(2);
    expect(component.activeForm?.get('packageNumbers')?.value).toEqual(['MY178', 'MY179']);
    expect(component.activeForm?.get('incidentLocation')?.value).toBe('Trip');
    expect(component.activeForm?.get('incidentEvent')?.value).toBe('Unloading');
    expect(component.effectiveSerials.map((s) => s.value)).toEqual(['MY178', 'MY179']);
  });

  it('should render using provided form input without calling search-deps', () => {
    const fb = TestBed.inject(FormBuilder);
    component.form = buildDepsIncidentFormGroup(fb, {
      depsIncidentNumber: 'INC001',
      depsType: 'Damage',
      incidentPkgQty: 1,
      packageNumbers: ['PKG1']
    });
    component.availableSerials = [{ label: 'PKG1', value: 'PKG1' }];

    fixture.detectChanges();

    expect(orderServiceSpy.getDeps).not.toHaveBeenCalled();
    expect(component.caseSummary).toBeNull();
    expect(component.activeForm).toBe(component.form);
    expect(component.effectiveSerials).toEqual([{ label: 'PKG1', value: 'PKG1' }]);
  });

  it('should set error state and notify when search-deps fails', () => {
    const incidentId = 'missing-id';
    orderServiceSpy.getDeps.and.returnValue(throwError(() => new Error('Network error')));

    component.incidentId = incidentId;
    component.ngOnChanges({
      incidentId: new SimpleChange(null, incidentId, true)
    });
    fixture.detectChanges();

    expect(component.hasError).toBeTrue();
    expect(component.activeForm).toBeNull();
    expect(utilityServiceSpy.showError).toHaveBeenCalledWith('Failed to load DEPS details');
  });
});
