import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { Observable } from 'rxjs';
import { CODETYPE_ENDPOINTS, QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})

export class QuickCodeService {

  constructor(private http: HttpClient) { }

  getQuickCode(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${QUICK_CODE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteQuickCode(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${QUICK_CODE_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateQuickCode(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${QUICK_CODE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addQuickCode(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${QUICK_CODE_ENDPOINTS['ADD']}`, data
    );
  }

  // get code type
  getCodeType(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${CODETYPE_ENDPOINTS['GET_ALL']}`, payload);
  }

  // upsert alias
  upsertALias(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${QUICK_CODE_ENDPOINTS['UPSERT_ALIAS']}`, data
    );
  }
}
