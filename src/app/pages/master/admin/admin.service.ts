import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { Observable } from 'rxjs';
import { CODETYPE_ENDPOINTS, DOCUMENT_TYPE_ENDPOINTS, QUICK_CODE_ENDPOINTS, VEHICLE_MAPPING_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})

export class AdminService {

  constructor(private http: HttpClient) { }

  getVehMap(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${VEHICLE_MAPPING_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteVehMap(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${VEHICLE_MAPPING_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateVehMap(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${VEHICLE_MAPPING_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addVehMap(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${VEHICLE_MAPPING_ENDPOINTS['ADD']}`, data
    );
  }

}
