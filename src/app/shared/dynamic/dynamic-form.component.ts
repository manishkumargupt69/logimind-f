import { Component, Input, Output, EventEmitter, OnInit, OnChanges, OnDestroy, SimpleChanges, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TabViewModule } from 'primeng/tabview';
import { Subject, Subscription, takeUntil } from 'rxjs';
import { DynamicField, DynamicFieldGroup } from './models/dynamic-form.model';
import { DynamicFormBuilderService } from './services/dynamic-form-builder.service';
import { DynamicFieldWrapperComponent } from './components/dynamic-field-wrapper/dynamic-field-wrapper.component';
import { DynamicTextComponent } from './components/dynamic-text/dynamic-text.component';
import { DynamicTextareaComponent } from './components/dynamic-textarea/dynamic-textarea.component';
import { DynamicCheckboxComponent } from './components/dynamic-checkbox/dynamic-checkbox.component';
import { DynamicDateComponent } from './components/dynamic-date/dynamic-date.component';
import { DynamicSelectComponent } from './components/dynamic-select/dynamic-select.component';
import { DynamicMultiSelectComponent } from './components/dynamic-multi-select/dynamic-multi-select.component';
import { DynamicChipsComponent } from './components/dynamic-chips/dynamic-chips.component';
import { DynamicNestedTableComponent } from './components/dynamic-nested-table/dynamic-nested-table.component';
import { DocumentUploadDynamicComponent } from './components/document-upload-dynamic/document-upload-dynamic.component';
import { TranslationService } from '@/core/i18n/translation.service';

