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


deleteTransportRoute(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.request<{ status: string; data: any }>(
    'delete',
    `${environment.baseUrl}${TRANSPORT_ROUTE_ENDPOINTS['DELETE']}`,
    { body: { ids } }
  );
}

  // service network api 
  getServiceNetwork(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SERVICE_NETWORK_ENDPOINTS['GET_ALL']}`, payload);
  }


deleteServiceNetwork(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.request<{ status: string; data: any }>('delete', 
    `${environment.baseUrl}${SERVICE_NETWORK_ENDPOINTS['DELETE']}`, 
    { body: { ids } }
  );
}

  // location api 
  getLocation(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${LOCATION_ENDPOINTS['GET_ALL']}`, payload);
  }


deleteLocation(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.request<{ status: string; data: any }>('delete', 
    `${environment.baseUrl}${LOCATION_ENDPOINTS['DELETE']}`, 
    { body: { ids } }
  );
}


  // ship point api 
  getShipPoint(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SHIP_POINT_ENDPOINTS['GET_ALL']}`, payload);
  }

deleteShipPoint(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.request<{ status: string; data: any }>('delete', 
    `${environment.baseUrl}${SHIP_POINT_ENDPOINTS['DELETE']}`, 
    { body: { ids } }
  );
}

}
