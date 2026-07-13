import { Component, Input, Output, EventEmitter, OnInit, OnChanges, OnDestroy, SimpleChanges, ViewChild, ElementRef, ChangeDetectorRef, ChangeDetectionStrategy, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ApiClientService } from '@/core/api/api-client.service';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import { ClickOutsideDirective } from '../directives/click-outside.directive';

@Component({
  selector: 'app-lazy-dropdown',
  standalone: true,
  imports: [CommonModule, FormsModule, ClickOutsideDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lazy-dropdown.component.html',
  styleUrl: './lazy-dropdown.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => LazyDropdownComponent),
      multi: true
    }
  ]
})
export class LazyDropdownComponent implements OnInit, OnChanges, OnDestroy, ControlValueAccessor {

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
  @Input() appendToBody: boolean = true;
  @Input() showClear: boolean = true;

  @ViewChild('triggerRef') triggerRef!: ElementRef;
  @ViewChild('searchInput') searchInput!: ElementRef;

  @ViewChild('panelRef') set panelRef(element: ElementRef | undefined) {
    if (element && this.appendToBody) {
      this.teleportedPanel = element.nativeElement;
      document.body.appendChild(element.nativeElement);
    }
  }
  // ControlValueAccessor Callbacks
  onChangeCallback: any = () => { };
  onTouchedCallback: any = () => { };
  private teleportedPanel: HTMLElement | null = null;

  panelPosition: any = {};
  /** All options ever fetched (de-duped). Client-side filter is applied to this. */
  allLoadedOptions: any[] = [];
  /** Currently displayed options (client-filtered view of allLoadedOptions). */
  options: any[] = [];
  selectedOption: any = null;
  isOpen: boolean = false;
  searchText: string = '';
  isLoading: boolean = false;
  page: number = 1;
  limit: number = 10;
  totalRecords: number = 0;
  hasMore: boolean = true;
  /** Tracks how many items have been fetched from backend for the current search term (for pagination). */
  private currentSearchFetchedCount = 0;

  private searchSubject = new Subject<string>();
  private destroy$ = new Subject<void>();
  private previousPayload: string = '';
  private requestVersion = 0;

  getValueByPath(source: any, path: string): any {
    if (!source || !path) {
      return undefined;
    }

    if (!path.includes('.')) {
      return source[path];
    }

    return path.split('.').reduce((current: any, key: string) => {
      if (current == null) {
        return undefined;

      }
      return current[key];
    }, source);
  }
  // --- ControlValueAccessor Implementation ---
  writeValue(value: any): void {
    this.value = value;
    if (this.value && this.options.length) {
      this.setSelectedFromValue();
    } else if (this.value && !this.options.length) {
      this.selectedOption = this.getSelectedOptionData() || { [this.optionValue]: this.value };
    } else {
      this.selectedOption = null;
    }
    this.cdr.markForCheck();
  }

  registerOnChange(fn: any): void {
    this.onChangeCallback = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouchedCallback = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    if (this.disabled) {
      this.isOpen = false;
    }
    this.cdr.markForCheck();
  }
  // --------------------------------------------


  private buildContainsFilter(fieldPath: string, searchTerm: string): any {
    if (!fieldPath || !searchTerm) {
      return {};
    }

    if (!fieldPath.includes('.')) {
      return { [fieldPath]: { contains: searchTerm } };
    }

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
    if (!source || typeof source !== 'object') {
      return target;
    }
    const output = Array.isArray(target) ? [...target] : { ...(target || {}) };

    Object.keys(source).forEach((key) => {
      const sourceValue = source[key];
      const targetValue = output[key];
      if (
        sourceValue
        && typeof sourceValue === 'object'
        && !Array.isArray(sourceValue)
        && targetValue
        && typeof targetValue === 'object'
        && !Array.isArray(targetValue)
      ) {
        output[key] = this.deepMerge(targetValue, sourceValue);
        return;
      }
      output[key] = sourceValue;
    });

    return output;
  }

  constructor(private apiClient: ApiClientService, private cdr: ChangeDetectorRef) { }

