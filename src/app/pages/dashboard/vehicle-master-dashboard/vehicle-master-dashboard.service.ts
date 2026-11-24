import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { FLEET_DASHBOARD_ENDPOINTS } from '@/apiEndPoint';
import { VehicleMasterDashboardResponse } from './vehicle-master-dashboard.model';

@Injectable({
  providedIn: 'root'
})
export class VehicleMasterDashboardService {
  private readonly apiClient = inject(ApiClientService);

  getVehicleMasterSummary(): Observable<VehicleMasterDashboardResponse> {
    return this.apiClient.post<VehicleMasterDashboardResponse>(
      FLEET_DASHBOARD_ENDPOINTS.VEHICLE_MASTER_SUMMARY,
      { includeEmpty: true }
    );
  }
}
