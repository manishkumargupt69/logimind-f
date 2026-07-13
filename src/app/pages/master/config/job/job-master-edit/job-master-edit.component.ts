import { Component, inject, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule, FormBuilder, Validators, ReactiveFormsModule, FormGroup, FormArray, FormControl } from '@angular/forms';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { ActivatedRoute, Router } from '@angular/router';
import { CheckboxModule } from 'primeng/checkbox';
import { TabViewModule } from 'primeng/tabview';
import { primeNgModules } from "@/importPrimeNg";

type Id = string;

interface JobMasterTemplate {
    id: Id;
    jobNameId?: Id | null;
    jobName?: { codeValue?: string | null; nameCode?: string | null } | null;
    purposeId?: Id | null;
    descriptions?: string | null;
    sequence?: number | null;
    timeDuration?: number | null;
    mandatory?: boolean | null;
    resources?: boolean | null;
    equipments?: boolean | null;
    materials?: boolean | null;
    instructions?: boolean | null;
    jobType?: 'TRANSPORT' | 'NON_TRANSPORT' | null;
    jobLocation?: string | null;
    jobEquipment?: Array<{ equipmentId?: Id | null; locationId?: Id | null; quantity?: number | null; remark?: string | null }> | null;
    jobResources?: Array<{ resourceType?: string | null; roleId?: Id | null; baseUom?: string | null; baseQty?: number | null; qty?: number | null; remark?: string | null }> | null;
    materialIssues?: Array<{ itemId?: Id | null; articleId?: Id | null; buildingConfigurationId?: Id | null; uom?: string | null; quantity?: number | null } & Record<string, unknown>> | null;
    jobInstruction?: Array<{ instructionId?: Id | null; description?: string | null }> | null;
}

interface JobMasterDropdownOption {
    id: Id; // job master id (selected value sent as `jobNameId` in payload)
    codeValue: string;
    jobNameId?: Id | null; // reference only (from template)
    template: JobMasterTemplate;
}

@Component({
    selector: 'app-job-master-edit',
    standalone: true,
    imports: [CommonModule, DialogModule, DropdownModule, ButtonModule, InputTextModule, FormsModule, ReactiveFormsModule, CheckboxModule, TabViewModule, primeNgModules],
    templateUrl: './job-master-edit.component.html',
    styleUrl: './job-master-edit.component.scss'
})
export class JobMasterEditComponent implements OnInit {
    jobForm!: FormGroup;

    private readonly jobMasterSearchInclude = {
        TaskMaster: { include: { taskActions: true, taskInstructions: true } },
        jobEquipment: {
            select: {
                id: true,
                equipmentId: true,
                remark: true,
                quantity: true,
                locationId: true,
                equipment: { select: { nameCode: true } },
                location: { select: { codeValue: true } }
            }
        },
        jobResources: {
            select: {
                id: true,
                resourceType: true,
                roleId: true,
                baseQty: true,
                qty: true,
                remark: true,
                baseUom: true,
                role: { select: { nameCode: true } }
            }
        },
        materialIssues: {
            select: {
                id: true,
                itemId: true,
                articleId: true,
                buildingConfigurationId: true,
                uom: true,
                quantity: true,
                article: { select: { nameCode: true } },
                item: { select: { nameCode: true } },
                buildingConfiguration: { select: { codeValue: true } }
            }
        },
        jobInstruction: {
            select: {
                id: true,
                instructionId: true,
                description: true,
                instruction: { select: { nameCode: true } }
            }
        },
        purpose: {
            select: {
                id: true,
                codeValue: true,
                codeType: true
            }
        },
        jobName: {
            select: {
                id: true,
                moduleName: true,
                codeValue: true
            }
        }
    } as const;

    private readonly jobMasterSearchPayloadBase = {
        limit: 25,
        page: 1,
        sortBy: 'createdAt',
        sortOrder: 'desc',
        include: this.jobMasterSearchInclude
    } as const;

    constructor(
        private fb: FormBuilder,
    ) {
        this.jobForm = this.fb.group({
            serviceId: [null, Validators.required],
            subServiceId: [null, Validators.required],
            jobLocation: [null],
            jobNameId: [null, Validators.required],
            jobType: [null, Validators.required],
            purposeId: [null],
            descriptions: [''],
            sequence: [1],
            timeDuration: [0],
            mandatory: [true],
            resources: [false],
            equipments: [false],
            materials: [false],
            instructions: [false],
            jobEquipment: this.fb.array([]),
            jobResources: this.fb.array([]),
            materialIssues: this.fb.array([]),
            jobInstruction: this.fb.array([])
        });
        // Set conditional validator for jobLocation
        this.jobForm.get('jobType')?.valueChanges.subscribe((jobType) => {
            const jobLocationControl = this.jobForm.get('jobLocation');
            if (jobType === 'NON_TRANSPORT') {
                jobLocationControl?.setValidators([Validators.required]);
            } else {
                jobLocationControl?.clearValidators();
            }
            jobLocationControl?.updateValueAndValidity();
        });
    }

