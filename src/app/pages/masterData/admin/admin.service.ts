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
  getUsers(payload: any): Observable<any> {
    return this.apiClient.post(USER_ENDPOINTS.GET_ALL, payload);
  }

  deleteUser(ids: string[]): Observable<any> {
    return this.apiClient.post(USER_ENDPOINTS.DELETE, { ids });
  }

  // Company Endpoints
  getCompanies(payload: any): Observable<any> {
    return this.apiClient.post(COMPANY_ENDPOINTS.GET_ALL, payload);
  }

  deleteCompany(ids: string[]): Observable<any> {
    return this.apiClient.post(COMPANY_ENDPOINTS.DELETE, { ids });
  }
}
