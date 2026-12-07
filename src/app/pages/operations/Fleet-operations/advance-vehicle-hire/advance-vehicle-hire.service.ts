import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  ADVANCE_VEHICLE_HIRE_ENDPOINTS,
  VENDOR_ENDPOINTS,
  TRIP_ENDPOINTS,
  ACCOUNT_MASTER_ENDPOINTS,
  QUICK_CODE_ENDPOINTS,
  ITEM_ENDPOINTS,
  SLA_MASTER_ENDPOINTS
} from '@/apiEndPoint';

export interface ChargeRow {
  id?: string;
  itemId?: string | null;
  itemName?: string;
  amount: number;
  remark?: string;
}

export interface DeductionRow {
  id?: string;
  slaMasterId?: string | null;
  slaMasterName?: string;
  amount: number;
  remark?: string;
}

export interface VendorDealBankDetails {
  bankAccountId?: string | null;
  beneficiaryName?: string;
  bankAccountNo?: string;
  bankName?: string;
  ifscCode?: string;
}

export interface AdvanceVehicleHireModel {
  id?: string;
  voucherNo?: string;
  tripId: string;
  voucherDate: string | Date;

  freight: number;
  totalCharges: number;
  totalDeduction: number;
  totalDealAmount: number;

  tdsPercentage: number;
  tdsAmount: number;
  finalDealAmount: number;
  paidAmount?: number;
  balanceAmount?: number;

  remarks?: string;

  charges: ChargeRow[];
  deductions: DeductionRow[];

  bankDetails: VendorDealBankDetails;
  dueDate?: string | Date | null;
  submit?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AdvanceVehicleHireService {
  private apiClient = inject(ApiClientService);

  readonly dropdownEndpoints = {
    vendor: VENDOR_ENDPOINTS.GET_ALL,
    trip: TRIP_ENDPOINTS.GET_ALL,
    accountLedger: ACCOUNT_MASTER_ENDPOINTS.GET_ALL,
    quickCode: QUICK_CODE_ENDPOINTS.GET_ALL,
    item: ITEM_ENDPOINTS.GET_ALL,
    slaMaster: SLA_MASTER_ENDPOINTS.GET_ALL,
    advanceVehicleHire: ADVANCE_VEHICLE_HIRE_ENDPOINTS.GET_ALL
  };

  private normalizeSearchPayload(search: unknown): Record<string, unknown> | undefined {
    if (!search) {
      return undefined;
    }
    if (typeof search === 'object' && search !== null && !Array.isArray(search)) {
      if ('name' in search) {
        const nameVal = (search as { name?: unknown }).name;
        const text = typeof nameVal === 'string'
          ? nameVal.trim()
          : (nameVal !== undefined && nameVal !== null ? String(nameVal).trim() : '');
        return text ? { name: text } : undefined;
      }
      return Object.keys(search).length > 0 ? (search as Record<string, unknown>) : undefined;
    }
    const text = typeof search === 'string' ? search.trim() : String(search).trim();
    return text ? { name: text } : undefined;
  }

  /**
   * Search / List Trip Deals (Advance Vehicle Hire) from API
   */
  getAdvanceVehicleHireList(payload: any = {}): Observable<any> {
    const { search, ...restPayload } = payload || {};
    const normalizedSearch = this.normalizeSearchPayload(search);

    const requestPayload: Record<string, unknown> = {
      filters: {},
      page: 1,
      limit: 25,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      include: {
        trip: true,
        status: true,
        charges: true,
        deductions: true
      },
      ...restPayload,
      ...(normalizedSearch ? { search: normalizedSearch } : {})
    };
    return this.apiClient.post(ADVANCE_VEHICLE_HIRE_ENDPOINTS.GET_ALL, requestPayload);
  }

  /**
   * Fetch full Trip details (including tripDeal) by Trip ID
   */
  getTripDetail(tripId: string, payload: any = {}): Observable<any> {
    return this.apiClient.post(`${TRIP_ENDPOINTS.GET_DETAIL}/${tripId}`, payload);
  }

  /**
   * Save or Update Trip Deal (Advance Vehicle Hire)
   */
  saveAdvanceVehicleHire(payload: AdvanceVehicleHireModel, id?: string | null): Observable<any> {
    const recordId = id || payload.id;
    const { id: _omittedId, ...body } = payload;

    if (recordId) {
      return this.apiClient.put(`${ADVANCE_VEHICLE_HIRE_ENDPOINTS.UPDATE}/${recordId}`, body);
    }

    return this.apiClient.post(ADVANCE_VEHICLE_HIRE_ENDPOINTS.ADD, body);
  }

  /**
   * Delete records
   */
  deleteAdvanceVehicleHire(ids: string[]): Observable<any> {
    const primaryId = ids?.[0] || '';
    const endpoint = primaryId
      ? `${ADVANCE_VEHICLE_HIRE_ENDPOINTS.DELETE}/${primaryId}`
      : ADVANCE_VEHICLE_HIRE_ENDPOINTS.DELETE;
    return this.apiClient.delete(endpoint, 'api', { body: { ids } });
  }

  /**
   * Quick Code helper for dropdowns: Addition, Deduction, Type, ChargeType
   */
  getQuickCodeList(codeType: string): Observable<any> {
    const payload = {
      filters: { codeType: { equals: codeType } },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    };
    return this.apiClient.post(QUICK_CODE_ENDPOINTS.GET_ALL, payload);
  }

  /**
   * Fetch SLA Master deduction list with categories/KPI/serviceLevel
   */
  getDeductionSlaList(payload: any): Observable<any> {
    return this.apiClient.post(SLA_MASTER_ENDPOINTS.GET_ALL, payload);
  }

  /**
   * Account Ledger helper for Payment To dropdown
   */
  getAccountLedgers(payload: any = {}): Observable<any> {
    const defaultPayload = {
      page: 1,
      limit: 100,
      sortBy: 'accountLedgerName',
      sortOrder: 'asc',
      select: {
        id: true,
        accountLedgerName: true
      },
      ...payload
    };
    return this.apiClient.post(ACCOUNT_MASTER_ENDPOINTS.GET_ALL, defaultPayload);
  }
}
