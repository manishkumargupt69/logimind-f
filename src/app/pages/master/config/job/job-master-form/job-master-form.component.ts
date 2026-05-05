import { CommonFunctionService } from '@/shared/services/common-function.service';
import { Component, inject, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, FormBuilder, ReactiveFormsModule, FormArray, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { Table, TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { ConfigService } from '../../config.service';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { Router } from '@angular/router';
import { NavigationDataService } from '@/shared/services/navigation-data.service';
import { CheckboxModule } from 'primeng/checkbox';
import { primeNgModules } from '@/importPrimeNg';

@Component({
  selector: 'app-job-master-form',
  standalone: true,
  imports: [CommonModule, DialogModule, DropdownModule, TableModule, ButtonModule, InputTextModule, FormsModule, ReactiveFormsModule, CheckboxModule,primeNgModules],
  templateUrl: './job-master-form.component.html',
  styleUrl: './job-master-form.component.scss'
})
export class JobMasterFormComponent implements OnInit {
  jobTypeOptions = [
    { label: 'TRANSPORT', value: 'TRANSPORT' },
    { label: 'NON_TRANSPORT', value: 'NON_TRANSPORT' }
  ];
  @ViewChild('dataTable') dataTable!: Table;
  // Centralized API endpoints as a class property
  endpoints = {
    searchService: 'service/search-service',
    searchSubService: 'subService/search-subService',
    searchJob: 'job/search-job',
    addJob: 'job/add-job',
    quickCode: 'quick/search-generalCode',
    addTask: 'task/add-task',
    updateTask: 'task/update-task',
    deleteTask: 'task/delete-task',
    getInstructions: 'instruction/search-instruction',
    getActivity: 'task/search-task'
  };

  showTaskActionsDialog: boolean = false;
  showTaskInstructionsDialog: boolean = false;

  // Current editing task reference
  currentEditingTask: any = null;

  // Reactive Forms
  taskActionsForm: FormGroup;
  taskInstructionsForm: FormGroup;

  // Dropdown options
  actionTypeOptions = [
    { label: 'PRE', value: 'PRE' },
    { label: 'DURING', value: 'DURING' },
    { label: 'POST', value: 'POST' }
  ];

  instructionOptions: any[] = []; // Will be populated from API


  constructor(private fb: FormBuilder) {
    // Initialize forms
    this.taskActionsForm = this.fb.group({
      taskActions: this.fb.array([])
    });

    this.taskInstructionsForm = this.fb.group({
      taskInstructions: this.fb.array([])
    });
  }

  // --- Class properties ---
  isEditMode: boolean = true; // Indicates if the form is in edit mode (prefilled with data)
  // (already declared at top)
  mainFormErrorMessage: string = '';
  errorMessage: string = '';
  showAddJobDialog: boolean = false;
  quickCodeOptions: any[] = [];
  optionsMap: { [key: string]: any[] } = { jobId: [], jobRoles: [] };
  serviceOptions: any[] = [];
  // (already declared at top)
  private router = inject(Router);
  private utilityService = inject(UtilityService);
  private http = inject(HttpClient);
  private navigationDataService = inject(NavigationDataService);

  // --- End class properties ---
  private _pendingFormData: any = null;
  isMobile = false;


  // Prefill data holder
  prefillData: any = null;

  // Popup-specific fields (now in popupForm)
  popupSubServiceOptions: any[] = [];
  // Main form-specific fields (now in mainForm)
  mainSubServiceOptions: any[] = [];
  mainJobOptions: any[] = [];
  activitySelected: any = null;
  activityOptions: any[] = [];


  // Disable Add Job Role if any row is editing or last row is empty
  get disableAddJobRole(): boolean {
    const tasks = this.model.taskMaster || [];
    if (!Array.isArray(tasks) || tasks.length === 0) return false;
    // If any row is editing
    if (tasks.some((t: any) => t.editing)) return true;
    // If last row is empty (name, title, or description is empty)
    const last = tasks[tasks.length - 1];
    if (!last.name || !last.sequence) return true;
    return false;
  }
  private commonFunctionService = inject(CommonFunctionService);

  onActivityChange(selected: any) {
    this.activitySelected = selected;
  }

  onActivityDropdownTypeahead(event: any) {
        this.loadActivityOptions(event?.filter ?? '');
  }

  loadActivityOptions(searchTerm: string = '') {
      const url = environment.baseUrls.api + this.endpoints.getActivity;
      const payload: any = {
          limit: 25,
          page: 1,
          sortBy: 'name',
          sortOrder: 'asc',
          include:{taskActions: true, taskInstructions: {include: { instruction: true }}},
          filters: {jobMasterId: null}
      };
      if(searchTerm && searchTerm?.length<2){
          return;
      }
      if (searchTerm) {
          payload.filters = { ...payload.filters, name: { contains: searchTerm } };
      }
      if (payload.filter) {
          delete payload.filter;
      }

      this.commonFunctionService.postApi(url, payload)
          .subscribe((response: any) => {
              this.activityOptions = response?.data?.data || [];
          }, (error: any) => {
              this.activityOptions = this.activityOptions || [];
          });
  }

  // Typeahead handler for the service dropdown
  onMainServiceDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = environment.baseUrls.api + this.endpoints.searchService;
    // Use codeValue for filtering, add sortBy/sortOrder for dropdown
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'serviceName.nameCode',
      { include: { serviceName: true, SubService: true }, sortBy: 'serviceName.nameCode', sortOrder: 'asc' }
    ).subscribe((response: any) => {
      this.serviceOptions = (response?.data?.data || []).map((item: any) => ({
        id: item.id,
        codeValue: item.serviceName?.nameCode || '',
        SubService: item.SubService || [],
        ...item
      }));
    });
  }
  // Typeahead handler for the sub-service dropdown (main and popup)
  onMainSubServiceDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const selectedServiceId = this.mainForm.get('mainSelectedService')?.value;
    if (!selectedServiceId) return;
    const endpoint = environment.baseUrls.api + this.endpoints.searchSubService;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'name',
      { filters: { serviceMasterId: selectedServiceId }, sortBy: 'name', sortOrder: 'asc' }
    ).subscribe((response: any) => {
      this.mainSubServiceOptions = (response?.data?.data || []).map((item: any) => ({
        id: item?.id,
        name: item?.name || item?.codeValue || '',
        ...item
      }));
    });
  }

  // Typeahead handler for the job dropdown (main)
  onMainJobDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const selectedSubServiceId = this.mainForm.get('mainSelectedSubService')?.value;
    if (!selectedSubServiceId) return;
    const endpoint = environment.baseUrls.api + this.endpoints.searchJob;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'jobName.nameCode',
      { filters: { subServiceId: selectedSubServiceId }, include: { TaskMaster: true, jobName: true }, sortBy: 'jobName.nameCode', sortOrder: 'asc' }
    ).subscribe((response: any) => {
      this.mainJobOptions = response?.data?.data || [];
    });
  }

  // Typeahead handler for the sub-service dropdown in popup
  onPopupSubServiceDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const selectedServiceId = this.popupForm.get('popupSelectedService')?.value;
    if (!selectedServiceId) return;
    const endpoint = environment.baseUrls.api + this.endpoints.searchSubService;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'name',
      { filters: { serviceMasterId: selectedServiceId }, sortBy: 'name', sortOrder: 'asc' }
    ).subscribe((response: any) => {
      this.popupSubServiceOptions = (response?.data?.data || []).map((item: any) => ({
        id: item.id,
        name: item.name || item.codeValue || '',
        ...item
      }));
    });
  }

  // Typeahead handler for the quick code dropdown in popup
  onQuickCodeDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = environment.baseUrls.api + this.endpoints?.quickCode;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'JobMaster' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((response: any) => {
      this.quickCodeOptions = response?.data?.data || [];
    });
  }
  openAddJobDialog(): void {
    this.showAddJobDialog = true;
    this.errorMessage = '';
    if (this.popupForm) {
      this.popupForm.reset();
    }
    this.popupSubServiceOptions = [];
    this.loadQuickCodeOptions();
  }
  // --- Reactive Form Controls ---
  popupForm!: FormGroup;
  mainForm!: FormGroup;
  addJobRoleForm!: FormGroup;
  deleteJobRole(task: any, index: number): void {
    this.http.delete(environment.baseUrls.api + this.endpoints.deleteTask + '/' + task.id).subscribe({
      next: (res: any) => {
        if (Array.isArray(this.model.taskMaster)) {
          this.model.taskMaster.splice(index, 1);
        }
        this.utilityService.showSuccess('Task deleted successfully');
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to delete task.';
      }
    });
  }
  // For delete confirmation dialog
  showDeleteDialog: boolean = false;
  private deleteTaskIndex: number | null = null;
  private deleteTaskObj: any = null;

  get taskActionsArray(): FormArray {
    return this.taskActionsForm.get('taskActions') as FormArray;
  }

  get taskInstructionsArray(): FormArray {
    return this.taskInstructionsForm.get('taskInstructions') as FormArray;
  }


  handleDeleteConfirmed() {
    if (this.deleteTaskObj != null && this.deleteTaskIndex != null) {
      this.deleteJobRole(this.deleteTaskObj, this.deleteTaskIndex);
    }
    this.showDeleteDialog = false;
    this.deleteTaskObj = null;
    this.deleteTaskIndex = null;
  }

  handleDeleteCancelled() {
    this.showDeleteDialog = false;
    this.deleteTaskObj = null;
    this.deleteTaskIndex = null;
  }

  confirmDeleteJobRole(task: any, index: number) {
    this.deleteTaskObj = task;
    this.deleteTaskIndex = index;
    this.showDeleteDialog = true;
  }

  addNewJobRoleRow() {
	// Validation: Only add new row if previous row is filled and not editing
	const tasks = this.model?.taskMaster || [];
	if (Array.isArray(tasks) && tasks.length > 0) {
		const last = tasks[tasks.length - 1];
		if (last.editing || !last.name || !last.sequence) {
			this.utilityService.showWarn('Please fill all fields in the current row before adding a new one.');
			return;
		}
		// Check for duplicate name (case-insensitive, trimmed)
		const nameToCheck = last.name?.trim().toLowerCase();
		if (nameToCheck && tasks.slice(0, -1).some((t: any) => (t.name?.trim().toLowerCase() === nameToCheck))) {
			this.utilityService.showWarn('Duplicate task name is not allowed.');
			return;
		}
	}
	if (!Array.isArray(this.model.taskMaster)) this.model.taskMaster = [];
	
	// Add new row
	this.model.taskMaster.push({
		id: null,
		name: this.activitySelected?.name || '',
		repeat: this.activitySelected?.repeat || false,
		multiUser: this.activitySelected?.multiUser || false,
		mandatory: this.activitySelected?.mandatory || false,
		taskActions: this.activitySelected?.taskActions || [],
		taskInstructions: this.activitySelected?.taskInstructions || [],
		sequence: this.model.taskMaster.length + 1,
		editing: true
	});
	this.activitySelected = null;
	// Navigate to last page with proper rendering
	if (this.dataTable && this.model?.taskMaster) {
		// Use setTimeout with longer delay to ensure DOM update
		setTimeout(() => {
			const totalRecords = this.model.taskMaster.length;
			const rows = this.dataTable.rows || 10;
			const lastPage = Math.ceil(totalRecords / rows) - 1;
			
			// Reset table to trigger re-render
			this.dataTable.reset();
			
			// Then navigate to last page
			setTimeout(() => {
				this.dataTable.first = lastPage * rows;
			}, 50);
		}, 100);
	}
}

  editJobRoleRow(task: any) {
    this.model.taskMaster.forEach((t: any) => t.editing = false);
    task.editing = true;
  }

  saveJobRoleEdit(task: any) {
    if (!task.name || !task.sequence) {
      this.utilityService.showWarn('Please fill all fields before saving.');
      return;
    }
    // Check for duplicate name (case-insensitive, trimmed) in other rows
    const nameToCheck = task.name.trim().toLowerCase();
    const isDuplicate = (this.model.taskMaster || []).some((t: any) => t !== task && t.name && t.name.trim().toLowerCase() === nameToCheck);
    if (isDuplicate) {
      this.utilityService.showWarn('Duplicate task name is not allowed.');
      return;
    }
    const payload = {
      name: task.name,
      repeat: !!task.repeat,
      multiUser: !!task.multiUser,
      mandatory: !!task.mandatory,
      sequence: task.sequence,
      jobMasterId: this.model.jobId,
      taskActions: task.taskActions || [],
      taskInstructions: task.taskInstructions || []
    };
    if (!task.id) {
      // New row, call add-task
      this.http.post(environment.baseUrls.api + this.endpoints.addTask, payload).subscribe({
        next: (res: any) => {
          if (res?.data?.id) {
            task.id = res.data.id;
          }
          task.editing = false;
          this.utilityService.showSuccess('Task added successfully');
        },
        error: (err) => {
          this.utilityService.showError(err?.error?.message || 'Failed to add task.');
        }
      });
    } else {
      // Existing row, call update-task
      this.http.put(environment.baseUrls.api + this.endpoints.updateTask + '/' + task.id, payload).subscribe({
        next: () => {
          task.editing = false;
          this.utilityService.showSuccess('Task updated successfully');
        },
        error: (err) => {
          this.utilityService.showError(err?.error?.message || 'Failed to update task.');
        }
      });
    }
  }

  cancelJobRoleEdit(task: any) {
    if (!task.id) {
      // Remove if it's a new row
      const idx = this.model.taskMaster.indexOf(task);
      if (idx > -1) this.model.taskMaster.splice(idx, 1);
    } else {
      task.editing = false;
    }
  }


  // Loads service options and, if prefillData is present, triggers the full prefill chain
  loadServiceOptions(callback?: () => void) {
    const url = environment.baseUrls.api + this.endpoints.searchService;
    const payload = { include: { serviceName: true, SubService: true }, sortBy: 'nameCode', sortOrder: 'asc' };
    this.http.post(url, payload).subscribe((response: any) => {
      this.serviceOptions = (response?.data?.data || []).map((item: any) => ({
        id: item.id,
        codeValue: item.serviceName?.nameCode || '',
        SubService: item.SubService || [],
        ...item
      }));
      // Always try to prefill dropdowns after serviceOptions are loaded if possible
      if (this.prefillData) {
        this.prefillDropdownsAndTable();
      } else if (
        this.model &&
        Array.isArray(this.model.taskMaster) &&
        this.model.taskMaster.length === 1 &&
        this.model.taskMaster[0].jobMasterId &&
        !this.model.jobId // Only if not already set
      ) {
        const task = this.model.taskMaster[0];
        const job = (this.optionsMap['jobId'] || []).find(j => j.id === task.jobMasterId);
        if (job) {
          this.prefillData = {
            jobName: { id: job.id },
            subService: job.subService ? { id: job.subService.id, serviceMaster: job.subService.serviceMaster } : undefined,
            TaskMaster: [task]
          };
          this.prefillDropdownsAndTable();
        }
      }
      if (callback) callback();
    });
  }

  // Prefill all dropdowns and the task table after async option loading
  prefillDropdownsAndTable() {
  this.isEditMode = true; // Set edit mode to true when pre-filling
  const data = this.prefillData;
  if (!data) return;
  
  // Prefill by setting Service first, then Sub Service, then Job, using nested objects from the API response
  let jobObj = null;
  if (data.jobName && data.jobName.id && this.optionsMap['jobId']) {
    jobObj = this.optionsMap['jobId'].find(j => String(j?.jobName?.id) === String(data.jobName.id));
  }
  
  let subServiceId = null;
  let serviceId = null;
  let jobId = null;
  
  if (jobObj) {
    jobId = jobObj.id;
    if (jobObj.subService && jobObj.subService.id) {
      subServiceId = jobObj.subService.id;
      if (jobObj.subService.serviceMaster && jobObj.subService.serviceMaster.id) {
        serviceId = jobObj.subService.serviceMaster.id;
      }
    }
  }
  
  // 1. Set Service first
  if (serviceId) {
    const svcOpt = this.serviceOptions.find(opt => String(opt.id) === String(serviceId));
    this.mainForm.get('mainSelectedService')?.setValue(svcOpt ? svcOpt.id : serviceId);
    this.onMainServiceChange(() => {
      // 2. Set Sub Service after Service options are loaded
      if (subServiceId) {
        const subOpt = this.mainSubServiceOptions.find(opt => String(opt.id) === String(subServiceId));
        this.mainForm.get('mainSelectedSubService')?.setValue(subOpt ? subOpt.id : subServiceId);
        this.onMainSubServiceChange(() => {
          // 3. Set Job after Sub Service options are loaded
          if (jobId) {
            const jobOpt = this.mainJobOptions.find(opt => String(opt.id) === String(jobId));
            // Set the form control value directly so the dropdown is prefilled
            this.mainForm.get('jobId')?.setValue(jobOpt ? jobOpt.id : jobId);
            this.model.jobId = jobOpt ? jobOpt.id : jobId;
            
            // Clear and repopulate model.taskMaster as plain array
            this.model.taskMaster = [];
            if (jobObj && Array.isArray(jobObj.TaskMaster)) {
              jobObj.TaskMaster.forEach((task: any, idx: number) => {
                this.model.taskMaster.push({
                  id: task.id || null,
                  name: task.name || '',
                  repeat: !!task.repeat,
                  multiUser: !!task.multiUser,
                  mandatory: !!task.mandatory,
                  taskActions: Array.isArray(task.taskActions) ? task.taskActions : [],
                  taskInstructions: Array.isArray(task.taskInstructions) ? task.taskInstructions : [],
                  sequence: task.sequence != null ? task.sequence : idx + 1,
                  editing: false
                });
              });
            }
          }
          this.prefillData = null;
        });
      }
    });
  }
}

  // Modified onMainServiceChange to accept callback for async prefill
  onMainServiceChange(callback?: () => void) {
    const selected = this.serviceOptions.find(s => s.id === this.mainForm.get('mainSelectedService')?.value);
    this.mainSubServiceOptions = selected?.SubService?.map((sub: any) => ({
      id: sub.id,
      name: sub.name || sub.codeValue || '',
      ...sub
    })) || [];
    this.mainForm.get('mainSelectedSubService')?.setValue(null);
    this.mainJobOptions = [];
    this.model.jobId = null;
    if (callback) callback();
  }

  // Modified onMainSubServiceChange to accept callback for async prefill
  onMainSubServiceChange(callback?: () => void) {
    if (!this.mainForm.get('mainSelectedSubService')?.value) {
      this.mainJobOptions = [];
      this.model.jobId = null;
      this.mainForm.get('jobId')?.setValue(null);
      this.model.taskMaster = [];
      if (callback) callback();
      return;
    }
    const url = environment.baseUrls.api + this.endpoints.searchJob;
    const payload = {
      include: {
        TaskMaster:{
            "include": {
                "taskActions": true,
                "taskInstructions": true
            }
        },
        jobName: {
          "include": {
              "jobName": {
                  "select": {
                      "id": true,
                      "moduleName": true,
                      "codeValue": true
                  }
              }
          }
      }
      },
      filters: { subServiceId: this.mainForm.get('mainSelectedSubService')?.value },
      sortBy: 'jobName.jobName.codeValue',
      sortOrder: 'asc'
    };
    this.http.post(url, payload).subscribe((res: any) => {
      this.mainJobOptions = res?.data?.data || [];
      // Only prefill job in edit mode
      if (!this.isEditMode) {
        this.model.jobId = null;
        this.mainForm.get('jobId')?.setValue(null);
        this.model.taskMaster = [];
      }
      if (callback) callback();
    });
  }
  closeAddJobDialog() {
    this.showAddJobDialog = false;
    this.errorMessage = '';
    this.popupForm.reset();
    this.popupSubServiceOptions = [];
  }
  onServiceChange() {
    // Not needed with reactive forms
  }

  onPopupServiceChange() {
    const selected = this.serviceOptions.find(s => s.id === this.popupForm.get('popupSelectedService')?.value);
    this.popupSubServiceOptions = selected?.SubService?.map((sub: any) => ({
      id: sub.id,
      name: sub.name || sub.codeValue || '',
      ...sub
    })) || [];
    this.popupForm.get('popupSelectedSubService')?.setValue(null);
  }

  // Main form service change


  loadQuickCodeOptions() {
    const url = environment.baseUrls.api + this.endpoints.quickCode;
    const payload = { filters: { codeType: 'JobMaster' }, sortBy: 'codeValue', sortOrder: 'asc' };
    this.http.post(url, payload).subscribe((response: any) => {
      this.quickCodeOptions = response?.data?.data || [];
    });
  }

  saveNewJob() {
    const url = environment.baseUrls.api + this.endpoints.addJob;
    const payload = {
      subServiceId: this.popupForm.get('popupSelectedSubService')?.value,
      quickCodeId: this.popupForm.get('popupSelectedQuickCode')?.value,
      instructions: this.popupForm.get('popupInstructions')?.value,
      descriptions: this.popupForm.get('popupNewJobDescription')?.value,
      jobType: this.popupForm.get('popupJobType')?.value,
      sequence: this.popupForm.get('popupSequence')?.value,
    };
    this.http.post(url, payload).subscribe({
      next: () => {
        this.utilityService.showSuccess('Job added successfully.');
        this.closeAddJobDialog();
        this.errorMessage = '';
        this.router.navigate(['/master/config/job']);
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to add job.';
      }
    });
  }

  model: any = { jobId: '', jobRoles: [], taskMaster: [] };

  onJobChange(): void {
  // Sync model.jobId with the form control value, fallback to empty string
  this.model.jobId = this.mainForm.get('jobId')?.value || '';
  const jobOptions = this.mainJobOptions || [];
  const selected = jobOptions.find((j: any) => j.id === this.model?.jobId);
  
  // Clear and repopulate model.taskMaster as plain array
  this.model.taskMaster = [];
  if (selected && Array.isArray(selected.TaskMaster)) {
    selected.TaskMaster.forEach((task: any, idx: number) => {
      this.model.taskMaster.push({
        id: task.id || null,
        name: task.name || '',
        repeat: !!task.repeat,
        multiUser: !!task.multiUser,
        mandatory: !!task.mandatory,
        sequence: task.sequence != null ? task.sequence : idx + 1,
        taskActions: Array.isArray(task.taskActions) ? task.taskActions : [],
        taskInstructions: Array.isArray(task.taskInstructions) ? task.taskInstructions : [],
        editing: false
      });
    });
  }
}
  loading: boolean = true;
  editingRow: any = null;
  showAddJobRoleDialog: boolean = false;


  ngOnInit(): void {
    this.checkMobile();
    window.addEventListener('resize', this.checkMobile.bind(this));
    this.loadInstructionOptions();
    this.loadActivityOptions();
    // --- Reactive Forms Setup ---
    this.popupForm = new FormGroup({
      popupSelectedService: new FormControl(null),
      popupSelectedSubService: new FormControl(null),
      popupSelectedQuickCode: new FormControl(null),
      popupJobType: new FormControl(null),
      popupNewJobDescription: new FormControl(''),
      popupInstructions : new FormControl(''),
      popupSequence: new FormControl(null),
      popupMandatory: new FormControl(true)
    });
    this.mainForm = new FormGroup({
      mainSelectedService: new FormControl(null),
      mainSelectedSubService: new FormControl(null),
      jobId: new FormControl(null),
      mainJobType: new FormControl(null),
      taskMaster: new FormArray([])
    });
    this.addJobRoleForm = new FormGroup({
      selectedQuickCode: new FormControl(null),
      newJobDescription: new FormControl('')
    });
    // Store formData for later prefill if needed
    const nav = window.history.state;
    const formData = this.navigationDataService.getData()|| nav?.row?.TaskMaster?.[0] || nav?.row || null;
    this.serviceOptions=[{id:nav?.row?.subService.serviceMaster.id,codeValue:nav?.row?.subService.serviceMaster.serviceName.nameCode}];
    this.mainForm.get('mainSelectedService')?.setValue(nav?.row?.subService.serviceMaster.id);
    this.mainSubServiceOptions=[{id:nav?.row?.subService.id,name:nav?.row?.subService.name}];
    this.mainForm.get('mainSelectedSubService')?.setValue(nav?.row?.subService.id);
    this.mainJobOptions=[nav?.row];
    this.mainForm.get('jobId')?.setValue(nav?.row?.id);
    formData.jobMasterId=formData.jobMasterId||nav?.row?.id;
    this._pendingFormData = formData;
    this.loading = false;


    // Always fetch jobs, and after jobs are loaded, try prefill if formData exists
    this.fetchJobs(() => {
      if (this._pendingFormData) {
        this._runPrefillFromFormData(this._pendingFormData);
        this._pendingFormData = null;
      }
    });
    this.loadServiceOptions();
  }

  // Helper to run prefill logic from formData
  private _runPrefillFromFormData(formData: any) {
  // Log the job object from API if available
  if (formData && formData.jobMasterId && this.optionsMap['jobId']) {
    const apiJob = this.optionsMap['jobId'].find(j => String(j.id) === String(formData.jobMasterId));
    Object.keys(apiJob).forEach(key => {
      this.model[key] = apiJob[key];
    });
    this.model.jobId = formData.jobMasterId || null;
  }
  
  if (formData) {
    // EDIT: If formData has jobName/subService, treat as edit and prefill dropdowns/task table
    if (formData.jobName && formData.subService) {
      this.prefillData = formData;
      // Dropdowns and table will be prefilled after service options load
    } else if (
      formData.name && formData.sequence &&
      !formData.jobName && !formData.subService
    ) {
      // Treat as single task prefill (edit from task row)
      this.model.taskMaster = this.model?.TaskMaster || [
        {
          id: formData.id,
          name: formData.name,
          repeat: formData.repeat,
          multiUser: formData.multiUser,
          taskActions: Array.isArray(formData.taskActions) ? formData.taskActions : [],
          taskInstructions: Array.isArray(formData.taskInstructions) ? formData.taskInstructions : [],
          mandatory: formData.mandatory,
          sequence: formData.sequence,
          jobMasterId: formData.jobMasterId,
          isActive: formData.isActive,
          clientId: formData.clientId,
          createdAt: formData.createdAt,
          updateAt: formData.updateAt,
          createdBy: formData.createdBy,
          createdById: formData.createdById,
          createdByRole: formData.createdByRole,
          updateBy: formData.updateBy,
          editing: false
        }
      ];
      
      // Try to prefill dropdowns if jobMasterId is present
      if (formData.jobMasterId) {
        // Find job in optionsMap if already loaded
        const job = (this.optionsMap['jobId'] || []).find(j => j.id === formData?.jobMasterId);
        if (job) {
          this.prefillData = {
            jobName: { id: job.id },
            subService: job.subService ? { id: job.subService.id, serviceMaster: job.subService.serviceMaster } : undefined,
            TaskMaster: this.model?.TaskMaster || [
              {
                id: formData?.id,
                name: formData?.name,
                repeat: formData?.repeat,
                multiUser: formData?.multiUser,
                taskActions: Array.isArray(formData?.taskActions) ? formData.taskActions : [],
                taskInstructions: Array.isArray(formData?.taskInstructions) ? formData.taskInstructions : [],
                mandatory: formData?.mandatory,
                sequence: formData?.sequence,
                jobMasterId: formData?.jobMasterId,
                isActive: formData?.isActive,
                clientId: formData?.clientId,
                createdAt: formData?.createdAt,
                updateAt: formData?.updateAt,
                createdBy: formData?.createdBy,
                createdById: formData?.createdById,
                createdByRole: formData?.createdByRole,
                updateBy: formData?.updateBy,
                editing: false
              }
            ]
          };
          this.serviceOptions = [{id: job.subService.serviceMaster.id, codeValue: job.subService.serviceMaster.serviceName.nameCode}];
          this.mainForm.get('mainSelectedService')?.setValue(job.subService.serviceMaster.id);
          this.mainSubServiceOptions = [{id: job.subService.id, name: job.subService.name}];
          this.mainForm.get('mainSelectedSubService')?.setValue(job.subService.id);
          this.mainJobOptions = [job];
          this.mainForm.get('jobId')?.setValue(job.id);
        } else {
          // If not found, fallback to clearing dropdowns
          this.mainForm.get('mainSelectedService')?.setValue(null);
          this.mainForm.get('mainSelectedSubService')?.setValue(null);
          this.model.jobId = null;
          this.mainJobOptions = [];
          this.mainSubServiceOptions = [];
          this.prefillData = null;
        }
      } else {
        // No jobMasterId, fallback to clearing dropdowns
        this.mainForm.get('mainSelectedService')?.setValue(null);
        this.mainForm.get('mainSelectedSubService')?.setValue(null);
        this.model.jobId = null;
        this.mainJobOptions = [];
        this.mainSubServiceOptions = [];
        this.prefillData = null;
      }
    } else {
      // ADD: No prefill, keep form empty
      this.model = { jobId: '', jobRoles: [], taskMaster: [] };
      this.mainForm.get('mainSelectedService')?.setValue(null);
      this.mainForm.get('mainSelectedSubService')?.setValue(null);
      this.model.jobId = null;
      this.mainJobOptions = [];
      this.mainSubServiceOptions = [];
      this.prefillData = null;
    }
  } else {
    // ADD: No prefill, keep form empty
    this.model = { jobId: '', jobRoles: [], taskMaster: [] };
    this.model.jobId = null;
    this.mainJobOptions = [];
    this.mainSubServiceOptions = [];
    this.prefillData = null;
  }
}

  checkMobile() {
    this.isMobile = window.innerWidth <= 965;
  }

  // fetchJobs now accepts a callback for when jobs are loaded
  fetchJobs(callback?: () => void) {
    const payload = {
      page: 1,
      limit: 50,
      sortBy: 'jobName.jobName.codeValue',
      sortOrder: 'asc',
      select: {
        id: true,
        instructions: true,
        descriptions: true,
        TaskMaster:{
            "include": {
                "taskActions": true,
                "taskInstructions": true
            }
        },
        jobName: {
          include: {
            jobName: {
              select: {
                id: true,
                moduleName: true,
                codeValue: true
              }
            }
          }
        },
        subService: {
          select: {
            id: true,
            name: true,
            serviceMaster: {
              select: {
                id: true,
                serviceName: true,
                serviceCode: true
              }
            }
          }
        }
      }
    };
    this.http.post(environment.baseUrls.api + this.endpoints.searchJob, payload).subscribe((res: any) => {
      // Store the full job objects as returned by the API
      this.optionsMap['jobId'] = (res?.data?.data || []).map((job: any) => ({ ...job }));
      // Debug: log the first job object to verify structure
      if (this.optionsMap['jobId'].length > 0) {
      }
      if (callback) callback();
    });
  }

  goBack() {
    this.router.navigate(['/master/config/job']);
  }

  onInstructionDropdownTypeahead(event: any) {
        this.loadInstructionOptions(event?.filter ?? '');
    }

    loadInstructionOptions(searchTerm: string = ''): void {
        const url = environment.baseUrls.api + this.endpoints.getInstructions;
        const payload: any = {
            limit: 25,
            page: 1,
            sortBy: "nameCode", sortOrder: "asc",
            select: {id : true, name : true, nameCode : true, description: true},
            filters: {instructionType:{codeValue:'Delivery'}}
        };
        if(searchTerm && searchTerm?.length<2){
            return;
        }
        if (searchTerm) {
            payload.filters = {...payload.filters, nameCode: { contains: searchTerm } };
        }
        if (payload.filter) {
            delete payload.filter;
        }

        this.commonFunctionService.postApi(url, payload)
            .subscribe((response: any) => {
                this.instructionOptions = (response?.data?.data || []).map((item: any) => ({
                    label: item.nameCode,
                    value: item.id,
                    data: item
                }));
            }, (error: any) => {
                this.instructionOptions = this.instructionOptions || [];
            });
    }

  createTaskActionFormGroup(action?: any): FormGroup {
    return this.fb.group({
      id: [action?.id || null],
      actionType: [action?.actionType || null, Validators.required],
      actionText: [action?.actionText || '', Validators.required],
      mandatory: [action?.mandatory || false]
    });
  }

 
  openTaskActionsDialog(taskActions: any[], task?: any) {
    this.currentEditingTask = task || null;
    
    // Clear existing form array
    this.taskActionsArray.clear();
    
    // Ensure taskActions is an array
    const actions = Array.isArray(taskActions) ? taskActions : [];
    
    // Populate form array with existing actions
    if (actions.length > 0) {
      actions.forEach(action => {
        this.taskActionsArray.push(this.createTaskActionFormGroup(action));
      });
    }
    
    this.showTaskActionsDialog = true;
  }

  
  addTaskAction() {
    this.taskActionsArray.push(this.createTaskActionFormGroup());
  }

  
  removeTaskAction(index: number) {
    this.taskActionsArray.removeAt(index);
  }

  
  saveTaskActions() {
  if (this.taskActionsForm.invalid) {
    // Mark all fields as touched to show validation errors
    Object.keys(this.taskActionsArray.controls).forEach(key => {
      const control = this.taskActionsArray.controls[+key];
      Object.keys((control as FormGroup).controls).forEach(fieldKey => {
        (control as FormGroup).controls[fieldKey].markAsTouched();
      });
    });
    this.utilityService.showWarn('Please fill all required fields.');
    return;
  }

  if (this.currentEditingTask) {
    // Update the task's taskActions array with all form values including id
    this.currentEditingTask.taskActions = this.taskActionsArray.value;
  }
  
  this.closeTaskActionsDialog();
  this.utilityService.showSuccess('Task actions updated successfully.');
}

  
  closeTaskActionsDialog() {
    this.showTaskActionsDialog = false;
    this.currentEditingTask = null;
    this.taskActionsArray.clear();
  }

  
  createTaskInstructionFormGroup(instruction?: any): FormGroup {
    return this.fb.group({
      id: [instruction?.id || null],
      instructionId: [instruction?.instructionId || null, Validators.required],
      remarks: [instruction?.remarks || '']
    });
  }

  
  openTaskInstructionsDialog(taskInstructions: any[], task?: any) {
    this.currentEditingTask = task || null;
    
    // Clear existing form array
    this.taskInstructionsArray.clear();
    
    // Ensure taskInstructions is an array
    const instructions = Array.isArray(taskInstructions) ? taskInstructions : [];
    
    // Populate form array with existing instructions
    if (instructions.length > 0) {
      instructions.forEach(instruction => {
        this.taskInstructionsArray.push(this.createTaskInstructionFormGroup(instruction));
      });
    }
    
    this.showTaskInstructionsDialog = true;
  }

  
  addTaskInstruction() {
    this.taskInstructionsArray.push(this.createTaskInstructionFormGroup());
  }

 
  removeTaskInstruction(index: number) {
    this.taskInstructionsArray.removeAt(index);
  }

  
  saveTaskInstructions() {
  if (this.taskInstructionsForm.invalid) {
    // Mark all fields as touched to show validation errors
    Object.keys(this.taskInstructionsArray.controls).forEach(key => {
      const control = this.taskInstructionsArray.controls[+key];
      Object.keys((control as FormGroup).controls).forEach(fieldKey => {
        (control as FormGroup).controls[fieldKey].markAsTouched();
      });
    });
    this.utilityService.showWarn('Please fill all required fields.');
    return;
  }

  if (this.currentEditingTask) {
    // Update the task's taskInstructions array with all form values including id
    this.currentEditingTask.taskInstructions = this.taskInstructionsArray.value;
  }
  
  this.closeTaskInstructionsDialog();
  this.utilityService.showSuccess('Task instructions updated successfully.');
}

  
  closeTaskInstructionsDialog() {
    this.showTaskInstructionsDialog = false;
    this.currentEditingTask = null;
    this.taskInstructionsArray.clear();
  }

}
