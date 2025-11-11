import {
  Directive,
  ElementRef,
  Input,
  HostListener,
  OnInit,
  OnDestroy
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { Subscription } from 'rxjs';

@Directive({
  selector: '[appInputTransform]',
  standalone: true
})
export class InputTransformDirective implements OnInit, OnDestroy {
  @Input() field: any;
  @Input() specialCase: string = '';

  @Input()
  transformType:
    | 'capitalize'
    | 'uppercase'
    | 'capitalizeWithSlash'
    | 'numbers-only'
    | 'letters-only'
    | 'alphanumeric'
    | 'uppercaseWithNumbers'
    | 'capitalWithHyphenAndNumber'
    | 'capitalWithNumber'
    | 'none' = 'none';

  /**
   * Number of characters at the start that are readonly (fixed prefix).
   */
  @Input() partialReadonlyLength?: number;

  private controlSub?: Subscription;

  constructor(private el: ElementRef, private ngControl: NgControl) { }

  ngOnInit() {
    if (this.transformType === 'none' && this.field) {
      this.transformType =
        this.field.transformType || this.getTransformTypeFromField();
    }
    if (!this.specialCase && this.field?.specialCase) {
      this.specialCase = this.field.specialCase;
    }

    // Subscribe to form control value changes to sync input value and keep prefix readonly
    if (this.ngControl?.control) {
      this.controlSub = this.ngControl.control.valueChanges.subscribe(value => {
        this.updateInputValue(value);
      });

      // Initialize input value with correct prefix on init
      this.updateInputValue(this.ngControl.control.value);
    }
  }

  ngOnDestroy() {
    this.controlSub?.unsubscribe();
  }
  @HostListener('input', ['$event'])
  onInput(event: any) {
    if (!this.transformType || this.transformType === 'none') return;

    const input: HTMLInputElement = event.target;
    let value = input.value;

    const currentValue = this.ngControl.control?.value || '';
    const readonlyLength: number | null = this.partialReadonlyLength ?? null;

    if (readonlyLength !== null && value.length >= readonlyLength) {
      const prefix = value.substring(0, readonlyLength);
      const suffix = value.substring(readonlyLength);

      const originalPrefix = currentValue.substring(0, readonlyLength);

      if (prefix !== originalPrefix) {
        input.value = originalPrefix + suffix;
        setTimeout(() => {
          input.setSelectionRange(readonlyLength, readonlyLength);
        });
        return;
      }

      const transformedSuffix = this.applyTransform(suffix, {
        type: this.transformType,
        specialCase: this.specialCase
      });

      const newValue = prefix + transformedSuffix;
      input.value = newValue;
      this.updateFormControl(newValue);

      setTimeout(() => {
        input.setSelectionRange(newValue.length, newValue.length);
      });
    } else {
      const transformedValue = this.applyTransform(value, {
        type: this.transformType,
        specialCase: this.specialCase
      });

      if (transformedValue !== value) {
        input.value = transformedValue;
      }

      this.updateFormControl(input.value);
    }
  }




  private updateInputValue(value: string) {
    if (!value) {
      this.el.nativeElement.value = '';
      return;
    }

    if (this.partialReadonlyLength && value.length >= this.partialReadonlyLength) {
      const prefix = value.substring(0, this.partialReadonlyLength);
      let suffix = value.substring(this.partialReadonlyLength);

      suffix = this.applyTransform(suffix, {
        type: this.transformType,
        specialCase: this.specialCase
      });

      const newValue = prefix + suffix;
      if (this.el.nativeElement.value !== newValue) {
        this.el.nativeElement.value = newValue;
      }
    } else {
      const transformed = this.applyTransform(value, {
        type: this.transformType,
        specialCase: this.specialCase
      });
      if (this.el.nativeElement.value !== transformed) {
        this.el.nativeElement.value = transformed;
      }
    }
  }

  private updateFormControl(value: string) {
    if (!this.ngControl?.control) return;
    this.ngControl.control.setValue(value, { emitEvent: false });
  }

  private applyTransform(
    value: any,
    opts: {
      type:
      | 'capitalize'
      | 'uppercase'
      | 'capitalizeWithSlash'
      | 'numbers-only'
      | 'letters-only'
      | 'alphanumeric'
      | 'uppercaseWithNumbers'
      | 'capitalWithHyphenAndNumber'
      | 'capitalWithNumber'
      | 'number-with-commas'
      | 'none';
      specialCase?: string;
    }
  ): string {

    // Ensure value is a string
    if (typeof value !== 'string') {
      value = value == null ? '' : String(value);
    }

    let allowedExtras = '';
    if (opts.specialCase) {
      allowedExtras = opts.specialCase
        .split('')
        .map((c) => '\\' + c)
        .join('');
    }


    let basePattern = '';
    switch (opts.type) {
      case 'capitalWithNumber':
        // Capitalize first letter, rest lowercase, allow specialCase chars, then numbers (e.g., Tms-220)
        const special = allowedExtras ? new RegExp(`[^A-Za-z${allowedExtras}]`, 'g') : /[^A-Za-z]/g;
        let lettersPart = value.replace(special, '');
        let numbersPart = value.replace(/[^0-9]/g, '');
        if (lettersPart.length > 0) {
          lettersPart = lettersPart.charAt(0).toUpperCase() + lettersPart.slice(1).toLowerCase();
        }
        value = lettersPart + numbersPart;
        break;
      case 'numbers-only':
      case 'number-with-commas':
        basePattern = `[^0-9${allowedExtras}]`;
        break;
      case 'letters-only':
        basePattern = `[^A-Za-z${allowedExtras}]`;
        break;
      case 'alphanumeric':
        basePattern = `[^A-Za-z0-9${allowedExtras}]`;
        break;
      case 'uppercaseWithNumbers':
        basePattern = `[^A-Za-z0-9${allowedExtras}]`;
        break;
      case 'capitalWithHyphenAndNumber':
        basePattern = `[^A-Za-z0-9\\-]+`;
        break;
      case 'capitalize':
        basePattern = `[^A-Za-z\\s\-${allowedExtras}]`;
        break;
      case 'none':
        break;
      default:
        basePattern = `[^A-Za-z0-9\\s${allowedExtras}]`;
        break;
    }

    value = value.replace(new RegExp(basePattern, 'g'), '');

    switch (opts.type) {
      case 'uppercase':
        value = value.toUpperCase();
        break;
      case 'uppercaseWithNumbers':
        value = value.toUpperCase();
        break;
      case 'capitalize':
        value = value
          .split(' ')
          .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
        break;
      case 'capitalizeWithSlash':
        value = value
          .split(' ')
          .map((word: string) =>
            word
              .split('/')
              .map(
                (part: string) =>
                  part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
              )
              .join('/')
          )
          .join(' ');
        break;
      case 'capitalWithHyphenAndNumber':
        const parts = value.split('-');
        if (parts.length === 2) {
          const firstPart = parts[0].replace(/[^A-Z]/g, '').toUpperCase().substring(0, 3);
          const secondPart = parts[1].replace(/[^0-9]/g, '');
          value = firstPart + '-' + secondPart;
        } else {
          value = value.replace(/[^A-Z0-9]/g, '').toUpperCase();
        }
        break;

      case 'number-with-commas':
        const numericValue = value.replace(/,/g, '');
        if (numericValue && !isNaN(Number(numericValue))) {
          value = Number(numericValue).toLocaleString('en-US');
        }
        break;
    }

    return value;
  }

  private getTransformTypeFromField():
    | 'capitalize'
    | 'uppercase'
    | 'numbers-only'
    | 'letters-only'
    | 'alphanumeric'
    | 'capitalizeWithSlash'
    | 'capitalWithHyphenAndNumber'
    | 'capitalWithNumber'
    | 'none' {
    if (!this.field?.config?.validations?.pattern) {
      return 'none';
    }

    const pattern = this.field.config.validations.pattern;

    if (pattern.includes('[A-Z]') && pattern.includes('[0-9]')) {
      return 'uppercase';
    }

    if (pattern === '^[A-Za-z\\s]+$') {
      return 'capitalize';
    }

    if (pattern === '^[0-9]+$' || pattern === '^\\d+$') {
      return 'numbers-only';
    }

    if (pattern === '^[A-Za-z]+$') {
      return 'letters-only';
    }

    if (pattern.includes('[A-Za-z0-9]')) {
      return 'alphanumeric';
    }

    if (pattern === '^[A-Za-z\\s\\/]+$') {
      return 'capitalizeWithSlash';
    }

    if (pattern === '^[A-Z]{3}-[0-9]+$') {
      return 'capitalWithHyphenAndNumber';
    }

    return 'none';
  }
  @HostListener('keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (!this.partialReadonlyLength) return;

    const input = this.el.nativeElement as HTMLInputElement;
    const selectionStart = input.selectionStart ?? 0;
    const selectionEnd = input.selectionEnd ?? 0;

    const prefixLen = this.partialReadonlyLength;

    // If Backspace pressed
    if (event.key === 'Backspace') {
      // Prevent deleting inside or before readonly prefix
      if (selectionStart <= prefixLen) {
        event.preventDefault();
        // Optional: move cursor to prefixLen position if inside prefix
        input.setSelectionRange(prefixLen, prefixLen);
      }
    }

    // If Delete pressed
    if (event.key === 'Delete') {
      // Prevent deleting prefix chars
      if (selectionStart < prefixLen) {
        event.preventDefault();
        input.setSelectionRange(prefixLen, prefixLen);
      }
    }

    // Optional: Also block cursor moving into prefix with arrow keys if needed
  }

}