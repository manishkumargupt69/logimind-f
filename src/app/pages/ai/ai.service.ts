import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpResponse } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { API_MODULE_ENDPOINTS, CLIENT_API_ASSIGNMENT_ENDPOINTS, UTILITIES_ENDPOINTS, CLIENT_API_CONFIG_ENDPOINTS, CLIENT_ENDPOINTS, API_LOG_EXECUTION_ENDPOINTS, CLIENT_API_SCHEDULE_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class AiService {
  constructor(private http: HttpClient) { }

  getVoiceLogs(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${UTILITIES_ENDPOINTS['SEARCH_VOICE_CALL_LOGS']}`, payload);
  }

  getApi(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${API_MODULE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteApi(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrls.api}${API_MODULE_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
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

  getClientApiAssignmentDetail(id: string): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CLIENT_API_ASSIGNMENT_ENDPOINTS['GET_DETAIL']}/${id}`, {}
    );
  }

  getApiLog(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${API_LOG_EXECUTION_ENDPOINTS['LOG_DATA']}`, payload);
  }

  /**
   * Chat with AI using Pollinations free API (no key required).
   * TODO: Replace with real AI backend endpoint when available.
   */
  chatWithAI(messages: Array<{ role: string; content: string }>): Observable<any> {
    // Pollinations OpenAI-compatible free endpoint — no API key required
    return this.http.post<any>('https://text.pollinations.ai/openai', {
      model: 'openai',
      messages,
      stream: false
    });
  }
}
