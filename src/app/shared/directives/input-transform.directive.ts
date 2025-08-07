import {
  Directive,
  ElementRef,
  Input,
  HostListener,
  OnInit
} from '@angular/core';

@Directive({
  selector: '[appInputTransform]',
  standalone: true
})
export class InputTransformDirective implements OnInit {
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
    | 'none' = 'none';

  constructor(private el: ElementRef) {}

  ngOnInit() {
    if (this.transformType === 'none' && this.field) {
      this.transformType =
        this.field.transformType || this.getTransformTypeFromField();
    }
    if (!this.specialCase && this.field?.specialCase) {
      this.specialCase = this.field.specialCase;
    }
  }

  @HostListener('input', ['$event'])
  onInput(event: any) {
    if (!this.transformType || this.transformType === 'none') return;

    const input = event.target;
    let value = input.value;

    value = this.applyTransform(value, {
      type: this.transformType,
      specialCase: this.specialCase
    });

    if (value !== input.value) {
      input.value = value;

      const formControlName = this.field?.name;
      const form = this.el.nativeElement.closest('form')?.__ngContext__?.[8];
      const formControl = form?.get(formControlName);

      if (formControl) {
        formControl.setValue(value, { emitEvent: false });
      } else {
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  }

  private applyTransform(
    value: string,
    opts: {
      type:      | 'capitalize'| 'uppercase'| 'capitalizeWithSlash'| 'numbers-only'| 'letters-only'| 'alphanumeric'| 'uppercaseWithNumbers' | 'none';
      specialCase?: string;
    }
  ): string {
    let allowedExtras = '';

    if (opts.specialCase) {
      allowedExtras = opts.specialCase
        .split('')
        .map((c) => '\\' + c)
        .join('');
    }

    let basePattern = '';
    switch (opts.type) {
      case 'numbers-only':
        basePattern = `[^0-9${allowedExtras}]`;
        break;
      case 'letters-only':
        basePattern = `[^A-Za-z${allowedExtras}]`;
        break;
      case 'alphanumeric':
        basePattern = `[^A-Za-z0-9${allowedExtras}]`;
        break;
        case 'uppercaseWithNumbers':
    basePattern = `[^A-Za-z0-9${allowedExtras}]`; // ✅ allow letters + numbers
    break;

      default:
        basePattern = `[^A-Za-z\\s${allowedExtras}]`;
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
          .map(
            (word) =>
word.charAt(0).toUpperCase() + word.slice(1)
          )
          .join(' ');
        break;

      case 'capitalizeWithSlash':
        value = value
          .split(' ')
          .map((word) =>
            word
              .split('/')
              .map(
                (part) =>
                  part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
              )
              .join('/')
          )
          .join(' ');
        break;
    }

    return value;
  }

  private getTransformTypeFromField():| 'capitalize'| 'uppercase'| 'numbers-only'| 'letters-only'| 'alphanumeric'| 'capitalizeWithSlash'| 'none' {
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

    return 'none';
  }
}
