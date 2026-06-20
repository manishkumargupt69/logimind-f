import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { TRIP_ENDPOINTS, TRIP_EXECUTION_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
    providedIn: 'root'
})
export class ExecutionService {
    private readonly apiClient = inject(ApiClientService);

    // vendor Endpoints
    getTrip(payload: any): Observable<any> {
        return this.apiClient.post(TRIP_ENDPOINTS.GET_ALL, payload);
    }

    deleteTrip(ids: string[]): Observable<any> {
        return this.apiClient.delete(TRIP_ENDPOINTS.DELETE, 'api', { body: { ids } });
    }

    saveTripExecution(data: any): Observable<any> {
        return this.apiClient.post(TRIP_EXECUTION_ENDPOINTS.ADD, data);
    }

    updateTripExecution(routeSegmentId: string, data: any): Observable<any> {
        return this.apiClient.put(`${TRIP_EXECUTION_ENDPOINTS.UPDATE}/${routeSegmentId}`, data);
    }

}
