import { CommonFunctionService } from '@/shared/services/common-function.service';
import { Component, inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormBuilder, ReactiveFormsModule, FormArray } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { ConfigService } from '../../config.service';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { Router } from '@angular/router';
import { NavigationDataService } from '@/shared/services/navigation-data.service';

@Component({
  selector: 'app-job-master-form',
  standalone: true,
  imports: [CommonModule, DialogModule, DropdownModule, TableModule, ButtonModule, InputTextModule, FormsModule, ReactiveFormsModule],
  templateUrl: './job-master-form.component.html',
  styleUrl: './job-master-form.component.scss'
})
export class JobMasterFormComponent implements OnInit {
  private commonFunctionService = inject(CommonFunctionService);

  // Typeahead handler for the service dropdown
  onMainServiceDropdownTypeahead(event: any) {
    console.log('Job form typeahead event:', event);
    const searchTerm = event?.filter ?? '';
    const endpoint = environment.baseUrl + 'service/search-service';
    // Use codeValue for filtering
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'serviceName.codeValue', { include: { serviceName: true, SubService: true } })
      .subscribe((response: any) => {
        this.serviceOptions = (response?.data?.data || []).map((item: any) => ({
          id: item.id,
          codeValue: item.serviceName?.codeValue || '',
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
    const endpoint = environment.baseUrl + 'subService/search-subService';
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'name', { filter: { serviceMasterId: selectedServiceId } })
      .subscribe((response: any) => {
        this.mainSubServiceOptions = (response?.data?.data || []).map((item: any) => ({
          id: item.id,
          name: item.name || item.codeValue || '',
          ...item
        }));
      });
  }

  // Typeahead handler for the job dropdown (main)
  onMainJobDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const selectedSubServiceId = this.mainForm.get('mainSelectedSubService')?.value;
    if (!selectedSubServiceId) return;
    const endpoint = environment.baseUrl + 'job/search-job';
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'jobName.codeValue', { filter: { subServiceId: selectedSubServiceId }, include: { TaskMaster: true, jobName: true } })
      .subscribe((response: any) => {
        this.mainJobOptions = response?.data?.data || [];
      });
  }

  // Typeahead handler for the sub-service dropdown in popup
  onPopupSubServiceDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const selectedServiceId = this.popupForm.get('popupSelectedService')?.value;
    if (!selectedServiceId) return;
    const endpoint = environment.baseUrl + 'subService/search-subService';
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'name', { filter: { serviceMasterId: selectedServiceId } })
      .subscribe((response: any) => {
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
    const endpoint = environment.baseUrl + 'quick/search-generalCode';
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'codeValue', { filter: { codeType: 'JobMaster' } })
      .subscribe((response: any) => {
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
  // For dynamic task rows
  get taskFormArray(): FormArray {
    return this.mainForm.get('taskMaster') as FormArray;
  }
  deleteJobRole(task: any, index: number): void {
    this.http.delete(environment.baseUrl + 'task/delete-task/' + task.id).subscribe({
      next: (res: any) => {
        if (Array.isArray(this.model.taskMaster)) {
          this.model.taskMaster.splice(index, 1);
        }
        this.utilityService.showSnackBar('Task deleted successfully');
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
    // Add a new editable row as a FormGroup to the FormArray
    const newGroup = new FormGroup({
      id: new FormControl(null),
      name: new FormControl('', []),
      title: new FormControl('', []),
      description: new FormControl('', []),
      sequence: new FormControl(this.taskFormArray.length + 1, []),
      madatory: new FormControl(false),
      editing: new FormControl(true)
    });
    this.taskFormArray.push(newGroup);
    this.model.taskMaster = this.taskFormArray.getRawValue();
  }
  // --- Class properties ---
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

  // Duplicate implementation removed. Only the correct method at the correct place remains.

  // Prefill data holder
  prefillData: any = null;

  // Popup-specific fields (now in popupForm)
  popupSubServiceOptions: any[] = [];
  // Main form-specific fields (now in mainForm)
  mainSubServiceOptions: any[] = [];
  mainJobOptions: any[] = [];

  // Example: Load service/sub-service options (replace with real API calls)

  // Loads service options and, if prefillData is present, triggers the full prefill chain
  loadServiceOptions(callback?: () => void) {
    const url = environment.baseUrl + 'service/search-service';
    const payload = { include: { serviceName: true, SubService: true } };
    this.http.post(url, payload).subscribe((response: any) => {
      this.serviceOptions = (response?.data?.data || []).map((item: any) => ({
        id: item.id,
        codeValue: item.serviceName?.codeValue || '',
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
    const data = this.prefillData;
    if (!data) return;
    // Prefill by setting Service first, then Sub Service, then Job, using nested objects from the API response
    let jobObj = null;
    if (data.jobName && data.jobName.id && this.optionsMap['jobId']) {
      jobObj = this.optionsMap['jobId'].find(j => String(j.id) === String(data.jobName.id));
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
              // Clear the FormArray
              while (this.taskFormArray.length) {
                this.taskFormArray.removeAt(0);
              }
              if (jobObj && Array.isArray(jobObj.TaskMaster)) {
                jobObj.TaskMaster.forEach((task: any, idx: number) => {
                  this.taskFormArray.push(new FormGroup({
                    id: new FormControl(task.id || null),
                    name: new FormControl(task.name || '', []),
                    title: new FormControl(task.title || '', []),
                    description: new FormControl(task.description || '', []),
                    sequence: new FormControl(task.sequence != null ? task.sequence : idx + 1, []),
                    madatory: new FormControl(!!task.madatory),
                    editing: new FormControl(false)
                  }));
                });
              }
              this.model.taskMaster = this.taskFormArray.getRawValue();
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
      if (callback) callback();
      return;
    }
    const url = environment.baseUrl + 'job/search-job';
    const payload = {
      include: {
        TaskMaster: true,
        jobName: true
      },
      filters: { subServiceId: this.mainForm.get('mainSelectedSubService')?.value },
    };
    this.http.post(url, payload).subscribe((res: any) => {
      this.mainJobOptions = res?.data?.data || [];
      this.model.jobId = null;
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
    const url = environment.baseUrl + 'quick/search-generalCode';
    const payload = { filters: { codeType: 'JobMaster' } };
    this.http.post(url, payload).subscribe((response: any) => {
      this.quickCodeOptions = response?.data?.data || [];
    });
  }

  saveNewJob() {
    const url = environment.baseUrl + 'job/add-job';
    const payload = {
      subServiceId: this.popupForm.get('popupSelectedSubService')?.value,
      quickCodeId: this.popupForm.get('popupSelectedQuickCode')?.value,
      instructions: this.popupForm.get('popupNewJobDescription')?.value
    };
    this.http.post(url, payload).subscribe({
      next: () => {
        this.utilityService.openSnackBar('Job added successfully.');
        this.closeAddJobDialog();
        this.errorMessage = '';
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to add job.';
      }
    });
  }

  model: any = { jobId: '', jobRoles: [] };

  onJobChange(): void {
    // Sync model.jobId with the form control value
    this.model.jobId = this.mainForm.get('jobId')?.value;
    const jobOptions = this.mainJobOptions || [];
    const selected = jobOptions.find((j: any) => j.id === this.model?.jobId);
    // Clear the FormArray
    while (this.taskFormArray.length) {
      this.taskFormArray.removeAt(0);
    }
    if (selected && Array.isArray(selected.TaskMaster)) {
      selected.TaskMaster.forEach((task: any, idx: number) => {
        this.taskFormArray.push(new FormGroup({
          id: new FormControl(task.id || null),
          name: new FormControl(task.name || '', []),
          title: new FormControl(task.title || '', []),
          description: new FormControl(task.description || '', []),
          sequence: new FormControl(task.sequence != null ? task.sequence : idx + 1, []),
          madatory: new FormControl(!!task.madatory),
          editing: new FormControl(false)
        }));
      });
    }
    this.model.taskMaster = this.taskFormArray.getRawValue();
  }
  loading: boolean = true;
  editingRow: any = null;
  showAddJobRoleDialog: boolean = false;


  ngOnInit(): void {
    this.checkMobile();
    window.addEventListener('resize', this.checkMobile.bind(this));
    // --- Reactive Forms Setup ---
    this.popupForm = new FormGroup({
      popupSelectedService: new FormControl(null),
      popupSelectedSubService: new FormControl(null),
      popupSelectedQuickCode: new FormControl(null),
      popupNewJobDescription: new FormControl('')
    });
    this.mainForm = new FormGroup({
      mainSelectedService: new FormControl(null),
      mainSelectedSubService: new FormControl(null),
      jobId: new FormControl(null),
      taskMaster: new FormArray([])
    });
    this.addJobRoleForm = new FormGroup({
      selectedQuickCode: new FormControl(null),
      newJobDescription: new FormControl('')
    });
    // Store formData for later prefill if needed
    const formData = this.navigationDataService.getData();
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
    }
    if (formData) {
      Object.keys(formData).forEach(key => {
        this.model[key] = formData[key];
      });
      // EDIT: If formData has jobName/subService, treat as edit and prefill dropdowns/task table
      if (formData.jobName && formData.subService) {
        this.prefillData = formData;
        // Dropdowns and table will be prefilled after service options load
      } else if (
        formData.name && formData.title && formData.description && formData.sequence &&
        !formData.jobName && !formData.subService
      ) {
        // Treat as single task prefill (edit from task row)
        this.model.taskMaster = [
          {
            id: formData.id,
            name: formData.name,
            title: formData.title,
            description: formData.description,
            sequence: formData.sequence,
            madatory: formData.madatory,
            jobMasterId: formData.jobMasterId,
            isActive: formData.isActive,
            clientId: formData.clientId,
            createdAt: formData.createdAt,
            updateAt: formData.updateAt,
            createdBy: formData.createdBy,
            createdById: formData.createdById,
            createdByRole: formData.createdByRole,
            updateBy: formData.updateBy
          }
        ];
        // Try to prefill dropdowns if jobMasterId is present
        if (formData.jobMasterId) {
          // Find job in optionsMap if already loaded
          const job = (this.optionsMap['jobId'] || []).find(j => j.id === formData.jobMasterId);
          if (job) {
            this.prefillData = {
              jobName: { id: job.id },
              subService: job.subService ? { id: job.subService.id, serviceMaster: job.subService.serviceMaster } : undefined,
              TaskMaster: [
                {
                  id: formData.id,
                  name: formData.name,
                  title: formData.title,
                  description: formData.description,
                  sequence: formData.sequence,
                  madatory: formData.madatory,
                  jobMasterId: formData.jobMasterId,
                  isActive: formData.isActive,
                  clientId: formData.clientId,
                  createdAt: formData.createdAt,
                  updateAt: formData.updateAt,
                  createdBy: formData.createdBy,
                  createdById: formData.createdById,
                  createdByRole: formData.createdByRole,
                  updateBy: formData.updateBy
                }
              ]
            };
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
      // Already handled by form controls above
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
      select: {
        id: true,
        instructions: true,
        description: true,
        TaskMaster: true,
        jobName: {
          select: {
            id: true,
            moduleName: true,
            codeValue: true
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
    this.http.post(environment.baseUrl + 'job/search-job', payload).subscribe((res: any) => {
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
  editJobRoleRow(task: any, i: number): void {
    task.editing = true;
  }
  cancelJobRoleEdit(task: any, i: number): void {
    if (!task.id) {
      this.model.taskMaster.splice(i, 1);
    } else {
      task.editing = false;
    }
  }
  saveJobRoleEdit(task: any, i: number): void {
    const name = task.name;
    const title = task.title;
    const description = task.description;
    const sequence = task.sequence;
    if (!name?.toString().trim() || !title?.toString().trim() || !description?.toString().trim() || sequence == null || sequence === '' || isNaN(Number(sequence))) {
      this.utilityService.openSnackBar('All fields are mandatory. Please fill in all fields before saving.');
      return;
    }
    task.editing = false;
    const payload = {
      name,
      title,
      description,
      sequence: parseInt(sequence, 10),
      madatory: !!task.madatory,
      jobMasterId: this.model.jobId
    };
    if (!task.id) {
      // New row, call add-task
      this.http.post(environment.baseUrl + 'task/add-task', payload).subscribe({
        next: (res: any) => {
          if (res?.data?.id) {
            task.id = res.data.id;
          }
          this.utilityService.showSnackBar('Task added successfully');
        },
        error: (err) => {
          this.errorMessage = err?.error?.message || 'Failed to add task.';
        }
      });
    } else {
      // Existing row, call update-task
      this.http.put(environment.baseUrl + 'task/update-task/' + task.id, payload).subscribe({
        next: (res: any) => {
          this.utilityService.showSnackBar('Task updated successfully');
        },
        error: (err) => {
          this.errorMessage = err?.error?.message || 'Failed to update task.';
        }
      });
    }
  }

}
