import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiClientService } from '@/core/api/api-client.service';
import { CUSTOMER_ENDPOINTS, ORDER_DASHBOARD_ENDPOINTS } from '@/apiEndPoint';
import {
  OrderDashboardApiResponse,
  OrderDashboardData,
  OrderDashboardFilterPayload
} from './order-dashboard.model';

@Injectable({
  providedIn: 'root'
})
export class OrderDashboardService {
  private readonly apiClient = inject(ApiClientService);

  readonly customerSearchEndpoint = CUSTOMER_ENDPOINTS.GET_ALL;

  readonly customerLazyPayload = {
    page: 1,
    limit: 20,
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: {
      id: true,
      name: true,
      code: true,
      nameCode: true
    }
  };

  /**
   * Calls POST booking/dashboard with the selected date range (fromDate, toDate)
   * and optional customerId.
   */
  getOrderDashboardSummary(
    payload: OrderDashboardFilterPayload = {}
  ): Observable<OrderDashboardApiResponse> {
    const requestPayload: OrderDashboardFilterPayload = {
      ...(payload.fromDate ? { fromDate: payload.fromDate } : {}),
      ...(payload.toDate ? { toDate: payload.toDate } : {}),
      ...(payload.customerId ? { customerId: payload.customerId } : {})
    };

    return this.apiClient
      .post<OrderDashboardApiResponse | OrderDashboardData>(
        ORDER_DASHBOARD_ENDPOINTS.SUMMARY,
        requestPayload
      )
      .pipe(map((response) => this.normalizeApiResponse(response)));
  }

  private normalizeApiResponse(
    response: OrderDashboardApiResponse | OrderDashboardData
  ): OrderDashboardApiResponse {
    if (response && 'data' in response && response.data) {
      return response;
    }
    if (response && 'orderStatus' in response) {
      return {
        status: 'success',
        data: response
      };
    }
    return response as OrderDashboardApiResponse;
  }
}
