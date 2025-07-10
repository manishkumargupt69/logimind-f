import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { Observable } from 'rxjs';
import { CITY_ENDPOINTS, COUNTRY_ENDPOINTS, DISTRICT_ENDPOINTS, POSTALCODE_ENDPOINTS, REGION_ENDPOINTS, STATE_ENDPOINTS, SUB_ZONE_ENDPOINTS, SUBURB_ENDPOINTS, ZONE_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class GeoServiceService {
  constructor(private http: HttpClient) { }

  // region api
  getRegions(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${REGION_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteRegions(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${REGION_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // country api
  getCountry(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${COUNTRY_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteCountry(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${COUNTRY_ENDPOINTS['DELETE']}/${id}`
    );
  }


  // state api
  getStates(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${STATE_ENDPOINTS['GET_ALL']}`, payload);
  }
  getOptions(apiEndPoint:string): Observable<any> {
    return this.http.post<{ status: string; data: any }>(`${environment.baseUrl}${apiEndPoint}`,{});
  }

  deleteState(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${STATE_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // district api
  getDistrict(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${DISTRICT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteDistrict(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${DISTRICT_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // city api
  getCity(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${CITY_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteCity(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${CITY_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // zone api
  getZone(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${ZONE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteZone(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${ZONE_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // sub_zone api
  getSubZone(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SUB_ZONE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteSubZone(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${SUB_ZONE_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // suburb api
  getSuburb(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SUBURB_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteSuburb(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${SUBURB_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // postal code api
  getPostalCode(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${POSTALCODE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deletePostalCode(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${POSTALCODE_ENDPOINTS['DELETE']}/${id}`
    );
  }




updateState(id: string,data:any): Observable<{ status: string; data: any }> {
  return this.http.put<{ status: string; data: any }>(
    `${environment.baseUrl}${STATE_ENDPOINTS['UPDATE']}/${id}`,data
  );
}

addState(data:any): Observable<{ status: string; data: any }> {
  return this.http.post<{ status: string; data: any }>(
    `${environment.baseUrl}${STATE_ENDPOINTS['ADD']}`,data
  );
}

}
