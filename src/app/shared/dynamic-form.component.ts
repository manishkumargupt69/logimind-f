import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormControl } from '@angular/forms';
import { CommonModule, JsonPipe, NgClass } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { CheckboxModule } from 'primeng/checkbox';
import { RadioButtonModule } from 'primeng/radiobutton';
import { CalendarModule } from 'primeng/calendar';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { FormErrorPipe } from './form-error.pipe';


import { AbstractControl, ValidationErrors} from '@angular/forms';

function volumePackingValidator(group: AbstractControl): ValidationErrors | null {
  const form = group as FormGroup;
  const withoutPacking = form.get('volumeWithoutPacking')?.value;
  const withPacking = form.get('volumeWithPacking')?.value;

  if (
    withoutPacking != null &&
    withPacking != null &&
    withoutPacking > withPacking
  ) {
    return { volumeMismatch: true };
  }

  return null;
}


@Component({
  selector: 'app-dynamic-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    InputTextModule, InputTextarea, DropdownModule,
    CheckboxModule, RadioButtonModule, CalendarModule,
    PasswordModule, ButtonModule, FormErrorPipe
  ],
//   template: `
//     <div class="card max-w-7xl mx-auto mt-8 p-8">
//       <div
//         [ngClass]="{
//           'bg-green-50 border-green-400 text-green-700': submitLabel.startsWith('Add'),
//           'bg-blue-50 border-blue-400 text-blue-700': submitLabel.startsWith('Update')
//         }"
//         class="mb-6 px-6 py-3 rounded-md border-l-4 flex items-center"
//       >
//         <span class="text-base font-semibold tracking-wide">
//           {{ pageTitle }}
//         </span>
//       </div>
//       <form [formGroup]="form" (ngSubmit)="onSubmit()">
//         <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
// <ng-container *ngFor="let field of getVisibleFields()">
//             <div *ngIf="!field.hidden" class="mb-4">
//               <label *ngIf="field.label" [for]="field.name" class="block text-gray-700 font-medium mb-2">{{ field.label }} <span *ngIf="isRequired(field)">*</span></label>
//               <!-- Text -->
//               <input *ngIf="field?.config?.type === 'text'" pInputText [id]="field.name" [formControlName]="field.name" [placeholder]="field.placeholder" [maxlength]="field.maxLength" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2" />
//               <!-- Textarea -->
//               <textarea *ngIf="field?.config?.type === 'textarea'" pInputTextarea [id]="field.name" [formControlName]="field.name" [placeholder]="field.placeholder" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"></textarea>
//               <!-- Select -->
//               <p-dropdown
//                 *ngIf="field?.config?.type === 'select'"
//                 [id]="field.name"
//                 [formControlName]="field.name"
//                 [options]="field.options"
//                 [optionLabel]="field.optionLabel"
//                 [optionValue]="field.optionValue"
//                 [placeholder]="field.placeholder"
//                 [filter]="field.filter ?? true" 
//                 class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2">
//               </p-dropdown>
//               <!-- Checkbox -->
//               <p-checkbox *ngIf="field?.config?.type === 'checkbox'" [inputId]="field.name" [formControlName]="field.name" binary="true" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"></p-checkbox>
//               <!-- Radio -->
//               <div *ngIf="field?.config?.type === 'radio'">
//                 <div *ngFor="let opt of field.options" class="p-field-radiobutton">
//                   <p-radioButton [inputId]="field.name + '_' + opt.value" [formControlName]="field.name" [value]="opt.value" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"></p-radioButton>
//                   <label [for]="field.name + '_' + opt.value">{{opt.label}}</label>
//                 </div>
//               </div>
//               <!-- Date -->
//               <p-calendar *ngIf="field?.config?.type === 'date'" [id]="field.name" [formControlName]="field.name" [placeholder]="field.placeholder" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"></p-calendar>
//               <!-- Number -->
//               <input *ngIf="field?.config?.type === 'number'" pInputText type="number" [id]="field.name" [formControlName]="field.name" [placeholder]="field.placeholder" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2" />
//               <!-- Email -->
//               <input *ngIf="field?.config?.type === 'email'" pInputText type="email" [id]="field.name" [formControlName]="field.name" [placeholder]="field.placeholder" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2" />
//               <!-- Password -->
//               <input *ngIf="field?.config?.type === 'password'" pPassword [id]="field.name" [formControlName]="field.name" [placeholder]="field.placeholder" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2" />
//               <!-- File -->
//               <input *ngIf="field?.config?.type === 'file'" type="file" [id]="field.name" [formControlName]="field.name" [multiple]="field.multiple" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2" />
//               <!-- Validation errors -->
//               <div *ngIf="form.get(field.name)?.invalid && form.get(field.name)?.touched" class="p-error" style="font-size: 0.9em;">
//                 <span *ngIf="form.get(field.name)?.errors?.['required']">Required</span>
//                 <span *ngIf="form.get(field.name)?.errors?.['maxlength']">Too long</span>
//                 <span *ngIf="form.get(field.name)?.errors?.['minlength']">Too short</span>
//                 <span *ngIf="form.get(field.name)?.errors?.['email']">Invalid email</span>
//               </div>
//             </div>
//           </ng-container>
//         </div>
//         <div class="mt-8 flex justify-between items-center gap-4">
//         <div class="flex gap-2">
//           <button *ngIf="showCancel" pButton type="button" (click)="onCancel()" [label]="cancelLabel" class="p-button-secondary"></button>
//           <button *ngIf="showReset" pButton type="button" (click)="onReset()" [label]="resetLabel" class="p-button-secondary"></button>
//         </div>
//         <button pButton type="submit" [label]="submitLabel" [disabled]="form.invalid" class="p-button-primary"></button>
//       </div>
//       </form>
//     </div>
//   `})
template:`<div class="card max-w-7xl mx-auto mt-8 p-8">
  <div
    [ngClass]="{
      'bg-green-50 border-green-400 text-green-700': submitLabel.startsWith('Add'),
      'bg-blue-50 border-blue-400 text-blue-700': submitLabel.startsWith('Update')
    }"
    class="mb-6 px-6 py-3 rounded-md border-l-4 flex items-center"
  >
    <span class="text-base font-semibold tracking-wide">
      {{ pageTitle }}
    </span>
  </div>
  <form [formGroup]="form" (ngSubmit)="onSubmit()">
   
      <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
        <ng-container *ngFor="let field of getVisibleFields(fields)">
          <div *ngIf="!field.hidden" class="mb-4">
            <label *ngIf="field.label" [for]="field.name" class="block text-gray-700 font-medium mb-2">
              {{ field.label }} <span *ngIf="isRequired(field)">*</span>
            </label>

            <input
              *ngIf="field.config?.type === 'text'"
              pInputText
              [id]="field.name"
              [formControlName]="field.name"
              [placeholder]="field.placeholder"
              [maxlength]="field.config?.validations?.maxlength"
              (input)="onTextInput($event, field)"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            />

            <textarea
              *ngIf="field?.config?.type === 'textarea'"
              pInputTextarea
              [id]="field.name"
              [formControlName]="field.name"
              [placeholder]="field.placeholder"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            ></textarea>

            <p-dropdown
              *ngIf="field?.config?.type === 'select'"
              [id]="field.name"
              [formControlName]="field.name"
              [options]="field.options"
              [optionLabel]="field.optionLabel"
              [optionValue]="field.optionValue"
              [placeholder]="field.placeholder"
              [filter]="field.filter ?? true"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            >
            </p-dropdown>

            <p-checkbox
              *ngIf="field?.config?.type === 'checkbox'"
              [inputId]="field.name"
              [formControlName]="field.name"
              binary="true"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            >
            </p-checkbox>

            <div *ngIf="field?.config?.type === 'radio'">
              <div *ngFor="let opt of field.options" class="p-field-radiobutton">
                <p-radioButton
                  [inputId]="field.name + '_' + opt.value"
                  [formControlName]="field.name"
                  [value]="opt.value"
                  class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
                >
                </p-radioButton>
                <label [for]="field.name + '_' + opt.value">{{ opt.label }}</label>
              </div>
            </div>

            <p-calendar
              *ngIf="field?.config?.type === 'date'"
              [id]="field.name"
              [formControlName]="field.name"
              [placeholder]="field.placeholder"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            >
            </p-calendar>

            <input
              *ngIf="field?.config?.type === 'number'"
              pInputText
              type="number"
              [id]="field.name"
              [formControlName]="field.name"
              [placeholder]="field.placeholder"
              [min]="field.config?.validations?.min"
              [max]="field.config?.validations?.max"
              (input)="onNumberInput($event, field)"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            />

            <input
              *ngIf="field?.config?.type === 'email'"
              pInputText
              type="email"
              [id]="field.name"
              [formControlName]="field.name"
              [placeholder]="field.placeholder"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            />

            <input
              *ngIf="field?.config?.type === 'password'"
              pPassword
              [id]="field.name"
              [formControlName]="field.name"
              [placeholder]="field.placeholder"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            />

            <input
              *ngIf="field?.config?.type === 'file'"
              type="file"
              [id]="field.name"
              [formControlName]="field.name"
              [multiple]="field.multiple"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            />

            <div
              *ngIf="form.get(field.name)?.invalid && form.get(field.name)?.touched"
              
              style="font-size: 0.9em;color: red;"
            >
              <span>{{ getFormControl(field.name) | formError: field }}</span>
            </div>
          </div>
        </ng-container>
      </div>
 

    <div class="mt-8 flex justify-between items-center gap-4">
      <div class="flex gap-2">
        <button *ngIf="showCancel" pButton type="button" (click)="onCancel()" [label]="cancelLabel" class="p-button-secondary"></button>
        <button *ngIf="showReset" pButton type="button" (click)="onReset()" [label]="resetLabel" class="p-button-secondary"></button>
      </div>
      <button pButton type="submit" [label]="submitLabel" [disabled]="form.invalid" class="p-button-primary"></button>
    </div>
  </form>
</div>
`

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

  @Output() formSubmit = new EventEmitter<any>();
  @Output() formCancel = new EventEmitter<any>();

  form!: FormGroup;

  ngOnInit() { this.buildForm(); }
  ngOnChanges() { this.buildForm(); }

buildForm() {
  const group: any = {};

  for (const field of this.fields) {
    group[field.name] = [
      field.config?.type === 'date' && typeof this.initialValue[field.name] === 'string'
        ? new Date(this.initialValue[field.name])
        : this.initialValue[field.name] ?? field.defaultValue ?? (field.config?.type === 'checkbox' ? false : ''),
      this.buildValidators(field)
    ];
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
  this.form.valueChanges.subscribe(() => {
    const length = parseFloat(lengthControl.value) || 0;
    const width = parseFloat(widthControl.value) || 0;
    const height = parseFloat(heightControl.value) || 0;

    const volume = length * width * height;

    if (volumeCalculatedControl.value !== volume) {
      volumeCalculatedControl.setValue(volume, { emitEvent: false });
    }
  });
}

}
// onSubmit() {
//   if (this.form.valid) {
//     const rawValue = this.form.getRawValue();
//     const filteredValue = Object.entries(rawValue)
//       .filter(([_, v]) => v !== null && v !== undefined)
//       .reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {});

//     this.formSubmit.emit(filteredValue);
//   } else {
//     this.form.markAllAsTouched();
//   }
// }
onSubmit() {
  if (this.form.valid) {
    const rawValue = this.form.getRawValue();

    const transformedValue = Object.entries(rawValue).reduce((acc, [key, value]) => {
      const field = this.fields.find(f => f.name === key);
      const fieldType = field?.type;

      // Normalize empty values
      const isEmpty = value === null || value === undefined || value === '';

      if (isEmpty) {
        if (['number'].includes(fieldType)) {
          acc[key] = 0;
        } else {
          acc[key] = '';
        }
      } else {
        acc[key] = value;
      }

      return acc;
    }, {} as any);

    this.formSubmit.emit(transformedValue);
  } else {
    this.form.markAllAsTouched();
  }
}



getVisibleFields(fields: any[]) {
  if (!this.form) return fields;

  return fields.filter(field => {
    if (!field.showWhen) return true;

    const dependency = this.form.get(field.showWhen.field);
    if (!dependency) return true;

    const expectedValue = field.showWhen.value;
    const currentValue = dependency.value;

    return Array.isArray(expectedValue)
      ? expectedValue.includes(currentValue)
      : expectedValue === currentValue;
  });
}

// get hasSections(): boolean {
//   return this.fields.some(field => !!field.section);
// }

// get groupedFields(): { [section: string]: any[] } {
//   if (!this.hasSections) return {};
//   return this.fields.reduce((acc: any, field: any) => {
//     const section = field.section || 'General';
//     if (!acc[section]) acc[section] = [];
//     acc[section].push(field);
//     return acc;
//   }, {});
// }

  onCancel() { this.formCancel.emit('true'); }
  onReset() { this.form.reset(); }

  isRequired(field: any) {
    return field.config?.required === true;
  }

  buildValidators(field: any): any[] {
    const validators: any[] = [];
    
    // Only use config.validations object (new structure)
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

  onTextInput(event: any, field: any) {
    console.log('onTextInput', event, field);
    const input = event.target;
    let value = input.value;
    
    // Remove all numbers and special characters, keep only letters and spaces
    value = value.replace(/[^A-Za-z\s]/g, '');
    
    // Auto-capitalize first letter
    if (value.length > 0) {
      value = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
    }
    
    // Update both input value and form control
    input.value = value;
    const control = this.form.get(field.name);
    if (control) {
      control.setValue(value, { emitEvent: false });
    }
  }

  onNumberInput(event: any, field: any) {
    const input = event.target;
    let value = input.value;
    
    // Remove negative sign and non-numeric characters
    value = value.replace(/[^0-9]/g, '');
    
    // Update both input value and form control
    input.value = value;
    const control = this.form.get(field.name);
    if (control) {
      control.setValue(value, { emitEvent: false });
    }
  }
} 
