import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { COMPANY_ENDPOINTS, COMPONENT_ENDPOINTS, ROLE_COMPONENT_ENDPOINTS, ROLE_ENDPOINTS, USER_ENDPOINTS, USER_ROLE_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class OrgService {
  constructor(private http: HttpClient) { }

  // user api 
  getUser(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${USER_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteUser(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${USER_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // role api 
  getRole(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${ROLE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteRole(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${ROLE_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // company api 
  getCompany(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${COMPANY_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteCompany(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${COMPANY_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // userRole api 
  getUserRole(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${USER_ROLE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteUserRole(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${USER_ROLE_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // role component api 
  getRoleComponent(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${ROLE_COMPONENT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteRoleComponent(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${ROLE_COMPONENT_ENDPOINTS['DELETE']}/${id}`
    );
  }

  // component api 
  getComponent(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${COMPONENT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteComponent(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${COMPONENT_ENDPOINTS['DELETE']}/${id}`
    );
  }

}
