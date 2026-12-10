import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { OrderDashboardComponent } from './order-dashboard.component';
import { OrderDashboardData } from './order-dashboard.model';

const TEST_DASHBOARD_DATA: OrderDashboardData = {
  dashboard: 'ORDERS_DASHBOARD',
  orderStatus: {
    total: 1244,
    items: [
      { status: 'DRAFT', count: 42 },
      { status: 'SUBMITTED', count: 68 },
      { status: 'CONFIRMED', count: 95 },
      { status: 'PICKED', count: 54 },
      { status: 'IN_TRANSIT', count: 121 },
      { status: 'DELIVERED', count: 786 },
      { status: 'BILLED', count: 640 },
      { status: 'CANCELLED', count: 38 }
    ]
  },
  orderPerformance: {
    deliveredOnTime: { count: 702, percent: 89.3 },
    deliveredLate: { count: 84, percent: 10.7 },
    runningOnTime: { count: 98, percentOfInTransit: 81.0 },
    runningLate: { count: 23, percentOfInTransit: 19.0 }
  },
  financialPerformance: {
    currency: 'INR',
    revenue: 48200000,
    overallProfitabilityPercent: 18.4,
    byService: [
      { service: 'HOUSEHOLD_SHIFTING', profitabilityPercent: 21.2 },
      { service: 'VEHICLE_TRANSPORT', profitabilityPercent: 14.6 },
      { service: 'OFFICE_RELOCATION', profitabilityPercent: 19.8 },
      { service: 'WAREHOUSING', profitabilityPercent: 24.1 }
    ],
    byLocation: [
      { location: 'Delhi NCR', profitabilityPercent: 19.6 },
      { location: 'Mumbai', profitabilityPercent: 17.2 },
      { location: 'Bengaluru', profitabilityPercent: 20.3 },
      { location: 'Pune', profitabilityPercent: 16.1 },
      { location: 'Hyderabad', profitabilityPercent: 15.4 }
    ]
  },
  customerPerformance: {
    filters: {
      customerId: 'CUST-1042',
      customerName: 'Orbit Tech Pvt Ltd',
      period: { label: 'Nov 2026', from: '2026-11-01', to: '2026-11-30' }
    },
    totalOrders: 64,
    delivered: 58,
    deliveredOnTime: 53,
    deliveredLate: 5,
    cancelled: 2,
    revenue: 3860000,
    profitabilityPercent: 17.9
  },
  tripDelayReasons: {
    totalDelayedTrips: 107,
    items: [
      { reason: 'TRAFFIC_ROAD_CLOSURE', count: 31 },
      { reason: 'VEHICLE_BREAKDOWN', count: 22 },
      { reason: 'CUSTOMER_UNAVAILABLE', count: 17 },
      { reason: 'WEATHER', count: 14 },
      { reason: 'EWAY_BILL_PERMIT', count: 12 },
      { reason: 'LABOUR_SHORTAGE', count: 11 }
    ]
  },
  tripAccidents: {
    totalTrips: 1248,
    minor: { count: 9, percentOfTrips: 0.72 },
    major: { count: 2, percentOfTrips: 0.16 },
    transhipments: { count: 37, percentOfTrips: 2.96 }
  }
};

