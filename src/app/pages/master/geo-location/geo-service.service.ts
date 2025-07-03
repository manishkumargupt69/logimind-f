import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class GeoServiceService {
  constructor(private http: HttpClient) {}

  getRegions(payload: any): Observable<{ status: string, data: any }> {
    return this.http.post<{ status: string, data: any }>(
      `${environment.baseUrl}region/get`,
      payload
    );
  }

  deleteRegion(id: string): Observable<{ status: string, data: any }> {
    return this.http.delete<{ status: string, data: any }>(
      `${environment.baseUrl}region/delete/${id}`
    );
  }


  // sate service
  
  getStates(): Observable<any> {
    return this.http.post(`${environment.baseUrl}state/get`, {
      include: {
        region: true,
        country: true
      }
    });
  }

deleteState(id: string): Observable<{ status: string; data: any }> {
  return this.http.delete<{ status: string; data: any }>(
    `${environment.baseUrl}state/delete/${id}`
  );
}

}
