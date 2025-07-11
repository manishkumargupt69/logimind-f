import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { LOCATION_ENDPOINTS, SERVICE_NETWORK_ENDPOINTS, SHIP_POINT_ENDPOINTS, TRANSPORT_ROUTE_ENDPOINTS } from '@/apiEndPoint';


@Injectable({
  providedIn: 'root'
})
export class NetworkService {

  constructor(private http: HttpClient) { }

  // transport route api 
  getTransportRoute(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${TRANSPORT_ROUTE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteTransportRoute(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${TRANSPORT_ROUTE_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // service network api 
  getServiceNetwork(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SERVICE_NETWORK_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteServiceNetwork(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${SERVICE_NETWORK_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // location api 
  getLocation(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${LOCATION_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteLocation(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${LOCATION_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // ship point api 
  getShipPoint(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SHIP_POINT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteShipPoint(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${SHIP_POINT_ENDPOINTS['DELETE']}/${id}`
    );
  }
}
