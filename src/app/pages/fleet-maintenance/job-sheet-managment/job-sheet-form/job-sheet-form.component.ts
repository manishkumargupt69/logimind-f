import { TranslationService } from '@/core/i18n/translation.service';
import {
  Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef, Input, Output, EventEmitter, OnChanges, SimpleChanges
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
import { MaterialAgainstJobsheetService } from '@/pages/operations/Fleet-operations/material-against-jobsheet/material-against-jobsheet.service';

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
export class JobSheetFormComponent implements OnInit, OnChanges {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private facade = inject(JobSheetFacadeService);
  private materialAgainstJobsheetService = inject(MaterialAgainstJobsheetService);
  private cdr = inject(ChangeDetectorRef);
  private utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  jobSheetForm!: FormGroup;
  isEditMode = false;
  initialValue: any = {};
  private isComponentInitialized = false;

  @Input() jobSheetId: string | null = null;
  @Input() viewOnly = false;
  @Input() returnUrl = '/fleet-maintenance/job-sheet-managment';
  @Input() showActions = true;

  @Output() cancelClicked = new EventEmitter<void>();

  isReadOnly = false;

  // Dropdown options
  locationOptions: DropdownOption[] = [];
  jobSheetTypeOptions: DropdownOption[] = [];
  vehicleOptions: VehicleDropdowType[] = [];
  selectedVehicleOption: any = null;
  workshopTypeOptions: DropdownOption[] = [
    { label: 'Own', value: 'OWN' },
    { label: 'Outside', value: 'OUTSIDE' }
  ];
  workshopOptions: DropdownOption[] = [];
  supervisorOptions: DropdownOption[] = [];
  tyreSupervisorOptions: DropdownOption[] = [];
  workGroupOptions: DropdownOption[] = [];

  lastKm = 0;
  minExpectedCompletionDate: Date | null = null;
  vehicleInfo: any = null;
  driverInfo: any = null;
  locationName = '';
  vehicleNumber = '';
  vehicleTypeName = ''; // store the vehicleType name for PM schedule lookup
  modelId: string | null = null; // store the modelId for PM schedule lookup

  // Step 3 state
  pmLoading = false;
  pmScheduleLoaded = false;
  workItemOptions: DropdownOption[] = [];
  showPmFormPanel = false;
  pmForm!: FormGroup;
  editingPmIndex: number | null = null;
  filteredDialogWorkItemOptions: DropdownOption[] = [];

  // Step 5: Mechanic Requirements state
  showMechanicFormPanel = false;
  mechanicForm!: FormGroup;
  filteredMechanicOptions: DropdownOption[] = [];
  selectedMechanicDetails: any = null;
  missingSkillGroups: string[] = [];

  // Step 6: Material Requirements state
  storeOptions: DropdownOption[] = [];
  materialItemGroupOptions: DropdownOption[] = [];
  materialItemSubGroupOptions: DropdownOption[] = [];
  materialItemOptions: DropdownOption[] = [];
  uomOptions: DropdownOption[] = [];
  showMaterialFormPanel = false;
  materialForm!: FormGroup;
  editingMaterialIndex: number | null = null;
  materialLoading = false;

  // Issue History Dialog state
  issueHistoryDialogVisible = false;
  issueHistoryLoading = false;
  issueHistoryLoadingId: string | null = null;
  selectedItemHistory: Array<{ issueQty: number; issuedBy: string; remarks: string; issuedAt: string }> = [];
  selectedItemHistoryLabel = '';
  selectedItemTotalRequired = 0;
  selectedItemTotalIssued = 0;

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
  totalSteps = 8;
  steps: StepConfig[] = [
    { index: 1, label: 'Vehicle & Job Details', key: 'basic_info', icon: 'pi pi-truck' },
    { index: 2, label: 'Driver Complaints', key: 'step_complaints', icon: 'pi pi-comment' },
    { index: 3, label: 'On-Road Maintenance', key: 'step_orm', icon: 'pi pi-exclamation-triangle' },
    { index: 4, label: 'Preventive Maintenance', key: 'step_preventive', icon: 'pi pi-shield' },
    { index: 5, label: 'Mechanic Requirement', key: 'step_mechanic', icon: 'pi pi-users' },
    { index: 6, label: 'Material Requirements', key: 'step_material', icon: 'pi pi-box' },
    { index: 7, label: 'Work Execution', key: 'step_work', icon: 'pi pi-wrench' },
    { index: 8, label: 'Review & Submit', key: 'step_review', icon: 'pi pi-check-circle' }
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
    if (!this.isReadOnly) {
      this.loadLookups();
      this.setupConditionalValidation();
    }
    this.isComponentInitialized = true;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['viewOnly']) {
      this.isReadOnly = this.viewOnly;
      if (this.jobSheetForm) {
        if (this.viewOnly) {
          this.jobSheetForm.disable();
        } else {
          this.jobSheetForm.enable();
        }
      }
    }

    if (changes['jobSheetId'] && !changes['jobSheetId'].firstChange) {
      const newId = changes['jobSheetId'].currentValue;
      if (newId) {
        this.loadDetail(newId);
      } else {
        this.jobSheetId = null;
        this.initialValue = {};
        this.isEditMode = false;
        this.initForm();
        this.cdr.markForCheck();
      }
    }
  }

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
    })
  }

  get driverComplaints(): FormArray {
    return this.jobSheetForm.get('step_complaints.driverComplaints') as FormArray;
  }

  get preventiveMaintenances(): FormArray {
    return this.jobSheetForm.get('step_preventive.preventiveMaintenances') as FormArray;
  }

  get mechanics(): FormArray {
    return this.jobSheetForm.get('step_mechanic.mechanics') as FormArray;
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

  // ── Mechanic Requirement Methods ───────────────────────────────────────────
  initMechanicForm(): void {
    this.mechanicForm = this.fb.group({
      workSubGroupId: [null, Validators.required],
      mechanicId: [null, Validators.required]
    });
  }

  openAddMechanicDialog(): void {
    if (this.isReadOnly) return;
    this.mechanicForm.reset();
    this.filteredMechanicOptions = [];
    this.selectedMechanicDetails = null;
    this.showMechanicFormPanel = true;
    this.cdr.markForCheck();
  }

  closeMechanicDialog(): void {
    this.showMechanicFormPanel = false;
    this.mechanicForm.reset();
    this.selectedMechanicDetails = null;
    this.cdr.markForCheck();
  }

  onDialogMechanicWorkGroupChange(): void {
    const selectedGroupId = this.mechanicForm.get('workSubGroupId')?.value;
    if (!selectedGroupId) {
      this.filteredMechanicOptions = [];
      this.mechanicForm.get('mechanicId')?.setValue(null);
      this.selectedMechanicDetails = null;
      this.cdr.markForCheck();
      return;
    }
    this.facade.searchMechanics(selectedGroupId).subscribe({
      next: (options) => {
        this.filteredMechanicOptions = options;
        this.mechanicForm.get('mechanicId')?.setValue(null);
        this.selectedMechanicDetails = null;
        this.cdr.markForCheck();
      }
    });
  }

  onDialogMechanicFilter(event: any): void {
    const search = event?.filter || '';
    const selectedGroupId = this.mechanicForm.get('workSubGroupId')?.value;
    if (!selectedGroupId) return;

    this.facade.searchMechanics(selectedGroupId, search).subscribe({
      next: (options) => {
        this.filteredMechanicOptions = options;
        this.cdr.markForCheck();
      }
    });
  }

  onMechanicSelect(event: any): void {
    const mechanicId = event?.value;
    if (!mechanicId) {
      this.selectedMechanicDetails = null;
      return;
    }
    const option = this.filteredMechanicOptions.find(o => o.value === mechanicId);
    this.selectedMechanicDetails = option?.data || null;
    this.cdr.markForCheck();
  }

  saveMechanicDialog(): void {
    if (this.mechanicForm.invalid || !this.selectedMechanicDetails) return;

    const formVal = this.mechanicForm.value;
    const workGroupOpt = this.workGroupOptions.find(o => o.value === formVal.workSubGroupId);

    const data = this.selectedMechanicDetails;
    this.addMechanicItem({
      mechanicId: data.id,
      name: data.name || data.nameCode,
      email: data.email,
      phone: data.phone,
      mechanicType: data.mechanicType?.codeValue || '',
      workSubGroupId: formVal.workSubGroupId,
      workSubGroupName: workGroupOpt?.label || ''
    });

    this.closeMechanicDialog();
    this.checkMissingSkillGroups();
  }

  addMechanicItem(item: any): void {
    const group = this.fb.group({
      id: [item.id || null],
      mechanicId: [item.mechanicId || null, Validators.required],
      name: [item.name || ''],
      email: [item.email || ''],
      phone: [item.phone || ''],
      mechanicType: [item.mechanicType || ''],
      workSubGroupId: [item.workSubGroupId || null],
      workSubGroupName: [item.workSubGroupName || '']
    });
    this.mechanics.push(group);
    this.cdr.markForCheck();
  }

  removeMechanicItem(index: number): void {
    if (this.isReadOnly) return;
    this.mechanics.removeAt(index);
    this.checkMissingSkillGroups();
    this.cdr.markForCheck();
  }

  checkMissingSkillGroups(): void {
    const pmGroups = new Set<string>();
    this.preventiveMaintenances.controls.forEach(ctrl => {
      if (ctrl.get('selected')?.value) {
        const wgName = ctrl.get('workGroupName')?.value;
        if (wgName) pmGroups.add(wgName);
      }
    });

    const mechanicGroups = new Set<string>();
    this.mechanics.controls.forEach(ctrl => {
      const wgName = ctrl.get('workSubGroupName')?.value;
      if (wgName) mechanicGroups.add(wgName);
    });

    this.missingSkillGroups = Array.from(pmGroups).filter(group => !mechanicGroups.has(group));
    this.cdr.markForCheck();
  }

  private isStep3Valid(): boolean {
    const pmArray = this.preventiveMaintenances;
    if (pmArray.length === 0) {
      return true;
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

  isFormValidUpToCurrentStep(): boolean {
    if (!this.jobSheetForm) return false;

    // Step 1 check (includes storeId)
    if (this.currentStep >= 1) {
      const basicInfo = this.jobSheetForm.get('basic_info');
      if (basicInfo && basicInfo.invalid) {
        return false;
      }
    }

    // Step 2 check
    if (this.currentStep >= 2) {
      const stepComplaints = this.jobSheetForm.get('step_complaints');
      if (stepComplaints && stepComplaints.invalid) {
        return false;
      }
    }

    // Step 4 check
    if (this.currentStep >= 4) {
      const pmArray = this.preventiveMaintenances;
      if (pmArray && pmArray.length > 0) {
        const hasSelected = pmArray.controls.some(ctrl => ctrl.get('selected')?.value === true);
        if (!hasSelected || pmArray.invalid) {
          return false;
        }
      }
    }

    return true;
  }

  /**
   * Loads PM schedule from API when entering step 3 for the first time
   * (i.e., when the PM array is empty and we're not in read-only mode).
   */
  loadPmScheduleIfNeeded(): void {
    if (this.isReadOnly) return;
    if (this.pmScheduleLoaded || this.preventiveMaintenances.length > 0) return;

    const vehicleOpt = this.vehicleOptions.find(
      opt => opt.value === this.jobSheetForm.get('basic_info.vehicleId')?.value
    ) || this.selectedVehicleOption;

    const modelId: string =
      (vehicleOpt as any)?.vehicle?.modelId ||
      (vehicleOpt as any)?.vehicle?.model?.id ||
      (vehicleOpt as any)?.modelId ||
      this.modelId ||
      '';

    if (!modelId) {
      this.pmScheduleLoaded = true;
      return;
    }

    const registrationDate: string | null = (vehicleOpt as any)?.vehicle?.registrationDate || null;

    this.pmLoading = true;
    this.cdr.markForCheck();

    this.facade.getPreventiveScheduleForVehicle(
      modelId,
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
      this.modelId = null;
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
    // Capture modelId for PM schedule lookup
    this.modelId = sheet.vehicle?.modelId || sheet.vehicle?.model?.id || sheet.modelId || null;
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
      model: vehicle.model?.modelName || vehicle.modelNumber || (typeof vehicle.model === 'string' ? vehicle.model : '') || vehicle.vehicleModel || ''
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
        licenseValidTill: this.driverInfo.licenseValidTill || null,
        totalTyres: this.vehicleInfo?.totalTyres ?? null,
        modelName: this.vehicleInfo?.model || null,
      }
    }, { emitEvent: false });
    this.cdr.markForCheck();
  }

  private fetchLastKmFromPreviousClosedJobSheet(vehicleNumber: string, initialKm: number): void {
    if (this.isReadOnly) {
      return;
    }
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

  private normalizeOrmList(orms: any[]): any[] {
    return (orms || []).map((orm: any) => {
      const typeVal = orm.ormType?.codeValue || orm.ormType || null;
      const natureVal = orm.ormNature?.codeValue || orm.ormNature || null;
      const statusVal = orm.status?.codeValue || orm.ormStatus?.codeValue || orm.ormStatus || orm.status || null;
      const reqAmt = orm.approxAmount !== undefined ? orm.approxAmount : orm.requestedAmount;
      return {
        ...orm,
        ormType: typeVal,
        ormNature: natureVal,
        ormStatus: statusVal,
        requestedAmount: reqAmt,
        approxAmount: reqAmt
      };
    });
  }

  loadOrmsIfNeeded(): void {
    if (this.isReadOnly) {
      return;
    }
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
        this.ormList = this.normalizeOrmList(orms);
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
      ormType: orm.ormType?.codeValue || orm.ormType || null,
      ormNature: orm.ormNature?.codeValue || orm.ormNature || null,
      ormPlace: orm.ormPlace || null,
      ormStatus: orm.status?.codeValue || orm.ormStatus?.codeValue || orm.ormStatus || orm.status || null,
      ormDate: formatToISODate(orm.ormDate),
      approvedAmount: orm.approvedAmount != null ? Number(orm.approvedAmount) : null,
      requestedAmount: orm.approxAmount != null ? Number(orm.approxAmount) : (orm.requestedAmount != null ? Number(orm.requestedAmount) : null),
      approxAmount: orm.approxAmount != null ? Number(orm.approxAmount) : (orm.requestedAmount != null ? Number(orm.requestedAmount) : null),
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

    detail.vehicle = detail.vehicle || {};
    detail.driver = detail.driver || {};

    if (detail.totalTyres) detail.vehicle.totalTyres = detail.vehicle.totalTyres ?? detail.totalTyres;
    if (detail.modelName) detail.vehicle.model = detail.vehicle.model || { modelName: detail.modelName };
    if (detail.vehicleNumber) detail.vehicle.vehicleNumber = detail.vehicle.vehicleNumber ?? detail.vehicleNumber;

    if (detail.licenseNumber) detail.driver.licenseNumber = detail.driver.licenseNumber ?? detail.licenseNumber;
    if (detail.licenseValidTill) detail.driver.licenseValidTill = detail.driver.licenseValidTill ?? detail.licenseValidTill;
    if (detail.driverName) detail.driver.name = detail.driver.name ?? detail.driverName;
    if (detail.driverCode) detail.driver.driverCode = detail.driver.driverCode ?? detail.driverCode;
    if (detail.driverCode || detail.driverName) detail.driver.nameCode = detail.driver.nameCode ?? (detail.driverCode || detail.driverName);

    const resolvedLocationId = detail.locationId && typeof detail.locationId === 'object' ? (detail.locationId.id || detail.locationId.value) : detail.locationId;

    if (this.isReadOnly) {
      // 1. Location option
      this.locationOptions = [{
        label: detail.location?.nameCode || detail.location?.name || detail.locationName || 'Selected Location',
        value: resolvedLocationId
      }];

      // 2. Job Sheet Type option
      this.jobSheetTypeOptions = [{
        label: detail.type?.codeValue || detail.type?.nameCode || detail.jobSheetType?.codeValue || 'Selected Type',
        value: detail.typeId
      }];

      // 3. Vehicle option
      const vehicle = detail.vehicle || {};
      this.vehicleOptions = [{
        label: vehicle.vehicleNumber || detail.vehicleNumber || 'Selected Vehicle',
        value: detail.vehicleId,
        vehicle: vehicle,
        driver: detail.driver
      } as any];

      // 4. Supervisor option
      this.supervisorOptions = [{
        label: detail.supervisor?.name || detail.supervisorName || detail.supervisor?.nameCode || 'Selected Supervisor',
        value: detail.supervisorId,
        name: detail.supervisor?.name || detail.supervisorName || detail.supervisor?.nameCode || ''
      }];

      // 5. Tyre Supervisor option
      if (detail.tyreSupervisorId) {
        this.tyreSupervisorOptions = [{
          label: detail.tyreSupervisor?.name || detail.tyreSupervisor?.nameCode || 'Selected Tyre Supervisor',
          value: detail.tyreSupervisorId
        }];
      }

      // 6. Workshop option
      if (detail.workshopVendorId) {
        this.workshopOptions = [{
          label: detail.workshopVendor?.nameCode || detail.workshopVendor?.vendorName || detail.workshop?.nameCode || 'Selected Workshop',
          value: detail.workshopVendorId
        }];
      }

      // 6. Driver Complaints Work Groups option
      if (detail.driverComplaints && Array.isArray(detail.driverComplaints)) {
        const uniqueWorkGroups = new Map<string, string>();
        detail.driverComplaints.forEach((c: any) => {
          if (c.workGroupId) {
            const name = c.workGroup?.itemWorkSubGroup?.codeValue || c.workGroup?.description || c.workGroupName || 'Selected Group';
            uniqueWorkGroups.set(String(c.workGroupId), name);
          }
        });
        this.workGroupOptions = Array.from(uniqueWorkGroups.entries()).map(([value, label]) => ({
          label,
          value
        }));
      }

      // 7. Store option
      const detailMaterials = detail.materialRequirements || detail.materials;
      const resolvedStoreId = detail.storeId || (detailMaterials && Array.isArray(detailMaterials) && detailMaterials.length > 0 ? (detailMaterials[0]?.storeId || detailMaterials[0]?.store?.id || null) : null);
      if (resolvedStoreId) {
        const materialsList = detailMaterials || [];
        const firstMatStore = (materialsList && materialsList.length > 0) ? (materialsList[0]?.store || null) : null;
        const initialStore = detail.store || firstMatStore || null;
        this.storeOptions = [{
          label: initialStore?.storeName || 'Selected Store',
          value: resolvedStoreId
        }];
      }
    }

    this.jobSheetForm.patchValue({
      basic_info: {
        locationId: detail.locationId && typeof detail.locationId === 'object' ? (detail.locationId.id || detail.locationId.value) : detail.locationId,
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
    }

    if (detail.vehicleId) {
      const vehicle = detail.vehicle || {};
      const driver = detail.driver || {};
      this.vehicleInfo = {
        totalTyres: vehicle.totalTyres ?? vehicle.noOfTyres ?? vehicle.numberOfTyres ?? detail.totalTyres ?? null,
        model: vehicle.model?.modelName || vehicle.modelNumber || (typeof vehicle.model === 'string' ? vehicle.model : '') || vehicle.vehicleModel || detail.modelName || detail.vehicleModel || ''
      };
      this.vehicleNumber = vehicle.vehicleNumber || detail.vehicleNumber || '';
      this.vehicleTypeName = vehicle.vehicleType?.vehicleType || detail.vehicleType?.vehicleType || '';
      this.modelId = vehicle.modelId || vehicle.model?.id || detail.modelId || null;
      this.driverInfo = {
        driverCode: driver.nameCode || driver.driverCode || driver.code || detail.driverCode || '',
        driverName: driver.name || driver.driverName || driver.employeeName || driver.nameCode || detail.driverName || '',
        licenseNumber: driver.licenseNumber || driver.licenceNumber || detail.licenseNumber || '',
        licenseValidTill: driver.licenseValidTill || driver.licenceValidTill || detail.licenseValidTill || ''
      };
      this.lastKm = detail.prevKmReading ?? detail.lastKm ?? vehicle.initialKilometer ?? vehicle.initialKm ?? 0;
      this.updateCurrentKmValidators();
      this.jobSheetForm.patchValue({
        basic_info: {
          driverId: driver.id ?? detail.driverId ?? null,
          driverCode: this.driverInfo.driverCode,
          driverName: this.driverInfo.driverName,
          licenseNumber: this.driverInfo.licenseNumber,
          licenseValidTill: this.driverInfo.licenseValidTill || null,
          totalTyres: this.vehicleInfo?.totalTyres ?? null,
          modelName: this.vehicleInfo?.model || null,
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

    // Patch mechanics if they exist in the saved record
    if (detail.mechanics && Array.isArray(detail.mechanics) && detail.mechanics.length > 0) {
      this.mechanics.clear();
      detail.mechanics.forEach((mech: any) => this.addMechanicItem(mech));
    } else {
      this.mechanics.clear();
    }
    this.checkMissingSkillGroups();

    // Patch materials if they exist in the saved record
    if (detail.locationId && !this.isReadOnly) {
      this.loadStores(detail.locationId);
    }
    const detailMaterials = detail.materialRequirements || detail.materials;
    const resolvedStoreId = detail.storeId || (detailMaterials && Array.isArray(detailMaterials) && detailMaterials.length > 0 ? (detailMaterials[0]?.storeId || detailMaterials[0]?.store?.id || null) : null);
    if (resolvedStoreId) {
      this.jobSheetForm.get('basic_info.storeId')?.setValue(resolvedStoreId);
    }
    if (detailMaterials && Array.isArray(detailMaterials) && detailMaterials.length > 0) {
      this.materials.clear();
      detailMaterials.forEach((mat: any) => this.addMaterialItem(mat));
    } else {
      this.materials.clear();
    }

    // Patch ORM list if present in the saved job sheet detail
    const ormSource = detail.ormHistory || detail.ormDetails;
    if (ormSource && Array.isArray(ormSource)) {
      this.ormList = this.normalizeOrmList(ormSource);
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
    if (this.jobSheetId) {
      this.isReadOnly = this.viewOnly;
      this.loadDetail(this.jobSheetId);
      return;
    }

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
          this.loadStores(selectedBranchId);
        }

        // Preload Item Groups early to support material fallback resolving
        this.facade.getItemGroups().subscribe({
          next: (res) => {
            const arr = res?.data?.data || [];
            this.materialItemGroupOptions = arr.map((ig: any) => ({
              label: ig.nameCode || ig.itemGroupName || 'Unknown Group',
              value: ig.id
            }));
            this.cdr.markForCheck();
          }
        });

        // Preload workshop options
        this.facade.getWorkWorkShop().subscribe({
          next: (options) => {
            this.workshopOptions = options;
            const currentVal = this.jobSheetForm.get('basic_info.workshopVendorId')?.value;
            if (currentVal) {
              const exists = this.workshopOptions.some(opt => opt.value === currentVal);
              if (!exists) {
                const matchedOpt = this.initialValue?.workshopVendor || this.initialValue?.workshop;
                this.workshopOptions = [
                  { label: matchedOpt?.nameCode || matchedOpt?.vendorName || 'Selected Workshop', value: currentVal },
                  ...this.workshopOptions
                ];
              }
            }
            this.cdr.markForCheck();
          }
        });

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
    const locId = event?.value;
    this.locationName = this.locationOptions.find(o => o.value === locId)?.label || '';
    this.storeOptions = [];
    this.jobSheetForm.get('basic_info.storeId')?.setValue(null);
    this.materials.clear();
    if (locId) {
      this.loadStores(locId);
    }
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

  onWorkshopFilter(e: any): void {
    const query = e.filter !== undefined ? e.filter : e.query;
    this.facade.getWorkWorkShop(query).subscribe({
      next: (options) => {
        this.workshopOptions = options;

        const currentVal = this.jobSheetForm.get('basic_info.workshopVendorId')?.value;
        if (currentVal) {
          const exists = this.workshopOptions.some(opt => opt.value === currentVal);
          if (!exists) {
            const matchedOpt = this.initialValue?.workshopVendor || this.initialValue?.workshop;
            this.workshopOptions = [
              { label: matchedOpt?.nameCode || matchedOpt?.vendorName || 'Selected Workshop', value: currentVal },
              ...this.workshopOptions
            ];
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

    const supervisorId = this.jobSheetForm.get('basic_info.supervisorId')?.value;
    const selectedSupervisor = this.supervisorOptions.find(o => o.value === supervisorId);
    const supervisorName = selectedSupervisor?.name || selectedSupervisor?.label || '';

    const payload = this.facade.getStep1Payload(
      this.jobSheetForm.getRawValue(),
      this.initialValue,
      this.locationName,
      this.locationOptions,
      this.jobSheetTypeOptions,
      this.vehicleNumber,
      this.kmRun,
      this.lastKm,
      supervisorName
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
          const createdData = res?.data?.jobSheet || {};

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
    if (!this.isFormValidUpToCurrentStep()) {
      if (this.currentStep === 1) {
        this.isStep1Valid();
      } else if (this.currentStep === 2) {
        this.isStep2Valid();
      } else if (this.currentStep === 4) {
        this.isStep3Valid();
      } else if (this.currentStep === 6) {
        this.isStepMaterialValid();
      }
      return;
    }

    const wasEditMode = this.isEditMode;
    const showSavedMessage = () => {
      if (wasEditMode) {
        this.utilityService.showSuccess(this.t('successMessages.jobSheetSaved', 'Job Sheet saved successfully'));
      }
    };

    if (this.currentStep === 1) {
      this.saveStep1(() => {
        showSavedMessage();
        this.router.navigate([this.returnUrl?.split("?")?.[0]]);
      });
    } else if (this.currentStep === 2) {
      this.saveStep2(() => {
        showSavedMessage();
        this.router.navigate([this.returnUrl?.split("?")?.[0]]);
      });
    } else if (this.currentStep === 3) {
      this.saveStepOrm(() => {
        showSavedMessage();
        this.router.navigate([this.returnUrl?.split('?')?.[0]]);
      });
    } else if (this.currentStep === 4) {
      this.saveStep3(() => {
        showSavedMessage();
        this.router.navigate([this.returnUrl?.split("?")?.[0]]);
      });
    } else if (this.currentStep === 5) {
      this.saveStepMechanic(() => {
        showSavedMessage();
        this.router.navigate([this.returnUrl?.split("?")?.[0]]);
      });
    } else if (this.currentStep === 6) {
      this.saveStepMaterial(() => {
        showSavedMessage();
        this.router.navigate([this.returnUrl?.split("?")?.[0]]);
      });
    } else {
      showSavedMessage();
      this.router.navigate([this.returnUrl?.split("?")?.[0]]);
    }
  }

  onCancel(): void {
    if (this.cancelClicked.observed) {
      this.cancelClicked.emit();
    } else {
      this.router.navigate([this.returnUrl?.split("?")?.[0]]);
    }
  }

  private saveStep2(onSuccess: () => void): void {
    if (this.isReadOnly) {
      onSuccess();
      return;
    }

    const payload = this.facade.getStep2Payload(this.jobSheetForm.getRawValue(), this.initialValue);
    if (!payload) return;

    if (!this.jobSheetId) {
      onSuccess();
      return;
    }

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
    console.log("changed payload ", updatePayload)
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

    if (!this.jobSheetId) {
      onSuccess();
      return;
    }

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

  private saveStepMechanic(onSuccess: () => void): void {
    if (this.isReadOnly) {
      onSuccess();
      return;
    }

    if (!this.jobSheetId) {
      onSuccess();
      return;
    }

    const payload = this.facade.getStepMechanicPayload(this.jobSheetForm.getRawValue(), this.initialValue);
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

  // Wizard Navigation Methods
  nextStep(): void {
    if (this.currentStep === 1) {
      if (!this.isStep1Valid()) {
        return;
      }
      this.saveStep1(() => {
        if (this.currentStep < this.totalSteps) {
          this.currentStep++;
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
    } else if (this.currentStep === 5) {
      this.saveStepMechanic(() => {
        if (this.currentStep < this.totalSteps) {
          this.currentStep++;
          this.scrollToTop();
          this.cdr.markForCheck();
        }
      });
    } else if (this.currentStep === 6) {
      if (!this.isStepMaterialValid()) {
        return;
      }
      this.saveStepMaterial(() => {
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
    } else if (this.currentStep === 5 && step > 5) {
      this.saveStepMechanic(() => done(true));
    } else if (this.currentStep === 6 && step > 6) {
      if (!this.isStepMaterialValid()) {
        proceed?.(false);
        return;
      }
      this.saveStepMaterial(() => done(true));
    } else {
      done(true);
    }
  }

  private navigateToStep(step: number): void {
    if (step >= 1 && step <= this.totalSteps) {
      this.currentStep = step;
      if (step === 3) {
        this.loadOrmsIfNeeded();
      }
      if (step === 4) {
        this.loadPmScheduleIfNeeded();
      }
      if (step === 5) {
        this.loadMaterialLookupsIfNeeded();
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
      'basic_info.tyreSupervisorId',
      'basic_info.storeId'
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

  // ── Material Requirements Step Helpers ─────────────────────────────────────
  get materials(): FormArray {
    return this.jobSheetForm.get('step_material.materials') as FormArray;
  }

  get selectedPreventiveMaintenances(): any[] {
    return (this.preventiveMaintenances?.controls || [])
      .filter(ctrl => ctrl.get('selected')?.value === true)
      .map(ctrl => ctrl.value);
  }

  initMaterialForm(): void {
    this.materialForm = this.fb.group({
      itemGroupId: [null, Validators.required],
      itemSubGroupId: [null, Validators.required],
      itemCode: [null, Validators.required], // item ID
      itemName: [''],
      make: [{ value: '', disabled: true }],
      model: [{ value: '', disabled: true }],
      availableQty: [{ value: 0, disabled: true }],
      requiredQty: [1, [Validators.required, Validators.min(1)]],
      approvedQty: [{ value: 0, disabled: true }],
      issuedQty: [{ value: 0, disabled: true }],
      pendingQty: [{ value: 0, disabled: true }],
      uomId: [null],
      uomName: [{ value: '', disabled: true }],
      remarks: [''],
      approvalStatus: ['DRAFT']
    });
  }

  addMaterialItem(item?: any): void {
    let resolvedUomName = item?.uomName || '';
    if (!resolvedUomName && item?.uom) {
      if (typeof item.uom === 'object') {
        resolvedUomName = item.uom.codeValue || item.uom.id || '';
      } else {
        resolvedUomName = String(item.uom);
      }
    }
    if (!resolvedUomName && item?.uomId && this.uomOptions && this.uomOptions.length > 0) {
      const foundUom = this.uomOptions.find(o => o.value === item.uomId);
      if (foundUom) {
        resolvedUomName = foundUom.label;
      }
    }

    const itemCodeVal = item?.itemCode || item?.itemId || null;
    const itemNameVal = item?.itemName || item?.item?.nameCode || item?.item?.itemName || '';
    const itemGroupNameVal = item?.itemGroupName || item?.itemGroup?.nameCode || item?.itemGroup?.itemGroupName || '';
    const itemSubGroupNameVal = item?.itemSubGroupName || item?.itemSubGroup?.nameCode || item?.itemSubGroup?.itemSubGroupName || '';
    const makeVal = item?.make || item?.item?.make || '';
    const modelVal = item?.model || item?.item?.model || '';
    const statusVal = item?.status || item?.approvalStatus || 'DRAFT';

    const group = this.fb.group({
      id: [item?.id || null],
      itemGroupId: [item?.itemGroupId || null, Validators.required],
      itemGroupName: [itemGroupNameVal],
      itemSubGroupId: [item?.itemSubGroupId || null, Validators.required],
      itemSubGroupName: [itemSubGroupNameVal],
      itemCode: [itemCodeVal, Validators.required],
      itemName: [itemNameVal],
      make: [{ value: makeVal, disabled: true }],
      model: [{ value: modelVal, disabled: true }],
      availableQty: [{ value: item?.availableQty ?? item?.stockQty ?? 0, disabled: true }],
      requiredQty: [item?.requiredQty ?? 0, [Validators.required, Validators.min(1)]],
      approvedQty: [{ value: item?.approvedQty ?? 0, disabled: true }],
      issuedQty: [{ value: item?.issuedQty ?? 0, disabled: true }],
      pendingQty: [{ value: item?.pendingQty ?? 0, disabled: true }],
      uomId: [item?.uomId || null],
      uomName: [resolvedUomName],
      remarks: [item?.remarks || ''],
      approvalStatus: [statusVal]
    });
    this.materials.push(group);
    this.cdr.markForCheck();
  }

  removeMaterialItem(index: number): void {
    if (this.isReadOnly) return;
    this.materials.removeAt(index);
    this.cdr.markForCheck();
  }

  openAddMaterialDialog(): void {
    if (this.isReadOnly) return;
    this.editingMaterialIndex = null;
    this.materialForm.reset({
      itemGroupId: null,
      itemSubGroupId: null,
      itemCode: null,
      itemName: '',
      make: '',
      model: '',
      availableQty: 0,
      requiredQty: 1,
      issuedQty: 0,
      pendingQty: 0,
      uomId: null,
      uomName: '',
      remarks: '',
      approvalStatus: 'DRAFT'
    });
    this.materialItemSubGroupOptions = [];
    this.materialItemOptions = [];
    this.showMaterialFormPanel = true;
    this.cdr.markForCheck();
  }

  openEditMaterialDialog(index: number): void {
    if (this.isReadOnly) return;
    this.editingMaterialIndex = index;
    const ctrl = this.materials.at(index);

    this.materialForm.patchValue({
      itemGroupId: ctrl.get('itemGroupId')?.value,
      itemSubGroupId: ctrl.get('itemSubGroupId')?.value,
      itemCode: ctrl.get('itemCode')?.value,
      itemName: ctrl.get('itemName')?.value,
      make: ctrl.get('make')?.value,
      model: ctrl.get('model')?.value,
      availableQty: ctrl.get('availableQty')?.value,
      requiredQty: ctrl.get('requiredQty')?.value,
      approvedQty: ctrl.get('approvedQty')?.value,
      issuedQty: ctrl.get('issuedQty')?.value,
      pendingQty: ctrl.get('pendingQty')?.value,
      uomId: ctrl.get('uomId')?.value,
      uomName: ctrl.get('uomName')?.value,
      remarks: ctrl.get('remarks')?.value,
      approvalStatus: ctrl.get('approvalStatus')?.value
    });

    const igId = ctrl.get('itemGroupId')?.value;
    const isgId = ctrl.get('itemSubGroupId')?.value;

    if (igId) {
      this.facade.getItemSubGroups(igId).subscribe(res => {
        const arr = res?.data?.data || [];
        this.materialItemSubGroupOptions = arr.map((isg: any) => ({
          label: isg.nameCode || isg.itemSubGroupName || 'Unknown Subgroup',
          value: isg.id
        }));
        this.cdr.markForCheck();
      });
    }

    if (isgId) {
      this.facade.getItemsBySubGroup(isgId).subscribe(options => {
        this.materialItemOptions = options;
        this.cdr.markForCheck();
      });
    }

    this.showMaterialFormPanel = true;
    this.cdr.markForCheck();
  }

  closeMaterialDialog(): void {
    this.showMaterialFormPanel = false;
    this.materialForm.reset();
    this.cdr.markForCheck();
  }

  onMaterialItemGroupChange(): void {
    const igId = this.materialForm.get('itemGroupId')?.value;
    this.materialForm.get('itemSubGroupId')?.setValue(null);
    this.materialForm.get('itemCode')?.setValue(null);
    this.materialItemSubGroupOptions = [];
    this.materialItemOptions = [];
    this.materialForm.patchValue({ make: '', model: '', availableQty: 0, issuedQty: 0, pendingQty: 0, uomId: null });

    if (!igId) return;

    this.facade.getItemSubGroups(igId).subscribe({
      next: (res) => {
        const arr = res?.data?.data || [];
        this.materialItemSubGroupOptions = arr.map((isg: any) => ({
          label: isg.nameCode || isg.itemSubGroupName || 'Unknown Subgroup',
          value: isg.id
        }));
        this.cdr.markForCheck();
      }
    });
  }

  onMaterialItemSubGroupChange(): void {
    const isgId = this.materialForm.get('itemSubGroupId')?.value;
    this.materialForm.get('itemCode')?.setValue(null);
    this.materialItemOptions = [];
    this.materialForm.patchValue({ make: '', model: '', availableQty: 0, issuedQty: 0, pendingQty: 0, uomId: null });

    if (!isgId) return;

    this.facade.getItemsBySubGroup(isgId).subscribe({
      next: (options) => {
        this.materialItemOptions = options;
        this.cdr.markForCheck();
      }
    });
  }

  onMaterialItemChange(): void {
    const itemId = this.materialForm.get('itemCode')?.value;
    const selectedOpt = this.materialItemOptions.find(o => o.value === itemId);

    if (!selectedOpt) {
      this.materialForm.patchValue({ make: '', model: '', availableQty: 0, issuedQty: 0, pendingQty: 0, uomId: null, uomName: '' });
      this.cdr.markForCheck();
      return;
    }

    const item = selectedOpt.data || (selectedOpt as any).fullData;
    const storeId = this.jobSheetForm.get('basic_info.storeId')?.value;
    const locationId = this.jobSheetForm.get('basic_info.locationId')?.value;

    let resolvedUom = null;
    let resolvedUomName = '';
    if (item.uom) {
      if (typeof item.uom === 'object') {
        resolvedUomName = item.uom.codeValue || item.uom.id || '';
        resolvedUom = item.uom.id || item.uom.codeValue || null;
      } else {
        resolvedUomName = String(item.uom);
        resolvedUom = String(item.uom);
      }
    } else {
      resolvedUomName = '';
      resolvedUom = item.uomId || null;
    }

    if (!resolvedUomName && resolvedUom && this.uomOptions && this.uomOptions.length > 0) {
      const foundUom = this.uomOptions.find(o => o.value === resolvedUom);
      if (foundUom) {
        resolvedUomName = foundUom.label;
      }
    }

    const itemSubGroupId = this.materialForm.get('itemSubGroupId')?.value;

    this.materialForm.patchValue({
      itemName: item.itemName || item.nameCode || '',
      make: item.make || '',
      model: item.model || '',
      uomId: resolvedUom,
      uomName: resolvedUomName
    });

    if (locationId && storeId && itemId) {
      this.facade.getOnHandQty(locationId, storeId, itemId, itemSubGroupId).subscribe({
        next: (res) => {
          const dataArray = res?.data?.data || res?.data || res || [];
          const qty = dataArray[0]?.stockQty ?? dataArray[0]?.availableQty ?? 0;
          this.materialForm.patchValue({ availableQty: qty });
          this.cdr.markForCheck();
        }
      });
    } else {
      this.materialForm.patchValue({ availableQty: 0 });
      this.cdr.markForCheck();
    }
  }

  saveMaterialDialog(): void {
    if (this.materialForm.invalid) return;

    const formVal = this.materialForm.getRawValue();

    const igOpt = this.materialItemGroupOptions.find(o => o.value === formVal.itemGroupId);
    const isgOpt = this.materialItemSubGroupOptions.find(o => o.value === formVal.itemSubGroupId);
    const itemOpt = this.materialItemOptions.find(o => o.value === formVal.itemCode);
    const uomOpt = this.uomOptions.find(o => o.value === formVal.uomId);

    const matData = {
      id: this.editingMaterialIndex !== null ? this.materials.at(this.editingMaterialIndex).get('id')?.value : null,
      itemGroupId: formVal.itemGroupId,
      itemGroupName: igOpt?.label || '',
      itemSubGroupId: formVal.itemSubGroupId,
      itemSubGroupName: isgOpt?.label || '',
      itemCode: formVal.itemCode,
      itemName: itemOpt?.label || '',
      make: formVal.make || '',
      model: formVal.model || '',
      availableQty: formVal.availableQty ?? 0,
      requiredQty: formVal.requiredQty,
      approvedQty: formVal.approvedQty ?? 0,
      issuedQty: formVal.issuedQty ?? 0,
      pendingQty: formVal.pendingQty ?? 0,
      uomId: formVal.uomId,
      uomName: formVal.uomName || uomOpt?.label || formVal.uomId || '',
      remarks: formVal.remarks || '',
      approvalStatus: formVal.approvalStatus || 'DRAFT'
    };

    if (this.editingMaterialIndex !== null) {
      const ctrl = this.materials.at(this.editingMaterialIndex);
      ctrl.patchValue(matData);
    } else {
      this.addMaterialItem(matData);
    }

    this.closeMaterialDialog();
    this.cdr.markForCheck();
  }

  loadStores(locationId: any, search: string = ''): void {
    const locId = locationId && typeof locationId === 'object' ? (locationId.id || locationId.value) : locationId;
    if (!locId) return;
    this.facade.getStores(locId, search).subscribe({
      next: (res) => {
        const arr = res?.data?.data || [];
        this.storeOptions = arr.map((s: any) => ({
          label: s.storeName,
          value: s.id
        }));
        const currentStoreId = this.jobSheetForm.get('basic_info.storeId')?.value;
        if (currentStoreId) {
          const exists = this.storeOptions.some(o => o.value === currentStoreId);
          if (!exists) {
            const materialsList = this.initialValue?.materialRequirements || this.initialValue?.materials || [];
            const firstMatStore = (materialsList && materialsList.length > 0) ? (materialsList[0]?.store || null) : null;
            const initialStore = this.initialValue?.store || firstMatStore || null;
            this.storeOptions = [
              { label: initialStore?.storeName || 'Selected Store', value: currentStoreId },
              ...this.storeOptions
            ];
          }
        }
        this.cdr.markForCheck();
      }
    });
  }

  onStoreFilter(e: any): void {
    const query = e.filter !== undefined ? e.filter : e.query;
    const locationId = this.jobSheetForm.get('basic_info.locationId')?.value;
    if (locationId) {
      this.loadStores(locationId, query);
    }
  }

  onStoreChange(_event: any): void {
    // When store changes in step 1, clear materials as they are store-dependent
    this.materials.clear();
    this.cdr.markForCheck();
  }

  loadMaterialLookupsIfNeeded(): void {
    if (this.isReadOnly) return;

    if (this.materialItemGroupOptions.length === 0) {
      this.facade.getItemGroups().subscribe({
        next: (res) => {
          const arr = res?.data?.data || [];
          this.materialItemGroupOptions = arr.map((ig: any) => ({
            label: ig.nameCode || ig.itemGroupName || 'Unknown Group',
            value: ig.id
          }));
          this.cdr.markForCheck();
        }
      });
    }
  }

  private isStepMaterialValid(): boolean {
    const materialGroup = this.jobSheetForm.get('step_material');
    if (materialGroup && materialGroup.invalid) {
      materialGroup.markAllAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.pleaseFillRequiredFields', 'Please fill all required fields correctly.'));
      return false;
    }
    return true;
  }

  private saveStepMaterial(onSuccess: () => void): void {
    if (this.isReadOnly) {
      onSuccess();
      return;
    }

    if (!this.jobSheetId) {
      onSuccess();
      return;
    }

    const payload = this.facade.getStepMaterialPayload(this.jobSheetForm.getRawValue(), this.initialValue);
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

  openIssueHistory(rowIndex: number): void {
    const ctrl = this.materials.at(rowIndex);
    const materialRequestId: string = ctrl.get('id')?.value;
    if (!materialRequestId) return;

    this.selectedItemHistoryLabel = ctrl.get('itemName')?.value || '';
    this.selectedItemTotalRequired = ctrl.get('requiredQty')?.value ?? 0;
    this.selectedItemHistory = [];
    this.selectedItemTotalIssued = 0;
    this.issueHistoryLoading = true;
    this.issueHistoryLoadingId = materialRequestId;
    this.issueHistoryDialogVisible = true;
    this.cdr.markForCheck();

    const payload = {
      page: 1,
      limit: 100,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      select: {
        materialRequestId: true,
        status: true,
        requiredQty: true,
        approvedQty: true,
        issuedQty: true,
        balanceQty: true,
        issueQty: true,
        remarks: true,
        item: {
          select: {
            itemCode: true,
            itemName: true,
            id: true
          }
        },
        issueHistory: {
          select: {
            issueQty: true,
            issuedBy: true,
            remarks: true,
            issuedAt: true
          }
        }
      },
      filters: {
        materialRequestId
      }
    };

    this.materialAgainstJobsheetService.getMaterialAgainstJobsheetList(payload).subscribe({
      next: (res: any) => {
        const records: any[] = res?.data?.data || [];
        const first = records[0];
        const history = first?.issueHistory || [];
        this.selectedItemHistory = history.map((h: any) => ({
          issueQty: h.issueQty ?? 0,
          issuedBy: h.issuedBy || '',
          remarks: h.remarks || '',
          issuedAt: h.issuedAt || ''
        }));
        this.selectedItemTotalIssued = this.selectedItemHistory.reduce((sum, h) => sum + (h.issueQty ?? 0), 0);
        this.selectedItemTotalRequired = first?.requiredQty ?? this.selectedItemTotalRequired;
        this.issueHistoryLoading = false;
        this.issueHistoryLoadingId = null;
        this.cdr.markForCheck();
      },
      error: () => {
        this.selectedItemHistory = [];
        this.issueHistoryLoading = false;
        this.issueHistoryLoadingId = null;
        this.utilityService.showError(this.t('errorMessages.failedToLoadIssueHistory', 'Failed to load issue history'));
        this.cdr.markForCheck();
      }
    });
  }

  private scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}




