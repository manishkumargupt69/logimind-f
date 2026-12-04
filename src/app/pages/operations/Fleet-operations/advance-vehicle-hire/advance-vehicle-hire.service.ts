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

  /**
   * Search / List Advance Vehicle Hire from API
   */
  getAdvanceVehicleHireList(payload: any): Observable<any> {
    return this.apiClient.post(ADVANCE_VEHICLE_HIRE_ENDPOINTS.GET_ALL, payload);
  }

  /**
   * Fetch full Trip details by Trip ID (with ID in URL path)
   */
  getTripDetail(tripId: string, payload: any = {}): Observable<any> {
    return this.apiClient.post(`${TRIP_ENDPOINTS.GET_DETAIL}/${tripId}`, payload);
  }

  /**
   * Details by ID
   */
  getAdvanceVehicleHireById(id: string): Observable<any> {
    return this.apiClient.post(ADVANCE_VEHICLE_HIRE_ENDPOINTS.GET_DETAIL, { id });
  }

  /**
   * Save Vendor Deal (Advance Vehicle Hire)
   */
  saveAdvanceVehicleHire(payload: AdvanceVehicleHireModel): Observable<any> {
    const endpoint = payload.id
      ? ADVANCE_VEHICLE_HIRE_ENDPOINTS.UPDATE
      : ADVANCE_VEHICLE_HIRE_ENDPOINTS.ADD;

    return this.apiClient.post(endpoint, payload);
  }

  /**
   * Delete records
   */
  deleteAdvanceVehicleHire(ids: string[]): Observable<any> {
    return this.apiClient.delete(ADVANCE_VEHICLE_HIRE_ENDPOINTS.DELETE, 'api', { body: { ids } });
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
