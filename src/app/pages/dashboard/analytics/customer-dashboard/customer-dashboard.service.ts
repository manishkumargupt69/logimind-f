import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { CUSTOMER_DASHBOARD_ENDPOINTS } from '@/apiEndPoint';
import type { CustomerDashboardResponse } from './customer-dashboard.component';

export interface CustomerDashboardOverviewPayload {
  customerId: string;
  branchId: string;
  fromDate?: string;
  toDate?: string;
}

export interface CustomerDashboardApiResponse {
  status?: string;
  message?: string;
  data?: CustomerDashboardResponse;
}

@Injectable({
  providedIn: 'root'
})
export class CustomerDashboardService {
  private readonly apiClient = inject(ApiClientService);

  /**
   * Fetches customer dashboard overview data for the given payload.
   */
  getCustomerDashboardOverview(
    payload: CustomerDashboardOverviewPayload
  ): Observable<CustomerDashboardApiResponse | CustomerDashboardResponse> {
    return this.apiClient.post<CustomerDashboardApiResponse | CustomerDashboardResponse>(
      CUSTOMER_DASHBOARD_ENDPOINTS.OVERVIEW,
      payload
    );
  }
}
