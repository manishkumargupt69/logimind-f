import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  CUSTOMER_ENDPOINTS,
  CUSTOMER_CONTRACT_ENDPOINTS,
  BILLING_PARTY_ENDPOINTS,
  PAYMENT_TERMS_ENDPOINTS,
  CUSTOMER_GROUP_ENDPOINTS,
  CUS_GHU_MAP_ENDPOINTS,
  QUICK_CODE_ENDPOINTS,
  USER_ENDPOINTS,
  COUNTRY_ENDPOINTS,
  STATE_ENDPOINTS,
  CITY_ENDPOINTS,
  POSTALCODE_ENDPOINTS,
  DOCUMENT_TYPE_ENDPOINTS
} from '@/apiEndPoint';

export interface CustomerDropdownEndpoints {
  readonly quickCode: string;
  readonly customerGroup: string;
  readonly user: string;
  readonly country: string;
  readonly state: string;
  readonly city: string;
  readonly postalCode: string;
}

export interface CustomerContactItem {
  id?: string;
  name: string;
  phone: string;
  email: string;
  role: string;
}

export interface CustomerGstDetailItem {
  id?: string;
  address1: string;
  address2?: string | null;
  stateId: string;
  gstNo?: string | null;
  state?: { id?: string; nameCode?: string; stateCode?: string } | null;
}

export interface CustomerAddressItem {
  id?: string;
  addressTypeId: string;
  address1: string;
  address2?: string | null;
  countryId: string;
  stateId: string;
  cityId: string;
  postalCodeId: string;
  addressType?: { id?: string; codeValue?: string } | null;
  country?: { id?: string; nameCode?: string } | null;
  state?: { id?: string; nameCode?: string } | null;
  city?: { id?: string; name?: string } | null;
  postalCode?: { id?: string; code?: string } | null;
}

export interface CustomerRecord {
  id?: string;
  autoCodeGenerated?: boolean;
  code?: string | null;
  name?: string;
  mobile?: string;
  email?: string;
  companyTypeId?: string | null;
  customerGroupId?: string | null;
  categoryId?: string | null;
  panNo?: string | null;
  tanNo?: string | null;
  LOBId?: string | null;
  salesPersonId?: string | null;
  accountManagerId?: string | null;
  website?: string | null;
  clientVendorCode?: string | null;
  clientVendorRating?: number | null;
  customerApiKey?: string | null;
  creditLimit?: number | string | null;
  address1?: string | null;
  address2?: string | null;
  countryId?: string | null;
  stateId?: string | null;
  cityId?: string | null;
  postalCodeId?: string | null;
  cin?: string | null;
  grRequired?: boolean;
  rateOnFirstGr?: boolean;
  billingDateManual?: boolean;
  blacklisted?: boolean;
  supplementaryBillWithoutMainBill?: boolean;
  contractRequired?: boolean;
  isCNSAddAllowed?: boolean;
  orderBreakAllowed?: boolean;
  multiCNAllowed?: boolean;
  CNBreakAllowed?: boolean;
  companyType?: { id?: string; codeValue?: string } | null;
  customerGroup?: { id?: string; customerGroup?: string; code?: string } | null;
  category?: { id?: string; codeValue?: string } | null;
  LOB?: { id?: string; codeValue?: string } | null;
  salesPerson?: { id?: string; nameCode?: string } | null;
  accountManager?: { id?: string; nameCode?: string } | null;
  country?: { id?: string; nameCode?: string } | null;
  state?: { id?: string; nameCode?: string; stateCode?: string } | null;
  city?: { id?: string; name?: string } | null;
  postalCode?: { id?: string; code?: string } | null;
  contacts?: CustomerContactItem[];
  gstDetail?: CustomerGstDetailItem[];
  customerAddress?: CustomerAddressItem[];
  documents?: Record<string, unknown>[];
  attachments?: Record<string, unknown>[];
}

export interface CustomerDetailResponse {
  status?: string;
  message?: string;
  data?: CustomerRecord | { data?: CustomerRecord };
}

export interface CustomerSaveResponse {
  status?: string;
  success?: boolean;
  message?: string;
  data?: CustomerRecord;
}

export interface CustomerDocumentTypeItem {
  id?: string;
  category?: string[];
}

export interface CustomerDocumentTypeResponse {
  status?: string;
  message?: string;
  data?: {
    data?: CustomerDocumentTypeItem[];
  };
}

@Injectable({
  providedIn: 'root'
})
export class CreditControlService {
  private readonly apiClient = inject(ApiClientService);

