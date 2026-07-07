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
   * Chat with AI using the real SSE backend endpoint.
   * POST /api/chatBot/ai-chat-stream  body: { query: string }
   * Response: text/event-stream — emits each SSE data chunk as a string token.
   */
  chatWithAIStream(messages: Array<{ role: string; content: string }>): Observable<string> {
    const query = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';

    return new Observable<string>((observer) => {
      let cancelled = false;
      const controller = new AbortController();

      // Read auth headers the same way the interceptor does
      const loginInfo = JSON.parse(localStorage?.getItem('loginInfo') ?? 'null');
      const token: string = loginInfo?.token ?? '';
      const company: string = localStorage?.getItem('selectCompanyId') ?? '';
      const year: string = localStorage?.getItem('selectedYear') ?? '';
      const language: string = localStorage?.getItem('selectedLanguageCode') ?? '';
      const branch: string = localStorage?.getItem('selectBranchId') ?? '';
      const role = JSON.parse(localStorage?.getItem('selectedRole') ?? 'null');
      const roleId: string = role?.roleId ?? loginInfo?.userData?.defaultRoleId ?? '';

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
        ...(token && { 'Authorization': token }),
        ...(company && { 'Company': company }),
        ...(year && { 'Year': year }),
        ...(language && { 'Language': language }),
        ...(branch && { 'Branch': branch }),
        ...(roleId && { 'Role': roleId }),
      };

      const url = `${environment.baseUrls.api}${CHATBOT_ADMIN_ENDPOINTS.AI_CHAT_STREAM}`;

      fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ query }),
        signal: controller.signal
      }).then(async (response) => {
        if (!response.ok) {
          observer.error(new Error(`HTTP ${response.status}`));
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) {
          observer.error(new Error('No response body'));
          return;
        }

        const decoder = new TextDecoder();
        let buffer = '';

        try {
          while (!cancelled) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });

            // Extract every complete {...} JSON object from the buffer.
            // The server sends concatenated JSON objects (not standard SSE data: lines).
            let searchFrom = 0;
            while (searchFrom < buffer.length) {
              const start = buffer.indexOf('{', searchFrom);
              if (start === -1) { buffer = ''; break; }

              // Find matching closing brace using depth counter
              let depth = 0;
              let end = -1;
              for (let j = start; j < buffer.length; j++) {
                if (buffer[j] === '{') depth++;
                else if (buffer[j] === '}') {
                  depth--;
                  if (depth === 0) { end = j; break; }
                }
              }

              if (end === -1) {
                // Incomplete object — keep remainder for next read
                buffer = buffer.slice(start);
                searchFrom = buffer.length;
                break;
              }

              const jsonStr = buffer.slice(start, end + 1);
              searchFrom = end + 1;

              try {
                const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
                // Final summary object — already accumulated via chunks, skip it
                if ('answer' in parsed) continue;
                const chunk =
                  (parsed['chunk'] as string | undefined) ??
                  (parsed['content'] as string | undefined) ??
                  (parsed['text'] as string | undefined) ??
                  ((parsed['delta'] as Record<string, unknown> | undefined)?.['content'] as string | undefined) ??
                  (parsed['message'] as string | undefined);
                if (chunk != null) observer.next(chunk);
              } catch { /* skip malformed fragment */ }
            }
            if (searchFrom > 0 && searchFrom <= buffer.length) {
              buffer = buffer.slice(searchFrom);
            }
          }
          observer.complete();
        } catch (err) {
          if (!cancelled) observer.error(err);
        }
      }).catch((err: unknown) => {
        if (!cancelled) observer.error(err);
      });

      return () => {
        cancelled = true;
        controller.abort();
      };
    });
  }

  getChatSession(payload: any): Observable<any> {
    return this.apiClient.post(CHATBOT_ADMIN_ENDPOINTS.SEARCH_CHAT_SESSION, payload);
  }
}
