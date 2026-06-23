import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { INSTRUCTION_ENDPOINTS, SHIP_POINT_ENDPOINTS } from '@/apiEndPoint';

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
}
