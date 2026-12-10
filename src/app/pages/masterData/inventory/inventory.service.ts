import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  ARTICLE_ENDPOINTS,
  CYCLE_COUNT_ENDPOINTS,
  GHU_ENDPOINTS,
  HSN_CODE_ENDPOINTS,
  INVENTORY_TRANSACTION_ENDPOINTS,
  ITEM_ENDPOINTS,
  ITEM_GROUP_ENDPOINTS,
  ITEM_SUB_GROUP_ENDPOINTS,
  LOCATION_ENDPOINTS,
  OEM_ENDPOINTS,
  ON_HAND_INVENTORY_DAY_WISE_ENDPOINTS,
  ON_HAND_INVENTORY_ENDPOINTS,
  STORE_ENDPOINTS
} from '@/apiEndPoint';

export interface InventoryStockSummaryRequest {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  filters?: Record<string, unknown>;
  search?: string;
}

export interface InventoryStockSummaryCompany {
  companyId: string;
  companyName: string;
}

export interface InventoryStockSummaryBranch {
  branchId: string;
  branchName: string;
  branchCode: string;
}

export interface InventoryStockBranchMetric {
  stockQty: number;
  stockValue: number;
}

export interface InventoryStockSummaryTotals {
  totalItems: number;
  totalBranches: number;
  totalStockQty: number;
  totalStockValue: number;
}

export interface InventoryStockSummaryItem {
  itemId: string;
  itemCode: string;
  itemName: string;
  itemGroupName: string;
  itemSubGroupName: string;
  uom: string;
  totalStockQty: number;
  totalStockValue: number;
  branches: Record<string, InventoryStockBranchMetric>;
}

export interface InventoryStockSummaryData {
  company: InventoryStockSummaryCompany;
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  branches: InventoryStockSummaryBranch[];
  summary: InventoryStockSummaryTotals;
  itemSummary: InventoryStockSummaryItem[];
}

export interface InventoryStockSummaryResponse {
  success: boolean;
  status: string;
  message: string;
  data: InventoryStockSummaryData;
}

export interface CycleCountDueItemsRequest {
  locationId: string;
  storeId: string;
  date: string;
  abcCategory?: string;
  fsnCategory?: string;
  fsn_abc?: string;
}

export interface CycleCountDueItem {
  itemId: string;
  nameCode?: string | null;
  itemCode: string;
  itemName: string;
  uom: string | null;
  itemGroupName: string | null;
  itemSubGroupName: string | null;
  countType: string | null;
  abcCategory: string | null;
  fsnCategory: string | null;
  fsn_abc: string | null;
  intervalDays: number | null;
  lastCountDate: string | null;
  nextDueDate: string | null;
  overdueDays: number | null;
  neverCounted: boolean;
  systemQty?: number | null;
}

export interface CycleCountDueItemsData {
  locationId: string;
  locationName: string | null;
  storeId: string | null;
  storeName: string | null;
  countType: string | null;
  blindCount: boolean;
  totalDueItems: number;
  items: CycleCountDueItem[];
}

export interface CycleCountDueItemsResponse {
  status: string;
  message: string;
  data: CycleCountDueItemsData;
}

export interface CycleCountSubmitItem {
  itemId: string;
  countedQty: number;
  remarks?: string;
}

export interface CycleCountSubmitRequest {
  id?: string;
  locationId: string;
  storeId: string;
  submit: boolean;
  items: CycleCountSubmitItem[];
}

export interface CycleCountSubmitResponse {
  status?: string;
  success?: boolean;
  message?: string;
  data?: unknown;
}

export interface CycleCountListRequest {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc' | string;
  search?: Record<string, unknown> | string;
  filters?: Record<string, unknown>;
  include?: Record<string, unknown>;
}

export interface CycleCountListRecord {
  id: string;
  countNumber?: string;
  countDate?: string | null;
  locationId?: string;
  locationName?: string | null;
  location?: { id?: string; nameCode?: string } | null;
  storeId?: string;
  storeName?: string | null;
  store?: { id?: string; storeName?: string } | null;
  countType?: string | null;
  status?: { id?: string; codeValue?: string; nameCode?: string } | string | null;
  totalItems?: number;
  matchedItems?: number;
  discrepantItems?: number;
  totalVarianceQty?: number;
  remarks?: string | null;
  createdBy?: string | null;
  createdByRole?: string | null;
  createdAt?: string | null;
  [key: string]: unknown;
}

