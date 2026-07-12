import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';

import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { WorkItemSkillMappingService } from './work-item-skill-mapping.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { CardModule } from 'primeng/card';
import { MultiSelectModule } from 'primeng/multiselect';

@Component({
  selector: 'app-work-item-skill-mapping-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    LazyDropdownComponent,
    ButtonModule,
    InputTextModule,
    TableModule,
    TooltipModule,
    CardModule,
    MultiSelectModule
  ],
  templateUrl: './work-item-skill-mapping-form.component.html'
})
export class WorkItemSkillMappingFormComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private apiClient = inject(ApiClientService);
  private utilityService = inject(UtilityService);
  private mappingService = inject(WorkItemSkillMappingService);
  private cdr = inject(ChangeDetectorRef);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private destroy$ = new Subject<void>();

  mappingForm!: FormGroup;
  isEditMode = false;
  viewOnly = false;
  mappingId: string | null = null;
  returnUrl = '/masterData/fleet-maintenance/work-item-skill-mapping';

  selectedWorkGroupOption: any;

  workGroupPayload = {
    sortBy: 'description', sortOrder: 'asc',
    select: { id: true, description: true, itemWorkGroup: { select: { id: true, codeValue: true } } }
  };

  workSubGroupPayload: any = {};
  workItemPayloads: any[] = [];

  constructor() {
    const nav = this.router.getCurrentNavigation();
    const info = nav?.extras?.info || window.history.state?.info;
    if (info?.viewOnly) {
      this.viewOnly = true;
    }
    if (info?.returnUrl) {
      this.returnUrl = info.returnUrl;
    }

    const initialValue = info?.initialValue || null;
    if (initialValue && initialValue.id) {
      this.isEditMode = true;
      this.mappingId = initialValue.id;
    }

    this.initForm();
  }

  ngOnInit() {
    if (this.isEditMode && this.mappingId) {
      this.loadDetails(this.mappingId);
    } else if (!this.viewOnly) {
      this.addWorkItemRow();
    }
  }

  initForm() {
    this.mappingForm = this.fb.group({
      workGroupId: [null, Validators.required],
      maintenanceWorkItems: this.fb.array([])
    });

    if (this.viewOnly) {
      this.mappingForm.disable();
    }

    this.mappingForm.get('workGroupId')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(workGroupId => {
        this.updateWorkSubGroupPayload(workGroupId);
      });
  }

  get maintenanceWorkItems() {
    return this.mappingForm.get('maintenanceWorkItems') as FormArray;
  }

  addWorkItemRow() {
    const row = this.fb.group({
      workSubGroupId: [null, Validators.required],
      workItemId: [null, Validators.required],
      workItemDescription: ['', Validators.required],
      skills: [[], Validators.required],
      _selectedWorkSubGroupOption: [null],
      _selectedWorkItemOption: [null],
      _skillsOptions: [[]]
    });
    if (this.viewOnly) row.disable();
    this.maintenanceWorkItems.push(row);
    this.workItemPayloads.push(this.getWorkItemPayload(null));
  }

  removeWorkItemRow(index: number) {
    this.maintenanceWorkItems.removeAt(index);
    this.workItemPayloads.splice(index, 1);
  }

  loadDetails(id: string) {
    this.mappingService.getDetails(id)
      .pipe(takeUntil(this.destroy$)).subscribe((res: any) => {
        const data = res?.data?.data || res?.data || res;
        if (data) {
          this.patchFormValues(data);
        }
      });
  }

  patchFormValues(data: any) {
    if (data.workGroup) {
      const label = data.workGroup.itemWorkGroup?.codeValue || data.workGroup.description || '';
      this.selectedWorkGroupOption = {
        id: data.workGroup.id,
        displayLabel: label,
        itemWorkGroup: data.workGroup.itemWorkGroup
      };
    }

    this.mappingForm.patchValue({
      workGroupId: data.workGroup?.id || data.workGroupId
    });

    this.maintenanceWorkItems.clear();
    this.workItemPayloads = [];

    if (data.maintenanceWorkItems && Array.isArray(data.maintenanceWorkItems)) {
      data.maintenanceWorkItems.forEach((item: any) => {
        const row = this.fb.group({
          workSubGroupId: [item.workSubGroup?.id || item.workSubGroupId, Validators.required],
          workItemId: [item.workItem?.id || item.workItemId, Validators.required],
          workItemDescription: [item.workItemDescription, Validators.required],
          skills: [item.skills?.map((s: any) => s.skill?.id) || [], Validators.required],
          _selectedWorkSubGroupOption: [{ id: item.workSubGroup?.id, codeValue: item.workSubGroup?.itemWorkSubGroup?.codeValue }],
          _selectedWorkItemOption: [{ id: item.workItem?.id, nameCode: item.workItem?.nameCode }],
          _skillsOptions: [item.skills?.map((s: any) => ({ id: s.skill?.id, codeValue: s.skill?.codeValue })) || []]
        });

        if (this.viewOnly) row.disable();
        this.maintenanceWorkItems.push(row);

        if ((item.workSubGroup?.id || item.workSubGroupId) && !this.viewOnly) {
          this.fetchSkillsForWorkSubGroup(item.workSubGroup?.id || item.workSubGroupId, row);
        }

        this.workItemPayloads.push(this.getWorkItemPayload(item.workSubGroup?.id || item.workSubGroupId));
      });
    }
  }

  workGroupTransform = (res: any) => {
    const data = res?.data?.data || res?.data || res || [];
    return data.map((item: any) => ({
      ...item,
      displayLabel: item.itemWorkGroup?.codeValue || item.description || ''
    }));
  }

  workSubGroupTransform = (res: any) => {
    const data = res?.data?.data || res?.data || res || [];
    return data.map((item: any) => ({
      ...item,
      codeValue: item.itemWorkSubGroup?.codeValue || ''
    }));
  }

  updateWorkSubGroupPayload(workGroupId: string) {
    this.workSubGroupPayload = {
      sortOrder: 'asc',
      sortBy: "itemWorkSubGroup.codeValue",
      page: 0, limit: 100,
      select: { id: true, itemWorkSubGroup: { select: { id: true, codeValue: true } } },
      filters: workGroupId ? { itemWorkGroupMasterId: workGroupId } : {}
    };
  }

  getWorkItemPayload(workSubGroupId: string | null) {
    return {
      page: 0, limit: 25, sortBy: 'createdAt', sortOrder: 'desc',
      select: { id: true, nameCode: true, itemId: true, workSubGroupId: true, itemType: { select: { codeValue: true } } },
      filters: workSubGroupId ? { workSubGroupId: workSubGroupId } : {}
    };
  }

  fetchSkillsForWorkSubGroup(workSubGroupId: string, row: FormGroup) {
    const payload = {
      page: 0, limit: 25, sortBy: 'createdAt', sortOrder: 'desc',
      select: {
        id: true,
        details: {
          select: {
            id: true,
            skillSets: {
              select: {
                skillSet: {
                  select: { id: true, codeType: true, codeValue: true }
                }
              }
            }
          }
        }
      },
      filters: { details: { some: { workSubGroup: { id: workSubGroupId } } } }
    };

    this.apiClient.post<any>('skillMaster/search-skillMaster', payload).subscribe((res: any) => {
      const data = res?.data?.data || res?.data || res || [];
      const allSkillSets: any[] = [];
      if (Array.isArray(data)) {
        data.forEach((item: any) => {
          if (Array.isArray(item.details)) {
            item.details.forEach((d: any) => {
              if (Array.isArray(d.skillSets)) {
                d.skillSets.forEach((s: any) => {
                  if (s.skillSet && s.skillSet.id) {
                    allSkillSets.push(s.skillSet);
                  }
                });
              }
            });
          }
        });
      }
      const uniqueSkillSets = Array.from(new Map(allSkillSets.map(item => [item.id, item])).values());
      row.get('_skillsOptions')?.setValue(uniqueSkillSets);
    });
  }

  onWorkGroupSelect(option: any) {
    this.selectedWorkGroupOption = option;
    this.maintenanceWorkItems.controls.forEach(control => {
      control.patchValue({
        workSubGroupId: null,
        workItemId: null,
        skills: [],
        _selectedWorkSubGroupOption: null,
        _selectedWorkItemOption: null,
        _skillsOptions: []
      });
    });
  }

  onWorkSubGroupSelect(index: number, option: any) {
    const row = this.maintenanceWorkItems.at(index) as FormGroup;
    row.patchValue({
      workItemId: null,
      skills: [],
      _selectedWorkItemOption: null,
      _skillsOptions: []
    });

    this.workItemPayloads[index] = this.getWorkItemPayload(option?.id || null);

    if (option && option.id) {
      this.fetchSkillsForWorkSubGroup(option.id, row);
    }
  }

  save() {
    if (this.mappingForm.invalid) {
      this.mappingForm.markAllAsTouched();
      this.utilityService.showError(this.t('errorMessages.formInvalid', 'Please fill all required fields correctly.'));
      return;
    }

    const formValue = this.mappingForm.getRawValue();

    const payload = {
      workGroupId: formValue.workGroupId,
      maintenanceWorkItems: formValue.maintenanceWorkItems.map((item: any) => ({
        workSubGroupId: item.workSubGroupId,
        workItemId: item.workItemId,
        workItemDescription: item.workItemDescription,
        skills: item.skills
      }))
    };

    if (this.isEditMode && this.mappingId) {
      this.mappingService.update(this.mappingId, payload).subscribe({
        next: (res: any) => {
          this.utilityService.showSuccess(res.message || 'Work item skill mapping updated successfully');
          this.cancel();
        },
        error: (err) => {
          this.utilityService.showError(err.error?.message || 'Error updating work item skill mapping');
        }
      });
    } else {
      this.mappingService.create(payload).subscribe({
        next: (res: any) => {
          this.utilityService.showSuccess(res.message || 'Work item skill mapping added successfully');
          this.cancel();
        },
        error: (err) => {
          this.utilityService.showError(err.error?.message || 'Error adding work item skill mapping');
        }
      });
    }
  }

  cancel() {
    this.router.navigateByUrl(this.returnUrl);
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
