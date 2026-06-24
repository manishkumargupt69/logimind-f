import { Component, Input, Output, EventEmitter, OnInit, OnChanges, OnDestroy, SimpleChanges, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import { DropdownModule } from 'primeng/dropdown';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { forwardRef } from '@angular/core';

@Component({
  selector: 'app-simple-lazy-dropdown',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownModule],
  templateUrl: './simple-lazy-dropdown.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SimpleLazyDropdownComponent),
      multi: true
    }
  ]
})
export class SimpleLazyDropdownComponent implements OnInit, OnChanges, OnDestroy, ControlValueAccessor {
  @Input() endpoint: string = '';
  @Input() payload: any = {};
  @Input() optionLabel: string = 'label';
  @Input() optionValue: string = 'value';
  @Input() placeholder: string = 'Select';
  @Input() disabled: boolean = false;
  @Input() value: any = null;
  @Input() labelField: string = '';
  @Input() selectedOptionData: any = null;
  @Output() valueChange = new EventEmitter<any>();
  @Output() optionSelect = new EventEmitter<any>();
  @Input() responseTransform?: (res: any) => any[];
  @Input() appendToBody: boolean = false;
  @Input() showClear: boolean = true;

  options: any[] = [];
  isLoading: boolean = false;
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();
  private previousPayload: string | null = null;
  private initialFetchDone = false;
  private currentSearchTerm = '';
  private isLoaded = false;

  onChangeCallback: any = () => { };
  onTouchedCallback: any = () => { };

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef) { }

  ngOnInit(): void {
    this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(searchTerm => {
      this.currentSearchTerm = searchTerm;
      this.loadData(searchTerm);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['payload']) {
      const newPayload = JSON.stringify(this.payload);
      if (newPayload !== this.previousPayload) {
        this.previousPayload = newPayload;
        if (this.isLoaded) {
          this.isLoaded = false;
          this.options = [];
          if (this.value && this.selectedOptionData) {
            this.options = [this.selectedOptionData];
          }
          this.cdr.markForCheck();
        }
      }
    }

    if (changes['value'] || changes['selectedOptionData']) {
      this.ensureValueInOptions();
      if (this.value != null && !this.isLoaded && !this.isLoading) {
        this.fetchInitialValue(this.value);
      }
    }
  }

  onShow(): void {
    if (!this.isLoaded) {
      this.loadData('');
    }
  }

  onFilter(event: any): void {
    this.searchSubject.next(event.filter || '');
  }

  onChange(event: any): void {
    this.value = event.value;
    this.valueChange.emit(this.value);
    this.onChangeCallback(this.value);
    this.onTouchedCallback();
    const selected = this.options.find(o => this.getValue(o, this.optionValue) == this.value);
    this.optionSelect.emit(selected || null);
  }

  onClear(): void {
    this.value = null;
    this.valueChange.emit(null);
    this.onChangeCallback(null);
    this.onTouchedCallback();
    this.optionSelect.emit(null);
  }

  writeValue(value: any): void {
    this.value = value;
    this.ensureValueInOptions();

    // In edit mode (when value is written initially), trigger API load if not already loaded
    if (this.value != null && !this.isLoaded && !this.isLoading) {
      this.fetchInitialValue(this.value);
    }
    this.cdr.markForCheck();
  }

  private forcePrimeNgRefresh(): void {
    const temp = this.value;
    this.value = null;
    this.cdr.detectChanges();
    this.value = temp;
    this.cdr.markForCheck();
  }

  private ensureValueInOptions(): void {
    if (this.value == null || !this.selectedOptionData) return;

    const existing = this.options.find(o => this.getValue(o, this.optionValue) == this.value);
    if (!existing) {
      const optionToPush = { ...this.selectedOptionData };
      optionToPush[this.optionValue] = this.value;
      this.options = [optionToPush, ...this.options];
      this.forcePrimeNgRefresh();
    }
  }

  registerOnChange(fn: any): void {
    this.onChangeCallback = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouchedCallback = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    this.cdr.markForCheck();
  }

  fetchInitialValue(id: any): void {
    if (!this.endpoint || !id || this.disabled || this.initialFetchDone) return;
    this.initialFetchDone = true;

    // We don't set isLoading/isLoaded because this is a background prefetch
    const filters = this.deepMerge(this.payload?.filters || {}, { id: id });
    const requestPayload = this.buildRequestPayload(1, filters);

    this.http.post<any>(this.endpoint, requestPayload).subscribe({
      next: (res: any) => {
        const data = this.responseTransform
          ? this.responseTransform(res)
          : res?.data?.data || [];

        if (data.length > 0) {
          // Replace fallback option with the real item from the DB
          this.options = [data[0], ...this.options.filter(o => this.getValue(o, this.optionValue) != id)];
          this.forcePrimeNgRefresh();
        }
      }
    });
  }

  loadData(searchTerm: string = ''): void {
    if (this.disabled || !this.endpoint) return;

    this.isLoading = true;
    this.cdr.markForCheck();

    const searchFilter = searchTerm ? this.buildContainsFilter(this.labelField, searchTerm) : {};
    const filters = this.deepMerge(this.payload?.filters || {}, searchFilter);
    const requestPayload = this.buildRequestPayload(100, filters);

    this.http.post<any>(this.endpoint, requestPayload).subscribe({
      next: (res: any) => {
        const data = this.responseTransform
          ? this.responseTransform(res)
          : res?.data?.data || [];

        this.options = [...data];
        this.ensureValueInOptions();

        this.isLoaded = true;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private buildRequestPayload(limit: number, filters: any): any {
    const requestPayload = {
      ...this.payload,
      page: 1,
      limit: limit,
      ...(Object.keys(filters).length ? { filters } : {})
    };
    if (!requestPayload.select && !requestPayload.include) {
      requestPayload.select = { [this.labelField || 'name']: true, id: true };
    }
    return requestPayload;
  }

  private getValue(obj: any, path: string): any {
    if (!obj || !path) return undefined;
    if (!path.includes('.')) return obj[path];
    return path.split('.').reduce((current: any, key: string) => current ? current[key] : undefined, obj);
  }

  private buildContainsFilter(fieldPath: string, searchTerm: string): any {
    if (!fieldPath || !searchTerm) return {};
    if (!fieldPath.includes('.')) return { [fieldPath]: { contains: searchTerm } };
    const keys = fieldPath.split('.');
    const root: any = {};
    let cursor = root;
    keys.forEach((key, index) => {
      if (index === keys.length - 1) {
        cursor[key] = { contains: searchTerm };
        return;
      }
      cursor[key] = cursor[key] || {};
      cursor = cursor[key];
    });
    return root;
  }

  private deepMerge(target: any, source: any): any {
    if (!source || typeof source !== 'object') return target;
    const output = Array.isArray(target) ? [...target] : { ...(target || {}) };
    Object.keys(source).forEach(key => {
      const sourceValue = source[key];
      const targetValue = output[key];
      if (sourceValue && typeof sourceValue === 'object' && !Array.isArray(sourceValue) && targetValue && typeof targetValue === 'object' && !Array.isArray(targetValue)) {
        output[key] = this.deepMerge(targetValue, sourceValue);
      } else {
        output[key] = sourceValue;
      }
    });
    return output;
  }
}
