import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import {
  JOB_SHEET_MANAGMENT_ENDPOINTS,
  VEHICLE_ENDPOINTS,
  DRIVER_MASTER_ENDPOINTS,
  VEHICLE_TYPE_ENDPOINTS,
  MASTER_PREVENTIVE,
  QUICK_CODE_ENDPOINTS,
  VENDOR_ENDPOINTS,
  EMPLOYEE_ENDPOINTS,
  LOCATION_ENDPOINTS
} from '@/apiEndPoint';
import { environment } from 'src/environment/environment';
import type { JobSheetPayload, JobSheetStep1LookupConfig } from './job-sheet-form/job-sheet.interfaces';

@Injectable({ providedIn: 'root' })
export class JobSheetFormService {
  private apiClient = inject(ApiClientService);

  getStep1LookupConfig(): JobSheetStep1LookupConfig {
    return {
      vehicle: {
        endpoint: `${environment.baseUrls.api}${VEHICLE_ENDPOINTS.GET_ALL}`,
        payload: {
          sortBy: 'vehicleNumber',
          sortOrder: 'asc',
          include: {
            vehicleType: { select: { id: true, vehicleType: true } },
            drivers: { select: { id: true, nameCode: true } }
          }
        },
        optionLabel: 'vehicleNumber',
        optionValue: 'id',
        labelField: 'vehicleNumber',
        placeholder: 'Search vehicle...'
      },
      jobSheetType: {
        endpoint: `${environment.baseUrls.api}${QUICK_CODE_ENDPOINTS.GET_ALL}`,
        payload: {
          sortBy: 'codeValue',
          sortOrder: 'asc',
          filters: { codeType: 'jobSheetType' }
        },
        optionLabel: 'codeValue',
        optionValue: 'codeValue',
        labelField: 'codeValue',
        placeholder: 'Select Job Sheet Type'
      },
      workshop: {
        endpoint: `${environment.baseUrls.api}${VENDOR_ENDPOINTS.GET_ALL}`,
        payload: {
          sortBy: 'vendorName',
          sortOrder: 'asc'
        },
        optionLabel: 'vendorName',
        optionValue: 'id',
        labelField: 'vendorName',
        placeholder: 'Select Workshop'
      },
      supervisor: {
        endpoint: `${environment.baseUrls.api}${EMPLOYEE_ENDPOINTS.GET_ALL}`,
        payload: {
          sortBy: 'nameCode',
          sortOrder: 'asc',
          filters: { designation: { codeValue: 'MaintainanceSuperviser' } }
        },
        optionLabel: 'nameCode',
        optionValue: 'id',
        labelField: 'nameCode',
        placeholder: 'Search supervisor...'
      }
    };
  }

  // ── Job Sheet CRUD ─────────────────────────────────────────────────────────

  getJobSheet(payload: any): Observable<any> {
    return this.apiClient.post<any>(JOB_SHEET_MANAGMENT_ENDPOINTS.GET_ALL, payload);
  }

  getJobSheetDetail(id: string): Observable<any> {
    return this.apiClient.post<any>(`${JOB_SHEET_MANAGMENT_ENDPOINTS.GET_DETAIL}/${id}`, {});
  }

  addJobSheet(payload: Partial<JobSheetPayload>): Observable<any> {
    return this.apiClient.post<any>(JOB_SHEET_MANAGMENT_ENDPOINTS.ADD, payload);
  }

  updateJobSheet(id: string, payload: Partial<JobSheetPayload>): Observable<any> {
    return this.apiClient.put<any>(`${JOB_SHEET_MANAGMENT_ENDPOINTS.UPDATE}/${id}`, payload);
  }

  deleteJobSheet(ids: string[]): Observable<any> {
    return this.apiClient.delete<any>(JOB_SHEET_MANAGMENT_ENDPOINTS.DELETE, 'api', { body: { ids } });
  }

  saveDraft(payload: Partial<JobSheetPayload>): Observable<any> {
    return this.apiClient.post<any>(JOB_SHEET_MANAGMENT_ENDPOINTS.UPDATE, payload);
  }

  // ── Vehicle Lookups ────────────────────────────────────────────────────────

