import { Injectable, inject } from '@angular/core';
import { ApiClientService } from '@/core/api/api-client.service';
import { TRIP_ENDPOINTS } from '@/apiEndPoint';
import { Observable } from 'rxjs';

export interface ShiftedGhuItem {
  cnNumber: string;
  ghuSl: string;
  ghuName: string;
}

export interface TripTranshipmentPayload {
  tripId: string;
  fromCity: string;
  toCity: string;
  km: number;
  vehicleId: string;
  driverId: string;
  reason: string;
  transhipmentDateTime: string;
  remarks?: string | null;
  remainingKm: number;
  shiftedGhus: ShiftedGhuItem[];
}

@Injectable({
  providedIn: 'root'
})
export class TripTranshipmentService {
  private apiClient = inject(ApiClientService);

  submitTranshipment(payload: TripTranshipmentPayload): Observable<any> {
    return this.apiClient.post<any>(TRIP_ENDPOINTS.TRANSHIPMENT, payload);
  }
}
