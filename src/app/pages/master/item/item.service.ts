import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { ARTICLE_ENDPOINTS, EQUIPMENT_ENDPOINTS, FIXED_ASSET_ENDPOINTS, HSN_CODE_ENDPOINTS, INTERNAL_STOCK_TRANSFER_ENDPOINTS, INVENTORY_TRANSACTION_ENDPOINTS, ISTN_DISPATCH_ENDPOINTS, ISTN_RECEIVE_ENDPOINTS, ITEM_ENDPOINTS, OEM_ENDPOINTS, ON_HAND_INVENTORY_DAY_WISE_ENDPOINTS, ON_HAND_INVENTORY_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class ItemService {
  constructor(private http: HttpClient) { }

  // item api 
  getItem(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ITEM_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteItem(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrls.api}${ITEM_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }

  updateItem(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ITEM_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addItem(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ITEM_ENDPOINTS['ADD']}`, data
    );
  }

  // article api 
  getArticle(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ARTICLE_ENDPOINTS['GET_ALL']}`, payload);
  }


  deleteArticle(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrls.api}${ARTICLE_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }
  updateArticle(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ARTICLE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addArticle(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ARTICLE_ENDPOINTS['ADD']}`, data
    );
  }
  // oem api 
  getOem(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${OEM_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteOem(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete',
      `${environment.baseUrls.api}${OEM_ENDPOINTS['DELETE']}`, {
      body: { ids }
    }
    );
  }

  updateOem(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${OEM_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addOem(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${OEM_ENDPOINTS['ADD']}`, data
    );
  }

  // equipment api 
  getEquipment(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${EQUIPMENT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteEquipment(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${EQUIPMENT_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateEquipment(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${EQUIPMENT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addEquipment(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${EQUIPMENT_ENDPOINTS['ADD']}`, data
    );
  }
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

  // inventory transaction

  getInventoryTransactionList(payload: any): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${INVENTORY_TRANSACTION_ENDPOINTS['GET_ALL']}`,
      payload
    );
  }

  getInventoryItemByCompany(payload: any): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${ON_HAND_INVENTORY_ENDPOINTS['GET_CO_ITEM']}`,
      payload
    );
  }

  deleteInventoryTransaction(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${INVENTORY_TRANSACTION_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }
  // onhand 
  getOnHandInventoryList(payload: any): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${ON_HAND_INVENTORY_ENDPOINTS['GET_ALL']}`,
      payload
    );
  }

  deleteOnHandInventory(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${ON_HAND_INVENTORY_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  // HSN Code API
  gethsnCode(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HSN_CODE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deletehsnCode(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete',
      `${environment.baseUrls.api}${HSN_CODE_ENDPOINTS['DELETE']}`, {
      body: { ids }
    }
    );
  }

  updatehsnCode(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${HSN_CODE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addhsnCode(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${HSN_CODE_ENDPOINTS['ADD']}`, data
    );
  }


  //  onHandInventoryDayWise api 
  getInventoryDayWise(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ON_HAND_INVENTORY_DAY_WISE_ENDPOINTS['GET_ALL']}`, payload);
  }

  // dornload report in onhand inventory
  downloadReport(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ON_HAND_INVENTORY_ENDPOINTS['DOWN_REPORT']}`, payload);
  }

  getFixedAssetList(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${FIXED_ASSET_ENDPOINTS['GET']}`, payload);
  }

  detailFixedAsset(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${FIXED_ASSET_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  assignFAR(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${FIXED_ASSET_ENDPOINTS['ASSIGN_FAR']}/${id}`, payload);
  }
}


