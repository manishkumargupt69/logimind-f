import { Component, EventEmitter, Input, Output, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-global-search',
  standalone: true,
  imports: [FormsModule, InputTextModule],
  template: `
    <div style="position: relative; width: 200px;">
      <input
        pInputText
        type="text"
        [placeholder]="placeholder || 'Search...'"
        [(ngModel)]="searchString"
        (ngModelChange)="onInputChange($event)"
        style="width: 100%; height: 26px; font-size: 13px; border-radius: 6px; padding-right: 28px;"
      />
      <i class="pi pi-search" style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); color: #aaa; font-size: 13px;"></i>
    </div>
  `
})
export class GlobalSearchComponent implements OnInit, OnDestroy {
  @Input() placeholder: string = 'Search...';
  @Input() searchStringValue: string = '';
  @Output() search = new EventEmitter<string>();
  searchString: string = '';

  private searchSubject = new Subject<string>();
  private subscription: Subscription = new Subscription();

  ngOnInit() {
    this.searchString = this.searchStringValue;
    this.subscription = this.searchSubject.pipe(
      debounceTime(800),
      distinctUntilChanged()
    ).subscribe(value => {
      this.search.emit(value.trim());
    });
  }

  onInputChange(value: string) {
    this.searchSubject.next(value);
    if (value.length === 0) {
      // Emit immediately if cleared
      this.search.emit('');
    }
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }
} 