  /** Merge new items into allLoadedOptions without duplicates (keyed by optionValue). */
  private mergeIntoAll(newItems: any[]): void {
    const seen = new Set(
      this.allLoadedOptions.map(o => String(this.getValueByPath(o, this.optionValue)))
    );
    for (const item of newItems) {
      const val = String(this.getValueByPath(item, this.optionValue));
      if (!seen.has(val)) {
        seen.add(val);
        this.allLoadedOptions.push(item);
      }
    }
  }

  /** Filter allLoadedOptions by the current searchText and update options (instant, no API call). */
  private applyClientFilter(): void {
    if (!this.searchText) {
      this.options = [...this.allLoadedOptions];
      return;
    }
    const lower = this.searchText.toLowerCase();
    this.options = this.allLoadedOptions.filter(opt => {
      const label = String(this.getValueByPath(opt, this.optionLabel) ?? '').toLowerCase();
      return label.includes(lower);
    });
  }

  ngOnInit(): void {
    this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(searchTerm => {
      this.resetAndLoad(searchTerm);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.teleportedPanel && this.teleportedPanel.parentNode === document.body) {
      document.body.removeChild(this.teleportedPanel);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['disabled'] && this.disabled) {
      this.isOpen = false;
      this.searchText = '';
      this.options = [];
      this.allLoadedOptions = [];
      this.page = 1;
      this.hasMore = true;
    }

    if (changes['payload']) {
      const newPayload = JSON.stringify(this.payload);
      if (newPayload !== this.previousPayload) {
        this.previousPayload = newPayload;
        this.options = [];
        this.allLoadedOptions = [];
        this.selectedOption = null;
        this.page = 1;
        this.hasMore = true;
      }
    }

    if (changes['value']) {
      if (this.value && this.options.length) {
        this.setSelectedFromValue();
      } else if (this.value && !this.options.length) {
        this.selectedOption = this.getSelectedOptionData() || { [this.optionValue]: this.value };
      } else if (!this.value) {
        this.selectedOption = null;
      }
    }

    if (changes['selectedOptionData'] && this.value) {
      const selectedData = this.getSelectedOptionData();
      if (selectedData) {
        this.selectedOption = selectedData;
      }
    }
  }

  setSelectedFromValue(): void {
    // Search allLoadedOptions (full cache) not just the currently filtered visible options
    const found = this.allLoadedOptions.find(o => this.getValueByPath(o, this.optionValue) === this.value);
    if (found) {
      this.selectedOption = found;
      return;
    }

    const selectedData = this.getSelectedOptionData();
    if (selectedData) {
      this.selectedOption = selectedData;
    }
  }

  private getSelectedOptionData(): any {
    return this.selectedOptionData?.[this.optionValue] === this.value ? this.selectedOptionData : null;
  }

  private cleanupTeleport(): void {
    if (this.teleportedPanel && this.triggerRef) {
      const parent = this.triggerRef.nativeElement.parentNode;
      if (parent) {
        parent.appendChild(this.teleportedPanel);
      }
      this.teleportedPanel = null;
    }
  }

  toggleDropdown(): void {
    if (this.disabled) return;
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      if (this.appendToBody && this.triggerRef) {
        const rect = this.triggerRef.nativeElement.getBoundingClientRect();
        this.panelPosition = {
          position: 'fixed',
          top: (rect.bottom + 2) + 'px',
          left: rect.left + 'px',
          width: rect.width + 'px',
          'z-index': '9999'
        };
      }
      if (!this.allLoadedOptions.length) {
        this.resetAndLoad('');
      } else {
        // Re-open: show cached options (applying any leftover search text)
        this.applyClientFilter();
        this.cdr.markForCheck();
      }
      setTimeout(() => this.searchInput?.nativeElement?.focus(), 0);
    } else {
      this.cleanupTeleport();
    }
  }

  closeDropdown(): void {
    this.cleanupTeleport();
    this.isOpen = false;
  }

