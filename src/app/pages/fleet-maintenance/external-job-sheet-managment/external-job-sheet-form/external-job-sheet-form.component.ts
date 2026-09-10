import {
  Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, FormsModule
} from '@angular/forms';
import { Router } from '@angular/router';
import { primeNgModules } from '@/importPrimeNg';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { StepperComponent } from '@/shared/components/stepper/stepper.component';
import type { StepChangeEvent } from '@/shared/components/stepper/stepper.interfaces';
import type { StepItem } from '@/shared/components/stepper/stepper.interfaces';

import { ExternalJobSheetService } from '../external-job-sheet.service';
import { ExtJsStep1BasicInfoComponent } from './steps/step1-basic-info/ext-js-step1-basic-info.component';
import { ExtJsStep2ComplaintsComponent } from './steps/step2-driver-complaints/ext-js-step2-complaints.component';
import { ExtJsStep3WorkListComponent } from './steps/step3-work-list/ext-js-step3-work-list.component';
import { ExtJsStep4MaterialUsedComponent } from './steps/step4-material-used/ext-js-step4-material-used.component';
import { ExtJsStep5DocumentUploadComponent } from './steps/step5-document-upload/ext-js-step5-document-upload.component';
import { ExtJsStep6ReviewComponent } from './steps/step6-review/ext-js-step6-review.component';

