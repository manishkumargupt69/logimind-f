import { ACCOUNT_GROUP_ENDPOINTS, ACCOUNT_HEAD_ENDPOINTS, ACCOUNT_MASTER_ENDPOINTS, ACCOUNT_SUB_GROUP_ENDPOINTS } from '@/apiEndPoint';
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

  updateAccountHead(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ACCOUNT_HEAD_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addAccountHead(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ACCOUNT_HEAD_ENDPOINTS['ADD']}`, data
    );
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

  updateAccountGroup(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ACCOUNT_GROUP_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addAccountGroup(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ACCOUNT_GROUP_ENDPOINTS['ADD']}`, data
    );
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

  updateAccountSubGroup(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ACCOUNT_SUB_GROUP_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addAccountSubGroup(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ACCOUNT_SUB_GROUP_ENDPOINTS['ADD']}`, data
    );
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

  updateAccount(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ACCOUNT_MASTER_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addAccount(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ACCOUNT_MASTER_ENDPOINTS['ADD']}`, data
    );
  }

}
