import { Injectable, isDevMode } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { Subscription } from 'rxjs';
import { AutoComputeConfig, DynamicField, DynamicFieldGroup, FieldValidations } from '../models/dynamic-form.model';

@Injectable({
  providedIn: 'root'
})
export class DynamicFormBuilderService {
  constructor(private fb: FormBuilder) { }

  // ---------------------------------------------------------------------------
  // Field helpers
  // ---------------------------------------------------------------------------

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

  // ---------------------------------------------------------------------------
  // Value normalization (single source of truth for buildForm / patchFormValues)
  // ---------------------------------------------------------------------------

  private static readonly NORMALIZED_TYPES = new Set([
    'tabular', 'file-upload', 'checkbox', 'date', 'dateTime', 'chips', 'multi-select'
  ]);

  private isNormalizedType(type: string | undefined): boolean {
    return !!type && DynamicFormBuilderService.NORMALIZED_TYPES.has(type);
  }

  private isEmptyValue(value: any): boolean {
    return value === null ||
      value === undefined ||
      value === '' ||
      (Array.isArray(value) && value.length === 0);
  }

  private toDate(value: any): Date | null {
    if (value instanceof Date) return value;
    if (value === null || value === undefined || value === '') return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  private toChipsArray(value: any): string[] {
    if (Array.isArray(value)) return [...value];
    if (typeof value === 'string' && value.trim()) {
      return value.includes(',')
        ? value.split(',').map(s => s.trim()).filter(Boolean)
        : [value.trim()];
    }
    return [];
  }

  /** Empty/initial value for a field type when nothing is provided. */
  private emptyValueFor(type: string | undefined): any {
    switch (type) {
      case 'tabular':
      case 'file-upload':
      case 'chips':
      case 'multi-select':
        return [];
      case 'checkbox':
        return false;
      case 'date':
      case 'dateTime':
        return null;
      default:
        return '';
    }
  }

  /** Normalizes a raw value (from initial data, default, or patch) to what the control should hold. */
  private normalizeValue(field: DynamicField | undefined, raw: any): any {
    const type = field?.config?.type;

    if (raw === undefined || raw === null) {
      return this.emptyValueFor(type);
    }

    switch (type) {
      case 'tabular':
      case 'file-upload':
        return Array.isArray(raw) ? [...raw] : [];
      case 'checkbox':
        return Boolean(raw);
      case 'date':
      case 'dateTime':
        return this.toDate(raw);
      case 'chips':
        return this.toChipsArray(raw);
      case 'multi-select':
        return this.normalizeMultiSelectValue(raw, field?.options?.optionValue);
      default:
        return raw;
    }
  }

  getByPath(value: any, path: string): any {
    if (!value || !path) return undefined;
    return path.split('.').reduce((current, key) => (current == null ? undefined : current[key]), value);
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
      return this.getByPath(item, path) ?? item;
    });
  }

  /**
   * Populates fields/columns linked to `sourceField` via `linkKey`/`linkedTo`/`linkedField`.
   */
  populateLinkedFields(
    form: FormGroup | null | undefined,
    groupsOrFields: (DynamicFieldGroup | DynamicField)[],
    sourceField: DynamicField | undefined,
    selectedOption: any,
    isTargetHidden?: (field: DynamicField) => boolean
  ): void {
    if (!form || !sourceField?.linkKey) return;

    for (const targetField of this.flattenFields(groupsOrFields)) {
      if (targetField.linkedTo !== sourceField.linkKey || !targetField.linkedField) continue;

      const control = form.get(targetField.name);
      if (!control) continue;

      if (isTargetHidden?.(targetField)) {
        control.setValue(null, { emitEvent: false });
        if (control.enabled) control.disable({ emitEvent: false });
        continue;
      }

      let value: any = null;
      if (selectedOption) {
        value = this.getByPath(selectedOption, targetField.linkedField);
        if ((targetField.config?.type === 'date' || targetField.config?.type === 'dateTime') && value) {
          const date = value instanceof Date ? value : new Date(value);
          if (!Number.isNaN(date.getTime())) value = date;
        }
      }

      if (value !== undefined) {
        control.setValue(value, { emitEvent: false });
      }
    }
  }

  /**
   * Clears all fields/columns linked to `sourceField` via `linkKey`/`linkedTo`.
   */
  clearLinkedFields(
    form: FormGroup | null | undefined,
    groupsOrFields: (DynamicFieldGroup | DynamicField)[],
    sourceField: DynamicField | undefined
  ): void {
    if (!form || !sourceField?.linkKey) return;

    for (const targetField of this.flattenFields(groupsOrFields)) {
      if (targetField.linkedTo !== sourceField.linkKey) continue;

      const control = form.get(targetField.name);
      if (control && control.value !== null) {
        control.setValue(null, { emitEvent: false });
      }
    }
  }

  private resolveDefaultValue(field: DynamicField): any {
    const fieldType = field.config?.type;
    let def = field.defaultValue !== undefined ? field.defaultValue : field.config?.defaultValue;
    if (fieldType === 'tabular' && def === undefined) {
      def = field.config?.['tabular']?.defaultData;
    }
    if (typeof def === 'function') {
      try {
        def = def();
      } catch (err) {
        this.warn(`defaultValue function threw for field "${field.name}"`, err);
        def = undefined;
      }
    }
    return def;
  }

  private warn(message: string, ...extra: any[]): void {
    if (isDevMode()) {
      console.warn(`[DynamicFormBuilder] ${message}`, ...extra);
    }
  }

  // ---------------------------------------------------------------------------
  // Form building
  // ---------------------------------------------------------------------------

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

      const rawVal = initialValue?.[field.name];
      const source = (rawVal !== undefined && rawVal !== null)
        ? rawVal
        : this.resolveDefaultValue(field);
      const initialVal = this.normalizeValue(field, source);

      groupConfig[field.name] = new FormControl(
        { value: initialVal, disabled: isFieldDisabled },
        validators
      );

      if (field.config?.type === 'mobile') {
        const partnerName = this.getMobileCountryPartnerFieldName(field, null, initialValue);
        if (partnerName && !groupConfig[partnerName]) {
          groupConfig[partnerName] = new FormControl(
            { value: initialValue?.[partnerName] ?? null, disabled: isFieldDisabled },
            this.isFieldRequired(field) ? [Validators.required] : []
          );
        }
      }
    }

    return this.fb.group(groupConfig);
  }

  getMobileCountryPartnerFieldName(
    field: DynamicField,
    form?: FormGroup | null,
    initialValue?: Record<string, any>
  ): string {
    const explicitName =
      field?.config?.['countryControlName'] ||
      field?.['countryControlName'] ||
      field?.config?.['countryFieldName'] ||
      field?.['countryFieldName'];
    if (explicitName) return explicitName;

    if (form?.get('countryId') || initialValue?.['countryId'] !== undefined) return 'countryId';
    if (form?.get('countryCode') || initialValue?.['countryCode'] !== undefined) return 'countryCode';
    return `${field?.name || 'mobile'}CountryId`;
  }

  // ---------------------------------------------------------------------------
  // Validators
  // ---------------------------------------------------------------------------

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

    const cantSame = field.cantSame ?? field.config?.['cantSame'];
    if (cantSame) {
      validators.push(this.cantSameValidator(cantSame));
    }

    return validators;
  }

  /**
   * Custom validator ensuring a control's value does not match/overlap any configured `cantSame` field(s)
   * within the same parent FormGroup (works for both main forms and nested table row forms).
   * Values are compared as strings so `1` and `"1"` are treated as equal.
   */
  cantSameValidator(cantSameField: string | string[]): ValidatorFn {
    const fieldsToCompare = Array.isArray(cantSameField) ? cantSameField : [cantSameField];

    return (control: AbstractControl): ValidationErrors | null => {
      const parentForm = control.parent;
      if (!parentForm || fieldsToCompare.length === 0) return null;

      const currentValue = control.value;
      if (this.isEmptyValue(currentValue)) return null;

      const currentValues = Array.isArray(currentValue) ? currentValue : [currentValue];

      for (const targetField of fieldsToCompare) {
        const compareControl = parentForm.get(targetField);
        if (!compareControl) continue;

        const compareValue = compareControl.value;
        if (this.isEmptyValue(compareValue)) continue;

        const compareValues = (Array.isArray(compareValue) ? compareValue : [compareValue]).map(v => String(v));
        const overlappingValues = currentValues.filter(cv => compareValues.includes(String(cv)));
        if (overlappingValues.length > 0) {
          return {
            cantSame: true,
            matchedField: targetField,
            overlappingValues
          };
        }
      }

      return null;
    };
  }

  /**
   * Re-validates `cantSame` for `changedFieldName` and any fields whose `cantSame`
   * references `changedFieldName` after a user selection.
   * Uses `emitEvent: false` so it never triggers reactive loops.
   */
  validateCantSameForField(
    form: FormGroup | null | undefined,
    groupsOrFields: (DynamicFieldGroup | DynamicField)[],
    changedFieldName: string
  ): void {
    if (!form || !changedFieldName) return;

    const flatFields = this.flattenFields(groupsOrFields);
    for (const field of flatFields) {
      const cantSame = field.cantSame ?? field.config?.['cantSame'];
      if (!field.name || !cantSame) continue;

      const targets = Array.isArray(cantSame) ? cantSame : [cantSame];
      if (field.name === changedFieldName || targets.includes(changedFieldName)) {
        form.get(field.name)?.updateValueAndValidity({ onlySelf: true, emitEvent: false });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Patching
  // ---------------------------------------------------------------------------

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
      if (!control) return;

      const val = values[key];
      const field = fieldMap.get(key);
      const type = field?.config?.type;

      const patched = this.isNormalizedType(type)
        ? this.normalizeValue(field, val)
        : val;

      control.patchValue(patched, { emitEvent: false });
    });
  }

  // ---------------------------------------------------------------------------
  // Touch / required helpers
  // ---------------------------------------------------------------------------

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

  // ---------------------------------------------------------------------------
  // showWhen
  // ---------------------------------------------------------------------------

  private toBoolean(value: any): boolean {
    if (typeof value === 'string') {
      const v = value.trim().toLowerCase();
      return v === 'true' || v === '1';
    }
    return Boolean(value);
  }

  /** Reduces object values (whole-object select bindings) to a comparable primitive. */
  private unwrapComparable(value: any): any {
    if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
      return value['id'] ?? value['value'] ?? value['code'] ?? value;
    }
    return value;
  }

  private normStr(value: any): string {
    return String(value).trim().toLowerCase();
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
    if (!condition || typeof condition !== 'object') return true;
    if (!condition.field || typeof condition.field !== 'string') return true;
    if (!formValue || typeof formValue !== 'object') return true;

    const fieldValue = this.unwrapComparable(formValue[condition.field]);
    const expectedValue = condition.value;

    // 1. Boolean matching (e.g. isFixedAsset: true). String booleans ("false") are normalized.
    if (typeof expectedValue === 'boolean') {
      return this.toBoolean(fieldValue) === expectedValue;
    }

    // 2. Watched field has no value
    if (fieldValue === undefined || fieldValue === null || fieldValue === '') {
      return false;
    }

    const expectedList: any[] = Array.isArray(expectedValue) ? expectedValue : [expectedValue];
    const matchesExpected = (candidate: any) =>
      expectedList.some(ev => this.normStr(ev) === this.normStr(candidate));

    // 3. matchByLabel (form control holds an ID, condition specifies a label like 'Goods')
    if (condition.matchByLabel && optionsResolver) {
      const info = optionsResolver(condition.field);
      if (info) {
        let resolved = false;

        // A. From selected option object
        if (info.selectedOption && typeof info.selectedOption === 'object') {
          const valKey = info.optionValueKey || 'id';
          const optVal = info.selectedOption[valKey] ?? info.selectedOption['id'] ?? info.selectedOption['value'];
          // Only trust the selected option if it matches the current value (or carries no id at all)
          const isMatchingOption = optVal === undefined || optVal === null || String(optVal) === String(fieldValue);
          if (isMatchingOption) {
            const labelKey = info.optionLabelKey || 'label';
            const selectedLabel = info.selectedOption[labelKey] ??
              info.selectedOption['nameCode'] ??
              info.selectedOption['codeValue'] ??
              info.selectedOption['name'] ??
              info.selectedOption['label'];

            if (selectedLabel !== undefined && selectedLabel !== null) {
              return matchesExpected(selectedLabel);
            }
          }
        }

        // B. From static options array
        if (Array.isArray(info.options) && info.options.length > 0) {
          const labelKey = info.optionLabelKey || 'label';
          const valKey = info.optionValueKey || 'value';

          const matched = info.options.filter(opt => {
            const lbl = opt[labelKey] ?? opt['nameCode'] ?? opt['codeValue'] ?? opt['label'];
            return lbl !== undefined && lbl !== null && matchesExpected(lbl);
          });
          if (matched.length > 0) {
            resolved = true;
            return matched
              .map(opt => opt[valKey] ?? opt['id'] ?? opt['value'])
              .some(mv => this.normStr(mv) === this.normStr(fieldValue));
          }
        }

        if (!resolved) {
          this.warn(`showWhen matchByLabel could not resolve a label for field "${condition.field}"`);
        }
      }
    }

    // 4 & 5. Array / scalar comparison (case-insensitive & trimmed)
    return matchesExpected(fieldValue);
  }

  // ---------------------------------------------------------------------------
  // Payload
  // ---------------------------------------------------------------------------

  private generateId(): string {
    const c: any = (globalThis as any).crypto;
    if (c?.randomUUID) return c.randomUUID();
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  private dateToIso(value: any): any {
    if (!value) return null;
    const d = value instanceof Date ? value : new Date(String(value));
    return Number.isNaN(d.getTime()) ? value : d.toISOString();
  }

  private trimToNull(value: string): string | null {
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
  }

  private normalizeTableRows(field: DynamicField, value: any): Record<string, any>[] {
    const columns = Array.isArray(field.config?.['tabular']?.columns)
      ? field.config['tabular'].columns
      : [];

    return (Array.isArray(value) ? value : []).map(row => {
      const normalizedRow: Record<string, any> = {};
      for (const column of columns) {
        if (!column?.name) continue;
        const columnType = column.config?.type || column.type;
        const columnValue = row?.[column.name];

        if (columnType === 'checkbox') {
          normalizedRow[column.name] = columnValue === true;
        } else if (columnType === 'number') {
          normalizedRow[column.name] = this.isEmptyValue(columnValue) || Number.isNaN(Number(columnValue))
            ? null
            : Number(columnValue);
        } else if (columnType === 'date' || columnType === 'dateTime') {
          normalizedRow[column.name] = this.dateToIso(columnValue);
        } else if (columnType === 'multi-select' || columnType === 'chips') {
          normalizedRow[column.name] = Array.isArray(columnValue) ? [...columnValue] : [];
        } else if (typeof columnValue === 'string') {
          normalizedRow[column.name] = this.trimToNull(columnValue);
        } else {
          normalizedRow[column.name] = columnValue === undefined ? null : columnValue;
        }
      }
      return normalizedRow;
    });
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

    const isEdit = options?.isEditMode ??
      (options?.isAddMode !== undefined
        ? !options.isAddMode
        : Boolean(options?.initialValue?.['id'] || rawValues['id']));
    const isAdd = !isEdit;

    for (const field of flatFields) {
      if (!field.name) continue;
      const value = rawValues[field.name];
      const fieldType = field.config?.type;

      // 1. Nested table: normalize each configured column to its field type
      if (fieldType === 'tabular') {
        payload[field.name] = this.normalizeTableRows(field, value);
      }
      // 2. Checkbox: strictly boolean
      else if (fieldType === 'checkbox') {
        payload[field.name] = value === true;
      }
      // 3. Number: number or null
      else if (fieldType === 'number') {
        if (!this.isEmptyValue(value)) {
          const num = Number(value);
          payload[field.name] = Number.isNaN(num) ? null : num;
        } else {
          payload[field.name] = null;
        }
      }
      // 4. Date / DateTime: ISO string
      else if (fieldType === 'date' || fieldType === 'dateTime') {
        payload[field.name] = this.dateToIso(value);
      }
      // 5. Chips: array of cleaned strings
      else if (fieldType === 'chips') {
        payload[field.name] = this.toChipsArray(value)
          .map(v => String(v).trim())
          .filter(v => v.length > 0);
      }
      // 6. Strings: trimmed (empty string becomes null)
      else if (typeof value === 'string') {
        payload[field.name] = this.trimToNull(value);
      }
      // 7. Default: preserve as is (empty string or undefined becomes null)
      else {
        payload[field.name] = (value === '' || value === undefined) ? null : value;
      }

      if (fieldType === 'mobile') {
        const partnerKey = this.getMobileCountryPartnerFieldName(field, form, options?.initialValue);
        if (partnerKey && !(partnerKey in payload)) {
          const partnerVal = rawValues[partnerKey];
          payload[partnerKey] = (partnerVal === '' || partnerVal === undefined) ? null : partnerVal;
        }
      }
    }

    if (isAdd) {
      // Add mode: omit all empty values (null, undefined, '', empty arrays)
      payload = Object.entries(payload).reduce((acc, [key, value]) => {
        if (!this.isEmptyValue(value)) {
          acc[key] = value;
        }
        return acc;
      }, {} as Record<string, any>);
    } else if (options?.initialValue?.['id'] && payload['id'] === undefined) {
      // Edit mode: preserve original record ID if not already present
      payload['id'] = options.initialValue['id'];
    }

    const fileUploadFields = flatFields.filter(field => field.config?.type === 'file-upload');
    if (fileUploadFields.length > 0) {
      const formData = new FormData();
      const payloadForJson = { ...payload };

      for (const field of fileUploadFields) {
        const docs = rawValues[field.name];
        delete payloadForJson[field.name];

        if (!Array.isArray(docs)) continue;

        for (const doc of docs) {
          const originalFile = doc?.originalFile instanceof File ? doc.originalFile : null;
          if (!originalFile) continue;

          // Always have a unique id so the file part and its metadata can be correlated server-side
          const uniqueId = doc.id || this.generateId();
          const fileName = originalFile.name ? `${uniqueId}_${originalFile.name}` : String(uniqueId);
          formData.append('files', originalFile, fileName);

          // Only JSON-serializable metadata (File objects and blob URLs are intentionally excluded)
          const meta: Record<string, any> = {
            uniqueId,
            id: doc.id || null,
            name: doc.name || originalFile.name,
            size: originalFile.size,
            type: originalFile.type,
            lastModified: originalFile.lastModified,
            documentType: doc.documentType || '',
            documentNumber: doc.documentNumber || '',
            description: doc.description || ''
          };

          if (doc.attachmentUrl) meta['attachmentUrl'] = doc.attachmentUrl;
          if (doc.signedUrl) meta['signedUrl'] = doc.signedUrl;

          formData.append('filesMeta', JSON.stringify(meta));
        }
      }

      formData.append('data', JSON.stringify(payloadForJson));
      return formData;
    }

    return payload;
  }

  // ---------------------------------------------------------------------------
  // Auto compute
  // ---------------------------------------------------------------------------

  private valuesEqual(a: any, b: any): boolean {
    if (a === b) return true;
    if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      try {
        return JSON.stringify(a) === JSON.stringify(b);
      } catch {
        return false;
      }
    }
    return false;
  }

  /**
   * Evaluates and patches fields configured with `autoCompute` in declaration order.
   * Runs repeated passes (capped) until values stabilize, so chained auto-computes
   * (A+B -> C, C+D -> E) resolve correctly even when a field is declared before its dependency.
   */
  applyAutoCompute(
    form: FormGroup | null | undefined,
    groupsOrFields: (DynamicFieldGroup | DynamicField)[],
    selectedOptions: Record<string, any> = {},
    options: {
      parentForm?: FormGroup | null;
      changedField?: string;
    } = {}
  ): void {
    if (!form) return;

    const flatFields = this.flattenFields(groupsOrFields);
    const autoComputeFields = flatFields.filter(f => !!f.autoCompute);
    if (autoComputeFields.length === 0) return;

    const changedSet = options.changedField ? new Set<string>([options.changedField]) : null;
    const parentRaw = options.parentForm ? options.parentForm.getRawValue() : null;
    let formRaw = form.getRawValue();

    const maxPasses = autoComputeFields.length;

    for (let pass = 0; pass < maxPasses; pass++) {
      let anyChanged = false;

      for (const field of autoComputeFields) {
        const autoCompute = field.autoCompute;
        if (!field.name || !autoCompute) continue;
        if (typeof autoCompute.compute !== 'function' && !autoCompute.operation) continue;

        if (changedSet && Array.isArray(autoCompute.watchFields) && autoCompute.watchFields.length > 0) {
          if (!autoCompute.watchFields.some(dep => changedSet.has(dep))) continue;
        }

        const control = form.get(field.name);
        if (!control) continue;

        if (autoCompute.onlyWhenEmpty && !this.isEmptyValue(control.value)) continue;

        const mergedValues = autoCompute.includeParentForm && parentRaw
          ? { ...parentRaw, ...formRaw }
          : formRaw;

        let computedValue: any;
        try {
          computedValue = this.resolveAutoComputeValue(autoCompute, mergedValues, selectedOptions);
        } catch (err) {
          this.warn(`autoCompute failed for field "${field.name}"`, err);
          continue;
        }

        if (computedValue !== undefined && !this.valuesEqual(control.value, computedValue)) {
          control.setValue(computedValue, { emitEvent: false });
          formRaw = { ...formRaw, [field.name]: computedValue };
          changedSet?.add(field.name);
          anyChanged = true;
        }
      }

      if (!anyChanged) break;
    }
  }

  private resolveAutoComputeValue(
    autoCompute: AutoComputeConfig,
    values: Record<string, any>,
    selectedOptions: Record<string, any>
  ): any {
    if (typeof autoCompute.compute === 'function') {
      return autoCompute.compute(values, selectedOptions);
    }

    const watchFields = Array.isArray(autoCompute.watchFields) ? autoCompute.watchFields : [];
    if (watchFields.length === 0) return undefined;

    if (autoCompute.operation === 'concat') {
      const separator = autoCompute.separator ?? ' ';
      return watchFields
        .map(key => {
          const raw = values[key];
          if (raw === null || raw === undefined) return '';
          const str = String(raw);
          return separator === '' ? str : str.trim();
        })
        .filter(Boolean)
        .join(separator);
    }

    // Numeric operations: 'add' | 'sub' | 'mul' | 'div'
    const rawValues = watchFields.map(key => values[key]);
    const hasAnyValue = rawValues.some(v => v !== null && v !== undefined && v !== '');
    if (!hasAnyValue) return null;

    const numbers = rawValues.map(v => {
      if (v === null || v === undefined || v === '') return 0;
      const num = Number(v);
      return Number.isFinite(num) ? num : NaN;
    });

    if (numbers.some(n => Number.isNaN(n))) return null;

    let result: number;
    switch (autoCompute.operation) {
      case 'add':
        result = numbers.reduce((sum, n) => sum + n, 0);
        break;
      case 'sub':
        result = numbers.slice(1).reduce((acc, n) => acc - n, numbers[0]);
        break;
      case 'mul':
        result = numbers.reduce((prod, n) => prod * n, 1);
        break;
      case 'div':
        result = numbers[0];
        for (let i = 1; i < numbers.length; i++) {
          if (numbers[i] === 0) return null;
          result /= numbers[i];
        }
        break;
      default:
        return undefined;
    }

    if (!Number.isFinite(result)) return null;
    if (typeof autoCompute.precision === 'number' && autoCompute.precision >= 0) {
      return Number(result.toFixed(autoCompute.precision));
    }
    return result;
  }

  /**
   * Subscribes to `watchFields` for all `autoCompute` fields in a form (simple or nested)
   * and returns a Subscription for lifecycle cleanup.
   */
  setupAutoComputeWatchers(
    form: FormGroup | null | undefined,
    groupsOrFields: (DynamicFieldGroup | DynamicField)[],
    getSelectedOptions: () => Record<string, any>,
    options: {
      parentForm?: FormGroup | null;
      onAutoCompute?: () => void;
      runInitial?: boolean;
    } = {}
  ): Subscription {
    const subscription = new Subscription();
    if (!form) return subscription;

    const flatFields = this.flattenFields(groupsOrFields);
    const autoComputeFields = flatFields.filter(f => !!f.autoCompute);
    if (autoComputeFields.length === 0) return subscription;

    const watchedFormFields = new Set<string>();
    const watchedParentFields = new Set<string>();

    for (const field of autoComputeFields) {
      const autoCompute = field.autoCompute;
      if (!autoCompute || !Array.isArray(autoCompute.watchFields)) continue;

      for (const watchName of autoCompute.watchFields) {
        if (!watchName) continue;

        const inForm = !!form.get(watchName);
        const inParent = !!(autoCompute.includeParentForm && options.parentForm?.get(watchName));

        if (inForm) watchedFormFields.add(watchName);
        if (inParent) watchedParentFields.add(watchName);

        if (!inForm && !inParent) {
          this.warn(`autoCompute on "${field.name}" watches unknown field "${watchName}"`);
        }
      }
    }

    const trigger = (changedField?: string) => {
      this.applyAutoCompute(form, flatFields, getSelectedOptions(), {
        parentForm: options.parentForm,
        changedField
      });
      options.onAutoCompute?.();
    };

    for (const fieldName of watchedFormFields) {
      const ctrl = form.get(fieldName);
      if (ctrl) {
        subscription.add(ctrl.valueChanges.subscribe(() => trigger(fieldName)));
      }
    }

    for (const parentFieldName of watchedParentFields) {
      const ctrl = options.parentForm?.get(parentFieldName);
      if (ctrl) {
        subscription.add(ctrl.valueChanges.subscribe(() => trigger(parentFieldName)));
      }
    }

    if (options.runInitial) {
      trigger();
    }

    return subscription;
  }
}