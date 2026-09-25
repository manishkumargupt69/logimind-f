import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { EXTERNAL_JOB_SHEET_ENDPOINTS, TRIPSHEET_ENDPOINTS, VEHICLE_ENDPOINTS } from '@/apiEndPoint';
import type { ExternalJobSheetPayload } from './external-js.interfaces';

@Injectable({ providedIn: 'root' })
export class ExternalJobSheetService {
  private apiClient = inject(ApiClientService);

  // ── Standard CRUD ─────────────────────────────────────────────────────────

  getAll(payload: any): Observable<any> {
    return this.apiClient.post<any>(EXTERNAL_JOB_SHEET_ENDPOINTS.GET_ALL, payload);
  }

  getDetail(id: string): Observable<any> {
    const payload = {
      include: {
        status: { select: { codeValue: true } },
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

  // ── Trip sheet (for driver info lookup when vehicle is selected) ───────────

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

  // ── PDF Parsing — POST http://localhost:5000/api/extract-jobsheet ─────────
  parsePdf(formData: FormData): Observable<any> {
    return this.apiClient.post<any>('externalJobSheet/parse-pdf', formData);
  }

  // ── Vehicle lookup by registration number ─────────────────────────────────

  searchVehicleByRegNo(registrationNo: string): Observable<any> {
    const payload = {
      page: 1, limit: 1,
      select: {
        id: true,
        vehicleNumber: true,
        totalTyres: true,
        make: { select: { nameCode: true } },
        model: { select: { modelName: true } }
      },
      filters: { vehicleNumber: registrationNo }
    };
    return this.apiClient.post<any>(VEHICLE_ENDPOINTS.GET_ALL, payload);
  }

  // ── Vendor lookup by name or GSTIN ───────────────────────────────────────
  searchVendor(vendorName: string): Observable<any> {
    const payload = {
      page: 1, limit: 1,
      select: {
        id: true,
        nameCode: true,
        address: true,
        phone: true,
        email: true,
        gstin: true,
        state: true
      },
      filters: {
        nameCode: { contains: vendorName }
      }
    };
    return this.apiClient.post<any>('vendor/search-vendor', payload);
  }

  // ── Service type lookup by string value ───────────────────────────────────

  searchServiceTypeByValue(serviceTypeValue: string): Observable<any> {
    const payload = {
      page: 1, limit: 1,
      select: { id: true, codeValue: true },
      filters: { codeType: 'JobSheetType', codeValue: { contains: serviceTypeValue } }
    };
    return this.apiClient.post<any>('quick/search-generalCode', payload);
  }
}
