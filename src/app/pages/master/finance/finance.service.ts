import { ACCOUNT_GROUP_ENDPOINTS, ACCOUNT_HEAD_ENDPOINTS, ACCOUNT_MASTER_ENDPOINTS, ACCOUNT_SUB_GROUP_ENDPOINTS, LEDGER_CONFIG_ENDPOINTS } from '@/apiEndPoint';
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';


@Injectable({
  providedIn: 'root'
})
export class FinanceService {
  constructor(private http: HttpClient) { }

  getAccountHead(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ACCOUNT_HEAD_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteAccountHead(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrls.api}${ACCOUNT_HEAD_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }


  // ACCOUNT GROUP API
  getAccountGroup(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ACCOUNT_GROUP_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteAccountGroup(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrls.api}${ACCOUNT_GROUP_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }

  // ACCOUNT SUB GROUP API
  getAccountSubGroup(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ACCOUNT_SUB_GROUP_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteAccountSubGroup(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrls.api}${ACCOUNT_SUB_GROUP_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }

  // ACCOUNT MASTER API
  getAccount(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ACCOUNT_MASTER_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteAccount(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrls.api}${ACCOUNT_MASTER_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }

  // ledger config
  getLedgerConfig(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${LEDGER_CONFIG_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteledgerConfig(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrls.api}${LEDGER_CONFIG_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }
}
