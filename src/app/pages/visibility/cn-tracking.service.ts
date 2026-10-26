import { BOOKING_ENDPOINTS, CNMANAGEMENT_ENDPOINTS, GN, HUB_INVENTORY_ENDPOINTS, VISIBILITY_ENDPOINTS } from '@/apiEndPoint';
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';

@Injectable({
    providedIn: 'root'
})
export class VisibilityService {
    constructor(private http: HttpClient) {}

    searchBooking(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${BOOKING_ENDPOINTS['GET_ALL']}`, payload);
    }

    getBookingDetails(id: string, payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${BOOKING_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
    }

    getGcDetails(id: string, payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${GN['GET_DETAIL']}/${id}`, payload);
    }

    searchGc(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${GN['GET_ALL']}`, payload);
    }

    getCnTrackingInfo(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${VISIBILITY_ENDPOINTS['CN_TRACKING']}`, payload);
    }

    getPackageTrackingInfo(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${VISIBILITY_ENDPOINTS['PACKAGE_TRACKING']}`, payload);
    }

    getTripTrackingInfo(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${VISIBILITY_ENDPOINTS['TRIP_TRACKING']}`, payload);
    }

    getOrderTrackingInfo(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${VISIBILITY_ENDPOINTS['ORDER_TRACKING']}`, payload);
    }
}
