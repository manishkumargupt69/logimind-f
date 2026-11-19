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

export interface OrmDashboardResponse {
  status?: string;
  message?: string;
  data: {
    data?: Array<{ id: string }>;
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
  };
}

export interface OrmSearchPayload {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  select: {
    id: boolean;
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
  };
}

export interface JobSheetSearchPayload {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  search: string;
  filters: Record<string, unknown>;
  include: {
    status: {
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
   * Payload: { page: 1, limit: 1, sortBy: 'createdAt', sortOrder: 'desc', select: { id: true } }
   */
  getOrmStatusSummary(payload?: Partial<OrmSearchPayload>): Observable<OrmDashboardResponse> {
    const body: OrmSearchPayload = {
      page: 1,
      limit: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      select: { id: true },
      ...payload
    };
    return this.apiClient.post<OrmDashboardResponse>(ORM_FLEET_MAINTENANCE.GET_ALL, body);
  }

  getOrmTrend(payload?: { period: 'weekly' | 'monthly' }): Observable<OrmDashboardResponse> {
    return this.getOrmStatusSummary();
  }

  /**
   * Search Workshop Job Sheets
   * Matches: POST jobSheet/search-jobSheet
   * Payload: { page: 1, limit: 1, sortBy: 'createdAt', sortOrder: 'desc', search: '', filters: {}, include: { status: { select: { codeValue: true } } } }
   */
  getJobSheetStatusSummary(payload?: Partial<JobSheetSearchPayload>): Observable<JobSheetDashboardResponse> {
    const body: JobSheetSearchPayload = {
      page: 1,
      limit: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      search: '',
      filters: {},
      include: { status: { select: { codeValue: true } } },
      ...payload
    };
    return this.apiClient.post<JobSheetDashboardResponse>(JOB_SHEET_MANAGMENT_ENDPOINTS.GET_ALL, body);
  }

  getJobSheetTrend(payload?: { period: 'weekly' | 'monthly' }): Observable<JobSheetDashboardResponse> {
    return this.getJobSheetStatusSummary();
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
