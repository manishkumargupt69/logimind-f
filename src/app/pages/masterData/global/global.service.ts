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
  getClients(payload: any): Observable<any> {
    return this.apiClient.post(CLIENT_ENDPOINTS.GET_ALL, payload);
  }

  addClient(payload: any): Observable<any> {
    return this.apiClient.post(CLIENT_ENDPOINTS.ADD, payload);
  }

  updateClient(id: string, payload: any): Observable<any> {
    return this.apiClient.put(`${CLIENT_ENDPOINTS.UPDATE}/${id}`, payload);
  }

  deleteClient(ids: string[]): Observable<any> {
    return this.apiClient.post(CLIENT_ENDPOINTS.DELETE, { ids });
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
