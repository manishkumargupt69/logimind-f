import { MASTER_MAINTENANCE, MASTER_PREVENTIVE, MASTER_MECHANIC } from '@/apiEndPoint';
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';


@Injectable({
  providedIn: 'root'
})
export class FleetMaintenanceService {
  constructor(private http: HttpClient) { }

  // mechanic master
  getAllMechanic(payload: any = {}) {
    return this.http.post<any>(`${environment.baseUrls.api}${MASTER_MECHANIC.GET_ALL}`, payload);
  }
  getMechanicDetails(id: string) {
    return this.http.post<any>(`${environment.baseUrls.api}${MASTER_MECHANIC.GET_DETAIL}/${id}`, {});
  }
  addMechanic(data: any) {
    return this.http.post<any>(`${environment.baseUrls.api}${MASTER_MECHANIC.ADD}`, data);
  }
  updateMechanic(id: string, data: any) {
    return this.http.put<any>(`${environment.baseUrls.api}${MASTER_MECHANIC.UPDATE}/${id}`, data);
  }
  deleteMechanic(id: string) {
    return this.http.delete<any>(`${environment.baseUrls.api}${MASTER_MECHANIC.DELETE}/${id}`);
  }
  // maintenance work item
  getAllMaintenanceWorkItem(payload: any = {}) {
    return this.http.post<any>(`${environment.baseUrls.api}${MASTER_MAINTENANCE.GET_ALL}`, payload);
  }
  getMaintenanceWorkItemDetails(id: string) {
    return this.http.post<any>(`${environment.baseUrls.api}${MASTER_MAINTENANCE.GET_DETAIL}/${id}`, {});
  }
  addMaintenanceWorkItem(data: any) {
    return this.http.post<any>(`${environment.baseUrls.api}${MASTER_MAINTENANCE.ADD}`, data);
  }
  updateMaintenanceWorkItem(id: string, data: any) {
    return this.http.put<any>(`${environment.baseUrls.api}${MASTER_MAINTENANCE.UPDATE}/${id}`, data);
  }
  deleteMaintenanceWorkItem(id: string) {
    return this.http.delete<any>(`${environment.baseUrls.api}${MASTER_MAINTENANCE.DELETE}/${id}`);
  }
  // preventive task
  getAllPreventiveTask(payload: any = {}) {
    return this.http.post<any>(`${environment.baseUrls.api}${MASTER_PREVENTIVE.GET_ALL}`, payload);
  }
  getPreventiveTaskDetails(id: string) {
    return this.http.post<any>(`${environment.baseUrls.api}${MASTER_PREVENTIVE.GET_DETAIL}/${id}`, {});
  }
  addPreventiveTask(data: any) {
    return this.http.post<any>(`${environment.baseUrls.api}${MASTER_PREVENTIVE.ADD}`, data);
  }
  updatePreventiveTask(id: string, data: any) {
    return this.http.put<any>(`${environment.baseUrls.api}${MASTER_PREVENTIVE.UPDATE}/${id}`, data);
  }
  deletePreventiveTask(id: string) {
    return this.http.delete<any>(`${environment.baseUrls.api}${MASTER_PREVENTIVE.DELETE}/${id}`);
  }
  // preventive schedule
  getAllPreventiveSchedule(payload: any = {}) {
    return this.http.post<any>(`${environment.baseUrls.api}${MASTER_PREVENTIVE.GET_ALL}`, payload);
  }
  getPreventiveScheduleDetails(id: string) {
    return this.http.post<any>(`${environment.baseUrls.api}${MASTER_PREVENTIVE.GET_DETAIL}/${id}`, {});
  }
  addPreventiveSchedule(data: any) {
    return this.http.post<any>(`${environment.baseUrls.api}${MASTER_PREVENTIVE.ADD}`, data);
  }
  updatePreventiveSchedule(id: string, data: any) {
    return this.http.put<any>(`${environment.baseUrls.api}${MASTER_PREVENTIVE.UPDATE}/${id}`, data);
  }
  deletePreventiveSchedule(id: string) {
    return this.http.delete<any>(`${environment.baseUrls.api}${MASTER_PREVENTIVE.DELETE}/${id}`);
  }
}
