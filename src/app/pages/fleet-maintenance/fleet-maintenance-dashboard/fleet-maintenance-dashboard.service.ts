import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  FLEET_DASHBOARD_ENDPOINTS,
  JOB_SHEET_MANAGMENT_ENDPOINTS,
  ORM_FLEET_MAINTENANCE,
  VEHICLE_ENDPOINTS
} from '@/apiEndPoint';

// ORM interfaces
export interface OrmSummaryTypeItem {
  typeId?: string;
  typeName: string;
  typeCode?: string;
  count: number;
}

export interface OrmSummaryStatusItem {
  statusId?: string;
  statusName?: string;
  statusCode?: string;
  count: number;
}

export interface OrmTrendTypeItem {
  typeId?: string;
  typeName: string;
  typeCode: string;
}

export interface OrmTrendDayByTypeItem {
  typeId?: string;
  typeName: string;
  typeCode: string;
  count: number;
}

export interface OrmTrendDayItem {
  day: string;
  date: string;
  dayOfMonth?: number;
  total: number;
  byType?: OrmTrendDayByTypeItem[];
  typeCounts?: Record<string, number>;
}

export interface OrmTrendData {
  period: 'WEEKLY' | 'MONTHLY';
  view?: string;
  dateField?: string;
  startDate: string;
  endDate: string;
  total: number;
  types?: OrmTrendTypeItem[];
  trend: OrmTrendDayItem[];
}

export interface OrmDashboardResponse {
  status?: string;
  message?: string;
  data: {
    data?: any[];
    totalRecords: number;
    totalPages?: number;
    currentPage?: number;
    typeSummary?: {
      total: number;
      byType: OrmSummaryTypeItem[];
    };
    statusSummary?: {
      total: number;
      byStatus: OrmSummaryStatusItem[];
    };
    trend?: OrmTrendData;
  };
}

export interface OrmSearchPayload {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
  includeTrend?: boolean;
  trendPeriod?: 'WEEKLY' | 'MONTHLY';
  trendDate?: string;
  filters?: Record<string, unknown>;
  select?: {
    id?: boolean;
    ormNumber?: boolean;
    [key: string]: any;
  };
}

// JobSheet interfaces
export interface JobSheetSummaryStatusItem {
  statusId?: string;
  statusName: string;
  statusCode?: string;
  status?: { codeValue?: string };
  count: number;
}

export interface JobSheetSummaryTypeItem {
  typeId?: string;
  typeName: string;
  typeCode?: string;
  count: number;
}

export interface JobSheetTrendTypeItem {
  typeId?: string;
  typeName: string;
  typeCode: string;
}

export interface JobSheetTrendDayByTypeItem {
  typeId?: string;
  typeName: string;
  typeCode: string;
  count: number;
}

export interface JobSheetTrendDayItem {
  day: string;
  date: string;
  dayOfMonth?: number;
  total: number;
  byType?: JobSheetTrendDayByTypeItem[];
  typeCounts?: Record<string, number>;
}

export interface JobSheetTrendData {
  period: 'WEEKLY' | 'MONTHLY';
  view?: string;
  dateField?: string;
  startDate: string;
  endDate: string;
  total: number;
  types?: JobSheetTrendTypeItem[];
  trend: JobSheetTrendDayItem[];
}

export interface JobSheetDashboardResponse {
  status?: string;
  message?: string;
  data: {
    data?: any[];
    totalRecords: number;
    totalPages?: number;
    currentPage?: number;
    statusSummary?: {
      total: number;
      byStatus: JobSheetSummaryStatusItem[];
    };
    typeSummary?: {
      total: number;
      byType: JobSheetSummaryTypeItem[];
    };
    trend?: JobSheetTrendData;
  };
}

export interface JobSheetSearchPayload {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
  includeTrend?: boolean;
  trendPeriod?: 'WEEKLY' | 'MONTHLY';
  trendDate?: string;
  filters?: Record<string, unknown>;
  include?: {
    status?: {
      select: {
        codeValue: boolean;
      };
    };
  };
}

// Vehicle interfaces
export interface VehicleSummaryStatusItem {
  statusId?: string;
  statusName: string;
  statusCode: string;
  count: number;
}

export interface VehicleDashboardSummary {
  count?: number;
  total?: number;
  totalCount?: number;
  totalMaintenance?: number;
  totalDna?: number;
  totalAvailable?: number;
  totalInTrip?: number;
  totalBreakdown?: number;
}

export interface VehicleDashboardResponse {
  status?: string;
  message?: string;
  data: {
    data?: any[];
    totalRecords: number;
    totalPages?: number;
    currentPage?: number;
    statusSummary?: {
      total: number;
      byStatus: VehicleSummaryStatusItem[];
    };
    summary?: VehicleDashboardSummary;
  };
}