@Component({
  selector: 'app-external-job-sheet-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule, primeNgModules,
    StepperComponent,
    ExtJsStep1BasicInfoComponent,
    ExtJsStep2ComplaintsComponent,
    ExtJsStep3WorkListComponent,
    ExtJsStep4MaterialUsedComponent,
    ExtJsStep5DocumentUploadComponent,
    ExtJsStep6ReviewComponent,
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './external-job-sheet-form.component.html',
  styleUrl: './external-job-sheet-form.component.scss',
})
export class ExternalJobSheetFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private service = inject(ExternalJobSheetService);
  private cdr = inject(ChangeDetectorRef);
  private utilityService = inject(UtilityService);
  private translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  // ── State ─────────────────────────────────────────────────────────────────
  currentStep = 1;
  readonly totalSteps = 6;
  isReadOnly = false;
  isEditMode = false;
  isSaving = false;
  jobSheetId: string | null = null;
  initialValue: any = null;
  returnUrl = '/fleet-maintenance/external-job-sheet';
  existingFiles: any[] = [];

  // Dropdown selected option data (for lazy-dropdown pre-fill)
  selectedTypeOption: any = null;
  selectedVehicleOption: any = null;
  selectedWorkshopOption: any = null;

  // Vehicle / driver info (populated on vehicle select)
  vehicleInfo: any = null;
  driverInfo: any = null;

  // ── Steps Config ──────────────────────────────────────────────────────────
  readonly steps: StepItem[] = [
    { label: this.t('label.basicInfo', 'Basic Information'),    icon: 'pi pi-truck' },
    { label: this.t('label.driverComplaints', 'Driver Complaints'), icon: 'pi pi-comment' },
    { label: this.t('label.workList', 'Work List'),             icon: 'pi pi-shield' },
    { label: this.t('label.materialUsed', 'Material Used'),     icon: 'pi pi-box' },
    { label: this.t('label.documents', 'Documents'),            icon: 'pi pi-file' },
    { label: this.t('label.reviewAndSubmit', 'Review & Submit'), icon: 'pi pi-check-circle' },
  ];

  // ── Main Form ─────────────────────────────────────────────────────────────
  mainForm!: FormGroup;

  get basicInfoGroup(): FormGroup { return this.mainForm.get('basic_info') as FormGroup; }
  get complaints(): FormArray { return this.mainForm.get('step_complaints.complaints') as FormArray; }
  get workItems(): FormArray { return this.mainForm.get('step_work_list.workItems') as FormArray; }
  get materials(): FormArray { return this.mainForm.get('step_material.materials') as FormArray; }
  get documentGroup(): FormGroup { return this.mainForm.get('step_document') as FormGroup; }

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this._buildForm();
    const navInfo = (this.router as any)?.lastSuccessfulNavigation?.extras?.info
      ?? history.state?.info;
    if (navInfo) {
      this.initialValue = navInfo.initialValue || null;
      this.returnUrl = navInfo.returnUrl || this.returnUrl;
      this.isReadOnly = navInfo.viewOnly === true;
    }
    if (this.initialValue?.id) {
      this.isEditMode = true;
      this.jobSheetId = this.initialValue.id;
      this._loadDetail(this.initialValue.id);
    }
    this.cdr.markForCheck();
  }

  // ── Form Builder ──────────────────────────────────────────────────────────
  private _buildForm(): void {
    this.mainForm = this.fb.group({
      basic_info: this.fb.group({
        typeId:                  [null, Validators.required],
        vehicleId:               [null, Validators.required],
        workshopVendorId:        [null, Validators.required],
        vehicleInDate:           [null, Validators.required],
        kmReading:               [null, Validators.required],
        driverName:              [{ value: '', disabled: true }],
        licenseNumber:           [{ value: '', disabled: true }],
        licenseValidTill:        [{ value: '', disabled: true }],
        remarks:                 [''],
      }),
      step_complaints: this.fb.group({
        complaints: this.fb.array([]),
      }),
      step_work_list: this.fb.group({
        workItems: this.fb.array([]),
      }),
      step_material: this.fb.group({
        materials: this.fb.array([]),
      }),
      step_document: this.fb.group({
        attachments: [[]],
      }),
    });
  }

  // ── Load Detail for Edit/View ─────────────────────────────────────────────
  private _loadDetail(id: string): void {
    this.service.getDetail(id).subscribe({
      next: (res: any) => {
        const data = res?.data || res;
        this._patchForm(data);
        this.cdr.markForCheck();
      },
      error: () => this.utilityService.showError(this.t('errorMessages.loadFailed', 'Failed to load details.'))
    });
  }

  private _patchForm(data: any): void {
    // Basic info
    this.basicInfoGroup.patchValue({
      typeId:                 data.typeId || null,
      vehicleId:              data.vehicleId || null,
      workshopVendorId:       data.workshopVendorId || null,
      vehicleInDate:          data.vehicleInDate ? new Date(data.vehicleInDate) : null,
      kmReading:              data.kmReading ?? null,
      driverName:             data.driverName || '',
      licenseNumber:          data.licenseNumber || '',
      remarks:                data.remarks || '',
    }, { emitEvent: false });

    // Pre-fill selected option data for lazy dropdowns
    if (data.type) {
      this.selectedTypeOption = { value: data.typeId, label: data.type?.codeValue || '' };
    }
    if (data.vehicle) {
      this.selectedVehicleOption = { value: data.vehicleId, label: data.vehicle?.vehicleNumber || '' };
      this.vehicleInfo = { vehicleNumber: data.vehicle?.vehicleNumber, model: data.vehicle?.model?.modelName };
    }
    if (data.workshopVendor) {
      this.selectedWorkshopOption = { value: data.workshopVendorId, label: data.workshopVendor?.nameCode || '' };
    }

    // Complaints
    const complaintsArr = this.complaints;
    while (complaintsArr.length) complaintsArr.removeAt(0);
    (data.driverComplaints || []).forEach((c: any) => {
      complaintsArr.push(this.fb.group({
        workGroupId:   [c.workGroupId || null],
        workGroupName: [c.workGroupName || ''],
        workItemId:    [c.workItemId || null],
        workItemIds:   [[c.workItemId].filter(Boolean)],
        workItemName:  [c.workItemName || ''],
        complaint:     [c.complaint || '', Validators.required],
        actionRemarks: [c.actionRemarks || ''],
        moveToWorkList:[c.moveToWorkList || false],
      }));
    });

    // Work Items
    const workItemsArr = this.workItems;
    while (workItemsArr.length) workItemsArr.removeAt(0);
    (data.workItems || []).forEach((w: any) => {
      workItemsArr.push(this.fb.group({
        workGroupId:   [w.workGroupId || null],
        workGroupName: [w.workGroupName || ''],
        workItemId:    [w.workItemId || null, Validators.required],
        workItemName:  [w.workItemName || ''],
        remarks:       [w.remarks || ''],
      }));
    });

    // Materials
    const materialsArr = this.materials;
    while (materialsArr.length) materialsArr.removeAt(0);
    (data.materialUsed || []).forEach((m: any) => {
      materialsArr.push(this.fb.group({
        itemSubGroupId:   [m.itemSubGroupId || null, Validators.required],
        itemSubGroupName: [m.itemSubGroupName || ''],
        itemId:           [m.itemId || null, Validators.required],
        itemName:         [m.itemName || ''],
        uom:              [m.uom || ''],
        usedQty:          [m.usedQty ?? null, [Validators.required, Validators.min(0.01)]],
        amount:           [m.amount ?? null],
      }));
    });

    // Existing files
    this.existingFiles = data.attachments || [];
  }

  // ── Step Navigation ───────────────────────────────────────────────────────
  onStepChange(event: StepChangeEvent): void {
    if (event.to < event.from) {
      event.proceed(true);
      this.currentStep = event.to;
      this.cdr.markForCheck();
      return;
    }
    if (this._validateCurrentStep()) {
      event.proceed(true);
      this.currentStep = event.to;
    } else {
      event.proceed(false);
    }
    this.cdr.markForCheck();
  }

  private _validateCurrentStep(): boolean {
    switch (this.currentStep) {
      case 1:
        this.basicInfoGroup.markAllAsTouched();
        return this.basicInfoGroup.valid;
      default:
        return true;
    }
  }

  onBack(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
      this.cdr.markForCheck();
    } else {
      this.router.navigateByUrl(this.returnUrl);
    }
  }

  onNext(): void {
    if (this.currentStep < this.totalSteps) {
      if (this._validateCurrentStep()) {
        this.currentStep++;
        this.cdr.markForCheck();
      }
    }
  }

  // ── Vehicle Select ────────────────────────────────────────────────────────
  onVehicleSelect(option: any): void {
    const vehicle = option?.vehicle || option;
    this.vehicleInfo = {
      vehicleNumber: vehicle?.vehicleNumber,
      model: vehicle?.model?.modelName || '',
      totalTyres: vehicle?.totalTyres,
      tripSheetNo: vehicle?.activeTripSheet?.tripSheetNumber || vehicle?.activeTripSheetNo || '',
      tripSheetStatus: vehicle?.activeTripSheet?.status?.codeValue || vehicle?.activeTripSheetStatus || ''
    };
    this.basicInfoGroup.patchValue({
      driverName:      vehicle?.driver?.nameCode || vehicle?.driver?.name || '',
      licenseNumber:   vehicle?.driver?.licenseNumber || '',
      licenseValidTill:vehicle?.driver?.licenseValidTill || '',
    }, { emitEvent: false });
    this.cdr.markForCheck();

    if (vehicle?.vehicleNumber) {
      this.service.getLastTripSheetForVehicle(vehicle.vehicleNumber).subscribe({
        next: (res: any) => {
          const tripSheet = res?.data?.data?.[0];
          if (tripSheet) {
            this.vehicleInfo = {
              ...this.vehicleInfo,
              tripSheetNo: tripSheet.tripSheetNumber || '',
              tripSheetStatus: tripSheet.status?.codeValue || ''
            };

            const driver = tripSheet.driver || {};
            if (driver.nameCode || driver.driverCode || driver.name || driver.employeeCode) {
              this.basicInfoGroup.patchValue({
                driverName:      driver.nameCode || driver.driverCode || driver.name || driver.employeeCode || this.basicInfoGroup.get('driverName')?.value,
                licenseNumber:   driver.licenseNumber || driver.licenceNumber || this.basicInfoGroup.get('licenseNumber')?.value,
                licenseValidTill:driver.licenseValidTill || driver.licenceValidTill || this.basicInfoGroup.get('licenseValidTill')?.value,
              }, { emitEvent: false });
            }
            this.cdr.markForCheck();
          }
        }
      });
    }
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  onSubmit(): void {
    this.mainForm.markAllAsTouched();
    this.basicInfoGroup.markAllAsTouched();
    if (this.basicInfoGroup.invalid) {
      this.utilityService.showWarn(this.t('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields in Step 1.'));
      this.currentStep = 1;
      this.cdr.markForCheck();
      return;
    }

    this.isSaving = true;
    this.cdr.markForCheck();

    const payload = this._buildPayload();

    const request$ = this.isEditMode && this.jobSheetId
      ? this.service.update(this.jobSheetId, payload)
      : this.service.add(payload);

    request$.subscribe({
      next: () => {
        this.utilityService.showSuccess(
          this.isEditMode
            ? this.t('successMessages.recordUpdated', 'External Job Sheet updated successfully.')
            : this.t('successMessages.recordCreated', 'External Job Sheet created successfully.')
        );
        this.router.navigateByUrl(this.returnUrl);
      },
      error: () => {
        this.utilityService.showError(this.t('errorMessages.saveFailed', 'Failed to save. Please try again.'));
        this.isSaving = false;
        this.cdr.markForCheck();
      }
    });
  }

  onCancel(): void {
    this.router.navigateByUrl(this.returnUrl);
  }

  private _buildPayload(): any {
    const bi = this.basicInfoGroup.getRawValue();

    const formatDate = (d: any): string | null => {
      if (!d) return null;
      return d instanceof Date ? d.toISOString() : d;
    };

    return {
      typeId:                bi.typeId,
      vehicleId:             bi.vehicleId,
      workshopVendorId:      bi.workshopVendorId,
      vehicleInDate:         formatDate(bi.vehicleInDate),
      kmReading:             bi.kmReading,
      remarks:               bi.remarks || null,
      driverComplaints: this.complaints.getRawValue().map((c: any, i: number) => ({
        lineNo:        i + 1,
        workGroupId:   c.workGroupId || null,
        workItemId:    c.workItemId || null,
        complaint:     c.complaint,
        actionRemarks: c.actionRemarks || null,
        moveToWorkList:c.moveToWorkList || false,
      })),
      workItems: this.workItems.getRawValue().map((w: any, i: number) => ({
        lineNo:      i + 1,
        workGroupId: w.workGroupId || null,
        workItemId:  w.workItemId,
        remarks:     w.remarks || null,
      })),
      materialUsed: this.materials.getRawValue().map((m: any, i: number) => ({
        lineNo:         i + 1,
        itemSubGroupId: m.itemSubGroupId,
        itemId:         m.itemId,
        usedQty:        m.usedQty,
        amount:         m.amount || null,
      })),
      attachments: this.documentGroup.get('attachments')?.value || [],
    };
  }
}
