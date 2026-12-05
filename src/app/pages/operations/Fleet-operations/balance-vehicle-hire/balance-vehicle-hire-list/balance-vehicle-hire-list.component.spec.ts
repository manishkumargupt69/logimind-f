import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { BalanceVehicleHireListComponent } from './balance-vehicle-hire-list.component';
import { BalanceVehicleHireService } from '../balance-vehicle-hire.service';
import { UtilityService } from '@/layout/service/utility.service';
import { RoleManagementService } from '@/shared/services/role-management.service';

describe('BalanceVehicleHireListComponent', () => {
  let component: BalanceVehicleHireListComponent;
  let fixture: ComponentFixture<BalanceVehicleHireListComponent>;
  let mockService: jasmine.SpyObj<BalanceVehicleHireService>;

  beforeEach(async () => {
    mockService = jasmine.createSpyObj<BalanceVehicleHireService>('BalanceVehicleHireService', [
      'getBalanceVehicleHireList',
      'deleteBalanceVehicleHire'
    ]);
    mockService.getBalanceVehicleHireList.and.returnValue(of({ data: { data: [], totalRecords: 0 } }));

    await TestBed.configureTestingModule({
      imports: [BalanceVehicleHireListComponent],
      providers: [
        provideHttpClient(),
        provideNoopAnimations(),
        provideRouter([]),
        MessageService,
        { provide: BalanceVehicleHireService, useValue: mockService },
        {
          provide: UtilityService,
          useValue: jasmine.createSpyObj<UtilityService>('UtilityService', ['showWarn', 'showSuccess', 'showError'])
        },
        {
          provide: RoleManagementService,
          useValue: {
            accessControl$: of([]),
            getPermissionsForComponent: () => ['read', 'write', 'delete']
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BalanceVehicleHireListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should omit search when initial search is empty and include default filters', () => {
    const firstCallPayload = mockService.getBalanceVehicleHireList.calls.mostRecent().args[0];
    expect(firstCallPayload.search).toBeUndefined();
    expect(firstCallPayload.filters).toEqual({
      status: { codeValue: 'Approved' },
      balanceAmount: { gt: 0 }
    });
  });

  it('should format search as { name: string } and preserve default filters on onTablePayload', () => {
    mockService.getBalanceVehicleHireList.calls.reset();

    component.onTablePayload({ page: 1, limit: 25, search: 'test', filters: {} });

    const payload = mockService.getBalanceVehicleHireList.calls.mostRecent().args[0];
    expect(payload.search).toEqual({ name: 'test' });
    expect(payload.filters).toEqual({
      status: { codeValue: 'Approved' },
      balanceAmount: { gt: 0 }
    });
  });

  it('should omit search when search is cleared', () => {
    component.onTablePayload({ page: 1, limit: 25, search: 'test', filters: {} });
    mockService.getBalanceVehicleHireList.calls.reset();

    component.onTablePayload({ page: 1, limit: 25, search: '', filters: {} });

    const payload = mockService.getBalanceVehicleHireList.calls.mostRecent().args[0];
    expect(payload.search).toBeUndefined();
  });

  it('should format search as { name: string } in exportFn', () => {
    mockService.getBalanceVehicleHireList.calls.reset();

    component.exportFn({ Excel: true, search: 'test' });

    const payload = mockService.getBalanceVehicleHireList.calls.mostRecent().args[0];
    expect(payload.search).toEqual({ name: 'test' });
    expect(payload.Excel).toBeTrue();
  });
});
