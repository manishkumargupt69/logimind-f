import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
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
  let mockUtilityService: jasmine.SpyObj<UtilityService>;
  let router: Router;

  beforeEach(async () => {
    mockService = jasmine.createSpyObj<BalanceVehicleHireService>('BalanceVehicleHireService', [
      'getBalanceVehicleHireList',
      'deleteBalanceVehicleHire'
    ]);
    mockService.getBalanceVehicleHireList.and.returnValue(of({ data: { data: [], totalRecords: 0 } }));

    mockUtilityService = jasmine.createSpyObj<UtilityService>('UtilityService', ['showWarn', 'showSuccess', 'showError']);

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
          useValue: mockUtilityService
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

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));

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

  it('should navigate without trip prefill on simple addData when no row is selected', () => {
    component.onSelectionChange(null);
    component.addData();

    expect(router.navigate).toHaveBeenCalledTimes(1);
    const [commands, extras] = (router.navigate as jasmine.Spy).calls.mostRecent().args;
    expect(commands).toEqual(['form']);
    expect(extras?.queryParams?.['mode']).toBe('add');
    expect(extras?.queryParams?.['tripId']).toBeUndefined();
    expect(extras?.queryParams?.['lockTrip']).toBeUndefined();
    expect(extras?.state).toBeUndefined();
  });

  it('should prefill and lock trip when a single row is selected before addData', () => {
    const selectedRow = { id: 'deal-1', tripId: 'trip-1', trip: { id: 'trip-1', tripNumber: 'TRIP001' } };
    component.onSelectionChange(selectedRow);
    component.addData();

    expect(router.navigate).toHaveBeenCalledTimes(1);
    const [commands, extras] = (router.navigate as jasmine.Spy).calls.mostRecent().args;
    expect(commands).toEqual(['form']);
    expect(extras?.queryParams?.['mode']).toBe('add');
    expect(extras?.queryParams?.['id']).toBe('deal-1');
    expect(extras?.queryParams?.['tripId']).toBe('trip-1');
    expect(extras?.queryParams?.['lockTrip']).toBe('true');
    expect(extras?.state).toEqual({ row: selectedRow, lockTrip: true });
  });

  it('should warn and not navigate when multiple rows are selected for addData', () => {
    component.onSelectionChange([
      { id: 'deal-1', tripId: 'trip-1' },
      { id: 'deal-2', tripId: 'trip-2' }
    ]);
    component.addData();

    expect(mockUtilityService.showWarn).toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
