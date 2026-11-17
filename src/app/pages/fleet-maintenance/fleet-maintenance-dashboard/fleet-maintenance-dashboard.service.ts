import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  JOB_SHEET_MANAGMENT_ENDPOINTS,
  ORM_FLEET_MAINTENANCE,
  VEHICLE_ENDPOINTS
} from '@/apiEndPoint';

@Injectable({ providedIn: 'root' })
export class FleetMaintenanceDashboardService {
  private readonly apiClient = inject(ApiClientService);

  getJobSheetTrend(payload: { period: 'weekly' | 'monthly' }): Observable<any> {
    const body = {
      page: 1,
      limit: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      include: { status: { select: { codeValue: true } } }
    };
    return this.apiClient.post<any>(JOB_SHEET_MANAGMENT_ENDPOINTS.GET_ALL, body);
  }

  getOrmTrend(payload: { period: 'weekly' | 'monthly' }): Observable<any> {
    const body = {
      page: 1,
      limit: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      select: {
        id: true,
        ormNumber: true,
        createdAt: true,
        ormType: { select: { codeValue: true } },
        status: { select: { codeValue: true } }
      }
    };
    return this.apiClient.post<any>(ORM_FLEET_MAINTENANCE.GET_ALL, body);
  }

  getVehicleStatusSummary(): Observable<any> {
    const body = {
      page: 1,
      limit: 1,
      sortBy: 'vehicleNumber',
      sortOrder: 'asc'
    };
    return this.apiClient.post<any>(VEHICLE_ENDPOINTS.GET_ALL, body);
  }

  getJobSheetStatusSummary(): Observable<any> {
    const body = {
      page: 1,
      limit: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      include: { status: { select: { codeValue: true } } }
    };
    return this.apiClient.post<any>(JOB_SHEET_MANAGMENT_ENDPOINTS.GET_ALL, body);
  }

  getOrmStatusSummary(): Observable<any> {
    const body = {
      page: 1,
      limit: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      select: {
        id: true,
        ormType: { select: { codeValue: true } },
        status: { select: { codeValue: true } }
      }
    };
    return this.apiClient.post<any>(ORM_FLEET_MAINTENANCE.GET_ALL, body);
  }
}
