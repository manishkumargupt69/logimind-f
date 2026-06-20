import { TranslationService } from '@/core/i18n/translation.service';
import { Component, OnInit, ViewEncapsulation, OnDestroy, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { CheckboxModule } from 'primeng/checkbox';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { ConfigService } from '../../config.service';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { Subject, takeUntil } from 'rxjs';
import { COMPONENT_ENDPOINTS } from '@/apiEndPoint';
import { GlobalService } from '@/pages/masterData/global/global.service';

@Component({
  selector: 'app-process-level-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    ButtonModule,
    DropdownModule,
    CheckboxModule],
  templateUrl: './process-level-form.component.html',
  styleUrl: './process-level-form.component.scss',
  encapsulation: ViewEncapsulation.None
})

export class ProcessLevelFormComponent {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private destroy$ = new Subject<void>();
  private utilityService = new UtilityService();
  private isPopulating = false;
  private processLevelId: string | null = null;

  editForm!: FormGroup;
  addEditType: 'Save' | 'Update' = 'Save';
  isReadOnly = false;
  moduleOptions: any[] = [];
  subModuleOptions: any[] = [];
  componentOptions: any[] = [];
  processScopeOptions: any[] = [
    { label: 'Company', value: 'Company' },
    { label: 'Module', value: 'Module' }
  ];

  selectedModuleId: string | null = null;
  selectedSubModuleId: string | null = null;

  // API endpoints
  endpoints: any = {
    component: COMPONENT_ENDPOINTS.GET_ALL
  };

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private http: HttpClient,
    private globalService: GlobalService,
    private commonFunctionService: CommonFunctionService,
    private configService: ConfigService
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.loadModuleOptions();

    const state = window.history.state;

