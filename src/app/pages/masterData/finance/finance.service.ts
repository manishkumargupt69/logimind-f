import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  ACCOUNT_HEAD_ENDPOINTS,
  ACCOUNT_GROUP_ENDPOINTS,
  ACCOUNT_SUB_GROUP_ENDPOINTS,
  ACCOUNT_MASTER_ENDPOINTS,
  LEDGER_CONFIG_ENDPOINTS
} from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class FinanceService {
  private readonly apiClient = inject(ApiClientService);

  // Account Head API
  getAccountHead(payload: any): Observable<any> {
    return this.apiClient.post(ACCOUNT_HEAD_ENDPOINTS.GET_ALL, payload);
  }

  deleteAccountHead(ids: string[]): Observable<any> {
    return this.apiClient.delete(ACCOUNT_HEAD_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // Account Group API
  getAccountGroup(payload: any): Observable<any> {
    return this.apiClient.post(ACCOUNT_GROUP_ENDPOINTS.GET_ALL, payload);
  }

  deleteAccountGroup(ids: string[]): Observable<any> {
    return this.apiClient.delete(ACCOUNT_GROUP_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // Account Sub Group API
  getAccountSubGroup(payload: any): Observable<any> {
    return this.apiClient.post(ACCOUNT_SUB_GROUP_ENDPOINTS.GET_ALL, payload);
  }

  deleteAccountSubGroup(ids: string[]): Observable<any> {
    return this.apiClient.delete(ACCOUNT_SUB_GROUP_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // Account Master API (Ledger)
  getAccount(payload: any): Observable<any> {
    return this.apiClient.post(ACCOUNT_MASTER_ENDPOINTS.GET_ALL, payload);
  }

  deleteAccount(ids: string[]): Observable<any> {
    return this.apiClient.delete(ACCOUNT_MASTER_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // Ledger Config API
  getLedgerConfig(payload: any): Observable<any> {
    return this.apiClient.post(LEDGER_CONFIG_ENDPOINTS.GET_ALL, payload);
  }

  deleteLedgerConfig(ids: string[]): Observable<any> {
    return this.apiClient.delete(LEDGER_CONFIG_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }
}
