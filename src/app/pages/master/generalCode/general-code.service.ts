import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { Observable } from 'rxjs';
import { CLIENT_ENDPOINTS, GENERAL_CODE_ENDPOINTS } from '@/apiEndPoint';


@Injectable({
  providedIn: 'root'
})
export class GeneralCodeService {

  constructor(private http: HttpClient) { }

  getGeneralCode(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${GENERAL_CODE_ENDPOINTS['GET_ALL']}`, payload);
  }
deleteGeneralCode(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.request<{ status: string; data: any }>(
    'delete',
    `${environment.baseUrl}${GENERAL_CODE_ENDPOINTS['DELETE']}`,
    {
      body: { ids }
    }
  );
}


  updateGeneralCode(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${GENERAL_CODE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addGeneralCode(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${GENERAL_CODE_ENDPOINTS['ADD']}`, data
    );
  }

}
