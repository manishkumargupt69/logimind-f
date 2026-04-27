import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { of } from 'rxjs';
import { delay, map } from 'rxjs/operators';
import { environment } from 'src/environment/environment';
import { BAY_TRANSFER_ENDPOINTS, HUB_FREIGHT_CONSOLIDATE_ENDPOINTS, HUB_INVENTORY_ENDPOINTS, HUB_RECEIPT_ENDPOINTS } from '@/apiEndPoint';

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

  getFreightConsolidateBranchGcs(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HUB_FREIGHT_CONSOLIDATE_ENDPOINTS['BRANCH_GCS']}`, payload);
  }

  // Freight Consolidation / Deconsolidation (FCA) — dummy wiring for now
  // NOTE: Backend endpoints are not finalized yet; these methods allow UI integration without breaking builds.

  createFcaConsolidation(payload: any): Observable<any> {
    const fcaNumber = `FCA-${new Date().getFullYear()}-${Math.floor(Math.random() * 900000 + 100000)}`;
    return of({ status: 'success', data: { ...payload, fcaNumber } }).pipe(delay(300));
  }

  searchFcaNumbers(payload?: { search?: string }): Observable<any[]> {
    const term = (payload?.search || '').toString().trim().toLowerCase();
    const all = [
      { fcaNumber: 'FCA-2026-100001' },
      { fcaNumber: 'FCA-2026-100002' },
      { fcaNumber: 'FCA-2026-100003' }
    ];
    return of(all).pipe(
      map((list) => (term ? list.filter(i => (i.fcaNumber || '').toLowerCase().includes(term)) : list)),
      delay(200)
    );
  }

  getFcaDetails(payload: { branchId: string; fcaNumber: string }): Observable<any> {
    // Dummy list shaped similarly to hub receipt eligible rows mapping.
    const items = [
      {
        id: `${payload.fcaNumber}-1`,
        docNumber: 'GC-1001',
        branchName: 'Current Branch',
        nextLocationName: 'Next Hub A',
        transactions: [
          { id: `${payload.fcaNumber}-1-T1`, packageNumber: 'GHU-001', weight: 10, volume: 1.2, quantity: 1, damage: false, ghuName: 'GHU Box' }
        ]
      },
      {
        id: `${payload.fcaNumber}-2`,
        docNumber: 'GC-1002',
        branchName: 'Current Branch',
        nextLocationName: 'Next Hub A',
        transactions: [
          { id: `${payload.fcaNumber}-2-T1`, packageNumber: 'GHU-002', weight: 8, volume: 0.8, quantity: 1, damage: false, ghuName: 'GHU Bag' }
        ]
      }
    ];

    return of({ status: 'success', data: { data: items } }).pipe(delay(300));
  }

  deconsolidateFca(payload: any): Observable<any> {
    return of({ status: 'success', data: payload }).pipe(delay(300));
  }

}
