import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { of } from 'rxjs';
import { delay, map } from 'rxjs/operators';
import { environment } from 'src/environment/environment';
import { ApiClientService } from '@/core/api/api-client.service';
import { BAY_MASTER_ENDPOINT, BAY_TO_BAY_TRANSFER, BAY_TRANSFER_ENDPOINTS, HUB_FREIGHT_CONSOLIDATE_ENDPOINTS, HUB_INVENTORY_ENDPOINTS, HUB_LOADING_ENDPOINTS, HUB_RECEIPT_ENDPOINTS, QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';

export interface DepsHistoryRow {
  caseId?: string;
  depsCaseNumber: string;
  createdAt?: unknown;
  totalClaimAmount?: unknown;
  incidentId?: string;
  depsIncidentNumber: string;
  incidentLocation: string;
  incidentEvent: string;
  incidentDateTime?: unknown;
  incidentReportingDateTime?: unknown;
  damageType: string;
  damageSeverity: string;
  damageRemark: string;
  depsType: string;
  packageNumbers: string[];
  packageNumbersDisplay: string;
  images: string[];
}

function extractDepsPackageNumbers(inc: Record<string, unknown>, item: Record<string, unknown>): string[] {
  const rawList = inc['packageNumbers'];
  if (Array.isArray(rawList)) {
    const cleaned = rawList.map(v => String(v ?? '').trim()).filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }
  const single = inc['packageNumber'] ?? item['packageNumber'];
  if (single != null && String(single).trim()) {
    return [String(single).trim()];
  }
  return [];
}

/** Flattens DEPS case/incident API payloads into table-ready incident history rows. */
export function flattenDepsHistory(data: unknown): DepsHistoryRow[] {
  const rawList = Array.isArray(data) ? data : (data && typeof data === 'object' ? [data] : []);
  const flattenedList: DepsHistoryRow[] = [];

  rawList.forEach((rawItem: unknown) => {
    if (!rawItem || typeof rawItem !== 'object') return;
    const item = rawItem as Record<string, any>;
    const incidents = Array.isArray(item['incidents'])
      ? item['incidents']
      : (item['depsType'] ? [item] : []);

    incidents.forEach((inc: any) => {
      if (!inc || typeof inc !== 'object') return;
      const packageNumbers = extractDepsPackageNumbers(inc, item);
      const images = Array.isArray(inc.photosVideos)
        ? inc.photosVideos
            .map((img: any) => img?.signedUrl || img?.url || img?.attachmentUrl)
            .filter((url: unknown): url is string => typeof url === 'string' && url.length > 0)
        : (Array.isArray(inc.images) ? inc.images : []);

      flattenedList.push({
        caseId: item['id'] || inc.depsCaseId,
        depsCaseNumber: item['depsCaseNumber'] || inc.depsCaseNumber || '-',
        createdAt: item['createdAt'] || inc.createdAt || inc.incidentDateTime,
        totalClaimAmount: item['totalClaimAmount'],
        incidentId: inc.id,
        depsIncidentNumber: inc.depsIncidentNumber || '-',
        incidentLocation: inc.incidentLocation || '',
        incidentEvent: inc.incidentEvent || '',
        incidentDateTime: inc.incidentDateTime,
        incidentReportingDateTime: inc.incidentReportingDateTime,
        damageType: inc.damageType || '-',
        damageSeverity: inc.damageSeverity || '-',
        damageRemark: inc.damageRemark || '',
        depsType: inc.depsType || item['depsType'] || 'Damage',
        packageNumbers,
        packageNumbersDisplay: packageNumbers.join(', ') || '-',
        images
      });
    });
  });

  return flattenedList;
}

export interface HubCnInvTransactionInclude {
  hubCNInvDetail?: {
    select?: {
      bayNumber?: {
        select?: {
          type?: {
            select?: {
              codeValue?: boolean;
            };
          };
        };
      };
    };
  };
  [key: string]: unknown;
}

export interface HubCnInvTransactionFilters {
  movementType?: string;
  hubCNInvDetail?: {
    bayNumber?: {
      type?: {
        codeValue?: string;
      };
    };
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface HubCnInvTransactionSearchPayload {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: string;
  search?: string | Record<string, unknown>;
  include?: HubCnInvTransactionInclude;
  filters?: HubCnInvTransactionFilters;
}

export interface HubCnInvTransactionSearchResponse<T = Record<string, unknown>> {
  status?: string;
  data?: {
    data?: T[];
    totalRecords?: number;
    totalCount?: number;
  };
}

export interface HubCnInvSearchPayload {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: string;
  search?: string | Record<string, unknown>;
  include?: Record<string, unknown>;
  filters?: Record<string, unknown>;
}

export const SHORT_HUB_CN_INV_ACTIVITY_TYPES = ['shortage'] as const;
export const EXCESS_HUB_CN_INV_ACTIVITY_TYPES = ['excess'] as const;

export const SHORT_HUB_CN_INV_INCLUDE = {
  transactions: {
    where: {
      activityType: { in: [...SHORT_HUB_CN_INV_ACTIVITY_TYPES] }
    },
    include: {
      bayNumber: {
        include: {
          type: true
        }
      }
    }
  }
};

/**
 * Builds a search payload for hub CN inventory records filtered by transaction activity types.
 */
export function buildShortHubCnInvPayload(
  payload: Partial<HubCnInvSearchPayload> = {},
  activityTypes: readonly string[] = SHORT_HUB_CN_INV_ACTIVITY_TYPES
): HubCnInvSearchPayload {
  const incomingFilters = payload.filters || {};
  const activityList = [...activityTypes];
  return {
    page: payload.page || 1,
    limit: payload.limit || 25,
    ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
    ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
    filters: {
      ...incomingFilters,
      transactions: {
        some: {
          activityType: { in: activityList },
          "bayNumber": {
            "type": {
              "codeValue": {
                in: activityList,
                "mode": "insensitive"

              }
            }
          }
        }
      }
    },
    include: {
      transactions: {
        where: {
          activityType: { in: activityList },
          "bayNumber": {
            "type": {
              "codeValue": {
                in: activityList,

                "mode": "insensitive"

              }
            }
          }
        },
        include: {
          bayNumber: {
            include: {
              type: true
            }
          }
        }
      }
    },
    ...(payload.search
      ? {
        search:
          typeof payload.search === 'object'
            ? payload.search
            : { name: payload.search }
      }
      : {})
  };
}

export const HUB_BAY_TYPE_INCLUDE: HubCnInvTransactionInclude = {
  hubCNInvDetail: {
    select: {
      bayNumber: {
        select: {
          type: {
            select: {
              codeValue: true
            }
          }
        }
      }
    }
  }
};

/**
 * Builds a search payload for hub CN inventory bay transfers filtered by bay type codeValue.
 */
export function buildBayTransferTypeTransactionPayload(
  codeValue: string,
  payload: Partial<HubCnInvTransactionSearchPayload> = {}
): HubCnInvTransactionSearchPayload {
  const incomingFilters = payload.filters || {};
  const incomingHubCnInvDetail = incomingFilters.hubCNInvDetail || {};
  const incomingBayNumber = incomingHubCnInvDetail.bayNumber || {};
  const incomingType = incomingBayNumber.type || {};

  return {
    page: payload.page || 1,
    limit: payload.limit || 50,
    sortBy: payload.sortBy || 'eventDate',
    sortOrder: payload.sortOrder || 'desc',
    include: HUB_BAY_TYPE_INCLUDE,
    filters: {
      ...incomingFilters,
      hubCNInvDetail: {
        ...incomingHubCnInvDetail,
        bayNumber: {
          ...incomingBayNumber,
          type: {
            ...incomingType,
            codeValue
          }
        }
      }
    },
    ...(payload.search
      ? {
        search:
          typeof payload.search === 'object'
            ? payload.search
            : { name: payload.search }
      }
      : {})
  };
}

@Injectable({
  providedIn: 'root'
})
export class HubManagementService {
  private readonly apiClient = inject(ApiClientService);

  constructor(private http: HttpClient) { }

  getQuickCodes(codeType: string): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${QUICK_CODE_ENDPOINTS.GET_ALL}`, {
      filters: { codeType },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    });
  }

  // bay master
  getBayMaster(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${BAY_MASTER_ENDPOINT['GET_ALL']}`, payload);
  }

  deleteBayMaster(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${BAY_MASTER_ENDPOINT['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  addBayMaster(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BAY_MASTER_ENDPOINT['ADD']}`, data
    );
  }

  getBayMasterDetail(id: string, payload: any = {}): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BAY_MASTER_ENDPOINT['GET_DETAIL']}/${id}`, payload
    );
  }

  updateBayMaster(data: any, id: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BAY_MASTER_ENDPOINT['UPDATE']}/${id}`, data
    );
  }

  // bay transfer
  getBaytransfer(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${BAY_TO_BAY_TRANSFER['GET_ALL']}`, payload);
  }

  /**
   * Searches hub consignment inventory transactions via the shared search endpoint.
   */
  searchHubCnInvTransactions(
    payload: HubCnInvTransactionSearchPayload
  ): Observable<HubCnInvTransactionSearchResponse> {
    return this.apiClient.post<HubCnInvTransactionSearchResponse>(
      BAY_TO_BAY_TRANSFER.GET_ALL,
      payload
    );
  }

  /**
   * Searches hub consignment inventory records via the shared HubCNInv search endpoint.
   */
  searchHubCnInv(
    payload: HubCnInvSearchPayload
  ): Observable<HubCnInvTransactionSearchResponse> {
    return this.apiClient.post<HubCnInvTransactionSearchResponse>(
      HUB_INVENTORY_ENDPOINTS.GET_ALL,
      payload
    );
  }

  deleteBaytransfer(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${BAY_TRANSFER_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  bayToBayTransfer(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BAY_MASTER_ENDPOINT.BAY_TO_BAY_TRANSFER}`,
      data
    );
  }

  addBaytransfer(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BAY_TRANSFER_ENDPOINTS['ADD']}`, data
    );
  }

  getBaytransferDetail(id: string, payload: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BAY_TO_BAY_TRANSFER['GET_DETAIL']}/${id}`, payload
    );
  }
  updateBaytransfer(data: any, id: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${BAY_TRANSFER_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }


  //  hub-Loading inventory 
  geteligibleCnList(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HUB_INVENTORY_ENDPOINTS['GET_ALL']}`, payload);
  }
  scanEligibleList(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HUB_INVENTORY_ENDPOINTS['SCAN']}`, payload);
  }

  markDamage(id: string, payload: FormData): Observable<any> {
    return this.http.put(`${environment.baseUrls.api}${HUB_INVENTORY_ENDPOINTS['DAMAGE']}/${id}`, payload);
  }

  getGhuDepsHistory(cnId: string, payload: any = {}): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HUB_INVENTORY_ENDPOINTS['DEPS_HISTORY']}/${cnId}`, payload);
  }

  markGhuDeps(payload: any): Observable<any> {
    return this.http.put(`${environment.baseUrls.api}${HUB_INVENTORY_ENDPOINTS['DAMAGE']}`, payload);
  }

  markGhuPilferage(payload: any): Observable<any> {
    return this.http.put(`${environment.baseUrls.api}${HUB_INVENTORY_ENDPOINTS['PILFERAGE']}`, payload);
  }

  // hub receipt 
  hubReceiptDetail(id: string, payload: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${HUB_RECEIPT_ENDPOINTS['GET_DETAIL']}/${id}`, payload
    );
  }

  getHubReceipt(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HUB_RECEIPT_ENDPOINTS['GET']}`, payload);
  }

  getTripGcs(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HUB_RECEIPT_ENDPOINTS['GET_TRIP_GCS']}`, payload);
  }

  addHubReceipt(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${HUB_RECEIPT_ENDPOINTS['ADD']}`, data
    );
  }

  scanHubReceipt(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${HUB_RECEIPT_ENDPOINTS['SCAN']}`, data
    );
  }

  hubReceiptDamage(payload: any): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${HUB_RECEIPT_ENDPOINTS['DAMAGE']}`,
      payload
    );
  }

  getFreightConsolidateBranchGcs(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HUB_FREIGHT_CONSOLIDATE_ENDPOINTS['BRANCH_GCS']}`, payload);
  }

  hubLoading(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${HUB_LOADING_ENDPOINTS['LOADING']}`, payload);
  }

  // Freight Consolidation / Deconsolidation (FCA) — dummy wiring for now
  // NOTE: Backend endpoints are not finalized yet; these methods allow UI integration without breaking builds.

  createFcaConsolidation(payload: any): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${HUB_FREIGHT_CONSOLIDATE_ENDPOINTS['CONSOLIDATE']}`,
      payload
    );
  }

  searchFcNumbers(payload?: { search?: string; branchId?: string }): Observable<any[]> {
    const search = (payload?.search || '').toString().trim();
    const branchId = (payload?.branchId || '').toString().trim();
    const body: Record<string, string> = {
      ...(branchId ? { branchId } : {}),
      ...(search ? { search } : {})
    };

    return this.http
      .post(
        `${environment.baseUrls.api}${HUB_FREIGHT_CONSOLIDATE_ENDPOINTS['SEARCH_FC']}`,
        body
      )
      .pipe(
        map((res: any) => {
          const list = (res?.data?.data || res?.data || res || []) as any;
          if (!Array.isArray(list)) return [];

          return list
            .map((item: any) => {
              if (typeof item === 'string') return { fcNumber: item };
              if (item && typeof item === 'object') return item;
              return null;
            })
            .filter((i: any) => i && (i.fcNumber || i.fcaNumber || i.number))
            .map((i: any) => ({
              ...i,
              id: (i.id || i._id || i.fcId || i.fcaId || '').toString() || i.id,
              fcNumber: (i.fcNumber || i.fcaNumber || i.number || '').toString()
            }));
        })
      );
  }

  getFcaDetails(fcId: string): Observable<any> {
    const id = (fcId || '').toString().trim();
    return this.http.post(
      `${environment.baseUrls.api}${HUB_FREIGHT_CONSOLIDATE_ENDPOINTS['DETAILS_FC']}/${id}`,
      ''
    );
  }

  deconsolidateFca(payload: any): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${HUB_FREIGHT_CONSOLIDATE_ENDPOINTS['DECONSOLIDATE']}`,
      payload
    );
  }

}
