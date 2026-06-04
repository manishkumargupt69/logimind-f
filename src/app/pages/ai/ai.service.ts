import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpResponse } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { UTILITIES_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class AiService {
  constructor(private http: HttpClient) { }

  getVoiceLogs(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${UTILITIES_ENDPOINTS['SEARCH_VOICE_CALL_LOGS']}`, payload);
  }


}
