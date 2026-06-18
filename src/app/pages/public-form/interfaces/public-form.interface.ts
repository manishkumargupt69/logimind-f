export type FieldType = 'text' | 'textarea' | 'dropdown' | 'checkbox' | 'radio' | 'date' | 'datepicker';

export interface PublicFormQuestion {
  id: number;
  question: string;
  fieldType: FieldType;
  mandatory: boolean;
  photoRequired?: boolean;
  options?: string[];
}

export interface PublicFormSection {
  id: number;
  title: string;
  questions: PublicFormQuestion[];
}

export interface PublicFormConfig {
  id: string;
  formId: string;
  heading: string;
  title: string;
  inspectionDate: boolean;
  sections: PublicFormSection[];
  status?: { codeValue?: string, id?: string };
}

export interface PublicQuestionResponse {
  questionId: number;
  question: string;
  fieldType: string;
  mandatory: boolean;
  photoRequired: boolean;
  answer: string | string[] | Date | null;
}

export interface PublicSectionResponse {
  sectionId: number;
  sectionTitle: string;
  questions: PublicQuestionResponse[];
}

export interface PublicFormSubmitEvent {
  config: PublicFormConfig;
  inspectionDate: string | null;
  responses: PublicSectionResponse[];
}
