import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MultiSelectModule } from 'primeng/multiselect';
import { Subscription } from 'rxjs';
import { TranslationService } from '@/core/i18n/translation.service';
import { LazyMultiselectDropdownComponent } from '@/shared/lazy-multiselect-dropdown/lazy-multiselect-dropdown.component';
import { DynamicField } from '../../models/dynamic-form.model';

@Component({
  selector: 'app-dynamic-multi-select',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MultiSelectModule, LazyMultiselectDropdownComponent],
  templateUrl: './dynamic-multi-select.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DynamicMultiSelectComponent implements OnChanges, OnDestroy {
  @Input() field!: DynamicField;
  @Input() form!: FormGroup;
  @Input() initialValue: Record<string, any> = {};
  @Input() readonly: boolean = false;
  @Input() disabled: boolean = false;

  @Output() optionSelect = new EventEmitter<any[]>();

  private readonly translation = inject(TranslationService);
  private readonly cdr = inject(ChangeDetectorRef);
  private parentValueSubscription?: Subscription;
  private lastPayloadString = '';
  private cachedPayload: any = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['field'] || changes['form']) {
      this.parentValueSubscription?.unsubscribe();
      this.setupDependentWatcher();
    }
  }

  ngOnDestroy(): void {
    this.parentValueSubscription?.unsubscribe();
  }

  get control(): FormControl | null {
    return (this.form?.get(this.field?.name) as FormControl) || null;
  }

  get endpoint(): string {
    return this.field?.options?.endpoint || '';
  }

  get staticOptions(): any[] | null {
    const options = this.field?.options;
    if (this.endpoint) return null;
    if (options?.type === 'static' && Array.isArray(options.data)) return options.data;
    if (Array.isArray(options)) return options;
    if (Array.isArray(options?.data)) return options.data;
    return null;
  }

  get payload(): any {
    const result = { ...(this.field?.options?.payload || {}) };
    if (this.isDependent) {
      const parentValue = this.form?.get(this.parentFieldName)?.value;
      if (parentValue !== undefined && parentValue !== null && parentValue !== '') {
        const isFlat =
          this.field?.options?.flatFilter === true ||
          this.field?.options?.parentField?.flatFilter === true;
        result.filters = {
          ...(result.filters || {}),
          [this.parentFilterKey]: isFlat ? parentValue : { equals: parentValue }
        };
      }
    }

    const payloadString = JSON.stringify(result);
    if (payloadString !== this.lastPayloadString) {
      this.lastPayloadString = payloadString;
      this.cachedPayload = result;
    }
    return this.cachedPayload;
  }

  get optionLabel(): string {
    if (this.field?.options?.optionLabel) return this.field.options.optionLabel;
    const firstOption = this.staticOptions?.[0];
    if (firstOption && typeof firstOption === 'object') {
      if ('nameCode' in firstOption) return 'nameCode';
      if ('label' in firstOption) return 'label';
      if ('name' in firstOption) return 'name';
      if ('codeValue' in firstOption) return 'codeValue';
    }
    return 'nameCode';
  }

  get optionValue(): string {
    if (this.field?.options?.optionValue) return this.field.options.optionValue;
    const firstOption = this.staticOptions?.[0];
    if (firstOption && typeof firstOption === 'object') {
      if ('id' in firstOption) return 'id';
      if ('value' in firstOption) return 'value';
      if ('code' in firstOption) return 'code';
    }
    return 'id';
  }

  get labelField(): string {
    return this.field?.options?.labelField ||
      this.field?.options?.searchPayloadKey ||
      this.optionLabel;
  }

  get selectedOptionsData(): any[] {
    const configuredOptions = this.field?.options?.selectedOptionsData;
    if (Array.isArray(configuredOptions)) return configuredOptions;

    const mappedInitialOptions = this.initialValue?.[`${this.field?.name}Options`];
    if (Array.isArray(mappedInitialOptions)) return mappedInitialOptions;

    const initialFieldValue = this.initialValue?.[this.field?.name];
    if (Array.isArray(initialFieldValue)) {
      return initialFieldValue.filter(value => value && typeof value === 'object');
    }
    if (initialFieldValue && typeof initialFieldValue === 'object') {
      return [initialFieldValue];
    }
    return [];
  }

  get responseTransform(): ((response: any) => any[]) | undefined {
    return this.field?.options?.responseTransform;
  }

  get placeholder(): string {
    if (!this.field?.placeholder) {
      return this.translation.translate('placeholder.selectOptions', 'Select Options');
    }
    return this.translation.translate(this.field.placeholder, this.field.placeholder);
  }

  get isDependent(): boolean {
    return this.field?.options?.type === 'dependent' && !!this.field?.options?.parentField;
  }

  get parentFieldName(): string {
    const parentField = this.field?.options?.parentField;
    return typeof parentField === 'object' && parentField !== null
      ? parentField.field
      : parentField || '';
  }

  get parentFilterKey(): string {
    const parentField = this.field?.options?.parentField;
    if (typeof parentField === 'object' && parentField !== null) {
      return parentField.mapTo || parentField.field;
    }
    return this.field?.options?.parentKey || parentField || '';
  }

  get hasParentValue(): boolean {
    if (!this.isDependent) return true;
    const parentValue = this.form?.get(this.parentFieldName)?.value;
    return parentValue !== undefined && parentValue !== null && parentValue !== '';
  }

  get isReadonly(): boolean {
    return this.readonly || this.field?.config?.editable === false || this.field?.readonly === true;
  }

  get isDisabled(): boolean {
    return this.disabled || this.field?.disabled === true || (this.isDependent && !this.hasParentValue);
  }

  get showClear(): boolean {
    return !this.field?.config?.validations?.required;
  }

  onOptionSelect(options: any[]): void {
    this.optionSelect.emit(options);
    this.cdr.markForCheck();
  }

  onStaticChange(selectedValues: any[]): void {
    const selectedOptions = (Array.isArray(selectedValues) ? selectedValues : [])
      .map(value => this.staticOptions?.find(option =>
        String(this.getOptionValue(option)) === String(value)
      ))
      .filter(option => option !== undefined);
    this.optionSelect.emit(selectedOptions);
    this.cdr.markForCheck();
  }

  private getOptionValue(option: any): any {
    return this.optionValue.split('.').reduce(
      (current, key) => current == null ? undefined : current[key],
      option
    );
  }

  private setupDependentWatcher(): void {
    if (!this.isDependent || !this.form) return;
    const parentControl = this.form.get(this.parentFieldName);
    if (!parentControl) return;

    this.parentValueSubscription = parentControl.valueChanges.subscribe(() => {
      this.control?.setValue([]);
      this.cdr.markForCheck();
    });
  }
}
