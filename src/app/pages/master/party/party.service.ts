import { CUSTOMER_ENDPOINTS, VENDOR_ENDPOINTS } from '@/apiEndPoint';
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

  deleteCustomer(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${CUSTOMER_ENDPOINTS['DELETE']}/${id}`
    );
  }

    // vendor api 
    getVendor(payload: any): Observable<any> {
      return this.http.post(`${environment.baseUrl}${VENDOR_ENDPOINTS['GET_ALL']}`, payload);
    }
  
    deleteVendor(id: string): Observable<{ status: string; data: any }> {
      return this.http.delete<{ status: string; data: any }>(
        `${environment.baseUrl}${VENDOR_ENDPOINTS['DELETE']}/${id}`
      );
    }
}
