// ...existing code...
import { Component, inject, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
    selector: 'app-job-master-edit',
    standalone: true,
    imports: [CommonModule, DialogModule, DropdownModule, ButtonModule, InputTextModule, FormsModule],
    templateUrl: './job-master-edit.component.html',
    styleUrl: './job-master-edit.component.scss'
})
export class JobMasterEditComponent implements OnInit {
    initialState: any;
    errorMessage: string = '';
    isMobile = false;
    serviceOptions: any[] = [];
    selectedService: any = null;
    subServiceOptions: any[] = [];
    selectedSubService: any = null;
    quickCodeOptions: any[] = [];
    selectedQuickCode: any = null;
    jobDescription: string = '';
    jobId: string = '';
    private http = inject(HttpClient);
    private utilityService = inject(UtilityService);
    private route = inject(ActivatedRoute);
    private router = inject(Router);

    ngOnInit(): void {
        this.checkMobile();
        window.addEventListener('resize', this.checkMobile.bind(this));
        this.loadServiceOptions();
        this.loadQuickCodeOptions();
        // Use navigation state for edit data, like ServiceMaster
        const state = window.history.state;
        if (state && state.row) {
            // Store initial state for reset
            this.initialState = JSON.parse(JSON.stringify(state.row));
            this.jobId = state.row.id;
            // Patch values after serviceOptions are loaded
            setTimeout(() => {
                this.selectedService = state.row.subService?.serviceMaster?.id;
                this.onServiceChange(false);
                this.selectedSubService = state.row.subService?.id;
                this.selectedQuickCode = state.row.jobName?.id;
                this.jobDescription = state.row.instructions;
            }, 0);
        }
    }

    resetForm() {
        if (this.initialState) {
            this.selectedService = this.initialState.subService?.serviceMaster?.id;
            this.onServiceChange(false);
            this.selectedSubService = this.initialState.subService?.id;
            this.selectedQuickCode = this.initialState.jobName?.id;
            this.jobDescription = this.initialState.instructions;
        }
    }

    checkMobile() {
        this.isMobile = window.innerWidth <= 965;
    }

    loadServiceOptions() {
        const url = environment.baseUrl + 'service/search-service';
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
                this.selectedService = state.row.subService?.serviceMaster?.id;
                this.onServiceChange(false);
                this.selectedSubService = state.row.subService?.id;
            }
        });
    }

    onServiceChange(clearSubService = false) {
        const selected = this.serviceOptions.find(s => s.id === this.selectedService);
        this.subServiceOptions = selected?.SubService?.map((sub: any) => ({
            id: sub.id,
            name: sub.name || sub.codeValue || '',
            ...sub
        })) || [];
        if (clearSubService) {
            this.selectedSubService = null;
        }
    }

    loadQuickCodeOptions() {
        const url = environment.baseUrl + 'quick/search-generalCode';
        const payload = { filters: { codeType: 'JobMaster' } };
        this.http.post(url, payload).subscribe((response: any) => {
            this.quickCodeOptions = response?.data?.data || [];
        });
    }

    // No loadJobDetails needed; data comes from navigation state

    saveJob() {
        if (!this.selectedService || !this.selectedSubService || !this.selectedQuickCode || !this.jobDescription) {
            this.errorMessage = 'All fields are required.';
            return;
        }
        const url = environment.baseUrl + 'job/update-job/' + this.jobId;
        const payload = {
            // serviceId: this.selectedService,
            subServiceId: this.selectedSubService,
            quickCodeId: this.selectedQuickCode,
            instructions: this.jobDescription
        };
        this.http.put(url, payload).subscribe({
            next: () => {
                this.utilityService.openSnackBar('Job updated successfully.');
                this.router.navigate(['/master/config/job']);
            },
            error: (err) => {
                this.errorMessage = err?.error?.message || 'Failed to update job.';
            }
        });
    }

    cancelEdit() {
        this.router.navigate(['/master/config/job']);
    }
}
