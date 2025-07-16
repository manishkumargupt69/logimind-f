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

  deleteGeneralCode(id: string[]): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${GENERAL_CODE_ENDPOINTS['DELETE']}/${id}`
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
