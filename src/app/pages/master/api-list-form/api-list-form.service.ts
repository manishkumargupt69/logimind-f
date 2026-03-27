import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { API_MODULE_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class ApiListService {
  private baseUrl = environment.baseUrls.api;

  constructor(private http: HttpClient) { }

  // Api module 
  getApi(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${API_MODULE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteApi(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrls.api}${API_MODULE_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }

  updateApi(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${API_MODULE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addApi(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${API_MODULE_ENDPOINTS['ADD']}`, data
    );
  }
}