export interface CycleCountListResponse {
  status?: string;
  success?: boolean;
  message?: string;
  data?: {
    value?: CycleCountListRecord[];
    data?: CycleCountListRecord[];
    totalRecords?: number;
    total?: number;
    count?: number;
    currentPage?: number;
    totalPages?: number;
  };
}

export interface CycleCountDetailItem {
  id?: string;
  itemId?: string;
  itemCode?: string;
  itemName?: string;
  uom?: string | null;
  itemGroupName?: string | null;
  itemSubGroupName?: string | null;
  countType?: string | null;
  abcCategory?: string | null;
  fsnCategory?: string | null;
  fsn_abc?: string | null;
  intervalDays?: number | null;
  lastCountDate?: string | null;
  nextDueDate?: string | null;
  overdueDays?: number | null;
  neverCounted?: boolean;
  countedQty?: number | null;
  systemQty?: number | null;
  inventoryStatusId?: string | null;
  stockStatusId?: string | null;
  remarks?: string | null;
  item?: {
    id?: string;
    itemCode?: string;
    itemName?: string;
    nameCode?: string;
    uom?: string | { codeValue?: string; nameCode?: string } | null;
    itemGroup?: { itemGroupName?: string; nameCode?: string } | null;
    itemSubGroup?: { itemSubGroupName?: string; nameCode?: string } | null;
  } | null;
  inventoryStatus?: { id?: string; nameCode?: string; codeValue?: string } | null;
  stockStatus?: { id?: string; nameCode?: string; codeValue?: string } | null;
}

export interface CycleCountDetailRecord extends CycleCountListRecord {
  date?: string | null;
  blindCount?: boolean;
  submit?: boolean;
  items?: CycleCountDetailItem[];
  cycleCountItems?: CycleCountDetailItem[];
  details?: CycleCountDetailItem[];
}

export interface CycleCountDetailResponse {
  status?: string;
  success?: boolean;
  message?: string;
  data?: CycleCountDetailRecord | { data?: CycleCountDetailRecord };
}

export interface CycleCountDropdownEndpoints {
  readonly location: string;
  readonly store: string;
}

