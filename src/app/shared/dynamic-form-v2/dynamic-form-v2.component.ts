import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges, inject } from '@angular/core';
import { FormBuilder, FormGroup, FormControl, Validators, ValidatorFn } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { ButtonModule } from 'primeng/button';
import { FormErrorPipe } from '../form-error.pipe';

@Component({
  selector: 'app-dynamic-form-v2',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    InputTextarea,
    ButtonModule,
    FormErrorPipe
  ],
  templateUrl: './dynamic-form-v2.component.html',
  styleUrls: ['./dynamic-form-v2.component.scss']
})
export class DynamicFormV2Component implements OnInit, OnChanges {
  @Input() fields: any[] = [];
  @Input() initialValue: any = {};
  @Input() master: string = '';
  @Input() isAddMode: boolean = false;
  @Input() isEditMode: boolean = false;
  @Input() isViewMode: boolean = false;
  @Input() viewOnly: boolean = false;
  @Input() submitLabel: string = 'Save';
  @Input() showCancel: boolean = true;
  @Input() cancelLabel: string = 'Cancel';

  @Output() formSubmit = new EventEmitter<any>();
  @Output() formCancel = new EventEmitter<any>();

  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);

  form!: FormGroup;

  ngOnInit(): void {
    this.buildForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['fields'] || changes['initialValue']) && this.form) {
      this.buildForm();
    }
  }

  // ---- Form building — pure structure, no side effects, no API calls ----
  private buildForm(): void {
    const group: { [key: string]: FormControl } = {};

    if (!this.fields || !Array.isArray(this.fields)) return;

    const fieldsToProcess = this.flattenFields(this.fields);

    for (const field of fieldsToProcess) {
      if (!field?.name) continue;

      const value = this.initialValue?.[field.name] ?? field.defaultValue ?? '';
      const control = new FormControl(
        { value, disabled: !this.isFieldEditable(field) },
        this.buildValidators(field)
      );
      group[field.name] = control;
    }

    this.form = this.fb.group(group);
    this.cdr.markForCheck();
  }

  private flattenFields(fields: any[]): any[] {
    if (!fields || !Array.isArray(fields)) return [];
    // Grouped structure: [{ group, fields: [...] }]
    if (fields[0]?.group) {
      return fields.reduce((acc: any[], g: any) => {
        if (g?.fields && Array.isArray(g.fields)) {
          return acc.concat(g.fields);
        }
        return acc;
      }, []);
    }
    // Flat structure
    return fields;
  }

  // ---- Mode-aware editability (Option A pattern, agreed earlier) ----
  isFieldEditable(field: any): boolean {
    if (this.viewOnly || this.isViewMode) return false;
    if (field?.config?.editable === false) return false;
    return true;
  }

  // ---- Validators ----
  private buildValidators(field: any): ValidatorFn[] {
    const validators: ValidatorFn[] = [];
    const validations = field?.config?.validations;
    if (!validations) return validators;

    if (validations.required) validators.push(Validators.required);
    if (validations.pattern) validators.push(Validators.pattern(new RegExp(validations.pattern)));
    if (validations.minlength) validators.push(Validators.minLength(validations.minlength));
    if (validations.maxlength) validators.push(Validators.maxLength(validations.maxlength));
    if (validations.min !== undefined) validators.push(Validators.min(validations.min));
    if (validations.max !== undefined) validators.push(Validators.max(validations.max));
    if (validations.email) validators.push(Validators.email);

    return validators;
  }

  // ---- Group visibility (basic — hideInAddMode/EditMode/ViewMode, extend later) ----
  isGroupVisible(group: any): boolean {
    if (!group) return true;
    if (group?.hideInAddMode && this.isAddMode) return false;
    if (group?.hideInEditMode && this.isEditMode) return false;
    if (group?.hideInViewMode && this.isViewMode) return false;
    return true;
  }

  translateGroupLabel(group: any): string {
    return group?.group || '';
  }

  translateFieldLabel(field: any): string {
    return field?.label || '';
  }

  translateFieldPlaceholder(field: any): string {
    return field?.placeholder || '';
  }

  isRequired(field: any): boolean {
    return field?.config?.validations?.required === true;
  }

  getFormControl(fieldName: string): FormControl | null {
    return this.form?.get(fieldName) as FormControl;
  }

  // ---- Generic blur dispatcher (replaces hardcoded field-name checks) ----
  onFieldBlur(field: any): void {
    if (field?.config?.onBlurAction) {
      // Future master-behaviors will hook in here — no hardcoded field-name checks
    }
  }

  onSubmit(): void {
    if (!this.form || this.form.invalid) {
      this.form?.markAllAsTouched();
      return;
    }
    this.formSubmit.emit(this.form.getRawValue());
  }

  onCancel(): void {
    this.formCancel.emit();
  }
}