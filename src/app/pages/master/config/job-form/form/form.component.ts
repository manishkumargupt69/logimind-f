import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule, FormBuilder, Validators, ReactiveFormsModule, FormGroup, FormArray, FormControl } from '@angular/forms';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { Router } from '@angular/router';
import { CheckboxModule } from 'primeng/checkbox';
import { TabViewModule } from 'primeng/tabview';
import { ConfigService } from '../../config.service';
import { MasterDataService } from '@/pages/booking-request/services/master-data.service';
import { GlobalService } from '@/pages/masterData/global/global.service';
import { OperationService } from '@/pages/masterData/operation/operation.service';
import { InventoryService } from '@/pages/masterData/inventory/inventory.service';
@Component({
  selector: 'app-form',
  standalone: true,
  imports: [CommonModule, DialogModule, DropdownModule, ButtonModule, InputTextModule, FormsModule, ReactiveFormsModule, CheckboxModule, TabViewModule],
  templateUrl: './form.component.html',
  styleUrl: './form.component.scss'
})
export class FormComponent implements OnInit {
  jobForm!: FormGroup;
  constructor(
    private fb: FormBuilder,
  ) {
    this.jobForm = this.fb.group({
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

  initialState: any;
  errorMessage: string = '';
  isMobile = false;
  quickCodeOptions: any[] = [];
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
  private utilityService = inject(UtilityService);
  private router = inject(Router);
  private configService = inject(ConfigService);
  private masterDataService = inject(MasterDataService);
  private operationService = inject(OperationService);
  private inventoryService = inject(InventoryService);
  private globalService = inject(GlobalService);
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


  // Typeahead handler for the quick code dropdown
  onQuickCodeDropdownTypeahead(event: any) {
    this.loadQuickCodeOptions(event?.filter ?? '');
  }

  toggleCheckbox(controlName: string): void {
    const control = this.jobForm.get(controlName);
    if (control) {
      control.setValue(!control.value);
    }
  }

  ngOnInit(): void {
    this.checkMobile();
    window.addEventListener('resize', this.checkMobile.bind(this));
    if (window.history.state && window.history.state.row) {
      this.addEditType = 'Update';
    } else {
      this.addEditType = 'Save';
    }
    this.loadQuickCodeOptions();
    this.loadEquipmentOptions();
    this.loadUOMOptions();
    this.loadRoleOptions();
    this.loadArticleOptions();
    // this.loadItemOptions();
    this.loadPurposeOptions();
    this.loadBuildingConfigurationOptions();
    this.loadInstructionOptions();
    this.loadLocationOptions();
    this.loadProcessLevelOptions();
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


        if (this.viewOnly) {
          this.jobForm.disable({ emitEvent: false });
        }
      }, 0);
    }

  }

  resetForm() {
    if (this.initialState) {
      this.jobForm.patchValue({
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
    }
  }

  checkMobile() {
    this.isMobile = window.innerWidth <= 965;
  }

  loadQuickCodeOptions(searchTerm: string = '') {
    const payload: any = { filters: { codeType: 'JobMaster' }, sortBy: 'codeValue', sortOrder: 'asc' };
    if (searchTerm) {
      payload.filters = { ...payload.filters, codeValue: { contains: searchTerm } };
    }

    this.masterDataService.getQuickCode(payload).subscribe((response: any) => {
      this.quickCodeOptions = response?.data?.data || [];
    });
  }

  onBuildingConfigurationDropdownTypeahead(event: any) {
    this.loadBuildingConfigurationOptions(event?.filter ?? '');
  }

  loadBuildingConfigurationOptions(searchTerm: string = '') {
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

    this.masterDataService.getQuickCode(payload)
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
    const selectedPurposeLevel = this.processLevelOptions.find((purpose: any) => purpose.parameterName === this.selectedPurpose.label);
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

    this.configService.getProcessLevel(payload)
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

    this.masterDataService.getQuickCode(payload)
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

    this.masterDataService.getQuickCode(payload)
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
    const payload: any = {
      limit: 25,
      page: 1,
      sortBy: "nameCode", sortOrder: "asc",
      select: { id: true, name: true, nameCode: true, description: true },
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

    this.operationService.getInstruction(payload)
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
      payload.filters = { ...payload?.filters, nameCode: { contains: searchTerm } };
    }
    if (payload.filter) {
      delete payload.filter;
    }
    this.inventoryService.getItem(payload)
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
    const payload: any = {
      filters: { type: { codeValue: 'Weight' } },
      sortBy: 'options',
      sortOrder: 'asc'
    };

    if (searchTerm) {
      payload.filters.options = { contains: searchTerm };
    }

    this.globalService.getUom(payload)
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
    this.globalService.getRole(payload)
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
    this.inventoryService.getArticle(payload)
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
    const payload: any = {
      limit: 25,
      page: 1,
      sortBy: "nameCode", sortOrder: "asc",
      select: { id: true, itemName: true, nameCode: true, uom: true }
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
    this.inventoryService.getItem(payload)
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

    if (!jobNameId) {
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
      this.configService.updateJobMaster(id, payload).subscribe({
        next: (response: any) => {
          this.utilityService.showSuccess(response?.message || 'Job updated successfully.');
          if (!reload) {
            this.clearForm();
          } else {
            this.router.navigate(['/master/config/job-form']);
          }
        },
        error: (err) => {
          this.errorMessage = err?.error?.message || 'Failed to update job.';
        }
      });
    } else {
      this.configService.addJobMaster(payload).subscribe({
        next: (response: any) => {
          this.utilityService.showSuccess(response?.message || 'Job added successfully.');
          if (!reload) {
            this.clearForm();
          } else {
            this.router.navigate(['/master/config/job-form']);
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
    this.addEditType = 'Save';
    this.jobId = '';
    this.initialState = null;
    this.errorMessage = '';
  }

  cancelEdit() {
    this.router.navigate(['/master/config/job-form']);
  }
}
