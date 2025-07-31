import { Directive, ElementRef, Input, HostListener, OnInit } from '@angular/core';

@Directive({
  selector: '[appInputTransform]',
  standalone: true
})
export class InputTransformDirective implements OnInit {
  @Input() field: any;
  @Input() transformType: 'capitalize' | 'uppercase' | 'numbers-only' | 'letters-only' | 'alphanumeric' | 'none' = 'none';

  constructor(
    private el: ElementRef
  ) {
  }

  ngOnInit() {
    // Set transform type based on field configuration if not explicitly provided
    if (this.transformType === 'none' && this.field) {
      this.transformType = this.field.transformType || this.getTransformTypeFromField();
    }
    
  }

  @HostListener('input', ['$event'])
  onInput(event: any) {
    if (!this.transformType || this.transformType === 'none') {
      return;
    }

    const input = event.target;
    let value = input.value;

    switch (this.transformType) {
      case 'capitalize':
        value = this.transformCapitalize(value);
        break;
      case 'uppercase':
        value = this.transformUppercase(value);
        break;
      case 'numbers-only':
        value = this.transformNumbersOnly(value);
        break;
      case 'letters-only':
        value = this.transformLettersOnly(value);
        break;
      case 'alphanumeric':
        value = this.transformAlphanumeric(value);
        break;
    }


    // Update input value
    if (value !== input.value) {
      input.value = value;
    }
  }



  private getTransformTypeFromField(): 'capitalize' | 'uppercase' | 'numbers-only' | 'letters-only' | 'alphanumeric' | 'none' {

    if (!this.field?.config?.validations?.pattern) {
      return 'none';
    }

    const pattern = this.field.config.validations.pattern;
    
    // GST, PAN, TAN patterns - uppercase and numbers
    if (pattern.includes('[A-Z]') && pattern.includes('[0-9]')) {
      return 'uppercase';
    }
    
    // Name patterns - letters only with capitalize
    if (pattern === '^[A-Za-z\\s]+$') {
      return 'capitalize';
    }
    
    // Numbers only patterns
    if (pattern === '^[0-9]+$' || pattern === '^\\d+$') {
      return 'numbers-only';
    }
    
    // Letters only patterns
    if (pattern === '^[A-Za-z]+$') {
      return 'letters-only';
    }
    
    // Alphanumeric patterns
    if (pattern.includes('[A-Za-z0-9]')) {
      return 'alphanumeric';
    }

    return 'none';
  }

  private transformCapitalize(value: string): string {
    // Remove numbers and special characters, keep only letters and spaces
    // value = value.replace(/[^A-Za-z\s]/g, '');
    value = value.replace(/[^A-Za-z\s\.]/g, '');

    // Capitalize first letter of each word
    if (value.length > 0) {
      return value.split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
    }
    
    return value;
  }

  private transformUppercase(value: string): string {
    // Keep only uppercase letters and numbers
    return value.replace(/[^A-Z0-9]/g, '').toUpperCase();
  }

  private transformNumbersOnly(value: string): string {
    // Keep only numbers
    return value.replace(/[^0-9]/g, '');
  }

  private transformLettersOnly(value: string): string {
    // Keep only letters
    return value.replace(/[^A-Za-z]/g, '');
  }

  private transformAlphanumeric(value: string): string {
    // Keep only letters and numbers
    return value.replace(/[^A-Za-z0-9]/g, '');
  }
} 