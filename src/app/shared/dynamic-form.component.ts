import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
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
    PasswordModule, ButtonModule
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
//               <input *ngIf="field.type === 'text'" pInputText [id]="field.name" [formControlName]="field.name" [placeholder]="field.placeholder" [maxlength]="field.maxLength" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2" />
//               <!-- Textarea -->
//               <textarea *ngIf="field.type === 'textarea'" pInputTextarea [id]="field.name" [formControlName]="field.name" [placeholder]="field.placeholder" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"></textarea>
//               <!-- Select -->
//               <p-dropdown
//                 *ngIf="field.type === 'select'"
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
//               <p-checkbox *ngIf="field.type === 'checkbox'" [inputId]="field.name" [formControlName]="field.name" binary="true" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"></p-checkbox>
//               <!-- Radio -->
//               <div *ngIf="field.type === 'radio'">
//                 <div *ngFor="let opt of field.options" class="p-field-radiobutton">
//                   <p-radioButton [inputId]="field.name + '_' + opt.value" [formControlName]="field.name" [value]="opt.value" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"></p-radioButton>
//                   <label [for]="field.name + '_' + opt.value">{{opt.label}}</label>
//                 </div>
//               </div>
//               <!-- Date -->
//               <p-calendar *ngIf="field.type === 'date'" [id]="field.name" [formControlName]="field.name" [placeholder]="field.placeholder" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"></p-calendar>
//               <!-- Number -->
//               <input *ngIf="field.type === 'number'" pInputText type="number" [id]="field.name" [formControlName]="field.name" [placeholder]="field.placeholder" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2" />
//               <!-- Email -->
//               <input *ngIf="field.type === 'email'" pInputText type="email" [id]="field.name" [formControlName]="field.name" [placeholder]="field.placeholder" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2" />
//               <!-- Password -->
//               <input *ngIf="field.type === 'password'" pPassword [id]="field.name" [formControlName]="field.name" [placeholder]="field.placeholder" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2" />
//               <!-- File -->
//               <input *ngIf="field.type === 'file'" type="file" [id]="field.name" [formControlName]="field.name" [multiple]="field.multiple" class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2" />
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
    <!-- Section based form -->
    <div *ngIf="hasSections; else simpleForm">
      <div *ngFor="let section of groupedFields | keyvalue" class="mb-6">
        <h3 class="text-lg font-semibold mb-4">{{ section.key }}</h3>
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
          <ng-container *ngFor="let field of getVisibleFields(section.value)">
            <div *ngIf="!field.hidden" class="mb-4">
              <label *ngIf="field.label" [for]="field.name" class="block text-gray-700 font-medium mb-2">
                {{ field.label }} <span *ngIf="isRequired(field)">*</span>
              </label>

              <input
                *ngIf="field.type === 'text'"
                pInputText
                [id]="field.name"
                [formControlName]="field.name"
                [placeholder]="field.placeholder"
                [maxlength]="field.maxLength"
                class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
              />

              <textarea
                *ngIf="field.type === 'textarea'"
                pInputTextarea
                [id]="field.name"
                [formControlName]="field.name"
                [placeholder]="field.placeholder"
                class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
              ></textarea>

              <p-dropdown
                *ngIf="field.type === 'select'"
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
                *ngIf="field.type === 'checkbox'"
                [inputId]="field.name"
                [formControlName]="field.name"
                binary="true"
                class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
              >
              </p-checkbox>

              <div *ngIf="field.type === 'radio'">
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
                *ngIf="field.type === 'date'"
                [id]="field.name"
                [formControlName]="field.name"
                [placeholder]="field.placeholder"
                class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
              >
              </p-calendar>

              <input
                *ngIf="field.type === 'number'"
                pInputText
                type="number"
                [id]="field.name"
                [formControlName]="field.name"
                [placeholder]="field.placeholder"
                class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
              />
          <input
  *ngIf="field.type?.trim().toLowerCase() === 'tel'"
  pInputText
  type="tel"
  [id]="field.name"
  [formControlName]="field.name"
  [placeholder]="field.placeholder"
  [attr.maxLength]="field.maxLength || 10"
  [attr.inputmode]="field.inputMode || 'numeric'"
  (input)="onTelInput($event, field.name)"
  class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
/>


              <div
  *ngIf="form.errors?.['volumeMismatch'] && (form.get('volumeWithoutPacking')?.touched || form.get('volumeWithPacking')?.touched)"
  class="p-error text-red-600 text-sm mt-1"
>
  Volume Without Packing must not be greater than Volume With Packing.
