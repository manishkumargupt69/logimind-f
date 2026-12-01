import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { VENDOR_ENDPOINTS } from '@/apiEndPoint';

export interface VendorActiveInactiveHistoryRequest {
    page: number;
    limit: number;
    include?: Record<string, unknown>;
}

export interface VendorActiveInactiveHistoryItem {
    id: string;
    vendorId: string;
    oldIsActive: boolean;
    newIsActive: boolean;
    action: string;
    reason: string | null;
    remark: string | null;
    changedById: string;
    changedBy: string;
    changedByRole: string;
    clientId: number;
    companyId: string;
    createdAt: string;
}

export interface VendorActiveInactiveHistoryResponse {
    status: string;
    message: string;
    data: {
        data: VendorActiveInactiveHistoryItem[];
        totalRecords: number;
        totalPages: number;
        currentPage: number;
    };
}

@Injectable({
    providedIn: 'root'
})
export class AccountService {
    private readonly apiClient = inject(ApiClientService);

    // vendor Endpoints
    getVendor(payload: any): Observable<any> {
        return this.apiClient.post(VENDOR_ENDPOINTS.GET_ALL, payload);
    }

    detailVendor(id: string, payload?: any): Observable<any> {
        return this.apiClient.post(`${VENDOR_ENDPOINTS.GET_DETAIL}/${id}`, payload);
    }

    addVendor(payload: any): Observable<any> {
        return this.apiClient.post(VENDOR_ENDPOINTS.ADD, payload);
    }

    updateVendor(id: string, payload: any): Observable<any> {
        return this.apiClient.put(`${VENDOR_ENDPOINTS.UPDATE}/${id}`, payload);
    }

    activeInactiveVendor(
        id: string,
        payload: { isActive: boolean; reason?: string; remark?: string }
    ): Observable<any> {
        return this.apiClient.put(`${VENDOR_ENDPOINTS.ACTIVE_INACTIVE}/${id}`, payload);
    }

    getVendorActiveInactiveHistory(
        id: string,
        payload: VendorActiveInactiveHistoryRequest = { page: 1, limit: 50, include: {} }
    ): Observable<VendorActiveInactiveHistoryResponse> {
        return this.apiClient.post<VendorActiveInactiveHistoryResponse>(
            `${VENDOR_ENDPOINTS.ACTIVE_INACTIVE_HISTORY}/${id}`,
            payload
        );
    }
}
