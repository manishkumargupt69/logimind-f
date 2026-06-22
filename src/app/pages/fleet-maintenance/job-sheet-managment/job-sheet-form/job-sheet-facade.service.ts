import { Injectable, inject } from '@angular/core';
import { forkJoin, of, Observable } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { JobSheetFormService } from '../job-sheet-form.service';
import { formatToISODate } from './job-sheet-utils';

import type {
  DropdownOption,
  JobSheetPayload,
  PreventiveMaintenanceItem,
  MechanicRequirementItem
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
    workGroups: DropdownOption[];
    workItems: DropdownOption[];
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
          value: item.id,
          name: item.name || item.nameCode || ''
        }));
      }),
      catchError(() => of([]))
    );

    const tyreSupervisors$ = this.jobSheetService.searchEmployeesByDesignation('TyreSupervisor').pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          label: item.nameCode || item.name || 'Unknown',
          value: item.id
        }));
      }),
      catchError(() => of([]))
    );

    const workGroups$ = this.jobSheetService.getMechanicWorkGroups().pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          label: item.itemWorkSubGroup?.codeValue || item.codeValue,
          value: item.id
        }));
      }),
      catchError(() => of([]))
    );

    // Load maintenance items for the manual PM row's workItemId dropdown
    const workItems$ = this.jobSheetService.getMaintenanceItems().pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          label: item.nameCode || item.itemName || item.itemCode || 'Unknown',
          value: item.id,
          workSubGroupId: item.workSubGroupId
        }));
      }),
      catchError(() => of([]))
    );

    return forkJoin({
      jobSheetTypes: jobSheetTypes$,
      vehicles: vehicles$,
      supervisors: supervisors$,
      tyreSupervisors: tyreSupervisors$,
      workGroups: workGroups$,
      workItems: workItems$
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
    lastKm: number,
    supervisorName?: string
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

    const { driverCode, ...basicInfo } = formVal.basic_info;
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
      prevKmReading: lastKm,
      supervisorName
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

  /**
   * Load preventive schedule items for a vehicle model ID.
   * Computes which items are due based on:
   * - kmRun >= everyRunKm (km-based due)
   * - daysSinceLastMaint >= periodDays (date-based due, using lastActualCompletionDate)
   * Returns a list of PreventiveMaintenanceItem pre-populated from the schedule.
   */
  getPreventiveScheduleForVehicle(
    modelId: string,
    vehicleNumber: string,
    kmRun: number,
    registrationDate?: string | null
  ): Observable<PreventiveMaintenanceItem[]> {
    const schedule$ = this.jobSheetService.getPreventiveScheduleByModelId(modelId).pipe(
      map(res => res?.data?.data || []),
      catchError(() => of([]))
    );

    const lastJobSheet$ = vehicleNumber
      ? this.jobSheetService.getLastClosedJobSheetByVehicle(vehicleNumber).pipe(
        map(res => (res?.data?.data || [])[0] || null),
        catchError(() => of(null))
      )
      : of(null);

    return forkJoin({ schedules: schedule$, lastJobSheet: lastJobSheet$ }).pipe(
      map(({ schedules, lastJobSheet }) => {
        const lastActualDate: Date | null = lastJobSheet?.actualCompletionDate
          ? new Date(lastJobSheet.actualCompletionDate)
          : null;
        const lastKmRun: number = lastJobSheet?.kmRun ?? 0;
        const today = new Date();

        const items: PreventiveMaintenanceItem[] = [];
        let lineNo = 1;

        const referenceDate = lastActualDate || (registrationDate ? new Date(registrationDate) : null);

        for (const schedule of schedules) {
          const details: any[] = schedule.details || [];
          for (const detail of details) {
            const everyRunKm: number = detail.everyRunKm || 0;
            const periodDays: number = detail.periodDays || 0;

            // KM-based due check
            const kmDue = everyRunKm > 0 && kmRun >= everyRunKm;
            const overdueKm = everyRunKm > 0 ? Math.max(0, kmRun - everyRunKm) : 0;
            const dueKm = everyRunKm > 0 ? lastKmRun + everyRunKm : null;

            // Date-based due check
            let daysDue = false;
            let overdueDays = 0;
            let dueDate: string | null = null;
            let daysSinceLastMaint = 0;

            if (referenceDate && periodDays > 0) {
              daysSinceLastMaint = Math.floor(
                (today.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24)
              );
              daysDue = daysSinceLastMaint >= periodDays;
              overdueDays = Math.max(0, daysSinceLastMaint - periodDays);
              const dueDateObj = new Date(referenceDate);
              dueDateObj.setDate(dueDateObj.getDate() + periodDays);
              dueDate = dueDateObj.toISOString();
            } else if (!referenceDate && periodDays > 0) {
              // No previous job sheet — treat as due
              daysDue = true;
            }

            const isDue = kmDue || daysDue;

            // workGroup is the sub-group (job group)
            const workGroupId = detail.workGroup?.id || null;
            const workGroupName = detail.workGroup?.itemWorkSubGroup?.codeValue || '';
            // workItem is the job item
            const workItemId = detail.workItem?.id || null;
            const workItemName = detail.workItem?.nameCode || detail.workItem?.itemName || '';

            items.push({
              lineNo: lineNo++,
              selected: isDue,
              additional: false,
              scheduleDetailId: detail.id || null,
              workGroupId,
              workItemId,
              lastJobDate: referenceDate ? referenceDate.toISOString() : null,
              lastJobKmRun: lastKmRun || null,
              dueKm,
              dueDate,
              overdueKm: overdueKm || null,
              overdueDays: overdueDays || null,
              remarks: '',
              // display-only
              workGroupName,
              workItemName,
              everyRunKm: detail.everyRunKm,
              periodDays: detail.periodDays,
              mandatory: detail.mandatory
            });
          }
        }

        return items;
      })
    );
  }

  getItemsByWorkGroup(workGroupId: string, search: string = ''): Observable<DropdownOption[]> {
    return this.jobSheetService.getItemsByWorkGroup(workGroupId, search).pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          label: item.nameCode || item.itemName || item.itemCode || 'Unknown',
          value: item.id
        }));
      }),
      catchError(() => of([]))
    );
  }

  searchMechanics(workSubGroupId: string, search: string = ''): Observable<DropdownOption[]> {
    return this.jobSheetService.searchMechanics(workSubGroupId, search).pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          label: item.name || item.nameCode || 'Unknown',
          value: item.id,
          data: item
        }));
      }),
      catchError(() => of([]))
    );
  }

  getStep3Payload(formVal: any, initialValue: any): Partial<JobSheetPayload> | null {
    const pmItems: PreventiveMaintenanceItem[] = formVal.step_preventive?.preventiveMaintenances || [];
    const formattedItems = pmItems.map((item: PreventiveMaintenanceItem, idx: number) => ({
      id: item.id,
      lineNo: idx + 1,
      selected: item.selected,
      additional: item.additional,
      scheduleDetailId: item.scheduleDetailId,
      workGroupId: item.workGroupId,
      workItemId: item.workItemId,
      lastJobDate: item.lastJobDate,
      lastJobKmRun: item.lastJobKmRun,
      dueKm: item.dueKm,
      dueDate: item.dueDate,
      overdueKm: item.overdueKm,
      overdueDays: item.overdueDays,
      remarks: item.remarks
    }));

    return {
      preventiveMaintenances: formattedItems
    };
  }

  getOrmsForVehicle(vehicleId: string, prevCompletionDate?: string | null): Observable<any[]> {
    const presentDay = new Date().toISOString();
    const filters: any = {
      vehicleId: { equals: vehicleId }
    };

    if (prevCompletionDate) {
      filters.ormDate = {
        gte: prevCompletionDate,
        lte: presentDay
      };
    } else {
      filters.ormDate = {
        lte: presentDay
      };
    }

    const payload = {
      page: 1,
      limit: 100,
      sortBy: 'ormDate',
      sortOrder: 'desc',
      filters,
      include: {
        status: {
          select: {
            codeValue: true
          }
        },
        parts: {
          select: {
            itemGroup: { select: { nameCode: true } },
            itemWorkSubGroup: true,
            item: { select: { nameCode: true } },
            qty: true,
            oldPartsRequired: true
          }
        },
        attachments: true,
        ormNature: {
          select: {
            codeValue: true
          }
        },
        ormType: {
          select: {
            codeValue: true
          }
        },
        vehicle: {
          select: {
            vehicleNumber: true,
            ownershipType: true
          }
        },
        workGroup: {
          select: {
            itemWorkSubGroup: {
              select: {
                codeValue: true
              }
            }
          }
        }
      }
    };

    return this.jobSheetService.searchOrms(payload).pipe(
      map(res => res?.data?.data || [])
    );
  }

  verifyOrm(ormId: string): Observable<any> {
    return this.jobSheetService.verifyOrm(ormId).pipe(
      map(res => res?.data?.data || res?.data || res || {})
    );
  }

  getStores(locationId: string, search: string = ''): Observable<any> {
    return this.jobSheetService.getStores(locationId, search);
  }

  getItemGroups(): Observable<any> {
    return this.jobSheetService.getItemGroups();
  }

  getItemSubGroups(itemGroupId: string): Observable<any> {
    return this.jobSheetService.getItemSubGroups(itemGroupId);
  }

  getItemsBySubGroup(itemSubGroupId: string, search: string = ''): Observable<DropdownOption[]> {
    return this.jobSheetService.getItemsBySubGroup(itemSubGroupId, search).pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          label: item.nameCode || item.itemName || item.itemCode || 'Unknown',
          value: item.id,
          fullData: item
        }));
      }),
      catchError(() => of([]))
    );
  }

  getOnHandQty(locationId: string, storeId: string, itemId: string, itemSubGroupId?: string): Observable<any> {
    return this.jobSheetService.getOnHandQty(locationId, storeId, itemId, itemSubGroupId);
  }

  getUomOptions(): Observable<DropdownOption[]> {
    return this.jobSheetService.getUomOptions().pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          label: item.codeValue,
          value: item.id
        }));
      }),
      catchError(() => of([]))
    );
  }

  getWorkWorkShop(search: string = ''): Observable<DropdownOption[]> {
    const payload: any = {
      page: 1,
      limit: 25,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      select: {
        id: true,
        nameCode: true
      }
    };
    if (search) {
      payload.filters = {
        nameCode: { contains: search }
      };
    }
    return this.jobSheetService.getWorkWorkShop(payload).pipe(
      map(res => {
        const data = res?.data?.data || [];
        return data.map((item: any) => ({
          label: item.nameCode || 'Unknown',
          value: item.id
        }));
      }),
      catchError(() => of([]))
    );
  }

  getStepMaterialPayload(formVal: any, initialValue: any): Partial<JobSheetPayload> | null {
    const materials = formVal.step_material?.materials || [];
    const storeId = formVal.basic_info?.storeId;
    const formattedMaterials = materials.map((mat: any, index: number) => ({
      id: mat.id || null,
      storeId: storeId,
      lineNo: index + 1,
      workItemId: mat.workItemId || null,
      itemGroupId: mat.itemGroupId,
      itemSubGroupId: mat.itemSubGroupId,
      itemId: mat.itemCode,
      availableQty: mat.availableQty,
      requiredQty: mat.requiredQty,
      issuedQty: mat.issuedQty,
      pendingQty: mat.pendingQty,
      approvedQty: mat.approvedQty,
      consumedQty: mat.consumedQty,
      remarks: mat.remarks || '',
      make: mat.make || ''
    }));

    return {
      ...initialValue,
      storeId,
      materialRequirements: formattedMaterials
    };
  }

  getStepMechanicPayload(formVal: any, initialValue: any): Partial<JobSheetPayload> | null {
    const mechanics = formVal.step_mechanic?.mechanics || [];
    const formattedMechanics: MechanicRequirementItem[] = mechanics.map((mat: any) => ({
      id: mat.id || null,
      mechanicId: mat.mechanicId,
      name: mat.name,
      email: mat.email,
      phone: mat.phone,
      mechanicType: mat.mechanicType,
      workSubGroupId: mat.workSubGroupId,
      workSubGroupName: mat.workSubGroupName,
      workItemId: mat.workItemId || ""
    }));

    return {
      mechanics: formattedMechanics
    };
  }
}
