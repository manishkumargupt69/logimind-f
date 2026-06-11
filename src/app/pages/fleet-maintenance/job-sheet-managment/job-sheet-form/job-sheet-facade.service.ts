import { Injectable, inject } from '@angular/core';
import { forkJoin, of, Observable } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { JobSheetFormService } from '../job-sheet-form.service';
import { formatToISODate } from './job-sheet-utils';

import type {
  DropdownOption,
  JobSheetPayload
} from './job-sheet.interfaces';

export type VehicleDropdowType = DropdownOption & {
  vehicleType?: string;
  vehicleNo?: string;
  vehicleModel?: string;
  vehicleOwnerId?: string;
  vehicleOwnerName?: string;
  initialKilometer?: number | null;
  driver?: any;
  vehicle?: any;
}

@Injectable({
  providedIn: 'root'
})
export class JobSheetFacadeService {
  private jobSheetService = inject(JobSheetFormService);

  loadLocalLocations(): DropdownOption[] {
    try {
      const loginInfoStr = localStorage.getItem('loginInfo');
      if (loginInfoStr) {
        const loginInfo = JSON.parse(loginInfoStr);
        const userCompany = loginInfo?.userData?.userCompany || [];
        const options: DropdownOption[] = [];

        userCompany.forEach((companyItem: any) => {
          const companyName = companyItem.company?.name || '';
          const userBranches = companyItem.userBranch || [];
          userBranches.forEach((ub: any) => {
            const branch = ub.branch || {};
            const branchName = branch.nameCode || branch.name || branch.branchCode || `Branch ${ub.branchId}`;
            const label = companyName ? `${branchName} (${companyName})` : branchName;
            options.push({
              label: label,
              value: ub.branchId
            });
          });
        });

        const seen = new Set();
        return options.filter(opt => {
          if (seen.has(opt.value)) {
            return false;
          }
          seen.add(opt.value);
          return true;
        });
      }
    } catch (e) {
      console.error('Error loading locations from loginInfo localStorage:', e);
    }
    return [];
  }

  loadAllLookups(): Observable<{
    locations: DropdownOption[];
    jobSheetTypes: DropdownOption[];
    vehicles: VehicleDropdowType[];
    supervisors: DropdownOption[];
    tyreSupervisors: DropdownOption[];
    jobGroups: DropdownOption[];
  }> {
    const locations = this.loadLocalLocations();

    const jobSheetTypes$ = this.jobSheetService.getJobSheetTypes().pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          label: item.codeValue,
          value: item.id,
          typeCode: item.codeValue
        }));
      }),
      catchError(() => of([]))
    );

    const vehicles$ = this.jobSheetService.searchTripSheets().pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          ...item,
          label: item?.vehicle?.vehicleNumber || 'Unknown Vehicle',
          value: item?.vehicle?.id,
        }));
      }),
      catchError(() => of([]))
    );

    const supervisors$ = this.jobSheetService.searchEmployeesByDesignation('MaintainanceSuperviser').pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          label: item.nameCode || item.name || 'Unknown',
          value: item.id
        }));
      }),
      catchError(() => of([]))
    );

    const tyreSupervisors$ = this.jobSheetService.searchEmployeesByDesignation('TyreSuperviser').pipe(
      map(res => res?.data?.data || []),
      catchError(() => of([])),
      switchMap(data => {
        if (data.length > 0) {
          return of(data);
        }
        return this.jobSheetService.searchEmployeesByDesignation('').pipe(
          map(res => res?.data?.data || []),
          catchError(() => of([]))
        );
      }),
      map(data => data.map((item: any) => ({
        label: item.nameCode || item.name || 'Unknown',
        value: item.id
      })))
    );

    const jobGroups$ = this.jobSheetService.getMechanicWorkGroups().pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          label: item.itemWorkSubGroup?.codeValue || item.codeValue,
          value: item.itemWorkSubGroupId || item.id
        }));
      }),
      catchError(() => of([]))
    );

    return forkJoin({
      jobSheetTypes: jobSheetTypes$,
      vehicles: vehicles$,
      supervisors: supervisors$,
      tyreSupervisors: tyreSupervisors$,
      jobGroups: jobGroups$
    }).pipe(
      map(results => ({
        ...results,
        locations
      }))
    );
  }

  searchVehicles(query?: string): Observable<VehicleDropdowType[]> {
    return this.jobSheetService.searchTripSheets(query).pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          ...item,
          label: item?.vehicle?.vehicleNumber || 'Unknown Vehicle',
          value: item?.vehicle?.id,
        }));
      }),
      catchError(() => of([]))
    );
  }

  getJobSheetDetail(id: string): Observable<any> {
    return this.jobSheetService.getJobSheetDetail(id).pipe(
      map(res => res?.data?.data || res?.data?.data || res || {})
    );
  }

  getPreviousClosedJobSheet(vehicleNumber: string): Observable<any> {
    return this.jobSheetService.getPreviousClosedJobSheet(vehicleNumber).pipe(
      map(res => res?.data?.data || [])
    );
  }

  addJobSheet(payload: any): Observable<any> {
    return this.jobSheetService.addJobSheet(payload);
  }

  updateJobSheet(id: string, payload: any): Observable<any> {
    return this.jobSheetService.updateJobSheet(id, payload);
  }

  getStep1Payload(
    formVal: any,
    initialValue: any,
    locationName: string,
    locationOptions: DropdownOption[],
    jobSheetTypeOptions: DropdownOption[],
    vehicleNumber: string,
    kmRun: number,
    lastKm: number
  ): Partial<JobSheetPayload> | null {
    const rawVehicleId = formVal.basic_info?.vehicleId;
    const vehicleId = rawVehicleId && typeof rawVehicleId === 'object' ? rawVehicleId.value : rawVehicleId;

    // Resolve locationName from options if not already set
    const locId = formVal.basic_info?.locationId;
    const resolvedLocationName = locationName ||
      locationOptions.find(o => o.value === locId)?.label || '';

    // Resolve typeId and jobSheetType (codeValue) from selected option
    const selectedTypeOpt = (jobSheetTypeOptions as any[]).find(
      o => o.value === formVal.basic_info?.typeId
    );
    const typeId = selectedTypeOpt?.value || formVal.basic_info?.typeId || null;

    const { driverCode, licenseNumber, ...basicInfo } = formVal.basic_info;
    const currentKm = Number(formVal.basic_info?.kmReading || 0);
    const addKmRun = Number(formVal.basic_info?.addKmRun || 0);
    const totalKm = currentKm + addKmRun;

    return {
      ...initialValue,
      ...basicInfo,
      kmReading: totalKm,
      vehicleInDate: formatToISODate(basicInfo.vehicleInDate),
      expectedCompletionDate: formatToISODate(basicInfo.expectedCompletionDate),
      vehicleId,
      locationName: resolvedLocationName,
      vehicleNumber,
      typeId,
      kmRun,
      prevKmReading: lastKm
    };
  }

  getStep2Payload(formVal: any, initialValue: any): Partial<JobSheetPayload> | null {
    const complaints = formVal.step_complaints?.driverComplaints || [];
    const formattedComplaints = complaints.map((c: any) => ({
      ...c,
      complaintDate: formatToISODate(c.complaintDate)
    }));

    return {
      ...initialValue,
      driverComplaints: formattedComplaints
    };
  }
}
