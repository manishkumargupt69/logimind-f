import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { TripExecutionDetailComponent } from './trip-execution-detail.component';

describe('TripExecutionDetailComponent POD visibility', () => {
  let fixture: ComponentFixture<TripExecutionDetailComponent>;
  let component: TripExecutionDetailComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TripExecutionDetailComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        ConfirmationService,
        MessageService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TripExecutionDetailComponent);
    component = fixture.componentInstance;
  });

  function setupTripAndSegment(
    legBehavior: unknown,
    bookingJobs: Array<{ gcNumber: string; legBehavior: string }> = [],
    segmentCount = 2
  ) {
    const unloadedCn = { cnNumber: 'CN-001', cnId: 'cn-1' };
    const firstSegment = {
      id: 'seg-1',
      sequence: 1,
      location: 'Point A',
      unloadCns: [unloadedCn],
      operationEvents: [{ eventType: 'UNLOAD', cnNumber: 'CN-001', cnId: 'cn-1' }]
    };
    const segments =
      segmentCount > 1
        ? [
            firstSegment,
            {
              id: 'seg-2',
              sequence: 2,
              location: 'Point B',
              unloadCns: [],
              operationEvents: []
            }
          ]
        : [firstSegment];

    component.selectedTrip = {
      id: 'trip-1',
      legBehavior,
      bookingJobs,
      routeSegment: segments
    };

    return { consignment: unloadedCn, segment: firstSegment };
  }

  it('should show POD button when leg behaviour is Delivery', () => {
    const { consignment, segment } = setupTripAndSegment(['Delivery']);
    expect(component.isPodButtonVisible(consignment, segment)).toBeTrue();
  });

  it('should show POD button when leg behaviour is Pickup and Delivery', () => {
    const { consignment, segment } = setupTripAndSegment(['Pickup and Delivery']);
    expect(component.isPodButtonVisible(consignment, segment)).toBeTrue();
  });

  it('should hide POD button when leg behaviour is Pickup even on non-last segment', () => {
    const { consignment, segment } = setupTripAndSegment(['Pickup'], [{ gcNumber: 'CN-001', legBehavior: 'Pickup' }], 2);
    expect(component.isPodButtonVisible(consignment, segment)).toBeFalse();
  });

  it('should hide POD button when leg behaviour is Linehaul even on non-last segment', () => {
    const { consignment, segment } = setupTripAndSegment(['Linehaul'], [{ gcNumber: 'CN-001', legBehavior: 'Linehaul' }], 2);
    expect(component.isPodButtonVisible(consignment, segment)).toBeFalse();
  });

  it('should hide POD button when leg behaviour is missing', () => {
    const { consignment, segment } = setupTripAndSegment(null, [], 2);
    expect(component.isPodButtonVisible(consignment, segment)).toBeFalse();
  });

  it('should evaluate POD visibility per CN when a trip contains mixed leg behaviours', () => {
    const cnPickup = { cnNumber: 'CN-PICKUP', cnId: 'cn-p' };
    const cnDelivery = { cnNumber: 'CN-DELIVERY', cnId: 'cn-d' };
    const segment = {
      id: 'seg-1',
      sequence: 1,
      location: 'Point A',
      unloadCns: [cnPickup, cnDelivery],
      operationEvents: [
        { eventType: 'UNLOAD', cnNumber: 'CN-PICKUP', cnId: 'cn-p' },
        { eventType: 'UNLOAD', cnNumber: 'CN-DELIVERY', cnId: 'cn-d' }
      ]
    };

    component.selectedTrip = {
      id: 'trip-2',
      legBehavior: ['Pickup', 'Delivery'],
      bookingJobs: [
        { gcNumber: 'CN-PICKUP', legBehavior: 'Pickup' },
        { gcNumber: 'CN-DELIVERY', legBehavior: 'Delivery' }
      ],
      routeSegment: [segment]
    };

    expect(component.isPodButtonVisible(cnPickup, segment)).toBeFalse();
    expect(component.isPodButtonVisible(cnDelivery, segment)).toBeTrue();
  });

  it('should hide POD button when CN is not unloaded yet even for Delivery leg', () => {
    const cnPending = { cnNumber: 'CN-002', cnId: 'cn-2' };
    const segment = {
      id: 'seg-1',
      sequence: 1,
      location: 'Point A',
      unloadCns: [cnPending],
      operationEvents: []
    };

    component.selectedTrip = {
      id: 'trip-3',
      legBehavior: ['Delivery'],
      bookingJobs: [{ gcNumber: 'CN-002', legBehavior: 'Delivery' }],
      routeSegment: [segment]
    };

    expect(component.isPodButtonVisible(cnPending, segment)).toBeFalse();
  });
});

