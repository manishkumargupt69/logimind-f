import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { Observable } from 'rxjs';
import { REGION_ENDPOINTS, STATE_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class GeoServiceService {
  constructor(private http: HttpClient) {}

  getRegions(payload: any): Observable<{ status: string, data: any }> {
    return this.http.post<{ status: string, data: any }>(
      `${environment.baseUrl}${REGION_ENDPOINTS.GET_ALL}`,
      payload
    );
  }

  deleteRegion(id: string): Observable<{ status: string, data: any }> {
    return this.http.delete<{ status: string, data: any }>(
      `${environment.baseUrl}${REGION_ENDPOINTS}${id}`
    );
  }


  // sate service
  
  getStates(payload:any): Observable<any> {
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
