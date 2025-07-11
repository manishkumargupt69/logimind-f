import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { FINANCIAL_YEAR, JOB_ENDPOINTS, LANGUAGE_ENDPOINTS, PROCESS_LEVEL_ENDPOINTS, SYSTEM_LEVEL_ENDPOINTS } from '@/apiEndPoint';


@Injectable({
  providedIn: 'root'
})
export class ConfigService {
  constructor(private http: HttpClient) { }

  getLanguage(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${LANGUAGE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteLanguage(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${LANGUAGE_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // financial year api
  getFinancialYear(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${FINANCIAL_YEAR['GET_ALL']}`, payload);
  }

  deleteFinancialYear(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${FINANCIAL_YEAR['DELETE']}/${id}`
    );
  }

  // system level api
  getSystemLevel(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SYSTEM_LEVEL_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteSystemLevel(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${SYSTEM_LEVEL_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // process level api
  getProcessLevel(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${PROCESS_LEVEL_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteProcessLevel(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${PROCESS_LEVEL_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // job api
  getJob(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${JOB_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteJob(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${JOB_ENDPOINTS['DELETE']}/${id}`
    );
  }
}
