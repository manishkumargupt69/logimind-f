import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormControl } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { CheckboxModule } from 'primeng/checkbox';
import { RadioButtonModule } from 'primeng/radiobutton';
import { CalendarModule } from 'primeng/calendar';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { FormErrorPipe } from '../form-error.pipe';
import { InputTransformDirective } from '../directives/input-transform.directive';
import { DynamicOptionsService } from '../services/dynamic-options.service';
import { BackButtonComponent } from '../components/back-button/back-button.component';
import { MultiSelect } from 'primeng/multiselect';
import { debounceTime } from 'rxjs/operators';


import { AbstractControl, ValidationErrors } from '@angular/forms';
import { ButtonGroupModule } from 'primeng/buttongroup';

function volumePackingValidator(group: AbstractControl): ValidationErrors | null {
  const form = group as FormGroup;
  const withoutPacking = form.get('volumeWithoutPacking');
  const withPacking = form.get('volumeWithPacking');

  if (!withoutPacking || !withPacking) return null;

  const val1 = withoutPacking.value;
  const val2 = withPacking.value;

  if (val1 != null && val2 != null && val1 > val2) {
    withPacking.setErrors({ volumeMismatch: true });
    return { volumeMismatch: true };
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
    return null;
  }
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
    MultiSelect
  ],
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

  @Output() formSubmit = new EventEmitter<any>();
  @Output() formCancel = new EventEmitter<any>();

  form!: FormGroup;
  fieldOptions: { [key: string]: any[] } = {};
  private isSubmitting = false;
  private subscriptions: any[] = [];

  constructor(private dynamicOptionsService: DynamicOptionsService) { }

  ngOnInit() {
    this.buildForm();
    this.loadDynamicOptions();
    this.setupDependentFields();
    this.updateShowWhenValidators();
  this.setupSyncFields();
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

      if (gstControl.value !== newGst) {
        gstControl.setValue(newGst, { emitEvent: false });
      }
    };

    this.form.get('stateId')?.valueChanges.subscribe(updateGstFromStateAndPan);
    this.form.get('panNo')?.valueChanges.subscribe(updateGstFromStateAndPan);
  }

  ngOnChanges(changes: SimpleChanges) {
    // Only rebuild form if fields or initialValue actually changed
    if (changes['fields'] || changes['initialValue']) {
      // Clean up existing subscriptions before rebuilding
      this.cleanupSubscriptions();

      this.buildForm();
      this.loadDynamicOptions();
      this.setupDependentFields();
      this.updateShowWhenValidators();
    }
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
    console.log(this.fields,'dynamic form fields ',this.initialValue);
    
    // Validate fields structure
    if (!this.fields || !Array.isArray(this.fields)) {
      return;
    }
    
    // Handle both grouped and flat field structures
    let fieldsToProcess: any[] = [];
    if (this.fields && this.fields.length > 0 && this.fields[0]?.group) {
      // Grouped structure - flatten for form building
      // Skip showWhen checks during initial form building since form is not yet available
      console.log('Processing grouped fields structure');
      fieldsToProcess = this.flattenGroupedFields(this.fields, true);
    } else {
      // Flat structure
      fieldsToProcess = this.fields;
    }
        
    for (const field of fieldsToProcess) {
      
      // Validate field structure
      if (!field || typeof field !== 'object') {
        console.error('buildForm: invalid field structure:', field);
        continue;
      }
      
      if (!field.name) {
        console.error('buildForm: field missing name property:', field);
        continue;
      }
      
      group[field.name] = [
        this.initialValue[field?.name] ??
          field?.defaultValue ??
          (field?.config?.type === 'checkbox'
            ? false
            : field?.config?.type === 'multi-select'
              ? []
              : ''
          ),
        this.buildValidators(field)
      ];
      console.log(field,'dynamic form last field')
    }

    this.form = new FormBuilder().group(group, { validators: volumePackingValidator });

    const lengthControl = this.form.get('dimensionLength');
    const widthControl = this.form.get('dimensionWidth');
    const heightControl = this.form.get('dimensionHeight');
    const volumeCalculatedControl = this.form.get('volumeCalculated');

    if (volumeCalculatedControl) {
      volumeCalculatedControl.disable();
    }

    if (lengthControl && widthControl && heightControl && volumeCalculatedControl) {
      this.form?.valueChanges?.subscribe(() => {
        const length = parseFloat(lengthControl.value) || 0;
        const width = parseFloat(widthControl.value) || 0;
        const height = parseFloat(heightControl.value) || 0;
        const volume = length * width * height;

        if (volumeCalculatedControl.value !== volume) {
          volumeCalculatedControl.setValue(volume, { emitEvent: false });
        }
      });

      // ✅ Initial volume prefill on form build
      const length = parseFloat(lengthControl.value) || 0;
      const width = parseFloat(widthControl.value) || 0;
      const height = parseFloat(heightControl.value) || 0;
      const volume = length * width * height;

      if (volumeCalculatedControl.value !== volume) {
        volumeCalculatedControl.setValue(volume, { emitEvent: false });
      }
    }
  }

  onSubmit() {
    if (this.isSubmitting) {
      console.log('Form submission already in progress');
      return;
    }

    if (!this.form || this.form.disabled) {
      console.log('Form is not ready or disabled');
      return;
    }

    if (this.form.valid) {
      this.isSubmitting = true;

      // Disable the form to prevent multiple submissions
      this.form.disable();

      const rawValue = this.form.getRawValue();

      const transformedValue = Object.entries(rawValue).reduce((acc, [key, value]) => {
        // Handle both grouped and flat field structures
        let fieldsToProcess: any[] = [];
        if (this.fields && this.fields.length > 0 && this.fields[0].group) {
          // Grouped structure - flatten for processing
          fieldsToProcess = this.flattenGroupedFields(this.fields);
        } else {
          // Flat structure
          fieldsToProcess = this.fields;
        }
        
        const field = fieldsToProcess?.find(f => f.name === key);
        const fieldType = field?.config?.type;

        const isEmpty = value === null || value === undefined || value === '';

        if (isEmpty) {
          if (fieldType === 'number') {
            acc[key] = 0;
          } else {
            acc[key] = null;
          }
        } else {
          if (fieldType === 'number') {
            acc[key] = Number(value); // convert string to number
          } else {
            acc[key] = value;
          }
        }

        return acc;
      }, {} as any);

      // Emit the form submission event
      this.formSubmit.emit(transformedValue);

      // Reset submission state after a delay to allow for API response
      // This prevents immediate resubmission while allowing retries after failures
      setTimeout(() => {
        this.isSubmitting = false;
        this.form.enable(); // Re-enable form after submission
      }, 1000);
    } else {
      this.form.markAllAsTouched();
    }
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
    return field.config?.validations?.required === true;
  }

  buildValidators(field: any): any[] {
    const validators: any[] = [];

    if (field.config?.validations) {
      const validations = field.config.validations;

      if (validations.required) {
        validators.push(Validators.required);
      }
      if (validations.pattern) {
        validators.push(Validators.pattern(new RegExp(validations.pattern)));
      }
      if (validations.minlength) {
        validators.push(Validators.minLength(validations.minlength));
      }
      if (validations.maxlength) {
        validators.push(Validators.maxLength(validations.maxlength));
      }
      if (validations.min !== undefined) {
        validators.push(Validators.min(validations.min));
      }
      if (validations.max !== undefined) {
        validators.push(Validators.max(validations.max));
      }
      if (validations.email) {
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
          this.dynamicOptionsService.getOptions(field.options).subscribe(options => {
            this.fieldOptions[field.name] = options;
          });
        }
      }
    });
  }

  setupDependentFields() {
  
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
      if (field.options?.type === 'dependent' && field.options?.parentField) {
        const parentField = field.options.parentField;
        const parentControl = this.form.get(parentField);

        if (parentControl) {
          parentControl.valueChanges.subscribe(parentValue => {
            if (parentValue) {
              this.loadDependentOptions(field, parentValue);
            } else {
              this.fieldOptions[field.name] = [];
              this.form.get(field.name)?.setValue('');
            }
            this.updateShowWhenValidators();
          });

          const initialParentValue = parentControl.value;
          const currentChildValue = this.form.get(field.name)?.value;
          if (initialParentValue) {
            console.log(`Loading options for ${field.name} using parent ${parentField} =`, initialParentValue);
            this.loadDependentOptions(field, initialParentValue, currentChildValue);
          }

          if (initialParentValue && currentChildValue) {
            this.loadDependentOptions(field, initialParentValue, currentChildValue);
          }
        } else {
          console.warn(`Parent control not found for field: ${field.name}, parent: ${parentField}`);
        }
      }
    });
  }