    if (state && state.row && state.row.id) {
      this.processLevelId = state.row.id;
      this.addEditType = 'Update';
      this.getProcessLevelDetail(state.row.id);
    } else {
      this.addEditType = 'Save';
      this.processLevelId = null;
    }

    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
  }

  private initializeForm(): void {
    this.editForm = this.fb.group({
      moduleId: ['', Validators.required],
      subModuleId: ['', Validators.required],
      componentId: [''],
      processScope: ['', Validators.required],
      parameterName: ['', [Validators.required]],
      parameterValue: ['', [Validators.required]],
      impact: ['', Validators.required],
      remark: ['', Validators.required]
    });

    this.editForm.get('moduleId')?.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((moduleId: string) => {
      this.selectedModuleId = moduleId;
      if (!this.isPopulating) {
        this.editForm.patchValue({ subModuleId: '', componentId: '' }, { emitEvent: false });
        this.loadSubModuleOptions(moduleId);
      }
    });

    this.editForm.get('subModuleId')?.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((subModuleId: string) => {
      this.selectedSubModuleId = subModuleId;
      if (!this.isPopulating) {
        this.editForm.patchValue({ componentId: '' }, { emitEvent: false });
        this.loadComponentOptions(subModuleId);
      }
    });
  }

  private getProcessLevelDetail(id: string): void {
    if (!id) return;
    this.configService.getProcessDetail(id).subscribe({
      next: (res: any) => {
        const data = res?.data?.data;
        if (data) {
          this.populateFormWithData(data);
        }
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message || 'Error fetching details');
      }
    });
  }

  private populateFormWithData(data: any): void {
    this.isPopulating = true;
    this.moduleOptions = [{
      label: data.moduleName,
      value: data.moduleId
    }];
    this.subModuleOptions = [{
      label: data.subModuleName,
      value: data.subModuleId
    }];
    this.componentOptions = [{
      label: data.componentName,
      value: data.componentId
    }];
    this.selectedModuleId = data.moduleId;
    this.selectedSubModuleId = data.subModuleId;

    this.editForm.patchValue({
      moduleId: data.moduleId,
      subModuleId: data.subModuleId,
      componentId: data.componentId,
      processScope: data.processScope,
      parameterName: data.parameterName,
      parameterValue: data.parameterValue,
      impact: data.impact,
      remark: data.remark,
    }, { emitEvent: false });

    this.isPopulating = false;
    this.selectedModuleId = data.moduleId;
    // this.loadAndPatchDependentDropdowns(data);
  }

  private loadAndPatchDependentDropdowns(data: any): void {
    const subModulePayload = {
      sortBy: 'componentName',
      sortOrder: 'asc',
      filters: { componentType: 'Sub-Module', parentId: data.moduleId }
    };
    const componentPayload = {
      sortBy: 'componentName',
      sortOrder: 'asc',
      filters: { componentType: 'Component', parentId: data.subModuleId }
    };
    this.globalService.getMenuMaster(subModulePayload).pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        this.subModuleOptions = this.mapToOptions(res?.data?.data, 'componentName');

        this.selectedSubModuleId = data.subModuleId;
        this.editForm.patchValue({ subModuleId: data.subModuleId }, { emitEvent: false });

        this.globalService.getMenuMaster(componentPayload).pipe(takeUntil(this.destroy$)).subscribe({
          next: (res2: any) => {
            this.componentOptions = this.mapToOptions(res2?.data?.data, 'componentName');
            this.editForm.patchValue({ componentId: data.componentId }, { emitEvent: false });
            this.isPopulating = false;
          },
          error: () => {
            this.componentOptions = [];
            this.isPopulating = false;
          }
        });
      },
      error: () => {
        this.subModuleOptions = [];
        this.isPopulating = false;
      }
    });
  }

  private mapToOptions(arr: any[], labelField: string): any[] {
    return (arr || []).map((item: any) => ({
      label: item[labelField],
      value: item.id
    }));
  }

  private loadModuleOptions(): void {
    this.globalService
      .getMenuMaster({
        sortBy: 'componentName',
        sortOrder: 'asc',
        filters: { componentType: 'Module' }
      })

      .pipe(takeUntil(this.destroy$))
      .subscribe((res: any) => {
        this.moduleOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.componentName,
          value: item.id
        }));
      });
  }

  private loadSubModuleOptions(moduleId: string): void {
    if (!moduleId) {
      this.subModuleOptions = [];
      return;
    }
    this.globalService.getMenuMaster({
      sortBy: 'componentName',
      sortOrder: 'asc',
      filters: { componentType: 'Sub-Module', parentId: moduleId }
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        this.subModuleOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.componentName,
          value: item.id
        }));
      },
      error: () => {
        this.subModuleOptions = [];
      }
    });
  }

  private loadComponentOptions(subModuleId: string): void {
    if (!subModuleId) {
      this.componentOptions = [];
      return;
    }
    this.globalService.getMenuMaster({
      sortBy: 'componentName',
      sortOrder: 'asc',
      filters: { componentType: 'Component', parentId: subModuleId }
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        this.componentOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.componentName,
          value: item.id
        }));
      },
      error: () => {
        this.componentOptions = [];
      }
    });
  }

  onModuleDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.component}`;
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'componentName',
      { sortBy: 'componentName', sortOrder: 'asc', filters: { componentType: 'Module' } }
    ).pipe(takeUntil(this.destroy$)).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.moduleOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.componentName
      }));
    });
  }

  onSubModuleDropdownTypeahead(event: any): void {
    if (!this.selectedModuleId) return;
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.component}`;
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'componentName',
      {
        sortBy: 'componentName',
        sortOrder: 'asc',
        filters: { componentType: 'Sub-Module', parentId: this.selectedModuleId }
      }
    ).pipe(takeUntil(this.destroy$)).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.subModuleOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.componentName
      }));
    });
  }

  onComponentDropdownTypeahead(event: any): void {
    if (!this.selectedSubModuleId) return;
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.component}`;
    this.commonFunctionService.typeaheadDropdown(endpoint, searchTerm, 'componentName',
      {
        sortBy: 'componentName',
        sortOrder: 'asc',
        filters: { componentType: 'Component', parentId: this.selectedSubModuleId }
      }
    ).pipe(takeUntil(this.destroy$)).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.componentOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.componentName
      }));
    });
  }

  onSubmit(): void {
    if (this.editForm.valid) {
      this.onUpdateProcessLevel();
    }
  }

  onCancel(): void {
    this.router.navigateByUrl('/master/config/master-configs');
  }

  private onUpdateProcessLevel(): void {
    if (!this.editForm.valid) return;

    const payload = {
      moduleId: this.editForm.value.moduleId,
      subModuleId: this.editForm.value.subModuleId,
      componentId: this.editForm.value.componentId,
      processScope: this.editForm.value.processScope,
      parameterName: this.editForm.value.parameterName,
      parameterValue: this.editForm.value.parameterValue,
      impact: this.editForm.value.impact,
      remark: this.editForm.value.remark
    };

    if (this.processLevelId) {
      this.configService.updateProcessLevel(this.processLevelId, payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response: any) => {
            this.utilityService.showSuccess(
              response?.message || 'Process Level updated successfully'
            );
            this.router.navigateByUrl('/master/config/master-configs');
          },
          error: (err: any) => {
            const errorMessage = err?.error?.message || err?.message || 'Error updating process level';
            this.utilityService.showError(errorMessage);
          }
        });
    } else {
      this.configService.addProcessLevel(payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response: any) => {
            this.utilityService.showSuccess(
              response?.message || 'Process Level created successfully'
            );
            this.router.navigateByUrl('/master/config/master-configs');
          },
          error: (err: any) => {
            const errorMessage = err?.error?.message || err?.message || 'Error creating process level';
            this.utilityService.showError(errorMessage);
          }
        });
    }
  }

  resetForm(): void {
    this.editForm.reset({
      moduleId: '',
      subModuleId: '',
      componentId: '',
      processScope: '',
      parameterName: '',
      parameterValue: '',
      impact: '',
      remark: ''
    });
    this.selectedModuleId = null;
    this.selectedSubModuleId = null;
    this.subModuleOptions = [];
    this.componentOptions = [];
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}



