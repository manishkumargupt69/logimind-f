import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { CUSTOMER_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class CreditControlService {
  private readonly apiClient = inject(ApiClientService);

  getCustomer(payload: any): Observable<any> {
    return this.apiClient.post(CUSTOMER_ENDPOINTS.GET_ALL, payload);
  }

  deleteCustomer(ids: string[]): Observable<any> {
    return this.apiClient.delete(CUSTOMER_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  detailCustomer(id: string, payload: any): Observable<any> {
    return this.apiClient.post(CUSTOMER_ENDPOINTS.GET_DETAIL + `/${id}`, payload);
  }
}
