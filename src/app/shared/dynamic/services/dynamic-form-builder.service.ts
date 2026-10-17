import { Injectable } from '@angular/core';
import { FormBuilder, FormGroup, FormControl, Validators, ValidatorFn } from '@angular/forms';
import { DynamicField, DynamicFieldGroup, FieldValidations } from '../models/dynamic-form.model';

@Injectable({
  providedIn: 'root'
})
export class DynamicFormBuilderService {
  constructor(private fb: FormBuilder) { }

  flattenFields(groupsOrFields: (DynamicFieldGroup | DynamicField)[]): DynamicField[] {
    if (!Array.isArray(groupsOrFields)) return [];

    const result: DynamicField[] = [];
    for (const item of groupsOrFields) {
      if ('fields' in item && Array.isArray((item as DynamicFieldGroup).fields)) {
        result.push(...(item as DynamicFieldGroup).fields);
      } else if ('name' in item) {
        result.push(item as DynamicField);
      }
    }
    return result;
  }

  buildForm(
    groupsOrFields: (DynamicFieldGroup | DynamicField)[],
    initialValue: Record<string, any> = {},
    options: { isEditMode?: boolean; viewOnly?: boolean } = {}
  ): FormGroup {
    const flatFields = this.flattenFields(groupsOrFields);
    const groupConfig: Record<string, FormControl> = {};

    for (const field of flatFields) {
      if (!field.name) continue;

      const validators = this.buildValidators(field);
      const isFieldDisabled = options.viewOnly || field.config?.editable === false ||
        (options.isEditMode && field.config?.editableInEdit === false);

      const rawVal = initialValue[field.name];
      const fieldType = field.config?.type;

      let initialVal: any;

      if (rawVal !== undefined && rawVal !== null) {
        if (fieldType === 'checkbox') {
          initialVal = Boolean(rawVal);
        } else if (fieldType === 'date' || fieldType === 'dateTime') {
          if (rawVal instanceof Date) {
            initialVal = rawVal;
          } else if (rawVal !== '') {
            const d = new Date(rawVal);
            initialVal = !isNaN(d.getTime()) ? d : null;
          } else {
            initialVal = null;
          }
        } else {
          initialVal = rawVal;
        }
      } else {
        // Fallback to defaultValue if present
        let def = field.defaultValue !== undefined ? field.defaultValue : field.config?.defaultValue;
        if (typeof def === 'function') {
          try {
            def = def();
          } catch {
            def = undefined;
          }
        }

        if (def !== undefined && def !== null) {
          if (fieldType === 'checkbox') {
            initialVal = Boolean(def);
          } else if (fieldType === 'date' || fieldType === 'dateTime') {
            if (def instanceof Date) {
              initialVal = def;
            } else if (def !== '') {
              const d = new Date(def);
              initialVal = !isNaN(d.getTime()) ? d : null;
            } else {
              initialVal = null;
            }
          } else {
            initialVal = def;
          }
        } else {
          if (fieldType === 'checkbox') {
            initialVal = false;
          } else if (fieldType === 'date' || fieldType === 'dateTime') {
            initialVal = null;
          } else {
            initialVal = '';
          }
        }
      }

      groupConfig[field.name] = new FormControl(
        { value: initialVal, disabled: isFieldDisabled },
        validators
      );
    }

    return this.fb.group(groupConfig);
  }

  buildValidators(field: DynamicField): ValidatorFn[] {
    const validators: ValidatorFn[] = [];
    const valConfig: FieldValidations = field.config?.validations || field['validations'] || {};

    if (this.isFieldRequired(field)) {
      validators.push(Validators.required);
    }

    if (valConfig.pattern) {
      validators.push(Validators.pattern(valConfig.pattern));
    }

    if (valConfig.min != null) {
      validators.push(Validators.min(valConfig.min));
    }

    if (valConfig.max != null) {
      validators.push(Validators.max(valConfig.max));
    }

    if (valConfig.minLength != null) {
      validators.push(Validators.minLength(valConfig.minLength));
    }

    if (valConfig.maxLength != null) {
      validators.push(Validators.maxLength(valConfig.maxLength));
    }

    if (valConfig.email || field.config?.type === 'email') {
      validators.push(Validators.email);
    }

    return validators;
  }

