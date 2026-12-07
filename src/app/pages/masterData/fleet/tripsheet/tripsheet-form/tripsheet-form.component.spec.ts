import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { TripsheetFormComponent } from './tripsheet-form.component';
import { TripsheetService } from '../tripsheet.service';

describe('TripsheetFormComponent', () => {
  let component: TripsheetFormComponent;
  let fixture: ComponentFixture<TripsheetFormComponent>;
  let tripsheetServiceSpy: jasmine.SpyObj<TripsheetService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    window.history.replaceState({}, '');
    tripsheetServiceSpy = jasmine.createSpyObj('TripsheetService', [
      'addTripsheet',
      'updateTripsheet',
      'detailTripsheet'
    ]);
    tripsheetServiceSpy.addTripsheet.and.returnValue(of({}));
    tripsheetServiceSpy.updateTripsheet.and.returnValue(of({}));
    tripsheetServiceSpy.detailTripsheet.and.returnValue(of({ data: { data: {} } }));

    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [TripsheetFormComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        MessageService,
        { provide: TripsheetService, useValue: tripsheetServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TripsheetFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create with an empty helpers array control', () => {
    expect(component).toBeTruthy();
    expect(component.editForm.get('helpers')?.value).toEqual([]);
  });

  it('should include helpers [{ driverId, driverName }] in addTripsheet payload', () => {
    const fromDate = new Date('2026-01-10T00:00:00Z');
    component.onHelpersSelect([
      { id: 'drv-h1', nameCode: 'Helper One - H01', name: 'Helper One' },
      { id: 'drv-h2', nameCode: 'Helper Two - H02', name: 'Helper Two' }
    ]);
    component.editForm.patchValue({
      vehicleId: 'veh-1',
      driverId: 'drv-1',
      fromDate,
      branchId: 'loc-1',
      helpers: ['drv-h1', 'drv-h2']
    });

    component.onSubmit();

    expect(tripsheetServiceSpy.addTripsheet).toHaveBeenCalledWith({
      vehicleId: 'veh-1',
      driverId: 'drv-1',
      fromDate,
      toDate: null,
      branchId: 'loc-1',
      helpers: [
        { driverId: 'drv-h1', driverName: 'Helper One - H01' },
        { driverId: 'drv-h2', driverName: 'Helper Two - H02' }
      ]
    });
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/masterData/fleet/tripsheet']);
  });

  it('should hydrate helpers when editing an existing tripsheet and send updated payload', () => {
    window.history.replaceState({ row: { id: 'ts-1' } }, '');
    tripsheetServiceSpy.detailTripsheet.and.returnValue(
      of({
        data: {
          data: {
            vehicle: { id: 'veh-1', vehicleNumber: 'MH01AB1234' },
            driver: { id: 'drv-1', nameCode: 'Main Driver - D01' },
            branch: { id: 'loc-1', nameCode: 'Mumbai - BOM' },
            fromDate: '2026-01-10T00:00:00.000Z',
            toDate: null,
            helpers: [
              {
                id: 'row-1',
                tripSheetId: 'ts-1',
                driverId: 'drv-h1',
                driverName: 'Helper One - H01'
              }
            ]
          }
        }
      })
    );

    const editFixture = TestBed.createComponent(TripsheetFormComponent);
    const editComponent = editFixture.componentInstance;
    editFixture.detectChanges();

    expect(tripsheetServiceSpy.detailTripsheet).toHaveBeenCalledWith(
      'ts-1',
      jasmine.objectContaining({
        include: jasmine.objectContaining({ helpers: true })
      })
    );
    expect(editComponent.editForm.get('helpers')?.value).toEqual(['drv-h1']);
    expect(editComponent.helpersSelectedOptionsData).toEqual([
      { id: 'drv-h1', nameCode: 'Helper One - H01', name: 'Helper One - H01' }
    ]);

    editComponent.onSubmit();

    expect(tripsheetServiceSpy.updateTripsheet).toHaveBeenCalledWith(
      'ts-1',
      jasmine.objectContaining({
        helpers: [{ driverId: 'drv-h1', driverName: 'Helper One - H01' }]
      })
    );
  });

  it('should invalidate helpers when the selected driver is included in helpers', () => {
    component.editForm.patchValue({
      vehicleId: 'veh-1',
      driverId: 'drv-1',
      fromDate: new Date('2026-01-10T00:00:00Z'),
      branchId: 'loc-1',
      helpers: ['drv-1', 'drv-h1']
    });

    expect(component.editForm.get('helpers')?.hasError('driverInHelpers')).toBeTrue();
    expect(component.editForm.valid).toBeFalse();

    component.onSubmit();
    expect(tripsheetServiceSpy.addTripsheet).not.toHaveBeenCalled();

    component.editForm.patchValue({ driverId: 'drv-2' });
    expect(component.editForm.get('helpers')?.hasError('driverInHelpers')).toBeFalse();
    expect(component.editForm.valid).toBeTrue();
  });
});
