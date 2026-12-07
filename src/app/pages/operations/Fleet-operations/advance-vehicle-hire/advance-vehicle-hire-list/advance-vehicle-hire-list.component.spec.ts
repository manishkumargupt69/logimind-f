import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { AdvanceVehicleHireListComponent } from './advance-vehicle-hire-list.component';
import { AdvanceVehicleHireService } from '../advance-vehicle-hire.service';
import { UtilityService } from '@/layout/service/utility.service';
import { RoleManagementService } from '@/shared/services/role-management.service';

describe('AdvanceVehicleHireListComponent', () => {
  let component: AdvanceVehicleHireListComponent;
  let fixture: ComponentFixture<AdvanceVehicleHireListComponent>;
  let mockService: jasmine.SpyObj<AdvanceVehicleHireService>;

  beforeEach(async () => {
    mockService = jasmine.createSpyObj<AdvanceVehicleHireService>('AdvanceVehicleHireService', [
      'getAdvanceVehicleHireList',
      'deleteAdvanceVehicleHire'
    ]);
    mockService.getAdvanceVehicleHireList.and.returnValue(of({ data: { data: [], totalRecords: 0 } }));

    await TestBed.configureTestingModule({
      imports: [AdvanceVehicleHireListComponent],
      providers: [
        provideHttpClient(),
        provideNoopAnimations(),
        provideRouter([]),
        MessageService,
        { provide: AdvanceVehicleHireService, useValue: mockService },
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

    fixture = TestBed.createComponent(AdvanceVehicleHireListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should omit search when initial search is empty', () => {
    const firstCallPayload = mockService.getAdvanceVehicleHireList.calls.mostRecent().args[0];
    expect(firstCallPayload.search).toBeUndefined();
  });

  it('should format search as { name: string } when onTablePayload is called with search string', () => {
    mockService.getAdvanceVehicleHireList.calls.reset();

    component.onTablePayload({ page: 1, limit: 25, search: 'test', filters: {} });

    const payload = mockService.getAdvanceVehicleHireList.calls.mostRecent().args[0];
    expect(payload.search).toEqual({ name: 'test' });
  });

  it('should omit search when search is cleared', () => {
    component.onTablePayload({ page: 1, limit: 25, search: 'test', filters: {} });
    mockService.getAdvanceVehicleHireList.calls.reset();

    component.onTablePayload({ page: 1, limit: 25, search: '   ', filters: {} });

    const payload = mockService.getAdvanceVehicleHireList.calls.mostRecent().args[0];
    expect(payload.search).toBeUndefined();
  });

  it('should format search as { name: string } in exportFn', () => {
    mockService.getAdvanceVehicleHireList.calls.reset();

    component.exportFn({ Excel: true, search: 'test' });

    const payload = mockService.getAdvanceVehicleHireList.calls.mostRecent().args[0];
    expect(payload.search).toEqual({ name: 'test' });
    expect(payload.Excel).toBeTrue();
  });
});
