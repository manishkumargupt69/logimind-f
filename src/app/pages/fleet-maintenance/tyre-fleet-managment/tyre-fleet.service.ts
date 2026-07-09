import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  TYRE_FLEET_ORDER_BILL_ENDPOINTS,
  TYRE_MASTER_ENDPOINTS,
  VENDOR_ENDPOINTS,
  LOCATION_ENDPOINTS,
  STORE_ENDPOINTS,
} from '@/apiEndPoint';

@Injectable({ providedIn: 'root' })
export class TyreFleetService {
  private apiClient = inject(ApiClientService);

  // ── Order Bill CRUD ─────────────────────────────────────────────────────────

  addOrderBill(payload: any): Observable<any> {
    return this.apiClient.post<any>(TYRE_FLEET_ORDER_BILL_ENDPOINTS.ADD, payload);
  }

  updateOrderBill(id: string, payload: any): Observable<any> {
    return this.apiClient.put<any>(`${TYRE_FLEET_ORDER_BILL_ENDPOINTS.UPDATE}/${id}`, payload);
  }

  getOrderBillDetail(id: string): Observable<any> {
    return this.apiClient.post<any>(`${TYRE_FLEET_ORDER_BILL_ENDPOINTS.GET_DETAIL}/${id}`, {});
  }

  // ── Vendor Lookup ───────────────────────────────────────────────────────────

  searchVendors(search: string = ''): Observable<any> {
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      select: { id: true, nameCode: true },
    };
    if (search) {
      payload.filters = { nameCode: { contains: search } };
    }
    return this.apiClient.post<any>(VENDOR_ENDPOINTS.GET_ALL, payload);
  }

  // ── Location Lookup ─────────────────────────────────────────────────────────

  searchLocations(search: string = ''): Observable<any> {
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      select: { id: true, nameCode: true },
    };
    if (search) {
      payload.filters = { nameCode: { contains: search } };
    }
    return this.apiClient.post<any>(LOCATION_ENDPOINTS.GET_ALL, payload);
  }

  // ── Store Lookup (dependent on location) ────────────────────────────────────

  getStores(locationId: string, search: string = ''): Observable<any> {
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      filters: { locationId },
      select: {
        storeName: true,
        id: true,
        contactPerson: { select: { nameCode: true } },
        location: { select: { nameCode: true } },
      },
    };
    if (search) {
      payload.filters.storeName = { contains: search };
    }
    return this.apiClient.post<any>(STORE_ENDPOINTS.GET_ALL, payload);
  }

  // ── Tyre Lookup (filtered by currentStoreId) ─────────────────────────────────

  searchTyres(storeId: string, search: string = ''): Observable<any> {
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      select: {
        tyreNumber: true,
        make: true,
        model: true,
        size: true,
        totalKms: true,
        currentDepth: true,
        purchaseDate: true,
        currentCost: true,
        purchaseCost: true,
        life: true,
        status: { select: { codeValue: true } },
      },
      filters: { currentStoreId: storeId },
    };
    if (search) {
      payload.filters.tyreNumber = { contains: search };
    }
    return this.apiClient.post<any>(TYRE_MASTER_ENDPOINTS.GET_ALL, payload);
  }
}
