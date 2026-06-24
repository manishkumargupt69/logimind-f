import { Injectable, signal } from '@angular/core';
import {
  FormBuilder, FormGroup, FormArray, Validators
} from '@angular/forms';
import { inject } from '@angular/core';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';

/**
 * JobSheetFormStore
 *
 * A single, component-scoped (provided at JobSheetFormComponent level) class
 * that owns:
 *  - The root FormGroup and all FormArray accessors
 *  - Sub-forms (pmForm, mechanicForm, materialForm)
 *  - Cross-step shared state (as Angular signals where reactive, plain props elsewhere)
 *  - Step validation logic (validateStep)
 *
 * It does NOT call the facade, router, or utility service for API logic.
 * The parent JobSheetFormComponent injects this store and delegates all
 * API, routing, and toast concerns.
 */
@Injectable()
export class JobSheetFormStore {
  private fb = inject(FormBuilder);
  private utilityService = inject(UtilityService);
  private translationService = inject(TranslationService);
  private t = this.translationService.translate.bind(this.translationService);

  // ── Root form ────────────────────────────────────────────────────────────
  jobSheetForm!: FormGroup;

  // Sub-forms (owned here so step components can bind to them)
  pmForm!: FormGroup;
  mechanicForm!: FormGroup;
  materialForm!: FormGroup;

  // ── Wizard signals ────────────────────────────────────────────────────────
  currentStep = signal<number>(1);
  totalSteps = 6;

  isReadOnly = signal<boolean>(false);
  isEditMode = signal<boolean>(false);
  jobSheetId = signal<string | null>(null);
  initialValue = signal<any>({});

  // ── Cross-step shared state (plain props; set by parent) ─────────────────
  lastKm = 0;
  vehicleNumber = '';
  vehicleTypeName = '';
  modelId: string | null = null;
  vehicleInfo: any = null;
  driverInfo: any = null;
  locationName = '';
  minExpectedCompletionDate: Date | null = null;
  prevJobSheetCompletionDate: string | null = null;
  pmScheduleLoaded = false;
  ormLoadedFromDetail = false;
  previousWorkMap = new Map<string, any>();
  preventiveScheduleDetails: any[] = [];

  get kmRun(): number {
    const currentKm = this.jobSheetForm?.get('basic_info.kmReading')?.value || 0;
    const addKmRun = this.jobSheetForm?.get('basic_info.addKmRun')?.value || 0;
    return Math.max(0, (currentKm + addKmRun) - this.lastKm);
  }

  findScheduleDetail(workItemId: string): any | null {
    for (const schedule of this.preventiveScheduleDetails) {
      const details = schedule.details || [];
      for (const d of details) {
        const id = d.workItemId || d.workItem?.id;
        if (id === workItemId) {
          return d;
        }
      }
    }
    return null;
  }

  calculateDueStatus(
    workItemId: string,
    everyRunKm: number | null,
    periodDays: number | null
  ) {
    let lastJobKmRun: number | null = null;
    let lastJobDate: string | null = null;

    if (workItemId && this.previousWorkMap && this.previousWorkMap.has(workItemId)) {
      const lastWork = this.previousWorkMap.get(workItemId);
      lastJobKmRun = lastWork.kmReading ?? null;
      lastJobDate = lastWork.currentDate || lastWork.createdAt || null;
    }

    return this.calculateDueStatusWithValues(lastJobKmRun, lastJobDate, everyRunKm, periodDays);
  }

