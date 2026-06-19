import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { WORK_ENGINE_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class ConfigurationService {
  private readonly apiClient = inject(ApiClientService);

  getWorkEngine(payload: any): Observable<any> {
    return this.apiClient.post(WORK_ENGINE_ENDPOINTS.GET_ALL, payload);
  }

  deleteWorkEngine(ids: string[]): Observable<any> {
    return this.apiClient.delete(WORK_ENGINE_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }
}
