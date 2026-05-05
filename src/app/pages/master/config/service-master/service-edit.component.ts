// ...existing code...
import { Component, OnInit } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { ConfigService } from '../config.service';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from 'src/app/shared/services/common-function.service';
import { CheckboxModule } from 'primeng/checkbox';
@Component({
    selector: 'app-service-edit',
    templateUrl: './service-edit.component.html',
    styleUrl: './service-edit.component.scss',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, InputTextModule, ButtonModule, DropdownModule, CheckboxModule],
})
export class ServiceEditComponent implements OnInit {
    // Centralized API endpoints as a class property
    endpoints = {
        quickCode: 'quick/search-generalCode',
        updateService: 'config/update-service',
        addService: 'service/add-service',
        searchService: 'item/search-item',
        // Add more endpoints here as needed
    };
    private typeaheadTimeout: any;
    addEditType: 'Save' | 'Update' = 'Save';
    url = environment.baseUrls.api + this.endpoints.addService;

    onServiceDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const endpoint = `${environment.baseUrls.api}${this.endpoints.searchService}`;
        this.commonFunctionService.typeaheadDropdown(
            endpoint,
            searchTerm,
            'nameCode',
            { filters: { goodsService:{codeValue: 'Services'}}, sortBy: 'nameCode', sortOrder: 'asc' }
        ).subscribe((res: any) => {
            const arr = res?.data?.data || [];
            this.services = arr.map((s: any) => ({
                id: s.id,
                codeValue: s.nameCode,
                description: s.description
            }));
        });
    }
    private utilityService = new UtilityService();
    editForm!: FormGroup;
    serviceCode = '';
    codeValue = '';
    loading = false;
    updateSuccess = false;
    services: any[] = [];
    selectedServiceId: string | null = null;
    cnTypeOptions = [
        { label: 'HHG', value: 'HHG' },
        { label: 'Commercial', value: 'Commercial' },
    ];

    constructor(
        private fb: FormBuilder,
        private route: ActivatedRoute,
        private router: Router,
        private configService: ConfigService,
        private http: HttpClient,
        private commonFunctionService: CommonFunctionService
    ) { }

    ngOnInit(): void {
        this.editForm = this.fb.group({
            serviceNameId: [null, Validators.required],
            codeValue: [{ value: '', disabled: true }, Validators.required],
            description: ['', Validators.required],
            cnType: [null]
        });

        if (window.history.state && window.history.state.row) {
            this.addEditType = 'Update';
        } else {
            this.addEditType = 'Save';
        }

        // Direct API call to quick/search-generalCode for ServiceName
        const payload = { filters: { goodsService:{codeValue: 'Services'} }, sortBy: 'nameCode', sortOrder: 'asc' };
        this.http.post(`${environment.baseUrls.api}${this.endpoints.searchService}`, payload).subscribe((res: any) => {
            const arr = res?.data?.data || [];
            this.services = arr.map((s: any) => ({
                id: s.id,
                codeValue: s.nameCode,
                description: s.description
            }));
            const state = window.history.state;
            let serviceNameId = null;
            let codeValue = '';
            let description = '';
            let cnType = null;
            // Prefer row, fallback to direct state
            if (state && (state.row || state.serviceNameId)) {
                const data = state.row || state;
                const found = this.services.find((srv: any) => srv.id === data.serviceNameId);
                if (found) {
                    serviceNameId = found.id;
                    codeValue = found.nameCode || '';
                }
                description = data.description || '';
                cnType = data.cnType || null;
            }
            this.editForm.patchValue({
                serviceNameId,
                codeValue,
                description,
                cnType
            });
            // If viewOnly, disable the form
            if (state && state.viewOnly) {
                this.editForm.disable({ emitEvent: false });
            }
        });
    }

    onSubmit() {
        if (this.editForm.valid) {
            this.onUpdateService();
            // this.router.navigate(['/master/config/service']);
        }
    }

    onCancel() {
        this.router.navigate(['/master/config/service']);
    }

    onUpdateService() {
        if (this.editForm.valid) {
            this.loading = true;
            const id = window?.history?.state?.row?.id;
            const data = {
                serviceNameId: this.editForm.value.serviceNameId,
                description: this.editForm.value.description,
                cnType: this.editForm.value.cnType
            };
            // Example usage of endpoints.updateService if you want to use it here
            // const endpoint = `${environment.baseUrls.api}${endpoints.updateService}`;
            if(id){
                this.configService.updateService(id, data).subscribe({
                    next: () => {
                        this.updateSuccess = true;
                        this.loading = false;
                        this.utilityService.showSuccess('Service updated successfully');
                        this.router.navigate(['/master/config/service']); // Navigate after successful update
                    },
                    error: () => {
                        this.updateSuccess = false;
                        this.loading = false;
                        this.utilityService.showError('Error updating service');
                    }
                });
            }else {
                this.http.post(this.url, data).subscribe({
                    next: () => {
                        this.loading = false;
                        this.updateSuccess = true;
                        this.utilityService.showSuccess('service added successfully ');
                        this.router.navigate(['/master/config/service']);
                    },
                    error: (err) => {
                        this.loading = false;
                        this.updateSuccess = false;
                        const errorMessage = err?.error?.message || 'Failed to add service.';
                        this.utilityService.showError(errorMessage);
                    }
                });

            }
            
        }
    }

    onServiceChange(event: any) {

        // Match by id, not serviceName.id
        //   const selected = this.services.find((s: any) => s.id === event.value);
        // this.editForm.patchValue({
        //     description: selected?.description || ''
        // });
        // No longer patch description here; user description should not change on dropdown select
    }
}
