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
@Component({
    selector: 'app-service-edit',
    templateUrl: './service-edit.component.html',
    styleUrl: './service-edit.component.scss',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, InputTextModule, ButtonModule, DropdownModule],
})
export class ServiceEditComponent implements OnInit {
    // Centralized API endpoints as a class property
    endpoints = {
        quickCode: 'quick/search-generalCode',
        updateService: 'config/update-service',
        // Add more endpoints here as needed
    };
    private typeaheadTimeout: any;

    onServiceDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const endpoint = `${environment.baseUrl}${this.endpoints.quickCode}`;
        this.commonFunctionService.typeaheadDropdown(
            endpoint,
            searchTerm,
            'codeValue',
            { filters: { codeType: 'ServiceName', isActive: true }, sortBy: 'codeValue', sortOrder: 'asc' }
        ).subscribe((res: any) => {
            const arr = res?.data?.data || [];
            this.services = arr.map((s: any) => ({
                id: s.id,
                codeValue: s.codeValue,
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
            description: ['', Validators.required]
        });

        // Direct API call to quick/search-generalCode for ServiceName
        const payload = { filters: { codeType: 'ServiceName', isActive: true }, sortBy: 'codeValue', sortOrder: 'asc' };
        this.http.post(`${environment.baseUrl}${this.endpoints.quickCode}`, payload).subscribe((res: any) => {
            const arr = res?.data?.data || [];
            this.services = arr.map((s: any) => ({
                id: s.id,
                codeValue: s.codeValue,
                description: s.description
            }));
            if (this.services.length > 0) {
            }
            // If editing, set dropdown and description after services are loaded
            const state = window.history.state;
            if (state && state.row) {
                // Match serviceNameId from row with dropdown option id
                const found = this.services.find((srv: any) => srv.id === state.row.serviceNameId);
                if (found) {
                    this.editForm.patchValue({
                        serviceNameId: found.id,
                        codeValue: found.codeValue || '',
                        description: state.row.description || ''
                    });

                } else {
                    this.editForm.patchValue({
                        serviceNameId: null,
                        codeValue: '',
                        description: state.row.description || ''
                    });
                }
            }
        });
    }

    onSubmit() {
        if (this.editForm.valid) {
            this.router.navigate(['/master/config/service']);
        }
    }

    onCancel() {
        this.router.navigate(['/master/config/service']);
    }

    onUpdateService() {
        if (this.editForm.valid && window.history.state.row?.id) {
            this.loading = true;
            const id = window.history.state.row.id;
            const data = {
                serviceNameId: this.editForm.value.serviceNameId,
                description: this.editForm.value.description
            };
            // Example usage of endpoints.updateService if you want to use it here
            // const endpoint = `${environment.baseUrl}${endpoints.updateService}`;
            this.configService.updateService(id, data).subscribe({
                next: () => {
                    this.updateSuccess = true;
                    this.loading = false;
                    this.utilityService.openSnackBar('Service updated successfully');
                    this.router.navigate(['/master/config/service']); // Navigate after successful update
                },
                error: () => {
                    this.updateSuccess = false;
                    this.loading = false;
                    this.utilityService.openSnackBar('Error updating service');
                }
            });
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
