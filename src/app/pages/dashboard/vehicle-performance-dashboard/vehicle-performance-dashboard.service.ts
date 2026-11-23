import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { FLEET_DASHBOARD_ENDPOINTS } from '@/apiEndPoint';
import { VehiclePerformanceDashboardResponse } from './vehicle-performance-dashboard.model';

@Injectable({
  providedIn: 'root'
})
export class VehiclePerformanceDashboardService {
  private readonly apiClient = inject(ApiClientService);

  getVehiclePerformanceSummary(payload: { includeEmpty?: boolean } = { includeEmpty: true }): Observable<VehiclePerformanceDashboardResponse> {
    return this.apiClient.post<VehiclePerformanceDashboardResponse>(
      FLEET_DASHBOARD_ENDPOINTS.VEHICLE_PERFORMANCE_SUMMARY,
      payload
    );
  }
}
