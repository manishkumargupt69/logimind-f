import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { BAY_TRANSFER_ENDPOINTS, HUB_INVENTORY_ENDPOINTS, HUB_RECEIPT_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class HubManagementService {
  constructor(private http: HttpClient) { }

  // bay transfer
  getBaytransfer(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${BAY_TRANSFER_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteBaytransfer(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${BAY_TRANSFER_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  addBaytransfer(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BAY_TRANSFER_ENDPOINTS['ADD']}`, data
    );
  }

  getBaytransferDetail(id: string, payload: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BAY_TRANSFER_ENDPOINTS['GET_DETAIL']}/${id}`, payload
    );
  }
  updateBaytransfer(data: any, id: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BAY_TRANSFER_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }


  //  hub-Loading inventory 
  geteligibleCnList(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HUB_INVENTORY_ENDPOINTS['GET_ALL']}`, payload);
  }
  scanEligibleList(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HUB_INVENTORY_ENDPOINTS['SCAN']}`, payload);
  }

  markDamage(id: string, payload: FormData): Observable<any> {
    return this.http.put(`${environment.baseUrls.api}${HUB_INVENTORY_ENDPOINTS['DAMAGE']}/${id}`, payload);
  }

  // hub receipt 
  hubReceiptDetail(id: string, payload: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${HUB_RECEIPT_ENDPOINTS['GET_DETAIL']}/${id}`, payload
    );
  }

  getHubReceipt(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HUB_RECEIPT_ENDPOINTS['GET']}`, payload);
  }

  getTripGcs(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HUB_RECEIPT_ENDPOINTS['GET_TRIP_GCS']}`, payload);
  }

  addHubReceipt(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${HUB_RECEIPT_ENDPOINTS['ADD']}`, data
    );
  }

  scanHubReceipt(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${HUB_RECEIPT_ENDPOINTS['SCAN']}`, data
    );
  }

  hubReceiptDamage(payload: { id: string; gcId?: string; docNumber?: string; status: string }): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${HUB_RECEIPT_ENDPOINTS['DAMAGE']}`,
      payload
    );
  }

}
