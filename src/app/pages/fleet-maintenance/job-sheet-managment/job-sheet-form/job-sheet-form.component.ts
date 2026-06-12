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
import { buildUpdatePayload, formatToISODate } from './job-sheet-utils';
import { StepperComponent } from '@/shared/components/stepper/stepper.component';
import type { StepChangeEvent } from '@/shared/components/stepper/stepper.interfaces';
import { FileUploadComponent, FileUploadConfig } from '@/shared/components/file-upload/file-upload.component';

import type {
  StepConfig, DropdownOption,
  JobSheetVehicleInfo, JobSheetDriverInfo,
  PreventiveDueItem, ComplaintItem,
  WorkItemRow, MaterialItemRow, JobSheetType, JobSheetPayload,
  JobSheetStep1LookupConfig, JobSheetStep1SelectedOptions,
  PreventiveMaintenanceItem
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
  workGroupOptions: DropdownOption[] = [];

  lastKm = 0;
  minExpectedCompletionDate: Date | null = null;
  jobSheetId: string | null = null;
  vehicleInfo: any = null;
  driverInfo: any = null;
  locationName = '';
  vehicleNumber = '';
  vehicleTypeName = ''; // store the vehicleType name for PM schedule lookup

  // Step 3 state
  pmLoading = false;
  pmScheduleLoaded = false;
  workItemOptions: DropdownOption[] = [];
  showPmFormPanel = false;
  pmForm!: FormGroup;
  editingPmIndex: number | null = null;
  filteredDialogWorkItemOptions: DropdownOption[] = [];

  // ORM state
  ormLoading = false;
  ormList: any[] = [];
  ormVerifyingIds = new Set<string>();
  ormLoadedFromDetail = false;
  prevJobSheetCompletionDate: string | null = null;
  ormFileUploadConfig: FileUploadConfig = {
    showPreview: true,
    showDownload: true,
    showDelete: false,
    viewMode: 'both',
    groupByDocumentType: true
  };

  get kmRun(): number {
    const currentKm = this.jobSheetForm?.get('basic_info.kmReading')?.value || 0;
    const addKmRun = this.jobSheetForm?.get('basic_info.addKmRun')?.value || 0;
    return Math.max(0, (currentKm + addKmRun) - this.lastKm);
  }

  // Wizard state
  currentStep = 1;
  totalSteps = 7;
  steps: StepConfig[] = [
    { index: 1, label: 'Vehicle & Job Details', key: 'basic_info', icon: 'pi pi-truck' },
    { index: 2, label: 'Driver Complaints', key: 'step_complaints', icon: 'pi pi-comment' },
    { index: 3, label: 'On-Road Maintenance', key: 'step_orm', icon: 'pi pi-exclamation-triangle' },
    { index: 4, label: 'Preventive Maintenance', key: 'step_preventive', icon: 'pi pi-shield' },
    { index: 5, label: 'Material Requirements', key: 'step_material', icon: 'pi pi-box' },
    { index: 6, label: 'Work Execution', key: 'step_work', icon: 'pi pi-wrench' },
    { index: 7, label: 'Review & Submit', key: 'step_review', icon: 'pi pi-check-circle' }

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
    this.initPmForm();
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
      }),
      step_preventive: this.fb.group({
        preventiveMaintenances: this.fb.array([])
      })
    })
  }

  get driverComplaints(): FormArray {
    return this.jobSheetForm.get('step_complaints.driverComplaints') as FormArray;
  }

  get preventiveMaintenances(): FormArray {
    return this.jobSheetForm.get('step_preventive.preventiveMaintenances') as FormArray;
  }

  addPmItem(item?: any): void {
    const workGroupName = item?.workGroupName || item?.workGroup?.itemWorkSubGroup?.codeValue || item?.workGroup?.description || '';
    const workItemName = item?.workItemName || item?.workItem?.nameCode || item?.workItem?.itemName || '';
    const everyRunKm = item?.everyRunKm !== undefined && item?.everyRunKm !== null ? item.everyRunKm : (item?.scheduleDetail?.everyRunKm || null);
    const periodDays = item?.periodDays !== undefined && item?.periodDays !== null ? item.periodDays : (item?.scheduleDetail?.periodDays || null);
    const mandatory = item?.mandatory !== undefined && item?.mandatory !== null ? item.mandatory : (item?.scheduleDetail?.mandatory || false);

    const group = this.fb.group({
      id: [item?.id || null],
      lineNo: [item?.lineNo || (this.preventiveMaintenances.length + 1)],
      selected: [item?.selected ?? true],
      additional: [item?.additional ?? false],
      scheduleDetailId: [item?.scheduleDetailId || null],
      workGroupId: [item?.workGroupId || null, Validators.required],
      workItemId: [item?.workItemId || null, Validators.required],
      lastJobDate: [item?.lastJobDate || null],
      lastJobKmRun: [item?.lastJobKmRun || null],
      dueKm: [item?.dueKm || null],
      dueDate: [item?.dueDate || null],
      overdueKm: [item?.overdueKm || null],
      overdueDays: [item?.overdueDays || null],
      remarks: [item?.remarks || ''],
      // display-only (not sent to API)
      workGroupName: [workGroupName],
      workItemName: [workItemName],
      everyRunKm: [everyRunKm],
      periodDays: [periodDays],
      mandatory: [mandatory]
    });
    this.preventiveMaintenances.push(group);
    this.cdr.markForCheck();
  }

  removePmItem(index: number): void {
    if (this.isReadOnly) return;
    this.preventiveMaintenances.removeAt(index);
    this.preventiveMaintenances.controls.forEach((ctrl, idx) => {
      ctrl.get('lineNo')?.setValue(idx + 1);
    });
    this.cdr.markForCheck();
  }

  initPmForm(): void {
    this.pmForm = this.fb.group({
      workGroupId: [null, Validators.required],
      workItemId: [null, Validators.required],
      remarks: ['']
    });
  }

  openAddPmDialog(): void {
    if (this.isReadOnly) return;
    this.editingPmIndex = null;
    this.pmForm.reset();
    this.filteredDialogWorkItemOptions = [];
    this.showPmFormPanel = true;
    this.cdr.markForCheck();
  }

  openEditPmDialog(index: number): void {
    if (this.isReadOnly) return;
    this.editingPmIndex = index;
    const ctrl = this.preventiveMaintenances.at(index);
    this.pmForm.patchValue({
      workGroupId: ctrl.get('workGroupId')?.value,
      workItemId: ctrl.get('workItemId')?.value,
      remarks: ctrl.get('remarks')?.value
    });
    this.onDialogWorkGroupChange(true); // populate filtered items
    this.showPmFormPanel = true;
    this.cdr.markForCheck();
  }

  closePmDialog(): void {
    this.showPmFormPanel = false;
    this.pmForm.reset();
    this.cdr.markForCheck();
  }

  onDialogWorkGroupChange(isInit = false): void {
    const selectedGroupId = this.pmForm.get('workGroupId')?.value;
    if (!selectedGroupId) {
      this.filteredDialogWorkItemOptions = [];
      if (!isInit) {
        this.pmForm.get('workItemId')?.setValue(null);
      }
      this.cdr.markForCheck();
      return;
    }
    this.facade.getItemsByWorkGroup(selectedGroupId).subscribe({
      next: (options) => {
        this.filteredDialogWorkItemOptions = options;
        if (!isInit) {
          this.pmForm.get('workItemId')?.setValue(null);
        }
        this.cdr.markForCheck();
      }
    });
  }

  onDialogWorkItemFilter(event: any): void {
    const search = event?.filter || '';
    const selectedGroupId = this.pmForm.get('workGroupId')?.value;
    if (!selectedGroupId) return;

    this.facade.getItemsByWorkGroup(selectedGroupId, search).subscribe({
      next: (options) => {
        this.filteredDialogWorkItemOptions = options;
        this.cdr.markForCheck();
      }
    });
  }

  savePmDialog(): void {
    if (this.pmForm.invalid) return;

    const formVal = this.pmForm.value;
    const workGroupOpt = this.workGroupOptions.find(o => o.value === formVal.workGroupId);
    const workItemOpt = this.filteredDialogWorkItemOptions.find(o => o.value === formVal.workItemId) || this.workItemOptions.find(o => o.value === formVal.workItemId);

    const pmData: PreventiveMaintenanceItem = {
      selected: true,
      additional: true,
      workGroupId: formVal.workGroupId,
      workGroupName: workGroupOpt?.label || '',
      workItemId: formVal.workItemId,
      workItemName: workItemOpt?.label || '',
      remarks: formVal.remarks || '',
      lineNo: this.editingPmIndex !== null ? (this.editingPmIndex + 1) : (this.preventiveMaintenances.length + 1),
      scheduleDetailId: null,
      lastJobDate: null,
      lastJobKmRun: null,
      dueKm: null,
      dueDate: null,
      overdueKm: null,
      overdueDays: null
    };

    if (this.editingPmIndex !== null) {
      const ctrl = this.preventiveMaintenances.at(this.editingPmIndex);
      ctrl.patchValue(pmData);
    } else {
      this.addPmItem(pmData);
    }

    this.closePmDialog();
    this.cdr.markForCheck();
  }

  private isStep3Valid(): boolean {
    const pmArray = this.preventiveMaintenances;
    if (pmArray.length === 0) {
      this.utilityService.showWarn(this.t('errorMessages.pmListEmpty', 'Preventive Maintenance list cannot be empty. Select or add at least one item.'));
      return false;
    }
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

  /**
   * Loads PM schedule from API when entering step 3 for the first time
   * (i.e., when the PM array is empty and we're not in read-only mode).
   */
  loadPmScheduleIfNeeded(): void {
    if (this.pmScheduleLoaded || this.preventiveMaintenances.length > 0) return;

    const vehicleOpt = this.vehicleOptions.find(
      opt => opt.value === this.jobSheetForm.get('basic_info.vehicleId')?.value
    ) || this.selectedVehicleOption;

    const vehicleTypeName: string =
      (vehicleOpt as any)?.vehicle?.vehicleType?.vehicleType ||
      this.vehicleTypeName ||
      '';

    if (!vehicleTypeName) {
      this.pmScheduleLoaded = true;
      return;
    }

    const registrationDate: string | null = (vehicleOpt as any)?.vehicle?.registrationDate || null;

    this.pmLoading = true;
    this.cdr.markForCheck();

    this.facade.getPreventiveScheduleForVehicle(
      vehicleTypeName,
      this.vehicleNumber,
      this.kmRun,
      registrationDate
    ).subscribe({
      next: (items) => {
        this.preventiveMaintenances.clear();
        items.forEach(item => this.addPmItem(item));
        this.pmScheduleLoaded = true;
        this.pmLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.pmScheduleLoaded = true;
        this.pmLoading = false;
        this.cdr.markForCheck();
      }
    });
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
      workGroupId: [complaint?.workGroupId || null, Validators.required],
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
      this.vehicleTypeName = '';
      this.pmScheduleLoaded = false;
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
    // Capture vehicleType name for PM schedule lookup
    this.vehicleTypeName = sheet.vehicle?.vehicleType?.vehicleType || sheet.vehicleType || '';
    // Reset PM loaded flag when vehicle changes
    if (!isProgrammatic) {
      this.pmScheduleLoaded = false;
      this.preventiveMaintenances.clear();
      // Reset ORM detail flag so the search API is called for the new vehicle
      this.ormLoadedFromDetail = false;
      this.ormList = [];
    }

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
      const initialKm = vehicle.initialKm ?? vehicle.initialKilometer ?? 0;
      this.fetchLastKmFromPreviousClosedJobSheet(this.vehicleNumber, initialKm);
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
      this.prevJobSheetCompletionDate = null;
      this.updateCurrentKmValidators();
      this.cdr.markForCheck();
      return;
    }

    this.facade.getPreviousClosedJobSheet(vehicleNumber).subscribe({
      next: (data) => {
        if (data && data.length > 0) {
          const prevJobSheet = data[0];
          // Use kmRun as the previous km_run field if it exists
          if (!this.isEditMode && !this.viewOnly) {
            this.lastKm = prevJobSheet.kmRun ?? initialKm;
          }
          this.prevJobSheetCompletionDate = prevJobSheet.actualCompletionDate || null;
        } else {
          // Fallback to initialKm if no previous job sheet is found
          if (!this.isEditMode && !this.viewOnly) {
            this.lastKm = initialKm;
          }
          this.prevJobSheetCompletionDate = null;
        }
        this.updateCurrentKmValidators();
        this.loadOrmsIfNeeded();
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error fetching previous closed job sheet:', err);
        if (!this.isEditMode && !this.viewOnly) {
          this.lastKm = initialKm;
        }
        this.prevJobSheetCompletionDate = null;
        this.updateCurrentKmValidators();
        this.loadOrmsIfNeeded();
        this.cdr.markForCheck();
      }
    });
  }

  loadOrmsIfNeeded(): void {
    // If ORM data was already loaded from the job sheet detail API, skip the search call
    if (this.ormLoadedFromDetail) {
      return;
    }

    const rawVehicleId = this.jobSheetForm.get('basic_info.vehicleId')?.value;
    const vehicleId = rawVehicleId && typeof rawVehicleId === 'object' ? rawVehicleId.value : rawVehicleId;

    if (!vehicleId) {
      this.ormList = [];
      this.cdr.markForCheck();
      return;
    }

    this.ormLoading = true;
    this.cdr.markForCheck();

    this.facade.getOrmsForVehicle(vehicleId, this.prevJobSheetCompletionDate).subscribe({
      next: (orms) => {
        this.ormList = (orms || []).map((orm: any) => ({
          ...orm,
          ormType: orm.ormType && typeof orm.ormType === 'object' ? orm.ormType.codeValue : orm.ormType,
          ormNature: orm.ormNature && typeof orm.ormNature === 'object' ? orm.ormNature.codeValue : orm.ormNature,
          ormStatus: orm.status && typeof orm.status === 'object' ? orm.status.codeValue : orm.ormStatus
        }));
        this.ormLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error loading ORMs:', err);
        this.ormList = [];
        this.ormLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private getMappedOrms(): any[] {
    return this.ormList.map((orm: any) => ({
      ormId: orm.ormId || orm.id || null,
      ormNumber: orm.ormNumber || null,
      ormType: orm.ormType && typeof orm.ormType === 'object' ? orm.ormType.codeValue : (orm.ormType || null),
      ormNature: orm.ormNature && typeof orm.ormNature === 'object' ? orm.ormNature.codeValue : (orm.ormNature || null),
      ormPlace: orm.ormPlace || null,
      ormStatus: orm.status && typeof orm.status === 'object' ? orm.status.codeValue : (orm.ormStatus || null),
      ormDate: formatToISODate(orm.ormDate),
      approvedAmount: orm.approvedAmount != null ? Number(orm.approvedAmount) : null,
      requestedAmount: orm.requestedAmount != null ? Number(orm.requestedAmount) : null,
      driverComments: orm.driverComments || null,
      remarks: orm.remarks || null,
      fleetSupervisorRemarks: orm.fleetSupervisorRemarks || null,
      maintenanceSupervisorRemarks: orm.maintenanceSupervisorRemarks || null,
      verificationDate: formatToISODate(orm.verificationDate),
      verifiedBy: orm.verifiedBy || null,
      verificationRemarks: orm.verificationRemarks || null,
    }));
  }

  verifyOrmItem(orm: any): void {
    const id = orm.ormId || orm.id;
    if (!id || this.ormVerifyingIds.has(id)) return;

    this.ormVerifyingIds.add(id);
    this.cdr.markForCheck();

    this.facade.verifyOrm(id).subscribe({
      next: (verificationData) => {
        // Update the ORM in the list in-place with verification data
        const idx = this.ormList.findIndex(o => (o.ormId || o.id) === id);
        if (idx !== -1) {
          this.ormList = [
            ...this.ormList.slice(0, idx),
            {
              ...this.ormList[idx],
              verifiedById: verificationData.verifiedById,
              verifiedBy: verificationData.verifiedBy,
              verificationRemarks: verificationData.verificationRemarks,
              approvedAmount: verificationData.approvedAmount,
              verificationDate: verificationData.verificationDate || new Date().toISOString()
            },
            ...this.ormList.slice(idx + 1)
          ];
        }
        this.ormVerifyingIds.delete(id);
        this.utilityService.showSuccess(this.t('successMessages.ormVerified', 'ORM verified successfully'));
        this.cdr.markForCheck(); // Instantly update the UI state to show Verified

        // If the job sheet has already been saved/created, immediately update it with the verified ORM details
        if (this.jobSheetId) {
          const mappedOrms = this.getMappedOrms();
          this.facade.updateJobSheet(this.jobSheetId, { ormDetails: mappedOrms }).subscribe({
            next: () => {
              // Merge mappedOrms back into this.ormList to retain original properties (like id)
              this.ormList = this.ormList.map((o, i) => ({
                ...o,
                ...mappedOrms[i]
              }));
              this.initialValue = { ...this.initialValue, ormDetails: mappedOrms };
              this.cdr.markForCheck();
            },
            error: (err) => {
              console.error('Failed to sync verified ORM to Job Sheet:', err);
              this.cdr.markForCheck();
            }
          });
        }
      },
      error: (err) => {
        this.ormVerifyingIds.delete(id);
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.ormVerifyFailed', 'Failed to verify ORM'));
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
      this.vehicleTypeName = vehicle.vehicleType?.vehicleType || detail.vehicleType?.vehicleType || '';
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

      const initialKm = vehicle.initialKm ?? vehicle.initialKilometer ?? 0;
      this.fetchLastKmFromPreviousClosedJobSheet(this.vehicleNumber, initialKm);

      if (this.vehicleOptions.length > 0) {
        const matchedSheet = this.vehicleOptions.find(opt => opt.value === detail.vehicleId);
        if (matchedSheet) {
          this.onVehicleSelect({ value: matchedSheet }, true);
        }
      }
    }

    // Patch preventive maintenances if they exist in the saved record
    if (detail.preventiveMaintenances && Array.isArray(detail.preventiveMaintenances) && detail.preventiveMaintenances.length > 0) {
      this.preventiveMaintenances.clear();
      detail.preventiveMaintenances.forEach((pm: any) => this.addPmItem(pm));
      this.pmScheduleLoaded = true;
    } else {
      this.preventiveMaintenances.clear();
      this.pmScheduleLoaded = false;
    }

    // Patch ORM list if present in the saved job sheet detail
    const ormSource = detail.ormHistory || detail.ormDetails;
    if (ormSource && Array.isArray(ormSource)) {
      this.ormList = ormSource;
      this.ormLoadedFromDetail = true;
    } else {
      this.ormLoadedFromDetail = !!this.isEditMode;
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
        const normalizedDetail = { ...detail };
        if (normalizedDetail.ormHistory && !normalizedDetail.ormDetails) {
          normalizedDetail.ormDetails = normalizedDetail.ormHistory;
        }
        this.initialValue = { ...this.initialValue, ...normalizedDetail };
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
        this.workGroupOptions = lookups.workGroups;
        this.workItemOptions = lookups.workItems;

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
    const query = e.filter !== undefined ? e.filter : e.query;
    this.facade.searchVehicles(query).subscribe({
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
    } else if (this.currentStep === 3) {
      this.saveStepOrm(() => {
        this.utilityService.showSuccess(this.t('successMessages.jobSheetSaved', 'Job Sheet saved successfully'));
        this.router.navigate([this.returnUrl?.split('?')?.[0]]);
      });
    } else if (this.currentStep === 4) {
      this.saveStep3(() => {
        this.utilityService.showSuccess(this.t('successMessages.jobSheetSaved', 'Job Sheet saved successfully'));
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

  private saveStepOrm(onSuccess: () => void): void {
    if (this.isReadOnly) {
      onSuccess();
      return;
    }

    if (!this.jobSheetId) {
      onSuccess();
      return;
    }

    const mappedOrms = this.getMappedOrms();
    const payload = { ormDetails: mappedOrms };
    const updatePayload = buildUpdatePayload(this.initialValue, payload);
    if (!updatePayload.hasChanges) {
      onSuccess();
      return;
    }

    this.facade.updateJobSheet(this.jobSheetId, { ormDetails: mappedOrms }).subscribe({
      next: () => {
        this.ormList = mappedOrms;
        this.initialValue = { ...this.initialValue, ormDetails: mappedOrms };
        onSuccess();
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToUpdateJobSheet', 'Failed to update Job Sheet'));
      }
    });
  }

  private saveStep3(onSuccess: () => void): void {
    if (this.isReadOnly) {
      onSuccess();
      return;
    }

    if (!this.jobSheetId) return;

    const payload = this.facade.getStep3Payload(this.jobSheetForm.getRawValue(), this.initialValue);
    if (!payload) return;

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
          this.loadOrmsIfNeeded();
          this.scrollToTop();
          this.cdr.markForCheck();
        }
      });
    } else if (this.currentStep === 3) {
      this.saveStepOrm(() => {
        if (this.currentStep < this.totalSteps) {
          this.currentStep++;
          this.loadPmScheduleIfNeeded();
          this.scrollToTop();
          this.cdr.markForCheck();
        }
      });
    } else if (this.currentStep === 4) {
      if (!this.isStep3Valid()) {
        return;
      }
      this.saveStep3(() => {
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
    } else if (this.currentStep === 3 && step > 3) {
      this.saveStepOrm(() => done(true));
    } else if (this.currentStep === 4 && step > 4) {
      if (!this.isStep3Valid()) {
        proceed?.(false);
        return;
      }
      this.saveStep3(() => done(true));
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
      if (step === 3) {
        this.loadOrmsIfNeeded();
      }
      if (step === 4) {
        this.loadPmScheduleIfNeeded();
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




