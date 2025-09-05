import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges, ViewChild, ElementRef, inject } from '@angular/core';
import { FormBuilder, FormGroup, FormControl, FormArray, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { FormErrorPipe } from '../form-error.pipe';
import { InputTransformDirective } from '../directives/input-transform.directive';
import { DynamicOptionsService } from '../services/dynamic-options.service';
import { BackButtonComponent } from '../components/back-button/back-button.component';
import { MultiSelect } from 'primeng/multiselect';
import { debounceTime } from 'rxjs/operators';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { CheckboxModule } from 'primeng/checkbox';
import { RadioButtonModule } from 'primeng/radiobutton';
import { CalendarModule } from 'primeng/calendar';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterFieldConfigService } from '../services/master-field-config.service';
import { ButtonGroupModule } from 'primeng/buttongroup';
import { UtilityService } from '@/layout/service/utility.service';
function volumePackingValidator(group: AbstractControl): ValidationErrors | null {
  const form = group as FormGroup;
  const errors: ValidationErrors = {};

  // Volume validation
  const withoutPacking = form.get('volumeWithoutPacking');
  const withPacking = form.get('volumeWithPacking');

  if (withoutPacking && withPacking) {
    const val1 = withoutPacking.value;
    const val2 = withPacking.value;

    if (val1 != null && val2 != null && val1 > val2) {
      withPacking.setErrors({ volumeMismatch: true });
      errors['volumeMismatch'] = true;
    } else {
      // Only clear if no other error exists
      if (withPacking.hasError('volumeMismatch')) {
        const otherErrors = { ...withPacking.errors };
        delete otherErrors['volumeMismatch'];
        if (Object.keys(otherErrors).length === 0) {
          withPacking.setErrors(null);
        } else {
          withPacking.setErrors(otherErrors);
        }
      }
    }
  }

  // Internal vs External dimensions validation
  const dimensionPairs = [
    { internal: 'internalLength', external: 'externalLength' },
    { internal: 'internalWidth', external: 'externalWidth' },
    { internal: 'internalHeight', external: 'externalHeight' }
  ];

  dimensionPairs.forEach(pair => {
    const internalControl = form.get(pair.internal);
    const externalControl = form.get(pair.external);

    if (internalControl && externalControl) {
      const internalValue = internalControl.value;
      const externalValue = externalControl.value;

      // Only validate if both values exist and are numbers
      if (internalValue != null && externalValue != null &&
        !isNaN(Number(internalValue)) && !isNaN(Number(externalValue))) {

        if (Number(internalValue) > Number(externalValue)) {
          // Set error on internal field
          const currentErrors = { ...internalControl.errors };
          currentErrors['dimensionMismatch'] = {
            message: `${pair.internal.replace('internal', 'Internal')} cannot be greater than ${pair.external.replace('external', 'External')}`,
            externalValue: externalValue
          };
          internalControl.setErrors(currentErrors);

          // Add to overall form errors
          errors[`${pair.internal}_mismatch`] = true;
        } else {
          // Clear dimension mismatch error if it exists
          if (internalControl.hasError('dimensionMismatch')) {
            const currentErrors = { ...internalControl.errors };
            delete currentErrors['dimensionMismatch'];
            if (Object.keys(currentErrors).length === 0) {
              internalControl.setErrors(null);
            } else {
              internalControl.setErrors(currentErrors);
            }
          }
        }
      }
    }
  });

  return Object.keys(errors).length > 0 ? errors : null;
}

@Component({
  selector: 'app-dynamic-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    InputTextModule, InputTextarea, DropdownModule,
    CheckboxModule, RadioButtonModule, CalendarModule,
    PasswordModule, ButtonModule, FormErrorPipe,
    InputTransformDirective, ButtonGroupModule, BackButtonComponent,
    MultiSelect, TableModule, TooltipModule, ConfirmDialogModule
  ],
  providers: [ConfirmationService],
  templateUrl: './dynamic-form.component.html',
  styleUrls: ['./dynamic-form.component.scss']
})
export class DynamicFormComponent implements OnInit, OnChanges {
  @Input() fields: any[] = [];
  @Input() initialValue: any = {};
  @Input() submitLabel: string = 'Save';
  @Input() cancelLabel: string = 'Cancel';
  @Input() showCancel: boolean = true;
  @Input() showReset: boolean = true;
  @Input() resetLabel: string = 'Reset';
  @Input() master: string = ''; // Added master input
  @Input() returnUrl: string = ''; // Added returnUrl input
  @Input() isAddMode: boolean = false; // Added isAddMode input
  @Input() isEditMode: boolean = false; // Added isEditMode input
  @Input() isDeleteMode: boolean = false; // Added isDeleteMode input
  @Input() isViewMode: boolean = false; // Added isViewMode input
  @Input() isReadOnly: boolean = false; // Added isReadOnly input
  @Input() isTabular: boolean = false; // Added isTabular input
  @Input() tabularData: any[] = []; // Added tabularData input
  @Input() tabularColumns: any[] = []; // Added tabularColumns input
  @Input() tabularAddLabel: string = 'Add'; // Added tabularAddLabel input
  @Input() tabularEditLabel: string = 'Edit'; // Added tabularEditLabel input
  @Input() tabularDeleteLabel: string = 'Delete'; // Added tabularDeleteLabel input
  @Input() tabularViewLabel: string = 'View'; // Added tabularViewLabel input
  @Input() tabularAddButton: boolean = true; // Added tabularAddButton input
  @Input() tabularEditButton: boolean = true; // Added tabularEditButton input
  @Input() tabularDeleteButton: boolean = true; // Added tabularDeleteButton input
  @Input() tabularViewButton: boolean = true; // Added tabularViewButton input
  @Input() tabularAddButtonLabel: string = 'Add New'; // Added tabularAddButtonLabel input
  @Input() tabularEditButtonLabel: string = 'Edit'; // Added tabularEditButtonLabel input
  @Input() tabularDeleteButtonLabel: string = 'Delete'; // Added tabularDeleteButtonLabel input
  @Input() tabularViewButtonLabel: string = 'View Details'; // Added tabularViewButtonLabel input

  @Output() formSubmit = new EventEmitter<any>();
  @Output() formCancel = new EventEmitter<any>();
  @Output() tabularAdd = new EventEmitter<any>(); // Added tabularAdd output
  @Output() tabularEdit = new EventEmitter<any>(); // Added tabularEdit output
  @Output() tabularDelete = new EventEmitter<any>(); // Added tabularDelete output
  @Output() tabularView = new EventEmitter<any>(); // Added tabularView output

  @ViewChild('formElement') formElement!: ElementRef;
  private utilityService = inject(UtilityService);

  form!: FormGroup;
  fieldOptions: { [key: string]: any[] } = {};
  private isSubmitting = false;
  private subscriptions: any[] = [];

  // Tabular data properties
  tabularForm!: FormGroup;
  isAddingNewItem: boolean = false;
  tempTabularData: any[] = [];

  // New properties for integrated tabular fields
  tabularFields: any[] = [];
  tabularFieldData: { [key: string]: any[] } = {};

  // Tabular form management
  tabularForms: { [key: string]: FormGroup } = {};
  editingIndex: number = -1;
  editingFieldName: string = '';
  tabularFormSubscriptions: Map<string, any> = new Map();
  // Tabular field dependencies
  tabularDependencies: Map<string, any> = new Map();
  formGroup: any;

  constructor(
    private fb: FormBuilder,
    private dynamicOptionsService: DynamicOptionsService,
    private masterFieldConfigService: MasterFieldConfigService,
    private confirmationService: ConfirmationService
  ) { }

