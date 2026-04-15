import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { API_LOG_EXECUTION_ENDPOINTS, API_MODULE_ENDPOINTS, CLIENT_API_ASSIGNMENT_ENDPOINTS, CLIENT_API_CONFIG_ENDPOINTS, CLIENT_API_SCHEDULE_ENDPOINTS, CLIENT_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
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

  getClients(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${CLIENT_ENDPOINTS['GET_ALL']}`, payload);
  }

  addClientApiAssignment(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CLIENT_API_ASSIGNMENT_ENDPOINTS['ADD']}`, data
    );
  }

  getClientApiAssignment(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CLIENT_API_ASSIGNMENT_ENDPOINTS['GET_ALL']}`, data
    );
  }

  updateClientApiAssignment(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CLIENT_API_ASSIGNMENT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  deleteClientApiAssignment(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete',
      `${environment.baseUrls.api}${CLIENT_API_ASSIGNMENT_ENDPOINTS['DELETE']}`, {
      body: { ids }
    }
    );
  }

  getClientApiAssignmentDetail(id: string): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CLIENT_API_ASSIGNMENT_ENDPOINTS['GET_DETAIL']}/${id}`, {}
    );
  }

  addClientApiConfig(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CLIENT_API_CONFIG_ENDPOINTS['ADD']}`, data
    );
  }

  updateClientApiConfig(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CLIENT_API_CONFIG_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addClientApiSchedule(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CLIENT_API_SCHEDULE_ENDPOINTS['ADD']}`, data
    );
  }

  updateClientApiSchedule(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CLIENT_API_SCHEDULE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  getApiLog(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${API_LOG_EXECUTION_ENDPOINTS['LOG_DATA']}`, payload);
  }
}