  onSearch(event: any): void {
    this.searchText = event.target.value;
    // Instantly filter already-loaded options for immediate feedback
    this.applyClientFilter();
    this.cdr.markForCheck();
    // Also fire backend search after debounce to fetch more results
    this.searchSubject.next(this.searchText);
  }

  onPaste(event: ClipboardEvent): void {
    // (input) fires after paste in modern browsers, but schedule a read after
    // the browser finishes inserting the pasted text to be safe.
    setTimeout(() => {
      const value = (event.target as HTMLInputElement).value;
      if (value !== this.searchText) {
        this.searchText = value;
        this.applyClientFilter();
        this.cdr.markForCheck();
        this.searchSubject.next(this.searchText);
      }
    }, 0);
  }

  resetAndLoad(searchTerm: string = ''): void {
    this.requestVersion += 1;
    this.isLoading = false;
    this.page = 1;
    this.currentSearchFetchedCount = 0;
    // Do NOT clear options here — client-filtered view stays visible while API loads
    this.hasMore = true;
    this.loadData(searchTerm);
  }

  loadData(searchTerm: string = ''): void {
    if (this.isLoading || !this.hasMore || !this.endpoint) return;

    this.isLoading = true;
    this.cdr.markForCheck();
    const activeRequestVersion = this.requestVersion;
    const searchFilter = searchTerm ? this.buildContainsFilter(this.labelField, searchTerm) : {};
    const filters = this.deepMerge(this.payload?.filters || {}, searchFilter);

    if (!this.payload?.include && !this.payload?.select) {
      this.payload.select = { [this.optionLabel || this.labelField || 'name']: true, [this.optionValue || 'id']: true };
    }
    const requestPayload = {
      ...this.payload,
      page: this.page,
      limit: this.limit,
      ...(Object.keys(filters).length ? { filters } : {})
    };

    this.apiClient.post<any>(this.endpoint, requestPayload).subscribe({
      next: (res: any) => {
        if (activeRequestVersion !== this.requestVersion) {
          return;
        }
        const data = this.responseTransform
          ? this.responseTransform(res)
          : res?.data?.data || [];
        this.totalRecords = res?.data?.totalRecords !== undefined ? res.data.totalRecords : data.length;

        // Merge new backend results into the full cache (de-duped)
        this.mergeIntoAll(data);
        this.currentSearchFetchedCount += data.length;
        // hasMore tracks whether the backend has more pages for the current search
        this.hasMore = this.currentSearchFetchedCount < this.totalRecords;
        this.page++;
        this.isLoading = false;

        // Re-apply client filter so options reflects the freshly merged cache
        this.applyClientFilter();

        if (this.value) {
          this.setSelectedFromValue();
        }
        this.cdr.detectChanges();
      },
      error: () => {
        if (activeRequestVersion !== this.requestVersion) {
          return;
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  onScroll(event: any): void {
    const element = event.target;
    const atBottom = element.scrollHeight - element.scrollTop <= element.clientHeight + 50;
    if (atBottom && !this.isLoading && this.hasMore) {
      this.loadData(this.searchText);
    }
    this.cdr.markForCheck();
  }

  selectOption(option: any): void {
    this.cleanupTeleport();
    this.selectedOption = option;
    this.value = this.getValueByPath(option, this.optionValue);

    // Notify Angular Form and parent hooks
    this.valueChange.emit(this.value);
    this.onChangeCallback(this.value);
    this.onTouchedCallback();
    this.optionSelect.emit(option);

    this.isOpen = false;
    this.searchText = '';
    this.cdr.markForCheck();
  }

  clearSelection(event: Event): void {
    event.stopPropagation();
    this.selectedOption = null;
    this.value = null;

    this.valueChange.emit(null);
    this.onChangeCallback(null);
    this.onTouchedCallback();
    this.optionSelect.emit(null);
    this.cdr.markForCheck();
  }

  getLabel(option: any): string {
    return this.getValueByPath(option, this.optionLabel) || '';
  }

  getSelectedLabel(): string {
    return this.getValueByPath(this.selectedOption, this.optionLabel)
      || this.getValueByPath(this.selectedOption, this.optionValue)
      || '';
  }
}