export type OrderStatusCode =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'CONFIRMED'
  | 'PICKED'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'BILLED'
  | 'CANCELLED'
  | (string & {});

export interface OrderStatusItem {
  status: OrderStatusCode;
  count: number;
}

export interface OrderStatusSummary {
  total: number;
  items: OrderStatusItem[];
}

export interface DeliveredPerformanceMetric {
  count: number;
  percent: number;
}

export interface RunningPerformanceMetric {
  count: number;
  percentOfInTransit: number;
}

export interface OrderPerformanceSummary {
  deliveredOnTime: DeliveredPerformanceMetric;
  deliveredLate: DeliveredPerformanceMetric;
  runningOnTime: RunningPerformanceMetric;
  runningLate: RunningPerformanceMetric;
}

export interface ServiceProfitabilityItem {
  service: string;
  profitabilityPercent: number;
}

export interface LocationProfitabilityItem {
  location: string;
  profitabilityPercent: number;
}

export interface FinancialPerformanceSummary {
  currency: string;
  revenue: number;
  overallProfitabilityPercent: number;
  byService: ServiceProfitabilityItem[];
  byLocation: LocationProfitabilityItem[];
}

export interface CustomerPerformancePeriod {
  label: string;
  from: string;
  to: string;
}

export interface CustomerPerformanceFilters {
  customerId: string;
  customerName: string;
  period: CustomerPerformancePeriod;
}

export interface CustomerPerformanceSummary {
  filters: CustomerPerformanceFilters;
  totalOrders: number;
  delivered: number;
  deliveredOnTime: number;
  deliveredLate: number;
  cancelled: number;
  revenue: number;
  profitabilityPercent: number;
}

export interface TripDelayReasonItem {
  reason: string;
  count: number;
}

export interface TripDelayReasonsSummary {
  totalDelayedTrips: number;
  items: TripDelayReasonItem[];
}

export interface TripAccidentMetric {
  count: number;
  percentOfTrips: number;
}

export interface TripAccidentsSummary {
  totalTrips: number;
  minor: TripAccidentMetric;
  major: TripAccidentMetric;
  transhipments: TripAccidentMetric;
}

export interface OrderDashboardData {
  dashboard: string;
  orderStatus: OrderStatusSummary;
  orderPerformance: OrderPerformanceSummary;
  financialPerformance: FinancialPerformanceSummary;
  customerPerformance: CustomerPerformanceSummary;
  tripDelayReasons: TripDelayReasonsSummary;
  tripAccidents: TripAccidentsSummary;
}

export interface OrderDashboardApiResponse {
  status?: string;
  message?: string;
  data?: OrderDashboardData;
}

export type OrderDatePresetKey =
  | 'today'
  | 'thisWeek'
  | 'thisMonth'
  | 'qtr'
  | 'year'
  | 'custom';

export interface OrderDashboardFilterPayload {
  fromDate?: string;
  toDate?: string;
  customerId?: string;
  period?: string;
  branchId?: string;
}

export interface CustomerOptionItem {
  id: string;
  name?: string;
  code?: string;
  nameCode: string;
}

export interface OrderStatusCardVm {
  status: string;
  label: string;
  count: number;
  accentColor: string;
}

export interface PerformanceCardVm {
  key: string;
  label: string;
  count: number;
  subText: string;
  accentColor: string;
}

export interface HorizontalBarVm {
  key: string;
  label: string;
  displayValue: string;
  widthPercent: number;
  barColor: string;
}

export interface AccidentCardVm {
  key: string;
  label: string;
  count: number;
  subText: string;
  accentColor: string;
}
