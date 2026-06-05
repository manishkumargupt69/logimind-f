import { BILLING_PARTY_ENDPOINTS, CUSTOMER_CONTRACT_ENDPOINTS, CUSTOMER_ENDPOINTS, DAILY_FUEL_RATE_ENDPOINTS, DRIVER_MASTER_ENDPOINTS, Fleet_TRAFFIC_ENDPOINTS, PAYMENT_TERMS_ENDPOINTS, STORE_ENDPOINTS, TRIP_ADVANCE_BUDGET_MATRIX_ENDPOINTS, VEHICLE_ENDPOINTS, EVENT_ENDPOINTS, SUB_EVENT_ENDPOINTS, VEHICLE_TYPE_ENDPOINTS, VENDOR_ENDPOINTS, VEHICLE_EVENT_ENDPOINTS, TRAILER_ENDPOINTS, DRIVER_COUNSELLING_ENDPOINTS, TRIP_ADVANCE_MASTER_ENDPOINTS, SUB_ADVANCE_TYPE_ENDPOINTS, VEHICLE_TYPE_MODEL_ENDPOINTS } from '@/apiEndPoint';
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';

@Injectable({
  providedIn: 'root'
})
export class PartyService {
  constructor(private http: HttpClient) { }

  // customer api 
  getCustomer(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${CUSTOMER_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteCustomer(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${CUSTOMER_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateCustomer(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CUSTOMER_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addCustomer(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CUSTOMER_ENDPOINTS['ADD']}`, data
    );
  }

  detailCustomer(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${CUSTOMER_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  // vendor api 
  getVendor(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${VENDOR_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteVendor(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${VENDOR_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateVendor(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${VENDOR_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addVendor(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${VENDOR_ENDPOINTS['ADD']}`, data
    );
  }

  detailVendor(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${VENDOR_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  //  contract customer 

  getContract(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${CUSTOMER_CONTRACT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteContract(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${CUSTOMER_CONTRACT_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateContract(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CUSTOMER_CONTRACT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addContract(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CUSTOMER_CONTRACT_ENDPOINTS['ADD']}`, data
    );
  }

  // billing party 
  getBillingParty(payload: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BILLING_PARTY_ENDPOINTS['GET_ALL']}`, payload
    );
  }

  deleteBillingParty(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${BILLING_PARTY_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateBillingParty(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BILLING_PARTY_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addBillingParty(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BILLING_PARTY_ENDPOINTS['ADD']}`, data
    );
  }

  getBillingPartyDetail(id: string): Observable<{ status: string; data: any }> {
    return this.http.get<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BILLING_PARTY_ENDPOINTS['GET_DETAIL']}/${id}`
    );
  }

  // 
  getPaymentTerms(payload: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${PAYMENT_TERMS_ENDPOINTS['GET_ALL']}`, payload
    );
  }

  addPaymentTerm(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${PAYMENT_TERMS_ENDPOINTS['ADD']}`, data
    );
  }

  updatePaymentTerm(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${PAYMENT_TERMS_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  deletePaymentTerms(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${PAYMENT_TERMS_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  // vehicle type api 
  getVehicleType(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${VEHICLE_TYPE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteVehicleType(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${VEHICLE_TYPE_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateVehicleType(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${VEHICLE_TYPE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addVehicleType(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${VEHICLE_TYPE_ENDPOINTS['ADD']}`, data
    );
  }

  // vehicle type model api
    getVehicleTypeModel(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${VEHICLE_TYPE_MODEL_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteVehicleTypeModel(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${VEHICLE_TYPE_MODEL_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  // DRIVER  api 
  getDriver(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${DRIVER_MASTER_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteDriver(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${DRIVER_MASTER_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateDriver(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${DRIVER_MASTER_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addDriver(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${DRIVER_MASTER_ENDPOINTS['ADD']}`, data
    );
  }

  detailDriver(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${DRIVER_MASTER_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  // vendor  api 
  getVehicle(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${VEHICLE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteVehicle(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${VEHICLE_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateVehicle(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${VEHICLE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addVehicle(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${VEHICLE_ENDPOINTS['ADD']}`, data
    );
  }

  // store  api
  getStore(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${STORE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteStore(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${STORE_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateStore(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${STORE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addStore(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${STORE_ENDPOINTS['ADD']}`, data
    );
  }

  // fleet traffic api
  getFleetTraffic(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${Fleet_TRAFFIC_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteFleetTraffic(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${Fleet_TRAFFIC_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateFleetTraffic(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${Fleet_TRAFFIC_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addFleetTraffic(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${Fleet_TRAFFIC_ENDPOINTS['ADD']}`, data
    );
  }

  // daily fuel rate api
  getDailyFuelRate(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${DAILY_FUEL_RATE_ENDPOINTS['GET_ALL']}`, payload);
  }
  addDailyFuelRate(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${DAILY_FUEL_RATE_ENDPOINTS['ADD']}`, data
    );
  }
  updateDailyFuelRate(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${DAILY_FUEL_RATE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }
  deleteDailyFuelRate(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${DAILY_FUEL_RATE_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  // trip advance budget matrix
  getTripAdvanceBudgetMatrix(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${TRIP_ADVANCE_BUDGET_MATRIX_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteTripAdvanceBudgetMatrix(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${TRIP_ADVANCE_BUDGET_MATRIX_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateTripAdvanceBudgetMatrix(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${TRIP_ADVANCE_BUDGET_MATRIX_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addTripAdvanceBudgetMatrix(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${TRIP_ADVANCE_BUDGET_MATRIX_ENDPOINTS['ADD']}`, data
    );
  }

  // trip advance master
  getTripAdvanceMaster(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${TRIP_ADVANCE_MASTER_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteTripAdvanceMaster(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${TRIP_ADVANCE_MASTER_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateTripAdvanceMaster(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${TRIP_ADVANCE_MASTER_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addTripAdvanceMaster(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${TRIP_ADVANCE_MASTER_ENDPOINTS['ADD']}`, data
    );
  }

  detailTripAdvanceMaster(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${TRIP_ADVANCE_MASTER_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  // sub advance type
  getSubAdvanceType(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${SUB_ADVANCE_TYPE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteSubAdvanceType(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${SUB_ADVANCE_TYPE_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateSubAdvanceType(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${SUB_ADVANCE_TYPE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addSubAdvanceType(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${SUB_ADVANCE_TYPE_ENDPOINTS['ADD']}`, data
    );
  }

  detailSubAdvanceType(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${SUB_ADVANCE_TYPE_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  //  vehicle Event
  getEvent(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${EVENT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteEvent(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${EVENT_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateEvent(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${EVENT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addEvent(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${EVENT_ENDPOINTS['ADD']}`, data
    );
  }

  detailEvent(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${EVENT_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  // vehicle Sub Event
  getSubEvent(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${SUB_EVENT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteSubEvent(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${SUB_EVENT_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateSubEvent(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${SUB_EVENT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addSubEvent(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${SUB_EVENT_ENDPOINTS['ADD']}`, data
    );
  }

  detailSubEvent(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${SUB_EVENT_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }


  //  vehicle Event
  getVehicleEvent(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${VEHICLE_EVENT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteVehicleEvent(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${VEHICLE_EVENT_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateVehicleEvent(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${VEHICLE_EVENT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addVehicleEvent(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${VEHICLE_EVENT_ENDPOINTS['ADD']}`, data
    );
  }

  detailVehicleEvent(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${VEHICLE_EVENT_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  // Trailer api
  getTrailer(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${TRAILER_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteTrailer(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${TRAILER_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateTrailer(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${TRAILER_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addTrailer(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${TRAILER_ENDPOINTS['ADD']}`, data
    );
  }

  detailTrailer(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${TRAILER_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }


  //  driver counselling api
    getDriverCounselling(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${DRIVER_COUNSELLING_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteDriverCounselling(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${DRIVER_COUNSELLING_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateDriverCounselling(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${DRIVER_COUNSELLING_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addDriverCounselling(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${DRIVER_COUNSELLING_ENDPOINTS['ADD']}`, data
    );
  }

  detailDriverCounselling(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${DRIVER_COUNSELLING_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }
}
