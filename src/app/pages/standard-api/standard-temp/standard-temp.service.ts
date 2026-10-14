import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { STANDARD_API } from '@/apiEndPoint';
import { ApiClientService } from '@/core/api/api-client.service';

export interface StandardTempSearchPayload {
    page?: number;
    limit?: number;
    search?: string | Record<string, any>;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc' | string;
    filters?: Record<string, any>;
    [key: string]: any;
}

export interface StandardTempRecord<T = Record<string, any>> {
    id: string;
    apiName: string;
    endpoint: string;
    payload: T;
    status: 'SUCCESS' | 'FAILED' | 'PENDING' | string;
    errorMessage: string | null;
    errorDetails?: any;
    clientId?: number;
    companyId?: string;
    branchId?: string;
    createdBy?: string;
    createdByRole?: string;
    createdById?: string;
    createdAt?: string;
    updatedAt?: string | null;
    processedAt?: string | null;
}

export interface StandardTempApiResponse<T = any> {
    status?: string;
    message?: string;
    data?: {
        data?: T[];
        totalRecords?: number;
        count?: number;
        [key: string]: any;
    } | T[];
}

@Injectable({
    providedIn: 'root'
})
export class StandardTempService {
    private readonly apiClient = inject(ApiClientService);

    getStandardTempList(payload: StandardTempSearchPayload): Observable<StandardTempApiResponse> {
        return this.apiClient.post<StandardTempApiResponse>(STANDARD_API.GET_ALL, payload);
    }

    getStandardTempDetail(idOrPayload: string | Record<string, any>): Observable<any> {
        if (typeof idOrPayload === 'string') {
            return this.apiClient.post<any>(`${STANDARD_API.GET_DETAIL}/${idOrPayload}`, {});
        }
        return this.apiClient.post<any>(STANDARD_API.GET_DETAIL, idOrPayload || {});
    }

    resubmitStandardTemp(id: string, payload: any): Observable<any> {
        return this.apiClient.put<any>(`${STANDARD_API.UPDATE}/${id}`, payload);
    }
}
