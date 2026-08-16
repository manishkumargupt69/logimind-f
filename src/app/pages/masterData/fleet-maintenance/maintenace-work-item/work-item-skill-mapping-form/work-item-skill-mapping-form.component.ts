import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subject } from 'rxjs';

import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { WorkItemSkillMappingService } from './work-item-skill-mapping.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';

import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-work-item-skill-mapping-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LazyDropdownComponent,
    ButtonModule
  ],
  templateUrl: './work-item-skill-mapping-form.component.html'
})
export class WorkItemSkillMappingFormComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private utilityService = inject(UtilityService);
  private mappingService = inject(WorkItemSkillMappingService);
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

    // Pre-fill from initialValue if editing
    if (initialValue && initialValue.workGroupId) {
      this.mappingForm.patchValue({ workGroupId: initialValue.workGroupId });
    }
    if (initialValue && initialValue.workGroup) {
      const label = initialValue.workGroup.itemWorkGroup?.codeValue || initialValue.workGroup.description || '';
      this.selectedWorkGroupOption = {
        id: initialValue.workGroup.id,
        displayLabel: label,
        itemWorkGroup: initialValue.workGroup.itemWorkGroup
      };
      this.mappingForm.patchValue({ workGroupId: initialValue.workGroup.id });
    }
  }

  ngOnInit() {
    if (this.isEditMode && this.mappingId && !this.selectedWorkGroupOption) {
      this.loadDetails(this.mappingId);
    }
  }

  initForm() {
    this.mappingForm = this.fb.group({
      workGroupId: [null, Validators.required]
    });

    if (this.viewOnly) {
      this.mappingForm.disable();
    }
  }

  loadDetails(id: string) {
    this.mappingService.getDetails(id).subscribe((res: any) => {
      const data = res?.data?.data || res?.data || res;
      if (data?.workGroup) {
        const label = data.workGroup.itemWorkGroup?.codeValue || data.workGroup.description || '';
        this.selectedWorkGroupOption = {
          id: data.workGroup.id,
          displayLabel: label,
          itemWorkGroup: data.workGroup.itemWorkGroup
        };
        this.mappingForm.patchValue({ workGroupId: data.workGroup.id });
      }
    });
  }

  workGroupTransform = (res: any) => {
    const data = res?.data?.data || res?.data || res || [];
    return data.map((item: any) => ({
      ...item,
      displayLabel: item.itemWorkGroup?.codeValue || item.description || ''
    }));
  };

  onWorkGroupSelect(option: any) {
    this.selectedWorkGroupOption = option;
  }

  save() {
    if (this.mappingForm.invalid) {
      this.mappingForm.markAllAsTouched();
      this.utilityService.showError(this.t('errorMessages.formInvalid', 'Please fill all required fields correctly.'));
      return;
    }

    const formValue = this.mappingForm.getRawValue();
    const payload = { workGroupId: formValue.workGroupId };

    if (this.isEditMode && this.mappingId) {
      this.mappingService.update(this.mappingId, payload).subscribe({
        next: (res: any) => {
          this.utilityService.showSuccess(res.message || this.t('successMessages.updated', 'Work Group updated successfully'));
          this.cancel();
        },
        error: (err) => {
          this.utilityService.showError(err.error?.message || this.t('errorMessages.updateFailed', 'Error updating work group'));
        }
      });
    } else {
      this.mappingService.create(payload).subscribe({
        next: (res: any) => {
          this.utilityService.showSuccess(res.message || this.t('successMessages.created', 'Work Group added successfully'));
          this.cancel();
        },
        error: (err) => {
          this.utilityService.showError(err.error?.message || this.t('errorMessages.createFailed', 'Error adding work group'));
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
