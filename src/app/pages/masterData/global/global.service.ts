import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  CLIENT_ENDPOINTS,
  ROLE_ENDPOINTS,
  ROLE_COMPONENT_ENDPOINTS
} from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class GlobalService {
  private readonly apiClient = inject(ApiClientService);

  // Client
  getClient(payload: any): Observable<any> {
    return this.apiClient.post(CLIENT_ENDPOINTS.GET_ALL, payload);
  }

  deleteClient(ids: string[]): Observable<any> {
    return this.apiClient.post(CLIENT_ENDPOINTS.DELETE, { ids });
  }

  clientStatus(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.apiClient.put(`${CLIENT_ENDPOINTS.STATUS}/${id}`, data);
  }

  // Role
  getRoles(payload: any): Observable<any> {
    return this.apiClient.post(ROLE_ENDPOINTS.GET_ALL, payload);
  }

  addRole(payload: any): Observable<any> {
    return this.apiClient.post(ROLE_ENDPOINTS.ADD, payload);
  }

  updateRole(id: string, payload: any): Observable<any> {
    return this.apiClient.put(`${ROLE_ENDPOINTS.UPDATE}/${id}`, payload);
  }

  deleteRole(ids: string[]): Observable<any> {
    return this.apiClient.post(ROLE_ENDPOINTS.DELETE, { ids });
  }

  // Role Component
  getRoleComponents(payload: any): Observable<any> {
    return this.apiClient.post(ROLE_COMPONENT_ENDPOINTS.GET_ALL, payload);
  }
}