    viewOnly = false;
    viewMode: 'list' | 'tabs' = 'tabs'; // Toggle between list and tabs view

    resourceTypeOptions = [
        { label: 'BASE', value: 'BASE' },
        { label: 'INCREMENTAL', value: 'INCREMENTAL' }
    ];

    itemConditionOptions = [
        { label: 'NEW', value: 'NEW' },
        { label: 'USED', value: 'USED' }
    ];

    jobTypeOptions = [
        { label: 'TRANSPORT', value: 'TRANSPORT' },
        { label: 'NON_TRANSPORT', value: 'NON_TRANSPORT' }
    ];

    jobLocationOptions = [
        { label: 'Branch', value: 'Branch' },
        { label: 'Delivery', value: 'Delivery' },
        { label: 'Hub', value: 'Hub' },
        { label: 'Pickup', value: 'Pickup' }
    ];

    // Centralized API endpoints as a class property
    endpoints = {
        searchService: 'service/search-service',
        searchSubService: 'subService/search-subService',
        quickCode: 'quick/search-generalCode',
        searchJobMaster: 'jobMaster/search-jobMaster',
        updateJob: 'job/update-job',
        addJob: 'job/add-job',
        getRoles: 'role/search-role',
        getItems: 'item/search-item',
        getInstructions: 'instruction/search-instruction',
        getArticles: 'article/search-article',
        getProcessesLevel: 'processLevel/search-processLevel',
        uom: 'uom/search-uom'
    };

    get jobEquipment(): FormArray {
        return this.jobForm.get('jobEquipment') as FormArray;
    }

    get jobResources(): FormArray {
        return this.jobForm.get('jobResources') as FormArray;
    }

    get materialIssues(): FormArray {
        return this.jobForm.get('materialIssues') as FormArray;
    }

    get jobInstruction(): FormArray {
        return this.jobForm.get('jobInstruction') as FormArray;
    }

    private commonFunctionService = inject(CommonFunctionService);

    initialState: any;
    errorMessage: string = '';
    isMobile = false;
    serviceOptions: any[] = [];
    subServiceOptions: any[] = [];
    jobMasterOptions: JobMasterDropdownOption[] = [];
    jobId: string = '';
    addEditType: 'Save' | 'Update' = 'Save';
    equipmentOptions: any[] = [];
    uomOptions: any[] = [];
    roleOptions: any[] = [];
    articleOptions: any[] = [];
    itemOptions: any[] = [];
    purposeOptions: any[] = [];
    instructionOptions: any[] = [];
    locationOptions: any[] = [];
    buildingConfigurationOptions: any[] = [];
    processLevelOptions: any[] = [];
    selectedPurpose: any = null;
    materialField: { label: string, type: string, key: string } = { label: '', type: '', key: '' };
    private http = inject(HttpClient);
    private utilityService = inject(UtilityService);
    private route = inject(ActivatedRoute);
    private router = inject(Router);

    // Toggle between list and tabs view
    toggleViewMode() {
        this.viewMode = this.viewMode === 'list' ? 'tabs' : 'list';
    }

    // Check if any detail section is enabled
    get hasDetailSections(): boolean {
        return this.jobForm.get('equipments')?.value === true ||
            this.jobForm.get('resources')?.value === true ||
            this.jobForm.get('materials')?.value === true ||
            this.jobForm.get('instructions')?.value === true;
    }

