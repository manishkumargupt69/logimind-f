import { TranslationService } from '@/core/i18n/translation.service';
import {
  Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef
} from '@angular/core';
import {
  FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, FormsModule
} from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { primeNgModules } from '@/importPrimeNg';
import { UtilityService } from '@/layout/service/utility.service';
import { JobSheetFacadeService, VehicleDropdowType } from './job-sheet-facade.service';
import { buildUpdatePayload } from './job-sheet-utils';
import { StepperComponent } from '@/shared/components/stepper/stepper.component';
import type { StepChangeEvent } from '@/shared/components/stepper/stepper.interfaces';

import type {
  StepConfig, DropdownOption,
  JobSheetVehicleInfo, JobSheetDriverInfo,
  PreventiveDueItem, ComplaintItem,
  WorkItemRow, MaterialItemRow, JobSheetType, JobSheetPayload,
  JobSheetStep1LookupConfig, JobSheetStep1SelectedOptions
} from './job-sheet.interfaces';

@Component({
  selector: 'app-job-sheet-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    primeNgModules,
    StepperComponent,
  ],
  providers: [],
  templateUrl: './job-sheet-form.component.html',
  styleUrl: './job-sheet-form.component.scss'
})
export class JobSheetFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private facade = inject(JobSheetFacadeService);
  private cdr = inject(ChangeDetectorRef);
  private utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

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
    return Math.max(0, (currentKm + addKmRun) - this.lastKm);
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

  onVehicleSelect(event: any, isProgrammatic = false): void {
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

    const isNewForm = !this.isEditMode && !this.viewOnly;
    if (isNewForm) {
      const initialKm = vehicle.initialKm ?? vehicle.initialKilometer ?? 0;
      this.fetchLastKmFromPreviousClosedJobSheet(this.vehicleNumber, initialKm);
    } else {
      if (!this.lastKm) {
        this.lastKm = sheet.lastKm ?? sheet.currentKm ?? vehicle.initialKilometer ?? vehicle.initialKm ?? 0;
      }
      this.updateCurrentKmValidators();
    }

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

  private fetchLastKmFromPreviousClosedJobSheet(vehicleNumber: string, initialKm: number): void {
    if (!vehicleNumber) {
      this.lastKm = initialKm;
      this.updateCurrentKmValidators();
      this.cdr.markForCheck();
      return;
    }

    this.facade.getPreviousClosedJobSheet(vehicleNumber).subscribe({
      next: (data) => {
        if (data && data.length > 0) {
          const prevJobSheet = data[0];
          // Use kmRun as the previous km_run field if it exists
          this.lastKm = prevJobSheet.kmRun ?? initialKm;
        } else {
          // Fallback to initialKm if no previous job sheet is found
          this.lastKm = initialKm;
        }
        this.updateCurrentKmValidators();
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error fetching previous closed job sheet:', err);
        this.lastKm = initialKm;
        this.updateCurrentKmValidators();
        this.cdr.markForCheck();
      }
    });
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
        kmReading: Number(detail.kmReading || 0) - Number(detail.addKmRun || 0),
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
      this.lastKm = detail.prevKmReading ?? detail.lastKm ?? vehicle.initialKilometer ?? vehicle.initialKm ?? 0;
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
          this.onVehicleSelect({ value: matchedSheet }, true);
        }
      }
    }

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
    this.facade.getJobSheetDetail(id).subscribe({
      next: (detail) => {
        this.initialValue = { ...this.initialValue, ...detail };
        this.isEditMode = true;
        this.patchJobSheetForm(this.initialValue);
      },
      error: () => {
        this.utilityService.showError(this.t('errorMessages.failedToLoadDetails', 'Failed to load details'));
      }
    });
  }

  loadLookups(): void {
    this.facade.loadAllLookups().subscribe({
      next: (lookups) => {
        this.locationOptions = lookups.locations;
        this.jobSheetTypeOptions = lookups.jobSheetTypes;
        this.vehicleOptions = lookups.vehicles;
        this.supervisorOptions = lookups.supervisors;
        this.tyreSupervisorOptions = lookups.tyreSupervisors;
        this.jobGroupOptions = lookups.jobGroups;

        const currentVehicleId = this.jobSheetForm.get('basic_info.vehicleId')?.value;
        if (currentVehicleId) {
          const matchedSheet = this.vehicleOptions.find(opt => opt.value === currentVehicleId || opt.value === currentVehicleId?.value);
          if (matchedSheet) {
            this.onVehicleSelect({ value: matchedSheet }, true);
          }
        }

        const selectedBranchId = localStorage.getItem('selectBranchId');
        if (selectedBranchId && !this.jobSheetForm.get('basic_info.locationId')?.value) {
          this.jobSheetForm.patchValue({
            basic_info: { locationId: selectedBranchId }
          });
          const preselectedOpt = this.locationOptions.find(o => o.value === selectedBranchId);
          this.locationName = preselectedOpt?.label || '';
        }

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

  onVehicleFilter(e: any): void {
    this.facade.searchVehicles(e.query).subscribe({
      next: (res) => {
        this.vehicleOptions = res;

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

  private saveStep1(onSuccess: () => void): void {
    if (this.isReadOnly) {
      onSuccess();
      return;
    }

    const payload = this.facade.getStep1Payload(
      this.jobSheetForm.getRawValue(),
      this.initialValue,
      this.locationName,
      this.locationOptions,
      this.jobSheetTypeOptions,
      this.vehicleNumber,
      this.kmRun,
      this.lastKm
    );
    if (!payload) return;

    if (this.isEditMode && this.jobSheetId) {
      const updatePayload = buildUpdatePayload(this.initialValue, payload);
      if (!updatePayload.hasChanges) {
        onSuccess();
        return;
      }
      this.facade.updateJobSheet(this.jobSheetId, updatePayload.changedFields).subscribe({
        next: () => {
          this.initialValue = { ...this.initialValue, ...updatePayload.changedFields };
          onSuccess();
        },
        error: (err) => {
          this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToUpdateJobSheet', 'Failed to update Job Sheet'));
        }
      });
    } else {
      this.facade.addJobSheet(payload).subscribe({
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
          this.utilityService.showSuccess(this.t('successMessages.jobSheetCreated', 'Job Sheet created successfully'));
          onSuccess();
        },
        error: (err) => {
          this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToCreateJobSheet', 'Failed to create Job Sheet'));
        }
      });
    }
  }

  onSubmit(): void {
    if (this.jobSheetForm.invalid && this.currentStep === 1) {
      this.jobSheetForm.markAllAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields correctly.'));
      return;
    }

    if (this.currentStep === 1) {
      this.saveStep1(() => {
        if (this.currentStep === this.totalSteps) {
          this.utilityService.showSuccess(this.t('successMessages.jobSheetSaved', 'Job Sheet saved successfully'));
        }
        this.router.navigate([this.returnUrl?.split("?")?.[0]]);
      });
    } else if (this.currentStep === 2) {
      this.saveStep2(() => {
        if (this.currentStep === this.totalSteps) {
          this.utilityService.showSuccess(this.t('successMessages.jobSheetSaved', 'Job Sheet saved successfully'));
        }
        this.router.navigate([this.returnUrl?.split("?")?.[0]]);
      });
    } else {
      this.utilityService.showSuccess(this.t('successMessages.jobSheetSaved', 'Job Sheet saved successfully'));
      this.router.navigate([this.returnUrl?.split("?")?.[0]]);
    }
  }

  onCancel(): void {
    this.router.navigate([this.returnUrl?.split("?")?.[0]]);
  }

  private saveStep2(onSuccess: () => void): void {
    if (this.isReadOnly) {
      onSuccess();
      return;
    }

    const payload = this.facade.getStep2Payload(this.jobSheetForm.getRawValue(), this.initialValue);
    if (!payload || !this.jobSheetId) return;

    const updatePayload = buildUpdatePayload(this.initialValue, payload);
    if (!updatePayload.hasChanges) {
      onSuccess();
      return;
    }

    this.facade.updateJobSheet(this.jobSheetId, updatePayload.changedFields).subscribe({
      next: () => {
        this.initialValue = { ...this.initialValue, ...updatePayload.changedFields };
        onSuccess();
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToUpdateJobSheet', 'Failed to update Job Sheet'));
      }
    });
  }

  private isStep2Valid(): boolean {
    const complaintsGroup = this.jobSheetForm.get('step_complaints');
    if (complaintsGroup && complaintsGroup.invalid) {
      complaintsGroup.markAllAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields correctly.'));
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

  /**
   * Handles the `stepChange` event from `<app-stepper>`.
   * Validates + saves the current step, then calls `event.proceed(true/false)`
   * so the stepper component knows whether to reflect the navigation.
   */
  onStepChange(event: StepChangeEvent): void {
    this.goToStep(event.to, event.proceed);
  }

  goToStep(step: number, proceed?: (ok: boolean) => void): void {
    const done = (ok: boolean) => {
      if (ok) this.navigateToStep(step);
      proceed?.(ok);
    };

    if (step === this.currentStep) {
      proceed?.(false);
      return;
    }

    if (this.currentStep === 1 && step > 1) {
      if (!this.isStep1Valid()) {
        proceed?.(false);
        return;
      }
      this.saveStep1(() => done(true));
    } else if (this.currentStep === 2 && step > 2) {
      if (!this.isStep2Valid()) {
        proceed?.(false);
        return;
      }
      this.saveStep2(() => done(true));
    } else {
      done(true);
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
      this.utilityService.showWarn(this.t('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields correctly.'));
    }
    return isValid;
  }

  private scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}




