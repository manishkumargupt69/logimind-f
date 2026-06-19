import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { USER_ENDPOINTS, COMPANY_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private readonly apiClient = inject(ApiClientService);

  // User Endpoints
  getUser(payload: any): Observable<any> {
    return this.apiClient.post(USER_ENDPOINTS.GET_ALL, payload);
  }

  deleteUser(ids: string[]): Observable<any> {
    return this.apiClient.delete(USER_ENDPOINTS.DELETE, 'api', { body: ids });
  }

  // Company Endpoints
  getCompany(payload: any): Observable<any> {
    return this.apiClient.post(COMPANY_ENDPOINTS.GET_ALL, payload);
  }

  deleteCompany(ids: string[]): Observable<any> {
    return this.apiClient.delete(COMPANY_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }
}
