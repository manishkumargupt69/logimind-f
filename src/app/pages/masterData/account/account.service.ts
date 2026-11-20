import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { VENDOR_ENDPOINTS } from '@/apiEndPoint';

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
}
