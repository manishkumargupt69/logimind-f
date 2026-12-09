import { Injectable, inject } from '@angular/core';
import {
    GHU_ENDPOINTS,
    INTERNAL_STOCK_TRANSFER_ENDPOINTS,
    ISTN_DISPATCH_ENDPOINTS,
    ISTN_RECEIVE_ENDPOINTS
} from '@/apiEndPoint';
import { ApiClientService } from '@/core/api/api-client.service';

export interface PickStnLinePayload {
    id: string;
    pickQty: number;
    pickRemarks: string;
    serialNo: string[];
}

export interface PickStnPayload {
    pickDate: string;
    lines: PickStnLinePayload[];
}

export interface PackStnLinePayload {
    itemId: string;
    packedQty: number;
    serialNo?: string[];
}

export interface PackStnGhuPayload {
    ghuId: string;
    ghuSerialNo?: string;
    remarks?: string;
    lines: PackStnLinePayload[];
}

export interface PackStnPayload {
    pack: PackStnGhuPayload[];
}

export interface UnpackStnLinePayload {
    id: string;
    unpackedQty: number;
}

export interface UnpackStnPayload {
    ghuId?: string;
    ghuSerialNo?: string;
    remarks?: string;
    lines: UnpackStnLinePayload[];
}

export interface StnDetailsApiResponse {
    status?: string;
    message?: string;
    data?: {
        data?: Record<string, any>;
        id?: string;
    } & Record<string, any>;
}

@Injectable({
    providedIn: 'root'
})
export class StockTransferService {
    private readonly apiClient = inject(ApiClientService);
    readonly stnSearchEndpoint = INTERNAL_STOCK_TRANSFER_ENDPOINTS.GET_ALL;
    readonly ghuSearchEndpoint = GHU_ENDPOINTS.GET_ALL;

    getStockTransfers(payload: any) {
        return this.apiClient.post(INTERNAL_STOCK_TRANSFER_ENDPOINTS['GET_ALL'], payload);
    }

    getStockTransfersReceive(payload: any) {
        return this.apiClient.post(INTERNAL_STOCK_TRANSFER_ENDPOINTS['GET_ALL_RECEIVE'], payload);
    }

    getStockTransfersDispatch(payload: any) {
        return this.apiClient.post(INTERNAL_STOCK_TRANSFER_ENDPOINTS['GET_ALL_DISPATCH'], payload);
    }

    deleteStockTransfers(ids: string[]) {
        return this.apiClient.delete(INTERNAL_STOCK_TRANSFER_ENDPOINTS['DELETE'], 'api', { body: { ids } });
    }
    updateStockTransfer(id: string, data: any) {
        return this.apiClient.put(`${INTERNAL_STOCK_TRANSFER_ENDPOINTS['UPDATE']}/${id}`, data);
    }

    addStockTransfer(data: any) {
        return this.apiClient.post(INTERNAL_STOCK_TRANSFER_ENDPOINTS['ADD'], data);
    }

    detailStockTransfer<T = StnDetailsApiResponse>(id: string, payload: unknown) {
        return this.apiClient.post<T>(`${INTERNAL_STOCK_TRANSFER_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
    }

    detailDispatchStockTransfer(id: string, payload: any) {
        return this.apiClient.post(`${INTERNAL_STOCK_TRANSFER_ENDPOINTS['GET_DISPATCH_DETAILS']}/${id}`, payload);
    }

    detailReceiveStockTransfer(id: string, payload: any) {
        return this.apiClient.post(`${INTERNAL_STOCK_TRANSFER_ENDPOINTS['GET_RECEIVE_DETAILS']}/${id}`, payload);
    }

    dispatchStockTransfer(id: string, data: any) {
        return this.apiClient.put(`${INTERNAL_STOCK_TRANSFER_ENDPOINTS['DISPATCH']}/${id}`, data);
    }

    receiveStockTransfer(id: string, data: any) {
        return this.apiClient.put(`${INTERNAL_STOCK_TRANSFER_ENDPOINTS['RECEIVE']}/${id}`, data);
    }

    pickStockTransfer(id: string, data: PickStnPayload) {
        return this.apiClient.put(`${INTERNAL_STOCK_TRANSFER_ENDPOINTS['PICK']}/${id}`, data);
    }

    packStockTransfer(id: string, data: PackStnPayload) {
        return this.apiClient.put(`${INTERNAL_STOCK_TRANSFER_ENDPOINTS['PACK']}/${id}`, data);
    }

    unpackStockTransfer(id: string, data: UnpackStnPayload) {
        return this.apiClient.put(`${INTERNAL_STOCK_TRANSFER_ENDPOINTS['UNPACK']}/${id}`, data);
    }
    // istn dispatch
    getIStnDispatchList(payload: any) {
        return this.apiClient.post(ISTN_DISPATCH_ENDPOINTS['GET_ALL'], payload);
    }

    deleteIStnDispatch(ids: string[]) {
        return this.apiClient.delete(ISTN_DISPATCH_ENDPOINTS['DELETE'], 'api', { body: { ids } });
    }


    // 🔍 Get all ISTN Receive entries
    getIStnReceiveList(payload: any) {
        return this.apiClient.post(ISTN_RECEIVE_ENDPOINTS['GET_ALL'], payload);
    }

    deleteIStnReceive(ids: string[]) {
        return this.apiClient.delete(ISTN_RECEIVE_ENDPOINTS['DELETE'], 'api', { body: { ids } });
    }

}


