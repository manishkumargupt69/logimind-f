import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { PO_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class ProcurementService {
  constructor(private http: HttpClient) { }

  getOptions(apiEndPoint: string, payload: any): Observable<any> {
    return this.http.post<{ status: string; data: any }>(`${environment.baseUrl}${apiEndPoint}`, payload ? payload : {});
  }
  
}
