import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  BALANCE_VEHICLE_HIRE_ENDPOINTS,
  VENDOR_ENDPOINTS,
  TRIP_ENDPOINTS,
  QUICK_CODE_ENDPOINTS
} from '@/apiEndPoint';

export interface ChargesBreakupItem {
  id?: string;
  gcNo?: string;
  clientName?: string;
  fromCity?: string;
  toCity?: string;
  loadLocation?: string;
  offLoadLocation?: string;
  travelDistance?: number | null;
  gcTotal?: number | null;
  loading?: number | null;
  unloading?: number | null;
  incentive?: number | null;
  detention?: number | null;
  advance?: number | null;
  balance?: number | null;
}

export interface BalancePayNowDetails {
  incentiveCharges: number;
  handlingCharges: number;
  handlingLoading: number;
  handlingUnloading: number;
  detentionCharges: number;
  penaltyCharges: number;
  claimCharges: number;
  deductionsCharges: number;
  particularsTotal: number;
  advanceDieselAmount: number;
  actualDieselAmount: number;
  dieselRate: number;
  dieselLitre: number;
  adjustedDieselAmount: number;
  discountOnDieselAmount: number;
  dieselTotal: number;
}

export interface BalanceVehicleHireModel {
  id?: string;
  voucherNo?: string;
  voucherDate?: string | Date;
  tripId?: string;
  tripNumber?: string;
  tripDate?: string | Date;
  vehicleNo?: string;
  remarks?: string;

  balanceAmount: number;
  tdsOnCharges: number;
  tdsPercent: number;
  totalTdsAmount: number;
  advanceTdsAmount: number;
  balanceTdsAmount: number;
  paymentToId?: string;
  paymentToName?: string;
  bankAccountId?: string;
  vendorId?: string;
  vendorName?: string;
  typeId?: string;
  typeName?: string;

  chargesBreakup: ChargesBreakupItem[];
  payNow: BalancePayNowDetails;

  panCardForPayee?: string;
  beneficiaryName?: string;
  bankAccountNo?: string;
  bankName?: string;
  ifscCode?: string;
  dueDate?: string | Date;
  payeeAmount?: number;

  recordType?: 'BALANCE';
  action?: 'SAVE' | 'SAVE_AND_PAY';
  paymentStatus?: 'SAVED' | 'PAID' | 'PENDING';
  isSaveAndPay?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class BalanceVehicleHireService {
  private apiClient = inject(ApiClientService);

  readonly dropdownEndpoints = {
    vendor: VENDOR_ENDPOINTS.GET_ALL,
    trip: TRIP_ENDPOINTS.GET_ALL,
    quickCode: QUICK_CODE_ENDPOINTS.GET_ALL,
    balanceVehicleHire: BALANCE_VEHICLE_HIRE_ENDPOINTS.GET_ALL
  };

  /**
   * Search / List Trip Deals (same list API as Advance Vehicle Hire)
   */
  getBalanceVehicleHireList(payload: any = {}): Observable<any> {
    const requestPayload = {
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
      ...payload
    };
    return this.apiClient.post(BALANCE_VEHICLE_HIRE_ENDPOINTS.GET_ALL, requestPayload);
  }

  /**
   * Details by ID
   */
  getBalanceVehicleHireById(id: string): Observable<any> {
    return this.apiClient.post(BALANCE_VEHICLE_HIRE_ENDPOINTS.GET_DETAIL, { id });
  }

  /**
   * Save Balance Vehicle Hire (Differentiated by payload key)
   */
  saveBalanceVehicleHire(payload: BalanceVehicleHireModel, isSaveAndPay: boolean = false): Observable<any> {
    const actionVal: 'SAVE' | 'SAVE_AND_PAY' = isSaveAndPay ? 'SAVE_AND_PAY' : 'SAVE';
    const statusVal: 'SAVED' | 'PAID' | 'PENDING' = isSaveAndPay ? 'PAID' : 'SAVED';
    const finalPayload: BalanceVehicleHireModel = {
      ...payload,
      recordType: 'BALANCE',
      action: actionVal,
      paymentStatus: statusVal,
      isSaveAndPay: isSaveAndPay
    };

    const endpoint = payload.id
      ? BALANCE_VEHICLE_HIRE_ENDPOINTS.UPDATE
      : BALANCE_VEHICLE_HIRE_ENDPOINTS.ADD;

    return this.apiClient.post(endpoint, finalPayload);
  }

  /**
   * Delete records
   */
  deleteBalanceVehicleHire(ids: string[]): Observable<any> {
    return this.apiClient.delete(BALANCE_VEHICLE_HIRE_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }
}
