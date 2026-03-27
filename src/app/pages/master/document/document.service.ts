import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { Observable } from 'rxjs';
import { CODETYPE_ENDPOINTS, DOCUMENT_TYPE_ENDPOINTS, QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})

export class DocumentService {

  constructor(private http: HttpClient) { }

  getDocType(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${DOCUMENT_TYPE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteDocType(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${DOCUMENT_TYPE_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateDocType(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${DOCUMENT_TYPE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addDocType(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${DOCUMENT_TYPE_ENDPOINTS['ADD']}`, data
    );
  }

  detailDocType(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${DOCUMENT_TYPE_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

}
