import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { EXTERNAL_JOB_SHEET_ENDPOINTS, TRIPSHEET_ENDPOINTS } from '@/apiEndPoint';
import type { ExternalJobSheetPayload } from './external-js.interfaces';

@Injectable({ providedIn: 'root' })
export class ExternalJobSheetService {
  private apiClient = inject(ApiClientService);

  getAll(payload: any): Observable<any> {
    return this.apiClient.post<any>(EXTERNAL_JOB_SHEET_ENDPOINTS.GET_ALL, payload);
  }

  getDetail(id: string): Observable<any> {
    const payload = {
      include: {
        status: { select: { codeValue: true } },
        type: { select: { codeValue: true, id: true } },
        vehicle: { select: { id: true, vehicleNumber: true, model: { select: { modelName: true } } } },
        workshopVendor: { select: { id: true, nameCode: true } },
        supervisor: { select: { id: true, nameCode: true, name: true } },
        driverComplaints: { orderBy: { lineNo: 'asc' } },
        workItems: { orderBy: { lineNo: 'asc' } },
        materialUsed: { orderBy: { lineNo: 'asc' } },
        attachments: true,
      }
    };
    return this.apiClient.post<any>(`${EXTERNAL_JOB_SHEET_ENDPOINTS.GET_DETAIL}/${id}`, payload);
  }

  add(payload: ExternalJobSheetPayload): Observable<any> {
    return this.apiClient.post<any>(EXTERNAL_JOB_SHEET_ENDPOINTS.ADD, payload);
  }

  update(id: string, payload: Partial<ExternalJobSheetPayload>): Observable<any> {
    return this.apiClient.put<any>(`${EXTERNAL_JOB_SHEET_ENDPOINTS.UPDATE}/${id}`, payload);
  }

  delete(id: string): Observable<any> {
    return this.apiClient.delete<any>(`${EXTERNAL_JOB_SHEET_ENDPOINTS.DELETE}/${id}`);
  }

  getLastTripSheetForVehicle(vehicleNumber: string): Observable<any> {
    const payload: any = {
      page: 1, limit: 1, sortBy: 'toDate', sortOrder: 'desc',
      filters: { vehicle: { vehicleNumber: vehicleNumber } },
      select: {
        tripSheetNumber: true,
        status: { select: { codeValue: true } },
        driver: { select: { nameCode: true, id: true, licenseNumber: true, licenseValidTill: true } }
      }
    };
    return this.apiClient.post<any>(TRIPSHEET_ENDPOINTS.GET_ALL, payload);
  }
}
