import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  GHU_ENDPOINTS,
  ITEM_ENDPOINTS,
  ITEM_GROUP_ENDPOINTS,
  ITEM_SUB_GROUP_ENDPOINTS,
  OEM_ENDPOINTS,
  STORE_ENDPOINTS
} from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  private readonly apiClient = inject(ApiClientService);

  // GHU
  getGhu(payload: any): Observable<any> {
    return this.apiClient.post(GHU_ENDPOINTS.GET_ALL, payload);
  }

  deleteGhu(ids: string[]): Observable<any> {
    return this.apiClient.delete(GHU_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // Item
  getItems(payload: any): Observable<any> {
    return this.apiClient.post(ITEM_ENDPOINTS.GET_ALL, payload);
  }

  deleteItem(ids: string[]): Observable<any> {
    return this.apiClient.delete(ITEM_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // Item Group
  getItemGroup(payload: any): Observable<any> {
    return this.apiClient.post(ITEM_GROUP_ENDPOINTS.GET_ALL, payload);
  }

  deleteItemGroup(ids: string[]): Observable<any> {
    return this.apiClient.delete(ITEM_GROUP_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // item sub group 
  getItemSubGroup(payload: any): Observable<any> {
    return this.apiClient.post(ITEM_SUB_GROUP_ENDPOINTS.GET_ALL, payload);
  }

  deleteItemSubGroup(ids: string[]): Observable<any> {
    return this.apiClient.delete(ITEM_SUB_GROUP_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // OEM
  getOems(payload: any): Observable<any> {
    return this.apiClient.post(OEM_ENDPOINTS.GET_ALL, payload);
  }

  // Store
  getStore(payload: any): Observable<any> {
    return this.apiClient.post(STORE_ENDPOINTS.GET_ALL, payload);
  }

  deleteStore(ids: string[]): Observable<any> {
    return this.apiClient.delete(STORE_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

}