@Component({
  selector: 'app-dynamic-form-v2',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    DialogModule,
    TabViewModule,
    DynamicFieldWrapperComponent,
    DynamicTextComponent,
    DynamicTextareaComponent,
    DynamicCheckboxComponent,
    DynamicDateComponent,
    DynamicSelectComponent,
    DynamicMultiSelectComponent,
    DynamicChipsComponent,
    DynamicNestedTableComponent,
    DocumentUploadDynamicComponent
  ],
  templateUrl: './dynamic-form.component.html',
  styleUrls: ['./dynamic-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})

export class DynamicFormV2Component implements OnInit, OnChanges, OnDestroy {
  @Input() fields: any[] = [];
  @Input() initialValue: Record<string, any> = {};
  @Input() submitLabel: string = 'Save';
  @Input() returnUrl: string = '/dashboards';
  @Input() master: string = '';
  @Input() isAddMode: boolean = false;
  @Input() isEditMode: boolean = false;
  @Input() isViewMode: boolean = false;
  @Input() viewOnly: boolean = false;
  @Input() showSubmitButton: boolean = false;
  @Input() showCancel: boolean = true;
  @Input() showReset: boolean = true;

  @Output() formSubmit = new EventEmitter<any>();
  @Output() formSaveAndStay = new EventEmitter<any>();
  @Output() formCancel = new EventEmitter<void>();
  @Output() submitConfirmed = new EventEmitter<any>();

  form!: FormGroup;
  fieldGroups: DynamicFieldGroup[] = [];
  isSubmitDialogVisible: boolean = false;
  tabularViewMode: 'tabs' | 'list' = 'tabs';

  visibleFields: Record<string, boolean> = {};
  private previousVisibility: Record<string, boolean> = {};
  private selectedOptionsMap: Record<string, any> = {};
  private formSubscription?: Subscription;

  private destroy$ = new Subject<void>();
  private cdr = inject(ChangeDetectorRef);
  private builder = inject(DynamicFormBuilderService);
  private translation = inject(TranslationService);

  ngOnInit(): void {
    this.initForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['fields'] && !changes['fields'].firstChange) {
      this.initForm();
    } else if (changes['initialValue'] && !changes['initialValue'].firstChange && this.form) {
      this.builder.patchFormValues(this.form, this.initialValue || {}, this.fieldGroups);
      this.previousVisibility = {};
      this.initSelectedOptionsFromInitialValue();
      this.evaluateAllFieldVisibilities();
      this.cdr.markForCheck();
    }
  }

  ngOnDestroy(): void {
    if (this.formSubscription) {
      this.formSubscription.unsubscribe();
      this.formSubscription = undefined;
    }
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    if (this.formSubscription) {
      this.formSubscription.unsubscribe();
      this.formSubscription = undefined;
    }

    this.previousVisibility = {};
    this.visibleFields = {};
    this.normalizeGroups();
    this.form = this.builder.buildForm(this.fieldGroups, this.initialValue || {}, {
      isEditMode: this.isEditMode,
      viewOnly: this.viewOnly || this.isViewMode
    });

    this.resolveLinkedFieldsFromInitialValue();
    this.setupShowWhenWatcher();
    this.cdr.markForCheck();
  }

  private setupShowWhenWatcher(): void {
    if (!this.form) return;

    this.initSelectedOptionsFromInitialValue();
    this.evaluateAllFieldVisibilities();

    this.formSubscription = this.form.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.evaluateAllFieldVisibilities();
      });
  }

  private initSelectedOptionsFromInitialValue(): void {
    this.selectedOptionsMap = {};
    if (!this.initialValue || typeof this.initialValue !== 'object') return;

    const flatFields = this.builder.flattenFields(this.fieldGroups);
    for (const field of flatFields) {
      if (!field.name) continue;
      const val = this.initialValue[field.name];
      if (val && typeof val === 'object') {
        this.selectedOptionsMap[field.name] = val;
        continue;
      }
      if (field.name.endsWith('Id')) {
        const baseName = field.name.slice(0, -2);
        const baseVal = this.initialValue[baseName];
        if (baseVal && typeof baseVal === 'object') {
          this.selectedOptionsMap[field.name] = baseVal;
        } else if (typeof baseVal === 'string' && baseVal) {
          this.selectedOptionsMap[field.name] = { label: baseVal, codeValue: baseVal, nameCode: baseVal, name: baseVal };
        }
      }
    }
  }

  onFieldOptionSelect(fieldName: string, option: any): void {
    if (option && (!Array.isArray(option) || option.length > 0)) {
      this.selectedOptionsMap[fieldName] = option;
      this.populateLinkedFields(fieldName, option);
    } else {
      delete this.selectedOptionsMap[fieldName];
      this.populateLinkedFields(fieldName, null);
    }
    this.evaluateAllFieldVisibilities();
  }

  private resolveLinkedFieldsFromInitialValue(): void {
    const flatFields = this.builder.flattenFields(this.fieldGroups);

    for (const sourceField of flatFields) {
      if (!sourceField.name || !sourceField.linkKey) continue;
      const option = this.getInitialSelectedOption(sourceField);
      if (option) {
        this.populateLinkedFields(sourceField.name, option);
      }
    }
  }

  private getInitialSelectedOption(field: DynamicField): any {
    const directValue = this.initialValue?.[field.name];
    if (directValue && typeof directValue === 'object' && !Array.isArray(directValue)) {
      return directValue;
    }

    const relationName = field.name.endsWith('Id') ? field.name.slice(0, -2) : field.name;
    const relationValue = this.initialValue?.[relationName];
    if (relationValue && typeof relationValue === 'object' && !Array.isArray(relationValue)) {
      return relationValue;
    }
    return null;
  }

  private populateLinkedFields(sourceFieldName: string, selectedOption: any): void {
    const flatFields = this.builder.flattenFields(this.fieldGroups);
    const sourceField = flatFields.find(field => field.name === sourceFieldName);
    if (!sourceField?.linkKey) return;

    for (const targetField of flatFields) {
      if (targetField.linkedTo !== sourceField.linkKey || !targetField.linkedField) continue;

      const control = this.form.get(targetField.name);
      if (!control) continue;

      if (this.isFieldHiddenByConfig(targetField)) {
        control.setValue(null, { emitEvent: false });
        if (control.enabled) control.disable({ emitEvent: false });
        continue;
      }

      let value: any = null;
      if (selectedOption) {
        value = this.getValueByPath(selectedOption, targetField.linkedField);
        if ((targetField.config?.type === 'date' || targetField.config?.type === 'dateTime') && value) {
          const date = value instanceof Date ? value : new Date(value);
          if (!isNaN(date.getTime())) value = date;
        }
      }

      if (value !== undefined) {
        control.setValue(value, { emitEvent: false });
      }
    }
  }

  private clearLinkedFields(sourceField: DynamicField): void {
    if (!sourceField.linkKey) return;

    const flatFields = this.builder.flattenFields(this.fieldGroups);
    for (const targetField of flatFields) {
      if (targetField.linkedTo !== sourceField.linkKey) continue;

      const control = this.form.get(targetField.name);
      if (control && control.value !== null) {
        control.setValue(null, { emitEvent: false });
      }
    }
  }

  private getValueByPath(value: any, path: string): any {
    if (!value || !path) return undefined;
    return path.split('.').reduce((current, key) =>
      current == null ? undefined : current[key], value);
  }

  private isFieldHiddenByConfig(field: DynamicField): boolean {
    if (!field.showWhen) return false;
    return !this.builder.evaluateShowWhen(
      field.showWhen,
      this.form.getRawValue(),
      (depFieldName) => this.getOptionsResolverInfo(depFieldName)
    );
  }

  private getOptionsResolverInfo(fieldName: string): any {
    const flatFields = this.builder.flattenFields(this.fieldGroups);
    const field = flatFields.find(f => f.name === fieldName);
    if (!field) return null;

    const selectedOption = this.selectedOptionsMap[fieldName] || null;
    const options = Array.isArray(field.options?.data)
      ? field.options.data
      : (Array.isArray(field.options) ? field.options : null);
    const optionLabelKey = field.options?.optionLabel || 'label';
    const optionValueKey = field.options?.optionValue || 'value';

    return {
      options,
      selectedOption,
      optionLabelKey,
      optionValueKey
    };
  }

  private evaluateAllFieldVisibilities(): void {
    if (!this.form) return;
    const formValue = this.form.getRawValue();
    const flatFields = this.builder.flattenFields(this.fieldGroups);

    let hasChanged = false;

    for (const field of flatFields) {
      if (!field.name) continue;

      let isVisible = true;

      if (field.hidden === true || field.hide === true) {
        isVisible = false;
      } else if (field.config?.['hideInAddMode'] && this.isAddMode) {
        isVisible = false;
      } else if (field.config?.['hideInEditMode'] && this.isEditMode) {
        isVisible = false;
      } else if (field.config?.['hideInViewMode'] && (this.isViewMode || this.viewOnly)) {
        isVisible = false;
      } else if (field.showWhen) {
        isVisible = this.builder.evaluateShowWhen(
          field.showWhen,
          formValue,
          (depFieldName) => this.getOptionsResolverInfo(depFieldName)
        );
      }

      const prevVisible = this.previousVisibility[field.name];

      // Only perform control toggle if visibility actually changed (or on first run)
      if (prevVisible === undefined || isVisible !== prevVisible) {
        hasChanged = true;
        this.previousVisibility[field.name] = isVisible;
        this.visibleFields[field.name] = isVisible;

        const control = this.form.get(field.name);
        if (control) {
          if (isVisible) {
            // Re-enable control if not viewOnly/disabled
            if (!this.viewOnly && !this.isViewMode && field.config?.editable !== false && !field.disabled) {
              if (control.disabled) {
                control.enable({ emitEvent: false });
              }
            }
            // In edit mode, if control has no value and initialValue exists, restore it
            if (this.isEditMode && this.initialValue && this.initialValue[field.name] !== undefined) {
              if (control.value === null || control.value === undefined || control.value === '') {
                control.setValue(this.initialValue[field.name], { emitEvent: false });
              }
            }
          } else {
            const hideFromUiOnly = field.hidden === true ||
              field.hide === true ||
              (field.config?.['hideInAddMode'] && this.isAddMode) ||
              (field.config?.['hideInEditMode'] && this.isEditMode) ||
              (field.config?.['hideInViewMode'] && (this.isViewMode || this.viewOnly));

            if (!hideFromUiOnly) {
              // showWhen fields are hidden from UI and should bypass validation.
              if (control.value !== null) {
                control.setValue(null, { emitEvent: false });
              }
              if (control.enabled) {
                control.disable({ emitEvent: false });
              }
              this.clearLinkedFields(field);
            }
          }
        }
      }
    }

    if (hasChanged) {
      this.cdr.markForCheck();
    }
  }

  private normalizeGroups(): void {
    if (!Array.isArray(this.fields) || this.fields.length === 0) {
      this.fieldGroups = [];
      return;
    }

    const firstItem = this.fields[0];
    if (firstItem && 'fields' in firstItem && Array.isArray(firstItem.fields)) {
      this.fieldGroups = this.fields as DynamicFieldGroup[];
    } else {
      this.fieldGroups = [
        {
          group: '',
          fields: this.fields as DynamicField[]
        }
      ];
    }
  }

  getGroupTitle(group: DynamicFieldGroup): string {
    if (!group?.group) return '';
    return this.translation.translate(group.group, group.group);
  }

  isRequired(field: DynamicField): boolean {
    return this.builder.isFieldRequired(field);
  }

  isFieldVisible(field: DynamicField): boolean {
    if (field.hidden === true || field.hide === true) return false;
    if (this.visibleFields[field.name] !== undefined) {
      return this.visibleFields[field.name];
    }
    return true;
  }

  isGroupVisible(group: DynamicFieldGroup): boolean {
    if (!group || !Array.isArray(group.fields) || group.fields.length === 0) return false;
    return group.fields.some(field =>
      field.config?.type !== 'tabular' && this.isFieldVisible(field)
    );
  }

  getVisibleTabularFields(): DynamicField[] {
    return this.builder.flattenFields(this.fieldGroups)
      .filter(field => field.config?.type === 'tabular' && this.isFieldVisible(field));
  }

  getFieldLabel(field: DynamicField): string {
    const label = field.label || field.name;
    return this.translation.translate(label, label);
  }

  toggleTabularViewMode(): void {
    this.tabularViewMode = this.tabularViewMode === 'tabs' ? 'list' : 'tabs';
    this.cdr.markForCheck();
  }

  isFormValid(): boolean {
    return !!(this.form && this.form.valid);
  }

  onSubmit(): void {
    if (!this.form) return;

    if (this.form.invalid) {
      this.builder.markAllAsTouched(this.form);
      this.cdr.markForCheck();
      return;
    }

    const payload = this.builder.toPayload(this.form, this.fieldGroups, {
      isAddMode: this.isAddMode,
      isEditMode: this.isEditMode,
      initialValue: this.initialValue
    });
    this.formSubmit.emit(payload);
  }

  onSaveAndStay(): void {
    if (!this.form) return;

    if (this.form.invalid) {
      this.builder.markAllAsTouched(this.form);
      this.cdr.markForCheck();
      return;
    }

    const payload = this.builder.toPayload(this.form, this.fieldGroups, {
      isAddMode: this.isAddMode,
      isEditMode: this.isEditMode,
      initialValue: this.initialValue
    });
    this.formSaveAndStay.emit(payload);
  }

  onCancel(): void {
    this.formCancel.emit();
  }

  onReset(): void {
    if (!this.form) return;
    this.initForm();
  }

  onSubmitDialogOpen(): void {
    if (!this.form) return;
    if (this.form.invalid) {
      this.builder.markAllAsTouched(this.form);
      this.cdr.markForCheck();
      return;
    }
    this.isSubmitDialogVisible = true;
    this.cdr.markForCheck();
  }

  onSubmitDialogYes(): void {
    this.isSubmitDialogVisible = false;
    const basePayload = this.builder.toPayload(this.form, this.fieldGroups, {
      isAddMode: this.isAddMode,
      isEditMode: this.isEditMode,
      initialValue: this.initialValue
    });

    if (basePayload instanceof FormData) {
      const rawData = basePayload.get('data');
      if (typeof rawData === 'string') {
        try {
          const parsed = JSON.parse(rawData);
          basePayload.set('data', JSON.stringify({ ...parsed, submit: true }));
        } catch {
          basePayload.append('submit', 'true');
        }
      } else {
        basePayload.append('submit', 'true');
      }
      this.submitConfirmed.emit(basePayload);
    } else {
      this.submitConfirmed.emit({
        ...basePayload,
        submit: true
      });
    }
    this.cdr.markForCheck();
  }

  onSubmitDialogNo(): void {
    this.isSubmitDialogVisible = false;
    this.cdr.markForCheck();
  }

  translateText(key: string, fallback: string): string {
    return this.translation.translate(key, fallback);
  }
}
