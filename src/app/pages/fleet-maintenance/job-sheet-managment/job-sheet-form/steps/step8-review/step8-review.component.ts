import {
  Component, Input, ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { JobSheetFacadeService } from '../../job-sheet-facade.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

import { ApiClientService } from '@/core/api/api-client.service';
import { FleetService } from '@/pages/masterData/fleet/fleet.service';
import { Router } from '@angular/router';
import { catchError, of } from 'rxjs';

@Component({
  selector: 'app-step8-review',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, primeNgModules],
  templateUrl: './step8-review.component.html'
})
export class Step8ReviewComponent implements OnInit {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private facade = inject(JobSheetFacadeService);
  private cdr = inject(ChangeDetectorRef);
  private sanitizer = inject(DomSanitizer);
  private fleetService = inject(FleetService);
  private apiClient = inject(ApiClientService);
  private router = inject(Router);

  private safeUrlCache = new Map<string, SafeResourceUrl>();

  counsellingDialogVisible = false;
  counsellingLoading = false;
  counsellingList: any[] = [];

  @Input() formGroup: FormGroup | null = null;
  @Input() isReadOnly = false;
  @Input() ormList: any[] = [];
  @Input() vehicleInfo: any = null;
  @Input() driverInfo: any = null;
  @Input() lastKm = 0;
  @Input() prevJobSheetCompletionDate: string | null = null;
  @Input() initialValue: any = null;

  @Input() locationOptions: any[] = [];
  @Input() jobSheetTypeOptions: any[] = [];
  @Input() vehicleOptions: any[] = [];
  @Input() workshopOptions: any[] = [];
  @Input() supervisorOptions: any[] = [];
  @Input() tyreSupervisorOptions: any[] = [];
  @Input() storeOptions: any[] = [];
  @Input() workGroupOptions: any[] = [];
  @Input() materialIssueDetails: Map<string, any> = new Map();

  workItemOptions: any[] = [];

  getMaterialIssueData(item: any): any {
    const id = item?.id;
    const itemId = item?.itemCode;
    return this.materialIssueDetails.get(itemId) || this.materialIssueDetails.get(id) || {};
  }

  getMaterialTotalAmount(item: any): number {
    const issueData = this.getMaterialIssueData(item);

    if (issueData && issueData.totalAmount !== undefined && issueData.totalAmount !== null && Number(issueData.totalAmount) > 0) {
      return Number(issueData.totalAmount);
    }

    const getVal = (field: string) => {
      if (item && typeof item.get === 'function') {
        const c = item.get(field);
        if (c !== null && c !== undefined) return c.value;
      }
      return item?.[field];
    };

    let singleValue = Number(getVal('singleValue')) || 0;
    const approxTotal = Number(getVal('approxTotalAmount')) || Number(getVal('totalValue')) || Number(issueData?.totalValue) || Number(getVal('totalAmount')) || 0;

    if (!singleValue && approxTotal > 0) {
      const stockQty = Number(getVal('availableQty')) || Number(getVal('stockQty')) || Number(issueData?.stockQty) || 0;
      singleValue = stockQty > 0 ? (approxTotal / stockQty) : approxTotal;
    }

    const approvedQty = getVal('approvedQty');
    const requiredQty = getVal('requiredQty') || 0;

    let effectiveQty = 0;
    if (approvedQty !== null && approvedQty !== undefined && approvedQty !== '' && Number(approvedQty) > 0) {
      effectiveQty = Number(approvedQty);
    } else {
      effectiveQty = Number(requiredQty) || 0;
    }

    const calcTotal = (singleValue || 0) * (effectiveQty || 0);
    return calcTotal > 0 ? calcTotal : approxTotal;
  }

  ngOnInit(): void {
    this.facade.getMaintenanceItems().subscribe({
      next: (workItems) => {
        this.workItemOptions = workItems;
        this.cdr.markForCheck();
      }
    });
  }

  get basicInfo() {
    return this.formGroup?.get('basic_info')?.value || {};
  }

  get locationName(): string {
    const id = this.basicInfo.locationId;
    if (!id) return '-';
    const opt = this.locationOptions?.find((o: any) => o.value === id);
    if (opt) return opt.label;

    const initialLocation = this.initialValue?.location;
    if (initialLocation && (initialLocation.id === id || this.initialValue?.locationId === id)) {
      return initialLocation.nameCode || initialLocation.name || this.initialValue?.locationName || '-';
    }
    return this.initialValue?.locationName || '-';
  }

