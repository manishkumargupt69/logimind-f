import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  VEHICLE_ENDPOINTS,
  DRIVER_MASTER_ENDPOINTS,
  TRAILER_ENDPOINTS,
  SERVICE_NETWORK_ENDPOINTS,
  VEHICLE_TYPE_ENDPOINTS
} from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class FleetService {
  private readonly apiClient = inject(ApiClientService);

  // Vehicle
  getVehicles(payload: any): Observable<any> {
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

  // Vehicle Type
  getVehicleTypes(payload: any): Observable<any> {
    return this.apiClient.post(VEHICLE_TYPE_ENDPOINTS.GET_ALL, payload);
  }
}