describe('TripExecutionDetailComponent UNLOAD excess GHU calculation', () => {
  let fixture: ComponentFixture<TripExecutionDetailComponent>;
  let component: TripExecutionDetailComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TripExecutionDetailComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        ConfirmationService,
        MessageService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TripExecutionDetailComponent);
    component = fixture.componentInstance;
  });

  function setupUnloadDialogWithGhus(ghuNumbers: string[], totalPackages = ghuNumbers.length) {
    const cn = {
      cnNumber: 'CN44',
      cnId: 'cn-44',
      totalPackages,
      ghuDetails: ghuNumbers.map((num, idx) => ({
        id: `ghu-${idx + 1}`,
        ghuId: `ghu-type-${idx + 1}`,
        ghuNumber: num,
        ghuName: 'Cartoon Box',
        ghuCode: 'GHU002'
      }))
    };

    const segment: any = {
      id: 'seg-unload',
      sequence: 2,
      location: 'Dest',
      loadCns: [],
      unloadCns: [cn],
      unloadCnsDetails: [cn],
      operationEvents: []
    };

    component.selectedTrip = {
      id: 'trip-44',
      routeSegment: [segment]
    };

    component.openTripExecutionActionDialog(segment, 'UNLOAD', 'CN44');
    return { cn, segment };
  }

  it('should add extra rows based on selected (ticked) GHU count when Selected Qty is manually increased', () => {
    setupUnloadDialogWithGhus(['MY126', 'MY127', 'MY128', 'MY129', 'MY130', 'MY131', 'MY132'], 7);

    expect(component.selectedGhuSet().size).toBe(7);
    expect(component.executionItems.at(0).controls.unloadQty.value).toBe(7);
    expect(component.excessGhuRows().length).toBe(0);

    // Untick 2 rows -> Selected Qty drops to 5
    component.toggleGhuSelection('MY126', false);
    component.toggleGhuSelection('MY127', false);
    expect(component.selectedGhuSet().size).toBe(5);
    expect(component.executionItems.at(0).controls.unloadQty.value).toBe(5);

    // Manually increase Selected Qty from 5 to 7 -> should add 2 extra rows (7 - 5)
    component.executionItems.at(0).controls.unloadQty.setValue(7);
    component.onCnSelectedQtyChange('7');
    component.onCnSelectedQtyChangeOrBlur('7');

    expect(component.excessGhuRows().length).toBe(2);
  });

  it('should dynamically reduce extra rows and keep unloadQty synced with ticked + extra rows', () => {
    setupUnloadDialogWithGhus(['MY126', 'MY127', 'MY128', 'MY129', 'MY130', 'MY131', 'MY132'], 7);

    component.toggleGhuSelection('MY126', false);
    component.toggleGhuSelection('MY127', false);

    component.executionItems.at(0).controls.unloadQty.setValue(7);
    component.onCnSelectedQtyChange('7');
    expect(component.excessGhuRows().length).toBe(2);

    // Tick one more standard row while 2 extra rows exist -> Selected Qty becomes 6 + 2 = 8
    component.toggleGhuSelection('MY126', true);
    expect(component.selectedGhuSet().size).toBe(6);
    expect(component.executionItems.at(0).controls.unloadQty.value).toBe(8);

    // Delete 1 extra row -> Selected Qty becomes 6 + 1 = 7
    component.removeExcessRow(0);
    expect(component.excessGhuRows().length).toBe(1);
    expect(component.executionItems.at(0).controls.unloadQty.value).toBe(7);

    // Decrease Selected Qty back to 6 -> 0 extra rows
    component.executionItems.at(0).controls.unloadQty.setValue(6);
    component.onCnSelectedQtyChange('6');
    expect(component.excessGhuRows().length).toBe(0);
  });

  it('should fall back to totalPackages as excess base when no standard GHU list exists', () => {
    setupUnloadDialogWithGhus([], 5);

    expect(component.availableGhusForCurrentCn().length).toBe(0);
    component.executionItems.at(0).controls.unloadQty.setValue(7);
    component.onCnSelectedQtyChange('7');

    expect(component.excessGhuRows().length).toBe(2);
  });
});
