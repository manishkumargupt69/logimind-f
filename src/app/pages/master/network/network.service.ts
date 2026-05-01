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

  // location api 
  getLocation(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${LOCATION_ENDPOINTS['GET_ALL']}`, payload);
  }

  updateLocation(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${LOCATION_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addLocation(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${LOCATION_ENDPOINTS['ADD']}`, data
    );
  }
  deleteLocation(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete',
      `${environment.baseUrls.api}${LOCATION_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  getLocationWithCompany(payload: any, headers?: HttpHeaders): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${LOCATION_ENDPOINTS['GET_ALL']}`, payload, { headers });
  }

  // ship point api 
  getShipPoint(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${SHIP_POINT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteShipPoint(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete',
      `${environment.baseUrls.api}${SHIP_POINT_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }
  updateShipPoint(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${SHIP_POINT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addShipPoint(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${SHIP_POINT_ENDPOINTS['ADD']}`, data
    );
  }

  // prefix api 
  getPrefix(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${PREFIX_ENDPOINTS['GET_ALL']}`, payload);
  }

  updatePrefix(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${PREFIX_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addPrefix(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${PREFIX_ENDPOINTS['ADD']}`, data
    );
  }
  deletePrefix(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete',
      `${environment.baseUrls.api}${PREFIX_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

}
