import { Component, inject, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule, ReactiveFormsModule, FormGroup, FormControl } from '@angular/forms';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { ActivatedRoute, Router } from '@angular/router';
import { CheckboxModule } from 'primeng/checkbox';

@Component({
    selector: 'app-job-master-edit',
    standalone: true,
    imports: [CommonModule, DialogModule, DropdownModule, ButtonModule, InputTextModule, FormsModule, ReactiveFormsModule, CheckboxModule],
    templateUrl: './job-master-edit.component.html',
    styleUrl: './job-master-edit.component.scss'
})
export class JobMasterEditComponent implements OnInit {
    viewOnly = false;

    jobTypeOptions = [
        { label: 'TRANSPORT', value: 'TRANSPORT' },
        { label: 'NON_TRANSPORT', value: 'NON_TRANSPORT' }
    ];

    // Centralized API endpoints as a class property
    endpoints = {
        searchService: 'service/search-service',
        searchSubService: 'subService/search-subService',
        quickCode: 'quick/search-generalCode',
        updateJob: 'job/update-job',
        addJob: 'job/add-job'
    };

    private commonFunctionService = inject(CommonFunctionService);

    initialState: any;
    errorMessage: string = '';
    isMobile = false;
    serviceOptions: any[] = [];
    subServiceOptions: any[] = [];
    quickCodeOptions: any[] = [];
    jobId: string = '';
    editForm!: FormGroup;
    addEditType: 'Save' | 'Update' = 'Save';
    private http = inject(HttpClient);
    private utilityService = inject(UtilityService);
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    // Typeahead handler for the service dropdown
    onServiceDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const endpoint = environment.baseUrl + this.endpoints.searchService;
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

