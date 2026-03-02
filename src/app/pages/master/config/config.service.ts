import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { ACTIVITY_MASTER_ENDPOINTS, ROLE_BASED_DATA_SECURITY_ENDPOINTS, CARRIER_ENDPOINTS, FACE_LOG_ENDPOINTS, CHANGE_AUDIT_LOG, CHARGE_HIERARCHY_ENDPOINTS, CONSIGNOR_CONSIGNEE_ENDPOINTS, EMPLOYEE_ENDPOINTS, FINANCIAL_YEAR, JOB_ENDPOINTS, LANGUAGE_ENDPOINTS, MATERIAL_ENDPOINTS, NOTIFICATION_ENDPOINTS, PROCESS_LEVEL_ENDPOINTS, SCHEDULE_ENDPOINTS, SERVICE_ENDPOINTS, SERVICE_JOB_MAPPING_ENDPOINTS, STATIONARY_ENDPOINTS, SYSTEM_LEVEL_ENDPOINTS, ODA_ENDPOINTS, TRANSPORT_ROUTE_ENDPOINTS, TRANSACTION_ENDPOINTS } from '@/apiEndPoint';


@Injectable({
  providedIn: 'root'
})
export class ConfigService {
  constructor(private http: HttpClient) { }

  getLanguage(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${LANGUAGE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteLanguage(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrl}${LANGUAGE_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }

  updateLanguage(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${LANGUAGE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addLanguage(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${LANGUAGE_ENDPOINTS['ADD']}`, data
    );
  }

  // financial year api
  getFinancialYear(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${FINANCIAL_YEAR['GET_ALL']}`, payload);
  }

  deleteFinancialYear(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${FINANCIAL_YEAR['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateFinancialYear(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${FINANCIAL_YEAR['UPDATE']}/${id}`, data
    );
  }

  addFinancialYear(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${FINANCIAL_YEAR['ADD']}`, data
    );
  }

  getOda(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${ODA_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteOda(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${ODA_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  // system level api
  getSystemLevel(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SYSTEM_LEVEL_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteSystemLevel(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${SYSTEM_LEVEL_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateSystemLevel(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${SYSTEM_LEVEL_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addSystemLevel(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${SYSTEM_LEVEL_ENDPOINTS['ADD']}`, data
    );
  }

  // Role based data security
  getRoleBasedDataSecurity(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${ROLE_BASED_DATA_SECURITY_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteRoleBasedDataSecurity(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${ROLE_BASED_DATA_SECURITY_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  // process level api
  getProcessLevel(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${PROCESS_LEVEL_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteProcessLevel(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${PROCESS_LEVEL_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateProcessLevel(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${PROCESS_LEVEL_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addProcessLevel(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${PROCESS_LEVEL_ENDPOINTS['ADD']}`, data
    );
  }

  // Activity api
  getActivity(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${ACTIVITY_MASTER_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteActivity(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${ACTIVITY_MASTER_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateActivity(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${ACTIVITY_MASTER_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addActivity(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${ACTIVITY_MASTER_ENDPOINTS['ADD']}`, data
    );
  }

  // job api
  getJob(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${JOB_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteJob(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${JOB_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateJob(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${JOB_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addJob(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${JOB_ENDPOINTS['ADD']}`, data
    );
  }

  //  Change Audit Log
  getChangeAuditLog(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${CHANGE_AUDIT_LOG['GET_ALL']}`, payload);
  }

  //  Notification
  getNotification(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${NOTIFICATION_ENDPOINTS['GET_ALL']}`, payload);
  }
  retryNotifications(payload: { ids: string[] }): Observable<any> {
    return this.http.post(`${environment.baseUrl}${NOTIFICATION_ENDPOINTS['RETRY']}`, payload);
  }
  deleteNotifications(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${NOTIFICATION_ENDPOINTS.DELETE}`,
      {
        body: { ids }
      }
    );
  }


  // Consignor-Consignee
  getConsignorConsignee(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${CONSIGNOR_CONSIGNEE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteConsignorConsignee(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${CONSIGNOR_CONSIGNEE_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateConsignorConsignee(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${CONSIGNOR_CONSIGNEE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addConsignorConsignee(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${CONSIGNOR_CONSIGNEE_ENDPOINTS['ADD']}`, data
    );
  }

  //  material 
  getMaterials(payload: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${MATERIAL_ENDPOINTS['GET_ALL']}`, payload
    );
  }

  addMaterial(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${MATERIAL_ENDPOINTS['ADD']}`, data
    );
  }

  updateMaterial(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${MATERIAL_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  deleteMaterials(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${MATERIAL_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  getTransportRoutes(payload: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${TRANSPORT_ROUTE_ENDPOINTS['GET_ALL']}`, payload
    );
  }

  addTransportRoute(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${TRANSPORT_ROUTE_ENDPOINTS['ADD']}`, data
    );
  }

  updateTransportRoute(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${TRANSPORT_ROUTE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  deleteTransportRoutes(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${TRANSPORT_ROUTE_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  getTransportRouteDetail(id: string): Observable<{ status: string; data: any }> {
    return this.http.get<{ status: string; data: any }>(
      `${environment.baseUrl}${TRANSPORT_ROUTE_ENDPOINTS['GET_DETAIL']}/${id}`
    );
  }
  // STATIONARY

  getStationaries(payload: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${STATIONARY_ENDPOINTS['GET_ALL']}`, payload
    );
  }

  addStationary(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${STATIONARY_ENDPOINTS['ADD']}`, data
    );
  }

  updateStationary(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${STATIONARY_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  deleteStationaries(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${STATIONARY_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  // service 
  // Inside config.service.ts

  getService(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SERVICE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteService(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${SERVICE_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateService(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${SERVICE_ENDPOINTS['UPDATE']}/${id}`,
      data
    );
  }

  addService(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${SERVICE_ENDPOINTS['ADD']}`,
      data
    );
  }
  // servicejobmappping 
  getServiceJobMapping(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SERVICE_JOB_MAPPING_ENDPOINTS.GET_ALL}`, payload);
  }

  deleteServiceJobMapping(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${SERVICE_JOB_MAPPING_ENDPOINTS.DELETE}`,
      {
        body: { ids }
      }
    );
  }

  updateServiceJobMapping(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${SERVICE_JOB_MAPPING_ENDPOINTS.UPDATE}/${id}`,
      data
    );
  }

  addServiceJobMapping(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${SERVICE_JOB_MAPPING_ENDPOINTS.ADD}`,
      data
    );
  }

  getEmployee(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${EMPLOYEE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteEmployee(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${EMPLOYEE_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateEmployee(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${EMPLOYEE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addEmployee(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${EMPLOYEE_ENDPOINTS['ADD']}`, data
    );
  }

  //  Carrier API
  getCarrier(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${CARRIER_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteCarrier(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrl}${CARRIER_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }

  updateCarrier(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${CARRIER_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addCarrier(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${CARRIER_ENDPOINTS['ADD']}`, data
    );
  }

  // Schedule API
  getSchedule(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SCHEDULE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteSchedule(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrl}${SCHEDULE_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }

  updateSchedule(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${SCHEDULE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addSchedule(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${SCHEDULE_ENDPOINTS['ADD']}`, data
    );
  }

  // add hierarchy
  addHierarchy(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${CHARGE_HIERARCHY_ENDPOINTS['ADD']}`, data
    );
  }

  getHierarchy(): Observable<any> {
    return this.http.get(`${environment.baseUrl}${CHARGE_HIERARCHY_ENDPOINTS['GET_ALL']}`);
  }

  // transaction api
  getTransaction(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${TRANSACTION_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteTransaction(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrl}${TRANSACTION_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }

  updateTransaction(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${TRANSACTION_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addTransaction(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${TRANSACTION_ENDPOINTS['ADD']}`, data
    );
  }

  // face loh 
  getFaceLog(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${FACE_LOG_ENDPOINTS['GET_ALL']}`, payload);
  }

  getFaceLogDetail(id: string): Observable<any> {
    return this.http.post( `${environment.baseUrl}${FACE_LOG_ENDPOINTS['GET_DETAIL']}/${id}`, {});
  }
}