  get jobSheetTypeName(): string {
    const id = this.basicInfo.typeId;
    if (!id) return '-';
    const opt = this.jobSheetTypeOptions?.find((o: any) => o.value === id);
    if (opt) return opt.label;

    const initialType = this.initialValue?.type || this.initialValue?.jobSheetType;
    if (initialType && (initialType.id === id || this.initialValue?.typeId === id)) {
      return initialType.codeValue || initialType.nameCode || '-';
    }
    return '-';
  }

  get vehicleNumberName(): string {
    const id = this.basicInfo.vehicleId;
    if (!id) return '-';
    const opt = this.vehicleOptions?.find((o: any) => o.value === id);
    if (opt) return opt.label;

    return this.initialValue?.vehicle?.vehicleNumber || this.initialValue?.vehicleNumber || '-';
  }

  get workshopName(): string {
    const id = this.basicInfo.workshopVendorId;
    if (!id) return '-';
    const opt = this.workshopOptions?.find((o: any) => o.value === id);
    if (opt) return opt.label;

    const initialWorkshop = this.initialValue?.workshopVendor || this.initialValue?.workshop;
    if (initialWorkshop && (initialWorkshop.id === id || this.initialValue?.workshopVendorId === id)) {
      return initialWorkshop.nameCode || initialWorkshop.vendorName || '-';
    }
    return '-';
  }

  get supervisorName(): string {
    const id = this.basicInfo.supervisorId;
    if (!id) return '-';
    const opt = this.supervisorOptions?.find((o: any) => o.value === id);
    if (opt) return opt.label || opt.name;

    const initialSupervisor = this.initialValue?.supervisor;
    if (initialSupervisor && (initialSupervisor.id === id || this.initialValue?.supervisorId === id)) {
      return initialSupervisor.name || initialSupervisor.nameCode || this.initialValue?.supervisorName || '-';
    }
    return this.initialValue?.supervisorName || '-';
  }

  get tyreSupervisorName(): string {
    const id = this.basicInfo.tyreSupervisorId;
    if (!id) return '-';
    const opt = this.tyreSupervisorOptions?.find((o: any) => o.value === id);
    if (opt) return opt.label || opt.name;

    const initialTyreSupervisor = this.initialValue?.tyreSupervisor;
    if (initialTyreSupervisor && (initialTyreSupervisor.id === id || this.initialValue?.tyreSupervisorId === id)) {
      return initialTyreSupervisor.name || initialTyreSupervisor.nameCode || '-';
    }
    return '-';
  }

  get storeName(): string {
    const id = this.basicInfo.storeId;
    if (!id) return '-';
    const opt = this.storeOptions?.find((o: any) => o.value === id);
    if (opt) return opt.label;

    const initialStore = this.initialValue?.store;
    if (initialStore && (initialStore.id === id || this.initialValue?.storeId === id)) {
      return initialStore.storeName || '-';
    }
    return '-';
  }

  get kmRun(): number {
    const currentKm = this.basicInfo.kmReading || 0;
    const addKmRun = this.basicInfo.addKmRun || 0;
    return Math.max(0, (currentKm + addKmRun) - this.lastKm);
  }

  get resolvedComplaints() {
    const list = this.formGroup?.get('step_complaints.driverComplaints')?.value || [];
    const initialComplaints = this.initialValue?.driverComplaints || [];

    return list.map((item: any) => {
      const workGroupOpt = this.workGroupOptions?.find((o: any) => o.value === item.workGroupId);
      let workGroupName = workGroupOpt?.label || '';

      const workItemOpt = this.workItemOptions?.find((o: any) => o.value === item.workItemId);
      let workItemName = workItemOpt?.label || '';

      if (!workGroupName || !workItemName) {
        const matchingInitial = initialComplaints.find((c: any) => c.id === item.id || c.lineNo === item.lineNo);
        if (matchingInitial) {
          if (!workGroupName) {
            workGroupName = matchingInitial.workGroup?.itemWorkSubGroup?.codeValue ||
              matchingInitial.workGroup?.description ||
              matchingInitial.workGroupName || '';
          }
          if (!workItemName) {
            workItemName = matchingInitial.workItem?.nameCode ||
              matchingInitial.workItem?.itemName ||
              matchingInitial.workItemName || '';
          }
        }
      }

      return {
        ...item,
        workGroupName: workGroupName || '-',
        workItemName: workItemName || '-',
        complaintText: item.complaint || '-',
        actionRemarksText: item.actionRemarks || '-'
      };
    });
  }

