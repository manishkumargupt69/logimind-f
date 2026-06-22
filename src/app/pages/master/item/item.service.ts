import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { ARTICLE_ENDPOINTS, FIXED_ASSET_ENDPOINTS, HSN_CODE_ENDPOINTS, INTERNAL_STOCK_TRANSFER_ENDPOINTS, INVENTORY_TRANSACTION_ENDPOINTS, ISTN_DISPATCH_ENDPOINTS, ISTN_RECEIVE_ENDPOINTS, ITEM_ENDPOINTS, OEM_ENDPOINTS, ON_HAND_INVENTORY_DAY_WISE_ENDPOINTS, ON_HAND_INVENTORY_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class ItemService {
  constructor(private http: HttpClient) { }

  // stock transfer

  getStockTransfers(payload: any): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${INTERNAL_STOCK_TRANSFER_ENDPOINTS['GET_ALL']}`,
      payload
    );
  }

  deleteStockTransfers(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${INTERNAL_STOCK_TRANSFER_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }
  updateStockTransfer(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${INTERNAL_STOCK_TRANSFER_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addStockTransfer(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${INTERNAL_STOCK_TRANSFER_ENDPOINTS['ADD']}`, data
    );
  }

  detailStockTransfer(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${INTERNAL_STOCK_TRANSFER_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  dispatchStockTransfer(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${INTERNAL_STOCK_TRANSFER_ENDPOINTS['DISPATCH']}/${id}`, data
    );
  }

  receiveStockTransfer(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${INTERNAL_STOCK_TRANSFER_ENDPOINTS['RECEIVE']}/${id}`, data
    );
  }
  // istn dispatch
  getIStnDispatchList(payload: any): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${ISTN_DISPATCH_ENDPOINTS['GET_ALL']}`,
      payload
    );
  }

  deleteIStnDispatch(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${ISTN_DISPATCH_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }


  // 🔍 Get all ISTN Receive entries
  getIStnReceiveList(payload: any): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${ISTN_RECEIVE_ENDPOINTS['GET_ALL']}`,
      payload
    );
  }

  deleteIStnReceive(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${ISTN_RECEIVE_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

}


