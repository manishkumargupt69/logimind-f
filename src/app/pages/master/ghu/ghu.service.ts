import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { CUS_GHU_MAP_ENDPOINTS, GHU_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class GhuService {

  constructor(private http: HttpClient) { }

  // GHU api  
  getGHU(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${GHU_ENDPOINTS['GET_ALL']}`, payload);
  }

deleteGHU(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrl}${GHU_ENDPOINTS['DELETE']}`, {
    body: { ids }
  });
}


  // GHU api  
  getCusGHUMap(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${CUS_GHU_MAP_ENDPOINTS['GET_ALL']}`, payload);
  }

 deleteCusGHUMap(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrl}${CUS_GHU_MAP_ENDPOINTS['DELETE']}`, {
    body: { ids }
  });
}


}
