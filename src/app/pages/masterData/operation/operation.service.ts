import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { INSTRUCTION_ENDPOINTS, SERVICE_NETWORK_ENDPOINTS, SHIP_POINT_ENDPOINTS, TRANSPORT_ROUTE_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class OperationService {
  private readonly apiClient = inject(ApiClientService);

  getInstruction(payload: any): Observable<any> {
    return this.apiClient.post(INSTRUCTION_ENDPOINTS.GET_ALL, payload);
  }

  deleteInstruction(ids: string[]): Observable<any> {
    return this.apiClient.delete(INSTRUCTION_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  getShipPoint(payload: any): Observable<any> {
    return this.apiClient.post(SHIP_POINT_ENDPOINTS.GET_ALL, payload);
  }

  deleteShipPoint(ids: string[]): Observable<any> {
    return this.apiClient.delete(SHIP_POINT_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  getTransportRoute(payload: any): Observable<any> {
    return this.apiClient.post(TRANSPORT_ROUTE_ENDPOINTS.GET_ALL, payload);
  }

  deleteTransportRoute(ids: string[]): Observable<any> {
    return this.apiClient.delete(TRANSPORT_ROUTE_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  getServiceNetwork(payload: any): Observable<any> {
    return this.apiClient.post(SERVICE_NETWORK_ENDPOINTS.GET_ALL, payload);
  }

  deleteServiceNetwork(ids: string[]): Observable<any> {
    return this.apiClient.delete(SERVICE_NETWORK_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }
}
