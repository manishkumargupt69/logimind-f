import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { Observable } from 'rxjs';
import { CLIENT_ENDPOINTS, ROLE_ENDPOINTS } from '@/apiEndPoint';


@Injectable({
  providedIn: 'root'
})
export class ClientService {

  constructor(private http: HttpClient) { }

  getClient(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${CLIENT_ENDPOINTS['GET_ALL']}`, payload);
  }
  getRoleComponentMap(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${ROLE_ENDPOINTS['GET_ROLE_COMPONENT_MAP']}`, payload);
  }

  // deleteClient(id: number[]): Observable<{ status: string; data: any }> {
  //   return this.http.delete<{ status: string; data: any }>(
  //     `${environment.baseUrl}${CLIENT_ENDPOINTS['DELETE']}/${id}`
  //   );
  // }
  deleteClient(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.request<{ status: string; data: any }>(
    'delete',
    `${environment.baseUrl}${CLIENT_ENDPOINTS['DELETE']}`,
    {
      body: { ids }
    }
  );
}


  updateClient(id: number, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${CLIENT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addClient(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${CLIENT_ENDPOINTS['ADD']}`, data
    );
  }

}
