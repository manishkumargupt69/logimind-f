import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { Ripple } from 'primeng/ripple';
import { UomService, DefaultUomSettings } from '@/shared/services/uom.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import {
  UomOption,
  GLOBAL_APP_CONSTANTS,
  UOM_WEIGHT_OPTIONS,
  UOM_VOLUME_OPTIONS,
  UOM_DISTANCE_OPTIONS,
} from '@/shared/uom-constants';

@Component({
  selector: 'app-default-uom',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    ButtonModule,
    DropdownModule,
    Ripple,
  ],
  templateUrl: './default-uom.component.html',
  styleUrls: ['./default-uom.component.scss'],
})
export class DefaultUomComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly uomService = inject(UomService);
  private readonly translationService = inject(TranslationService);
  private readonly utilityService = inject(UtilityService);
  private readonly router = inject(Router);

  readonly t = this.translationService.translate.bind(this.translationService);

  readonly weightOptions: UomOption[] = UOM_WEIGHT_OPTIONS;
  readonly volumeOptions: UomOption[] = UOM_VOLUME_OPTIONS;
  readonly distanceOptions: UomOption[] = UOM_DISTANCE_OPTIONS;

  readonly isSaving = signal<boolean>(false);

  uomForm!: FormGroup;

  ngOnInit(): void {
    const defaults = this.uomService.getDefaultUnits();

    this.uomForm = this.fb.group({
      weight: [defaults.weight, Validators.required],
      volume: [defaults.volume, Validators.required],
      distance: [defaults.distance, Validators.required],
    });
  }

  onReset(): void {
    this.uomForm.patchValue({
      weight: GLOBAL_APP_CONSTANTS.DEFAULT_WEIGHT_UNIT,
      volume: GLOBAL_APP_CONSTANTS.DEFAULT_VOLUME_UNIT,
      distance: GLOBAL_APP_CONSTANTS.DEFAULT_DISTANCE_UNIT,
    });
  }

  onCancel(): void {
    const current = this.uomService.getDefaultUnits();
    this.uomForm.setValue({
      weight: current.weight,
      volume: current.volume,
      distance: current.distance,
    });
    this.router.navigate(['/dashboards']);
  }

  onSubmit(): void {
    if (this.uomForm.invalid || this.isSaving()) {
      this.uomForm.markAllAsTouched();
      return;
    }

    const formValues: DefaultUomSettings = this.uomForm.value;
    this.isSaving.set(true);

    this.uomService.saveDefaultUnits(formValues).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.utilityService.showSuccess(
          this.t('info.uomSavedSuccessfully', 'Default measurement units updated successfully.')
        );
      },
      error: (err: any) => {
        this.isSaving.set(false);

        const apiMsg =
          err?.error?.message ||
          err?.error?.error ||
          err?.error?.detail ||
          err?.message ||
          this.t('info.failedToSaveUomOnServer', 'Failed to save to server');

        const defaultAppliedNotice = this.t(
          'info.uomNotSavedServerDefaultApplied',
          'Not saved to server, but default units applied locally.'
        );

        this.utilityService.showWarn(`${apiMsg} — ${defaultAppliedNotice}`);
      },
    });
  }
}
