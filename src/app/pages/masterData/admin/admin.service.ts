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

  addUser(payload: any): Observable<any> {
    return this.apiClient.post(USER_ENDPOINTS.ADD, payload);
  }

  updateUser(id: string, payload: any): Observable<any> {
    return this.apiClient.put(`${USER_ENDPOINTS.UPDATE}/${id}`, payload);
  }

  deleteUser(ids: string[]): Observable<any> {
    return this.apiClient.post(USER_ENDPOINTS.DELETE, { ids });
  }

  // Company Endpoints
  getCompanies(payload: any): Observable<any> {
    return this.apiClient.post(COMPANY_ENDPOINTS.GET_ALL, payload);
  }

  addCompany(payload: any): Observable<any> {
    return this.apiClient.post(COMPANY_ENDPOINTS.ADD, payload);
  }

  updateCompany(id: string, payload: any): Observable<any> {
    return this.apiClient.put(`${COMPANY_ENDPOINTS.UPDATE}/${id}`, payload);
  }

  deleteCompany(ids: string[]): Observable<any> {
    return this.apiClient.post(COMPANY_ENDPOINTS.DELETE, { ids });
  }
}