    // Typeahead handler for the sub-service dropdown
    onSubServiceDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const selectedServiceId = this.editForm.get('service')?.value;
        if (!selectedServiceId) return;
        const endpoint = environment.baseUrl + this.endpoints.searchSubService;
        this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'name', { filter: { serviceMasterId: selectedServiceId } })
            .subscribe((response: any) => {
                this.subServiceOptions = (response?.data?.data || []).map((item: any) => ({
                    id: item.id,
                    name: item.name || item.codeValue || '',
                    ...item
                }));
            });
    }

    // Typeahead handler for the quick code dropdown
    onQuickCodeDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const endpoint = environment.baseUrl + this.endpoints.quickCode;
        this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'codeValue', { filter: { codeType: 'JobMaster' } })
            .subscribe((response: any) => {
                this.quickCodeOptions = response?.data?.data || [];
            });
    }
    ngOnInit(): void {
        this.checkMobile();
        window.addEventListener('resize', this.checkMobile.bind(this));
        if (window.history.state && window.history.state.row) {
            this.addEditType = 'Update';
        } else {
            this.addEditType = 'Save';
        }
        this.editForm = new FormGroup({
            service: new FormControl(null),
            subService: new FormControl(null),
            quickCodeId: new FormControl(null),
            jobType: new FormControl(null),
            descriptions: new FormControl(''),
            instructions: new FormControl(''),
            sequence: new FormControl(1),
            mandatory: new FormControl(true)
        });
        this.loadServiceOptions();
        this.loadQuickCodeOptions();
        // Use navigation state for edit/view data, like ServiceMaster
        const state = window.history.state;
        if (state && state.viewOnly) {
            this.viewOnly = true;
        }
        if (state && state.row) {
            // Store initial state for reset
            this.initialState = JSON.parse(JSON.stringify(state.row));
            this.jobId = state.row.id || '';
            // Patch values after serviceOptions are loaded
            setTimeout(() => {
                this.editForm.patchValue({
                    service: state.row.subService && state.row.subService.serviceMaster ? state.row.subService.serviceMaster.id : null,
                    subService: state.row.subService ? state.row.subService.id : null,
                    quickCodeId: state.row.jobName ? state.row.jobName.id : null,
                    jobType: state.row.jobType || null,
                    instructions: state.row.instructions || '',
                    descriptions: state.row.descriptions || '',
                    sequence: state.row.sequence || 1,
                    mandatory: state.row.mandatory || false
                });
                this.onServiceChange(false);
                if (this.viewOnly) {
                    this.editForm.disable({ emitEvent: false });
                }
            }, 0);
        }
    }

    resetForm() {
        if (this.initialState) {
            this.editForm.patchValue({
                service: this.initialState.subService && this.initialState.subService.serviceMaster ? this.initialState.subService.serviceMaster.id : null,
                subService: this.initialState.subService ? this.initialState.subService.id : null,
                quickCodeId: this.initialState.jobName ? this.initialState.jobName.id : null,
                jobType: this.initialState.jobType || null,
                instructions: this.initialState.instructions || '',
                descriptions: this.initialState.descriptions || '',
                sequence: this.initialState.sequence || 1,
                mandatory: this.initialState.mandatory || false
            });
            this.onServiceChange(false);
        }
    }

    checkMobile() {
        this.isMobile = window.innerWidth <= 965;
    }

    loadServiceOptions() {
        const url = environment.baseUrl + this.endpoints.searchService;
        const payload = { include: { serviceName: true, SubService: true } };
        this.http.post(url, payload).subscribe((response: any) => {
            this.serviceOptions = (response?.data?.data || []).map((item: any) => ({
                id: item.id,
                codeValue: item.serviceName?.codeValue || '',
                SubService: item.SubService || [],
                ...item
            }));
            // Patch values after serviceOptions are loaded
            const state = window.history.state;
            if (state && state.row) {
                this.editForm.patchValue({
                    service: state.row.subService?.serviceMaster?.id ?? null,
                    subService: state.row.subService?.id ?? null
                });
                this.onServiceChange(false);
            }
        });
    }

    onServiceChange(clearSubService = false) {
        const selectedServiceId = this.editForm.get('service')?.value;
        const selected = this.serviceOptions.find(s => s.id === selectedServiceId);
        this.subServiceOptions = selected?.SubService?.map((sub: any) => ({
            id: sub.id,
            name: sub.name || sub.codeValue || '',
            ...sub
        })) || [];
        if (clearSubService) {
            this.editForm.get('subService')?.setValue(null);
        }
    }

    loadQuickCodeOptions() {
        const url = environment.baseUrl + this.endpoints.quickCode;
        const payload = { filters: { codeType: 'JobMaster' } };
        this.http.post(url, payload).subscribe((response: any) => {
            this.quickCodeOptions = response?.data?.data || [];
        });
    }

    // No loadJobDetails needed; data comes from navigation state

    saveJob() {
        const service = this.editForm.get('service')?.value;
        const subService = this.editForm.get('subService')?.value;
        const quickCodeId = this.editForm.get('quickCodeId')?.value;
        const instructions = this.editForm.get('instructions')?.value;
        const descriptions = this.editForm.get('descriptions')?.value;
        const sequence = this.editForm.get('sequence')?.value;
        const mandatory = this.editForm.get('mandatory')?.value;
        const jobType = this.editForm.get('jobType')?.value;

        if (!service || !subService || !quickCodeId) {
            this.errorMessage = 'All fields are required.';
            return;
        }
        const id = window?.history?.state?.row?.id;
        const payload = {
            subServiceId: subService,
            quickCodeId: quickCodeId,
            jobType: jobType,
            instructions: instructions,
            descriptions: descriptions,
            sequence: sequence,
            mandatory: mandatory
        };
        if (id) {
            const url = environment.baseUrl + this.endpoints.updateJob + '/' + id;
            this.http.put(url, payload).subscribe({
                next: () => {
                    this.utilityService.openSnackBar('Job updated successfully.');
                    this.router.navigate(['/master/config/job']);
                },
                error: (err) => {
                    this.errorMessage = err?.error?.message || 'Failed to update job.';
                }
            });
        }else{
            const url = environment.baseUrl + this.endpoints.addJob;
            this.http.post(url, payload).subscribe({
                next: () => {
                    this.utilityService.openSnackBar('Job added successfully.');
                    this.router.navigate(['/master/config/job']);
                },
                error: (err) => {
                    this.errorMessage = err?.error?.message || 'Failed to add job.';
                }
            });
        }
       
    }

    cancelEdit() {
        this.router.navigate(['/master/config/job']);
    }
}