  searchVehicles(search: string = ''): Observable<any> {
    const payload: any = {
      page: 1,
      limit: 50,
      sortBy: 'vehicleNumber',
      sortOrder: 'asc',
      include: {
        vehicleType: { select: { id: true, vehicleType: true } },
        drivers: { select: { id: true, nameCode: true } }
      }
    };
    if (search) {
      payload.filters = { vehicleNumber: { contains: search } };
    }
    return this.apiClient.post<any>(VEHICLE_ENDPOINTS.GET_ALL, payload);
  }

  getVehicleDetail(vehicleId: string): Observable<any> {
    return this.apiClient.post<any>(`${VEHICLE_ENDPOINTS.GET_DETAIL}/${vehicleId}`, {
      include: {
        vehicleType: { select: { id: true, vehicleType: true } },
        drivers: { select: { id: true, nameCode: true } }
      }
    });
  }

  // ── Preventive Schedule ────────────────────────────────────────────────────

  getPreventiveScheduleByVehicleType(vehicleTypeId: string): Observable<any> {
    return this.apiClient.post<any>(MASTER_PREVENTIVE.GET_ALL, {
      page: 1,
      limit: 200,
      filters: { vehicleTypeId },
      include: {
        vehicleType: { select: { id: true, vehicleType: true } },
        details: {
          select: {
            id: true,
            jobGroupId: true,
            jobItemId: true,
            everyRunKm: true,
            periodDays: true,
            mandatory: true
          }
        }
      }
    });
  }

  // ── Last KM from previous Job Sheet ───────────────────────────────────────
  // Fetches the most recent closed job sheet for the vehicle to get last currentKm
  getLastJobSheetKm(vehicleId: string): Observable<any> {
    return this.apiClient.post<any>(JOB_SHEET_MANAGMENT_ENDPOINTS.GET_ALL, {
      page: 1,
      limit: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      filters: { vehicleId: { equals: vehicleId } }
    });
  }

  // ── Driver Lookup ──────────────────────────────────────────────────────────

  searchDrivers(search: string = ''): Observable<any> {
    const payload: any = { page: 1, limit: 100, sortBy: 'driverName', sortOrder: 'asc' };
    if (search) {
      payload.filters = { driverName: { contains: search } };
    }
    return this.apiClient.post<any>(DRIVER_MASTER_ENDPOINTS.GET_ALL, payload);
  }

  getDriverDetail(driverId: string): Observable<any> {
    return this.apiClient.post<any>(`${DRIVER_MASTER_ENDPOINTS.GET_DETAIL}/${driverId}`, {});
  }

  // ── Vehicle Types ──────────────────────────────────────────────────────────

  getVehicleTypes(): Observable<any> {
    return this.apiClient.post<any>(VEHICLE_TYPE_ENDPOINTS.GET_ALL, {
      page: 1, limit: 200, sortBy: 'vehicleType', sortOrder: 'asc'
    });
  }



  // ── Employee Designation Lookups ───────────────────────────────────────────
  searchEmployeesByDesignation(designationCode: string): Observable<any> {
    const payload: any = {
      page: 1,
      limit: 100,
      sortBy: 'nameCode',
      sortOrder: 'asc'
    };
    if (designationCode) {
      payload.filters = { designation: { codeValue: designationCode } };
    }
    return this.apiClient.post<any>(EMPLOYEE_ENDPOINTS.GET_ALL, payload);
  }

  // ── Job Sheet Types ────────────────────────────────────────────────────────
  getJobSheetTypes(): Observable<any> {
    return this.apiClient.post<any>(QUICK_CODE_ENDPOINTS.GET_ALL, {
      sortBy: 'codeValue',
      sortOrder: 'asc',
      filters: { codeType: 'jobSheetType' }
    });
  }

  // ── Workshop / Vendor Lookups ──────────────────────────────────────────────
  searchWorkshops(search: string = ''): Observable<any> {
    const payload: any = {
      page: 1,
      limit: 100,
      sortBy: 'vendorName',
      sortOrder: 'asc'
    };
    if (search) {
      payload.filters = { vendorName: { contains: search } };
    }
    return this.apiClient.post<any>(VENDOR_ENDPOINTS.GET_ALL, payload);
  }
}
