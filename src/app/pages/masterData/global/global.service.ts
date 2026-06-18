import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  CLIENT_ENDPOINTS,
  ROLE_ENDPOINTS,
  ROLE_COMPONENT_ENDPOINTS,
  QUICK_CODE_ENDPOINTS,
  CODETYPE_ENDPOINTS,
  UOM_ENDPOINTS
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

  deleteRole(ids: string[]): Observable<any> {
    return this.apiClient.post(ROLE_ENDPOINTS.DELETE, { ids });
  }

  // Role Component
  getRoleComponents(payload: any): Observable<any> {
    return this.apiClient.post(ROLE_COMPONENT_ENDPOINTS.GET_ALL, payload);
  }

  // quick code
  getQuickCode(payload: any): Observable<any> {
    return this.apiClient.post(QUICK_CODE_ENDPOINTS.GET_ALL, payload);
  }

  deleteQuickCode(ids: string[]): Observable<{ status: string; data: any }> {
    return this.apiClient.delete(QUICK_CODE_ENDPOINTS.DELETE, 'api', { body: ids });
  }

  upsertALias(data: any): Observable<{ status: string; data: any }> {
    return this.apiClient.post(QUICK_CODE_ENDPOINTS.UPSERT_ALIAS, data);
  }

  // code type
  getCodeType(payload: any): Observable<any> {
    return this.apiClient.post(CODETYPE_ENDPOINTS.GET_ALL, payload);
  }

  // uom 
  getUom(payload: any): Observable<any> {
    return this.apiClient.post(UOM_ENDPOINTS.GET_ALL, payload);
  }

  deleteUom(ids: string[]): Observable<{ status: string; data: any }> {
    return this.apiClient.delete(UOM_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  addUom(payload: any): Observable<any> {
    return this.apiClient.post(UOM_ENDPOINTS.ADD, payload);
  }

  updateUom(id: string, payload: any): Observable<any> {
    return this.apiClient.put(`${UOM_ENDPOINTS.UPDATE}/${id}`, payload);
  }

  detailUom(id: string, payload: any): Observable<any> {
    return this.apiClient.post(`${UOM_ENDPOINTS.GET_DETAIL}/${id}`, payload);
  }

  upsertAlias(data: any): Observable<any> {
    return this.apiClient.post(`${UOM_ENDPOINTS.UPSERT_ALIAS}`, data);
  }
}
