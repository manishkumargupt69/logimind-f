import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { TranslationService } from '@/core/i18n/translation.service';
import { DynamicField, FieldConfig } from '../../models/dynamic-form.model';
import { DynamicFormBuilderService } from '../../services/dynamic-form-builder.service';
import { DynamicCheckboxComponent } from '../dynamic-checkbox/dynamic-checkbox.component';
import { DynamicChipsComponent } from '../dynamic-chips/dynamic-chips.component';
import { DynamicDateComponent } from '../dynamic-date/dynamic-date.component';
import { DynamicFieldWrapperComponent } from '../dynamic-field-wrapper/dynamic-field-wrapper.component';
import { DynamicMultiSelectComponent } from '../dynamic-multi-select/dynamic-multi-select.component';
import { DynamicSelectComponent } from '../dynamic-select/dynamic-select.component';
import { DynamicTextComponent } from '../dynamic-text/dynamic-text.component';
import { DynamicTextareaComponent } from '../dynamic-textarea/dynamic-textarea.component';

@Component({
  selector: 'app-dynamic-nested-table',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    DialogModule,
    TableModule,
    TooltipModule,
    DynamicFieldWrapperComponent,
    DynamicTextComponent,
    DynamicTextareaComponent,
    DynamicCheckboxComponent,
    DynamicDateComponent,
    DynamicSelectComponent,
    DynamicMultiSelectComponent,
    DynamicChipsComponent
  ],
  templateUrl: './dynamic-nested-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DynamicNestedTableComponent implements OnChanges, OnDestroy {
  @Input() field!: DynamicField;
  @Input() form!: FormGroup;
  @Input() viewOnly = false;

  columnFields: DynamicField[] = [];
  rowForm: FormGroup | null = null;
  rowFormInitialValue: Record<string, any> = {};
  rowFormSelectedOptions: Record<string, any> = {};
  editingIndex = -1;
  isFormVisible = false;
  isDeleteDialogVisible = false;
  pendingDeleteRow: Record<string, any> | null = null;
  private rowAutoComputeSub?: Subscription;

  private readonly builder = inject(DynamicFormBuilderService);
  private readonly translation = inject(TranslationService);
  private readonly cdr = inject(ChangeDetectorRef);

  ngOnDestroy(): void {
    this.clearRowAutoCompute();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['field']) {
      this.clearRowAutoCompute();
      this.columnFields = this.getConfiguredColumns().map(column => ({
        ...column,
        config: {
          ...(column.config || {}),
          type: column.config?.type || column.type
        } as FieldConfig
      }));
      this.rowForm = null;
      this.rowFormInitialValue = {};
      this.rowFormSelectedOptions = {};
      this.editingIndex = -1;
      this.isFormVisible = false;
    }
  }

  get rows(): Record<string, any>[] {
    const value = this.form?.get(this.field?.name)?.value;
    return Array.isArray(value) ? value : [];
  }

  get canAdd(): boolean {
    const settings = this.field?.config?.['tabular'] || {};
    const maxRows = Number(settings.maxRows);
    return !this.isReadonly && settings.allowAdd !== false && (!maxRows || this.rows.length < maxRows);
  }

  get canEdit(): boolean {
    return !this.isReadonly && this.field?.config?.['tabular']?.allowEdit !== false;
  }

  get canDelete(): boolean {
    return !this.isReadonly && this.field?.config?.['tabular']?.allowDelete !== false;
  }

  get hasRowActions(): boolean {
    return !this.isReadonly &&
      ((this.canEdit && !this.field?.config?.['hideEditButton']) ||
        (this.canDelete && !this.field?.config?.['hideDeleteButton']));
  }

  canEditRow(row: Record<string, any>): boolean {
    return this.canEdit && !this.field?.config?.['hideEditButton'] && !row?.['sentToVendor'];
  }

  canDeleteRow(row: Record<string, any>): boolean {
    return this.canDelete && !this.field?.config?.['hideDeleteButton'] && !row?.['sentToVendor'];
  }

  get isReadonly(): boolean {
    return this.viewOnly || this.field?.config?.editable === false ||
      this.field?.readonly === true || this.field?.disabled === true;
  }

  get columns(): DynamicField[] {
    return this.columnFields.filter(column => this.isColumnVisible(column));
  }

  isColumnVisible(column: DynamicField): boolean {
    let isVisible = true;
    if (column.hidden === true || column.hide === true) {
      isVisible = false;
    } else if (column.showWhen && this.form) {
      isVisible = this.builder.evaluateShowWhen(
        column.showWhen,
        this.rowForm?.getRawValue() || this.form.getRawValue()
      );
    }

    if (!isVisible && this.rowForm && column.showWhen) {
      const control = this.rowForm.get(column.name);
      if (control) {
        if (control.value !== null) {
          control.setValue(null, { emitEvent: false });
        }
        if (control.enabled) {
          control.disable({ emitEvent: false });
        }
      }
      this.clearLinkedColumns(column);
    }
    return isVisible;
  }

  isRequired(column: DynamicField): boolean {
    return this.builder.isFieldRequired(column);
  }

  startAdd(): void {
    if (this.isReadonly || !this.canAdd) return;
    this.editingIndex = -1;
    this.isFormVisible = true;
    this.rowFormInitialValue = {};
    this.rowFormSelectedOptions = {};
    this.rowForm = this.builder.buildForm(this.columnFields, {}, { viewOnly: false });
    this.setupRowAutoCompute(true);
    this.cdr.markForCheck();
  }

  startEdit(row: Record<string, any>): void {
    if (this.isReadonly || !this.canEdit) return;
    this.editingIndex = this.rows.indexOf(row);
    if (this.editingIndex < 0) return;
    this.isFormVisible = true;
    this.rowFormSelectedOptions = this.getInitialSelectedOptions(row);
    this.rowFormInitialValue = this.createRowFormInitialValue(row, this.rowFormSelectedOptions);
    this.rowForm = this.builder.buildForm(this.columnFields, this.rowFormInitialValue, { viewOnly: false });
    this.resolveLinkedColumnsFromInitialValue();
    this.setupRowAutoCompute(false);
    this.cdr.markForCheck();
  }

  saveRow(): void {
    if (!this.rowForm) return;
    if (this.rowForm.invalid) {
      this.builder.markAllAsTouched(this.rowForm);
      this.cdr.markForCheck();
      return;
    }

    const rowValue = this.rowForm.getRawValue();
    rowValue['$selectedOptions'] = { ...this.rowFormSelectedOptions };
    this.mergeSelectedOptionsIntoRow(rowValue);

    const updatedRows = this.rows.map(row => ({ ...row }));
    if (this.editingIndex >= 0) {
      const originalRow = updatedRows[this.editingIndex];
      const originalOptions = originalRow?.['options'];
      updatedRows[this.editingIndex] = {
        ...originalRow,
        ...rowValue,
        options: {
          ...(originalOptions && typeof originalOptions === 'object' ? originalOptions : {}),
          ...(rowValue['options'] && typeof rowValue['options'] === 'object' ? rowValue['options'] : {})
        },
        $selectedOptions: { ...this.rowFormSelectedOptions }
      };
    } else {
      updatedRows.push(rowValue);
    }

    this.setRows(updatedRows);
    this.resetRowForm();
  }

  deleteRow(row: Record<string, any>): void {
    if (this.isReadonly || !this.canDelete) return;
    const rowIndex = this.rows.indexOf(row);
    if (rowIndex < 0) return;
    this.setRows(this.rows.filter((_item, index) => index !== rowIndex));
    if (this.editingIndex === rowIndex) {
      this.cancelEdit();
    } else if (this.editingIndex > rowIndex) {
      this.editingIndex -= 1;
    }
  }

  requestDeleteRow(row: Record<string, any>): void {
    if (!this.canDeleteRow(row)) return;
    this.pendingDeleteRow = row;
    this.isDeleteDialogVisible = true;
    this.cdr.markForCheck();
  }

  confirmDeleteRow(): void {
    if (this.pendingDeleteRow) this.deleteRow(this.pendingDeleteRow);
    this.pendingDeleteRow = null;
    this.isDeleteDialogVisible = false;
    this.cdr.markForCheck();
  }

  cancelDeleteRow(): void {
    this.pendingDeleteRow = null;
    this.isDeleteDialogVisible = false;
    this.cdr.markForCheck();
  }

  cancelEdit(): void {
    this.resetRowForm();
  }

  toggleInputForm(): void {
    if (this.isReadonly) return;
    if (this.isFormVisible) {
      this.isFormVisible = false;
      this.clearRowAutoCompute();
      this.rowForm = null;
      this.rowFormInitialValue = {};
      this.rowFormSelectedOptions = {};
      this.editingIndex = -1;
    } else {
      this.startAdd();
      if (!this.rowForm) this.isFormVisible = true;
    }
    this.cdr.markForCheck();
  }

  private resetRowForm(): void {
    this.clearRowAutoCompute();
    this.rowForm = null;
    this.rowFormInitialValue = {};
    this.rowFormSelectedOptions = {};
    this.editingIndex = -1;
    if (this.isFormVisible && this.canAdd) {
      this.rowForm = this.builder.buildForm(this.columnFields, {}, { viewOnly: false });
      this.setupRowAutoCompute(true);
    }
    this.cdr.markForCheck();
  }

  private clearRowAutoCompute(): void {
    this.rowAutoComputeSub?.unsubscribe();
    this.rowAutoComputeSub = undefined;
  }

  private setupRowAutoCompute(runInitial: boolean): void {
    this.clearRowAutoCompute();
    this.rowAutoComputeSub = this.builder.setupAutoComputeWatchers(
      this.rowForm,
      this.columnFields,
      () => this.rowFormSelectedOptions,
      {
        parentForm: this.form,
        runInitial,
        onAutoCompute: () => this.cdr.markForCheck()
      }
    );
  }

  getCellDisplayValue(row: Record<string, any>, column: DynamicField): string {
    const value = row?.[column.name];
    if (value === null || value === undefined || value === '') return '-';

    if (column.config?.type === 'checkbox') {
      return this.translateText(value ? 'common.yes' : 'common.no', value ? 'Yes' : 'No');
    }

    if (column.config?.type === 'select' || column.config?.type === 'multi-select') {
      const values = Array.isArray(value) ? value : [value];
      return values
        .map(item => this.getOptionLabel(item, column, row))
        .filter(Boolean)
        .join(', ') || '-';
    }

    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'object') {
      return String(value.nameCode ?? value.name ?? value.label ?? value.codeValue ?? value.value ?? '-');
    }
    return String(value);
  }

  translateText(key: string, fallback: string): string {
    return this.translation.translate(key, fallback);
  }

  onColumnOptionSelect(column: DynamicField, selectedOption: any): void {
    if (selectedOption === null || selectedOption === undefined ||
      (Array.isArray(selectedOption) && selectedOption.length === 0)) {
      delete this.rowFormSelectedOptions[column.name];
    } else {
      this.rowFormSelectedOptions = {
        ...this.rowFormSelectedOptions,
        [column.name]: selectedOption
      };
    }
    this.populateLinkedColumns(column, selectedOption);
    this.builder.applyAutoCompute(
      this.rowForm,
      this.columnFields,
      this.rowFormSelectedOptions,
      {
        parentForm: this.form,
        changedField: column.name
      }
    );
    this.builder.validateCantSameForField(this.rowForm, this.columnFields, column.name);
    this.cdr.markForCheck();
  }

  private populateLinkedColumns(sourceColumn: DynamicField, selectedOption: any): void {
    this.builder.populateLinkedFields(this.rowForm, this.columnFields, sourceColumn, selectedOption);
  }

  private clearLinkedColumns(sourceColumn: DynamicField): void {
    this.builder.clearLinkedFields(this.rowForm, this.columnFields, sourceColumn);
  }

  private resolveLinkedColumnsFromInitialValue(): void {
    for (const sourceColumn of this.columnFields) {
      if (!sourceColumn.linkKey) continue;
      const selectedOption = this.rowFormSelectedOptions[sourceColumn.name];
      if (selectedOption) {
        this.populateLinkedColumns(sourceColumn, selectedOption);
      }
    }
  }

  private getConfiguredColumns(): DynamicField[] {
    const columns = this.field?.config?.['tabular']?.columns;
    if (!Array.isArray(columns)) return [];
    return columns.filter((column: DynamicField) => !!column?.name && !!(column.type || column.config?.type));
  }

  private mergeSelectedOptionsIntoRow(row: Record<string, any>): void {
    const options = row['options'] && typeof row['options'] === 'object'
      ? { ...row['options'] }
      : {};

    for (const column of this.columnFields) {
      const selectedOption = this.rowFormSelectedOptions[column.name];
      if (selectedOption !== undefined) {
        options[`tabular_${this.field.name}_${column.name}`] = Array.isArray(selectedOption)
          ? selectedOption.map(option => ({ ...option }))
          : { ...selectedOption };
      }
    }

    row['options'] = options;
  }

  private getOptionLabel(value: any, column: DynamicField, row: Record<string, any>): string {
    const optionValue = column.options?.optionValue || 'id';
    const selectedOption = row?.['$selectedOptions']?.[column.name];
    if (Array.isArray(selectedOption)) {
      const selected = selectedOption.find(option =>
        String(this.getPath(option, optionValue)) === String(value)
      );
      if (selected) return this.readOptionLabel(selected, column) || '-';
    } else if (selectedOption && typeof selectedOption === 'object') {
      const selectedValue = this.getPath(selectedOption, optionValue);
      if (selectedValue !== undefined && String(selectedValue) === String(value)) {
        return this.readOptionLabel(selectedOption, column) || '-';
      }
    }

    const legacyOptionsKey = `tabular_${this.field.name}_${column.name}`;
    const legacyOptions = row?.['options']?.[legacyOptionsKey];
    const legacyOptionList = Array.isArray(legacyOptions) ? legacyOptions : [legacyOptions];
    const legacyMatch = legacyOptionList.find(option =>
      option && typeof option === 'object' &&
      String(this.getPath(option, optionValue) ?? option['id'] ?? option['value']) === String(value)
    );
    if (legacyMatch) return this.readOptionLabel(legacyMatch, column) || '-';

    if (value && typeof value === 'object') {
      return this.readOptionLabel(value, column) || '-';
    }

    const relationName = column.name.endsWith('Id') ? column.name.slice(0, -2) : '';
    const relation = relationName ? row?.[relationName] : null;
    if (relation && typeof relation === 'object' && !Array.isArray(relation)) {
      const relationValue = this.getPath(relation, optionValue);
      if (relationValue === undefined || String(relationValue) === String(value)) {
        const label = this.readOptionLabel(relation, column);
        if (label) return label;
      }
    }

    const options = Array.isArray(column.options?.data)
      ? column.options.data
      : (Array.isArray(column.options) ? column.options : []);
    const selected = options.find((option: any) =>
      String(this.getPath(option, optionValue)) === String(value)
    );
    return selected ? this.readOptionLabel(selected, column) || '-' : '-';
  }

  private getInitialSelectedOptions(row: Record<string, any>): Record<string, any> {
    const selectedOptions: Record<string, any> = { ...(row?.['$selectedOptions'] || {}) };
    for (const column of this.columnFields) {
      if (column.config?.type !== 'select' && column.config?.type !== 'multi-select') continue;
      if (selectedOptions[column.name] !== undefined) continue;

      const legacyOptionsKey = `tabular_${this.field.name}_${column.name}`;
      const legacyOptions = row?.['options']?.[legacyOptionsKey];
      if (Array.isArray(legacyOptions) && legacyOptions.length > 0) {
        selectedOptions[column.name] = legacyOptions;
        continue;
      }
      if (legacyOptions && typeof legacyOptions === 'object') {
        selectedOptions[column.name] = legacyOptions;
        continue;
      }

      const relationName = column.name.endsWith('Id') ? column.name.slice(0, -2) : '';
      const relation = relationName ? row[relationName] : null;
      if (relation && typeof relation === 'object') selectedOptions[column.name] = relation;
    }
    return selectedOptions;
  }

  private createRowFormInitialValue(
    row: Record<string, any>,
    selectedOptions: Record<string, any>
  ): Record<string, any> {
    const initialValue = { ...row };
    for (const column of this.columnFields) {
      const selectedOption = selectedOptions[column.name];
      if (selectedOption === undefined) continue;

      if (column.config?.type === 'multi-select' && Array.isArray(selectedOption)) {
        initialValue[column.name] = selectedOption;
        initialValue[`${column.name}Options`] = selectedOption;
      } else if (column.config?.type === 'select' && selectedOption && typeof selectedOption === 'object') {
        const optionValue = column.options?.optionValue || 'id';
        initialValue[column.name] = this.getPath(selectedOption, optionValue) ??
          selectedOption['id'] ??
          selectedOption['value'] ??
          row[column.name];
      }
    }
    return initialValue;
  }

  private readOptionLabel(option: Record<string, any>, column: DynamicField): string {
    const labelKey = column.options?.optionLabel || 'nameCode';
    const label = this.getPath(option, labelKey);
    if (label !== null && label !== undefined) return String(label);

    const fallbackKeys = ['nameCode', 'name', 'label', 'codeValue', 'value'];
    for (const key of fallbackKeys) {
      const nestedLabel = this.getPath(option, key);
      if (nestedLabel !== null && nestedLabel !== undefined) return String(nestedLabel);
    }

    for (const [key, nestedValue] of Object.entries(option)) {
      if (nestedValue && typeof nestedValue === 'object') {
        const nestedLabel = this.readOptionLabel(nestedValue as Record<string, any>, column);
        if (nestedLabel) return nestedLabel;
      }
    }
    return '';
  }

  private getPath(value: any, path: string): any {
    return this.builder.getByPath(value, path);
  }

  private setRows(rows: Record<string, any>[]): void {
    const control = this.form?.get(this.field?.name);
    if (!control) return;
    control.setValue(rows);
    control.markAsDirty();
    control.markAsTouched();
    control.updateValueAndValidity();
    this.cdr.markForCheck();
  }
}
