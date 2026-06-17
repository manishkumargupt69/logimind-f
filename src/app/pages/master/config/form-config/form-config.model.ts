export type FormConfigFieldType = 'text' | 'textarea' | 'radio' | 'checkbox';

export interface FormConfigQuestion {
  id: number;
  question: string;
  fieldType: FormConfigFieldType;
  mandatory: boolean;
  photoRequired?: boolean;
  options?: string[];
}

export interface FormConfigSection {
  id: number;
  title: string;
  questions: FormConfigQuestion[];
}

export interface FormConfigComponentRef {
  id?: string;
  componentName?: string;
  moduleName?: string;
}

export interface DynamicFormConfig {
  id?: string;
  formId: string;
  heading: string;
  title: string;
  moduleId: string;
  subModuleId: string;
  componentId: string;
  module?: string | FormConfigComponentRef;
  subModule?: string | FormConfigComponentRef;
  component?: string | FormConfigComponentRef;
  inspectionDate: boolean;
  sections: FormConfigSection[];
  status?: { codeValue?: string, id?: string };
  release?: boolean;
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
