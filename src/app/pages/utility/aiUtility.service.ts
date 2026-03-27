import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { UTILITIES_ENDPOINTS } from '@/apiEndPoint';


@Injectable({
  providedIn: 'root'
})
export class AiUtilityService {
  constructor(private http: HttpClient) { }

  getAiApiLog(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${UTILITIES_ENDPOINTS['AI_API_LOGS']}`, payload);
  }

  getDetailAiApiLog(id: any): Observable<any> {
    return this.http.post<{ status: string; data: any }>(
    `${environment.baseUrls.api}${UTILITIES_ENDPOINTS['AI_API_LOGS_DETAILS']}/${id}`,{});
  }

}
