import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { Observable } from 'rxjs';
import { CODETYPE_ENDPOINTS, DOCUMENT_TYPE_ENDPOINTS, QUICK_CODE_ENDPOINTS, UOM_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})

export class GlobalService {

  constructor(private http: HttpClient) { }

  getUom(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${UOM_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteUom(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${UOM_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateUom(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${UOM_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addUom(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${UOM_ENDPOINTS['ADD']}`, data
    );
  }

  detailUom(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${UOM_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  upsertAlias(data: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${UOM_ENDPOINTS['UPSERT_ALIAS']}`, data);
  }

}
