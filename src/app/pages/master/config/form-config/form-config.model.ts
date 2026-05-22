export type FormConfigFieldType = 'text' | 'textarea' | 'radio' | 'checkbox';

export interface FormConfigQuestion {
  id: number;
  question: string;
  fieldType: FormConfigFieldType;
  mandatory: boolean;
  options?: string[];
}

export interface FormConfigSection {
  id: number;
  title: string;
  questions: FormConfigQuestion[];
}

export interface DynamicFormConfig {
  id?: string;
  formId: string;
  heading: string;
  title: string;
  moduleId: string;
  subModuleId: string;
  componentId: string;
  module?: string;
  subModule?: string;
  component?: string;
  inspectionDate: boolean;
  sections: FormConfigSection[];
}

export interface SelectOption {
  label: string;
  value: string;
}

export interface FormConfigSearchResponse {
  data?: {
    data?: DynamicFormConfig[];
    totalRecords?: number;
  };
}