    // Typeahead handler for the service dropdown
    onServiceDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const endpoint = environment.baseUrls.api + this.endpoints.searchService;
        this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'serviceName.nameCode', { include: { serviceName: true, SubService: true }, sortBy: "nameCode", sortOrder: "asc" })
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
        const selectedServiceId = this.jobForm.get('serviceId')?.value;
        if (!selectedServiceId) return;
        const endpoint = environment.baseUrls.api + this.endpoints.searchSubService;
        this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'name', { filters: { serviceMasterId: selectedServiceId }, sortBy: "name", sortOrder: "asc" })
            .subscribe((response: any) => {
                this.subServiceOptions = (response?.data?.data || []).map((item: any) => ({
                    id: item.id,
                    name: item.name || item.codeValue || '',
                    ...item
                }));
            });
    }

    // Typeahead handler for the Job Name dropdown (Job Master templates)
    onJobMasterDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const endpoint = environment.baseUrls.api + this.endpoints.searchJobMaster;
        const extraPayload: any = { ...this.jobMasterSearchPayloadBase, filters: {} };
        this.commonFunctionService
            .typeaheadDropdown(endpoint, searchTerm, 'jobName.codeValue', extraPayload)
            .subscribe((response: any) => {
                const rows: JobMasterTemplate[] = response?.data?.data || [];
                this.jobMasterOptions = this.mapJobMasterTemplatesToOptions(rows);
                this.ensureSelectedJobNameOptionVisible();
            });
    }

    onJobNameSelected(jobNameId: string | null) {
        if (!jobNameId || this.viewOnly) return;
        // Avoid clobbering existing jobs while editing
        if (this.addEditType !== 'Save') return;

        const template = this.jobMasterOptions.find(o => o.id === jobNameId)?.template;
        if (!template) return;
        this.prefillFromJobMasterTemplate(template);
    }

    toggleCheckbox(controlName: string): void {
        const control = this.jobForm.get(controlName);
        if (control) {
            control.setValue(!control.value);
        }
    }

    fetchAllTabularOptions(){
        this.loadEquipmentOptions();
        this.loadUOMOptions();
        this.loadRoleOptions();
        this.loadArticleOptions();
        this.loadInstructionOptions();
        this.loadLocationOptions();
    }

    ngOnInit(): void {
        this.checkMobile();
        window.addEventListener('resize', this.checkMobile.bind(this));
        if (window.history.state && window.history.state.row) {
            this.addEditType = 'Update';
        } else {
            this.addEditType = 'Save';
        }
        this.loadServiceOptions();
        this.loadJobMasterOptions();
        // this.loadItemOptions();
        this.loadPurposeOptions();
        this.loadBuildingConfigurationOptions();
        this.loadProcessLevelOptions();
        this.fetchAllTabularOptions();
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
                this.jobForm.patchValue({
                    serviceId: state.row.serviceId || null,
                    subServiceId: state.row.subServiceId || null,
                    jobNameId: state.row.jobNameId || null,
                    purposeId: state.row.purposeId || null,
                    descriptions: state.row.descriptions || '',
                    timeDuration: state.row.timeDuration || 0,
                    jobType: state.row.jobType || null,
                    jobLocation: state.row.jobLocation || null,
                    instructions: state.row.instructions || false,
                    sequence: state.row.sequence || 1,
                    mandatory: state.row.mandatory || false,
                    resources: state.row.resources || false,
                    equipments: state.row.equipments || false,
                    materials: state.row.materials || false,
                });

                this.ensureSelectedJobNameOptionVisible();

                if (this.initialState.jobEquipment && Array.isArray(this.initialState.jobEquipment)) {
                    this.initialState.jobEquipment.forEach((row: any) => {
                        this.jobEquipment.push(this.fb.group({
                            equipmentId: [row.equipmentId, Validators.required],
                            locationId: [row.locationId || null, Validators.required],
                            quantity: [row.quantity || 0, [Validators.required]],
                            remark: [row.remark || '']
                        }));
                    });
                }

                if (this.initialState.jobResources && Array.isArray(this.initialState.jobResources)) {
                    this.initialState.jobResources.forEach((row: any) => {
                        this.jobResources.push(this.fb.group({
                            resourceType: [row.resourceType, Validators.required],
                            roleId: [row.roleId, Validators.required],
                            baseUom: [row.baseUom, Validators.required],
                            baseQty: [row.baseQty, [Validators.required]],
                            qty: [row.qty, [Validators.required]],
                            remark: [row.remark || '']
                        }));
                    });
                }

                if (this.initialState.materialIssues && Array.isArray(this.initialState.materialIssues)) {
                    this.initialState.materialIssues.forEach((row: any) => {
                        this.materialIssues.push(this.fb.group({
                            itemId: [row.itemId, Validators.required],
                            articleId: [row.articleId],
                            buildingConfigurationId: [row.buildingConfigurationId],
                            uom: [row.uom, Validators.required],
                            quantity: [row.quantity, [Validators.required]],
                        }));
                    });
                }

                if (this.initialState.jobInstruction && Array.isArray(this.initialState.jobInstruction)) {
                    this.initialState.jobInstruction.forEach((row: any) => {
                        this.jobInstruction.push(this.fb.group({
                            instructionId: [row.instructionId, Validators.required],
                            description: [row.description, Validators.required]
                        }));
                    });
                }


                this.onServiceChange(false);
                if (this.viewOnly) {
                    this.jobForm.disable({ emitEvent: false });
                }
            }, 0);
        }

    }

    resetForm() {
        if (this.initialState) {
            this.jobForm.patchValue({
                serviceId: this.initialState.serviceId || null,
                subServiceId: this.initialState.subServiceId || null,
                jobNameId: this.initialState.jobNameId || null,
                purposeId: this.initialState.purposeId || null,
                descriptions: this.initialState.descriptions || '',
                timeDuration: this.initialState.timeDuration || 0,
                jobType: this.initialState.jobType || null,
                jobLocation: this.initialState.jobLocation || null,
                instructions: this.initialState.instructions || false,
                sequence: this.initialState.sequence || 1,
                mandatory: this.initialState.mandatory || false,
                resources: this.initialState.resources || false,
                equipments: this.initialState.equipments || false,
                materials: this.initialState.materials || false,
            });
            this.onServiceChange(false);
        }
    }

    checkMobile() {
        this.isMobile = window.innerWidth <= 965;
    }

    loadServiceOptions() {
        const url = environment.baseUrls.api + this.endpoints.searchService;
        const payload = { include: { serviceName: true, SubService: { orderBy: { name: 'asc' } } }, sortBy: "nameCode", sortOrder: "asc" };
        this.http.post(url, payload).subscribe((response: any) => {
            this.serviceOptions = (response?.data?.data || []).map((item: any) => ({
                id: item.id,
                codeValue: item.serviceName?.nameCode || '',
                SubService: item.SubService || [],
                ...item
            }));
            // Patch values after serviceOptions are loaded
            const state = window.history.state;
            if (state && state.row) {
                this.jobForm.patchValue({
                    serviceId: state.row?.serviceId ?? null,
                    subServiceId: state.row?.subServiceId ?? null
                });
                this.onServiceChange(false);
            }
        });
    }

    onServiceChange(clearSubService = false) {
        const selectedServiceId = this.jobForm.get('serviceId')?.value;
        const selected = this.serviceOptions.find(s => s.id === selectedServiceId);
        this.subServiceOptions = selected?.SubService?.map((sub: any) => ({
            id: sub.id,
            name: sub.name || sub.codeValue || '',
            ...sub
        })) || [];
        if (clearSubService) {
            this.jobForm.get('subServiceId')?.setValue(null);
        }
    }

    loadJobMasterOptions() {
        const endpoint = environment.baseUrls.api + this.endpoints.searchJobMaster;
        const payload: any = { ...this.jobMasterSearchPayloadBase, filters: {} };
        this.http.post(endpoint, payload).subscribe((response: any) => {
            const rows: JobMasterTemplate[] = response?.data?.data || [];
            this.jobMasterOptions = this.mapJobMasterTemplatesToOptions(rows);
            this.ensureSelectedJobNameOptionVisible();
        });
    }

    private mapJobMasterTemplatesToOptions(rows: JobMasterTemplate[]): JobMasterDropdownOption[] {
        const byJobMasterId = new Map<string, JobMasterDropdownOption>();
        for (const row of rows || []) {
            const jobMasterId = row?.id ?? null;
            if (!jobMasterId) continue;
            const codeValue = String(row?.jobName?.codeValue || row?.jobName?.nameCode || '').trim();
            byJobMasterId.set(String(jobMasterId), {
                id: String(jobMasterId),
                codeValue: codeValue || String(jobMasterId),
                jobNameId: row?.jobNameId ?? null,
                template: row
            });
        }
        return Array.from(byJobMasterId.values());
    }

    private ensureSelectedJobNameOptionVisible() {
        const selectedJobNameId = this.jobForm.get('jobNameId')?.value as string | null;
        if (!selectedJobNameId) return;
        if (this.jobMasterOptions.some(o => o.id === selectedJobNameId)) return;

        const endpoint = environment.baseUrls.api + this.endpoints.searchJobMaster;
        const payloadById: any = {
            ...this.jobMasterSearchPayloadBase,
            limit: 1,
            page: 1,
            filters: { id: selectedJobNameId }
        };
        this.http.post(endpoint, payloadById).subscribe((response: any) => {
            const rows: JobMasterTemplate[] = response?.data?.data || [];
            const optionsById = this.mapJobMasterTemplatesToOptions(rows);
            if (optionsById.length > 0) {
                const merged = new Map<string, JobMasterDropdownOption>(this.jobMasterOptions.map(o => [o.id, o]));
                for (const opt of optionsById) merged.set(opt.id, opt);
                this.jobMasterOptions = Array.from(merged.values());
                return;
            }

            // Backward-compat: older records may have stored quick-code `jobNameId`
            const payloadByJobNameId: any = {
                ...this.jobMasterSearchPayloadBase,
                limit: 1,
                page: 1,
                filters: { jobNameId: selectedJobNameId }
            };
            this.http.post(endpoint, payloadByJobNameId).subscribe((fallbackResponse: any) => {
                const fallbackRows: JobMasterTemplate[] = fallbackResponse?.data?.data || [];
                const fallbackOptions = this.mapJobMasterTemplatesToOptions(fallbackRows);
                if (fallbackOptions.length === 0) return;
                const merged = new Map<string, JobMasterDropdownOption>(this.jobMasterOptions.map(o => [o.id, o]));

                // Ensure the currently-selected control value can render a label even if it is an old stored `jobNameId`
                const first = fallbackRows[0];
                if (first) {
                    const label = String(first?.jobName?.codeValue || first?.jobName?.nameCode || '').trim();
                    merged.set(String(selectedJobNameId), {
                        id: String(selectedJobNameId),
                        codeValue: label || String(selectedJobNameId),
                        jobNameId: first?.jobNameId ?? null,
                        template: first
                    });
                }

                for (const opt of fallbackOptions) merged.set(opt.id, opt);
                this.jobMasterOptions = Array.from(merged.values());
            });
        });
    }

    private resetFormArray(formArray: FormArray) {
        while (formArray.length > 0) {
            formArray.removeAt(0);
        }
    }

    private prefillFromJobMasterTemplate(template: JobMasterTemplate) {
        this.jobForm.patchValue({
            purposeId: template?.purposeId ?? null,
            descriptions: template?.descriptions ?? '',
            timeDuration: template?.timeDuration ?? 0,
            jobType: template?.jobType ?? null,
            jobLocation: template?.jobLocation ?? null,
            instructions: template?.instructions ?? false,
            sequence: template?.sequence ?? 1,
            mandatory: template?.mandatory ?? false,
            resources: template?.resources ?? false,
            equipments: template?.equipments ?? false,
            materials: template?.materials ?? false,
        });

        this.onPurposeChange(template?.purposeId ?? null);

        this.resetFormArray(this.jobEquipment);
        (template?.jobEquipment || []).forEach((row) => {
            this.jobEquipment.push(this.fb.group({
                equipmentId: [row?.equipmentId ?? null, Validators.required],
                locationId: [row?.locationId ?? null, Validators.required],
                quantity: [row?.quantity ?? 0, [Validators.required]],
                remark: [row?.remark ?? '']
            }));
        });

        this.resetFormArray(this.jobResources);
        (template?.jobResources || []).forEach((row) => {
            this.jobResources.push(this.fb.group({
                resourceType: [row?.resourceType ?? null, Validators.required],
                roleId: [row?.roleId ?? null, Validators.required],
                baseUom: [row?.baseUom ?? null, Validators.required],
                baseQty: [row?.baseQty ?? 0, [Validators.required]],
                qty: [row?.qty ?? 0, [Validators.required]],
                remark: [row?.remark ?? '']
            }));
        });

        this.resetFormArray(this.materialIssues);
        (template?.materialIssues || []).forEach((row) => {
            this.materialIssues.push(this.fb.group({
                itemId: [row?.itemId ?? null, Validators.required],
                articleId: [row?.articleId ?? null],
                buildingConfigurationId: [row?.buildingConfigurationId ?? null],
                uom: [row?.uom ?? null, Validators.required],
                quantity: [row?.quantity ?? 0, [Validators.required]],
            }));
        });

        this.resetFormArray(this.jobInstruction);
        (template?.jobInstruction || []).forEach((row) => {
            this.jobInstruction.push(this.fb.group({
                instructionId: [row?.instructionId ?? null, Validators.required],
                description: [row?.description ?? '', Validators.required]
            }));
        });
    }

    onBuildingConfigurationDropdownTypeahead(event: any) {
        this.loadBuildingConfigurationOptions(event?.filter ?? '');
    }

    loadBuildingConfigurationOptions(searchTerm: string = '') {
        const url = environment.baseUrls.api + this.endpoints.quickCode;
        const payload: any = {
            limit: 25,
            page: 1,
            sortBy: "codeValue", sortOrder: "asc",
            select: { id: true, codeType: true, codeValue: true },
            filters: { codeType: 'Building Configuration' }

        };
        if (searchTerm && searchTerm?.length < 2) {
            return;
        }
        if (searchTerm) {
            payload.filters = { ...payload.filters, codeValue: { contains: searchTerm } };
        }
        if (payload.filter) {
            delete payload.filter;
        }

        this.commonFunctionService.postApi(url, payload)
            .subscribe((response: any) => {
                this.buildingConfigurationOptions = (response?.data?.data || []).map((item: any) => ({
                    label: item.codeValue,
                    value: item.id,
                    data: item
                }));
            }, (error: any) => {
                this.buildingConfigurationOptions = this.buildingConfigurationOptions || [];
            });
    }

    parameterKeyMap: any = {
        'Cleaning': 'buildingConfigurationId',
        'Packing': 'articleId'
    };

    parameterKeys: any = ['buildingConfigurationId', 'articleId'];

    onPurposeChange(value?: any) {
        this.materialField = { label: '', type: '', key: '' };
        const selectedPurposeId = value;
        this.selectedPurpose = this.purposeOptions.find(purpose => purpose.value === selectedPurposeId);
        const selectedPurposeLevel = this.processLevelOptions.find((purpose: any) => purpose?.parameterName === this.selectedPurpose?.label);
        if (selectedPurposeLevel) {
            this.materialField = { label: selectedPurposeLevel.parameterValue, type: selectedPurposeLevel.parameterName, key: this.parameterKeyMap[selectedPurposeLevel.parameterName] };
        }
        if (value) {
            this.loadItemOptions();
        }
    }


    onProcessLevelDropdownTypeahead(event: any) {
        this.loadProcessLevelOptions(event?.filter ?? '');
    }

    loadProcessLevelOptions(searchTerm: string = '') {
        const url = environment.baseUrls.api + this.endpoints.getProcessesLevel;
        const payload: any = {
            limit: 25,
            page: 1,
            sortBy: "module.nameCode", sortOrder: "asc",
            select: { id: true, parameterName: true, parameterValue: true, module: true, subModule: true },
            filters: { 'module.nameCode': 'Job Master', 'subModule.nameCode': 'Create JobMaster' }
        };
        if (searchTerm && searchTerm?.length < 2) {
            return;
        }
        if (searchTerm) {
            payload.filters = { ...payload.filters, codeValue: { contains: searchTerm } };
        }
        if (payload.filter) {
            delete payload.filter;
        }

        this.commonFunctionService.postApi(url, payload)
            .subscribe((response: any) => {
                this.processLevelOptions = response?.data?.data || [];
                this.onPurposeChange(this.jobForm.get('purposeId')?.value);
            }, (error: any) => {
                this.processLevelOptions = this.processLevelOptions || [];
            });
    }

    onPurposeDropdownTypeahead(event: any) {
        this.loadPurposeOptions(event?.filter ?? '');
    }

    loadPurposeOptions(searchTerm: string = '') {
        const url = environment.baseUrls.api + this.endpoints.quickCode;
        const payload: any = {
            limit: 25,
            page: 1,
            sortBy: "codeValue", sortOrder: "asc",
            select: { id: true, codeType: true, codeValue: true },
            filters: { codeType: 'ItemPurpose' }

        };
        if (searchTerm && searchTerm?.length < 2) {
            return;
        }
        if (searchTerm) {
            payload.filters = { ...payload.filters, codeValue: { contains: searchTerm } };
        }
        if (payload.filter) {
            delete payload.filter;
        }

        this.commonFunctionService.postApi(url, payload)
            .subscribe((response: any) => {
                this.purposeOptions = (response?.data?.data || []).map((item: any) => ({
                    label: item.codeValue,
                    value: item.id,
                    data: item
                }));
                // this.onPurposeChange(this.jobForm.get('purposeId')?.value);
            }, (error: any) => {
                this.purposeOptions = this.purposeOptions || [];
            });
    }

    onLocationDropdownTypeahead(event: any) {
        this.loadLocationOptions(event?.filter ?? '');
    }

    loadLocationOptions(searchTerm: string = '') {
        const url = environment.baseUrls.api + this.endpoints.quickCode;
        const payload: any = {
            limit: 25,
            page: 1,
            sortBy: "codeValue", sortOrder: "asc",
            select: { id: true, codeType: true, codeValue: true },
            filters: { codeType: 'EquipmentUseLocation' }

        };
        if (searchTerm && searchTerm?.length < 2) {
            return;
        }
        if (searchTerm) {
            payload.filters = { ...payload.filters, codeValue: { contains: searchTerm } };
        }
        if (payload.filter) {
            delete payload.filter;
        }

        this.commonFunctionService.postApi(url, payload)
            .subscribe((response: any) => {
                this.locationOptions = (response?.data?.data || []).map((item: any) => ({
                    label: item.codeValue,
                    value: item.id,
                    data: item
                }));
            }, (error: any) => {
                this.locationOptions = this.locationOptions || [];
            });
    }

    onInstructionChange(event: any, index: number) {
        const selectedInstructionId = event.value;
        const selectedInstruction = this.instructionOptions.find(inst => inst.value === selectedInstructionId);
        if (selectedInstruction) {
            const descriptionControl = (this.jobInstruction.at(index) as FormGroup).get('description') as FormControl;
            descriptionControl.setValue(selectedInstruction.data.description || '');
        }
    }

    onChangeItem(event: any, index: number) {
        const selectedItemId = event.value;
        const selectedItem = this.itemOptions.find(item => item.value === selectedItemId);
        if (selectedItem) {
            const uomControl = (this.materialIssues.at(index) as FormGroup).get('uom') as FormControl;
            uomControl.setValue(selectedItem?.data?.uom || '');
        }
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
            select: { id: true, name: true, nameCode: true, description: true },
            // filters: { instructionType: { codeValue: 'Delivery' } }
        };
        if (searchTerm && searchTerm?.length < 2) {
            return;
        }
        if (searchTerm) {
            payload.filters = { ...payload.filters, nameCode: { contains: searchTerm } };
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

    onEquipmentFilter(event: any): void {
        this.loadEquipmentOptions(event?.filter ?? '');
    }

    private loadEquipmentOptions(searchTerm: string = ''): void {
        const endpoint = environment.baseUrls.api + this.endpoints.getItems;
        const payload: any = {
            limit: 25,
            page: 1,
            sortBy: "nameCode", sortOrder: "asc",
            select: { id: true, nameCode: true },
            filters: {
                itemType: { codeValue: 'Equipment' }
            }
        };
        if (searchTerm && searchTerm?.length < 2) {
            return;
        }
        if (searchTerm) {
            payload.filters = {...payload?.filters, nameCode: { contains: searchTerm } };
        }
        if (payload.filter) {
            delete payload.filter;
        }
        this.commonFunctionService.postApi(endpoint, payload)
            .subscribe((response: any) => {
                this.equipmentOptions = (response?.data?.data || []).map((item: any) => ({
                    label: item.nameCode,
                    value: item.id,
                    data: item
                }));
            }, (error: any) => {
                this.equipmentOptions = this.equipmentOptions || [];
            });
    }


    onUOMTypeahead(event: any): void {
        this.loadUOMOptions(event?.filter ?? '');
    }

    loadUOMOptions(searchTerm: string = ''): void {
        const endpoint = environment.baseUrls.api + this.endpoints.uom;
        const payload: any = {
            filters: { type: { codeValue: 'Weight' } },
            sortBy: 'options',
            sortOrder: 'asc'
        };

        if (searchTerm) {
            payload.filters.options = { contains: searchTerm };
        }

        this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'options', payload)
            .subscribe((response: any) => {
                this.uomOptions = (response?.data?.data || []).flatMap((item: any) =>
                    (item.options || []).map((option: string) => ({
                        label: option,
                        value: option
                    }))
                );
            }, (error: any) => {
                this.uomOptions = [];
            });
    }

    onRoleTypeahead(event: any): void {
        this.loadRoleOptions(event?.filter ?? '');
    }

    loadRoleOptions(searchTerm: string = '') {
        const endpoint = environment.baseUrls.api + this.endpoints.getRoles;
        const payload: any = {
            limit: 25,
            page: 1,
            sortBy: "nameCode", sortOrder: "asc",
            select: { id: true, nameCode: true },
        };
        if (searchTerm && searchTerm?.length < 2) {
            return;
        }
        if (searchTerm) {
            payload.filters = { nameCode: { contains: searchTerm } };
        }
        if (payload.filter) {
            delete payload.filter;
        }
        this.commonFunctionService.postApi(endpoint, payload)
            .subscribe((response: any) => {
                this.roleOptions = (response?.data?.data || []).map((item: any) => ({
                    label: item.nameCode,
                    value: item.id,
                    data: item
                }));
            }, (error: any) => {
                this.roleOptions = this.roleOptions || [];
            });
    }

    onArticleTypeahead(event: any): void {
        this.loadArticleOptions(event?.filter ?? '');
    }

    loadArticleOptions(searchTerm: string = '') {
        const endpoint = environment.baseUrls.api + this.endpoints.getArticles;
        const payload: any = {
            limit: 25,
            page: 1,
            sortBy: "nameCode", sortOrder: "asc",
            select: { id: true, articleName: true, nameCode: true },
        };
        if (searchTerm && searchTerm?.length < 2) {
            return;
        }
        if (searchTerm) {
            payload.filters = { nameCode: { contains: searchTerm } };
        }
        if (payload.filter) {
            delete payload.filter;
        }
        this.commonFunctionService.postApi(endpoint, payload)
            .subscribe((response: any) => {
                this.articleOptions = (response?.data?.data || []).map((item: any) => ({
                    label: item.nameCode,
                    value: item.id,
                    data: item
                }));
            }, (error: any) => {
                this.articleOptions = this.articleOptions || [];
            });
    }

    onItemTypeahead(event: any): void {
        this.loadItemOptions(event?.filter ?? '');
    }

    loadItemOptions(searchTerm: string = '') {
        const endpoint = environment.baseUrls.api + this.endpoints.getItems;
        const payload: any = {
            limit: 25,
            page: 1,
            sortBy: "nameCode", sortOrder: "asc",
            select: { id: true, itemName: true, nameCode: true, uom: true}
        };
        if (searchTerm && searchTerm?.length < 2) {
            return;
        }
        if (this.selectedPurpose?.label) {
            payload.filters = { purpose: { codeValue: this.selectedPurpose.label } };
        }
        if (searchTerm) {
            payload.filters = { ...payload.filters, nameCode: { contains: searchTerm } };
        }
        if (payload.filter) {
            delete payload.filter;
        }
        this.commonFunctionService.postApi(endpoint, payload)
            .subscribe((response: any) => {
                this.itemOptions = (response?.data?.data || []).map((item: any) => ({
                    label: item.nameCode,
                    value: item.id,
                    data: item
                }));
            }, (error: any) => {
                this.itemOptions = this.itemOptions || [];
            });
    }


    addEquipmentRow() {
        this.jobEquipment.push(
            this.fb.group({
                equipmentId: [null, Validators.required],
                locationId: [null, Validators.required],
                quantity: [0, [Validators.required]],
                remark: ['']
            })
        );
    }

    removeEquipmentRow(index: number) {
        this.jobEquipment.removeAt(index);
    }


    addResourceRow() {
        this.jobResources.push(
            this.fb.group({
                resourceType: [null, Validators.required],
                roleId: [null, Validators.required],
                baseUom: [null, Validators.required],
                baseQty: [0, [Validators.required]],
                qty: [0, [Validators.required]],
                remark: ['']
            })
        );
    }

    removeResourceRow(index: number) {
        this.jobResources.removeAt(index);
    }

    isSubmitDisabled(): boolean {
        return this.jobForm.invalid;
    }

    addMaterialIssueRow() {
        this.materialIssues.push(
            this.fb.group({
                itemId: [null, Validators.required],
                articleId: [null],
                buildingConfigurationId: [null],
                uom: [null, Validators.required],
                quantity: [0, [Validators.required]],
            })
        );

    }

    removeMaterialIssueRow(index: number) {
        this.materialIssues.removeAt(index);
    }

    addInstructionRow() {
        this.jobInstruction.push(
            this.fb.group({
                instructionId: [null, Validators.required],
                description: ['', Validators.required]
            })
        );
    }

    removeInstructionRow(index: number) {
        this.jobInstruction.removeAt(index);
    }


    saveJob(reload: boolean = false) {
        const serviceId = this.jobForm.get('serviceId')?.value;
        const subServiceId = this.jobForm.get('subServiceId')?.value;
        const jobNameId = this.jobForm.get('jobNameId')?.value;
        const purposeId = this.jobForm.get('purposeId')?.value;
        const descriptions = this.jobForm.get('descriptions')?.value;
        const timeDuration = this.jobForm.get('timeDuration')?.value;
        const instructions = this.jobForm.get('instructions')?.value;
        const sequence = this.jobForm.get('sequence')?.value;
        const mandatory = this.jobForm.get('mandatory')?.value;
        const jobType = this.jobForm.get('jobType')?.value;
        const jobLocation = this.jobForm.get('jobLocation')?.value;
        const resources = this.jobForm.get('resources')?.value;
        const equipments = this.jobForm.get('equipments')?.value;
        const materials = this.jobForm.get('materials')?.value;
        const jobEquipment = this.jobEquipment.value;
        const jobResources = this.jobResources.value;
        const materialIssues = this.materialIssues.value;
        const jobInstruction = this.jobInstruction.value;

        if (!serviceId || !subServiceId || !jobNameId) {
            this.errorMessage = 'All fields are required.';
            return;
        }
        materialIssues.forEach((material: any) => {
            Object.keys(material).forEach((key) => {
                if (this.parameterKeys.includes(key) && key !== this.materialField.key) {
                    delete material[key];
                }
            });
        });
        const id = window?.history?.state?.row?.id;
        const payload = {
            serviceId: serviceId,
            subServiceId: subServiceId,
            jobNameId: jobNameId,
            purposeId: purposeId,
            descriptions: descriptions,
            timeDuration: timeDuration,
            jobType: jobType,
            jobLocation: jobLocation,
            instructions: instructions,
            sequence: sequence,
            mandatory: mandatory,
            resources: resources,
            equipments: equipments,
            materials: materials,
            jobEquipment: jobEquipment,
            jobResources: jobResources,
            materialIssues: materialIssues,
            jobInstruction: jobInstruction
        };
        if (id) {
            const url = environment.baseUrls.api + this.endpoints.updateJob + '/' + id;
            this.http.put(url, payload).subscribe({
                next: (response: any) => {
                    this.utilityService.showSuccess('Job updated successfully.');
                    if (!reload) {
                        this.clearForm();
                    } else {
                        this.router.navigate(['/master/config/job']);
                    }
                },
                error: (err) => {
                    this.errorMessage = err?.error?.message || 'Failed to update job.';
                }
            });
        } else {
            const url = environment.baseUrls.api + this.endpoints.addJob;
            this.http.post(url, payload).subscribe({
                next: (response: any) => {
                    this.utilityService.showSuccess('Job added successfully.');
                    if (!reload) {
                        this.clearForm();
                    } else {
                        this.router.navigate(['/master/config/job']);
                    }
                },
                error: (err) => {
                    this.errorMessage = err?.error?.message || 'Failed to add job.';
                }
            });
        }

    }

    clearForm() {
        this.jobForm.reset({
            serviceId: null,
            subServiceId: null,
            jobLocation: null,
            jobNameId: null,
            jobType: null,
            purposeId: null,
            descriptions: '',
            sequence: 1,
            timeDuration: 0,
            mandatory: true,
            resources: false,
            equipments: false,
            materials: false,
            instructions: false,
        });
        while (this.jobEquipment.length > 0) this.jobEquipment.removeAt(0);
        while (this.jobResources.length > 0) this.jobResources.removeAt(0);
        while (this.materialIssues.length > 0) this.materialIssues.removeAt(0);
        while (this.jobInstruction.length > 0) this.jobInstruction.removeAt(0);
        this.subServiceOptions = [];
        this.addEditType = 'Save';
        this.jobId = '';
        this.initialState = null;
        this.errorMessage = '';
    }

    cancelEdit() {
        this.router.navigate(['/master/config/job']);
    }
}
