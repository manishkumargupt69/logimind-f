import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { ORM_FLEET_MAINTENANCE } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class FleetMaintenanceService {
  private apiClient = inject(ApiClientService);

  getOrmList(payload: any): Observable<any> {
    return this.apiClient.post<any>(ORM_FLEET_MAINTENANCE.GET_ALL, payload);
  }

  getOrmDetail(id: string, payload: any = {}): Observable<any> {
    return this.apiClient.post<any>(`${ORM_FLEET_MAINTENANCE.GET_DETAIL}/${id}`, payload);
  }

  addOrm(data: any): Observable<any> {
    return this.apiClient.post<any>(ORM_FLEET_MAINTENANCE.ADD, data);
  }

  updateOrm(id: string, data: any): Observable<any> {
    return this.apiClient.put<any>(`${ORM_FLEET_MAINTENANCE.UPDATE}/${id}`, data);
  }

  deleteOrm(ids: string[]): Observable<any> {
    return this.apiClient.delete<any>(ORM_FLEET_MAINTENANCE.DELETE, 'api', {
      body: { ids }
    });
  }
}