@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  private readonly apiClient = inject(ApiClientService);

  readonly cycleCountDropdownEndpoints: CycleCountDropdownEndpoints = {
    location: LOCATION_ENDPOINTS.GET_ALL,
    store: STORE_ENDPOINTS.GET_ALL
  };

  // GHU
  getGhu(payload: any): Observable<any> {
    return this.apiClient.post(GHU_ENDPOINTS.GET_ALL, payload);
  }

  deleteGhu(ids: string[]): Observable<any> {
    return this.apiClient.delete(GHU_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  getInventoryStatus(payload: any): Observable<any> {
    return this.apiClient.post(ITEM_ENDPOINTS.GET_INVENTORY_STATUS, payload);
  }

  getStockStatus(payload: any): Observable<any> {
    return this.apiClient.post(ITEM_ENDPOINTS.GET_STOCK_STATUS, payload);
  }

  getItem(payload: any): Observable<any> {
    return this.apiClient.post(ITEM_ENDPOINTS.GET_ALL, payload);
  }

  deleteItem(ids: string[]): Observable<any> {
    return this.apiClient.delete(ITEM_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // Item Group
  getItemGroup(payload: any): Observable<any> {
    return this.apiClient.post(ITEM_GROUP_ENDPOINTS.GET_ALL, payload);
  }

  deleteItemGroup(ids: string[]): Observable<any> {
    return this.apiClient.delete(ITEM_GROUP_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // item sub group 
  getItemSubGroup(payload: any): Observable<any> {
    return this.apiClient.post(ITEM_SUB_GROUP_ENDPOINTS.GET_ALL, payload);
  }

  deleteItemSubGroup(ids: string[]): Observable<any> {
    return this.apiClient.delete(ITEM_SUB_GROUP_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // OEM
  getOems(payload: any): Observable<any> {
    return this.apiClient.post(OEM_ENDPOINTS.GET_ALL, payload);
  }

  // Store
  getStore(payload: any): Observable<any> {
    return this.apiClient.post(STORE_ENDPOINTS.GET_ALL, payload);
  }

  deleteStore(ids: string[]): Observable<any> {
    return this.apiClient.delete(STORE_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // oem 
  getOem(payload: any): Observable<any> {
    return this.apiClient.post(OEM_ENDPOINTS.GET_ALL, payload);
  }

  deleteOem(ids: string[]): Observable<any> {
    return this.apiClient.delete(OEM_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // article 
  getArticle(payload: any): Observable<any> {
    return this.apiClient.post(ARTICLE_ENDPOINTS.GET_ALL, payload);
  }

  addArticle(payload: any): Observable<any> {
    return this.apiClient.post(ARTICLE_ENDPOINTS.ADD, payload);
  }

  updateArticle(id: string, payload: any): Observable<any> {
    return this.apiClient.put(`${ARTICLE_ENDPOINTS.UPDATE}/${id}`, payload);
  }

  deleteArticle(ids: string[]): Observable<any> {
    return this.apiClient.delete(ARTICLE_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  detailArticle(id: string, payload?: any): Observable<any> {
    return this.apiClient.post(`${ARTICLE_ENDPOINTS.GET_DETAIL}/${id}`, payload ?? {});
  }

  getArticleDetail(id: string, payload?: any): Observable<any> {
    return this.detailArticle(id, payload);
  }

  // hsn code 
  gethsnCode(payload: any): Observable<any> {
    return this.apiClient.post(HSN_CODE_ENDPOINTS.GET_ALL, payload);
  }

  deletehsnCode(ids: string[]): Observable<any> {
    return this.apiClient.delete(HSN_CODE_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // inventory transaction
  getInventoryTransactionList(payload: any): Observable<any> {
    return this.apiClient.post(INVENTORY_TRANSACTION_ENDPOINTS.GET_ALL, payload);
  }

  deleteInventoryTransaction(ids: string[]): Observable<any> {
    return this.apiClient.delete(INVENTORY_TRANSACTION_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // on hand inventory
  getOnHandInventoryList(payload: any): Observable<any> {
    return this.apiClient.post(ON_HAND_INVENTORY_ENDPOINTS.GET_ALL, payload);
  }

  // on hand inventory day wise
  getInventoryDayWise(payload: any): Observable<any> {
    return this.apiClient.post(ON_HAND_INVENTORY_DAY_WISE_ENDPOINTS.GET_ALL, payload);
  }

  downloadReport(payload: any): Observable<any> {
    return this.apiClient.post(ON_HAND_INVENTORY_ENDPOINTS['DOWN_REPORT'], payload);
  }

  getInventoryItemByCompany(payload: any): Observable<any> {
    return this.apiClient.post(ON_HAND_INVENTORY_ENDPOINTS['GET_CO_ITEM'], payload);
  }

  getInventoryStockSummary(payload: InventoryStockSummaryRequest): Observable<InventoryStockSummaryResponse> {
    return this.apiClient.post<InventoryStockSummaryResponse>(ON_HAND_INVENTORY_ENDPOINTS.STOCK_SUMMARY, payload);
  }

  // Cycle Count
  getCycleCountList(payload: CycleCountListRequest): Observable<CycleCountListResponse> {
    return this.apiClient.post<CycleCountListResponse>(CYCLE_COUNT_ENDPOINTS.GET_ALL, payload);
  }

  getCycleCountDetail(id: string, payload?: Record<string, unknown>): Observable<CycleCountDetailResponse> {
    const requestPayload = payload ?? {
      include: {
        location: true,
        store: true
      }
    };
    return this.apiClient.post<CycleCountDetailResponse>(`${CYCLE_COUNT_ENDPOINTS.GET_DETAILS}/${id}`, requestPayload);
  }

  unwrapCycleCountDetail(response: CycleCountDetailResponse | null | undefined): CycleCountDetailRecord | null {
    const raw = response?.data;
    if (!raw || typeof raw !== 'object') {
      return null;
    }
    const nested = (raw as { data?: CycleCountDetailRecord }).data;
    if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
      return nested;
    }
    return raw as CycleCountDetailRecord;
  }

  getCycleCountDueItems(payload: CycleCountDueItemsRequest): Observable<CycleCountDueItemsResponse> {
    return this.apiClient.post<CycleCountDueItemsResponse>(CYCLE_COUNT_ENDPOINTS.DUE_ITEMS, payload);
  }

  submitCycleCount(payload: CycleCountSubmitRequest): Observable<CycleCountSubmitResponse> {
    return this.apiClient.post<CycleCountSubmitResponse>(CYCLE_COUNT_ENDPOINTS.ADD, payload);
  }

}
