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
        if (fieldType === 'tabular' || fieldType === 'file-upload') {
          initialVal = Array.isArray(rawVal) ? [...rawVal] : [];
        } else if (fieldType === 'checkbox') {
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
        } else if (fieldType === 'chips') {
          if (Array.isArray(rawVal)) {
            initialVal = [...rawVal];
          } else if (typeof rawVal === 'string' && rawVal.trim()) {
            initialVal = rawVal.includes(',') ? rawVal.split(',').map(s => s.trim()).filter(Boolean) : [rawVal.trim()];
          } else {
            initialVal = [];
          }
        } else if (fieldType === 'multi-select') {
          initialVal = this.normalizeMultiSelectValue(rawVal, field.options?.optionValue);
        } else {
          initialVal = rawVal;
        }
      } else {
        // Fallback to defaultValue if present
        let def = field.defaultValue !== undefined ? field.defaultValue : field.config?.defaultValue;
        if (fieldType === 'tabular' && def === undefined) {
          def = field.config?.['tabular']?.defaultData;
        }
        if (typeof def === 'function') {
          try {
            def = def();
          } catch {
            def = undefined;
          }
        }

        if (def !== undefined && def !== null) {
          if (fieldType === 'tabular' || fieldType === 'file-upload') {
            initialVal = Array.isArray(def) ? [...def] : [];
          } else if (fieldType === 'checkbox') {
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
          } else if (fieldType === 'chips') {
            initialVal = Array.isArray(def) ? [...def] : (typeof def === 'string' && def.trim() ? [def.trim()] : []);
          } else if (fieldType === 'multi-select') {
            initialVal = this.normalizeMultiSelectValue(def, field.options?.optionValue);
          } else {
            initialVal = def;
          }
        } else {
          if (fieldType === 'tabular' || fieldType === 'file-upload') {
            initialVal = [];
          } else if (fieldType === 'checkbox') {
            initialVal = false;
          } else if (fieldType === 'date' || fieldType === 'dateTime') {
            initialVal = null;
          } else if (fieldType === 'chips') {
            initialVal = [];
          } else if (fieldType === 'multi-select') {
            initialVal = [];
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

    if (field.config?.type === 'tabular') {
      const minRows = Number(field.config?.['tabular']?.minRows);
      if (Number.isFinite(minRows) && minRows > 0) {
        validators.push(control => {
          const rowCount = Array.isArray(control.value) ? control.value.length : 0;
          return rowCount < minRows ? { required: true } : null;
        });
      }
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

        if (type === 'tabular' || type === 'file-upload') {
          control.patchValue(Array.isArray(val) ? [...val] : [], { emitEvent: false });
        } else if (type === 'checkbox') {
          control.patchValue(val !== undefined && val !== null ? Boolean(val) : false, { emitEvent: false });
        } else if (type === 'chips') {
          if (Array.isArray(val)) {
            control.patchValue([...val], { emitEvent: false });
          } else if (typeof val === 'string' && val.trim()) {
            control.patchValue(val.includes(',') ? val.split(',').map(s => s.trim()).filter(Boolean) : [val.trim()], { emitEvent: false });
          } else {
            control.patchValue([], { emitEvent: false });
          }
        } else if (type === 'multi-select') {
          control.patchValue(this.normalizeMultiSelectValue(val, field?.options?.optionValue), { emitEvent: false });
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

  private normalizeMultiSelectValue(value: any, optionValue: string = 'id'): any[] {
    const values = Array.isArray(value)
      ? value
      : value === null || value === undefined || value === ''
        ? []
        : [value];
    const path = optionValue || 'id';
    return values.map(item => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
      return path.split('.').reduce((current, key) => current == null ? undefined : current[key], item) ?? item;
    });
  }

  /**
   * Marks all controls in a FormGroup as touched and dirty to trigger validation errors.
   * Suppresses valueChanges/statusChanges emission during validity refresh so unchanged
   * parent controls do not trigger dependent child watchers.
   */
  markAllAsTouched(form: FormGroup): void {
    if (!form) return;
    form.markAllAsTouched();
    Object.values(form.controls).forEach(control => {
      control.markAsDirty();
      control.updateValueAndValidity({ onlySelf: true, emitEvent: false });
    });
    form.updateValueAndValidity({ onlySelf: true, emitEvent: false });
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

  /**
   * Evaluates conditional visibility (showWhen) rule against current form values.
   * Simple and direct field-to-value matching without compound overhead.
   */
  evaluateShowWhen(
    condition: any,
    formValue: Record<string, any>,
    optionsResolver?: (fieldName: string) => {
      options?: any[];
      selectedOption?: any;
      optionLabelKey?: string;
      optionValueKey?: string;
    } | null
  ): boolean {
    if (!condition || typeof condition !== 'object') {
      return true;
    }

    if (!condition.field || typeof condition.field !== 'string') {
      return true;
    }

    if (!formValue || typeof formValue !== 'object') {
      return true;
    }

    const fieldValue = formValue[condition.field];
    const expectedValue = condition.value;

    // 1. Boolean matching (e.g. isFixedAsset: true, autoCodeGenerated: false)
    if (typeof expectedValue === 'boolean') {
      return Boolean(fieldValue) === expectedValue;
    }

    // 2. If watched field has no value (null, undefined, '')
    if (fieldValue === undefined || fieldValue === null || fieldValue === '') {
      return false;
    }

    // 3. Handle matchByLabel (for dropdowns where form control has ID, but condition specifies label like 'Goods')
    if (condition.matchByLabel && optionsResolver) {
      const info = optionsResolver(condition.field);
      if (info) {
        // A. From selected option object (when user clicked or preloaded in edit mode)
        if (info.selectedOption && typeof info.selectedOption === 'object') {
          const valKey = info.optionValueKey || 'id';
          const optVal = info.selectedOption[valKey] ?? info.selectedOption['id'] ?? info.selectedOption['value'];
          // Only trust info.selectedOption if it matches current fieldValue, or if optVal is omitted (e.g. relation include with codeValue only)
          const isMatchingOption = optVal === undefined || optVal === null || String(optVal) === String(fieldValue);
          if (isMatchingOption) {
            const labelKey = info.optionLabelKey || 'label';
            const selectedLabel = info.selectedOption[labelKey] ??
              info.selectedOption['nameCode'] ??
              info.selectedOption['codeValue'] ??
              info.selectedOption['name'] ??
              info.selectedOption['label'];

            if (selectedLabel !== undefined && selectedLabel !== null) {
              return Array.isArray(expectedValue)
                ? expectedValue.some(ev => String(ev).trim().toLowerCase() === String(selectedLabel).trim().toLowerCase())
                : String(selectedLabel).trim().toLowerCase() === String(expectedValue).trim().toLowerCase();
            }
          }
        }

        // B. From static options array if available
        if (Array.isArray(info.options) && info.options.length > 0) {
          const labelKey = info.optionLabelKey || 'label';
          const valKey = info.optionValueKey || 'value';
          const labelMatches = (lbl: any) => {
            if (lbl === undefined || lbl === null) return false;
            const strLbl = String(lbl).trim().toLowerCase();
            return Array.isArray(expectedValue)
              ? expectedValue.some(ev => String(ev).trim().toLowerCase() === strLbl)
              : String(expectedValue).trim().toLowerCase() === strLbl;
          };

          const matched = info.options.filter(opt => {
            const lbl = opt[labelKey] ?? opt['nameCode'] ?? opt['codeValue'] ?? opt['label'];
            return labelMatches(lbl);
          });
          if (matched.length > 0) {
            const matchedValues = matched.map(opt => opt[valKey] ?? opt['id'] ?? opt['value']);
            return matchedValues.some(mv => String(mv).trim().toLowerCase() === String(fieldValue).trim().toLowerCase());
          }
        }
      }
    }

    // 4. Array matching (e.g. value: ['A', 'B'])
    if (Array.isArray(expectedValue)) {
      return expectedValue.some(ev => String(ev).trim().toLowerCase() === String(fieldValue).trim().toLowerCase());
    }

    // 5. String / Number comparison (case-insensitive & trimmed)
    return String(fieldValue).trim().toLowerCase() === String(expectedValue).trim().toLowerCase();
  }

  toPayload(
    form: FormGroup,
    groupsOrFields: (DynamicFieldGroup | DynamicField)[],
    options?: {
      isAddMode?: boolean;
      isEditMode?: boolean;
      initialValue?: Record<string, any>;
    }
  ): Record<string, any> | FormData {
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

      // 1. Nested table: normalize each configured column to its field type.
      if (fieldType === 'tabular') {
        const columns = Array.isArray(field.config?.['tabular']?.columns)
          ? field.config['tabular'].columns
          : [];
        payload[field.name] = (Array.isArray(value) ? value : []).map(row => {
          const normalizedRow: Record<string, any> = {};
          for (const column of columns) {
            if (!column?.name) continue;
            const columnType = column.config?.type || column.type;
            const columnValue = row?.[column.name];

            if (columnType === 'checkbox') {
              normalizedRow[column.name] = columnValue === true;
            } else if (columnType === 'number') {
              normalizedRow[column.name] = columnValue === '' || columnValue === null || columnValue === undefined
                ? null
                : (Number.isNaN(Number(columnValue)) ? null : Number(columnValue));
            } else if (columnType === 'date' || columnType === 'dateTime') {
              if (!columnValue) {
                normalizedRow[column.name] = null;
              } else {
                const date = columnValue instanceof Date ? columnValue : new Date(String(columnValue));
                normalizedRow[column.name] = Number.isNaN(date.getTime()) ? columnValue : date.toISOString();
              }
            } else if (columnType === 'multi-select' || columnType === 'chips') {
              normalizedRow[column.name] = Array.isArray(columnValue) ? [...columnValue] : [];
            } else if (typeof columnValue === 'string') {
              const trimmed = columnValue.trim();
              normalizedRow[column.name] = trimmed === '' ? null : trimmed;
            } else {
              normalizedRow[column.name] = columnValue === undefined ? null : columnValue;
            }
          }
          return normalizedRow;
        });
      }
      // 2. Checkbox: strictly boolean
      else if (fieldType === 'checkbox') {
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
      // 4. Chips: array of cleaned strings
      else if (fieldType === 'chips') {
        if (Array.isArray(value)) {
          const cleaned = value
            .map(v => typeof v === 'string' ? v.trim() : String(v).trim())
            .filter(v => v.length > 0);
          payload[field.name] = cleaned;
        } else if (typeof value === 'string' && value.trim()) {
          payload[field.name] = value.includes(',')
            ? value.split(',').map(s => s.trim()).filter(Boolean)
            : [value.trim()];
        } else {
          payload[field.name] = [];
        }
      }
      // 5. Strings: trimmed (empty string becomes null)
      else if (typeof value === 'string') {
        const trimmed = value.trim();
        payload[field.name] = trimmed === '' ? null : trimmed;
      }
      // 6. Default: preserve as is (empty string or undefined becomes null)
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

    const fileUploadFields = flatFields.filter(field => field.config?.type === 'file-upload');
    if (fileUploadFields.length > 0) {
      const formData = new FormData();
      const payloadForJson = { ...payload };

      for (const field of fileUploadFields) {
        const docs = rawValues[field.name];
        delete payloadForJson[field.name];

        if (Array.isArray(docs)) {
          for (const doc of docs) {
            const originalFile = doc?.originalFile instanceof File ? doc.originalFile : null;
            if (!originalFile) continue;

            const uniqueId = doc.id;
            const fileName = originalFile.name ? `${uniqueId}_${originalFile.name}` : originalFile.name;
            formData.append('files', originalFile, fileName);

            const meta: Record<string, any> = {
              uniqueId,
              id: doc.id || null,
              name: doc.name || originalFile.name,
              size: originalFile.size,
              type: originalFile.type,
              lastModified: originalFile.lastModified,
              documentType: doc.documentType || '',
              documentNumber: doc.documentNumber || '',
              description: doc.description || '',
              objectUrl: doc.objectURL,
              originalFile: doc.originalFile
            };

            if (doc.attachmentUrl) meta['attachmentUrl'] = doc.attachmentUrl;
            if (doc.signedUrl) meta['signedUrl'] = doc.signedUrl;

            formData.append('filesMeta', JSON.stringify(meta));
          }
        }
      }

      formData.append('data', JSON.stringify(payloadForJson));
      return formData;
    }

    return payload;
  }
}