  calculateDueStatusWithValues(
    lastJobKmRun: number | null,
    lastJobDate: string | null,
    everyRunKm: number | null,
    periodDays: number | null
  ) {
    const currentKmVal = Number(this.jobSheetForm?.get('basic_info.kmReading')?.value || 0) + 
                         Number(this.jobSheetForm?.get('basic_info.addKmRun')?.value || 0);

    let dueKm: number | null = null;
    let overdueKm: number | null = null;
    let kmDue = false;

    if (everyRunKm && everyRunKm > 0) {
      const lastKm = lastJobKmRun || 0;
      const preventive_km = currentKmVal - lastKm;
      dueKm = lastKm + everyRunKm;
      overdueKm = Math.max(0, preventive_km - everyRunKm);
      kmDue = preventive_km >= everyRunKm;
    }

    let daysDue = false;
    let overdueDays: number | null = null;
    let dueDate: string | null = null;

    if (periodDays && periodDays > 0) {
      const registrationDate = this.vehicleInfo?.registrationDate || null;
      const referenceDate = lastJobDate ? new Date(lastJobDate) : (registrationDate ? new Date(registrationDate) : null);
      if (referenceDate) {
        const today = new Date();
        const daysSinceLastMaint = Math.floor(
          (today.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        daysDue = daysSinceLastMaint >= periodDays;
        overdueDays = Math.max(0, daysSinceLastMaint - periodDays);
        const dueDateObj = new Date(referenceDate);
        dueDateObj.setDate(dueDateObj.getDate() + periodDays);
        dueDate = dueDateObj.toISOString();
      } else {
        daysDue = true;
      }
    }

    const isDue = kmDue || daysDue;

    return {
      lastJobKmRun,
      lastJobDate,
      dueKm,
      dueDate,
      overdueKm,
      overdueDays,
      isDue
    };
  }

  // ── Initialization ────────────────────────────────────────────────────────

  initForm(): void {
    this.initPmForm();
    this.initMechanicForm();
    this.initMaterialForm();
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
        licenseValidTill: [null],
        totalTyres: [null],
        modelName: [null],
        storeId: [null, Validators.required],
        remarks: [null],
      }),
      step_complaints: this.fb.group({
        driverComplaints: this.fb.array([])
      }),
      step_preventive: this.fb.group({
        preventiveMaintenances: this.fb.array([])
      }),
      step_mechanic: this.fb.group({
        mechanics: this.fb.array([])
      }),
      step_material: this.fb.group({
        materials: this.fb.array([])
      })
    });
  }

  initPmForm(): void {
    this.pmForm = this.fb.group({
      workGroupId: [null, Validators.required],
      workItemId: [null, Validators.required],
      remarks: ['']
    });
  }

  initMechanicForm(): void {
    this.mechanicForm = this.fb.group({
      workSubGroupId: [null, Validators.required],
      mechanicId: [null, Validators.required]
    });
  }

  initMaterialForm(): void {
    this.materialForm = this.fb.group({
      workItemId: [null],
      itemGroupId: [null, Validators.required],
      itemSubGroupId: [null, Validators.required],
      itemCode: [null, Validators.required],
      itemName: [''],
      make: [{ value: '', disabled: true }],
      model: [{ value: '', disabled: true }],
      availableQty: [{ value: null, disabled: true }],
      requiredQty: [null, [Validators.required, Validators.min(1)]],
      approvedQty: [{ value: null, disabled: true }],
      issuedQty: [{ value: null, disabled: true }],
      consumedQty: [{ value: null, disabled: true }],
      pendingQty: [{ value: null, disabled: true }],
      uomId: [null],
      uomName: [{ value: '', disabled: true }],
      remarks: [''],
      approvalStatus: ['DRAFT']
    });
  }

  // ── FormArray Accessors ──────────────────────────────────────────────────

  get driverComplaints(): FormArray {
    return this.jobSheetForm.get('step_complaints.driverComplaints') as FormArray;
  }

  get preventiveMaintenances(): FormArray {
    return this.jobSheetForm.get('step_preventive.preventiveMaintenances') as FormArray;
  }

  get mechanics(): FormArray {
    return this.jobSheetForm.get('step_mechanic.mechanics') as FormArray;
  }

  get materials(): FormArray {
    return this.jobSheetForm.get('step_material.materials') as FormArray;
  }

  /**
   * Returns the FormGroup/FormArray for a given step index.
   * Primarily used for targeted validation calls.
   */
  getStep(stepIndex: number) {
    switch (stepIndex) {
      case 1: return this.jobSheetForm.get('basic_info');
      case 2: return this.jobSheetForm.get('step_complaints');
      case 4: return this.jobSheetForm.get('step_preventive');
      case 5: return this.jobSheetForm.get('step_material');
      default: return null;
    }
  }

  // ── Step Validators ──────────────────────────────────────────────────────

  /**
   * Validates the given step. Shows a warning toast on failure.
   * Returns true if valid, false otherwise.
   */
  validateStep(stepIndex: number): boolean {
    switch (stepIndex) {
      case 1: return this.validateStep1();
      case 2: return this.validateStep2();
      case 4: return this.validateStep3();
      case 5: return this.validateStepMaterial();
      default: return true;
    }
  }

  validateStep1(): boolean {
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
      'basic_info.tyreSupervisorId',
      'basic_info.storeId'
    ];
    let isValid = true;
    step1Controls.forEach(ctrlName => {
      const ctrl = this.jobSheetForm.get(ctrlName);
      if (ctrl && ctrl.enabled && ctrl.invalid) {
        ctrl.markAsTouched();
        isValid = false;
      }
    });
    if (!isValid) {
      this.utilityService.showWarn(this.t('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields correctly.'));
    }
    return isValid;
  }

  validateStep2(): boolean {
    const complaintsGroup = this.jobSheetForm.get('step_complaints');
    if (complaintsGroup && complaintsGroup.invalid) {
      complaintsGroup.markAllAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields correctly.'));
      return false;
    }
    return true;
  }

  validateStep3(): boolean {
    const pmArray = this.preventiveMaintenances;
    if (pmArray.length === 0) return true;

    const hasSelected = pmArray.controls.some(ctrl => ctrl.get('selected')?.value === true);
    if (!hasSelected) {
      this.utilityService.showWarn(this.t('errorMessages.pmNoneSelected', 'Please select at least one preventive maintenance item to proceed.'));
      return false;
    }
    if (pmArray.invalid) {
      pmArray.markAllAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields correctly.'));
      return false;
    }
    return true;
  }

  validateStepMaterial(): boolean {
    const materialGroup = this.jobSheetForm.get('step_material');
    if (materialGroup && materialGroup.invalid) {
      materialGroup.markAllAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields correctly.'));
      return false;
    }
    return true;
  }

  isFormValidUpToCurrentStep(): boolean {
    if (!this.jobSheetForm) return false;
    const step = this.currentStep();

    if (step >= 1) {
      const basicInfo = this.jobSheetForm.get('basic_info');
      if (basicInfo && basicInfo.invalid) return false;
    }
    if (step >= 2) {
      const stepComplaints = this.jobSheetForm.get('step_complaints');
      if (stepComplaints && stepComplaints.invalid) return false;
    }
    if (step >= 4) {
      const pmArray = this.preventiveMaintenances;
      if (pmArray && pmArray.length > 0) {
        const hasSelected = pmArray.controls.some(ctrl => ctrl.get('selected')?.value === true);
        if (!hasSelected || pmArray.invalid) return false;
      }
    }
    return true;
  }

  // ── Form enable/disable ──────────────────────────────────────────────────

  setReadOnly(readOnly: boolean): void {
    this.isReadOnly.set(readOnly);
    if (!this.jobSheetForm) return;
    if (readOnly) {
      this.jobSheetForm.disable();
    } else {
      this.jobSheetForm.enable();
    }
  }

  // ── Km validators ────────────────────────────────────────────────────────

  updateCurrentKmValidators(): void {
    const currentKmCtrl = this.jobSheetForm.get('basic_info.kmReading');
    if (currentKmCtrl) {
      currentKmCtrl.setValidators([Validators.required, Validators.min(this.lastKm)]);
      currentKmCtrl.updateValueAndValidity();
    }
  }

  // ── Convenience selected PM getter ───────────────────────────────────────

  get selectedPreventiveMaintenances(): any[] {
    return (this.preventiveMaintenances?.controls || [])
      .filter(ctrl => ctrl.get('selected')?.value === true)
      .map(ctrl => ctrl.value);
  }
}
