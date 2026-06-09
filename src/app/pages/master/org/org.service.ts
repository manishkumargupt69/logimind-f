import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import {
  COMPANY_ENDPOINTS, COMPONENT_ENDPOINTS, DEFAULT_COMPONENT_ENDPOINTS, ROLE_COMPONENT_ENDPOINTS, ROLE_ENDPOINTS, USER_ENDPOINTS, INSTRUCTION_ENDPOINTS, ITEM_GROUP_ENDPOINTS, ITEM_SUB_GROUP_ENDPOINTS,
  DEPARTMENT_ENDPOINTS, WORK_ENGINE_ENDPOINTS, TRIP_ENDPOINTS, GET_TABLE_SETTINGS,
  CHANGE_LOG_CONFIG_ENDPOINTS,
  TRIPSHEET_ENDPOINTS,
  LOGIN_ENDPOINTS,
  EMPTY_TRIP_ENDPOINTS,
  TRIP_EXECUTION_ENDPOINTS
} from '@/apiEndPoint';
import { ApiClientService } from '@/core/api/api-client.service';

@Injectable({
  providedIn: 'root'
})
export class OrgService {
  constructor(
    private http: HttpClient,
    private apiClient: ApiClientService
  ) { }

  // TableSetting api
  getTableSettings(payload?: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${GET_TABLE_SETTINGS['GET_ALL']}`, payload || {});
  }

  // Get Effective Table Settings
  getEffectiveTableSettings(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${GET_TABLE_SETTINGS['GET_DETAIL']}`, payload);
  }

  // user api 
  getUser(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${USER_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteUser(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${USER_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }

  updateUser(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${USER_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  updateUserStatus(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${USER_ENDPOINTS['UPDATE_STATUS']}/${id}`, data
    );
  }

  addUser(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${USER_ENDPOINTS['ADD']}`, data
    );
  }

  detailUser(id: string, payload: any): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${USER_ENDPOINTS['GET_DETAIL']}/${id}`, payload
    );
  }

  adminResetUserPassword(payload: { id: string; newPassword: string; iv: string }): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${LOGIN_ENDPOINTS['ADMIN_CHANGE_PASSWORD']}`, payload);
  }

  // role api 
  getRole(payload?: any, headers?: HttpHeaders): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ROLE_ENDPOINTS['GET_ALL']}`, payload, { headers });
  }
  getRoleComponentMap(id: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ROLE_ENDPOINTS['GET_ROLE_COMPONENT_MAP']}/${id}`, {});
  }
  saveRoleComponentMap(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ROLE_ENDPOINTS['SAVE_ROLE_COMPONENT_MAP']}`, payload);
  }
  deleteRole(id: string[]): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ROLE_ENDPOINTS['DELETE']}/${id}`
    );
  }
  getRoleWithCompany(payload: any, headers?: HttpHeaders): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ROLE_ENDPOINTS['GET_ALL']}`, payload, { headers });
  }
  updateRole(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ROLE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addRole(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ROLE_ENDPOINTS['ADD']}`, data
    );
  }

  // company api 
  getCompany(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${COMPANY_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteCompany(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${COMPANY_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateCompany(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${COMPANY_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addCompany(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${COMPANY_ENDPOINTS['ADD']}`, data
    );
  }

  // role component api 
  getRoleComponent(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ROLE_COMPONENT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteRoleComponent(id: string[]): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ROLE_COMPONENT_ENDPOINTS['DELETE']}/${id}`
    );
  }

  updateRoleComponent(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ROLE_COMPONENT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addRoleComponent(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ROLE_COMPONENT_ENDPOINTS['ADD']}`, data
    );
  }

  // component api 
  getComponent(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${COMPONENT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteComponent(id: string[]): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrls.api}${COMPONENT_ENDPOINTS['DELETE']}/${id}`
    );
  }

  updateComponent(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${COMPONENT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addComponent(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${COMPONENT_ENDPOINTS['ADD']}`, data
    );
  }

  //  default component 
  getDefaultComponent(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${DEFAULT_COMPONENT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteDefaultComponent(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${DEFAULT_COMPONENT_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateDefaultComponent(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${DEFAULT_COMPONENT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addDefaultComponent(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${DEFAULT_COMPONENT_ENDPOINTS['ADD']}`, data
    );
  }

  //  instruction 
  getInstruction(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${INSTRUCTION_ENDPOINTS.GET_ALL}`, payload);
  }

  deleteInstruction(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${INSTRUCTION_ENDPOINTS.DELETE}`,
      { body: { ids } }
    );
  }
  // itemgroup
  getItemGroup(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ITEM_GROUP_ENDPOINTS.GET_ALL}`, payload);
  }

  addItemGroup(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ITEM_GROUP_ENDPOINTS.ADD}`,
      data
    );
  }

  updateItemGroup(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ITEM_GROUP_ENDPOINTS.UPDATE}/${id}`,
      data
    );
  }

  detailItemGroup(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}itemGroup/details-itemGroup/${id}`, payload);
  }

  deleteItemGroup(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${ITEM_GROUP_ENDPOINTS.DELETE}`,
      { body: { ids } }
    );
  }
  // item sub group
  getItemSubGroup(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ITEM_SUB_GROUP_ENDPOINTS.GET_ALL}`, payload);
  }

  addItemSubGroup(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ITEM_SUB_GROUP_ENDPOINTS.ADD}`,
      data
    );
  }

  updateItemSubGroup(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${ITEM_SUB_GROUP_ENDPOINTS.UPDATE}/${id}`,
      data
    );
  }

  detailItemSubGroup(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${ITEM_SUB_GROUP_ENDPOINTS.GET_DETAIL}/${id}`, payload);
  }

  deleteItemSubGroup(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${ITEM_SUB_GROUP_ENDPOINTS.DELETE}`,
      { body: { ids } }
    );
  }

  // department
  getDepartment(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${DEPARTMENT_ENDPOINTS.GET_ALL}`, payload);
  }

  // Delete departments by array of ids
  deleteDepartment(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${DEPARTMENT_ENDPOINTS.DELETE}`,
      { body: { ids } }
    );
  }
  // WorkEngine service methods

  // Get WorkEngine list
  getWorkEngine(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${WORK_ENGINE_ENDPOINTS.GET_ALL}`, payload);
  }

  // Delete WorkEngines by array of ids 
  deleteWorkEngine(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${WORK_ENGINE_ENDPOINTS.DELETE}`,
      { body: { ids } }
    );
  }
  // trip
  // Get Trip list
  getTrip(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${TRIP_ENDPOINTS.GET_ALL}`, payload);
  }

  // Delete Trips by array of ids
  deleteTrip(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${TRIP_ENDPOINTS.DELETE}`,
      { body: { ids } }
    );
  }

  addEmptyTrip(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${EMPTY_TRIP_ENDPOINTS['ADD']}`, data
    );
  }
  updateEmptyTrip(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${EMPTY_TRIP_ENDPOINTS['UPDATE_EMPTY_TRIP']}/${id}`, data
    );
  }
  getEmptyTrip(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${TRIP_ENDPOINTS['GET_ALL']}`, payload);
  }
  detailTrip(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${TRIP_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  cancelTrip(id: string, payload: { reason: string }): Observable<any> {
    return this.http.put(`${environment.baseUrls.api}${TRIP_ENDPOINTS['CANCEL_TRIP']}/${id}`, payload);
  }

  startTrip(id: string, payload: { startDate: string; remark?: string }): Observable<any> {
    return this.http.put(`${environment.baseUrls.api}${TRIP_ENDPOINTS['START_TRIP']}/${id}`, payload);
  }

  endTrip(id: string, payload: { endDate: string; remark?: string }): Observable<any> {
    return this.http.put(`${environment.baseUrls.api}${TRIP_ENDPOINTS['END_TRIP']}/${id}`, payload);
  }

  cancelEmptyTrip(id: string, payload: any): Observable<any> {
    return this.http.put(`${environment.baseUrls.api}${TRIP_ENDPOINTS['CANCEL_TRIP']}/${id}`, payload);
  }

  // changelog congif api 
  getConfig(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${CHANGE_LOG_CONFIG_ENDPOINTS['GET_ALL']}`, payload);
  }

  addConfig(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${CHANGE_LOG_CONFIG_ENDPOINTS['ADD']}`, data
    );
  }

  release(id: any): Observable<any> {
    const endpoint = `${environment.baseUrls.api}${TRIPSHEET_ENDPOINTS.RELEASE_TRIP}/${id}`;
    return this.http.put(endpoint, {});
  }

  allocateResources(payload: any): Observable<any> {
    const endpoint = `${environment.baseUrls.api}${TRIPSHEET_ENDPOINTS.ALLOCATE_TRIP}/${payload.tripId}`;
    return this.http.put(endpoint, payload);
  }

  biddingProcess(payload: any): Observable<any> {
    const endpoint = `${environment.baseUrls.api}${TRIPSHEET_ENDPOINTS.BIDDING_VEHICLE}`;
    return this.http.post(endpoint, payload);
  }

  // Trip sheet api
  getTripsheet(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${TRIPSHEET_ENDPOINTS.GET_ALL}`, payload);
  }

  deleteTripsheet(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrls.api}${TRIPSHEET_ENDPOINTS.DELETE}`,
      { body: { ids } }
    );
  }

  updateTripsheet(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrls.api}${TRIPSHEET_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addTripsheet(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${TRIPSHEET_ENDPOINTS['ADD']}`, data
    );
  }

  detailTripsheet(id: string, payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrls.api}${TRIPSHEET_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
  }

  // trip event add
  addTripEvent(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrls.api}${TRIP_ENDPOINTS['ADD_EVENT']}`, data
    );
  }

  saveTripExecution(data: any): Observable<any> {
    return this.apiClient.post(TRIP_EXECUTION_ENDPOINTS.ADD, data);
  }

  updateTripExecution(routeSegmentId: string, data: any): Observable<any> {
    return this.apiClient.put(`${TRIP_EXECUTION_ENDPOINTS.UPDATE}/${routeSegmentId}`, data);
  }

}

