import { Injectable, inject } from '@angular/core';
import { ApiClientService } from '@/core/api/api-client.service';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { TRIP_ENDPOINTS, VEHICLE_ENDPOINTS, QUICK_CODE_ENDPOINTS, VENDOR_ENDPOINTS, TRIP_ADVANCE_REQUEST_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class TripAdvanceRequestService {
  private apiClient = inject(ApiClientService);
  private baseUrl = environment.baseUrls.api;

  get dropdownEndpoints() {
    return {
      vehicle: `${this.baseUrl}${VEHICLE_ENDPOINTS.GET_ALL}`,
      quickCode: `${this.baseUrl}${QUICK_CODE_ENDPOINTS.GET_ALL}`,
      vendor: `${this.baseUrl}${VENDOR_ENDPOINTS.GET_ALL}`,
      advanceTypeMaster: `${this.baseUrl}advanceType/search-advanceType`
    };
  }

  // Replace with the exact endpoint created by the backend team for fetching Trip Details by Vehicle
  getTripDetailsByVehicle(vehicleId: string): Observable<any> {
    const payload = {
      filters: { vehicleId: { equals: vehicleId } },
      sortBy: 'createdAt',
      sortOrder: 'desc',
      limit: 1
    };
    return this.apiClient.post(TRIP_ENDPOINTS.GET_ALL, payload);
  }

  getAdvanceTypes(payload: any): Observable<any> {
    return this.apiClient.post(this.dropdownEndpoints.advanceTypeMaster, payload);
  }

  getQuickCodes(payload: any): Observable<any> {
    return this.apiClient.post(this.dropdownEndpoints.quickCode, payload);
  }

  addTripAdvanceRequest(payload: any): Observable<any> {
    return this.apiClient.post(TRIP_ADVANCE_REQUEST_ENDPOINTS.ADD, payload);
  }

  updateTripAdvanceRequest(id: string, payload: any): Observable<any> {
    return this.apiClient.put(`${TRIP_ADVANCE_REQUEST_ENDPOINTS.UPDATE}/${id}`, payload);
  }

  getTripAdvanceRequests(payload: any): Observable<any> {
    return this.apiClient.post(TRIP_ADVANCE_REQUEST_ENDPOINTS.GET_ALL, payload);
  }

  getAdvanceDisbursements(payload: any): Observable<any> {
    return this.apiClient.post(`tripAdvanceDisburse/search-disburse`, payload);
  }

  deleteTripAdvanceRequest(ids: any[]): Observable<any> {
    return this.apiClient.post(TRIP_ADVANCE_REQUEST_ENDPOINTS.DELETE, ids);
  }

  detailTripAdvance(id: string, payload: any): Observable<any> {
    return this.apiClient.post(`tripAdvanceRequest/details-tripAdvanceRequest/${id}`, payload);
  }

  updateAdvanceRequestStatus(payload: { ids: string[], status: string }): Observable<any> {
    return this.apiClient.put(`tripAdvanceRequest/update-status`, payload);
  }

  processDisbursement(payload: { id: string, type: string }): Observable<any> {
    return this.apiClient.post(`tripAdvanceRequest/process-disbursement`, payload);
  }

  searchDisbursements(advanceRequestId: string, payload: any = {}): Observable<any> {
    return this.apiClient.post(`tripAdvanceDisburse/search-disburse`, payload);
  }
}