export interface VehicleSearchPayload {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

// JobSheet Dashboard Summary (fleetDashboard/jobsheet-summary) interfaces
export interface JobSheetSummaryPayload {
  limit?: number;
}

export interface JobSheetSummaryStatusBreakdown {
  status: string;
  count: number;
}

export interface JobSheetSummaryTypeBreakdown {
  type: string;
  count: number;
}

export interface JobSheetSummaryMetrics {
  totalJobSheets: number;
  openJobSheets: number;
  closedJobSheets: number;
  statusBreakdown: JobSheetSummaryStatusBreakdown[];
  typeBreakdown: JobSheetSummaryTypeBreakdown[];
  delayedJobSheets: number;
  delayRatePercent: number;
  vehiclesDueForPmWithoutJobSheet: number;
}

export interface JobSheetDelayItem {
  jobSheetId: string;
  jobSheetNumber: string;
  vehicleNumber: string;
  locationName: string;
  status: string;
  vehicleInDate: string;
  expectedCompletionDate: string;
  actualCompletionDate: string | null;
  delayType: string;
  delayHours: number;
  delayDays: number;
}

export interface JobSheetDelayAnalytics {
  totalEvaluatedWithDeadline: number;
  totalDelayed: number;
  currentlyOverdue: number;
  completedWithDelay: number;
  onTimeCompleted: number;
  delayRatePercent: number;
  delayedList: JobSheetDelayItem[];
}

export interface PreventiveOverdueWorkItem {
  workItemId: string;
  workItemName: string;
  workGroup: string;
  dueByRunKm: boolean;
  dueByDays: boolean;
  everyRunKm: number | null;
  periodDays: number | null;
  kmSinceLastDone: number;
  daysSinceLastDone: number;
  overdueKm: number;
  overdueDays: number;
}

export interface PreventiveOverdueVehicle {
  vehicleId: string;
  vehicleNumber: string;
  make: string;
  model: string;
  vehicleStatus: string;
  currentKm: number;
  overdueWorkItemsCount: number;
  maxOverdueDays: number;
  maxOverdueKm: number;
  overdueWorkItems: PreventiveOverdueWorkItem[];
}

export interface PreventiveOverdueWithoutJobSheet {
  totalVehicles: number;
  vehicles: PreventiveOverdueVehicle[];
}

export interface TopItemUsed {
  itemId: string;
  itemCode: string;
  itemName: string;
  uom: string;
  itemGroup: string;
  totalConsumedQty: number;
  totalIssuedQty: number;
  totalAmount: number;
  jobSheetsCount: number;
}

export interface TopJobWorkItem {
  workItemId: string;
  workItemCode: string;
  workItemName: string;
  workGroup: string;
  assignedCount: number;
  completedCount: number;
  pendingCount: number;
  jobSheetsCount: number;
}

export interface JobSheetSummaryApiData {
  period: string;
  startDate: string;
  endDate: string;
  summary: JobSheetSummaryMetrics;
  delayAnalytics: JobSheetDelayAnalytics;
  preventiveOverdueWithoutJobSheet: PreventiveOverdueWithoutJobSheet;
  topItemsUsed: TopItemUsed[];
  topJobWork: TopJobWorkItem[];
}

export interface JobSheetSummaryApiResponse {
  status?: string;
  message?: string;
  data: JobSheetSummaryApiData;
}

// Mechanic Dashboard Summary (jobsheet/mechanic-dashboard-summary) interfaces
export interface MechanicDashboardSummaryPayload {
  limit?: number;
  page?: number;
}

export interface MechanicDashboardSummaryMetrics {
  totalMechanics: number;
  workingOnJobSheet: number;
  onHold: number;
  assignedPending: number;
  available: number;
  completelyIdle: number;
}

export interface MechanicWorkGroup {
  id: string;
  itemWorkGroupId?: string;
  itemWorkGroupName: string;
  description?: string;
  itemGroupName?: string;
  itemGroupCode?: string | null;
}

export interface MechanicActiveAssignment {
  assignmentId: string;
  jobSheetId: string;
  jobSheetNumber: string;
  vehicleNumber: string;
  locationId?: string;
  locationName?: string;
  workItemName: string;
  status: string;
  holdDate?: string | null;
}

export interface MechanicDashboardItem {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  employeeCode?: string | null;
  mechanicType?: string | null;
  workGroup?: MechanicWorkGroup | null;
  baseLocation?: string | null;
  liveStatus: string;
  activeAssignment?: MechanicActiveAssignment | null;
  pendingTasksCount: number;
}

export interface MechanicDashboardPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface MechanicDashboardData {
  summary: MechanicDashboardSummaryMetrics;
  mechanics: MechanicDashboardItem[];
  pagination?: MechanicDashboardPagination;
}

export interface MechanicDashboardResponse {
  status?: string;
  message?: string;
  data: MechanicDashboardData;
}

@Injectable({ providedIn: 'root' })
export class FleetMaintenanceDashboardService {
  private readonly apiClient = inject(ApiClientService);

