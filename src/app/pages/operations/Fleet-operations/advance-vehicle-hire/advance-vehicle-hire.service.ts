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

export interface AdditionChargeRow {
  id?: string;
  additionId?: string | null;
  additionName?: string;
  amount: number;
  remark?: string;
}

export interface DeductionChargeRow {
  id?: string;
  deductionId?: string | null;
  deductionName?: string;
  amount: number;
  remark?: string;
}

export interface AdditionalChargeItem {
  id?: string;
  additionId?: string | null;
  additionAmount: number;
  deductionId?: string | null;
  deductionAmount: number;
}

export interface AdvanceVehicleHireModel {
  id?: string;
  voucherNo?: string;
  voucherDate?: string | Date;
  tripId?: string;
  tripNumber?: string;
  tripDate?: string | Date;
  vehicleNo?: string;
  remarks?: string;

  totalAdvance: number;
  tdsPercent: number;
  totalTdsAmount: number;
  advanceTdsAmount: number;
  balanceTdsAmount: number;
  paidAdvance: number;
  advanceAmount: number;
  paymentToId?: string;
  paymentToName?: string;
  bankAccountId?: string;
  vendorId?: string;
  vendorName?: string;

  additionCharges?: AdditionChargeRow[];
  deductionCharges?: DeductionChargeRow[];
  additionalCharges?: AdditionalChargeItem[];
  totalAddition: number;
  totalDeduction: number;
  netCharges: number;

  panCardForPayee?: string;
  beneficiaryName?: string;
  bankAccountNo?: string;
  bankName?: string;
  ifscCode?: string;
  dueDate?: string | Date;
  payeeAmount?: number;

  action?: 'SAVE' | 'SAVE_AND_PAY';
  paymentStatus?: 'SAVED' | 'PAID' | 'PENDING';
  isSaveAndPay?: boolean;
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
   * Save Advance Vehicle Hire (Differentiated by payload key)
   */
  saveAdvanceVehicleHire(payload: AdvanceVehicleHireModel, isSaveAndPay: boolean = false): Observable<any> {
    const actionVal: 'SAVE' | 'SAVE_AND_PAY' = isSaveAndPay ? 'SAVE_AND_PAY' : 'SAVE';
    const statusVal: 'SAVED' | 'PAID' | 'PENDING' = isSaveAndPay ? 'PAID' : 'SAVED';
    const finalPayload: AdvanceVehicleHireModel = {
      ...payload,
      action: actionVal,
      paymentStatus: statusVal,
      isSaveAndPay: isSaveAndPay
    };

    const endpoint = payload.id
      ? ADVANCE_VEHICLE_HIRE_ENDPOINTS.UPDATE
      : ADVANCE_VEHICLE_HIRE_ENDPOINTS.ADD;

    return this.apiClient.post(endpoint, finalPayload);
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
