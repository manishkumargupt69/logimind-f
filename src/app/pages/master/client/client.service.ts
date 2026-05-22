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
    return this.http.post(`${environment.baseUrls.api}${CLIENT_ENDPOINTS['GET_ALL']}`, payload);
  }


  // deleteClient(id: number[]): Observable<{ status: string; data: any }> {
  //   return this.http.delete<{ status: string; data: any }>(
  //     `${environment.baseUrls.api}${CLIENT_ENDPOINTS['DELETE']}/${id}`
  //   );
  // }
  deleteClient(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${CLIENT_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }


  updateClient(id: number, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CLIENT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addClient(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CLIENT_ENDPOINTS['ADD']}`, data
    );
  }
  clientStatus(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CLIENT_ENDPOINTS['STATUS']}/${id}`,
      data
    );
  }



}
