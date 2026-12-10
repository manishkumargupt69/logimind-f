import { Injectable, inject } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ApiClientService } from '@/core/api/api-client.service';
import { CUSTOMER_ENDPOINTS, ORDER_DASHBOARD_ENDPOINTS } from '@/apiEndPoint';
import {
  OrderDashboardApiResponse,
  OrderDashboardData,
  OrderDashboardFilterPayload
} from './order-dashboard.model';
import { HARDCODED_ORDER_DASHBOARD_DATA } from './order-dashboard.mock';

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
   * Sends date range (fromDate, toDate) and optional customerId to the Orders Dashboard API.
   * Falls back to the hardcoded JSON payload only when the endpoint is not yet available (404/network 0).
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
      .pipe(
        map((response) => this.normalizeApiResponse(response)),
        catchError((err) => {
          if (err?.status === 404 || err?.status === 0) {
            return of({
              status: 'success',
              data: this.buildFallbackData(requestPayload)
            });
          }
          return throwError(() => err);
        })
      );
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

  private buildFallbackData(payload: OrderDashboardFilterPayload): OrderDashboardData {
    const data = structuredClone(HARDCODED_ORDER_DASHBOARD_DATA);
    if (payload.fromDate && payload.toDate) {
      data.customerPerformance.filters.period = {
        ...data.customerPerformance.filters.period,
        from: payload.fromDate,
        to: payload.toDate,
        label: `${payload.fromDate} - ${payload.toDate}`
      };
    }
    if (payload.customerId) {
      data.customerPerformance.filters.customerId = payload.customerId;
    }
    return data;
  }
}
