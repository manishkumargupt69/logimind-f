import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { FLEET_DASHBOARD_ENDPOINTS } from '@/apiEndPoint';
import { VehicleMasterDashboardResponse } from './vehicle-master-dashboard.model';

export interface VehicleMasterFilterPayload {
  startDate?: string;
  endDate?: string;
  includeEmpty?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class VehicleMasterDashboardService {
  private readonly apiClient = inject(ApiClientService);

  getVehicleMasterSummary(payload: VehicleMasterFilterPayload = { includeEmpty: true }): Observable<VehicleMasterDashboardResponse> {
    return this.apiClient.post<VehicleMasterDashboardResponse>(
      FLEET_DASHBOARD_ENDPOINTS.VEHICLE_MASTER_SUMMARY,
      payload
    );
  }
}