  /**
   * Search On-Road Maintenance (ORM)
   * Matches: POST onRoadMaintenance/search-onRoadMaintenance
   * Payload: { page: 1, limit: 1, sortBy: 'createdAt', sortOrder: 'desc', includeTrend: true, trendPeriod: 'MONTHLY', trendDate: 'YYYY-MM-DD', select: { id: true, ormNumber: true }, filters: {} }
   */
  getOrmStatusSummary(payload?: Partial<OrmSearchPayload>): Observable<OrmDashboardResponse> {
    const today = new Date().toISOString().slice(0, 10);
    const body: OrmSearchPayload = {
      page: 1,
      limit: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      includeTrend: true,
      trendPeriod: payload?.trendPeriod || 'MONTHLY',
      trendDate: payload?.trendDate || today,
      select: { id: true, ormNumber: true },
      filters: {},
      ...payload
    };
    return this.apiClient.post<OrmDashboardResponse>(ORM_FLEET_MAINTENANCE.GET_ALL, body);
  }

  getOrmTrend(payload?: Partial<OrmSearchPayload>): Observable<OrmDashboardResponse> {
    return this.getOrmStatusSummary({
      includeTrend: true,
      ...payload
    });
  }

  /**
   * Search Workshop Job Sheets
   * Matches: POST jobSheet/search-jobSheet
   * Payload: { page: 1, limit: 1, sortBy: 'createdAt', sortOrder: 'desc', search: '', includeTrend: true, trendPeriod: 'MONTHLY', trendDate: 'YYYY-MM-DD', filters: {} }
   */
  getJobSheetStatusSummary(payload?: Partial<JobSheetSearchPayload>): Observable<JobSheetDashboardResponse> {
    const today = new Date().toISOString().slice(0, 10);
    const body: JobSheetSearchPayload = {
      page: 1,
      limit: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      search: '',
      includeTrend: true,
      trendPeriod: payload?.trendPeriod || 'MONTHLY',
      trendDate: payload?.trendDate || today,
      filters: {},
      ...payload
    };
    return this.apiClient.post<JobSheetDashboardResponse>(JOB_SHEET_MANAGMENT_ENDPOINTS.GET_ALL, body);
  }

  getJobSheetTrend(payload?: Partial<JobSheetSearchPayload>): Observable<JobSheetDashboardResponse> {
    return this.getJobSheetStatusSummary({
      includeTrend: true,
      ...payload
    });
  }

  /**
   * Search Fleet Vehicles
   * Matches: POST vehicle/search-vehicle
   * Payload: { page: 1, limit: 1, sortBy: 'createdAt', sortOrder: 'desc' }
   */
  getVehicleStatusSummary(payload?: Partial<VehicleSearchPayload>): Observable<VehicleDashboardResponse> {
    const body: VehicleSearchPayload = {
      page: 1,
      limit: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      ...payload
    };
    return this.apiClient.post<VehicleDashboardResponse>(VEHICLE_ENDPOINTS.GET_ALL, body);
  }

  /**
   * Fetch JobSheet Dashboard Summary (delay analytics, PM overdue without job sheet, top items used, top job work)
   * Matches: POST fleetDashboard/jobsheet-summary
   */
  getJobSheetDashboardSummary(payload: JobSheetSummaryPayload = { limit: 5 }): Observable<JobSheetSummaryApiResponse> {
    return this.apiClient.post<JobSheetSummaryApiResponse>(
      FLEET_DASHBOARD_ENDPOINTS.JOBSHEET_SUMMARY,
      payload
    );
  }

  /**
   * Fetch Mechanic Dashboard Summary (summary counts, live status, active assignments, top mechanics)
   * Matches: POST jobsheet/mechanic-dashboard-summary
   */
  getMechanicDashboardSummary(payload: MechanicDashboardSummaryPayload = { limit: 5 }): Observable<MechanicDashboardResponse> {
    return this.apiClient.post<MechanicDashboardResponse>(
      JOB_SHEET_MANAGMENT_ENDPOINTS.MECHANIC_DASHBOARD_SUMMARY,
      payload
    );
  }
}