describe('OrderDashboardComponent', () => {
  let fixture: ComponentFixture<OrderDashboardComponent>;
  let component: OrderDashboardComponent;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrderDashboardComponent],
      providers: [
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(OrderDashboardComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    const req = httpMock.expectOne((r) => r.url.includes('booking/dashboard'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body.fromDate).toBeTruthy();
    expect(req.request.body.toDate).toBeTruthy();
    req.flush({ status: 'success', data: structuredClone(TEST_DASHBOARD_DATA) });
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create and bind order dashboard data from API', () => {
    expect(component).toBeTruthy();
    expect(component.isLoading()).toBeFalse();
    expect(component.totalOrdersCount()).toBe(1244);
    expect(component.orderStatusCards().length).toBe(8);
    expect(component.orderPerformanceCards().length).toBe(4);
    expect(component.serviceProfitabilityBars().length).toBe(4);
    expect(component.locationProfitabilityBars().length).toBe(5);
    expect(component.tripDelayBars().length).toBe(6);
    expect(component.tripAccidentCards().length).toBe(4);
  });

  it('should send fromDate, toDate, and customerId to API on customer select and search', () => {
    component.onFromDateChange(new Date(2026, 10, 1));
    component.onToDateChange(new Date(2026, 10, 30));
    component.onCustomerSelect({
      id: 'cust-uuid-1',
      name: 'Orbit Tech Pvt Ltd',
      nameCode: 'Orbit Tech Pvt Ltd (CUST-1042)'
    });

    const req = httpMock.expectOne((r) => r.url.includes('booking/dashboard'));
    expect(req.request.body).toEqual({
      fromDate: '2026-11-01',
      toDate: '2026-11-30',
      customerId: 'cust-uuid-1'
    });
    req.flush({ status: 'success', data: structuredClone(TEST_DASHBOARD_DATA) });
    fixture.detectChanges();

    component.onSearch();
    const searchReq = httpMock.expectOne((r) => r.url.includes('booking/dashboard'));
    expect(searchReq.request.body).toEqual({
      fromDate: '2026-11-01',
      toDate: '2026-11-30',
      customerId: 'cust-uuid-1'
    });
    searchReq.flush({ status: 'success', data: structuredClone(TEST_DASHBOARD_DATA) });
  });

  it('should compute accurate date ranges for presets and trigger API on non-custom preset select', () => {
    const ref = new Date(2026, 11, 10); // Dec 10, 2026

    const thisWeek = component.calculateDateRange('thisWeek', ref);
    expect(thisWeek.start.getDate()).toBe(4);
    expect(thisWeek.end.getDate()).toBe(10);

    const thisMonth = component.calculateDateRange('thisMonth', ref);
    expect(thisMonth.start.getMonth()).toBe(11);
    expect(thisMonth.start.getDate()).toBe(1);

    const qtr = component.calculateDateRange('qtr', ref);
    expect(qtr.start.getMonth()).toBe(9); // Oct 1
    expect(qtr.start.getDate()).toBe(1);

    const year = component.calculateDateRange('year', ref);
    expect(year.start.getFullYear()).toBe(2026);
    expect(year.start.getMonth()).toBe(0); // Jan 1
    expect(year.start.getDate()).toBe(1);

    component.selectPreset('today');
    const req = httpMock.expectOne((r) => r.url.includes('booking/dashboard'));
    expect(req.request.body.fromDate).toBeTruthy();
    expect(req.request.body.toDate).toBe(req.request.body.fromDate);
    req.flush({ status: 'success', data: structuredClone(TEST_DASHBOARD_DATA) });

    component.selectPreset('custom');
    expect(component.selectedPreset()).toBe('custom');
    httpMock.expectNone((r) => r.url.includes('booking/dashboard'));
  });

  it('should clear data and surface server error without falling back to dummy data', () => {
    component.onSearch();
    const req = httpMock.expectOne((r) => r.url.includes('booking/dashboard'));
    req.flush({ message: 'Unable to fetch dashboard metrics' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(component.dashboardData()).toBeNull();
    expect(component.errorMessage()).toBe('Unable to fetch dashboard metrics');
  });

  it('should format INR revenues in Cr and L', () => {
    expect(component.overallRevenueDisplay()).toBe('₹4.82 Cr');
    expect(component.customerRevenueDisplay()).toBe('₹38.6 L');
    expect(component.overallProfitabilityDisplay()).toBe('18.4%');
    expect(component.customerProfitabilityDisplay()).toBe('17.9%');
  });

  it('should render key section headings without page header title or subtitle', () => {
    const el: HTMLElement = fixture.nativeElement;
    const text = el.textContent ?? '';
    expect(text).not.toContain('Orders Dashboard');
    expect(text).not.toContain('End-to-end performance on Order Management');
    expect(text).toContain('Order Status');
    expect(text).toContain('Order Performance');
    expect(text).toContain('Order Financial Performance');
    expect(text).toContain('Customer wise Performance');
    expect(text).toContain('Orbit Tech Pvt Ltd');
    expect(text).toContain('Trip Delay Reasons');
    expect(text).toContain('Trip Accident / Transhipment');
    expect(text).not.toContain('Total Trip v/s Accident');
  });

  it('should toggle collapsible sections independently', () => {
    expect(component.isSectionCollapsed('orderStatus')).toBeFalse();
    expect(component.isSectionCollapsed('tripAccidents')).toBeFalse();

    component.toggleSection('orderStatus');
    fixture.detectChanges();
    expect(component.isSectionCollapsed('orderStatus')).toBeTrue();
    expect(component.isSectionCollapsed('tripAccidents')).toBeFalse();

    component.toggleSection('orderStatus');
    fixture.detectChanges();
    expect(component.isSectionCollapsed('orderStatus')).toBeFalse();
  });
});
