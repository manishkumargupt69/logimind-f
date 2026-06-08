export type LanguageLeaf = string;
export type LanguageNode = {
  [key: string]: LanguageLeaf | LanguageNode;
};

export interface LanguageDictionary {
  buttons: Record<string, string>;
  label: Record<string, string>;
  placeholder: Record<string, string>;
  tooltips: Record<string, string>;
  dialogs: Record<string, string>;
  errorMessages: Record<string, string>;
  common: Record<string, string>;
  auth: Record<string, string>;
  info: Record<string, string>;
  tabs: Record<string, string>;
  group: Record<string, string>;
  navbar: Record<string, string>;
  verification: Record<string, string>;
  forgotPassword: Record<string, string>;
  newPassword: Record<string, string>;
}

export const LANGUAGE_ROOT_KEYS: Array<keyof LanguageDictionary> = [
  'buttons',
  'label',
  'placeholder',
  'tooltips',
  'dialogs',
  'errorMessages',
  'common',
  'auth',
  'info',
  'tabs',
  'group',
  'navbar',
  'verification',
  'forgotPassword',
  'newPassword'
];

export const DEFAULT_LANGUAGE_CODE = 'en';

export const DEFAULT_LANGUAGE: LanguageDictionary = {
  buttons: {
    save: 'Save',
    update: 'Update',
    cancel: 'Cancel',
    submit: 'Submit',
    delete: 'Delete',
    edit: 'Edit',
    close: 'Close',
    yes: 'Yes',
    no: 'No',
    ok: 'OK',
    search: 'Search',
    reset: 'Reset',
    add: 'Add',
    export: 'Export'
  },
  label: {
    language: 'Language',
    customerName: 'Customer Name',
    email: 'Email',
    password: 'Password',
    mobileNumber: 'Mobile Number'
  },
  placeholder: {
    enterName: 'Enter name',
    enterEmail: 'Enter email',
    enterPassword: 'Enter password',
    selectLanguage: 'Select language'
  },
  tooltips: {
    refresh: 'Refresh',
    edit: 'Edit',
    delete: 'Delete'
  },
  dialogs: {
    confirmDelete: 'Are you sure you want to delete this record?',
    loadingTab: 'Loading {tabName}...',
    unsavedChanges: 'You have unsaved changes.'
  },
  errorMessages: {
    invalidForm: 'Please complete all required fields.',
    requiredValidation: 'This field is required.',
    serverError: 'Something went wrong. Please try again.'
  },
  common: {
    success: 'Success',
    error: 'Error',
    warning: 'Warning',
    info: 'Information',
    noDataFound: 'No data found.',
    loading: 'Loading...',
    userCreatedSuccessfully: 'User created successfully.'
  },
  auth: {
    login: 'Login',
    logout: 'Logout',
    forgotPassword: 'Forgot password'
  },
  info: {
    createdOn: 'Created on',
    updatedOn: 'Updated on'
  },
  tabs: {
    details: 'Details',
    history: 'History',
    attachments: 'Attachments'
  },
  group: {
    basicInformation: 'Basic Information',
    additionalInformation: 'Additional Information'
  },
  navbar: {
    dashboard: 'Dashboard',
    settings: 'Settings',
    profile: 'Profile'
  },
  verification: {
    title: 'Verification',
    description: 'Enter the verification code sent to your mobile number.'
  },
  forgotPassword: {
    title: 'Forgot Password',
    description: 'Reset your password using OTP verification.'
  },
  newPassword: {
    title: 'New Password',
    description: 'Set a new password for your account.'
  }
};
