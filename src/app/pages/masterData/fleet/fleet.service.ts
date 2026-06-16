import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  VEHICLE_ENDPOINTS,
  DRIVER_MASTER_ENDPOINTS,
  TRAILER_ENDPOINTS,
  SERVICE_NETWORK_ENDPOINTS,
  VEHICLE_TYPE_ENDPOINTS,
  TRIP_ADVANCE_BUDGET_MATRIX_ENDPOINTS,
  TRIP_ADVANCE_MASTER_ENDPOINTS,
  SUB_ADVANCE_TYPE_ENDPOINTS
} from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class FleetService {
  private readonly apiClient = inject(ApiClientService);

  // Vehicle
  getVehicle(payload: any): Observable<any> {
    return this.apiClient.post(VEHICLE_ENDPOINTS.GET_ALL, payload);
  }

  deleteVehicle(ids: string[]): Observable<any> {
    return this.apiClient.post(VEHICLE_ENDPOINTS.DELETE, { ids });
  }

  // Driver
  getDriver(payload: any): Observable<any> {
    return this.apiClient.post(DRIVER_MASTER_ENDPOINTS.GET_ALL, payload);
  }

  deleteDriver(ids: string[]): Observable<any> {
    return this.apiClient.post(DRIVER_MASTER_ENDPOINTS.DELETE, { ids });
  }

  // Trailer
  getTrailer(payload: any): Observable<any> {
    return this.apiClient.post(TRAILER_ENDPOINTS.GET_ALL, payload);
  }

  deleteTrailer(ids: string[]): Observable<any> {
    return this.apiClient.post(TRAILER_ENDPOINTS.DELETE, { ids });
  }

  // Service Network
  getServiceNetworks(payload: any): Observable<any> {
    return this.apiClient.post(SERVICE_NETWORK_ENDPOINTS.GET_ALL, payload);
  }

  // trip advance budget matrix
  getTripAdvanceBudgetMatrix(payload: any): Observable<any> {
    return this.apiClient.post(TRIP_ADVANCE_BUDGET_MATRIX_ENDPOINTS.GET_ALL, payload);
  }

  deleteTripAdvanceBudgetMatrix(ids: string[]): Observable<any> {
    return this.apiClient.post(TRIP_ADVANCE_BUDGET_MATRIX_ENDPOINTS.DELETE, { ids });
  }

  // trip advance master 
  getTripAdvanceMaster(payload: any): Observable<any> {
    return this.apiClient.post(TRIP_ADVANCE_MASTER_ENDPOINTS.GET_ALL, payload);
  }

  deleteTripAdvanceMaster(ids: string[]): Observable<any> {
    return this.apiClient.post(TRIP_ADVANCE_MASTER_ENDPOINTS.DELETE, { ids });
  }

  // trip advance sub type
  deleteTripAdvanceSubType(ids: string[]): Observable<any> {
    return this.apiClient.post(SUB_ADVANCE_TYPE_ENDPOINTS.DELETE, { ids });
  }

  getTripAdvanceSubType(payload: any): Observable<any> {
    return this.apiClient.post(SUB_ADVANCE_TYPE_ENDPOINTS.GET_ALL, payload);
  }

  // vehicle type
  getVehicleType(payload: any): Observable<any> {
    return this.apiClient.post(VEHICLE_TYPE_ENDPOINTS.GET_ALL, payload);
  }

  deleteVehicleType(ids: string[]): Observable<any> {
    return this.apiClient.post(VEHICLE_TYPE_ENDPOINTS.DELETE, { ids });
  }
}
