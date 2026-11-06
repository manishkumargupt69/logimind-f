import { TranslationService } from '@/core/i18n/translation.service';
import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TextareaModule } from 'primeng/textarea';
import { InputTextModule } from 'primeng/inputtext';
import { Router } from '@angular/router';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { ConfigService } from '@/pages/master/config/config.service';
import { IndexedDbStoreService } from '@/core/i18n/indexeddb-store.service';

@Component({
  selector: 'app-table-setting-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    TextareaModule,
    InputTextModule
  ],
  templateUrl: './table-setting-form.component.html',
  styleUrl: './table-setting-form.component.scss'
})
export class TableSettingFormComponent implements OnInit {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private fb = inject(FormBuilder);
  private configService = inject(ConfigService);
  private indexedDbStoreService = inject(IndexedDbStoreService);
  private utilityService = inject(UtilityService);
  private router = inject(Router);

  form!: FormGroup;
  jsonError: string = '';
  isSubmitting = false;

  ngOnInit(): void {
    this.form = this.fb.group({
      tableName: ['', Validators.required],
      settings: ['', Validators.required]
    });

    // Live JSON validation jab bhi settings change ho
    this.form.get('settings')?.valueChanges.subscribe(() => {
      this.validateJson();
    });
  }

  /**
   * Safely parses JSON with tolerance for common human syntax mistakes like
   * trailing commas before } or ] (e.g. `"masked": false, }` or `[ 1, 2, ]`).
   */
  private parseLenientJson(raw: string): any {
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      let prev = '';
      let cleaned = raw;
      while (cleaned !== prev) {
        prev = cleaned;
        cleaned = cleaned.replace(/,\s*([}\]])/g, '$1');
      }
      try {
        return JSON.parse(cleaned);
      } catch {
        return (new Function(`return (${cleaned})`))();
      }
    }
  }

  // JSON validate karo — error message set karo
  validateJson(): boolean {
    const raw = this.form.get('settings')?.value?.trim();
    if (!raw) {
      this.jsonError = '';
      return false;
    }
    try {
      this.parseLenientJson(raw);
      this.jsonError = '';
      return true;
    } catch {
      this.jsonError = this.t('errorMessages.invalidJsonFormat', 'Invalid JSON — please check the format.');
      return false;
    }
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (!this.validateJson()) {
      this.utilityService.showWarn(this.t('errorMessages.enterValidJsonInSettings', 'Please enter valid JSON in settings field.'));
      return;
    }

    const raw = this.form.get('settings')?.value?.trim();
    let parsedSettings: any;

    try {
      parsedSettings = this.parseLenientJson(raw);
    } catch {
      this.utilityService.showWarn(this.t('errorMessages.invalidJsonFormat', 'Invalid JSON format.'));
      return;
    }

    const payload = {
      tableName: this.form.get('tableName')?.value?.trim(),
      settings: parsedSettings
    };

    this.isSubmitting = true;
    this.configService.saveTableSetting(payload).subscribe({
      next: (res: any) => {
        this.isSubmitting = false;
        void this.indexedDbStoreService.clearAllTableSettings();
        this.utilityService.showSuccess(res?.message || this.t('messages.tableSettingSavedSuccess', 'Table setting saved successfully.'));
        this.router.navigate(['/master/config/master-configs']);
      },
      error: (err: any) => {
        this.isSubmitting = false;
        const msg = err?.error?.message || this.t('errorMessages.errorSavingTableSetting', 'Error saving table setting.');
        this.utilityService.showError(msg);
      }
    });
  }

  onReset(): void {
    this.form.reset();
    this.jsonError = '';
  }

  onCancel(): void {
    this.router.navigate(['/master/config/master-configs']);
  }

  // Pretty print karo JSON — user ke liye readable format
  formatJson(): void {
    const raw = this.form.get('settings')?.value?.trim();
    if (!raw) return;

    try {
      const parsed = this.parseLenientJson(raw);
      this.form.get('settings')?.setValue(
        JSON.stringify(parsed, null, 2),
        { emitEvent: false }
      );
      this.jsonError = '';
    } catch {
      this.jsonError = this.t('errorMessages.cannotFormatInvalidJson', 'Cannot format — invalid JSON.');
    }
  }
}