  ngOnInit() {
    this.initializeTabularFields();
    this.buildForm();
    this.loadDynamicOptions();
    this.setupDependentFields();
    this.setupSyncFields();
    this.setupGeoAutoFill();
    this.setupDistanceTimeAutoFill();
    this.setupTemplateAutoFill();

    this.setupTabularLinkFieldHandlers();
    // Unified GST update logic
    const updateGstFromStateAndPan = () => {
      const stateId = this.form.get('stateId')?.value;
      const panNo = this.form.get('panNo')?.value;
      const gstControl = this.form.get('gstNo');

      if (!stateId || !panNo || !gstControl) return;

      const selectedState = this.fieldOptions['stateId']?.find((s: any) => s.id === stateId);
      if (!selectedState) return;

      const stateCode = selectedState.stateCode || '';
      const panUpper = panNo.toUpperCase();

      // Fixed middle character and suffix (can adjust as needed)
      // Or pull from existing gst value if needed

      const newGst = `${stateCode}${panUpper}`;

      if (gstControl?.value !== newGst) {
        gstControl?.setValue(newGst, { emitEvent: false });
      }
    };

    this.form.get('stateId')?.valueChanges.subscribe(updateGstFromStateAndPan);
    this.form.get('panNo')?.valueChanges.subscribe(updateGstFromStateAndPan);
    this.setupSyncFields();
    this.setupTabularLinkFieldHandlers();
    this.setupSyncFields();
    this.setupFieldSync();
    this.setupTemplateAutoFill();

  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['fields'] || changes['initialValue']) {
      this.initializeTabularFields();
      this.buildForm();
      this.loadDynamicOptions();
      this.setupDependentFields();
      this.setupGeoAutoFill();
      this.setupSyncFields();
      this.setupDistanceTimeAutoFill();

      this.setupFieldSync();
    }
  }

  private setupFieldSync() {
    if (!this.fields || !Array.isArray(this.fields)) return;

    // Flatten fields if grouped
    const fieldsToProcess = this.fields[0]?.group
      ? this.flattenGroupedFields(this.fields, true)
      : this.fields;

    fieldsToProcess.forEach(field => {
      if (!field.syncConfig) return;

      const { sourceFields, prefixBuilder } = field.syncConfig;
      const targetControl = this.form.get(field.name); // field itself is target
      if (!targetControl) return;

      // Prefix builder function
      const getPrefix = () => {
        if (prefixBuilder === 'gstPrefix') {
          const stateId = this.form.get('stateId')?.value;
          const panNo = this.form.get('panNo')?.value;

          if (!stateId || !panNo || panNo.length < 10) return '';

          const selectedState = this.fieldOptions['stateId']?.find(
            (s: any) => s.id === stateId
          );
          if (!selectedState) return '';

          const stateCode = selectedState.stateCode || '';
          return `${stateCode}${panNo.substring(0, 10).toUpperCase()}`;
        }
        // Add more builders here if needed
        return '';
      };

      // Enforce prefix + suffix
      const enforcePrefix = (rawVal: string | null) => {
        const prefix = getPrefix();
        if (!prefix) return;
        // Take everything after prefix (not just last 3 chars)
        const suffix = (rawVal ?? '').slice(prefix.length).toUpperCase().slice(-3);
        const corrected = `${prefix}${suffix}`;
        if (targetControl.value !== corrected) {
          targetControl.setValue(corrected, { emitEvent: false });
        }
      };

      // Subscribe to source fields changes
      sourceFields.forEach((f: string) => {
        this.form.get(f)?.valueChanges.subscribe(() =>
          enforcePrefix(targetControl.value)
        );
      });

      // Also enforce on the field itself
      targetControl.valueChanges.subscribe(val => enforcePrefix(val));
    });
  }
  private cleanupSubscriptions() {
    // Clean up all existing subscriptions
    this.subscriptions.forEach(sub => {
      if (sub && !sub.closed) {
        sub.unsubscribe();
      }
    });
    this.subscriptions = [];
  }

  buildForm() {
    const group: any = {};

    // Validate fields structure
    if (!this.fields || !Array.isArray(this.fields)) {
      return;
    }

    // Handle both grouped and flat field structures
    let fieldsToProcess: any[] = [];
    if (this.fields && this.fields.length > 0 && this.fields[0]?.group) {
      // Grouped structure - flatten for form building
      fieldsToProcess = this.flattenGroupedFields(this.fields, true);
    } else {
      // Flat structure
      fieldsToProcess = this.fields;
    }

    for (const field of fieldsToProcess) {
      // Validate field structure
      if (!field || typeof field !== 'object') {
        continue;
      }
      if (!field.name) {
        continue;
      }
      // Handle tabular fields - create FormArray with proper validators
      if (field.config?.type === 'tabular') {
        const minRows = field.config?.tabular?.minRows || 1;

        // Create FormArray with proper validators
        const formArray = this.fb.array([], [Validators.minLength(minRows)]);
        // group[field.name] = formArray;
        continue;
      }

      // Set default values based on field type and configuration
      let value =
        this.initialValue[field?.name] ??
        field?.defaultValue ??
        (field?.config?.type === 'checkbox'
          ? (field?.config?.defaultValue ?? false) // Checkbox defaults to false
          : field?.config?.type === 'multi-select'
            ? []
            : ''
        );

      group[field.name] = [value, this.buildValidators(field)];
    }

    this.form = this.fb.group(group, { validators: [volumePackingValidator] });
    // Patch initial values (raw from API/backend)
    this.form.patchValue(this.initialValue);

    // 🔹 Normalize date fields AFTER patchValue
    for (const field of fieldsToProcess) {
      const ctrl = this.form.get(field.name);
      const val = ctrl?.value;
      if (field?.config?.type === 'date') {
        if (val && (typeof val === 'string' || typeof val === 'number')) {
          const parsedDate = new Date(val);
          if (!isNaN(parsedDate.getTime())) {
            ctrl?.setValue(parsedDate, { emitEvent: false });
          }
        }
      }
    }
    // Volume calculation logic (existing functionality)
    const lengthControl = this.form.get('dimensionLength');
    const widthControl = this.form.get('dimensionWidth');
    const heightControl = this.form.get('dimensionHeight');
    const volumeCalculatedControl = this.form.get('volumeCalculated');

    if (volumeCalculatedControl) {
      volumeCalculatedControl.disable();
    }

    if (lengthControl && widthControl && heightControl && volumeCalculatedControl) {
      this.form?.valueChanges?.subscribe(() => {
        const length = parseFloat(lengthControl?.value) || 0;
        const width = parseFloat(widthControl?.value) || 0;
        const height = parseFloat(heightControl?.value) || 0;
        const volume = length * width * height;

        if (volumeCalculatedControl?.value !== volume) {
          volumeCalculatedControl?.setValue(volume, { emitEvent: false });
        }
      });

      // ✅ Initial volume prefill
      const length = parseFloat(lengthControl?.value) || 0;
      const width = parseFloat(widthControl?.value) || 0;
      const height = parseFloat(heightControl?.value) || 0;
      const volume = length * width * height;

      if (volumeCalculatedControl?.value !== volume) {
        volumeCalculatedControl?.setValue(volume, { emitEvent: false });
      }
    }
  }
  onSubmit() {
    if (this.isSubmitting) {
      return;
    }

    if (!this.form || this.form.disabled) {
      return;
    }

    const isFormValid = this.form.valid;
    const hasValidTabularData = this.hasValidTabularData();

    if (!isFormValid && !hasValidTabularData) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;

    const rawMainFormValue = this.form.getRawValue();
    this.form.disable();

    // Flatten fields for processing (assumes flattenGroupedFields returns flat array of fields)
    const fieldsToProcess: any[] = this.fields?.[0]?.group
      ? this.flattenGroupedFields(this.fields)
      : this.fields;

    // Transform main form values based on field config dynamically
    const transformedMainFormValue = Object.entries(rawMainFormValue).reduce((acc, [key, value]) => {
      const field = fieldsToProcess?.find(f => f.name === key);
      const fieldType = field?.config?.type;

      const isEmpty = value === null || value === undefined || value === '';
      const isNumericTextWithCommas =
        field?.transformType === 'number-with-commas' ||
        field?.config?.validations?.pattern === '^[0-9,]*$';

      if (fieldType === 'checkbox') {
        acc[key] = value === true;
      } else if (isEmpty) {
        if (fieldType === 'number') {
          acc[key] = 0;
        } else if (isNumericTextWithCommas) {
          acc[key] = null;
        } else {
          acc[key] = null;
        }
      } else {
        if (fieldType === 'number') {
          acc[key] = Number(value);
        } else if (isNumericTextWithCommas) {
          const numeric = Number(String(value).replace(/,/g, ''));
          acc[key] = isNaN(numeric) ? null : numeric;
        } else {
          acc[key] = value;
        }
      }

      return acc;
    }, {} as any);

    // Now combine tabular data dynamically
    if (this.tabularFields?.length) {
      this.tabularFields.forEach(tabularField => {
        const fieldName = tabularField?.name;
        const tabularValue = this.tabularFieldData?.[fieldName];

        // Inject tabular data into payload if valid array
        if (Array.isArray(tabularValue) && tabularValue.length > 0) {
          transformedMainFormValue[fieldName] = tabularValue;
        }
      });
    }

    // Emit combined payload to parent / API caller
    this.formSubmit.emit(transformedMainFormValue);

    // Re-enable form after short delay
    setTimeout(() => {
      this.isSubmitting = false;
      this.form.enable();
    }, 1000);
  }


  getVisibleFields(fields: any[]) {
    if (!this.form) return fields;

    const formValue = this.form.getRawValue();

    return fields.filter(field => {
      if (!field.showWhen) return true;
      return this.evaluateShowWhen(field.showWhen, formValue);
    });
  }

  onCancel() { this.formCancel.emit('true'); }
  onReset() { this.form.reset(); }

  isRequired(field: any) {
    // Handle both regular fields and tabular field columns
    if (field.config?.validations?.required === true) {
      return true;
    }
    // For tabular field columns, check if they have validations
    if (field?.validations?.required === true) {
      return true;
    }
    return false;
  }

  buildValidators(field: any): any[] {
    const validators: any[] = [];

    // Handle both regular fields and tabular field columns
    let validations = null;

    if (field?.config?.validations) {
      // Regular field structure
      validations = field?.config.validations;
    } else if (field?.validations) {
      // Tabular field column structure
      validations = field?.validations;
    }

    if (validations) {
      if (validations?.required) {
        validators.push(Validators.required);
      }
      if (validations?.pattern) {
        validators.push(Validators.pattern(new RegExp(validations.pattern)));
      }
      if (validations?.minlength) {
        validators.push(Validators.minLength(validations.minlength));
      }
      if (validations?.maxlength) {
        validators.push(Validators.maxLength(validations.maxlength));
      }
      if (validations?.min !== undefined) {
        validators.push(Validators.min(validations.min));
      }
      if (validations?.max !== undefined) {
        validators.push(Validators.max(validations.max));
      }
      if (validations?.email) {
        validators.push(Validators.email);
      }
    }

    return validators;
  }

  getFormControl(fieldName: string): FormControl | null {
    return this.form.get(fieldName) as FormControl;
  }

  get pageTitle(): string {
    const masterLabel = this.master ? this.master.charAt(0).toUpperCase() + this.master.slice(1) : '';
    return `${this.submitLabel} ${masterLabel}`;
  }

  // onNumberInput(event: any, field: any) {
  //   const input = event.target;
  //   let value = input.value;

  //   value = value.replace(/[^0-9]/g, '');

  //   const maxLength = field.config?.validations?.maxlength;
  //   if (maxLength && value.length > maxLength) {
  //     value = value.substring(0, maxLength);
  //   }

  //   input.value = value;
  //   const control = this.form.get(field.name);
  //   if (control) {
  //     control.setValue(value, { emitEvent: false });
  //   }
  // }
  // onNumberInput(event: any, field: any) {
  //   const input = event.target;
  //   let value = input.value;

  //   // Save initial cursor position
  //   const selectionStart = input.selectionStart ?? 0;
  //   const selectionEnd = input.selectionEnd ?? 0;

  //   // Only allow digits and dot
  //   let newValue = value.replace(/[^0-9.]/g, '');

  //   // Allow only one dot
  //   const firstDotIndex = newValue.indexOf('.');
  //   if (firstDotIndex !== -1) {
  //     // Keep only first dot, remove other dots
  //     const beforeDot = newValue.slice(0, firstDotIndex + 1);
  //     const afterDot = newValue.slice(firstDotIndex + 1).replace(/\./g, '');
  //     newValue = beforeDot + afterDot;

  //     // Limit to 2 digits after decimal
  //     const decimalPart = afterDot.slice(0, 2);
  //     newValue = beforeDot + decimalPart;
  //   }

  //   // If value didn't change, just return
  //   if (newValue === value) {
  //     return;
  //   }

  //   // Calculate how many characters were removed before cursor
  //   let charsRemovedBeforeCursor = 0;
  //   for (let i = 0; i < selectionStart; i++) {
  //     if (value[i] !== newValue[i]) {
  //       charsRemovedBeforeCursor++;
  //     }
  //   }

  //   input.value = newValue;

  //   // Restore cursor position adjusted for removed chars
  //   const newCursorPos = Math.max(selectionStart - charsRemovedBeforeCursor, 0);
  //   input.setSelectionRange(newCursorPos, newCursorPos);

  //   // Update form control value without triggering event
  //   const control = this.form.get(field.name);
  //   if (control) {
  //     control.setValue(newValue, { emitEvent: false });
  //   }
  // }
  onNumberInput(event: any, field: any) {
    const input = event.target as HTMLInputElement;
    const originalValue = input.value;
    const cursorPosition = input.selectionStart || 0;

    let value = originalValue;

    if (field.config?.step === 'any') {
      // Allow digits + one dot and max 2 decimals
      value = value.replace(/[^0-9.]/g, '');

      const parts = value.split('.');
      if (parts.length > 2) {
        value = parts[0] + '.' + parts.slice(1).join('');
      }

      if (parts[1]?.length > 2) {
        value = parts[0] + '.' + parts[1].substring(0, 2);
      }

    } else {
      // Block decimals completely
      value = value.replace(/[^0-9]/g, '');
    }

    // Update the value in control and input
    if (value !== originalValue) {
      const diff = originalValue.length - value.length;
      const newCursorPos = cursorPosition - diff;

      const control = this.form.get(field.name);
      if (control) {
        control.setValue(value, { emitEvent: false });
      }

      setTimeout(() => {
        input.setSelectionRange(newCursorPos, newCursorPos);
      });
    }
  }
  onNumberKeydown(event: KeyboardEvent, field: any): void {
    // If decimals are not allowed and user presses '.', prevent it
    if (field.config?.step !== 'any' && event.key === '.') {
      event.preventDefault();
    }
  }


  loadDynamicOptions() {
    // Handle both grouped and flat field structures
    let fieldsToProcess: any[] = [];
    if (this.fields && this.fields.length > 0 && this.fields[0].group) {
      // Grouped structure - flatten for processing
      fieldsToProcess = this.flattenGroupedFields(this.fields);
    } else {
      // Flat structure
      fieldsToProcess = this.fields;
    }

    fieldsToProcess.forEach(field => {
      if (
        (field.config?.type === 'select' || field.config?.type === 'multi-select') &&
        field.options
      ) {
        if (field.options.type !== 'dependent') {
          // Only load options if we don't already have them
          if (!this.fieldOptions[field.name] || this.fieldOptions[field.name].length === 0) {
            this.dynamicOptionsService.getOptions(field.options).subscribe(options => {
              this.fieldOptions[field.name] = options;
            });
          }
        }
      }
    });

    // Process tabular field columns
    this.tabularFields.forEach(tabularField => {
      if (tabularField.config?.tabular?.columns) {
        tabularField.config.tabular.columns.forEach((column: any) => {
          if ((column.type === 'select' || column.type === 'multi-select') && column.options) {
            // Skip dependent fields - they will be handled by setupDependentFields
            if (column.options.type === 'dynamic' && column.options.type !== 'dependent') {
              const fieldName = `tabular_${tabularField.name}_${column.name}`;
              // Only load options if we don't already have them
              if (!this.fieldOptions[fieldName] || this.fieldOptions[fieldName].length === 0) {
                this.dynamicOptionsService.getOptions(column.options).subscribe(options => {
                  this.fieldOptions[fieldName] = options;
                });
              }
            }
          }
        });
      }
    });
  }
  setupDependentFields() {

    // Handle both grouped and flat field structures
    let fieldsToProcess: any[] = [];
    if (this.fields && this.fields.length > 0 && this.fields[0].group) {
      // Grouped structure - flatten for processing
      // Use skipShowWhenCheck: true for dependency setup so all dependent fields are processed
      fieldsToProcess = this.flattenGroupedFields(this.fields, true);
    } else {
      // Flat structure
      fieldsToProcess = this.fields;
    }

    // Process main form dependent fields
    fieldsToProcess.forEach(field => {
      if (field.options?.type === 'dependent' && field.options?.parentField) {
        this.setupDependentField(field);
      }
    });

    // Process tabular form dependent fields
    this.tabularFields?.forEach(tabularField => {
      if (tabularField.config?.tabular?.columns) {
        tabularField.config.tabular.columns.forEach((column: any) => {
          if (column.options?.type === 'dependent' && column.options?.parentField) {
            // For tabular fields, we need to handle dependencies differently
            this.setupTabularDependentField(column, tabularField.name);
          }
        });
      }
    });



    // Setup bidirectional field synchronization for fields with the same syncKey
    this.setupBidirectionalFieldSync(fieldsToProcess);
  }

  /**
   * Setup dependent field for main form fields
   */
  private setupDependentField(field: any) {
    console.log('Setting up dependent field:', field.name, 'parentField:', field.options?.parentField);
    const parentField = field.options.parentField;
    const parentControl = this.form.get(parentField);

    if (parentControl) {
      parentControl.valueChanges.subscribe(parentValue => {
        if (parentValue) {
          // Always reload dependent options when parent value changes
          this.loadDependentOptions(field, parentValue);
        } else {
          this.fieldOptions[field.name] = [];
          this.form.get(field.name)?.setValue('', { emitEvent: false });
        }
      });

      const initialParentValue = parentControl.value;
      const currentChildValue = this.form.get(field.name)?.value;
      if (initialParentValue) {
        // Only load dependent options if we don't already have them
        if (!this.fieldOptions[field.name] || this.fieldOptions[field.name].length === 0) {
          this.loadDependentOptions(field, initialParentValue, currentChildValue);
        }
      }

      if (initialParentValue && currentChildValue) {
        // Only load dependent options if we don't already have them
        if (!this.fieldOptions[field.name] || this.fieldOptions[field.name].length === 0) {
          this.loadDependentOptions(field, initialParentValue, currentChildValue);
        }
      }
    }
  }

  /**
   * Setup dependent field for tabular form columns
   */
  private setupTabularDependentField(column: any, tabularFieldName: string) {
    const parentField = column.options.parentField;

    // For tabular fields, the parent field might be in the main form or in the same tabular form
    let parentControl = this.form.get(parentField);

    if (parentControl) {
      // Parent field is in main form
      parentControl.valueChanges.subscribe(parentValue => {
        if (parentValue) {
          const fieldName = `tabular_${tabularFieldName}_${column.name}`;
          // Always reload dependent options when parent value changes
          this.loadDependentOptions(column, parentValue, null, fieldName);
        }
      });

      // Handle initial value
      const initialParentValue = parentControl.value;
      if (initialParentValue) {
        const fieldName = `tabular_${tabularFieldName}_${column.name}`;
        if (!this.fieldOptions[fieldName] || this.fieldOptions[fieldName].length === 0) {
          this.loadDependentOptions(column, initialParentValue, null, fieldName);
        }
      }
    } else {
      // Parent field is in the same tabular form - set up tabular form dependency
      this.setupTabularFormDependency(column, tabularFieldName, parentField);
    }
  }

  /**
   * Setup dependency between columns in the same tabular form
   */
  private setupTabularFormDependency(column: any, tabularFieldName: string, parentField: string) {
    // Set up the dependency listener on the tabular form
    const tabularField = this.tabularFields.find(f => f.name === tabularFieldName);
    if (tabularField && tabularField.config?.tabular?.columns) {
      const parentColumn = tabularField.config.tabular.columns.find((col: any) => col.name === parentField);
      if (parentColumn) {
        // Store the dependency information
        if (!this.tabularDependencies) {
          this.tabularDependencies = new Map();
        }
        this.tabularDependencies.set(`${tabularFieldName}_${column.name}`, {
          parentField,
          column,
          tabularFieldName
        });

        // Set up the actual dependency listener on the tabular form
        this.setupTabularFormColumnDependency(tabularFieldName, parentField, column);
      }
    }
  }

  /**
   * Set up dependency listener for columns within the same tabular form
   */
  private setupTabularFormColumnDependency(tabularFieldName: string, parentField: string, dependentColumn: any) {
    // Get the tabular form
    const tabularForm = this.tabularForms[tabularFieldName];
    if (!tabularForm) {
      // If form doesn't exist yet, wait for it to be created
      setTimeout(() => {
        this.setupTabularFormColumnDependency(tabularFieldName, parentField, dependentColumn);
      }, 100);
      return;
    }

    // Get the parent field control from the tabular form
    const parentControl = tabularForm.get(parentField);
    if (!parentControl) {
      return;
    }

    // Subscribe to value changes of the parent field in the tabular form
    parentControl.valueChanges.subscribe(parentValue => {
      if (parentValue) {
        const fieldName = `tabular_${tabularFieldName}_${dependentColumn.name}`;
        // Always reload dependent options when parent value changes
        this.loadDependentOptions(dependentColumn, parentValue, null, fieldName);
      } else {
        // Clear options when parent value is empty
        const fieldName = `tabular_${tabularFieldName}_${dependentColumn.name}`;
        this.fieldOptions[fieldName] = [];
      }
    });

    // Handle initial value if it exists
    const initialParentValue = parentControl.value;
    if (initialParentValue) {
      const fieldName = `tabular_${tabularFieldName}_${dependentColumn.name}`;
      if (!this.fieldOptions[fieldName] || this.fieldOptions[fieldName].length === 0) {
        this.loadDependentOptions(dependentColumn, initialParentValue, null, fieldName);
      }
    }
  }

  /**
   * Generic method to setup bidirectional synchronization between fields with the same syncKey
   * This replaces the hardcoded setupUomFieldSync method and works for any fields that need bidirectional sync
   */
  private setupBidirectionalFieldSync(fields: any[]) {
    // Group fields by syncKey
    const syncGroups = new Map<string, string[]>();

    fields.forEach(field => {
      if (field.syncKey && field.syncKey !== '') {
        if (!syncGroups.has(field.syncKey)) {
          syncGroups.set(field.syncKey, []);
        }
        syncGroups.get(field.syncKey)!.push(field.name);
      }
    });

    // Setup bidirectional sync for each group with more than one field
    syncGroups.forEach((fieldNames, syncKey) => {
      if (fieldNames.length > 1) {
        this.setupBidirectionalSyncForGroup(fieldNames, syncKey);
      }
    });
  }

  /**
   * Setup bidirectional synchronization for a group of fields
   */
  private setupBidirectionalSyncForGroup(fieldNames: string[], syncKey: string) {
    const controls = fieldNames.map(name => this.form.get(name)).filter(control => control !== null);

    if (controls.length < 2) {
      return; // Need at least 2 controls for bidirectional sync
    }

    // Setup sync for each control
    controls.forEach((control, index) => {
      if (control) {
        control.valueChanges.subscribe(value => {
          if (value) {
            // Sync this value to all other controls in the group
            controls.forEach((otherControl, otherIndex) => {
              if (otherIndex !== index && otherControl && otherControl?.value !== value) {
                otherControl?.setValue(value);
              }
            });
          }
        });
      }
    });
  }


  loadDependentOptions(field: any, parentValue: string, childValue?: any, fieldName?: string) {
    console.log('loadDependentOptions called for field:', field.name, 'parentValue:', parentValue, 'hasDynamicEndpoints:', !!field.options?.dynamicEndpoints);

    let filterValue = '';
    let payloadKey = 'codeType';

    // Special handling for componentType dependent fields (keep existing logic)
    if (field.options?.parentField === 'componentType') {
      if (field.name === 'moduleName') {
        if (parentValue === 'Sub-Module') {
          filterValue = 'Module';
        } else if (parentValue === 'Component') {
          filterValue = 'Sub-Module';
        } else if (parentValue === 'Sub-Component') {
          filterValue = 'Component';
        } else if (parentValue === 'Module') {
          filterValue = 'Module';
        }
      } else if (field.name === 'componentName') {
        filterValue = parentValue;
      } else if (field.name === 'parentId') {
        payloadKey = 'componentType';
        if (parentValue === 'Sub-Module') {
          filterValue = 'Module';
        } else if (parentValue === 'Component') {
          filterValue = 'Sub-Module';
        } else if (parentValue === 'Sub-Component') {
          filterValue = 'Component';
        } else if (parentValue === 'Module') {
          filterValue = 'Module';
        }
      }
    } else {
      // Dynamic handling for all other dependent fields
      // Use the parent field name as the payload key and parent value as filter
      payloadKey = field.options?.parentField || 'codeType';
      filterValue = parentValue;
    }



    // Check if this field has dynamic endpoints configuration OR endpoint is 'dynamic'
    if (field.options?.dynamicEndpoints || field.options?.endpoint === 'dynamic') {
      // Use the new method for dynamic endpoints
      this.dynamicOptionsService.getDependentOptionsWithDynamicEndpoints(
        field.options,
        filterValue,
        payloadKey,
        parentValue
      ).subscribe(options => {
        // Use provided fieldName for tabular fields, otherwise use field.name
        const targetFieldName = fieldName || field.name;
        this.fieldOptions[targetFieldName] = options;

        // Update the field's optionLabel and optionValue to match the dynamic endpoint configuration
        if (field.options?.dynamicEndpoints && parentValue) {
          const dynamicConfig = field.options.dynamicEndpoints[parentValue];
          if (dynamicConfig) {
            field.options.optionLabel = dynamicConfig.optionLabel;
            field.options.optionValue = dynamicConfig.optionValue;
          }
        }

        // For tabular fields, we don't need to set form control values
        if (!fieldName) {
          const control = this.form.get(field?.name);
          if (control && childValue) {
            // Try to find a matching option
            const matchingOption = options?.find(o =>
              o?.id === childValue ||
              o?.codeValue === childValue ||
              o?.value === childValue ||
              o?.componentName === childValue ||
              o?.name === childValue ||
              o?.parentId === childValue  // Add this for parentId field
            );

            if (matchingOption) {
              // For parentId field, we need to set the option's id, not the parentId
              let valueToSet = childValue;
              if (field?.name === 'parentId') {
                valueToSet = matchingOption?.id;
              }

              control?.setValue(valueToSet, { emitEvent: false });
            } else {
              control?.setValue('', { emitEvent: false });
            }
          }
        }
      });
    } else {
      // Use existing method for regular dependent options
      this.dynamicOptionsService.getDependentOptions(field.options, filterValue, payloadKey)
        .subscribe(options => {
          // Use provided fieldName for tabular fields, otherwise use field.name
          const targetFieldName = fieldName || field.name;
          this.fieldOptions[targetFieldName] = options;

          // For tabular fields, we don't need to set form control values
          if (!fieldName) {
            const control = this.form.get(field?.name);
            if (control && childValue) {
              // Try to find a matching option
              const matchingOption = options?.find(o =>
                o?.id === childValue ||
                o?.codeValue === childValue ||
                o?.value === childValue ||
                o?.componentName === childValue ||
                o?.name === childValue ||
                o?.parentId === childValue  // Add this for parentId field
              );

              if (matchingOption) {
                // For parentId field, we need to set the option's id, not the parentId
                let valueToSet = childValue;
                if (field?.name === 'parentId') {
                  valueToSet = matchingOption?.id;
                }

                control?.setValue(valueToSet, { emitEvent: false });
              } else {
                control?.setValue('', { emitEvent: false });
              }
            }
          }
        });
    }
  }



  getFieldOptions(fieldName: string): any[] {
    return this.fieldOptions[fieldName] || [];
  }

  getGridColumnSpan(field: any): string {
    if (!field?.colClass) return 'span 3';

    const colClass = field?.colClass;

    if (colClass?.includes('col-span-12')) return 'span 12';
    if (colClass?.includes('col-span-6')) return 'span 6';
    if (colClass?.includes('col-span-4')) return 'span 4';
    if (colClass?.includes('col-span-3')) return 'span 3';
    if (colClass?.includes('col-span-2')) return 'span 2';
    if (colClass?.includes('col-span-1')) return 'span 1';

    if (colClass?.includes('w-full')) return 'span 12';
    if (colClass?.includes('w-1/2')) return 'span 6';
    if (colClass?.includes('w-1/3')) return 'span 4';
    if (colClass?.includes('w-1/4')) return 'span 3';

    return 'span 3';
  }



  evaluateShowWhen(condition: any, formValue: any): boolean {

    // Add null check for condition
    if (!condition || typeof condition !== 'object') {
      return true; // Default: show the field if condition cannot be evaluated
    }

    // Add null check for formValue
    if (!formValue || typeof formValue !== 'object') {
      return true; // Default: show the field if formValue cannot be evaluated
    }

    // Validate condition structure
    if ('anyOf' in condition) {
      if (!Array.isArray(condition.anyOf)) {
        return true;
      }
      return condition.anyOf?.some((cond: any) => this.evaluateShowWhen(cond, formValue));
    }

    if ('allOf' in condition) {
      if (!Array.isArray(condition.allOf)) {
        return true;
      }
      return condition.allOf?.every((cond: any) => this.evaluateShowWhen(cond, formValue));
    }

    if ('noneOf' in condition) {
      if (!Array.isArray(condition.noneOf)) {
        return true;
      }
      return condition.noneOf?.every((cond: any) => !this.evaluateShowWhen(cond, formValue));
    }

    if ('isSet' in condition) {
      if (typeof condition.field !== 'string') {
        return true;
      }
      return !!formValue[condition.field];
    }

    if ('minLength' in condition) {
      if (typeof condition.field !== 'string' || typeof condition.minLength !== 'number') {
        return true;
      }
      const val = formValue[condition.field];
      return typeof val === 'string' && val.length >= condition.minLength;
    }

    // ✅ THIS is the missing part — check for a specific field value
    if ('field' in condition && 'value' in condition) {
      if (typeof condition.field !== 'string') {
        return true;
      }

      const fieldValue = formValue[condition.field];
      const expectedValue = condition.value;

      // Additional safety check for field value
      if (fieldValue === undefined || fieldValue === null) {
        return false; // Hide the field if the referenced field has no value
      }

      return Array.isArray(expectedValue)
        ? expectedValue?.includes(fieldValue)
        : expectedValue === fieldValue;
    }

    return true; // Default: show the field if condition cannot be evaluated
  }

  getGroupedFields(fields: any[]): any[] {
    // Return grouped fields if available, otherwise return empty array
    if (fields && fields.length > 0 && fields[0].group) {
      return fields;
    }
    return [];
  }
  private flattenGroupedFields(groupedFields: any[], skipShowWhenCheck: boolean = false): any[] {

    // Validate input
    if (!groupedFields || !Array.isArray(groupedFields)) {
      return [];
    }

    const flattened: any[] = [];
    groupedFields.forEach((group, groupIndex) => {

      // Validate group structure
      if (!group || typeof group !== 'object') {
        return;
      }

      if (!group.fields || !Array.isArray(group.fields)) {
        return;
      }

      group?.fields?.forEach((field: any, fieldIndex: number) => {

        // Validate field structure
        if (!field || typeof field !== 'object') {
          return;
        }

        if (!field.hidden) {
          // During initial form building, skip showWhen checks since form is not yet available
          if (skipShowWhenCheck || !field.showWhen || !this.form || this.evaluateShowWhen(field.showWhen, this.form.getRawValue())) {
            flattened.push(field);
          }
        }
      });
    });
    return flattened;
  }
  private setupGeoAutoFill() {
    const geofencingControl = this.form?.get('Geofencing');
    const locationNameControl = this.form?.get('locationName');

    const fromGeoTypeControl = this.form.get('fromGeoType');
    const fromGeoNameControl = this.form.get('fromGeoName');
    const toGeoTypeControl = this.form.get('toGeoType');
    const toGeoNameControl = this.form.get('toGeoName');

    const safeSet = (key: string, val: any) => {
      const ctrl = this.form.get(key);
      if (ctrl) {
        ctrl.setValue(val ?? '', { emitEvent: true });
        ctrl.updateValueAndValidity({ emitEvent: true });
      }
    };

    const fillFromLocationName = (name: string, latKey: string, lngKey: string, linkKey?: string) => {
      console.log(`🚀 fillFromLocationName called with:`, { name, latKey, lngKey, linkKey });

      if (!name?.trim()) {
        console.log(`⚠️ Empty name provided, clearing fields:`, { latKey, lngKey, linkKey });
        safeSet(latKey, '');
        safeSet(lngKey, '');
        if (linkKey) safeSet(linkKey, '');
        return;
      }

      console.log(`🌍 Fetching coordinates for: ${name} -> ${latKey}, ${lngKey}`);

      this.dynamicOptionsService.getGeoFromLocationName(name).subscribe((res: any) => {
        console.log(`📡 API Response for ${name}:`, res);

        // Handle different possible response structures
        let lat = '';
        let lng = '';
        let formatted = '';

        if (res?.location?.lat && res?.location?.lng) {
          // Standard structure: res.data.location.lat/lng
          lat = res.location.lat;
          lng = res.location.lng;
          formatted = res.formattedAddress || '';
        } else if (res?.lat && res?.lng) {
          // Alternative structure: res.data.lat/lng
          lat = res.lat;
          lng = res.lng;
          formatted = res.formattedAddress || res.address || '';
        } else if (res?.data?.location?.lat && res?.data?.location?.lng) {
          // Nested structure: res.data.data.location.lat/lng
          lat = res.data.location.lat;
          lng = res.data.location.lng;
          formatted = res.data.formattedAddress || res.data.address || '';
        } else if (res?.data?.lat && res?.data?.lng) {
          // Another alternative: res.data.data.lat/lng
          lat = res.data.lat;
          lng = res.data.lng;
          formatted = res.data.formattedAddress || res.data.address || '';
        }

        console.log(`📍 Coordinates extracted for ${name}:`, { lat, lng, formatted });

        safeSet(latKey, lat);
        safeSet(lngKey, lng);

        console.log(`📍 Coordinates set for ${name}:`, { lat, lng, latKey, lngKey });

        if (linkKey) {
          let link = '';
          if (lat && lng) link = `https://www.google.com/maps?q=${lat},${lng}`;
          else if (formatted) link = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formatted)}`;
          safeSet(linkKey, link);
        }

        // Trigger distance calculation after coordinates are set
        setTimeout(() => {
          console.log('🔄 Triggering distance calculation after coordinate update');
          console.log('📍 Current form state before calculation:');
          console.log('  - fromGoogleLocLatitude:', this.form.get('fromGoogleLocLatitude')?.value);
          console.log('  - fromGoogleLocLongitude:', this.form.get('fromGoogleLocLongitude')?.value);
          console.log('  - toGoogleLocLatitude:', this.form.get('toGoogleLocLatitude')?.value);
          console.log('  - toGoogleLocLongitude:', this.form.get('toGoogleLocLongitude')?.value);

          // Only trigger if both from and to coordinates are available
          const fromLat = this.form.get('fromGoogleLocLatitude')?.value;
          const fromLng = this.form.get('fromGoogleLocLongitude')?.value;
          const toLat = this.form.get('toGoogleLocLatitude')?.value;
          const toLng = this.form.get('toGoogleLocLongitude')?.value;

          if (fromLat && fromLng && toLat && toLng) {
            console.log('✅ All coordinates available, triggering distance calculation');
            this.manualTriggerDistanceCalculation();
          } else {
            console.log('⚠️ Not all coordinates available yet, skipping distance calculation');
          }
        }, 500);
      });
    };

    // 👇 Logic for old Location Master
    if (geofencingControl && locationNameControl) {
      const sub1 = geofencingControl.valueChanges.subscribe((val: any) => {
        if (val !== 'YES') {
          ['latitude', 'longitude', 'googleLocation'].forEach(f => safeSet(f, ''));
          return;
        }
        fillFromLocationName(locationNameControl.value, 'latitude', 'longitude', 'googleLocation');
      });

      const sub2 = locationNameControl.valueChanges.pipe(debounceTime(1000)).subscribe(val => {
        if (geofencingControl.value === 'YES') {
          fillFromLocationName(val, 'latitude', 'longitude', 'googleLocation');
        }
      });

      this.subscriptions.push(sub1, sub2);

      if (geofencingControl.value === 'YES' && locationNameControl.value) {
        fillFromLocationName(locationNameControl.value, 'latitude', 'longitude', 'googleLocation');
      }
    }

    // 👇 Logic for Transport Route
    if (fromGeoTypeControl && fromGeoNameControl && toGeoTypeControl && toGeoNameControl) {
      const sub3 = fromGeoNameControl.valueChanges.pipe(debounceTime(500)).subscribe(val => {
        fillFromLocationName(val, 'fromGoogleLocLatitude', 'fromGoogleLocLongitude');
      });

      const sub4 = fromGeoTypeControl.valueChanges.subscribe(() => {
        fromGeoNameControl.setValue('');
        safeSet('fromGoogleLocLatitude', '');
        safeSet('fromGoogleLocLongitude', '');
      });

      const sub5 = toGeoNameControl.valueChanges.pipe(debounceTime(500)).subscribe(val => {
        fillFromLocationName(val, 'toGoogleLocLatitude', 'toGoogleLocLongitude');
      });

      const sub6 = toGeoTypeControl.valueChanges.subscribe(() => {
        toGeoNameControl.setValue('');
        safeSet('toGoogleLocLatitude', '');
        safeSet('toGoogleLocLongitude', '');
      });

      this.subscriptions.push(sub3, sub4, sub5, sub6);

      // Initial fill if values exist
      if (fromGeoNameControl.value) {
        fillFromLocationName(fromGeoNameControl.value, 'fromGoogleLocLatitude', 'fromGoogleLocLongitude');
      }
      if (toGeoNameControl.value) {
        fillFromLocationName(toGeoNameControl.value, 'toGoogleLocLatitude', 'toGoogleLocLongitude');
      }
    }
  }
  private setupDistanceTimeAutoFill() {
    // Look for common field name patterns for coordinates
    const fromLatCtrl = this.form.get('fromGoogleLocLatitude') || this.form.get('fromLatitude') || this.form.get('fromLat');
    const fromLngCtrl = this.form.get('fromGoogleLocLongitude') || this.form.get('fromLongitude') || this.form.get('fromLng');
    const toLatCtrl = this.form.get('toGoogleLocLatitude') || this.form.get('toLatitude') || this.form.get('toLat');
    const toLngCtrl = this.form.get('toGoogleLocLongitude') || this.form.get('toLongitude') || this.form.get('toLng');

    // Look for common field name patterns for transport mode
    const modeCtrl = this.form.get('transportModeId') || this.form.get('transportMode') || this.form.get('mode');

    // Look for common field name patterns for distance and time fields
    const distanceField = this.form.get('googleKm') || this.form.get('distance') || this.form.get('km') || this.form.get('kilometers');
    const hoursField = this.form.get('t_hrs') || this.form.get('hours') || this.form.get('hrs') || this.form.get('durationHours');
    const daysField = this.form.get('t_days') || this.form.get('days') || this.form.get('durationDays');

    // Check if we have the required controls
    if (!fromLatCtrl || !fromLngCtrl || !toLatCtrl || !toLngCtrl) {
      console.log('⚠️ Distance/Time auto-fill: Missing coordinate controls');
      console.log('  - fromLatCtrl:', !!fromLatCtrl, 'fromLatCtrl?.value:', fromLatCtrl?.value);
      console.log('  - fromLngCtrl:', !!fromLngCtrl, 'fromLngCtrl?.value:', fromLngCtrl?.value);
      console.log('  - toLatCtrl:', !!toLatCtrl, 'toLatCtrl?.value:', toLatCtrl?.value);
      console.log('  - toLngCtrl:', !!toLngCtrl, 'toLngCtrl?.value:', toLngCtrl?.value);
      return;
    }

    if (!distanceField || !hoursField || !daysField) {
      console.log('⚠️ Distance/Time auto-fill: Missing distance/time fields');
      console.log('  - distanceField:', !!distanceField);
      console.log('  - hoursField:', !!hoursField);
      console.log('  - daysField:', !!daysField);
      return;
    }

    console.log('✅ Distance/Time auto-fill setup complete with controls:');
    console.log('  - Coordinate controls found and subscribed');
    console.log('  - Distance/Time fields found and ready');

    const updateDistance = () => {
      const fromLat = fromLatCtrl?.value;
      const fromLng = fromLngCtrl?.value;
      const toLat = toLatCtrl?.value;
      const toLng = toLngCtrl?.value;
      const mode = modeCtrl?.value || 'Road'; // Default to driving if no mode specified

      console.log('🔄 Distance calculation triggered with coordinates:', { fromLat, fromLng, toLat, toLng, mode });

      if (!fromLat || !fromLng || !toLat || !toLng) {
        console.log('⚠️ Skipping Distance API: missing coordinates');
        return;
      }

      const origins = `${fromLat},${fromLng}`;
      const destinations = `${toLat},${toLng}`;

      console.log('📡 Hitting Distance API with:', { origins, destinations, mode });

      this.dynamicOptionsService.getKilometers(origins, destinations, mode).subscribe({
        next: (res) => {
          console.log('✅ Distance API success:', res);
          console.log('🔍 Raw response structure:', {
            hasData: !!res?.data,
            hasDistance: !!res?.data?.distance,
            hasDuration: !!res?.data?.duration,
            distanceKeys: res?.data?.distance ? Object.keys(res.data.distance) : 'No distance',
            durationKeys: res?.data?.duration ? Object.keys(res.data.duration) : 'No duration',
            fullDistance: res?.data?.distance,
            fullDuration: res?.data?.duration
          });

          const km = res?.distance?.kilometers ?? res?.data?.distance?.kilometers ?? 0;
          const hrs = (res?.duration?.value ?? res?.data?.duration?.value ?? 0) / 3600;
          const days = Math.floor(hrs / 24);

          console.log('🔍 Parsed values:', {
            rawKm: res?.distance?.kilometers ?? res?.data?.distance?.kilometers,
            rawDurationValue: res?.duration?.value ?? res?.data?.duration?.value,
            calculatedKm: km,
            calculatedHrs: hrs,
            calculatedDays: days
          });

          // Look for common field name patterns for distance and time fields
          const distanceField = this.form.get('googleKm') || this.form.get('distance') || this.form.get('km') || this.form.get('kilometers');
          const hoursField = this.form.get('t_hrs') || this.form.get('hours') || this.form.get('hrs') || this.form.get('durationHours');
          const daysField = this.form.get('t_days') || this.form.get('days') || this.form.get('durationDays');

          console.log('🔍 Found fields:', {
            distanceField: !!distanceField,
            hoursField: !!hoursField,
            daysField: !!daysField,
            distanceFieldName: distanceField ? 'Found' : 'Not found',
            hoursFieldName: hoursField ? 'Found' : 'Not found',
            daysFieldName: daysField ? 'Found' : 'Not found'
          });

          // Update distance field
          if (distanceField) {
            distanceField.setValue(km, { emitEvent: false });
            console.log(`✅ Updated distance field with value: ${km}`);
          } else {
            console.log('❌ Distance field not found');
          }

          // Update hours field
          if (hoursField) {
            hoursField.setValue(Math.round(hrs), { emitEvent: false });
            console.log(`✅ Updated hours field with value: ${Math.round(hrs)}`);
          } else {
            console.log('❌ Hours field not found');
          }

          // Update days field
          if (daysField) {
            daysField.setValue(days, { emitEvent: false });
            console.log(`✅ Updated days field with value: ${days}`);
          } else {
            console.log('❌ Days field not found');
          }

          console.log('✅ Updated distance/time fields:', { km, hours: Math.round(hrs), days });
        },
        error: (err) => {
          console.error('❌ Distance API error', err);
        }
      });
    };

    // Subscribe to changes in coordinate fields
    const subscriptions = [
      fromLatCtrl.valueChanges.subscribe(updateDistance),
      fromLngCtrl.valueChanges.subscribe(updateDistance),
      toLatCtrl.valueChanges.subscribe(updateDistance),
      toLngCtrl.valueChanges.subscribe(updateDistance)
    ];

    // Also subscribe to transport mode changes if available
    if (modeCtrl) {
      subscriptions.push(modeCtrl.valueChanges.subscribe(updateDistance));
    }

    // Add all subscriptions to the main subscriptions array
    this.subscriptions.push(...subscriptions);

    // Initial calculation if coordinates are already set
    if (fromLatCtrl.value && fromLngCtrl.value && toLatCtrl.value && toLngCtrl.value) {
      console.log('🚀 Initial distance calculation');
      updateDistance();
    }
  }



  fillLatLng(locationData: any) {
    console.log('[fillLatLng] called with:', locationData);

    const { geoType, geoValue, name, latCtrlPath, lngCtrlPath } = locationData;

    console.log(`[fillLatLng] geoType: ${geoType}, geoValue: ${geoValue}, name: ${name}`);
    console.log(`[fillLatLng] latCtrlPath: ${latCtrlPath}, lngCtrlPath: ${lngCtrlPath}`);

    // Try to get latitude control
    const latControl = this.getControlByPath(latCtrlPath);
    console.log('[fillLatLng] Latitude control:', latControl);

    // Try to get longitude control
    const lngControl = this.getControlByPath(lngCtrlPath);
    console.log('[fillLatLng] Longitude control:', lngControl);

    if (!latControl || !lngControl) {
      console.warn(`[fillLatLng] Latitude or Longitude control missing for paths: ${latCtrlPath} ${lngCtrlPath}`);
      return;
    }

    // Assuming locationData contains a location object with lat/lng
    if (locationData.location) {
      console.log('[fillLatLng] Location data received:', locationData.location);

      const { lat, lng } = locationData.location;

      if (lat && lng) {
        console.log(`[fillLatLng] Setting latitude to ${lat} and longitude to ${lng}`);
        latControl.setValue(lat);
        lngControl.setValue(lng);
      } else {
        console.warn('[fillLatLng] Latitude or Longitude missing in location object');
      }
    } else {
      console.warn('[fillLatLng] Location object missing in data');
    }
  }

  // Helper function to get control by path safely
  getControlByPath(path: string) {
    // This depends on how your form/group is structured
    // Example assuming a nested FormGroup structure:
    const parts = path.split('.');
    let control = this.formGroup; // or whatever your root FormGroup is

    for (const part of parts) {
      if (control && control.get) {
        control = control.get(part);
      } else {
        console.warn(`[getControlByPath] Control not found at part: ${part}`);
        return null;
      }
    }
    return control;
  }




  private setupSyncFields() {
    // Ensure form is available before processing
    if (!this.form) {
      return;
    }

    // Object to group field names by their syncKey
    const syncGroups: Record<string, string[]> = {};

    // Group fields based on syncKey or synckey (to support both naming conventions)
    this.fields.forEach(f => {
      const key = (f as any)?.syncKey ? (f as any)?.syncKey : (f as any)?.synckey;
      if (key) {
        syncGroups[key] = syncGroups[key] ? syncGroups[key] : [];
        syncGroups[key].push(f.name);
      }
    });

    // For each group of fields sharing the same syncKey
    Object.values(syncGroups).forEach(fieldNames => {
      fieldNames.forEach(sourceName => {
        const sourceControl = this.form.get(sourceName);
        if (!sourceControl) {
          return;
        }

        // Subscribe to value changes of the source field
        const sub = sourceControl.valueChanges.subscribe(value => {
          try {
            // For each other field in the same sync group
            fieldNames.forEach(targetName => {
              if (targetName === sourceName) return; // skip syncing with itself

              const targetControl = this.form.get(targetName);
              if (!targetControl) {
                return;
              }

              // Only update if target value is different from source value
              if (targetControl?.value !== value) {
                const targetField = this.fields.find(f => f?.name === targetName);
                const type = targetField?.config?.type ?? '';

                // Use ternary operator for type check and setValue call
                type === 'select'
                  ? targetControl.setValue(value, { emitEvent: false })
                  : targetControl.setValue(value, { emitEvent: false });
                // In this case both branches do the same but left here for future extension
              }
            });

            // Also sync with tabular forms that have matching syncKey
            this.syncTabularFields(sourceName, value);
          } catch (error) {
            console.error('Error in sync fields:', error);
          }
        });

        this.subscriptions.push(sub);
      });
    });


  }



  // Sync main form field values with tabular form fields
  private syncTabularFields(sourceFieldName: string, value: any) {
    if (!this.tabularFields || this.tabularFields.length === 0) {
      return;
    }

    this.tabularFields.forEach(tabularField => {
      if (!tabularField.config?.tabular?.columns) {
        return;
      }

      // Find columns in this tabular field that should sync with the source field
      const syncColumns = tabularField.config.tabular.columns.filter((column: any) =>
        column.syncKey === sourceFieldName
      );

      if (syncColumns.length === 0) {
        return;
      }

      const tabularForm = this.tabularForms[tabularField.name];
      if (!tabularForm) {
        return;
      }

      // Get the source field configuration to determine how to display the value
      const sourceField = this.getFieldByName(sourceFieldName);

      // Update all matching columns in the tabular form
      syncColumns.forEach((column: any) => {
        const control = tabularForm.get(column?.name);
        if (control) {
          let displayValue = value;

          // If source field is a select field, get the display value based on optionLabel
          if (sourceField?.config?.type === 'select' && value && this.fieldOptions[sourceFieldName]) {
            const sourceOptions = this.fieldOptions[sourceFieldName];
            const sourceFieldConfig = sourceField?.options || {};
            const optionLabel = sourceFieldConfig?.optionLabel || 'label';
            const optionValue = sourceFieldConfig?.optionValue || 'value';

            const selectedOption = sourceOptions?.find((option: any) => option?.[optionValue] === value);
            if (selectedOption) {
              displayValue = selectedOption?.[optionLabel];
            }
          }

          if (control?.value !== displayValue) {
            control?.setValue(displayValue, { emitEvent: false });
          }
        }
      });

      // Also update existing data in tabularFieldData
      if (this.tabularFieldData[tabularField?.name]) {
        this.tabularFieldData[tabularField?.name] = this.tabularFieldData[tabularField?.name]?.map(item => ({
          ...item,
          ...syncColumns.reduce((acc: any, column: any) => {
            let displayValue = value;

            // If source field is a select field, get the display value
            if (sourceField?.config?.type === 'select' && value && this.fieldOptions[sourceFieldName]) {
              const sourceOptions = this.fieldOptions[sourceFieldName];
              const sourceFieldConfig = sourceField?.options || {};
              const optionLabel = sourceFieldConfig?.optionLabel || 'label';
              const optionValue = sourceFieldConfig?.optionValue || 'value';

              const selectedOption = sourceOptions?.find((option: any) => option?.[optionValue] === value);
              if (selectedOption) {
                displayValue = selectedOption?.[optionLabel];
              }
            }

            acc[column?.name] = displayValue;
            return acc;
          }, {} as any)
        }));
      }
    });
  }


  // Tabular data methods
  // Tabular data methods
  private initializeTabularFields() {
    this.tabularFields = [];
    this.tabularFieldData = {};

    if (this.fields && this.fields.length > 0) {
      this.findTabularFields(this.fields);

      // Initialize tabular forms for each tabular field
      this.tabularFields.forEach(tabularField => {
        const fieldName = tabularField.name;
        this.tabularForms[fieldName] = this.buildTabularForm(fieldName);

        // Initialize data from initialValue if available
        if (this.initialValue && this.initialValue[fieldName]) {
          this.tabularFieldData[fieldName] = [...this.initialValue[fieldName]];
        } else {
          this.tabularFieldData[fieldName] = [];
        }
      });

      // Sync current main form values to tabular forms after initialization
      this.syncCurrentValuesToTabularForms();

      // Setup internal synchronization between fields within tabular forms
      this.setupTabularFormInternalSync();
    }
  }

  // Sync current main form values to all tabular forms
  private syncCurrentValuesToTabularForms() {
    if (!this.form || !this.tabularFields || this.tabularFields.length === 0) {
      return;
    }

    this.tabularFields.forEach(tabularField => {
      if (!tabularField.config?.tabular?.columns) {
        return;
      }

      const tabularForm = this.tabularForms[tabularField.name];
      if (!tabularForm) {
        return;
      }

      // Find columns that should be synchronized
      const syncColumns = tabularField.config.tabular.columns.filter((column: any) =>
        column.syncKey && this.form.get(column.syncKey)
      );

      // Set current values from main form to tabular form
      syncColumns.forEach((column: any) => {
        const mainFormValue = this.form.get(column?.syncKey)?.value;
        if (mainFormValue !== undefined && mainFormValue !== null) {
          const control = tabularForm.get(column?.name);
          if (control) {
            let displayValue = mainFormValue;

            // Get the source field configuration to determine how to display the value
            const sourceField = this.getFieldByName(column?.syncKey);

            // If source field is a select field, get the display value based on optionLabel
            if (sourceField?.config?.type === 'select' && mainFormValue && this.fieldOptions[column?.syncKey]) {
              const sourceOptions = this.fieldOptions[column?.syncKey];
              const sourceFieldConfig = sourceField?.options || {};
              const optionLabel = sourceFieldConfig?.optionLabel || 'label';
              const optionValue = sourceFieldConfig?.optionValue || 'value';

              const selectedOption = sourceOptions?.find((option: any) => option?.[optionValue] === mainFormValue);
              if (selectedOption) {
                displayValue = selectedOption?.[optionLabel];
              }
            }

            control.setValue(displayValue, { emitEvent: false });
          }
        }
      });
    });
  }
  // Setup synchronization between fields within the same tabular form
  private setupTabularFormInternalSync() {
    this.tabularFields.forEach(tabularField => {
      if (!tabularField.config?.tabular?.columns) {
        return;
      }

      // Group columns by syncKey within this tabular form
      const syncGroups = new Map<string, any[]>();

      tabularField.config.tabular.columns.forEach((column: any) => {
        if (column.syncKey) {
          if (!syncGroups.has(column.syncKey)) {
            syncGroups.set(column.syncKey, []);
          }
          syncGroups.get(column.syncKey)!.push(column);
        }
      });

      // Setup bidirectional sync for each group with more than one column
      syncGroups.forEach((columns, syncKey) => {
        if (columns.length > 1) {
          this.setupTabularFormBidirectionalSync(tabularField.name, columns);
        }
      });
    });
  }

  // Setup bidirectional synchronization for columns within the same tabular form
  private setupTabularFormBidirectionalSync(tabularFieldName: string, columns: any[]) {
    const tabularForm = this.tabularForms[tabularFieldName];
    if (!tabularForm) {
      return;
    }

    // Get controls for all columns in the sync group
    const controls = columns.map(column => tabularForm.get(column.name)).filter(control => control !== null);

    if (controls.length < 2) {
      return; // Need at least 2 controls for bidirectional sync
    }

    // Setup sync for each control (using your existing bidirectional pattern)
    controls.forEach((control, index) => {
      if (control) {
        control.valueChanges.subscribe(value => {

          if (value) {
            // Sync this value to all other controls in the group
            controls.forEach((otherControl, otherIndex) => {
              if (otherIndex !== index && otherControl && otherControl?.value !== value) {
                otherControl?.setValue(value, { emitEvent: false });

                // After syncing, trigger dependent field updates for the synced field
                const syncedColumn = columns[otherIndex];
                if (syncedColumn) {
                  // Find dependent columns that depend on this synced field
                  const dependentColumns = this.findDependentColumns(tabularFieldName, syncedColumn.name);
                  dependentColumns.forEach(depColumn => {
                    this.loadDependentOptions(depColumn, value, null, `tabular_${tabularFieldName}_${depColumn.name}`);
                  });
                }
              }
            });

            // Also trigger dependent field updates for the current field that changed
            const currentColumn = columns[index];
            if (currentColumn) {
              const dependentColumns = this.findDependentColumns(tabularFieldName, currentColumn.name);
              dependentColumns.forEach(depColumn => {
                this.loadDependentOptions(depColumn, value, null, `tabular_${tabularFieldName}_${depColumn.name}`);
              });
            }
          }
        });
      }
    });
  }

  // Find columns that depend on a specific parent field
  private findDependentColumns(tabularFieldName: string, parentFieldName: string): any[] {
    const tabularField = this.tabularFields.find(f => f.name === tabularFieldName);
    if (!tabularField?.config?.tabular?.columns) {
      return [];
    }

    return tabularField.config.tabular.columns.filter((column: any) =>
      column.options?.type === 'dependent' && column.options?.parentField === parentFieldName
    );
  }

  // Recursively find tabular fields in nested field structures
  findTabularFields(fields: any[]) {
    if (!fields || !Array.isArray(fields)) return;

    fields.forEach(field => {
      if (field.group && field.fields) {
        // If it's a grouped field, recursively search
        this.findTabularFields(field.fields);
      } else if (field.config && field.config.type === 'tabular') {
        // Found a tabular field
        this.tabularFields.push(field);
      }
    });
  }

  // Initialize tabular data for a specific field
  initializeTabularData(fieldName: string) {
    if (!this.tabularFieldData[fieldName]) {
      this.tabularFieldData[fieldName] = [];
    }
    this.buildTabularForm(fieldName);
  }

  /**
   * Get default values for tabular form fields
   * 
   * Example field configuration for checkbox with default value:
   * {
   *   name: 'isActive',
   *   label: 'Active Status',
   *   type: 'checkbox',
   *   config: {
   *     defaultValue: true  // This will be the default value for the checkbox
   *   }
   * }
   * 
   * @param fieldName - The name of the tabular field
   * @returns Object with default values for each column
   */
  getTabularFormDefaultValues(fieldName: string): any {
    const field = this.tabularFields.find(f => f.name === fieldName);
    const defaults: any = {};

    if (!field || !field.config?.tabular?.columns) return {};

    for (const column of field.config.tabular.columns) {
      switch (column.type) {
        case 'multi-select':
          defaults[column.name] = [];
          break;
        case 'checkbox':
          defaults[column.name] = false;
          break;
        default:
          defaults[column.name] = '';
      }
    }

    return defaults;
  }


  // Build tabular form for a specific field
  private buildTabularForm(fieldName: string): FormGroup {
    const tabularField = this.tabularFields.find(f => f.name === fieldName);
    if (!tabularField || !tabularField.config?.tabular?.columns) {
      return this.fb.group({});
    }

    const formGroup: { [key: string]: any } = {};
    tabularField.config.tabular.columns.forEach((column: any) => {
      const validators = this.buildValidators(column);
      const defaultValue = column.type === 'checkbox'
        ? (column.config?.defaultValue ?? false)
        : '';
      formGroup[column.name] = [defaultValue, validators];
    });

    const form = this.fb.group(formGroup);
    console.log(`Tabular form group for ${fieldName}:`, formGroup['value']);

    return form;
  }



  // Handle adding new row to a specific tabular field
  onTabularAdd(fieldName: string) {
    this.editingIndex = -1;
    this.editingFieldName = fieldName;

    // Reset to default values with emitEvent: false to prevent unnecessary API calls
    const defaultValues = this.getTabularFormDefaultValues(fieldName);
    this.tabularForms[fieldName].reset(defaultValues, { emitEvent: false });

  }

  // Handle editing existing row
  onTabularEdit(item: any, index: number, fieldName: string) {
    this.editingIndex = index;
    this.editingFieldName = fieldName;

    // Use patchValue with emitEvent: false to prevent triggering valueChanges subscriptions
    // that might cause unnecessary API calls
    this.tabularForms[fieldName]?.patchValue(item, { emitEvent: false });
  }

  // Handle saving tabular data
  // onTabularSave(fieldName: string) {

  //   if (!this.tabularFieldData[fieldName]) {
  //     this.tabularFieldData[fieldName] = [];

  //   }


  //   if (this.tabularForms[fieldName].valid) {
  //     const formValue = this.tabularForms[fieldName]?.value;

  //     const convertedValue = this.convertTabularFormValuesToActualValues(fieldName, formValue);

  //     if (this.editingIndex >= 0) {
  //       const updated = [...this.tabularFieldData[fieldName]];
  //       updated[this.editingIndex] = { ...convertedValue };
  //       this.tabularFieldData[fieldName] = updated;
  //     } else {
  //       this.tabularFieldData[fieldName] = [
  //         ...this.tabularFieldData[fieldName],
  //         { ...convertedValue }
  //       ];
  //     }

  //     // Synchronize FormArray with tabular data
  //     this.syncFormArrayWithTabularData(fieldName);

  //     // Reset form
  //     const defaultValues = this.getTabularFormDefaultValues(fieldName);
  //     this.resetTabularForm(fieldName);
  //     this.editingIndex = -1;
  //     this.editingFieldName = '';

  //     // Trigger change detection for submit button validation
  //     this.triggerValidationUpdate();
  //   } else {
  //     Object.keys(this.tabularForms[fieldName].controls)?.forEach(key => {
  //       const control = this.tabularForms[fieldName].get(key);
  //       if (control) {
  //         control.markAsTouched();
  //       }
  //     });
  //   }
  // }
  onTabularSave(fieldName: string) {
    if (!this.tabularFieldData[fieldName]) {
      this.tabularFieldData[fieldName] = [];
    }

    if (this.tabularForms[fieldName].valid) {
      const formValue = this.tabularForms[fieldName]?.value;
      const convertedValue = this.convertTabularFormValuesToActualValues(fieldName, formValue);

      // Duplicate check for serviceNameId
      const tabularField = this.tabularFields.find(f => f.name === fieldName);
      const hasServiceNameColumn = tabularField?.config?.tabular?.columns?.some((col: { name: string; }) => col.name === 'serviceNameId');

      if (hasServiceNameColumn) {
        const isDuplicate = this.tabularFieldData[fieldName].some((row, index) => {
          if (this.editingIndex >= 0 && index === this.editingIndex) return false;
          return row.serviceNameId === convertedValue.serviceNameId;
        });

        if (isDuplicate) {
          this.utilityService.openSnackBar('this service is already added.');
          return;
        }
      }


      if (this.editingIndex >= 0) {
        const updated = [...this.tabularFieldData[fieldName]];
        updated[this.editingIndex] = { ...convertedValue };
        this.tabularFieldData[fieldName] = updated;
      } else {
        this.tabularFieldData[fieldName] = [
          ...this.tabularFieldData[fieldName],
          { ...convertedValue }
        ];
      }

      // Synchronize FormArray with tabular data
      this.syncFormArrayWithTabularData(fieldName);

      // Reset form
      this.resetTabularForm(fieldName);
      this.editingIndex = -1;
      this.editingFieldName = '';

      // Trigger change detection for submit button validation
      this.triggerValidationUpdate();

    } else {
      Object.keys(this.tabularForms[fieldName].controls)?.forEach(key => {
        const control = this.tabularForms[fieldName].get(key);
        if (control) {
          control.markAsTouched();
        }
      });
    }
  }


  // reset tabular form fields properly
  private resetTabularForm(fieldName: string): void {
    const form = this.tabularForms[fieldName];
    if (!form) return;

    const defaultValues = this.getTabularFormDefaultValues(fieldName);
    form.patchValue(defaultValues || {}, { emitEvent: false });

    // Explicitly reset multi-select controls
    this.getTabularColumns({ name: fieldName }).forEach(col => {
      if (col.type === 'multi-select') {
        const control = form.get(col.name);
        control?.setValue([], { emitEvent: false });
      }
    });

    form.markAsPristine();
    form.markAsUntouched();
  }



  // Manually trigger form validation check
  checkTabularFormValidation(fieldName: string): void {
    const form = this.tabularForms[fieldName];
    if (!form) return;

    // Mark all fields as touched to trigger validation
    Object.keys(form.controls).forEach(key => {
      const control = form.get(key);
      if (control) {
        control.markAsTouched();

      }
    });
  }

  // Handle canceling add/edit
  onTabularCancel() {
    if (this.editingFieldName) {
      // Reset to default values with emitEvent: false to prevent unnecessary API calls
      const defaultValues = this.getTabularFormDefaultValues(this.editingFieldName);
      this.tabularForms[this.editingFieldName].reset(defaultValues, { emitEvent: false });
    }
    this.editingIndex = -1;
    this.editingFieldName = '';
  }

  // Handle deleting row
  onTabularDelete(item: any, index: number, fieldName: string) {
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this item?',
      accept: () => {
        this.tabularFieldData[fieldName].splice(index, 1);

        // Synchronize FormArray with tabular data
        this.syncFormArrayWithTabularData(fieldName);

        // Trigger change detection for submit button validation
        this.triggerValidationUpdate();
      }
    });
  }

  // Trigger change detection for validation updates
  private triggerValidationUpdate(): void {
    // Force change detection by triggering a value change on the form
    // This ensures the submit button validation is updated
    setTimeout(() => {
      if (this.form) {
        this.form.updateValueAndValidity({ emitEvent: false });
      }
    }, 0);
  }

  // Handle viewing a row from a specific tabular field
  onTabularView(item: any, index: number, fieldName: string) {
    this.tabularView.emit({ fieldName, data: item, index });
  }

  // Get options for select fields in tabular data
  getTabularFieldOptions(column: any, fieldName: string): any[] {
    const key = `tabular_${fieldName}_${column.name}`;
    let options = this.fieldOptions[key] || [];

    // If this is a dependent field with dynamic endpoints, we need to handle it specially
    if (column.options?.type === 'dependent' && column.options?.dynamicEndpoints) {
      // For now, return the cached options - the dependency should be handled by setupTabularDependentField
      return options;
    }

    return options;
  }

  // Get display value for a table cell
  getTabularFieldValue(item: any, column: any): any {
    if (!item || !column) return '';

    const value = item[column.name];

    if (column.type === 'select' && column.options) {
      return this.getTabularSelectDisplayValue(item, column);
    }

    return value || '';
  }

  // Get display value for select fields in table
  // getTabularSelectDisplayValue(item: any, column: any): string {
  //   if (!item || !column) return '';

  //   const rawValue = item[column.name];
  //   if (!rawValue) return '';

  //   const isMulti = Array.isArray(rawValue);

  //   const getLabel = (value: any): string => {
  //     if (column.options?.type === 'dynamic') {
  //       const fieldName = this.findTabularFieldNameForColumn(column);
  //       const optionsKey = `tabular_${fieldName}_${column.name}`;
  //       const cachedOptions = this.fieldOptions[optionsKey] || [];

  //       const optionValue = column.options?.optionValue || 'value';
  //       const optionLabel = column.options?.optionLabel || 'label';
  //       // Log to debug
  //       console.log(`[DisplayValue] Column: ${column.name}, Value: ${rawValue}`);
  //       console.log(`[DisplayValue] Options:`, Option);
  //       console.log(`[DisplayValue] optionLabel: ${optionLabel}, optionValue: ${optionValue}`);
  //       const match = cachedOptions.find(opt =>
  //         opt[optionValue] === value || opt.id === value || opt.value === value
  //       );
  //       return match ? match[optionLabel] || match.label || match.name || value : value;
  //     } else if (column.options?.data) {
  //       const match = column.options.data.find((opt: { value: any; }) => opt.value === value);
  //       return match ? match.label : value;
  //     }

  //     return value;
  //   };

  //   if (isMulti) {
  //     return rawValue.map(val => getLabel(val)).join(', ');
  //   }

  //   return getLabel(rawValue);
  // }

  getTabularSelectDisplayValue(item: any, column: any): string {
    if (!item || !column) return '';

    const rawValue = item[column.name];
    if (!rawValue) return '';

    const isMulti = Array.isArray(rawValue);

    const getNestedValue = (obj: any, path: string): any => {
      return path.split('.').reduce((acc, key) => acc && acc[key], obj);
    };

    const getLabel = (value: any): string => {
      let options: any[] = [];

      if (column.options?.type === 'dynamic') {
        const fieldName = this.findTabularFieldNameForColumn(column); // This must return correct tabular field name
        const optionsKey = `tabular_${fieldName}_${column.name}`;
        options = this.fieldOptions[optionsKey] || [];
      } else if (Array.isArray(column.options?.data)) {
        options = column.options.data;
      }

      const optionValue = column.options?.optionValue || 'value';
      const optionLabel = column.options?.optionLabel || 'label';

      const match = options.find(opt => getNestedValue(opt, optionValue) === value);
      return match ? getNestedValue(match, optionLabel) : value;
    };

    if (isMulti) {
      return rawValue.map((val: any) => getLabel(val)).join(', ');
    }

    return getLabel(rawValue);
  }





  // Synchronize FormArray with tabular data to ensure proper validation
  private syncFormArrayWithTabularData(fieldName: string): void {
    const formArray = this.form.get(fieldName) as FormArray;
    if (!formArray) {
      return;
    }

    const data = this.tabularFieldData[fieldName] || [];

    // Clear existing controls
    while (formArray.length > 0) {
      formArray.removeAt(0);
    }

    // Add controls to match the data length
    for (let i = 0; i < data.length; i++) {
      formArray.push(this.fb.control(data[i]));
    }

    // Update validity and trigger validation
    formArray.updateValueAndValidity({ emitEvent: true });

  }

  // Check if we have valid tabular data when main form has no controls
  hasValidTabularData(): boolean {

    if (!this.tabularFields || this.tabularFields.length === 0) {
      return false;
    }

    // Check if any tabular field has data and meets minimum requirements
    return this.tabularFields.some(tabularField => {
      const fieldName = tabularField.name;
      const data = this.tabularFieldData[fieldName] || [];


      // Check if we have data
      if (data.length === 0) {
        return false;
      }

      // Check minimum rows requirement
      const minRows = tabularField.config?.tabular?.minRows || 1;
      if (data.length < minRows) {
        return false;
      }

      // Check if all required fields in the data are filled
      const isValid = data.every((item: any) => {
        const columns = this.getTabularColumns(tabularField);

        return columns.every((column: any) => {
          if (this.isRequired(column)) {
            const value = item[column.name];

            let isValid = value !== null && value !== undefined;

            if (isValid) {
              if (Array.isArray(value)) {
                isValid = value.length > 0; // For arrays (multi-select), it must not be empty
                console.log(`Array validation for ${column.name}:`, isValid, `Length:`, value.length);
              } else if (typeof value === 'string') {
                isValid = value.trim() !== ''; // For strings, it must not be empty or just whitespace
              }
            }

            return isValid;
          }
          return true;
        });
      });

      console.log(`Tabular field ${fieldName} overall validation:`, isValid);
      return isValid;
    });
  }

  // Check if form is valid considering both regular form controls and tabular data
  isFormValidForSubmission(): boolean {
    console.log('isFormValidForSubmission called');
    console.log('Form controls:', Object.keys(this.form.controls));
    console.log('Form valid:', this.form.valid);
    console.log('hasValidTabularData:', this.hasValidTabularData());

    const isFormValid = this.form.valid;
    const hasValidTabularData = this.hasValidTabularData();

    // If form has controls, it must be valid
    // If form has no controls but has tabular fields, check tabular data
    const hasFormControls = Object.keys(this.form.controls).length > 0;

    console.log('hasFormControls:', hasFormControls);

    // Check individual control validity for debugging
    Object.keys(this.form.controls).forEach(controlName => {
      const control = this.form.get(controlName);
      console.log(`Control ${controlName}:`, {
        valid: control?.valid,
        errors: control?.errors,
        value: control?.value
      });
    });

    // For forms with only tabular fields, check if we have valid tabular data
    // For forms with regular controls, the form must be valid
    if (hasFormControls) {
      // Check if this is a form with only tabular fields
      const hasOnlyTabularFields = this.tabularFields && this.tabularFields.length > 0 &&
        Object.keys(this.form.controls).every(controlName =>
          this.tabularFields.some(tf => tf.name === controlName)
        );

      if (hasOnlyTabularFields) {
        console.log('Form has only tabular fields, checking tabular data validity');
        return hasValidTabularData;
      } else {
        console.log('Form has regular controls, checking form validity');
        return isFormValid;
      }
    } else {
      console.log('Form has no controls, checking tabular data validity');
      return hasValidTabularData;
    }
  }

  // Check if a field is a tabular field
  isTabularField(field: any): boolean {

    if (!field) {
      return false;
    }

    if (!field.config) {
      return false;
    }

    const isTabular = field.config.type === 'tabular';

    if (isTabular) {

    }

    return isTabular;
  }

  // Get tabular columns for a specific field
  getTabularColumns(field: any): any[] {
    if (!field || !field.config || !field.config.tabular || !field.config.tabular.columns) {
      return [];
    }

    const validColumns = field.config.tabular.columns.filter((column: any) => {
      if (!column || !column.name || !column.label || !column.type) {
        return false;
      }

      if (!column.colClass) {
        column.colClass = 'col-span-3';
      }

      return true;
    });



    return validColumns;
  }


  // Get tabular data for a specific field
  getTabularData(fieldName: string): any[] {
    const data = this.tabularFieldData[fieldName] || [];
    return data;
  }


  // Get tabular field settings
  getTabularSettings(field: any): any {
    return field.config?.tabular || {};
  }

  // Get field error message for tabular forms
  getFieldErrorMessage(column: any, fieldName: string): string {
    if (!column.validations) return '';

    const control = this.tabularForms[fieldName]?.get(column.name);
    if (!control || !control.errors) return '';

    if (control.errors['required']) {
      return column.errorMessages?.required || `${column.label} is required`;
    }
    if (control.errors['pattern']) {
      return column.errorMessages?.pattern || `Invalid format for ${column.label}`;
    }
    if (control.errors['min']) {
      return column.errorMessages?.min || `${column.label} must be at least ${column.validations.min}`;
    }
    if (control.errors['max']) {
      return column.errorMessages?.max || `${column.label} must be at most ${column.validations.max}`;
    }
    if (control.errors['email']) {
      return column.errorMessages?.email || `Invalid email format for ${column.label}`;
    }

    return '';
  }

  // Get flattened fields for template rendering (including tabular fields)
  get flattenedFields(): any[] {
    if (!this.fields || this.fields.length === 0) {
      return [];
    }

    // If fields are already flat, return as is
    if (!this.fields[0]?.group) {
      return this.fields;
    }

    // Flatten grouped fields for template rendering
    const flattened = this.flattenGroupedFields(this.fields, true);
    // Check for tabular fields in flattened result
    const tabularFields = flattened?.filter(field => field.config?.type === 'tabular');

    return flattened;
  }

  // Get field configuration by name
  private getFieldByName(fieldName: string): any {
    // Handle both grouped and flat field structures
    let fieldsToSearch: any[] = [];
    if (this.fields && this.fields.length > 0 && this.fields[0].group) {
      // Grouped structure - flatten for searching
      fieldsToSearch = this.flattenGroupedFields(this.fields);
    } else {
      // Flat structure
      fieldsToSearch = this.fields;
    }

    return fieldsToSearch.find(field => field.name === fieldName);
  }

  // Track by function for ngFor to prevent ngClass errors
  trackByColumn(index: number, column: any): string {
    return column?.name || index.toString();
  }

  // Helper method to find which tabular field a column belongs to
  private findTabularFieldNameForColumn(column: any): string | null {
    for (const tabularField of this.tabularFields) {
      if (tabularField.config?.tabular?.columns) {
        const foundColumn = tabularField.config?.tabular?.columns?.find((col: any) => col?.name === column?.name);
        if (foundColumn) {
          return tabularField.name;
        }
      }
    }
    return null;
  }

  // Convert display values back to actual values for select fields when saving
  private convertTabularFormValuesToActualValues(fieldName: string, formValue: any): any {
    const tabularField = this.tabularFields.find(f => f.name === fieldName);
    if (!tabularField || !tabularField.config?.tabular?.columns) {
      return formValue;
    }

    const convertedValue = { ...formValue };

    tabularField.config.tabular.columns.forEach((column: any) => {
      if (column.type === 'select' || column.type === 'multi-select') {
        const formFieldValue = formValue[column.name];
        if (formFieldValue) {
          if (column.options.type === 'dynamic') {
            const optionsKey = `tabular_${fieldName}_${column.name}`;
            const cachedOptions = this.fieldOptions[optionsKey];

            if (cachedOptions && cachedOptions.length > 0) {
              const optionValue = column.options?.optionValue || 'value';
              const optionLabel = column.options?.optionLabel || 'label';

              if (column.type === 'multi-select' && Array.isArray(formFieldValue)) {
                // Map each selected display value to its actual value
                convertedValue[column.name] = formFieldValue.map((displayVal: any) => {
                  const matchingOption = cachedOptions.find((opt: any) =>
                    opt[optionLabel] === displayVal || opt.label === displayVal || opt.name === displayVal
                  );
                  return matchingOption ? matchingOption[optionValue] || matchingOption.id || matchingOption.value : displayVal;
                });
              } else {
                // Single select
                const matchingOption = cachedOptions.find((opt: any) =>
                  opt[optionLabel] === formFieldValue || opt.label === formFieldValue || opt.name === formFieldValue
                );
                if (matchingOption) {
                  convertedValue[column.name] = matchingOption[optionValue] || matchingOption.id || matchingOption.value;
                }
              }
            }
          } else if (column.options.data) {
            if (column.type === 'multi-select' && Array.isArray(formFieldValue)) {
              convertedValue[column.name] = formFieldValue.map((displayVal: any) => {
                const matchingOption = column.options.data.find((opt: any) => opt.label === displayVal);
                return matchingOption ? matchingOption.value : displayVal;
              });
            } else {
              // Single select static options
              const matchingOption = column.options.data.find((opt: any) => opt.label === formFieldValue);
              if (matchingOption) {
                convertedValue[column.name] = matchingOption.value;
              }
            }
          }
        }
      }
    });

    return convertedValue;
  }



  // Ensure tabular form is ready for a specific field
  ensureTabularFormReady(fieldName: string): boolean {
    try {
      if (!this.tabularForms[fieldName]) {
        this.tabularForms[fieldName] = this.buildTabularForm(fieldName);
      }

      // Subscribe to form value changes for debugging
      const form = this.tabularForms[fieldName];
      if (form) {
        // Use a simple flag to avoid multiple subscriptions
        if (!this.tabularFormSubscriptions) {
          this.tabularFormSubscriptions = new Map();
        }

        if (!this.tabularFormSubscriptions.has(fieldName)) {
          const sub = form.valueChanges.subscribe(value => {

          });
          this.tabularFormSubscriptions.set(fieldName, sub);
        }

        return true;
      }

      return false;
    } catch (error) {
      return false;
    }
  }

  // Debug method to check available form fields
  debugFormFields(): void {
    if (!this.form) {
      console.log('❌ Form not initialized');
      return;
    }

    console.log('🔍 Available form fields:');
    Object.keys(this.form.controls).forEach(key => {
      const control = this.form.get(key);
      console.log(`  - ${key}: ${control?.value} (type: ${control?.constructor.name})`);
    });

    // Check for coordinate-related fields specifically
    const coordinateFields = [
      'fromGoogleLocLatitude', 'fromGoogleLocLongitude', 'fromLatitude', 'fromLongitude', 'fromLat', 'fromLng',
      'toGoogleLocLatitude', 'toGoogleLocLongitude', 'toLatitude', 'toLongitude', 'toLat', 'toLng'
    ];

    console.log('📍 Coordinate fields status:');
    coordinateFields.forEach(fieldName => {
      const control = this.form.get(fieldName);
      if (control) {
        console.log(`  ✅ ${fieldName}: ${control.value}`);
      } else {
        console.log(`  ❌ ${fieldName}: Not found`);
      }
    });

    // Check for distance/time fields
    const distanceTimeFields = [
      'googleKm', 'distance', 'km', 'kilometers',
      't_hrs', 'hours', 'hrs', 'durationHours',
      't_days', 'days', 'durationDays'
    ];

    console.log('⏱️ Distance/Time fields status:');
    distanceTimeFields.forEach(fieldName => {
      const control = this.form.get(fieldName);
      if (control) {
        console.log(`  ✅ ${fieldName}: ${control.value}`);
      } else {
        console.log(`  ❌ ${fieldName}: Not found`);
      }
    });
  }

  // Manual trigger for distance calculation (for testing)
  manualTriggerDistanceCalculation(): void {
    console.log('🚀 Manually triggering distance calculation...');

    // Look for common field name patterns for coordinates
    const fromLatCtrl = this.form.get('fromGoogleLocLatitude') || this.form.get('fromLatitude') || this.form.get('fromLat');
    const fromLngCtrl = this.form.get('fromGoogleLocLongitude') || this.form.get('fromLongitude') || this.form.get('fromLng');
    const toLatCtrl = this.form.get('toGoogleLocLatitude') || this.form.get('toLatitude') || this.form.get('toLat');
    const toLngCtrl = this.form.get('toGoogleLocLongitude') || this.form.get('toLongitude') || this.form.get('toLng');

    if (!fromLatCtrl || !fromLngCtrl || !toLatCtrl || !toLngCtrl) {
      console.log('❌ Missing coordinate controls for manual calculation');
      this.debugFormFields();
      return;
    }

    const fromLat = fromLatCtrl.value;
    const fromLng = fromLngCtrl.value;
    const toLat = toLatCtrl.value;
    const toLng = toLngCtrl.value;

    console.log('📍 Current coordinates:', { fromLat, fromLng, toLat, toLng });

    if (!fromLat || !fromLng || !toLat || !toLng) {
      console.log('❌ Missing coordinate values for manual calculation');
      return;
    }

    // Look for common field name patterns for transport mode
    const modeCtrl = this.form.get('transportModeId') || this.form.get('transportMode') || this.form.get('mode');
    const mode = modeCtrl?.value || 'Road';

    const origins = `${fromLat},${fromLng}`;
    const destinations = `${toLat},${toLng}`;

    console.log('📡 Calling Distance API with:', { origins, destinations, mode });

    this.dynamicOptionsService.getKilometers(origins, destinations, mode).subscribe({
      next: (res) => {
        console.log('✅ Manual Distance API success:', res);
        console.log('🔍 Manual - Raw response structure:', {
          hasData: !!res?.data,
          hasDistance: !!res?.data?.distance,
          hasDuration: !!res?.data?.duration,
          distanceKeys: res?.data?.distance ? Object.keys(res.data.distance) : 'No distance',
          durationKeys: res?.data?.duration ? Object.keys(res.data.duration) : 'No duration',
          fullDistance: res?.data?.distance,
          fullDuration: res?.data?.duration
        });

        const km = res?.distance?.kilometers ?? res?.data?.distance?.kilometers ?? 0;
        const hrs = (res?.duration?.value ?? res?.data?.duration?.value ?? 0) / 3600;
        const days = Math.floor(hrs / 24);

        console.log('🔍 Manual - Parsed values:', {
          rawKm: res?.distance?.kilometers ?? res?.data?.distance?.kilometers,
          rawDurationValue: res?.duration?.value ?? res?.data?.duration?.value,
          calculatedKm: km,
          calculatedHrs: hrs,
          calculatedDays: days
        });

        // Look for common field name patterns for distance and time fields
        const distanceField = this.form.get('googleKm') || this.form.get('distance') || this.form.get('km') || this.form.get('kilometers');
        const hoursField = this.form.get('t_hrs') || this.form.get('hours') || this.form.get('hrs') || this.form.get('durationHours');
        const daysField = this.form.get('t_days') || this.form.get('days') || this.form.get('durationDays');

        // Update fields if found
        if (distanceField) {
          distanceField.setValue(km, { emitEvent: false });
          console.log(`✅ Updated distance field (${distanceField.value})`);
        }
        if (hoursField) {
          hoursField.setValue(Math.round(hrs), { emitEvent: false });
          console.log(`✅ Updated hours field (${hoursField.value})`);
        }
        if (daysField) {
          daysField.setValue(days, { emitEvent: false });
          console.log(`✅ Updated days field (${daysField.value})`);
        }

        console.log('✅ Manual calculation complete:', { km, hours: Math.round(hrs), days });
      },
      error: (err) => {
        console.error('❌ Manual Distance API error', err);
      }
    });
  }
  private setupTabularLinkFieldHandlers(): void {
    this.tabularFields.forEach(tabularField => {
      const fieldName = tabularField.name;
      const columns = tabularField.config?.tabular?.columns || [];

      columns.forEach((column: any) => {
        if (column.linkKey && column.type === 'select' && column.options?.type === 'dynamic') {
          const formGroup = this.tabularForms[fieldName];
          if (!formGroup) return;

          const control = formGroup.get(column.name);
          if (!control) return;

          const sub = control.valueChanges.subscribe(selectedId => {
            const key = `tabular_${fieldName}_${column.name}`;
            const options = this.fieldOptions[key] || [];
            const selectedObject = options.find((opt: any) =>
              opt[column.options.optionValue] === selectedId
            );

            if (selectedObject) {
              this.populateTabularLinkedFields(fieldName, column.linkKey, selectedObject);
            }
          });

          this.subscriptions.push(sub);
        }
      });
    });
  }

  private populateTabularLinkedFields(
    fieldName: string,
    linkKey: string,
    selectedObject: any
  ): void {
    const columns = this.tabularFields.find(f => f.name === fieldName)?.config.tabular.columns || [];

    columns.forEach((col: any) => {
      if (col.linkedTo === linkKey && col.linkedField) {
        const control = this.tabularForms[fieldName]?.get(col.name);
        if (control && selectedObject[col.linkedField] !== undefined) {
          control.setValue(selectedObject[col.linkedField], { emitEvent: false });
        }
      }
    });
  }
  private fillTemplate(template: string, formValue: any): string {
    let result = template;

    const matches = template.match(/{{(.*?)}}/g);

    if (matches) {
      matches.forEach((match) => {
        const key = match.replace(/{{|}}/g, '').trim();

        if (key === 'via') {
          // 📦 Special case: get "to" values from via tabular data
          const viaData = this.tabularFieldData?.['via'] || [];

          const stops = viaData.map((v: any) => v.to).filter(Boolean);
          const viaStr = stops.length > 0 ? ` via ${stops.join(', ')}` : '';

          result = result.replace(match, viaStr);
        } else {
          // 🔁 Default case for regular fields
          const value = formValue?.[key] ?? '';
          result = result.replace(match, value);
        }
      });
    }

    return result.replace(/\s+/g, ' ').trim();
  }

  private setupTemplateAutoFill() {
    const fieldsToProcess = this.flattenGroupedFields(this.fields, true);
    const templateFields = fieldsToProcess.filter(f => f.config?.template);

    if (!templateFields.length) return;

    this.form.valueChanges.subscribe(formValue => {
      for (const field of templateFields) {
        const template = field.config.template;
        const generatedValue = this.fillTemplate(template, formValue);
        const control = this.form.get(field.name);

        if (control && control.value !== generatedValue) {
          control.setValue(generatedValue, { emitEvent: false });
        }
      }
    });
  }


}
