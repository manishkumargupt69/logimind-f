import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpResponse } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { API_MODULE_ENDPOINTS, CLIENT_API_ASSIGNMENT_ENDPOINTS, UTILITIES_ENDPOINTS, CLIENT_API_CONFIG_ENDPOINTS, CLIENT_ENDPOINTS, API_LOG_EXECUTION_ENDPOINTS, CLIENT_API_SCHEDULE_ENDPOINTS, CHATBOT_ADMIN_ENDPOINTS } from '@/apiEndPoint';
import { INTERCEPTOR_HEADERS } from 'src/auth-interceptor';
import { ApiClientService } from '@/core/api/api-client.service';

@Injectable({
  providedIn: 'root'
})
export class AiService {
  constructor(private http: HttpClient, private apiClient: ApiClientService) { }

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

  /** Fetch paginated chat session history from the server. */
  searchChatSession(payload: { page: number; limit: number; sortBy: string; sortOrder: string } = {
    page: 1, limit: 50, sortBy: 'updatedAt', sortOrder: 'desc'
  }): Observable<any> {
    return this.http.post<any>(
      `${environment.baseUrls.api}${CHATBOT_ADMIN_ENDPOINTS.SEARCH_CHAT_SESSION}`,
      payload,
      { headers: { [INTERCEPTOR_HEADERS.NO_LOADER]: '1' } }
    );
  }

  /** Fetch full message detail for a given chat session. */
  getChatSessionDetails(sessionId: string): Observable<any> {
    return this.http.post<any>(
      `${environment.baseUrls.api}${CHATBOT_ADMIN_ENDPOINTS.DETAILS_CHAT_SESSION}/${sessionId}`,
      {},
      { headers: { [INTERCEPTOR_HEADERS.NO_LOADER]: '1' } }
    );
  }

  /**
   * Chat with AI using the real backend endpoint.
   * POST /api/chatBot/ai-chat  body: { query: string }
   */
  chatWithAI(messages: Array<{ role: string; content: string }>): Observable<any> {
    const query = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
    return this.http.post<any>(
      `${environment.baseUrls.api}${CHATBOT_ADMIN_ENDPOINTS.AI_CHAT}`,
      { query },
      { headers: { [INTERCEPTOR_HEADERS.NO_LOADER]: '1' } }
    );
  }

  /**
   * Chat with AI using the real backend endpoint.
   * Emits the response word-by-word (typewriter effect) for a live streaming feel.
   * POST /api/chatBot/ai-chat  body: { query: string }
   */
  chatWithAIStream(messages: Array<{ role: string; content: string }>): Observable<string> {
    const query = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';

    return new Observable<string>((observer) => {
      let cancelled = false;
      let timeoutId: ReturnType<typeof setTimeout> | null = null;

      const subscription = this.http
        .post<any>(
          `${environment.baseUrls.api}${CHATBOT_ADMIN_ENDPOINTS.AI_CHAT}`,
          { query },
          { headers: { [INTERCEPTOR_HEADERS.NO_LOADER]: '1' } }
        )
        .subscribe({
          next: (response) => {
            // Resolve content from common backend response shapes
            const content: string =
              response?.data?.response ??
              response?.data?.answer ??
              response?.data?.message ??
              response?.data?.content ??
              response?.response ??
              response?.answer ??
              response?.message ??
              response?.content ??
              (typeof response?.data === 'string' ? response.data : '') ??
              '';

            if (!content) { observer.complete(); return; }

            // Adaptive word-by-word typewriter effect
            const tokens: string[] = content.match(/\S+\s*/g) ?? [content];
            const delayMs =
              content.length > 2000 ? 8 :
                content.length > 800 ? 14 :
                  content.length > 300 ? 22 : 32;

            let index = 0;
            const tick = () => {
              if (cancelled) return;
              if (index < tokens.length) {
                observer.next(tokens[index]);
                index++;
                timeoutId = setTimeout(tick, delayMs);
              } else {
                observer.complete();
              }
            };
            tick();
          },
          error: (err) => observer.error(err)
        });

      return () => {
        cancelled = true;
        if (timeoutId) clearTimeout(timeoutId);
        subscription.unsubscribe();
      };
    });
  }

  getChatSession(payload: any): Observable<any> {
    return this.apiClient.post(CHATBOT_ADMIN_ENDPOINTS.SEARCH_CHAT_SESSION, payload);
  }
}
