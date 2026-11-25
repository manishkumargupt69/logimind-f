import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { FLEET_DASHBOARD_ENDPOINTS } from '@/apiEndPoint';
import { DriverDashboardResponse, DriverDashboardFilterPayload } from './driver-dashboard.model';

@Injectable({
  providedIn: 'root'
})
export class DriverDashboardService {
  private readonly apiClient = inject(ApiClientService);

  getDriverSummary(payload: DriverDashboardFilterPayload): Observable<DriverDashboardResponse> {
    return this.apiClient.post<DriverDashboardResponse>(
      FLEET_DASHBOARD_ENDPOINTS.DRIVER_SUMMARY,
      payload
    );
  }
}
