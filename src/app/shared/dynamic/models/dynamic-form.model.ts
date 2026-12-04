export type AutoComputeOperation = 'concat' | 'add' | 'sub' | 'mul' | 'div';

export interface AutoComputeConfig {
  /** Field names whose changes trigger recomputation of this field */
  watchFields: string[];
  /** Built-in declarative operation when custom `compute` is not needed */
  operation?: AutoComputeOperation;
  /** Separator used by `concat` operation (defaults to ' ') */
  separator?: string;
  /** Decimal precision for numeric operations ('add' | 'sub' | 'mul' | 'div') */
  precision?: number;
  /** Optional custom compute function for complex/formatted derivations */
  compute?: (values: Record<string, any>, selectedOptions: Record<string, any>) => any;
  /** Only auto-compute when the target control is currently empty */
  onlyWhenEmpty?: boolean;
  /** In nested/tabular forms, merge parent form values */
  includeParentForm?: boolean;
}

export interface FieldValidations {
  required?: boolean;
  pattern?: string | RegExp;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  email?: boolean;
  [key: string]: any;
}

export interface FieldConfig {
  type: 'text' | 'number' | 'email' | 'password' | 'textarea' | 'select' | 'multi-select' | 'checkbox' | 'radio' | 'date' | 'dateTime' | 'chips' | 'file-upload' | string;
  editable?: boolean;
  editableInEdit?: boolean;
  validations?: FieldValidations;
  errorMessages?: Record<string, string>;
  step?: string | number;
  minDate?: Date | string;
  maxDate?: Date | string;
  dateFormat?: string;
  showTime?: boolean;
  hourFormat?: string;
  defaultValue?: any;
  [key: string]: any;
}

export interface DynamicField {
  name: string;
  type?: string;
  label?: string;
  colClass?: string;
  placeholder?: string;
  defaultValue?: any;
  config?: FieldConfig;
  linkKey?: string;
  linkedTo?: string;
  linkedField?: string;
  transformType?: 'firstLetterUpper' | 'allUppercase' | 'firstLetterUpperEachWord' | 'none';
  specialCase?: any;
  options?: any;
  hidden?: boolean;
  hide?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean | string;
  validations?: FieldValidations;
  showWhen?: any;
  cantSame?: string | string[];
  autoCompute?: AutoComputeConfig;
  [key: string]: any;
}

export interface DynamicFieldGroup {
  group?: string;
  fields: DynamicField[];
  [key: string]: any;
}