  /**
   * Safely patches values into form controls without clearing missing controls.
   */
  patchFormValues(
    form: FormGroup,
    values: Record<string, any>,
    groupsOrFields?: (DynamicFieldGroup | DynamicField)[]
  ): void {
    if (!form || !values || typeof values !== 'object') return;

    const fieldMap = new Map<string, DynamicField>();
    if (groupsOrFields) {
      for (const f of this.flattenFields(groupsOrFields)) {
        if (f.name) fieldMap.set(f.name, f);
      }
    }

    Object.keys(values).forEach(key => {
      const control = form.get(key);
      if (control) {
        const val = values[key];
        const field = fieldMap.get(key);
        const type = field?.config?.type;

        if (type === 'checkbox') {
          control.patchValue(val !== undefined && val !== null ? Boolean(val) : false, { emitEvent: false });
        } else if (type === 'date' || type === 'dateTime') {
          if (val instanceof Date) {
            control.patchValue(val, { emitEvent: false });
          } else if (val) {
            const d = new Date(val);
            control.patchValue(!isNaN(d.getTime()) ? d : null, { emitEvent: false });
          } else {
            control.patchValue(null, { emitEvent: false });
          }
        } else {
          control.patchValue(val, { emitEvent: false });
        }
      }
    });
  }

  /**
   * Marks all controls in a FormGroup as touched and dirty to trigger validation errors.
   */
  markAllAsTouched(form: FormGroup): void {
    if (!form) return;
    form.markAllAsTouched();
    Object.values(form.controls).forEach(control => {
      control.markAsDirty();
      control.updateValueAndValidity({ emitEvent: true });
    });
  }

  /**
   * Returns true if field has required validator configured.
   */
  isFieldRequired(field: DynamicField): boolean {
    if (field.config?.type === 'checkbox') return false;
    const valConfig = field.config?.validations || field['validations'];
    const req = valConfig?.required ?? field['required'] ?? field.config?.['required'];
    return req === true || req === 'true';
  }

  toPayload(
    form: FormGroup,
    groupsOrFields: (DynamicFieldGroup | DynamicField)[],
    options?: {
      isAddMode?: boolean;
      isEditMode?: boolean;
      initialValue?: Record<string, any>;
    }
  ): Record<string, any> {
    if (!form) return {};
    const rawValues = form.getRawValue();
    const flatFields = this.flattenFields(groupsOrFields);
    let payload: Record<string, any> = {};

    const isEdit = options?.isEditMode ?? (options?.isAddMode !== undefined ? !options.isAddMode : Boolean(options?.initialValue?.['id'] || rawValues['id']));
    const isAdd = !isEdit;

    for (const field of flatFields) {
      if (!field.name) continue;
      const value = rawValues[field.name];
      const fieldType = field.config?.type;

      // 1. Checkbox: strictly boolean
      if (fieldType === 'checkbox') {
        payload[field.name] = value === true;
      }
      // 2. Number type: convert to number or null
      else if (fieldType === 'number') {
        if (value !== null && value !== undefined && value !== '') {
          const num = Number(value);
          payload[field.name] = isNaN(num) ? null : num;
        } else {
          payload[field.name] = null;
        }
      }
      // 3. Date / DateTime: ISO string
      else if (fieldType === 'date' || fieldType === 'dateTime') {
        if (value) {
          const d = value instanceof Date ? value : new Date(String(value));
          payload[field.name] = !isNaN(d.getTime()) ? d.toISOString() : value;
        } else {
          payload[field.name] = null;
        }
      }
      // 4. Strings: trimmed (empty string becomes null)
      else if (typeof value === 'string') {
        const trimmed = value.trim();
        payload[field.name] = trimmed === '' ? null : trimmed;
      }
      // 5. Default: preserve as is (empty string or undefined becomes null)
      else {
        payload[field.name] = (value === '' || value === undefined) ? null : value;
      }
    }

    // In Add Mode: remove/omit all empty values (null, undefined, '', empty arrays)
    if (isAdd) {
      payload = Object.entries(payload).reduce((acc, [key, value]) => {
        const isEmpty =
          value === null ||
          value === undefined ||
          value === '' ||
          (Array.isArray(value) && value.length === 0);

        if (!isEmpty) {
          acc[key] = value;
        }
        return acc;
      }, {} as Record<string, any>);
    } else {
      // In Edit Mode: preserve original record ID if not already present
      if (options?.initialValue?.['id'] && payload['id'] === undefined) {
        payload['id'] = options.initialValue['id'];
      }
    }

    return payload;
  }
}