  get pmList() {
    const list = this.formGroup?.get('step_preventive.preventiveMaintenances')?.value || [];
    return list.filter((item: any) => item.selected);
  }

  get mechanics() {
    return this.formGroup?.get('step_mechanic.mechanics')?.value || [];
  }

  get materials() {
    return this.formGroup?.get('step_material.materials')?.value || [];
  }

  ngOnDestroy(): void {
  }

  getSafeUrl(url: string): SafeResourceUrl {
    if (!url) {
      return this.sanitizer.bypassSecurityTrustResourceUrl('');
    }
    if (!this.safeUrlCache.has(url)) {
      this.safeUrlCache.set(url, this.sanitizer.bypassSecurityTrustResourceUrl(url));
    }
    return this.safeUrlCache.get(url)!;
  }

  getAudioUrl(url: string): SafeResourceUrl | null {
    return url ? this.getSafeUrl(url) : null;
  }

  onViewCounselling(): void {
    this.counsellingDialogVisible = true;
    this.loadDriverCounselling();
  }

  loadDriverCounselling(): void {
    this.counsellingLoading = true;
    const vehicleNo = this.vehicleNumberName && this.vehicleNumberName !== '-' ? this.vehicleNumberName : '';
    const rawVehicleId = this.basicInfo?.vehicleId;
    const vehicleId = (rawVehicleId && typeof rawVehicleId === 'object' ? rawVehicleId.value : rawVehicleId) ||
      this.vehicleInfo?.id ||
      (typeof this.initialValue?.vehicle === 'object' ? this.initialValue?.vehicle?.id : null) ||
      this.initialValue?.vehicleId;

    const workItemsPayload: any = {
      page: 1,
      limit: 1,
      sortBy: 'currentDate',
      sortOrder: 'desc',
      select: {
        jobSheetId: true,
        jobSheet: {
          select: {
            jobSheetNumber: true
          }
        },
        kmReading: true,
        currentDate: true
      },
      filters: vehicleId ? { vehicleId } : (vehicleNo ? { vehicleNumber: vehicleNo } : {})
    };

    this.apiClient.post('jobSheet/search-work-items', workItemsPayload).pipe(
      catchError(() => of(null))
    ).subscribe((res: any) => {
      const workItemData = res?.data?.data?.[0] || res?.data?.[0];
      const lastJobSheetDate = workItemData?.currentDate ||
        workItemData?.jobSheet?.currentDate ||
        workItemData?.createdAt ||
        this.prevJobSheetCompletionDate ||
        this.initialValue?.prevJobSheetCompletionDate ||
        this.basicInfo?.vehicleInDate;

      const dateFilter: any = {
        lte: new Date().toISOString()
      };

      if (lastJobSheetDate) {
        dateFilter.gte = new Date(lastJobSheetDate).toISOString();
      }

      const counsellingPayload: any = {
        page: 1,
        limit: 50,
        sortBy: 'createdAt',
        sortOrder: 'desc',
        select: {
          id: true,
          counceillingDate: true,
          docNumber: true,
          fleetName: true,
          segmentName: true,
          fleetSupervisorName: true,
          fleetSupervisorRemarks: true,
          docType: {
            select: {
              codeValue: true
            }
          },
          driver: {
            select: {
              nameCode: true
            }
          }
        },
        filters: {
          counceillingDate: dateFilter,
          vehicle: {
            vehicleNumber: vehicleNo
          }
        }
      };

      this.fleetService.getDriverCounselling(counsellingPayload).subscribe({
        next: (counsellingRes: any) => {
          this.counsellingList = counsellingRes?.data?.data || counsellingRes?.data || [];
          this.counsellingLoading = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.counsellingList = [];
          this.counsellingLoading = false;
          this.cdr.markForCheck();
        }
      });
    });
  }

  navigateToCounsellingMaster(): void {
    this.counsellingDialogVisible = false;
    this.router.navigate(['/masterData/fleet/driverCounselling']);
  }
}
