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
