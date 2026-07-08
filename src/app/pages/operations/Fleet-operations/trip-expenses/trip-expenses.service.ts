import { Injectable, inject } from '@angular/core';
import { ApiClientService } from '@/core/api/api-client.service';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { TRIP_EXPENSES_ENDPOINTS, VEHICLE_ENDPOINTS, QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
    providedIn: 'root'
})
export class TripExpensesService {
    private apiClient = inject(ApiClientService);
    private baseUrl = environment.baseUrls.api;

    get dropdownEndpoints() {
        return {
            vehicle: `${this.baseUrl}${VEHICLE_ENDPOINTS.GET_ALL}`,
            quickCode: `${this.baseUrl}${QUICK_CODE_ENDPOINTS.GET_ALL}`
        };
    }

    addTripExpense(payload: any): Observable<any> {
        return this.apiClient.post(TRIP_EXPENSES_ENDPOINTS.ADD, payload);
    }

    updateTripExpense(id: string, payload: any): Observable<any> {
        return this.apiClient.post(`${TRIP_EXPENSES_ENDPOINTS.UPDATE}/${id}`, payload);
    }

    getTripExpenseDetail(id: string, payload: any = {}): Observable<any> {
        return this.apiClient.post(`${TRIP_EXPENSES_ENDPOINTS.GET_DETAIL}/${id}`, payload);
    }
}
