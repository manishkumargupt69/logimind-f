import { CUSTOMER_CONTRACT_ENDPOINTS, CUSTOMER_ENDPOINTS, VENDOR_ENDPOINTS } from '@/apiEndPoint';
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
    return this.http.post(`${environment.baseUrl}${CUSTOMER_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteCustomer(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${CUSTOMER_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateCustomer(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${CUSTOMER_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addCustomer(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${CUSTOMER_ENDPOINTS['ADD']}`, data
    );
  }

    // vendor api 
    getVendor(payload: any): Observable<any> {
      return this.http.post(`${environment.baseUrl}${VENDOR_ENDPOINTS['GET_ALL']}`, payload);
    }
  
    deleteVendor(ids: string[]): Observable<{ status: string; data: any }> {
      return this.http.request<{ status: string; data: any }>(
        'delete',
        `${environment.baseUrl}${VENDOR_ENDPOINTS['DELETE']}`,
        { body: { ids } }
      );
    }
  
    updateVendor(id: string, data: any): Observable<{ status: string; data: any }> {
      return this.http.put<{ status: string; data: any }>(
        `${environment.baseUrl}${VENDOR_ENDPOINTS['UPDATE']}/${id}`, data
      );
    }
  
    addVendor(data: any): Observable<{ status: string; data: any }> {
      return this.http.post<{ status: string; data: any }>(
        `${environment.baseUrl}${VENDOR_ENDPOINTS['ADD']}`, data
      );
    }

    //  contract customer 

    getContract(payload: any): Observable<any> {
      return this.http.post(`${environment.baseUrl}${CUSTOMER_CONTRACT_ENDPOINTS['GET_ALL']}`, payload);
    }
  
    deleteContract(ids: string[]): Observable<{ status: string; data: any }> {
      return this.http.request<{ status: string; data: any }>(
        'delete',
        `${environment.baseUrl}${CUSTOMER_CONTRACT_ENDPOINTS['DELETE']}`,
        { body: { ids } }
      );
    }
  
    updateContract(id: string, data: any): Observable<{ status: string; data: any }> {
      return this.http.put<{ status: string; data: any }>(
        `${environment.baseUrl}${CUSTOMER_CONTRACT_ENDPOINTS['UPDATE']}/${id}`, data
      );
    }
  
    addContract(data: any): Observable<{ status: string; data: any }> {
      return this.http.post<{ status: string; data: any }>(
        `${environment.baseUrl}${CUSTOMER_CONTRACT_ENDPOINTS['ADD']}`, data
      );
    }
  
  
}
