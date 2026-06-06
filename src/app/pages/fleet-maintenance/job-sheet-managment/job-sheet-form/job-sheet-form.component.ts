import {
  Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef
} from '@angular/core';
import {
  FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, FormsModule
} from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { primeNgModules } from '@/importPrimeNg';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { UtilityService } from '@/layout/service/utility.service';
import { JobSheetFormService } from '../job-sheet-form.service';

import type {
  StepConfig, DropdownOption,
  JobSheetVehicleInfo, JobSheetDriverInfo,
  PreventiveDueItem, ComplaintItem,
  WorkItemRow, MaterialItemRow, JobSheetType, JobSheetPayload,
  JobSheetStep1LookupConfig, JobSheetStep1SelectedOptions
} from './job-sheet.interfaces';

type VehicleDropdowType = DropdownOption & {
  vehicleType?: string;
  vehicleNo?: string;
  vehicleModel?: string;
  vehicleOwnerId?: string;
  vehicleOwnerName?: string;
  initialKilometer?: number | null;
  driver?: any;
  vehicle?: any;
}
@Component({
  selector: 'app-job-sheet-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    primeNgModules,
    UiLabelPipe,
  ],
  providers: [UiLabelPipe],
  templateUrl: './job-sheet-form.component.html',
  styleUrl: './job-sheet-form.component.scss'
})
export class JobSheetFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private jobSheetService = inject(JobSheetFormService);
  private cdr = inject(ChangeDetectorRef);
  private utilityService = inject(UtilityService);
  private uiLabel = inject(UiLabelPipe);

  jobSheetForm!: FormGroup;
  isEditMode = false;
  viewOnly = false;
  isReadOnly = false;
  returnUrl = '/fleet-maintenance/job-sheet-managment';
  initialValue: any = {};

  // Dropdown options
  locationOptions: DropdownOption[] = [];
  jobSheetTypeOptions: DropdownOption[] = [];
  vehicleOptions: VehicleDropdowType[] = [];
  selectedVehicleOption: any = null;
  workshopTypeOptions: DropdownOption[] = [
    { label: 'Own', value: 'OWN' },
    { label: 'Outside', value: 'OUTSIDE' }
  ];
  supervisorOptions: DropdownOption[] = [];
  tyreSupervisorOptions: DropdownOption[] = [];
  jobGroupOptions: DropdownOption[] = [];

  lastKm = 0;
  minExpectedCompletionDate: Date | null = null;
  jobSheetId: string | null = null;
  vehicleInfo: any = null;
  driverInfo: any = null;
  locationName = '';
  vehicleNumber = '';

  get kmRun(): number {
    const currentKm = this.jobSheetForm?.get('basic_info.kmReading')?.value || 0;
    const addKmRun = this.jobSheetForm?.get('basic_info.addKmRun')?.value || 0;
    return Math.max(0, currentKm - this.lastKm + addKmRun);
  }

  // Wizard state
  currentStep = 1;
  totalSteps = 6;
  steps: StepConfig[] = [
    { index: 1, label: 'Vehicle & Job Details', key: 'basic_info', icon: 'pi pi-truck' },
    { index: 2, label: 'Driver Complaints', key: 'step_complaints', icon: 'pi pi-comment' },
    { index: 3, label: 'Preventive Maintenance', key: 'step_preventive', icon: 'pi pi-shield' },
    { index: 4, label: 'Work Execution', key: 'step_work', icon: 'pi pi-wrench' },
    { index: 5, label: 'Material Requirements', key: 'step_material', icon: 'pi pi-box' },
    { index: 6, label: 'Review & Submit', key: 'step_review', icon: 'pi pi-check-circle' }
  ];

  private navInfo: any = null;

  constructor() {
    const nav: any = this.router.getCurrentNavigation();
    if (nav?.extras?.info) {
      this.navInfo = nav.extras.info;
    }
  }

  ngOnInit(): void {
    this.initForm();
    this.resolveNavigationState();
    this.loadLookups();
    this.setupConditionalValidation();
  }

  initForm(): void {
    this.jobSheetForm = this.fb.group({
      basic_info: this.fb.group({
        locationId: [null, Validators.required],
        jobSheetNumber: [{ value: '', disabled: false }],
        typeId: [null, Validators.required],
        vehicleId: [null, Validators.required],
        workshopType: [null, Validators.required],
        workshopVendorId: [null],
        vehicleInDate: [null, Validators.required],
        kmReading: [null, [Validators.required, Validators.min(0)]],
        addKmRun: [null, [Validators.min(0)]],
        expectedCompletionDate: [null, Validators.required],
        supervisorId: [null, Validators.required],
        tyreSupervisorId: [null],
        driverId: [null, Validators.required],
        driverCode: [null],
        driverName: [null],
        licenseNumber: [null],
        remarks: [null],

      }),
      step_complaints: this.fb.group({
        driverComplaints: this.fb.array([])
      })
    })

  }

  get driverComplaints(): FormArray {
    return this.jobSheetForm.get('step_complaints.driverComplaints') as FormArray;
  }

  addComplaint(complaint?: any): void {
    console.log('addComplaint called with:', complaint);
    if (this.isReadOnly && !complaint) return;

    let parsedDate = new Date();
    if (complaint?.complaintDate) {
      const dateStr = typeof complaint.complaintDate === 'string'
        ? complaint.complaintDate.replace(' ', 'T')
        : complaint.complaintDate;
      parsedDate = new Date(dateStr);
    }

    const group = this.fb.group({
      id: [complaint?.id || null],
      lineNo: [complaint?.lineNo || (this.driverComplaints.length + 1)],
      complaintDate: [parsedDate, Validators.required],
      jobGroupId: [complaint?.jobGroupId || null, Validators.required],
      complaint: [complaint?.complaint || '', Validators.required],
      actionRemarks: [complaint?.actionRemarks || '']
    });
    this.driverComplaints.push(group);
    this.cdr.markForCheck();
  }

  removeComplaint(index: number): void {
    if (this.isReadOnly) return;
    this.driverComplaints.removeAt(index);
    // Update line numbers
    this.driverComplaints.controls.forEach((ctrl, idx) => {
      ctrl.get('lineNo')?.setValue(idx + 1);
    });
    this.cdr.markForCheck();
  }

  onVehicleSelect(event: any): void {
    const val = event?.value;
    if (!val) {
      this.vehicleInfo = null;
      this.driverInfo = null;
      this.lastKm = 0;
      this.updateCurrentKmValidators();
      this.selectedVehicleOption = null;
      this.jobSheetForm.patchValue({
        basic_info: { driverId: null, driverCode: null, driverName: null, licenseNumber: null }
      }, { emitEvent: false });
      this.cdr.markForCheck();
      return;
    }

    const sheet = typeof val === 'string'
      ? this.vehicleOptions.find(opt => opt.value === val)
      : val;

    if (!sheet) return;
    this.selectedVehicleOption = sheet;

    this.vehicleNumber = sheet.vehicle?.vehicleNumber || '';

    const vehicle = sheet.vehicle || {};
    this.vehicleInfo = {
      totalTyres: vehicle.totalTyres ?? vehicle.noOfTyres ?? vehicle.numberOfTyres ?? null,
      model: vehicle.modelNumber || vehicle.model || vehicle.vehicleModel || ''
    };

    const driver = sheet.driver || {};
    this.driverInfo = {
      driverCode: driver.nameCode || driver.driverCode || driver.code || driver.employeeCode || '',
      driverName: driver.name || driver.driverName || driver.employeeName || driver.nameCode || '',
      licenseNumber: driver.licenseNumber || driver.licenceNumber || '',
      licenseValidTill: driver.licenseValidTill || driver.licenceValidTill || ''
    };

    this.lastKm = sheet.lastKm ?? sheet.currentKm ?? vehicle.initialKilometer ?? vehicle.initialKm ?? 0;
    this.updateCurrentKmValidators();

    this.jobSheetForm.patchValue({
      basic_info: {
        driverId: driver.id ?? null,
        driverCode: this.driverInfo.driverCode,
        driverName: this.driverInfo.driverName,
        licenseNumber: this.driverInfo.licenseNumber,
      }
    }, { emitEvent: false });
    this.cdr.markForCheck();
  }

  private patchJobSheetForm(detail: any): void {
    if (!detail) return;

    this.jobSheetForm.patchValue({
      basic_info: {
        locationId: detail.locationId,
        jobSheetNumber: detail.jobSheetNumber,
        typeId: detail.typeId,
        vehicleId: detail.vehicleId,
        workshopType: detail.workshopType,
        workshopVendorId: detail.workshopVendorId,
        vehicleInDate: detail.vehicleInDate ? new Date(detail.vehicleInDate) : null,
        kmReading: detail.kmReading,
        addKmRun: detail.addKmRun,
        expectedCompletionDate: detail.expectedCompletionDate ? new Date(detail.expectedCompletionDate) : null,
        supervisorId: detail.supervisorId,
        tyreSupervisorId: detail.tyreSupervisorId,
        driverId: detail.driverId,
        remarks: detail.remarks
      }
    });

    console.log('patchJobSheetForm called with detail:', detail);
    if (detail.driverComplaints && Array.isArray(detail.driverComplaints)) {
      console.log('Clearing and adding driver complaints from detail:', detail.driverComplaints);
      this.driverComplaints.clear();
      detail.driverComplaints.forEach((c: any) => this.addComplaint(c));
    } else if (this.driverComplaints.length === 0 && !this.isReadOnly) {
      console.log('No driver complaints found, adding a blank one');
      this.addComplaint();
    }

    if (detail.vehicleId) {
      // Prefill display fields directly from detail; loadLookups will also repopulate once options are ready
      const vehicle = detail.vehicle || {};
      const driver = detail.driver || {};
      this.vehicleInfo = {
        totalTyres: vehicle.totalTyres ?? vehicle.noOfTyres ?? vehicle.numberOfTyres ?? null,
        model: vehicle.modelNumber || vehicle.model || vehicle.vehicleModel || ''
      };
      this.vehicleNumber = vehicle.vehicleNumber || detail.vehicleNumber || '';
      this.driverInfo = {
        driverCode: driver.nameCode || driver.driverCode || driver.code || '',
        driverName: driver.name || driver.driverName || driver.employeeName || driver.nameCode || '',
        licenseNumber: driver.licenseNumber || driver.licenceNumber || '',
        licenseValidTill: driver.licenseValidTill || driver.licenceValidTill || ''
      };
      this.lastKm = detail.lastKm ?? vehicle.initialKilometer ?? vehicle.initialKm ?? 0;
      this.updateCurrentKmValidators();
      this.jobSheetForm.patchValue({
        basic_info: {
          driverId: driver.id ?? detail.driverId ?? null,
          driverCode: this.driverInfo.driverCode,
          driverName: this.driverInfo.driverName,
          licenseNumber: this.driverInfo.licenseNumber,
        }
      }, { emitEvent: false });

      if (this.vehicleOptions.length > 0) {
        const matchedSheet = this.vehicleOptions.find(opt => opt.value === detail.vehicleId);
        if (matchedSheet) {
          this.onVehicleSelect({ value: matchedSheet });
        }
      }
    }
    // Restore locationName for edit mode
    this.locationName = detail.locationName || '';
    if (detail.vehicleInDate) {
      this.minExpectedCompletionDate = new Date(detail.vehicleInDate);
    }

    if (this.isReadOnly) {
      this.jobSheetForm.disable();
    }

    this.cdr.markForCheck();
  }

  private resolveNavigationState(): void {
    const routeId = this.route.snapshot.paramMap.get('id');
    const queryId = this.route.snapshot.queryParams['id'];

    if (this.navInfo) {
      this.initialValue = this.navInfo.initialValue || {};
      this.returnUrl = this.navInfo.returnUrl || this.route.snapshot.queryParams['returnUrl'] || '/fleet-maintenance/job-sheet';
      this.viewOnly = !!this.navInfo.viewOnly;
      this.isReadOnly = this.viewOnly;
      this.isEditMode = this.initialValue && Object.keys(this.initialValue).length > 0;

      if (this.isEditMode) {
        this.patchJobSheetForm(this.initialValue);
      }

      const id = this.initialValue?.id || routeId || queryId;
      if (id) {
        this.loadDetail(id);
      }
    } else {
      this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/fleet-maintenance/job-sheet';
      const urlSegments = this.router.url.split('/');
      const queryMode = this.route.snapshot.queryParams['mode'];
      this.viewOnly = urlSegments.includes('view') || queryMode === 'view' || this.route.snapshot.queryParams['viewOnly'] === 'true';
      this.isReadOnly = this.viewOnly;

      const id = routeId || queryId;
      if (id) {
        this.loadDetail(id);
      }
    }
  }

  loadDetail(id: string): void {
    this.jobSheetId = id;
    this.jobSheetService.getJobSheetDetail(id).subscribe({
      next: (res) => {
        const detail = res?.data?.data || res?.data?.data || res || {};
        this.initialValue = { ...this.initialValue, ...detail };
        this.isEditMode = true;
        this.patchJobSheetForm(this.initialValue);
      },
      error: () => {
        this.utilityService.showError(this.uiLabel.transform('errorMessages.failedToLoadDetails', 'Failed to load details'));
      }
    });
  }

  loadLocalLocations(): void {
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

        this.locationOptions = options;

        const seen = new Set();
        this.locationOptions = this.locationOptions.filter(opt => {
          if (seen.has(opt.value)) {
            return false;
          }
          seen.add(opt.value);
          return true;
        });

        const selectedBranchId = localStorage.getItem('selectBranchId');
        if (selectedBranchId && !this.jobSheetForm.get('basic_info.locationId')?.value) {
          this.jobSheetForm.patchValue({
            basic_info: { locationId: selectedBranchId }
          });
          const preselectedOpt = this.locationOptions.find(o => o.value === selectedBranchId);
          this.locationName = preselectedOpt?.label || '';
        }
      }
    } catch (e) {
      console.error('Error loading locations from loginInfo localStorage:', e);
    }
  }

  loadLookups(): void {
    // 1. Locations (Loaded locally from localStorage)
    this.loadLocalLocations();

    // 2. Job Sheet Types
    this.jobSheetService.getJobSheetTypes().subscribe({
      next: (res) => {
        const data = res?.data?.data || [];
        this.jobSheetTypeOptions = data.map((item: any) => ({
          label: item.codeValue,
          value: item.id,
          typeCode: item.codeValue
        }));
        this.cdr.markForCheck();
      }
    });

    // 3. Vehicles
    this.jobSheetService.searchTripSheets().subscribe({
      next: (res) => {
        const data = res?.data?.data || [];
        this.vehicleOptions = data.map((item: any) => ({
          ...item,
          label: item?.vehicle?.vehicleNumber || 'Unknown Vehicle',
          value: item?.vehicle?.id,

        }));

        const currentVehicleId = this.jobSheetForm.get('basic_info.vehicleId')?.value;
        if (currentVehicleId) {
          const matchedSheet = this.vehicleOptions.find(opt => opt.value === currentVehicleId || opt.value === currentVehicleId?.value);
          if (matchedSheet) {
            this.onVehicleSelect({ value: matchedSheet });
          }
        }
        this.cdr.markForCheck();
      }
    });

    // 4. Supervisors & Tyre Supervisors
    this.loadSupervisors();

    // 5. Job Groups
    this.jobSheetService.getMechanicWorkGroups().subscribe({
      next: (res) => {
        const data = res?.data?.data || [];
        this.jobGroupOptions = data.map((item: any) => ({
          label: item.itemWorkSubGroup?.codeValue || item.codeValue,
          value: item.itemWorkSubGroupId || item.id
        }));
        this.cdr.markForCheck();
      }
    });
  }


  loadSupervisors(): void {
    // Main maintenance supervisors
    this.jobSheetService.searchEmployeesByDesignation('MaintainanceSuperviser').subscribe({
      next: (res) => {
        const data = res?.data?.data || [];
        this.supervisorOptions = data.map((item: any) => ({
          label: item.nameCode || item.name || 'Unknown',
          value: item.id
        }));
        this.cdr.markForCheck();
      }
    });

    // Tyre supervisors
    this.jobSheetService.searchEmployeesByDesignation('TyreSuperviser').subscribe({
      next: (res) => {
        const data = res?.data?.data || [];
        if (data.length > 0) {
          this.tyreSupervisorOptions = data.map((item: any) => ({
            label: item.nameCode || item.name || 'Unknown',
            value: item.id
          }));
        } else {
          this.loadTyreSupervisorFallback();
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.loadTyreSupervisorFallback();
      }
    });
  }

  loadTyreSupervisorFallback(): void {
    this.jobSheetService.searchEmployeesByDesignation('').subscribe({
      next: (res) => {
        const data = res?.data?.data || [];
        this.tyreSupervisorOptions = data.map((item: any) => ({
          label: item.nameCode || item.name || 'Unknown',
          value: item.id
        }));
        this.cdr.markForCheck();
      }
    });
  }

  setupConditionalValidation(): void {
    this.jobSheetForm.get('basic_info.workshopType')?.valueChanges.subscribe((val) => {
      const workshopIdCtrl = this.jobSheetForm.get('basic_info.workshopVendorId');
      if (val === 'OUTSIDE') {
        workshopIdCtrl?.setValidators([Validators.required]);
      } else {
        workshopIdCtrl?.clearValidators();
        workshopIdCtrl?.setValue(null);
      }
      workshopIdCtrl?.updateValueAndValidity();
      this.cdr.markForCheck();
    });
  }
  onLocationChange(event: any): void {
    this.locationName = this.locationOptions.find(o => o.value === event?.value)?.label || '';
  }

  onVehicleFilter(e: any) {
    this.jobSheetService.searchTripSheets(e.query).subscribe({
      next: (res) => {
        const data = res?.data?.data || [];
        this.vehicleOptions = data.map((item: any) => ({
          ...item,
          label: item?.vehicle?.vehicleNumber || 'Unknown Vehicle',
          value: item?.vehicle?.id,

        }));

        const currentVehicleId = this.jobSheetForm.get('basic_info.vehicleId')?.value;
        if (currentVehicleId) {
          const currentVehicleIdStr = typeof currentVehicleId === 'object' ? currentVehicleId.value : currentVehicleId;
          const exists = this.vehicleOptions.some(opt => opt.value === currentVehicleIdStr);
          if (!exists && this.selectedVehicleOption) {
            this.vehicleOptions = [this.selectedVehicleOption, ...this.vehicleOptions];
          }
        }

        this.cdr.markForCheck();
      }
    });

  }

  updateCurrentKmValidators(): void {
    const currentKmCtrl = this.jobSheetForm.get('basic_info.kmReading');
    if (currentKmCtrl) {
      currentKmCtrl.setValidators([Validators.required, Validators.min(this.lastKm)]);
      currentKmCtrl.updateValueAndValidity();
      this.cdr.markForCheck();
    }
  }

  onVehicleInDateSelect(date: Date): void {
    this.minExpectedCompletionDate = date;
    const expectedCtrl = this.jobSheetForm.get('basic_info.expectedCompletionDate');
    if (expectedCtrl && expectedCtrl.value && new Date(expectedCtrl.value) < date) {
      expectedCtrl.setValue(null);
    }
    this.cdr.markForCheck();
  }

  private formatToISODate(dateInput: any): string | null {
    if (!dateInput) return null;
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return String(dateInput) as any;

    const pad = (num: number) => String(num).padStart(2, '0');
    const year = d.getFullYear();
    const month = pad(d.getMonth() + 1);
    const day = pad(d.getDate());

    return `${year}-${month}-${day} 05:30:00`;
  }


  private getStep1Payload(): Partial<JobSheetPayload> | null {
    const formVal = this.jobSheetForm.getRawValue();
    const rawVehicleId = formVal.basic_info?.vehicleId;
    const vehicleId = rawVehicleId && typeof rawVehicleId === 'object' ? rawVehicleId.value : rawVehicleId;

    // Resolve locationName from options if not already set
    const locId = formVal.basic_info?.locationId;
    const locationName = this.locationName ||
      this.locationOptions.find(o => o.value === locId)?.label || '';

    // Resolve typeId and jobSheetType (codeValue) from selected option
    const selectedTypeOpt = (this.jobSheetTypeOptions as any[]).find(
      o => o.value === formVal.basic_info?.typeId
    );
    const typeId = selectedTypeOpt?.value || formVal.basic_info?.typeId || null;

    const { driverCode, licenseNumber, ...basicInfo } = formVal.basic_info;

    return {
      ...this.initialValue,
      ...basicInfo,
      vehicleInDate: this.formatToISODate(basicInfo.vehicleInDate),
      expectedCompletionDate: this.formatToISODate(basicInfo.expectedCompletionDate),
      vehicleId,
      locationName,
      vehicleNumber: this.vehicleNumber,
      typeId,
      kmRun: this.kmRun,
      prevKmReading: this.lastKm
    };
  }

  private saveStep1(onSuccess: () => void): void {
    if (this.isReadOnly) {
      onSuccess();
      return;
    }

    const payload = this.getStep1Payload();
    if (!payload) return;

    if (this.isEditMode && this.jobSheetId) {
      const updatePayload = this.buildUpdatePayload(this.initialValue, payload);
      if (!updatePayload.hasChanges) {
        onSuccess();
        return;
      }
      this.jobSheetService.updateJobSheet(this.jobSheetId, updatePayload.changedFields).subscribe({
        next: () => {
          this.initialValue = { ...this.initialValue, ...updatePayload.changedFields };
          onSuccess();
        },
        error: (err) => {
          this.utilityService.showError(err?.error?.message || this.uiLabel.transform('errorMessages.failedToUpdateJobSheet', 'Failed to update Job Sheet'));
        }
      });
    } else {
      this.jobSheetService.addJobSheet(payload).subscribe({
        next: (res) => {
          const createdData = res?.data || {};
          this.jobSheetId = createdData.id || res?.id || this.jobSheetId;
          this.isEditMode = true;
          this.initialValue = { ...this.initialValue, ...payload, ...createdData };

          if (createdData.jobSheetNumber) {
            this.jobSheetForm.patchValue({
              basic_info: { jobSheetNumber: createdData.jobSheetNumber }
            }, { emitEvent: false });
          }
          this.utilityService.showSuccess(this.uiLabel.transform('successMessages.jobSheetCreated', 'Job Sheet created successfully'));
          onSuccess();
        },
        error: (err) => {
          this.utilityService.showError(err?.error?.message || this.uiLabel.transform('errorMessages.failedToCreateJobSheet', 'Failed to create Job Sheet'));
        }
      });
    }
  }

  onSubmit(): void {
    if (this.jobSheetForm.invalid && this.currentStep === 1) {
      this.jobSheetForm.markAllAsTouched();
      this.utilityService.showWarn(this.uiLabel.transform('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields correctly.'));
      return;
    }

    if (this.currentStep === 1) {
      this.saveStep1(() => {
        if (this.currentStep === this.totalSteps) {
          // If we want to stay or navigate
          this.utilityService.showSuccess(this.uiLabel.transform('successMessages.jobSheetSaved', 'Job Sheet saved successfully'));
        }
        this.router.navigate([this.returnUrl?.split("?")?.[0]]);
      });
    } else if (this.currentStep === 2) {
      this.saveStep2(() => {
        if (this.currentStep === this.totalSteps) {
          this.utilityService.showSuccess(this.uiLabel.transform('successMessages.jobSheetSaved', 'Job Sheet saved successfully'));
        }
        this.router.navigate([this.returnUrl?.split("?")?.[0]]);
      });
    } else {
      this.utilityService.showSuccess(this.uiLabel.transform('successMessages.jobSheetSaved', 'Job Sheet saved successfully'));
      this.router.navigate([this.returnUrl?.split("?")?.[0]]);
    }
  }

  onCancel(): void {
    this.router.navigate([this.returnUrl?.split("?")?.[0]]);
  }

  private getStep2Payload(): Partial<JobSheetPayload> | null {
    const formVal = this.jobSheetForm.getRawValue();
    const complaints = formVal.step_complaints?.driverComplaints || [];
    const formattedComplaints = complaints.map((c: any) => ({
      ...c,
      complaintDate: this.formatToISODate(c.complaintDate)
    }));

    return {
      ...this.initialValue,
      driverComplaints: formattedComplaints
    };
  }

  private saveStep2(onSuccess: () => void): void {
    if (this.isReadOnly) {
      onSuccess();
      return;
    }

    const payload = this.getStep2Payload();
    if (!payload || !this.jobSheetId) return;

    const updatePayload = this.buildUpdatePayload(this.initialValue, payload);
    if (!updatePayload.hasChanges) {
      onSuccess();
      return;
    }

    this.jobSheetService.updateJobSheet(this.jobSheetId, updatePayload.changedFields).subscribe({
      next: () => {
        this.initialValue = { ...this.initialValue, ...updatePayload.changedFields };
        onSuccess();
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.uiLabel.transform('errorMessages.failedToUpdateJobSheet', 'Failed to update Job Sheet'));
      }
    });
  }

  private isStep2Valid(): boolean {
    const complaintsGroup = this.jobSheetForm.get('step_complaints');
    if (complaintsGroup && complaintsGroup.invalid) {
      complaintsGroup.markAllAsTouched();
      this.utilityService.showWarn(this.uiLabel.transform('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields correctly.'));
      return false;
    }
    return true;
  }

  // Wizard Navigation Methods
  nextStep(): void {
    if (this.currentStep === 1) {
      if (!this.isStep1Valid()) {
        return;
      }
      this.saveStep1(() => {
        if (this.currentStep < this.totalSteps) {
          this.currentStep++;
          if (this.driverComplaints.length === 0 && !this.isReadOnly) {
            this.addComplaint();
          }
          this.scrollToTop();
          this.cdr.markForCheck();
        }
      });
    } else if (this.currentStep === 2) {
      if (!this.isStep2Valid()) {
        return;
      }
      this.saveStep2(() => {
        if (this.currentStep < this.totalSteps) {
          this.currentStep++;
          this.scrollToTop();
          this.cdr.markForCheck();
        }
      });
    } else {
      if (this.currentStep < this.totalSteps) {
        this.currentStep++;
        this.scrollToTop();
        this.cdr.markForCheck();
      }
    }
  }

  previousStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
      this.scrollToTop();
    }
  }

  goToStep(step: number): void {
    if (step === this.currentStep) return;

    // Only allow navigating forward if current step is validated and saved
    if (this.currentStep === 1 && step > 1) {
      if (!this.isStep1Valid()) {
        return;
      }
      this.saveStep1(() => {
        this.navigateToStep(step);
      });
    } else if (this.currentStep === 2 && step > 2) {
      if (!this.isStep2Valid()) {
        return;
      }
      this.saveStep2(() => {
        this.navigateToStep(step);
      });
    } else {
      this.navigateToStep(step);
    }
  }

  private navigateToStep(step: number): void {
    if (step >= 1 && step <= this.totalSteps) {
      this.currentStep = step;
      if (step === 2 && this.driverComplaints.length === 0 && !this.isReadOnly) {
        this.addComplaint();
      }
      this.scrollToTop();
      this.cdr.markForCheck();
    }
  }

  private isStep1Valid(): boolean {
    const step1Controls = [
      'basic_info.locationId',
      'basic_info.typeId',
      'basic_info.vehicleId',
      'basic_info.workshopType',
      'basic_info.workshopVendorId',
      'basic_info.vehicleInDate',
      'basic_info.kmReading',
      'basic_info.addKmRun',
      'basic_info.expectedCompletionDate',
      'basic_info.supervisorId',
      'basic_info.tyreSupervisorId'
    ];
    let isValid = true;
    step1Controls.forEach(ctrlName => {
      const ctrl = this.jobSheetForm.get(ctrlName);
      if (ctrl) {
        if (ctrl.enabled && ctrl.invalid) {
          ctrl.markAsTouched();
          isValid = false;
        }
      }
    });
    if (!isValid) {
      this.utilityService.showWarn(this.uiLabel.transform('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields correctly.'));
    }
    return isValid;
  }

  private scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  buildUpdatePayload(original: any, current: any) {
    const files = {
      added: [] as any[],
      removed: [] as any[],
      updated: [] as any[]
    };

    const getFileKey = (file: File) =>
      `${file.name}_${file.size}_${file.lastModified}`;

    const isFile = (value: any): value is File =>
      value instanceof File;

    function walk(oldVal: any, newVal: any, path = ''): any {

      // ---------------- FILE ----------------

      if (isFile(oldVal) || isFile(newVal)) {

        // Added
        if (!isFile(oldVal) && isFile(newVal)) {
          files.added.push({
            path,
            file: newVal
          });
          return undefined;
        }

        // Removed
        if (isFile(oldVal) && !isFile(newVal)) {
          files.removed.push({
            path,
            file: oldVal
          });
          return undefined;
        }

        // Same file
        if (
          isFile(oldVal) &&
          isFile(newVal) &&
          getFileKey(oldVal) === getFileKey(newVal)
        ) {
          return undefined;
        }

        // Replaced file
        files.updated.push({
          path,
          oldFile: oldVal,
          newFile: newVal
        });

        return undefined;
      }

      // ---------------- ARRAY ----------------

      if (Array.isArray(oldVal) || Array.isArray(newVal)) {

        const oldArr = Array.isArray(oldVal) ? oldVal : [];
        const newArr = Array.isArray(newVal) ? newVal : [];

        // Special handling for arrays of files
        const oldFiles = oldArr.filter(isFile);
        const newFiles = newArr.filter(isFile);

        if (oldFiles.length || newFiles.length) {

          const oldMap = new Map(
            oldFiles.map(file => [getFileKey(file), file])
          );

          const newMap = new Map(
            newFiles.map(file => [getFileKey(file), file])
          );

          // Added files
          for (const [key, file] of newMap) {
            if (!oldMap.has(key)) {
              files.added.push({
                path,
                file
              });
            }
          }

          // Removed files
          for (const [key, file] of oldMap) {
            if (!newMap.has(key)) {
              files.removed.push({
                path,
                file
              });
            }
          }

          const filesChanged =
            files.added.some(f => f.path === path) ||
            files.removed.some(f => f.path === path);

          return filesChanged ? newArr : undefined;
        }

        let changed = oldArr.length !== newArr.length;

        const max = Math.max(
          oldArr.length,
          newArr.length
        );

        for (let i = 0; i < max && !changed; i++) {

          const diff = walk(
            oldArr[i],
            newArr[i],
            `${path}[${i}]`
          );

          if (diff !== undefined) {
            changed = true;
          }
        }

        // IMPORTANT:
        // If anything inside the array changes,
        // return the entire updated array.
        return changed ? newArr : undefined;
      }

      // ---------------- OBJECT ----------------

      const oldIsObject =
        oldVal &&
        typeof oldVal === 'object';

      const newIsObject =
        newVal &&
        typeof newVal === 'object';

      if (oldIsObject || newIsObject) {

        const result: any = {};
        let changed = false;

        const keys = new Set([
          ...Object.keys(oldVal || {}),
          ...Object.keys(newVal || {})
        ]);

        for (const key of keys) {

          const diff = walk(
            oldVal?.[key],
            newVal?.[key],
            path ? `${path}.${key}` : key
          );

          if (diff !== undefined) {
            result[key] = diff;
            changed = true;
          }
        }

        return changed ? result : undefined;
      }

      // ---------------- PRIMITIVES ----------------

      if (oldVal !== newVal) {
        return newVal;
      }

      return undefined;
    }

    const changedFields =
      walk(original, current) || {};

    return {
      changedFields,
      files,
      hasChanges:
        Object.keys(changedFields).length > 0 ||
        files.added.length > 0 ||
        files.removed.length > 0 ||
        files.updated.length > 0
    };
  }
}
