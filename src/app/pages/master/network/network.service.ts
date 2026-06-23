import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { LOCATION_ENDPOINTS, PREFIX_ENDPOINTS, SERVICE_NETWORK_ENDPOINTS, SHIP_POINT_ENDPOINTS, TRANSPORT_ROUTE_ENDPOINTS } from '@/apiEndPoint';


@Injectable({
  providedIn: 'root'
})
export class NetworkService {

  constructor(private http: HttpClient) { }

  // transport route api 
  getTransportRoute(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${TRANSPORT_ROUTE_ENDPOINTS['GET_ALL']}`, payload);
  }

  addTransportRoute(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${TRANSPORT_ROUTE_ENDPOINTS['ADD']}`,
      data
    );
  }

  updateTransportRoute(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${TRANSPORT_ROUTE_ENDPOINTS['UPDATE']}/${id}`,
      data
    );
  }
  deleteTransportRoute(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${TRANSPORT_ROUTE_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  // service network api 
  getServiceNetwork(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${SERVICE_NETWORK_ENDPOINTS['GET_ALL']}`, payload);
  }

  getNetworkLeg(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${TRANSPORT_ROUTE_ENDPOINTS['GET_ALL']}`, payload);
  }

  addServiceNetwork(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${SERVICE_NETWORK_ENDPOINTS['ADD']}`,
      data
    );
  }

  updateServiceNetwork(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${SERVICE_NETWORK_ENDPOINTS['UPDATE']}/${id}`,
      data
    );
  }


  deleteServiceNetwork(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete',
      `${environment.baseUrls.api}${SERVICE_NETWORK_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }


}
