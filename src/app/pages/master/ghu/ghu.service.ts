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

  deleteGHU(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${GHU_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // GHU api  
  getCusGHUMap(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${CUS_GHU_MAP_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteCusGHUMap(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${CUS_GHU_MAP_ENDPOINTS['DELETE']}/${id}`
    );
  }

}
