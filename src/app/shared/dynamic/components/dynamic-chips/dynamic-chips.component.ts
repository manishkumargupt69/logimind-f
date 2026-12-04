import { Component, Input, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule, FormControl } from '@angular/forms';
import { ChipsModule } from 'primeng/chips';
import { DynamicField } from '../../models/dynamic-form.model';
import { TranslationService } from '@/core/i18n/translation.service';

@Component({
  selector: 'app-dynamic-chips',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ChipsModule],
  templateUrl: './dynamic-chips.component.html',
  styleUrls: ['./dynamic-chips.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DynamicChipsComponent implements OnInit {
  @Input() field!: DynamicField;
  @Input() form!: FormGroup;
  @Input() readonly: boolean = false;
  @Input() disabled: boolean = false;

  private translation = inject(TranslationService);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    if (this.control && !Array.isArray(this.control.value)) {
      this.control.setValue([], { emitEvent: true });
    }
  }

  get control(): FormControl | null {
    return (this.form?.get(this.field.name) as FormControl) || null;
  }

  get placeholder(): string {
    if (!this.field?.placeholder) return '';
    return this.translation.translate(this.field.placeholder, this.field.placeholder);
  }

  get isReadonly(): boolean {
    return this.readonly || this.field?.config?.editable === false || this.field?.readonly === true;
  }

  get isDisabled(): boolean {
    return this.disabled || this.field?.disabled === true || this.isReadonly;
  }

  get isInvalid(): boolean {
    return !!(this.control && this.control.invalid && (this.control.touched || this.control.dirty));
  }

  get allowDuplicate(): boolean {
    return this.field?.config?.['allowDuplicate'] ?? false;
  }

  get max(): number | undefined {
    return this.field?.config?.validations?.max;
  }

  get chipsList(): string[] {
    const val = this.control?.value;
    return Array.isArray(val) ? val : [];
  }

  onChipChange(): void {
    this.control?.markAsDirty();
    this.control?.markAsTouched();
    this.cdr.markForCheck();
  }
}
