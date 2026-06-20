
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
    EMPTY_TRIP_ENDPOINTS,
    TRIPSHEET_ENDPOINTS,
} from '@/apiEndPoint';

@Injectable({
    providedIn: 'root'
})
export class TripsheetService {
    private readonly apiClient = inject(ApiClientService);

    updateTripsheet(id: string, payload: any): Observable<any> {
        return this.apiClient.put(`${TRIPSHEET_ENDPOINTS.UPDATE}/${id}`, payload);
    }

    addTripsheet(payload: any): Observable<any> {
        return this.apiClient.post(TRIPSHEET_ENDPOINTS.ADD, payload);
    }

    detailTripsheet(id: string, payload: any): Observable<any> {
        return this.apiClient.post(`${TRIPSHEET_ENDPOINTS.GET_DETAIL}/${id}`, payload);
    }


}
