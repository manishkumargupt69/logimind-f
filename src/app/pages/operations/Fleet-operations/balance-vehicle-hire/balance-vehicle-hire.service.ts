import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  BALANCE_VEHICLE_HIRE_ENDPOINTS,
  VENDOR_ENDPOINTS,
  TRIP_ENDPOINTS,
  QUICK_CODE_ENDPOINTS
} from '@/apiEndPoint';

export interface BalancePaymentItem {
  id?: string;
  paymentMode: string;
  bankAccountId: string | null;
  paymentDate: string;
  amount: number;
  referenceNumber: string | null;
  remark: string;
}

export interface BalanceVehicleHireModel {
  id?: string;
  dealId: string;
  dealNumber: string;
  paymentDate: string;
  totalPaidAmount: number;
  payments: BalancePaymentItem[];
  remark?: string;
}

@Injectable({
  providedIn: 'root'
})
export class BalanceVehicleHireService {
  private apiClient = inject(ApiClientService);

  readonly dropdownEndpoints = {
    vendor: VENDOR_ENDPOINTS.GET_ALL,
    trip: TRIP_ENDPOINTS.GET_ALL,
    quickCode: QUICK_CODE_ENDPOINTS.GET_ALL,
    balanceVehicleHire: BALANCE_VEHICLE_HIRE_ENDPOINTS.GET_ALL
  };

  private normalizeSearchPayload(search: unknown): Record<string, unknown> | undefined {
    if (!search) {
      return undefined;
    }
    if (typeof search === 'object' && search !== null && !Array.isArray(search)) {
      if ('name' in search) {
        const nameVal = (search as { name?: unknown }).name;
        const text = typeof nameVal === 'string'
          ? nameVal.trim()
          : (nameVal !== undefined && nameVal !== null ? String(nameVal).trim() : '');
        return text ? { name: text } : undefined;
      }
      return Object.keys(search).length > 0 ? (search as Record<string, unknown>) : undefined;
    }
    const text = typeof search === 'string' ? search.trim() : String(search).trim();
    return text ? { name: text } : undefined;
  }

  /**
   * Search / List Trip Deals (same list API as Advance Vehicle Hire)
   */
  getBalanceVehicleHireList(payload: any = {}): Observable<any> {
    const { search, ...restPayload } = payload || {};
    const normalizedSearch = this.normalizeSearchPayload(search);

    const requestPayload: Record<string, unknown> = {
      filters: {},
      page: 1,
      limit: 25,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      include: {
        trip: true,
        status: true,
        charges: true,
        deductions: true
      },
      ...restPayload,
      ...(normalizedSearch ? { search: normalizedSearch } : {})
    };
    return this.apiClient.post(BALANCE_VEHICLE_HIRE_ENDPOINTS.GET_ALL, requestPayload);
  }

  /**
   * Fetch full Trip details (including tripDeal) by Trip ID
   */
  getTripDetail(tripId: string, payload: any = {}): Observable<any> {
    return this.apiClient.post(`${TRIP_ENDPOINTS.GET_DETAIL}/${tripId}`, payload);
  }

  /**
   * Save Balance Vehicle Hire Payment (POST tripDeal/add-payment)
   */
  saveBalanceVehicleHire(payload: BalanceVehicleHireModel): Observable<any> {
    const { id: _omittedId, ...body } = payload;
    return this.apiClient.post(BALANCE_VEHICLE_HIRE_ENDPOINTS.ADD, body);
  }

  /**
   * Delete records
   */
  deleteBalanceVehicleHire(ids: string[]): Observable<any> {
    const primaryId = ids?.[0] || '';
    const endpoint = primaryId
      ? `${BALANCE_VEHICLE_HIRE_ENDPOINTS.DELETE}/${primaryId}`
      : BALANCE_VEHICLE_HIRE_ENDPOINTS.DELETE;
    return this.apiClient.delete(endpoint, 'api', { body: { ids } });
  }
}
