import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  CITY_ENDPOINTS,
  COMPANY_ENDPOINTS,
  DOCUMENT_TYPE_ENDPOINTS,
  LOCATION_ENDPOINTS,
  POSTALCODE_ENDPOINTS,
  PREFIX_ENDPOINTS,
  STATE_ENDPOINTS,
  USER_ENDPOINTS
} from '@/apiEndPoint';
import { HttpHeaders } from '@angular/common/http';

export interface CompanyGstDetailItem {
  id?: string;
  address1: string;
  address2?: string;
  stateId: string;
  gstNo?: string;
  state?: { id?: string; nameCode?: string; stateCode?: string } | null;
}

export interface CompanyRecord {
  id?: string;
  name: string;
  legalName: string;
  phone: string;
  countryId?: string | null;
  email: string;
  address1: string;
  address2?: string | null;
  stateId?: string | null;
  cityId?: string | null;
  postalCodeId?: string | null;
  panNo?: string | null;
  tanNo?: string | null;
  CIN?: string | null;
  country?: { id?: string; nameCode?: string } | null;
  state?: { id?: string; nameCode?: string; name?: string; stateCode?: string } | null;
  city?: { id?: string; name?: string } | null;
  postalCode?: { id?: string; code?: string } | null;
  gstDetail?: CompanyGstDetailItem[];
}

export interface CompanyFormPayload {
  id?: string;
  name: string;
  legalName: string;
  phone: string;
  countryId?: string;
  email: string;
  address1: string;
  address2?: string;
  stateId: string;
  cityId: string;
  postalCodeId: string;
  panNo?: string;
  tanNo?: string;
  CIN?: string;
  gstDetail?: CompanyGstDetailItem[];
}

export interface CompanyDetailResponse {
  status?: string;
  message?: string;
  data?: CompanyRecord | { data?: CompanyRecord };
}

export interface CompanySaveResponse {
  status?: string;
  success?: boolean;
  message?: string;
  data?: CompanyRecord;
}

export interface CompanyDropdownEndpoints {
  readonly state: string;
  readonly city: string;
  readonly postalCode: string;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private readonly apiClient = inject(ApiClientService);

  readonly companyDropdownEndpoints: CompanyDropdownEndpoints = {
    state: STATE_ENDPOINTS.GET_ALL,
    city: CITY_ENDPOINTS.GET_ALL,
    postalCode: POSTALCODE_ENDPOINTS.GET_ALL
  };

  // User Endpoints
  getUser(payload: any): Observable<any> {
    return this.apiClient.post(USER_ENDPOINTS.GET_ALL, payload);
  }

  deleteUser(ids: string[]): Observable<any> {
    return this.apiClient.delete(USER_ENDPOINTS.DELETE, 'api', { body: ids });
  }

  // Company Endpoints
  getCompany(payload: any): Observable<any> {
    return this.apiClient.post(COMPANY_ENDPOINTS.GET_ALL, payload);
  }

  getCompanyDetail(id: string, payload?: Record<string, unknown>): Observable<CompanyDetailResponse> {
    const requestPayload = payload ?? {
      include: {
        country: { select: { id: true, nameCode: true } },
        state: { select: { id: true, nameCode: true, stateCode: true } },
        city: { select: { id: true, name: true } },
        postalCode: { select: { id: true, code: true } },
        gstDetail: {
          include: {
            state: { select: { id: true, nameCode: true, stateCode: true } }
          }
        }
      }
    };
    return this.apiClient.post<CompanyDetailResponse>(`${COMPANY_ENDPOINTS.GET_DETAIL}/${id}`, requestPayload);
  }

  addCompany(payload: CompanyFormPayload): Observable<CompanySaveResponse> {
    return this.apiClient.post<CompanySaveResponse>(COMPANY_ENDPOINTS.ADD, payload);
  }

  updateCompany(id: string, payload: CompanyFormPayload): Observable<CompanySaveResponse> {
    return this.apiClient.put<CompanySaveResponse>(`${COMPANY_ENDPOINTS.UPDATE}/${id}`, payload);
  }

  deleteCompany(ids: string[]): Observable<any> {
    return this.apiClient.delete(COMPANY_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // doc type 
  getDocType(payload: any): Observable<any> {
    return this.apiClient.post(DOCUMENT_TYPE_ENDPOINTS.GET_ALL, payload);
  }

  deleteDocType(ids: string[]): Observable<any> {
    return this.apiClient.delete(DOCUMENT_TYPE_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  // location api
  getLocation(payload: any): Observable<any> {
    return this.apiClient.post(LOCATION_ENDPOINTS.GET_ALL, payload);
  }

  deleteLocation(ids: string[]): Observable<any> {
    return this.apiClient.delete(LOCATION_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  getLocationWithCompany(payload: any, headers?: HttpHeaders): Observable<any> {
    return this.apiClient.post(`${LOCATION_ENDPOINTS['GET_ALL']}`, payload, 'api', { headers });
  }

  // prefix master
  getPrefix(payload: any): Observable<any> {
    return this.apiClient.post(PREFIX_ENDPOINTS.GET_ALL, payload);
  }

  deletePrefix(ids: string[]): Observable<any> {
    return this.apiClient.delete(PREFIX_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }
}