loadDependentOptions(field: any, parentValue: string, childValue?: any) {


  let filterValue = '';
  let payloadKey = 'codeType';

  // Special handling for componentType dependent fields (keep existing logic)
  if (field.options?.parentField === 'componentType') {
    console.log('Using componentType special logic');
    if (field.name === 'moduleName' ) {
     if (parentValue === 'Sub-Module') {
          filterValue = 'Module';
        } else if (parentValue === 'Component') {
            filterValue = 'Sub-Module';
            console.log("Filter Access" , filterValue);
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
          console.log("Filter Access" , filterValue);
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



  this.dynamicOptionsService.getDependentOptions(field.options, filterValue, payloadKey)
    .subscribe(options => {
      this.fieldOptions[field.name] = options;

      const control = this.form.get(field?.name);
      if (control && childValue) {
        // Try to find a matching option
        const matchingOption = options?.find(o => 
          o.id === childValue || 
          o.codeValue === childValue || 
          o.value === childValue ||
          o.componentName === childValue ||
          o.name === childValue ||
          o.parentId === childValue  // Add this for parentId field
        );
        
        if (matchingOption) {
          // For parentId field, we need to set the option's id, not the parentId
          let valueToSet = childValue;
          if (field.name === 'parentId') {
            valueToSet = matchingOption.id;
          }
          
          control.setValue(valueToSet);
        } else {
          control.setValue('');
        }
      }
    });
}



  getFieldOptions(fieldName: string): any[] {
    return this.fieldOptions[fieldName] || [];
  }

  getGridColumnSpan(field: any): string {
    if (!field.colClass) return 'span 3';

    const colClass = field.colClass;

    if (colClass.includes('col-span-12')) return 'span 12';
    if (colClass.includes('col-span-6')) return 'span 6';
    if (colClass.includes('col-span-4')) return 'span 4';
    if (colClass.includes('col-span-3')) return 'span 3';
    if (colClass.includes('col-span-2')) return 'span 2';
    if (colClass.includes('col-span-1')) return 'span 1';

    if (colClass.includes('w-full')) return 'span 12';
    if (colClass.includes('w-1/2')) return 'span 6';
    if (colClass.includes('w-1/3')) return 'span 4';
    if (colClass.includes('w-1/4')) return 'span 3';

    return 'span 3';
  }

  updateShowWhenValidators() {
  
    // Handle both grouped and flat field structures
    let fieldsToProcess: any[] = [];
    if (this.fields && this.fields?.length > 0 && this.fields[0]?.group) {
      // Grouped structure - flatten for processing
      fieldsToProcess = this.flattenGroupedFields(this.fields);
    } else {
      // Flat structure
      fieldsToProcess = this.fields;
    }
    
    fieldsToProcess?.forEach(field => {
      if (field.showWhen) {
        const dependency = this.form.get(field?.showWhen?.field);
        const expectedValue = field?.showWhen?.value;
        const currentValue = dependency?.value;

        const shouldShow = Array.isArray(expectedValue)
          ? expectedValue.includes(currentValue)
          : expectedValue === currentValue;

        const control = this.form.get(field?.name);
        if (control) {
          if (shouldShow) {
            control?.setValidators(this.buildValidators(field));
          } else {
            control?.clearValidators();
            control?.setValue('');
          }
          control.updateValueAndValidity({ emitEvent: false });
        }
      }
    });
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
    return condition.anyOf.some((cond: any) => this.evaluateShowWhen(cond, formValue));
  }

  if ('allOf' in condition) {
    if (!Array.isArray(condition.allOf)) {
      return true;
    }
    return condition.allOf.every((cond: any) => this.evaluateShowWhen(cond, formValue));
  }

  if ('noneOf' in condition) {
    if (!Array.isArray(condition.noneOf)) {
      return true;
    }
    return condition.noneOf.every((cond: any) => !this.evaluateShowWhen(cond, formValue));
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


  updateGstNo() {
    const stateId = this.form.get('stateId')?.value;
    const panNo = this.form.get('panNo')?.value;
    const gstControl = this.form.get('gstNo');

    if (!gstControl) return;

    const stateField = this.fieldOptions['stateId']?.find((s: any) => s.id === stateId);
    const stateCode = stateField?.stateCode;

    let gstValue = gstControl.value || '';

    // Extract last 3 characters entered by user, if any
    const userSuffix = gstValue?.slice(12) || '';

    if (stateCode && panNo?.length >= 10) {
      const panSegment = panNo.substring(0, 10).toUpperCase();
      gstControl.setValue(stateCode + panSegment + userSuffix, { emitEvent: false });
    }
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
      
      group.fields.forEach((field: any, fieldIndex: number) => {
        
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
private setupSyncFields() {
  // Ensure form is available before processing
  if (!this.form) {
    return;
  }

  // Object to group field names by their syncKey
  const syncGroups: Record<string, string[]> = {};

  // Group fields based on syncKey or synckey (to support both naming conventions)
const fieldsToProcess = this.fields[0]?.group 
  ? this.flattenGroupedFields(this.fields, true)
  : this.fields;

fieldsToProcess.forEach(f => {
  const key = f.syncKey || f.synckey;
  if (key) {
    syncGroups[key] = syncGroups[key] || [];
    syncGroups[key].push(f.name);
  }
});


  // For each group of fields sharing the same syncKey
  Object.values(syncGroups).forEach(fieldNames => {
    fieldNames.forEach(sourceName => {
      const sourceControl = this.form.get(sourceName);
      if (!sourceControl) {
        console.warn(`Form control not found for source field: ${sourceName}`);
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
              console.warn(`Form control not found for target field: ${targetName}`);
              return;
            }

            // Only update if target value is different from source value
            if (targetControl.value !== value) {
              const targetField = this.fields.find(f => f.name === targetName);
              const type = targetField?.config?.type ?? '';

              // Use ternary operator for type check and setValue call
              type === 'select'
                ? targetControl.setValue(value, { emitEvent: false })
                : targetControl.setValue(value, { emitEvent: false });
              // In this case both branches do the same but left here for future extension
            }
          });
        } catch (error) {
          console.error(`Error syncing fields for source: ${sourceName}`, error);
        }
      });

      this.subscriptions.push(sub);
    });
  });
}


}
