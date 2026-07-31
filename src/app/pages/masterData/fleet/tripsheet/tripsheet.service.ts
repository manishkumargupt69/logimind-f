
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
    EMPTY_TRIP_ENDPOINTS,
    TRIPSHEET_ENDPOINTS,
    TRIP_ADVANCE_REQUEST_ENDPOINTS,
    TRIP_EXPENSES_ENDPOINTS,
    DRIVER_COUNSELLING_ENDPOINTS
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

    getTripAdvances(tripIds: string[], vehicleId?: string): Observable<any> {
        const filters: any = {};
        if (tripIds && tripIds.length > 0) {
            filters.tripId = { in: tripIds };
        } else if (vehicleId) {
            filters.vehicleId = { equals: vehicleId };
        }
        const payload = {
            filters,
            include: {
                advanceType: { include: { advanceType: true } },
                advancePurpose: true,
                status: true,
                trip: true,
                vehicle: true,
                fuelVendor: true,
                fuelCity: true,
                fuelType: true
            },
            limit: 1000
        };
        return this.apiClient.post(TRIP_ADVANCE_REQUEST_ENDPOINTS.GET_ALL, payload);
    }

    getTripExpenses(tripIds: string[], vehicleId?: string): Observable<any> {
        const filters: any = {};
        if (tripIds && tripIds.length > 0) {
            filters.tripId = { in: tripIds };
        } else if (vehicleId) {
            filters.vehicleId = { equals: vehicleId };
        }
        const payload = {
            filters,
            include: {
                expenseType: true,
                status: true,
                trip: true,
                vehicle: true
            },
            limit: 1000
        };
        return this.apiClient.post(TRIP_EXPENSES_ENDPOINTS.GET_ALL, payload);
    }

    getDriverCounselling(vehicleId?: string, driverId?: string): Observable<any> {
        const filters: any = {};
        if (vehicleId) {
            filters.vehicleId = { equals: vehicleId };
        } else if (driverId) {
            filters.driverId = { equals: driverId };
        }
        const payload = {
            filters,
            include: {
                vehicle: { select: { vehicleNumber: true } },
                docType: { select: { codeValue: true } },
                driver: { select: { nameCode: true, code: true } },
                incidentCategory: { select: { codeValue: true } }
            },
            limit: 1000,
            sortBy: 'createdAt',
            sortOrder: 'desc'
        };
        return this.apiClient.post(DRIVER_COUNSELLING_ENDPOINTS.GET_ALL, payload);
    }
}


