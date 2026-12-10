import { OrderDashboardData } from './order-dashboard.model';

/**
 * Temporary hardcoded payload matching the Orders Dashboard API contract.
 * Replace the return statement in OrderDashboardService with an ApiClientService call once the API is ready.
 */
export const HARDCODED_ORDER_DASHBOARD_DATA: OrderDashboardData = {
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
