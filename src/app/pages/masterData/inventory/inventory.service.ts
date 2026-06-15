import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  GHU_ENDPOINTS,
  ITEM_ENDPOINTS,
  ITEM_GROUP_ENDPOINTS,
  OEM_ENDPOINTS,
  STORE_ENDPOINTS
} from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  private readonly apiClient = inject(ApiClientService);

  // GHU
  getGhus(payload: any): Observable<any> {
    return this.apiClient.post(GHU_ENDPOINTS.GET_ALL, payload);
  }

  deleteGhu(ids: string[]): Observable<any> {
    return this.apiClient.post(GHU_ENDPOINTS.DELETE, { ids });
  }

  // Item
  getItems(payload: any): Observable<any> {
    return this.apiClient.post(ITEM_ENDPOINTS.GET_ALL, payload);
  }

  deleteItem(ids: string[]): Observable<any> {
    return this.apiClient.post(ITEM_ENDPOINTS.DELETE, { ids });
  }

  // Item Group
  getItemGroups(payload: any): Observable<any> {
    return this.apiClient.post(ITEM_GROUP_ENDPOINTS.GET_ALL, payload);
  }

  addItemGroup(payload: any): Observable<any> {
    return this.apiClient.post(ITEM_GROUP_ENDPOINTS.ADD, payload);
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
    return this.apiClient.post(STORE_ENDPOINTS.DELETE, { ids });
  }

}
