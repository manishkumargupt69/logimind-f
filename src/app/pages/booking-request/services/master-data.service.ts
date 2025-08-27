import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { 
  CUSTOMER_ENDPOINTS, 
  CUSTOMER_CONTRACT_ENDPOINTS,
  CONSIGNOR_CONSIGNEE_ENDPOINTS,
  GHU_ENDPOINTS,
  ARTICLE_ENDPOINTS,
  PACKING_MATERIAL_ENDPOINTS,
  SERVICE_NETWORK_ENDPOINTS
} from '../../../apiEndPoint';

export interface Customer {
  id: string;
  code: string;
  name: string;
  mobile: string;
  email: string;
  address: string;
}

export interface CustomerContract {
  id: string;
  contractNumber: string;
  customerId: string;
  startDate: string;
  endDate: string;
}

export interface ConsignorConsignee {
  id: string;
  name: string;
  mobile: string;
  email: string;
  address: string;
}

export interface GHU {
  id: string;
  code: string;
  name: string;
  description: string;
}

export interface Article {
  id: string;
  code: string;
  name: string;
  description: string;
}

export interface PackingMaterial {
  id: string;
  code: string;
  name: string;
  description: string;
}

export interface ServiceNetwork {
  id: string;
  code: string;
  name: string;
  description: string;
}

@Injectable({
  providedIn: 'root'
})
export class MasterDataService {
  private baseUrl = 'https://your-api-domain.com/api/v1'; // Replace with actual base URL

  constructor(private http: HttpClient) { }

  // Customer related APIs
  getCustomers(searchParams?: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/${CUSTOMER_ENDPOINTS.GET_ALL}`, searchParams || {});
  }

  getCustomerById(id: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/${CUSTOMER_ENDPOINTS.GET_DETAIL}/${id}`);
  }

  // Customer Contract APIs
  getCustomerContracts(customerId: string): Observable<any> {
    const searchParams = { customerId };
    return this.http.post(`${this.baseUrl}/${CUSTOMER_CONTRACT_ENDPOINTS.GET_ALL}`, searchParams);
  }

  // Consignor/Consignee APIs
  getConsignorConsignees(searchParams?: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/${CONSIGNOR_CONSIGNEE_ENDPOINTS.GET_ALL}`, searchParams || {});
  }

  // GHU APIs
  getGHUs(searchParams?: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/${GHU_ENDPOINTS.GET_ALL}`, searchParams || {});
  }

  // Article APIs
  getArticles(searchParams?: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/${ARTICLE_ENDPOINTS.GET_ALL}`, searchParams || {});
  }

  // Packing Material APIs
  getPackingMaterials(searchParams?: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/${PACKING_MATERIAL_ENDPOINTS.GET_ALL}`, searchParams || {});
  }

  // Service Network APIs
  getServiceNetworks(searchParams?: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/${SERVICE_NETWORK_ENDPOINTS.GET_ALL}`, searchParams || {});
  }
}
