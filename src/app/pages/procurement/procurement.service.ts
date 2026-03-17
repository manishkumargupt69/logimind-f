import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { RFQ_ENDPOINTS, PR_ENDPOINTS, VENDOR_PORTAL_ENDPOINTS, PO_ENDPOINTS, GSRN_ENDPOINTS, APPROVAL_ENDPOINTS, VENDOR_TEAMS_ENDPOINTS, VENDOR_EQUIPMENT_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class ProcurementService {
  sendToVendor(rfqId: string, payload: { vendorIds: string[] }): Observable<any> {
    return this.http.put(`${environment.baseUrl}${RFQ_ENDPOINTS['SEND_VENDOR']}/${rfqId}`, payload);
  }
  constructor(private http: HttpClient) { }
  // Prerequisition Requisition
  getPurchaseRequisition(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${PR_ENDPOINTS['GET_ALL']}`, payload);
  }
  saveVendorResponse(data: any): Observable<any> {
    return this.http.post<{ status: string; data: any }>(`${environment.baseUrl}${PO_ENDPOINTS['ADD']}`, data);
  }
  deletePurchaseRequisition(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${PR_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updatePurchaseRequisition(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${PR_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addPurchaseRequisition(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${PR_ENDPOINTS['ADD']}`, data
    );
  }

  // RFQ API
  getRfq(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${RFQ_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteRfq(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${RFQ_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateRfq(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${RFQ_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addRfq(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${RFQ_ENDPOINTS['ADD']}`, data
    );
  }

  // Po API
  getPo(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${PO_ENDPOINTS['GET_ALL']}`, payload);
  }

  deletePo(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${PO_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updatePo(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${PO_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addPo(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${PO_ENDPOINTS['ADD']}`, data
    );
  }

  getVendorPortal(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${VENDOR_PORTAL_ENDPOINTS['GET_ALL']}`, payload);
  }

  getVehicleBiddingVendorPortal(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${VENDOR_PORTAL_ENDPOINTS['GET_LIST_SUPPLIERS']}`, payload);
  }

  getVehicleBiddingRfqDetails(bidId: string, vendorId: string) {
    return this.http.put(`${environment.baseUrl}${VENDOR_PORTAL_ENDPOINTS['GET_DETAILS_SUPPLIERS']}/${bidId}`,{vendorId: vendorId});
  }

  vendorVehicleBiddingShowInterest(tripid: string, payload: { interested: boolean, vendorId: string, items?: any[] }) {
    return this.http.put(`${environment.baseUrl}${VENDOR_PORTAL_ENDPOINTS['SHOW_INTEREST_VEHICLE_BIDDING']}/${tripid}`, payload);
  }

  getVendorPortalRfqDetails(rfqId: string, vendorId: string) {
    // Example: /vendorPortal/details-rfq/{rfqId}?vendorId=xxx
    return this.http.get(`${environment.baseUrl}vendorPortal/details-rfq/${rfqId}?vendorId=${vendorId}`);
  }

  getScoreRanking(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${VENDOR_PORTAL_ENDPOINTS['GET_SCORED_RANKING']}`, payload);
  }

  //gsrn api
  getGsrn(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${GSRN_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteGsrn(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${GSRN_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateGsrn(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${GSRN_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addGsrn(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${GSRN_ENDPOINTS['ADD']}`, data
    );
  }

  detailGsrn(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${GSRN_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  vendorShowInterest(rfqId: string, payload: { interested: boolean, vendorId: string, items?: any[] }) {
    // Use PUT and include environment.baseUrl for consistency
    return this.http.put(`${environment.baseUrl}rfq/VendorShowInterest/${rfqId}`, payload);
  }
  // approval
  getApprovalList(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${APPROVAL_ENDPOINTS.GET_ALL}`, payload);
  }
  approveById(id: string, payload: any): Observable<any> {
    return this.http.put(`${environment.baseUrl}${APPROVAL_ENDPOINTS.APPROVE}${id}`, payload);
  }
  rejectById(id: string, payload: any): Observable<any> {
    return this.http.put(`${environment.baseUrl}${APPROVAL_ENDPOINTS.REJECT}${id}`, payload);
  }

  // team api 
  updateTeam(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${VENDOR_TEAMS_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addTeam(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${VENDOR_TEAMS_ENDPOINTS['ADD']}`, data
    );
  }

  getTeam(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${VENDOR_TEAMS_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteTeam(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${VENDOR_TEAMS_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  // vendor equipment 
  updateVendorEquipment(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${VENDOR_EQUIPMENT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addVendorEquipment(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${VENDOR_EQUIPMENT_ENDPOINTS['ADD']}`, data
    );
  }

  getVendorEquipment(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${VENDOR_EQUIPMENT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteVendorEquipment(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${VENDOR_EQUIPMENT_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  detailVendorEquipment(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${VENDOR_EQUIPMENT_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

}