</div>


              <input
                *ngIf="field.type === 'email'"
                pInputText
                type="email"
                [id]="field.name"
                [formControlName]="field.name"
                [placeholder]="field.placeholder"
                class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
              />

              <input
                *ngIf="field.type === 'password'"
                pPassword
                [id]="field.name"
                [formControlName]="field.name"
                [placeholder]="field.placeholder"
                class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
              />

              <input
                *ngIf="field.type === 'file'"
                type="file"
                [id]="field.name"
                [formControlName]="field.name"
                [multiple]="field.multiple"
                class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
              />

              <div
                *ngIf="form.get(field.name)?.invalid && form.get(field.name)?.touched"
                class="p-error"
                style="font-size: 0.9em;"
              >
                <span *ngIf="form.get(field.name)?.errors?.['required']">Required</span>
                <span *ngIf="form.get(field.name)?.errors?.['maxlength']">Too long</span>
                <span *ngIf="form.get(field.name)?.errors?.['minlength']">Too short</span>
                <span *ngIf="form.get(field.name)?.errors?.['email']">Invalid email</span>
              </div>
            </div>
          </ng-container>
        </div>
      </div>
    </div>

    <!-- Simple form when no sections -->
    <ng-template #simpleForm>
      <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
        <ng-container *ngFor="let field of getVisibleFields(fields)">
          <div *ngIf="!field.hidden" class="mb-4">
            <label *ngIf="field.label" [for]="field.name" class="block text-gray-700 font-medium mb-2">
              {{ field.label }} <span *ngIf="isRequired(field)">*</span>
            </label>

            <input
              *ngIf="field.type === 'text'"
              pInputText
              [id]="field.name"
              [formControlName]="field.name"
              [placeholder]="field.placeholder"
              [maxlength]="field.maxLength"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            />

            <textarea
              *ngIf="field.type === 'textarea'"
              pInputTextarea
              [id]="field.name"
              [formControlName]="field.name"
              [placeholder]="field.placeholder"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            ></textarea>

            <p-dropdown
              *ngIf="field.type === 'select'"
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
              *ngIf="field.type === 'checkbox'"
              [inputId]="field.name"
              [formControlName]="field.name"
              binary="true"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            >
            </p-checkbox>

            <div *ngIf="field.type === 'radio'">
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
              *ngIf="field.type === 'date'"
              [id]="field.name"
              [formControlName]="field.name"
              [placeholder]="field.placeholder"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            >
            </p-calendar>

            <input
              *ngIf="field.type === 'number'"
              pInputText
              type="number"
              [id]="field.name"
              [formControlName]="field.name"
              [placeholder]="field.placeholder"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            />

            <input
              *ngIf="field.type === 'email'"
              pInputText
              type="email"
              [id]="field.name"
              [formControlName]="field.name"
              [placeholder]="field.placeholder"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            />

            <input
              *ngIf="field.type === 'password'"
              pPassword
              [id]="field.name"
              [formControlName]="field.name"
              [placeholder]="field.placeholder"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            />

            <input
              *ngIf="field.type === 'file'"
              type="file"
              [id]="field.name"
              [formControlName]="field.name"
              [multiple]="field.multiple"
              class="w-full border-b border-gray-300 focus:border-blue-500 outline-none py-2"
            />

            <div
              *ngIf="form.get(field.name)?.invalid && form.get(field.name)?.touched"
              class="p-error"
              style="font-size: 0.9em;"
            >
              <span *ngIf="form.get(field.name)?.errors?.['required']">Required</span>
              <span *ngIf="form.get(field.name)?.errors?.['maxlength']">Too long</span>
              <span *ngIf="form.get(field.name)?.errors?.['minlength']">Too short</span>
              <span *ngIf="form.get(field.name)?.errors?.['email']">Invalid email</span>
            </div>
          </div>
        </ng-container>
      </div>
    </ng-template>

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
      field.type === 'date' && typeof this.initialValue[field.name] === 'string'
        ? new Date(this.initialValue[field.name])
        : this.initialValue[field.name] ?? field.defaultValue ?? (field.type === 'checkbox' ? false : ''),
      field.validators || []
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

onTelInput(event: Event, controlName: string): void {
  const input = (event.target as HTMLInputElement).value;
  const digitsOnly = input.replace(/\D/g, '').slice(0, 10);
  this.form.get(controlName)?.setValue(digitsOnly);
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

get hasSections(): boolean {
  return this.fields.some(field => !!field.section);
}

get groupedFields(): { [section: string]: any[] } {
  if (!this.hasSections) return {};
  return this.fields.reduce((acc: any, field: any) => {
    const section = field.section || 'General';
    if (!acc[section]) acc[section] = [];
    acc[section].push(field);
    return acc;
  }, {});
}

  onCancel() { this.formCancel.emit('true'); }
  onReset() { this.form.reset(); }

  isRequired(field: any) {
    return field.validators?.some((v: any) => v === Validators.required);
  }

  get pageTitle(): string {
    const masterLabel = this.master ? this.master.charAt(0).toUpperCase() + this.master.slice(1) : '';
    return `${this.submitLabel} ${masterLabel}`;
  }
} 
