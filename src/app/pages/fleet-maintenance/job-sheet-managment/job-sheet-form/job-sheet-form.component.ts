import {
  Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef
} from '@angular/core';
import {
  FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule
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

@Component({
  selector: 'app-job-sheet-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    primeNgModules,
    UiLabelPipe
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
  vehicleOptions: DropdownOption[] = [];
  workshopTypeOptions: DropdownOption[] = [
    { label: 'Own', value: 'OWN' },
    { label: 'Outside', value: 'OUTSIDE' }
  ];
  supervisorOptions: DropdownOption[] = [];
  tyreSupervisorOptions: DropdownOption[] = [];

  lastKm = 0;
  minExpectedCompletionDate: Date | null = null;
  jobSheetId: string | null = null;

  // Wizard state
  currentStep = 1;
  totalSteps = 5;
  steps: StepConfig[] = [
    { index: 1, label: 'Basic Information', key: 'basic_info' },
    { index: 2, label: 'Complaints', key: 'complaints' },
    { index: 3, label: 'Work Items', key: 'work_items' },
    { index: 4, label: 'Materials', key: 'materials' },
    { index: 5, label: 'Documents', key: 'documents' }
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
    this.setupVehicleChangeListener();
  }

  initForm(): void {
    this.jobSheetForm = this.fb.group({
      locationId: [null, Validators.required],
      jobSheetNo: [{ value: '', disabled: false }],
      jobSheetType: [null, Validators.required],
      vehicleId: [null, Validators.required],
      workshopType: [null, Validators.required],
      workshopId: [null],
      vehicleInDate: [null, Validators.required],
      currentKm: [null, [Validators.required, Validators.min(0)]],
      addKmRun: [null, [Validators.required, Validators.min(0)]],
      expectedCompletionDate: [null, Validators.required],
      supervisorId: [null, Validators.required],
      tyreSupervisorId: [null, Validators.required]
    });
  }

  private resolveNavigationState(): void {
    const routeId = this.route.snapshot.paramMap.get('id');
    const queryId = this.route.snapshot.queryParams['id'];

    if (this.navInfo) {
      this.initialValue = this.navInfo.initialValue || {};
      this.returnUrl = this.navInfo.returnUrl || this.route.snapshot.queryParams['returnUrl'] || '/fleet-maintenance/job-sheet-managment';
      this.viewOnly = !!this.navInfo.viewOnly;
      this.isReadOnly = this.viewOnly;
      this.isEditMode = this.initialValue && Object.keys(this.initialValue).length > 0;

      const id = this.initialValue?.id || routeId || queryId;
      if (id) {
        this.loadDetail(id);
      }
    } else {
      this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/fleet-maintenance/job-sheet-managment';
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
        const detail = res?.data || res || {};
        this.initialValue = detail;
        this.isEditMode = true;

        this.jobSheetForm.patchValue({
          locationId: detail.locationId,
          jobSheetNo: detail.jobSheetNo,
          jobSheetType: detail.jobSheetType,
          vehicleId: detail.vehicleId,
          workshopType: detail.workshopType,
          workshopId: detail.workshopId,
          vehicleInDate: detail.vehicleInDate ? new Date(detail.vehicleInDate) : null,
          currentKm: detail.currentKm,
          addKmRun: detail.addKmRun,
          expectedCompletionDate: detail.expectedCompletionDate ? new Date(detail.expectedCompletionDate) : null,
          supervisorId: detail.supervisorId,
          tyreSupervisorId: detail.tyreSupervisorId
        });

        if (detail.vehicleId) {
          this.onVehicleChange(detail.vehicleId);
        }
        if (detail.vehicleInDate) {
          this.minExpectedCompletionDate = new Date(detail.vehicleInDate);
        }

        if (this.isReadOnly) {
          this.jobSheetForm.disable();
        }

        this.cdr.markForCheck();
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
        if (selectedBranchId && !this.jobSheetForm.get('locationId')?.value) {
          this.jobSheetForm.patchValue({ locationId: selectedBranchId });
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
          value: item.codeValue
        }));
        this.cdr.markForCheck();
      }
    });

    // 3. Vehicles
    this.jobSheetService.searchVehicles().subscribe({
      next: (res) => {
        const data = res?.data?.data || [];
        this.vehicleOptions = data.map((item: any) => ({
          label: item.vehicleNumber || 'Unknown Vehicle',
          value: item.id
        }));
        this.cdr.markForCheck();
      }
    });

    // 4. Supervisors & Tyre Supervisors
    this.loadSupervisors();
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
    this.jobSheetForm.get('workshopType')?.valueChanges.subscribe((val) => {
      const workshopIdCtrl = this.jobSheetForm.get('workshopId');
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
  onVehicleFilter(e: any) {
    this.jobSheetService.searchVehicles(e.query).subscribe({
      next: (res) => {
        const data = res?.data?.data || [];
        this.vehicleOptions = data.map((item: any) => ({
          label: item.nameCode || item.name || 'Unknown Vehicle',
          value: item.id
        }));
        this.cdr.markForCheck();
      }
    });

  }

  setupVehicleChangeListener(): void {
    this.jobSheetForm.get('vehicleId')?.valueChanges.subscribe((vehicleId) => {
      this.onVehicleChange(vehicleId);
    });
  }

  onVehicleChange(vehicleId: string): void {
    if (!vehicleId) {
      this.lastKm = 0;
      this.updateCurrentKmValidators();
      return;
    }

    this.jobSheetService.getLastJobSheetKm(vehicleId).subscribe({
      next: (res) => {
        const jobSheets = res?.data?.data || [];
        if (jobSheets.length > 0 && jobSheets[0].currentKm) {
          this.lastKm = jobSheets[0].currentKm;
          this.updateCurrentKmValidators();
        } else {
          this.jobSheetService.getVehicleDetail(vehicleId).subscribe({
            next: (vRes) => {
              const vehicle = vRes?.data || vRes || {};
              this.lastKm = vehicle.initialKm || 0;
              this.updateCurrentKmValidators();
            },
            error: () => {
              this.lastKm = 0;
              this.updateCurrentKmValidators();
            }
          });
        }
      },
      error: () => {
        this.lastKm = 0;
        this.updateCurrentKmValidators();
      }
    });
  }

  updateCurrentKmValidators(): void {
    const currentKmCtrl = this.jobSheetForm.get('currentKm');
    if (currentKmCtrl) {
      currentKmCtrl.setValidators([Validators.required, Validators.min(this.lastKm)]);
      currentKmCtrl.updateValueAndValidity();
      this.cdr.markForCheck();
    }
  }

  onVehicleInDateSelect(date: Date): void {
    this.minExpectedCompletionDate = date;
    const expectedCtrl = this.jobSheetForm.get('expectedCompletionDate');
    if (expectedCtrl && expectedCtrl.value && new Date(expectedCtrl.value) < date) {
      expectedCtrl.setValue(null);
    }
    this.cdr.markForCheck();
  }

  onSubmit(): void {
    if (this.jobSheetForm.invalid) {
      this.jobSheetForm.markAllAsTouched();
      this.utilityService.showWarn(this.uiLabel.transform('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields correctly.'));
      return;
    }

    const formVal = this.jobSheetForm.getRawValue();
    const payload: Partial<JobSheetPayload> = {
      ...this.initialValue,
      ...formVal,
      status: this.initialValue?.status || 'DRAFT'
    };

    if (this.isEditMode && this.jobSheetId) {
      this.jobSheetService.updateJobSheet(this.jobSheetId, payload).subscribe({
        next: () => {
          this.utilityService.showSuccess(this.uiLabel.transform('successMessages.jobSheetUpdated', 'Job Sheet updated successfully'));
          this.router.navigate([this.returnUrl]);
        },
        error: (err) => {
          this.utilityService.showError(err?.error?.message || this.uiLabel.transform('errorMessages.failedToUpdateJobSheet', 'Failed to update Job Sheet'));
        }
      });
    } else {
      this.jobSheetService.addJobSheet(payload).subscribe({
        next: () => {
          this.utilityService.showSuccess(this.uiLabel.transform('successMessages.jobSheetCreated', 'Job Sheet created successfully'));
          this.router.navigate([this.returnUrl]);
        },
        error: (err) => {
          this.utilityService.showError(err?.error?.message || this.uiLabel.transform('errorMessages.failedToCreateJobSheet', 'Failed to create Job Sheet'));
        }
      });
    }
  }

  onCancel(): void {
    this.router.navigate([this.returnUrl]);
  }

  // Wizard Navigation Methods
  nextStep(): void {
    if (this.currentStep === 1) {
      if (!this.isStep1Valid()) {
        return;
      }
    }
    if (this.currentStep < this.totalSteps) {
      this.currentStep++;
      this.scrollToTop();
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
    if (this.currentStep === 1 && step > 1) {
      if (!this.isStep1Valid()) {
        return;
      }
    }
    if (step >= 1 && step <= this.totalSteps) {
      this.currentStep = step;
      this.scrollToTop();
    }
  }

  private isStep1Valid(): boolean {
    const step1Controls = [
      'locationId',
      'jobSheetType',
      'vehicleId',
      'workshopType',
      'workshopId',
      'vehicleInDate',
      'currentKm',
      'addKmRun',
      'expectedCompletionDate',
      'supervisorId',
      'tyreSupervisorId'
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
}
