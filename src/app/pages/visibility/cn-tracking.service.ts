import { CNMANAGEMENT_ENDPOINTS, GN, HUB_INVENTORY_ENDPOINTS } from '@/apiEndPoint';
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';

@Injectable()
export class CnTrackingService {
    constructor(private http: HttpClient) { }
        //   {"page":1,"limit":10,"filters":{cnNumber:"GC002345"}}

       getCnTrackingInfo(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${CNMANAGEMENT_ENDPOINTS['TRACKING']}`, payload);
      }
       //   {"page":1,"limit":10,"filters":{packageNumber:"GC002345"}}
       getPackageTrackingInfo(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${CNMANAGEMENT_ENDPOINTS['TRACKING_PACKAGE']}`, payload);
      }
   

    
    
}
