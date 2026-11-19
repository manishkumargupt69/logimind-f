import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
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
}