  readonly customerDropdownEndpoints: CustomerDropdownEndpoints = {
    quickCode: QUICK_CODE_ENDPOINTS.GET_ALL,
    customerGroup: CUSTOMER_GROUP_ENDPOINTS.GET_ALL,
    user: USER_ENDPOINTS.GET_ALL,
    country: COUNTRY_ENDPOINTS.GET_ALL,
    state: STATE_ENDPOINTS.GET_ALL,
    city: CITY_ENDPOINTS.GET_ALL,
    postalCode: POSTALCODE_ENDPOINTS.GET_ALL
  };

  getCustomer(payload: any): Observable<any> {
    return this.apiClient.post(CUSTOMER_ENDPOINTS.GET_ALL, payload);
  }

  deleteCustomer(ids: string[]): Observable<any> {
    return this.apiClient.delete(CUSTOMER_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  detailCustomer(id: string, payload: any): Observable<any> {
    return this.apiClient.post(CUSTOMER_ENDPOINTS.GET_DETAIL + `/${id}`, payload);
  }

  getCustomerDetail(id: string, payload?: Record<string, unknown>): Observable<CustomerDetailResponse> {
    const requestPayload = payload ?? {
      include: {
        postalCode: { select: { id: true, code: true } },
        state: { select: { id: true, nameCode: true, stateCode: true } },
        city: { select: { id: true, name: true } },
        accountManager: { select: { id: true, nameCode: true } },
        salesPerson: { select: { id: true, nameCode: true } },
        LOB: { select: { id: true, codeValue: true } },
        customerGroup: { select: { id: true, customerGroup: true, code: true } },
        companyType: { select: { id: true, codeValue: true } },
        category: { select: { id: true, codeValue: true } },
        country: { select: { id: true, nameCode: true } },
        documents: true,
        contacts: true,
        gstDetail: {
          include: { state: { select: { id: true, nameCode: true, stateCode: true } } }
        },
        customerAddress: {
          include: {
            state: { select: { id: true, nameCode: true } },
            addressType: { select: { id: true, codeValue: true } },
            country: { select: { id: true, nameCode: true } },
            city: { select: { id: true, name: true } },
            postalCode: { select: { id: true, code: true } }
          }
        }
      }
    };
    return this.apiClient.post<CustomerDetailResponse>(`${CUSTOMER_ENDPOINTS.GET_DETAIL}/${id}`, requestPayload);
  }

  addCustomer(payload: FormData): Observable<CustomerSaveResponse> {
    return this.apiClient.post<CustomerSaveResponse>(CUSTOMER_ENDPOINTS.ADD, payload);
  }

  updateCustomer(id: string, payload: FormData): Observable<CustomerSaveResponse> {
    return this.apiClient.put<CustomerSaveResponse>(`${CUSTOMER_ENDPOINTS.UPDATE}/${id}`, payload);
  }

  getCustomerDocumentTypes(): Observable<CustomerDocumentTypeResponse> {
    return this.apiClient.post<CustomerDocumentTypeResponse>(
      DOCUMENT_TYPE_ENDPOINTS.GET_ALL,
      {
        sortBy: 'createdAt',
        sortOrder: 'asc',
        filters: { documentType: { codeValue: { equals: 'Customer' } } },
        select: { id: true, category: true }
      }
    );
  }

  // customer contract 
  getContract(payload: any): Observable<any> {
    return this.apiClient.post(CUSTOMER_CONTRACT_ENDPOINTS.GET_ALL, payload);
  }

  deleteContract(ids: string[]): Observable<any> {
    return this.apiClient.delete(CUSTOMER_CONTRACT_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // Payment terms
  getPaymentTerms(payload: any): Observable<{ status: string; data: any }> {
    return this.apiClient.post(PAYMENT_TERMS_ENDPOINTS.GET_ALL, payload);
  }

  deletePaymentTerms(ids: string[]): Observable<any> {
    return this.apiClient.delete(PAYMENT_TERMS_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // billing party
  getBillingParty(payload: any): Observable<any> {
    return this.apiClient.post(BILLING_PARTY_ENDPOINTS.GET_ALL, payload);
  }

  deleteBillingParty(ids: string[]): Observable<any> {
    return this.apiClient.delete(BILLING_PARTY_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  //  customer group
  getCustomerGroup(payload: any): Observable<any> {
    return this.apiClient.post(CUSTOMER_GROUP_ENDPOINTS.GET_ALL, payload);
  }

  deleteCustomerGroup(ids: string[]): Observable<any> {
    return this.apiClient.delete(CUSTOMER_GROUP_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // cusghu map
  getCusGHUMap(payload: any): Observable<any> {
    return this.apiClient.post(CUS_GHU_MAP_ENDPOINTS.GET_ALL, payload);
  }

  deleteCusGHUMap(ids: string[]): Observable<any> {
    return this.apiClient.delete(CUS_GHU_MAP_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }
}
