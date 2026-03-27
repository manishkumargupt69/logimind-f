import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { CUS_GHU_MAP_ENDPOINTS, GHU_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class GhuService {

  constructor(private http: HttpClient) { }

  // GHU api  
  getGHU(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${GHU_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteGHU(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${GHU_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateGHU(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${GHU_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addGHU(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${GHU_ENDPOINTS['ADD']}`, data
    );
  }

  //Cus GHU Map api  
  getCusGHUMap(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${CUS_GHU_MAP_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteCusGHUMap(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${CUS_GHU_MAP_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateCusGHUMap(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CUS_GHU_MAP_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addCusGHUMap(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CUS_GHU_MAP_ENDPOINTS['ADD']}`, data
    );
  }

}
